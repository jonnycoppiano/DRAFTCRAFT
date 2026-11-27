import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

app.use(express.json({ limit: '25mb' }));

// Server-side Google GenAI instance
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Document parsing endpoint for PDF and DOCX files
app.post('/api/parse-document', async (req: Request, res: Response): Promise<void> => {
  try {
    const { filename, base64Data } = req.body;
    if (!base64Data) {
      res.status(400).json({ error: 'Missing file data' });
      return;
    }

    const buffer = Buffer.from(base64Data, 'base64');
    const lowerName = (filename || '').toLowerCase();

    if (lowerName.endsWith('.docx')) {
      const mammoth = await import('mammoth');
      const result = await mammoth.extractRawText({ buffer });
      res.json({
        success: true,
        text: (result.value || '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(),
      });
      return;
    }

    if (lowerName.endsWith('.pdf')) {
      const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const uint8Array = new Uint8Array(buffer);
      const loadingTask = pdfjsLib.getDocument({ data: uint8Array });
      const pdfDoc = await loadingTask.promise;

      let extractedTitle = '';
      let extractedAuthor = '';
      const pagesOutput: string[] = [];

      for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        const page = await pdfDoc.getPage(pageNum);
        const textContent = await page.getTextContent();

        // Group text items by Y coordinate to preserve screenplay line structure
        const lineMap = new Map<number, { x: number; str: string }[]>();
        for (const item of textContent.items as any[]) {
          if (!item.str) continue;
          const y = Math.round(item.transform[5] / 3) * 3; // bucket within 3pt vertical tolerance
          const x = Math.round(item.transform[4] || 0);
          if (!lineMap.has(y)) {
            lineMap.set(y, []);
          }
          lineMap.get(y)!.push({ x, str: item.str });
        }

        // Sort lines top-to-bottom (descending Y in PDF coordinates)
        const sortedYs = Array.from(lineMap.keys()).sort((a, b) => b - a);

        // Check if Page 1 is a standalone Title Page (contains no INT. / EXT. sluglines)
        if (pageNum === 1 && pdfDoc.numPages > 1) {
          const allP1Text = (textContent.items as any[]).map((i) => i.str).join(' ');
          const hasSlug = /^(INT|EXT|INT\/EXT|INT\.\/EXT\.|I\/E)[\.\s]/im.test(allP1Text);
          if (!hasSlug) {
            for (const y of sortedYs) {
              const segs = lineMap.get(y)!.sort((a, b) => a.x - b.x);
              const t = segs.map((s) => s.str).join(' ').trim();
              if (!extractedTitle && t && y > 300 && t.length < 50 && !t.includes('by') && !t.includes('Written')) {
                extractedTitle = t;
              } else if (
                t.toLowerCase().includes('written by') ||
                t.toLowerCase().includes('by ') ||
                t.toLowerCase().includes('partnership') ||
                t.toLowerCase().includes('draft') ||
                t.toLowerCase().includes('group')
              ) {
                if (!extractedAuthor) extractedAuthor = t.replace(/^(written by|by)\s*:?\s*/i, '').trim();
              }
            }
            // Skip title page from raw script lines to keep Scene 1 clean
            continue;
          }
        }

        const pageLines: string[] = [];
        let prevY: number | null = null;

        for (const y of sortedYs) {
          const segs = lineMap.get(y)!.sort((a, b) => a.x - b.x);
          const minX = segs[0].x;
          const lineText = segs.map((s) => s.str).join(' ').trim();
          if (!lineText) continue;

          // Strip header page numbers at top-right (e.g. "2.", "3.", "22.")
          if (y >= 735 && minX > 480 && /^\d+\.?$/.test(lineText)) {
            continue;
          }

          // Add blank line when vertical gap indicates a paragraph break (> 18pt)
          if (prevY !== null && prevY - y > 18) {
            pageLines.push('');
          }
          prevY = y;

          // Industry-standard screenplay indentation based on PDF coordinates
          // In 10-cpi Courier: Left margin = 108pt (0 spaces).
          // Transitions (X >= 390): 45 spaces
          // Centered Act / Title headers (270 <= X <= 350): 26 spaces
          // Character names (225 <= X < 275): 20 spaces
          // Parentheticals (185 <= X < 225): 15 spaces
          // Dialogue (135 <= X < 185): 10 spaces
          let indent = '';
          if (minX >= 390) {
            indent = '                                             '; // 45 spaces
          } else if (
            minX >= 270 &&
            minX <= 350 &&
            lineText === lineText.toUpperCase() &&
            lineText.length < 32 &&
            !lineText.includes(' - ')
          ) {
            indent = '                          '; // 26 spaces
          } else if (minX >= 225 && minX < 275) {
            indent = '                    '; // 20 spaces
          } else if (minX >= 185 && minX < 225) {
            indent = '               '; // 15 spaces
          } else if (minX >= 135 && minX < 185) {
            indent = '          '; // 10 spaces
          }

          pageLines.push(indent + lineText);
        }

        pagesOutput.push(pageLines.join('\n'));
      }

      res.json({
        success: true,
        text: pagesOutput.join('\n\n').trim(),
        title: extractedTitle,
        author: extractedAuthor,
      });
      return;
    }

    res.json({
      success: true,
      text: buffer.toString('utf-8'),
    });
  } catch (error: any) {
    console.error('Document parse error:', error);
    res.status(500).json({
      error: error?.message || 'Failed to parse document on server',
    });
  }
});

// Production auditing endpoint
app.post('/api/ai/audit-script', async (req: Request, res: Response): Promise<void> => {
  try {
    const { scriptTitle, scriptText, scenesSummary, budgetTier, currentTotal } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      res.json({
        success: true,
        source: 'local_heuristic',
        analysis: generateHeuristicAnalysis(scenesSummary, budgetTier, currentTotal),
      });
      return;
    }

    const prompt = `You are an elite veteran Line Producer and Production Accountant (DGA/PGA).
Analyze this complete screenplay and structured scene breakdown to identify logistical risks, budget traps, and concrete cost-saving opportunities.

Script Title: "${scriptTitle || 'Untitled Screenplay'}"
Budget Tier: ${budgetTier || 'Indie Standard'}
Current Projected Budget: $${currentTotal?.toLocaleString() || 'N/A'}

Full Scene Breakdown Data (${scenesSummary?.length || 0} scenes):
${JSON.stringify(scenesSummary || [], null, 2)}

Full Screenplay Text Excerpt (first 25,000 chars):
${(scriptText || '').slice(0, 25000)}

Provide a rigorous structured production audit in valid JSON format matching this schema:
{
  "source": "gemini_flash",
  "logisticsAudit": [
    {
      "category": "Locations" | "Cast" | "Night Shoots" | "Stunts & VFX" | "Equipment",
      "severity": "high" | "medium" | "low",
      "issue": "detailed description of the risk, affected scenes, or cost multiplier",
      "recommendation": "concrete practical solution to save money without compromising story"
    }
  ],
  "costReductionSuggestions": [
    {
      "action": "e.g. Combine Scene 3 & Scene 7 into a single location",
      "estimatedSavings": "$5,000 - $12,000",
      "impact": "Eliminates 1 company move and 1 location permit fee"
    }
  ],
  "shootingScheduleRecommendation": {
    "estimatedDays": 12,
    "pagesPerDay": 3.8,
    "pacingComment": "explanation of shooting ratio and schedule feasibility"
  },
  "producerNote": "2-3 sentences of executive advice from the Line Producer"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '{}';
    let parsedData;
    try {
      parsedData = JSON.parse(text);
      parsedData.source = 'gemini_flash';
    } catch {
      parsedData = generateHeuristicAnalysis(scenesSummary, budgetTier, currentTotal);
    }

    res.json({
      success: true,
      source: 'gemini_flash',
      analysis: parsedData,
    });
  } catch (error: any) {
    console.error('Gemini script audit error, switching to rule-based heuristic engine:', error?.message);
    const fallback = generateHeuristicAnalysis(req.body.scenesSummary, req.body.budgetTier, req.body.currentTotal);
    res.json({
      success: true,
      source: 'local_heuristic',
      analysis: fallback,
      errorNotice: error?.message || 'Generated via built-in production rules engine',
    });
  }
});

// Heuristic fallback engine in case Gemini API is unconfigured or rate limited
function generateHeuristicAnalysis(scenes: any[] = [], tier: string = 'Indie', currentBudget: number = 250000) {
  const nightScenes = (scenes || []).filter((s) => s.timeOfDay === 'NIGHT');
  // Fixed bug: correctly check if intExt contains 'EXT' (matches 'EXT.', 'EXT', 'INT./EXT.')
  const extScenes = (scenes || []).filter((s) => s.intExt && s.intExt.includes('EXT'));
  const totalScenes = scenes?.length || 1;

  const uniqueLocations = new Set((scenes || []).map((s) => (s.location || '').toUpperCase().trim())).size;

  return {
    source: 'local_heuristic' as const,
    logisticsAudit: [
      {
        category: 'Night Shoots',
        severity: (nightScenes.length > 2 ? 'high' : 'medium') as 'high' | 'medium',
        issue: `${nightScenes.length} scene${nightScenes.length !== 1 ? 's' : ''} set at night require overnight crew penalties, generator trucks, and heavy HMI/LED lighting rigs.`,
        recommendation: 'Evaluate converting at least 1 or 2 night scenes to dusk, magic hour, or interior night to save on generator fuel and turnaround time.',
      },
      {
        category: 'Locations',
        severity: (uniqueLocations > totalScenes * 0.6 ? 'high' : 'medium') as 'high' | 'medium',
        issue: `Script features ${uniqueLocations} distinct physical locations across ${totalScenes} scenes. Company moves cost $3,500–$6,000 per relocation in lost shoot hours.`,
        recommendation: 'Consolidate secondary dialogue scenes into your hero location to bundle shooting days and avoid mid-day company moves.',
      },
      {
        category: 'Equipment',
        severity: (extScenes.length > 2 ? 'medium' : 'low') as 'medium' | 'low',
        issue: `${extScenes.length} exterior scene${extScenes.length !== 1 ? 's' : ''} will require weather protection, mobile generator power, and specialized audio wind-baffling packages.`,
        recommendation: 'Schedule exterior scenes sequentially to rent the high-capacity grip truck only for that concentrated block.',
      },
    ],
    costReductionSuggestions: [
      {
        action: 'Location Clustering & Block Shooting',
        estimatedSavings: '$8,000 – $15,000',
        impact: 'Group all interior dialogue scenes into single-day setups, eliminating setup strike and travel overhead.',
      },
      {
        action: 'Day-Player Cast Scheduling Optimization',
        estimatedSavings: '$3,500 – $7,000',
        impact: 'Condense supporting characters with under 5 lines to 1 or 2 consecutive shoot days to minimize SAG hold fees.',
      },
      {
        action: 'Exterior Night To Interior Daylight Conversion',
        estimatedSavings: '$6,000 – $10,000',
        impact: 'Shifts overnight 12-hour turnaround union pay bumps back to standard day-rate labor brackets.',
      },
    ],
    shootingScheduleRecommendation: {
      estimatedDays: Math.max(2, Math.ceil(totalScenes / 2.8)),
      pagesPerDay: 3.8,
      pacingComment: `Based on an average of ~3.8 pages per production day with allowances for ${nightScenes.length} night setup${nightScenes.length !== 1 ? 's' : ''}.`,
    },
    producerNote: 'Carefully protect your contingency reserve. On indie productions, 60% of budget overruns stem from uncontrolled company moves and overtime during exterior night setups.',
  };
}

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`DraftCraft server running on http://0.0.0.0:${PORT}`);
    });
  } else {
    // Vite dev server middleware with attached HTTP server for HMR WebSockets
    const http = await import('http');
    const httpServer = http.createServer(app);

    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // HMR is disabled in this environment; serve a WebSocket-free @vite/client shim
    // preserving style injection and HMR context APIs without opening dead sockets.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);

    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`DraftCraft server running on http://0.0.0.0:${PORT}`);
    });
  }
}

startServer();
