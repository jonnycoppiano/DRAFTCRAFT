import { jsPDF } from 'jspdf';
import { Document, Packer, Paragraph, TextRun, AlignmentType } from 'docx';
import mammoth from 'mammoth';
import { parseFDXToText, exportTextToFDX } from './fdxParser';
import {
  ProjectMetadata,
  BudgetTopSheet,
  ParsedScene,
  CharacterProfile,
} from '../types/script';
import { formatCurrency } from './budgetEngine';
import { paginateScreenplay, PAGE_SPECS } from './screenplayPaginator';

export interface ImportedDocumentResult {
  title: string;
  author?: string;
  scriptText: string;
  format: 'fdx' | 'pdf' | 'docx' | 'txt' | 'fountain' | 'json';
  restoredProject?: Partial<ProjectMetadata>;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

/**
 * Universal file importer supporting .pdf, .docx, .fdx, .txt, .fountain, and .json
 */
export async function importDocumentFile(file: File): Promise<ImportedDocumentResult> {
  const fileName = file.name;
  const lower = fileName.toLowerCase();
  const baseTitle = fileName.replace(/\.(pdf|docx|doc|fdx|fountain|txt|json)$/i, '') || 'Imported Script';

  // 1. Final Draft (.fdx)
  if (lower.endsWith('.fdx')) {
    const xmlText = await file.text();
    const scriptText = parseFDXToText(xmlText);
    return {
      title: baseTitle,
      scriptText,
      format: 'fdx',
    };
  }

  // 2. JSON Project Backup (.json)
  if (lower.endsWith('.json')) {
    const jsonText = await file.text();
    const parsed = JSON.parse(jsonText);
    if (parsed && typeof parsed.scriptText === 'string') {
      return {
        title: parsed.name || baseTitle,
        scriptText: parsed.scriptText,
        format: 'json',
        restoredProject: parsed,
      };
    }
    throw new Error('JSON file does not contain a valid DraftCraft screenplay project.');
  }

  // 3. Microsoft Word (.docx / .doc)
  if (lower.endsWith('.docx') || lower.endsWith('.doc')) {
    const arrayBuffer = await file.arrayBuffer();
    try {
      // First try client-side mammoth extraction
      const result = await mammoth.extractRawText({ arrayBuffer });
      const cleaned = (result.value || '')
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      if (cleaned) {
        return {
          title: baseTitle,
          scriptText: cleaned,
          format: 'docx',
        };
      }
    } catch (clientErr) {
      console.warn('Client mammoth parse fallback to server:', clientErr);
    }

    // Fallback to server-side parsing
    const base64Data = arrayBufferToBase64(arrayBuffer);
    const resp = await fetch('/api/parse-document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: fileName, base64Data }),
    });
    const data = await resp.json();
    if (!resp.ok || data.error) {
      throw new Error(data.error || 'Failed to parse DOCX file');
    }
    return {
      title: baseTitle,
      scriptText: data.text || '',
      format: 'docx',
    };
  }

  // 4. PDF Document (.pdf)
  if (lower.endsWith('.pdf')) {
    const arrayBuffer = await file.arrayBuffer();
    const base64Data = arrayBufferToBase64(arrayBuffer);
    const resp = await fetch('/api/parse-document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: fileName, base64Data }),
    });
    const data = await resp.json();
    if (!resp.ok || data.error) {
      throw new Error(data.error || 'Failed to extract screenplay text from PDF');
    }
    return {
      title: data.title || baseTitle,
      author: data.author || undefined,
      scriptText: data.text || '',
      format: 'pdf',
    };
  }

  // 5. Plain Text (.txt) or Fountain (.fountain)
  const rawText = await file.text();
  return {
    title: baseTitle,
    scriptText: rawText.replace(/\r\n/g, '\n').trim(),
    format: lower.endsWith('.fountain') ? 'fountain' : 'txt',
  };
}

/**
 * Classify lines of a screenplay for structured export (PDF, DOCX, TXT)
 */
interface ClassifiedScriptLine {
  type: 'scene_heading' | 'action' | 'character' | 'parenthetical' | 'dialogue' | 'transition' | 'empty';
  text: string;
}

const ACTION_VERBS_REGEX = /\b(EXPLODES|CRASHES|SHATTERS|RUMBLES|COLLAPSES|BURSTS|IGNITES|FIRES|SCREAMS|SHUTS|CLOSES|OPENS|TURNS|LOOKS|WALKS|RUNS|FALLS)\b/;

export function classifyScreenplayLines(scriptText: string): ClassifiedScriptLine[] {
  const rawLines = scriptText.split(/\r?\n/);
  const result: ClassifiedScriptLine[] = [];
  let lastWasCharacter = false;

  for (const raw of rawLines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      result.push({ type: 'empty', text: '' });
      lastWasCharacter = false;
      continue;
    }

    if (/^(INT|EXT|INT\/EXT|INT\.\/EXT\.|I\/E)[\.\s]/i.test(trimmed)) {
      result.push({ type: 'scene_heading', text: trimmed.toUpperCase() });
      lastWasCharacter = false;
    } else if (
      /^(FADE IN:|FADE OUT\.?|CUT TO:|DISSOLVE TO:|SMASH CUT TO:|MATCH CUT TO:)$/i.test(trimmed) ||
      (trimmed.endsWith('TO:') && trimmed === trimmed.toUpperCase())
    ) {
      result.push({ type: 'transition', text: trimmed.toUpperCase() });
      lastWasCharacter = false;
    } else if (/^\(.+?\)$/.test(trimmed)) {
      result.push({ type: 'parenthetical', text: trimmed });
      // Keep lastWasCharacter true so dialogue after parenthetical is recognized as dialogue
      lastWasCharacter = true;
    } else if (lastWasCharacter) {
      result.push({ type: 'dialogue', text: trimmed });
      // Allow multi-line dialogue blocks if immediately consecutive
      lastWasCharacter = true;
    } else if (
      /^[A-Z0-9\s\.\'\-]{2,35}(\s*\(.*?\))?$/.test(trimmed) &&
      trimmed === trimmed.toUpperCase() &&
      !trimmed.endsWith('.') &&
      !trimmed.startsWith('THE ') &&
      !ACTION_VERBS_REGEX.test(trimmed)
    ) {
      result.push({ type: 'character', text: trimmed });
      lastWasCharacter = true;
    } else {
      result.push({ type: 'action', text: trimmed });
      lastWasCharacter = false;
    }
  }

  return result;
}

/**
 * Trigger browser file download from Blob
 */
export function triggerBlobDownload(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function sanitizeFilename(name: string): string {
  return (name || 'draftcraft_script')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Export Screenplay to Industry-Standard Formatted PDF (.pdf)
 * Uses the exact same formal 54-line US Letter pagination engine as the editor/viewer.
 */
export function exportScreenplayToPDF(scriptText: string, project: ProjectMetadata) {
  const { PDF } = PAGE_SPECS;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter', // 612 x 792 pt
  });

  // Title Page (unnumbered)
  doc.setFont('courier', 'bold');
  doc.setFontSize(16);
  doc.text(project.name.toUpperCase(), PDF.PAGE_WIDTH_PT / 2, 260, { align: 'center' });

  doc.setFont('courier', 'normal');
  doc.setFontSize(12);
  doc.text('Written by', PDF.PAGE_WIDTH_PT / 2, 296, { align: 'center' });
  doc.text(project.author || 'Screenwriter', PDF.PAGE_WIDTH_PT / 2, 316, { align: 'center' });

  doc.setFontSize(10);
  doc.text(`Genre: ${project.genre || 'Feature Film'}`, PDF.LEFT_ACTION_PT, 660);
  doc.text(`Production Hub: ${project.productionLocation || 'TBD'}`, PDF.LEFT_ACTION_PT, 676);
  doc.text(`Prepared via DraftCraft`, PDF.LEFT_ACTION_PT, 692);

  const pagination = paginateScreenplay(scriptText);

  for (const page of pagination.pages) {
    doc.addPage();

    // Formal Hollywood convention: page 1 is unnumbered; pages 2+ carry top-right "2." at 0.5"
    if (page.pageNumber >= 2) {
      doc.setFont('courier', 'normal');
      doc.setFontSize(12);
      doc.text(`${page.pageNumber}.`, PDF.RIGHT_EDGE_PT, PDF.PAGE_NUM_Y_PT, { align: 'right' });
    }

    let cursorY = PDF.MARGIN_TOP_PT;

    for (const line of page.lines) {
      if (line.type === 'empty') {
        cursorY += PDF.LINE_HEIGHT_PT;
        continue;
      }

      doc.setFontSize(12);

      if (line.type === 'scene_heading') {
        doc.setFont('courier', 'bold');
        doc.text(line.text, PDF.LEFT_ACTION_PT, cursorY);
      } else if (line.type === 'character' || line.type === 'more') {
        doc.setFont('courier', 'normal');
        doc.text(line.text, PDF.LEFT_CHARACTER_PT, cursorY);
      } else if (line.type === 'parenthetical') {
        doc.setFont('courier', 'normal');
        doc.text(line.text, PDF.LEFT_PARENTHETICAL_PT, cursorY);
      } else if (line.type === 'dialogue') {
        doc.setFont('courier', 'normal');
        doc.text(line.text, PDF.LEFT_DIALOGUE_PT, cursorY);
      } else if (line.type === 'transition') {
        doc.setFont('courier', 'normal');
        doc.text(line.text, PDF.RIGHT_EDGE_PT, cursorY, { align: 'right' });
      } else if (line.type === 'act_break') {
        doc.setFont('courier', 'bold');
        const centerX = PDF.LEFT_ACTION_PT + (PDF.RIGHT_EDGE_PT - PDF.LEFT_ACTION_PT) / 2;
        doc.text(line.text, centerX, cursorY, { align: 'center' });
      } else {
        doc.setFont('courier', 'normal');
        doc.text(line.text, PDF.LEFT_ACTION_PT, cursorY);
      }

      cursorY += PDF.LINE_HEIGHT_PT;
    }
  }

  doc.save(`${sanitizeFilename(project.name)}_screenplay.pdf`);
}

/**
 * Export Complete Production Budget & Breakdown Binder to PDF (.pdf)
 */
export function exportProductionBinderToPDF(
  project: ProjectMetadata,
  topSheet: BudgetTopSheet,
  scenes: ParsedScene[],
  characters: CharacterProfile[]
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = 612;
  const pageHeight = 792;
  let y = 56;

  const checkPageBreak = (needed: number) => {
    if (y + needed > pageHeight - 56) {
      doc.addPage();
      y = 56;
    }
  };

  // Header Banner
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(`DRAFTCRAFT PRODUCTION BUDGET BINDER`, 48, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Project: ${project.name}  |  Writer: ${project.author}  |  Location: ${project.productionLocation}`,
    48,
    y
  );
  y += 16;
  doc.text(
    `Projected Total: ${formatCurrency(topSheet.grandTotal)}  |  Target: ${formatCurrency(project.targetBudget)}  |  Shoot Days: ${topSheet.estimatedProductionDays}  |  Pages: ${topSheet.totalPages}`,
    48,
    y
  );
  y += 24;

  // Section 1: Top Sheet Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('1. TOP SHEET BUDGET ACCOUNTS (1000 - 4000)', 48, y);
  y += 16;

  doc.setFontSize(9);
  for (const item of topSheet.auditTrail) {
    checkPageBreak(28);
    doc.setFont('helvetica', 'bold');
    doc.text(`${item.accountCode}  ${item.name} (${item.category})`, 48, y);
    doc.text(formatCurrency(item.amount), pageWidth - 48, y, { align: 'right' });
    y += 11;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(90, 90, 90);
    const wrappedFormula = doc.splitTextToSize(`Formula: ${item.formula}`, 480);
    for (const fLine of wrappedFormula) {
      checkPageBreak(12);
      doc.text(fLine, 60, y);
      y += 11;
    }
    doc.setTextColor(0, 0, 0);
    y += 4;
  }

  checkPageBreak(30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('GRAND TOTAL PROJECTED PRODUCTION BUDGET', 48, y);
  doc.text(formatCurrency(topSheet.grandTotal), pageWidth - 48, y, { align: 'right' });
  y += 28;

  // Section 2: Cast & Dialogue Roster
  checkPageBreak(40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('2. CAST & SPEAKING DIALOGUE RATE CARDS', 48, y);
  y += 16;

  doc.setFontSize(9);
  for (const c of characters) {
    checkPageBreak(18);
    doc.setFont('helvetica', 'bold');
    doc.text(`${c.name} (${c.tier})`, 48, y);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `${c.totalLines} lines · ${c.estimatedShootDays} shoot days @ ${formatCurrency(c.dayRate)}/day`,
      220,
      y
    );
    doc.setFont('helvetica', 'bold');
    doc.text(formatCurrency(c.totalCompensation), pageWidth - 48, y, { align: 'right' });
    y += 15;
  }
  y += 16;

  // Section 3: Scene-by-Scene Breakdowns
  checkPageBreak(40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('3. SCENE-BY-SCENE BREAKDOWNS', 48, y);
  y += 16;

  doc.setFontSize(9);
  for (const s of scenes) {
    checkPageBreak(36);
    doc.setFont('helvetica', 'bold');
    doc.text(`Scene #${s.number}: ${s.slugline} (${s.pageDisplay})`, 48, y);
    doc.text(formatCurrency(s.costBreakdown.totalSceneCost), pageWidth - 48, y, { align: 'right' });
    y += 12;
    doc.setFont('helvetica', 'normal');
    const castStr = s.characters.map((c) => c.name).join(', ') || 'None';
    doc.text(
      `Cast: ${castStr}  |  Extras: ${s.detectedExtrasCount}  |  Gear: ${s.requiredEquipment.length} pkgs`,
      60,
      y
    );
    y += 16;
  }

  doc.save(`${sanitizeFilename(project.name)}_production_binder.pdf`);
}

/**
 * Export Screenplay to Microsoft Word (.docx)
 */
export async function exportScreenplayToDOCX(scriptText: string, project: ProjectMetadata) {
  const classified = classifyScreenplayLines(scriptText);
  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 1200, after: 240 },
      children: [
        new TextRun({
          text: project.name.toUpperCase(),
          font: 'Courier New',
          size: 32, // 16pt
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 800 },
      children: [
        new TextRun({
          text: `Written by ${project.author || 'Screenwriter'}`,
          font: 'Courier New',
          size: 24, // 12pt
        }),
      ],
    }),
  ];

  for (const line of classified) {
    if (line.type === 'empty') {
      children.push(new Paragraph({ text: '' }));
      continue;
    }

    if (line.type === 'scene_heading') {
      children.push(
        new Paragraph({
          spacing: { before: 240, after: 120 },
          children: [
            new TextRun({
              text: line.text,
              font: 'Courier New',
              size: 24,
              bold: true,
            }),
          ],
        })
      );
    } else if (line.type === 'character') {
      children.push(
        new Paragraph({
          indent: { left: 3168 }, // ~2.2 inches in twips
          spacing: { before: 180, after: 0 },
          children: [
            new TextRun({
              text: line.text,
              font: 'Courier New',
              size: 24,
            }),
          ],
        })
      );
    } else if (line.type === 'parenthetical') {
      children.push(
        new Paragraph({
          indent: { left: 2304 }, // ~1.6 inches in twips
          children: [
            new TextRun({
              text: line.text,
              font: 'Courier New',
              size: 24,
              italics: true,
            }),
          ],
        })
      );
    } else if (line.type === 'dialogue') {
      children.push(
        new Paragraph({
          indent: { left: 1440, right: 1440 }, // 1.0 inch left and right indent
          children: [
            new TextRun({
              text: line.text,
              font: 'Courier New',
              size: 24,
            }),
          ],
        })
      );
    } else if (line.type === 'transition') {
      children.push(
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          spacing: { before: 160, after: 160 },
          children: [
            new TextRun({
              text: line.text,
              font: 'Courier New',
              size: 24,
            }),
          ],
        })
      );
    } else {
      children.push(
        new Paragraph({
          spacing: { after: 120 },
          children: [
            new TextRun({
              text: line.text,
              font: 'Courier New',
              size: 24,
            }),
          ],
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(`${sanitizeFilename(project.name)}.docx`, blob);
}

/**
 * Export Screenplay to Formatted Plain Text (.txt)
 */
export function exportScreenplayToTXT(scriptText: string, project: ProjectMetadata) {
  const classified = classifyScreenplayLines(scriptText);
  const formattedLines: string[] = [
    `================================================================`,
    `  ${project.name.toUpperCase()}`,
    `  Written by ${project.author || 'Screenwriter'}`,
    `  Generated by DraftCraft`,
    `================================================================`,
    ``,
  ];

  for (const line of classified) {
    if (line.type === 'empty') {
      formattedLines.push('');
    } else if (line.type === 'scene_heading') {
      formattedLines.push(line.text);
    } else if (line.type === 'character') {
      formattedLines.push(`                      ${line.text}`);
    } else if (line.type === 'parenthetical') {
      formattedLines.push(`                ${line.text}`);
    } else if (line.type === 'dialogue') {
      formattedLines.push(`          ${line.text}`);
    } else if (line.type === 'transition') {
      formattedLines.push(`                                                  ${line.text}`);
    } else {
      formattedLines.push(line.text);
    }
  }

  const blob = new Blob([formattedLines.join('\n')], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(`${sanitizeFilename(project.name)}.txt`, blob);
}

/**
 * Export Screenplay to Final Draft (.fdx)
 */
export function exportScreenplayToFDX(scriptText: string, project: ProjectMetadata) {
  const fdxXml = exportTextToFDX(scriptText, project.name);
  const blob = new Blob([fdxXml], { type: 'application/xml;charset=utf-8' });
  triggerBlobDownload(`${sanitizeFilename(project.name)}.fdx`, blob);
}

/**
 * Export Screenplay to Fountain (.fountain)
 */
export function exportScreenplayToFountain(scriptText: string, project: ProjectMetadata) {
  const fountainHeader = `Title: ${project.name}\nCredit: Written by\nAuthor: ${project.author || 'Screenwriter'}\nDraft date: ${new Date().toLocaleDateString()}\n\n`;
  const content = scriptText.startsWith('Title:') ? scriptText : fountainHeader + scriptText;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(`${sanitizeFilename(project.name)}.fountain`, blob);
}
