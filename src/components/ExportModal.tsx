import React, { useState } from 'react';
import { BudgetTopSheet, ParsedScene, CharacterProfile, ProjectMetadata } from '../types/script';
import {
  exportScreenplayToPDF,
  exportProductionBinderToPDF,
  exportScreenplayToDOCX,
  exportScreenplayToTXT,
  exportScreenplayToFDX,
  exportScreenplayToFountain,
  triggerBlobDownload,
  sanitizeFilename,
} from '../utils/documentIo';
import {
  Download,
  X,
  FileSpreadsheet,
  FileText,
  Printer,
  Film,
  FileCode,
  Check,
} from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  scriptText: string;
  project: ProjectMetadata;
  topSheet: BudgetTopSheet;
  scenes: ParsedScene[];
  characters: CharacterProfile[];
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  scriptText,
  project,
  topSheet,
  scenes,
  characters,
}) => {
  const [recentExport, setRecentExport] = useState<string | null>(null);

  if (!isOpen) return null;

  const markExported = (key: string) => {
    setRecentExport(key);
    setTimeout(() => setRecentExport(null), 2000);
  };

  const handleExportScreenplayPDF = () => {
    exportScreenplayToPDF(scriptText, project);
    markExported('script-pdf');
  };

  const handleExportBinderPDF = () => {
    exportProductionBinderToPDF(project, topSheet, scenes, characters);
    markExported('binder-pdf');
  };

  const handleExportDOCX = async () => {
    await exportScreenplayToDOCX(scriptText, project);
    markExported('docx');
  };

  const handleExportFDX = () => {
    exportScreenplayToFDX(scriptText, project);
    markExported('fdx');
  };

  const handleExportTXT = () => {
    exportScreenplayToTXT(scriptText, project);
    markExported('txt');
  };

  const handleExportFountain = () => {
    exportScreenplayToFountain(scriptText, project);
    markExported('fountain');
  };

  const handleDownloadBudgetCSV = () => {
    let csv = 'Account Code,Account Category,Line Item,Projected Cost,Formula / Assumptions\n';
    topSheet.auditTrail.forEach((item) => {
      csv += `${item.accountCode},"${item.category}","${item.name}",${item.amount},"${item.formula.replace(/"/g, '""')}"\n`;
    });
    csv += `9999,"Grand Total","GRAND TOTAL PROJECTED BUDGET",${topSheet.grandTotal},"Total Projected Spend"\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    triggerBlobDownload(`${sanitizeFilename(project.name)}_budget_top_sheet.csv`, blob);
    markExported('budget-csv');
  };

  const handleDownloadSceneBreakdownCSV = () => {
    let csv = 'Scene #,Persistent ID,INT/EXT,Location,Time,Length,Characters,Extras,Required Gear,Estimated Cost\n';
    scenes.forEach((s) => {
      const chars = `"${s.characters.map((c) => c.name).join(', ')}"`;
      const gear = `"${s.requiredEquipment.join('; ')}"`;
      csv += `${s.number},${s.id},${s.intExt},"${s.location}",${s.timeOfDay},"${s.pageDisplay}",${chars},${s.detectedExtrasCount},${gear},${s.costBreakdown.totalSceneCost}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    triggerBlobDownload(`${sanitizeFilename(project.name)}_scene_breakdowns.csv`, blob);
    markExported('scene-csv');
  };

  const handleDownloadJSON = () => {
    const jsonStr = JSON.stringify(project, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    triggerBlobDownload(`${sanitizeFilename(project.name)}_draftcraft_backup.json`, blob);
    markExported('json');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-800 flex items-center justify-center text-teal-400">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-100">DraftCraft Export Suite</h2>
              <p className="text-xs text-neutral-400">
                Download your screenplay and production budgets in PDF, Word (.docx), Final Draft (.fdx), TXT, Fountain, and CSV.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* Group 1: Screenplay Document Formats */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Screenplay Document Formats (.pdf, .docx, .fdx, .txt, .fountain)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Screenplay PDF */}
              <button
                onClick={handleExportScreenplayPDF}
                className="p-3.5 text-left bg-neutral-950/70 border border-neutral-800 hover:border-teal-500/50 rounded-xl transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center font-mono-numbers font-bold shrink-0">
                    PDF
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-neutral-200 group-hover:text-teal-400 transition-colors truncate">
                      Screenplay PDF (.pdf)
                    </div>
                    <div className="text-neutral-400 text-[11px] mt-0.5 truncate">
                      12pt Courier with title page & pagination
                    </div>
                  </div>
                </div>
                {recentExport === 'script-pdf' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Download className="w-4 h-4 text-neutral-400 group-hover:text-teal-400 shrink-0" />
                )}
              </button>

              {/* Word DOCX */}
              <button
                onClick={handleExportDOCX}
                className="p-3.5 text-left bg-neutral-950/70 border border-neutral-800 hover:border-teal-500/50 rounded-xl transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center font-mono-numbers font-bold shrink-0">
                    DOCX
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-neutral-200 group-hover:text-teal-400 transition-colors truncate">
                      Microsoft Word (.docx)
                    </div>
                    <div className="text-neutral-400 text-[11px] mt-0.5 truncate">
                      Editable Word / Google Docs screenplay
                    </div>
                  </div>
                </div>
                {recentExport === 'docx' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Download className="w-4 h-4 text-neutral-400 group-hover:text-teal-400 shrink-0" />
                )}
              </button>

              {/* Final Draft FDX */}
              <button
                onClick={handleExportFDX}
                className="p-3.5 text-left bg-neutral-950/70 border border-neutral-800 hover:border-teal-500/50 rounded-xl transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center font-mono-numbers font-bold shrink-0">
                    FDX
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-neutral-200 group-hover:text-teal-400 transition-colors truncate">
                      Final Draft (.fdx)
                    </div>
                    <div className="text-neutral-400 text-[11px] mt-0.5 truncate">
                      Native XML for Final Draft 10–13
                    </div>
                  </div>
                </div>
                {recentExport === 'fdx' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Download className="w-4 h-4 text-neutral-400 group-hover:text-teal-400 shrink-0" />
                )}
              </button>

              {/* Plain Text TXT */}
              <button
                onClick={handleExportTXT}
                className="p-3.5 text-left bg-neutral-950/70 border border-neutral-800 hover:border-teal-500/50 rounded-xl transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-neutral-800 text-neutral-300 flex items-center justify-center font-mono-numbers font-bold shrink-0">
                    TXT
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-neutral-200 group-hover:text-teal-400 transition-colors truncate">
                      Formatted Text (.txt)
                    </div>
                    <div className="text-neutral-400 text-[11px] mt-0.5 truncate">
                      Universal indented plain-text script
                    </div>
                  </div>
                </div>
                {recentExport === 'txt' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Download className="w-4 h-4 text-neutral-400 group-hover:text-teal-400 shrink-0" />
                )}
              </button>

              {/* Fountain */}
              <button
                onClick={handleExportFountain}
                className="p-3.5 text-left bg-neutral-950/70 border border-neutral-800 hover:border-teal-500/50 rounded-xl transition-colors flex items-center justify-between group sm:col-span-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-neutral-200 group-hover:text-teal-400 transition-colors truncate">
                      Fountain Screenplay (.fountain)
                    </div>
                    <div className="text-neutral-400 text-[11px] mt-0.5 truncate">
                      Portable open-standard screenplay format for Highland, Fade In, and WriterDuet
                    </div>
                  </div>
                </div>
                {recentExport === 'fountain' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Download className="w-4 h-4 text-neutral-400 group-hover:text-teal-400 shrink-0" />
                )}
              </button>
            </div>
          </div>

          {/* Group 2: Production Budget & Breakdown Exports */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Production Budget & Breakdown Reports (.pdf, .csv, .json)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Production Binder PDF */}
              <button
                onClick={handleExportBinderPDF}
                className="p-3.5 text-left bg-neutral-950/70 border border-neutral-800 hover:border-teal-500/50 rounded-xl transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-mono-numbers font-bold shrink-0">
                    PDF
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-neutral-200 group-hover:text-teal-400 transition-colors truncate">
                      Production Budget Binder (.pdf)
                    </div>
                    <div className="text-neutral-400 text-[11px] mt-0.5 truncate">
                      Top Sheet, formulas, cast rates & scenes
                    </div>
                  </div>
                </div>
                {recentExport === 'binder-pdf' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Download className="w-4 h-4 text-neutral-400 group-hover:text-teal-400 shrink-0" />
                )}
              </button>

              {/* Top Sheet CSV */}
              <button
                onClick={handleDownloadBudgetCSV}
                className="p-3.5 text-left bg-neutral-950/70 border border-neutral-800 hover:border-teal-500/50 rounded-xl transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-neutral-200 group-hover:text-teal-400 transition-colors truncate">
                      Budget Top Sheet (.csv)
                    </div>
                    <div className="text-neutral-400 text-[11px] mt-0.5 truncate">
                      Accounts 1000–4000 for Excel / Sheets
                    </div>
                  </div>
                </div>
                {recentExport === 'budget-csv' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Download className="w-4 h-4 text-neutral-400 group-hover:text-teal-400 shrink-0" />
                )}
              </button>

              {/* Scene Breakdown CSV */}
              <button
                onClick={handleDownloadSceneBreakdownCSV}
                className="p-3.5 text-left bg-neutral-950/70 border border-neutral-800 hover:border-teal-500/50 rounded-xl transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Film className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-neutral-200 group-hover:text-teal-400 transition-colors truncate">
                      Scene Breakdowns (.csv)
                    </div>
                    <div className="text-neutral-400 text-[11px] mt-0.5 truncate">
                      1st AD breakdown & gear spreadsheet
                    </div>
                  </div>
                </div>
                {recentExport === 'scene-csv' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Download className="w-4 h-4 text-neutral-400 group-hover:text-teal-400 shrink-0" />
                )}
              </button>

              {/* JSON Project Backup */}
              <button
                onClick={handleDownloadJSON}
                className="p-3.5 text-left bg-neutral-950/70 border border-neutral-800 hover:border-teal-500/50 rounded-xl transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center shrink-0">
                    <FileCode className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-neutral-200 group-hover:text-teal-400 transition-colors truncate">
                      DraftCraft Backup (.json)
                    </div>
                    <div className="text-neutral-400 text-[11px] mt-0.5 truncate">
                      Full project state & overrides backup
                    </div>
                  </div>
                </div>
                {recentExport === 'json' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Download className="w-4 h-4 text-neutral-400 group-hover:text-teal-400 shrink-0" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-neutral-800 bg-neutral-950/60 flex items-center justify-between">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-neutral-200 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Browser Print Dialog</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-lg text-xs transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
