import React from 'react';
import { AIScriptAudit, BudgetTierConfig } from '../types/script';
import {
  Sparkles,
  X,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  Calendar,
  DollarSign,
  ShieldAlert,
  Copy,
  Check,
  Bot,
  Cpu,
} from 'lucide-react';

interface AIAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  auditData: AIScriptAudit | null;
  isLoading: boolean;
  budgetTier: BudgetTierConfig;
  onRunAudit: () => void;
  onOpenBudgetImpact: () => void;
}

export const AIAuditModal: React.FC<AIAuditModalProps> = ({
  isOpen,
  onClose,
  auditData,
  isLoading,
  budgetTier,
  onRunAudit,
  onOpenBudgetImpact,
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const copyToClipboard = () => {
    if (!auditData) return;
    const text = `DRAFTCRAFT - LINE PRODUCER SCRIPT AUDIT\n\n` +
      `SOURCE: ${auditData.source === 'gemini_flash' ? 'Google Gemini 2.5 Flash' : 'Built-in Production Rules Engine'}\n\n` +
      `PRODUCER NOTE:\n${auditData.producerNote}\n\n` +
      `LOGISTICS AUDIT RISKS:\n` +
      auditData.logisticsAudit.map(a => `[${a.severity.toUpperCase()}] ${a.category}: ${a.issue}\nRECOMMENDATION: ${a.recommendation}`).join('\n\n') +
      `\n\nCOST REDUCTION SUGGESTIONS:\n` +
      auditData.costReductionSuggestions.map(s => `• ${s.action} (Est. Savings: ${s.estimatedSavings})\n  Impact: ${s.impact}`).join('\n');
    
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isGemini = auditData?.source === 'gemini_flash';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-neutral-100">
                  Line Producer Script & Budget Audit
                </h2>
                {auditData && !isLoading && (
                  <span
                    className={`flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded ${
                      isGemini
                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                        : 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                    }`}
                  >
                    {isGemini ? <Bot className="w-3 h-3" /> : <Cpu className="w-3 h-3" />}
                    <span>{isGemini ? 'Gemini AI Analysis' : 'Rules Engine'}</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-400">
                Full-screenplay audit checking night shooting risks, company moves, and budget overruns.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {auditData && !isLoading && (
              <button
                onClick={copyToClipboard}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-neutral-300 hover:text-white bg-neutral-800 hover:bg-neutral-700 rounded-lg transition-colors border border-neutral-700"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Report'}</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-12 h-12 rounded-full border-2 border-teal-400 border-t-transparent animate-spin" />
              <div>
                <h3 className="text-sm font-semibold text-neutral-200">
                  Scanning Entire Screenplay & Auditing Production Logistics...
                </h3>
                <p className="text-xs text-neutral-400 mt-1 max-w-sm">
                  Checking night setups, company relocations, cast holding days, and equipment package efficiencies.
                </p>
              </div>
            </div>
          ) : auditData ? (
            <>
              {/* Producer Executive Note */}
              <div className="bg-teal-500/10 border border-teal-500/20 rounded-xl p-4 text-xs">
                <div className="flex items-center gap-2 text-teal-300 font-semibold mb-1">
                  <Sparkles className="w-4 h-4" />
                  <span>Executive Line Producer Analysis</span>
                </div>
                <p className="text-neutral-300 leading-relaxed">
                  {auditData.producerNote}
                </p>
              </div>

              {/* Schedule Recommendation */}
              <div className="bg-neutral-950/70 border border-neutral-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs font-mono-numbers">
                <div>
                  <div className="text-neutral-400">Target Shoot Pace</div>
                  <div className="text-base font-bold text-neutral-100 mt-0.5">
                    {auditData.shootingScheduleRecommendation.estimatedDays} Production Days
                  </div>
                  <div className="text-[11px] text-neutral-500">
                    ~{auditData.shootingScheduleRecommendation.pagesPerDay} pages / day
                  </div>
                </div>
                <p className="text-neutral-400 text-xs sm:max-w-md font-sans">
                  {auditData.shootingScheduleRecommendation.pacingComment}
                </p>
              </div>

              {/* Cost Reduction Opportunities & Budget Impact CTA */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-neutral-300 uppercase tracking-wider">
                    <TrendingDown className="w-4 h-4 text-emerald-400" />
                    <span>Cost Reduction Opportunities</span>
                  </div>
                  <button
                    onClick={() => {
                      onClose();
                      onOpenBudgetImpact();
                    }}
                    className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold"
                  >
                    Open Budget Impact Mode →
                  </button>
                </div>

                <div className="space-y-2.5">
                  {auditData.costReductionSuggestions.map((sug, i) => (
                    <div
                      key={i}
                      className="p-3.5 bg-neutral-950/70 border border-neutral-800 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-neutral-200">{sug.action}</div>
                        <div className="text-neutral-400 text-[11px] mt-0.5">{sug.impact}</div>
                      </div>
                      <div className="shrink-0 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono-numbers font-semibold px-2.5 py-1 rounded">
                        Save {sug.estimatedSavings}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Logistical Risk Audits */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-neutral-300 uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4 text-teal-400" />
                  <span>Identified Budget Traps & Logistical Multipliers</span>
                </div>

                <div className="space-y-2.5">
                  {auditData.logisticsAudit.map((item, i) => (
                    <div
                      key={i}
                      className="p-3.5 bg-neutral-950/70 border border-neutral-800 rounded-lg space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono-numbers ${
                              item.severity === 'high'
                                ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                                : item.severity === 'medium'
                                ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                                : 'bg-neutral-800 text-neutral-300'
                            }`}
                          >
                            {item.severity} Risk
                          </span>
                          <span className="font-semibold text-neutral-200">{item.category}</span>
                        </div>
                      </div>

                      <p className="text-neutral-300">{item.issue}</p>
                      <div className="text-neutral-400 text-[11px] bg-neutral-900/80 p-2 rounded border border-neutral-850">
                        <strong className="text-teal-400">Recommendation:</strong> {item.recommendation}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="py-16 text-center space-y-4">
              <p className="text-xs text-neutral-400">
                Click below to analyze current scenes for night shoots, company moves, and budget optimizations.
              </p>
              <button
                onClick={onRunAudit}
                className="px-4 py-2 bg-teal-400 hover:bg-teal-300 text-neutral-950 font-semibold rounded-lg text-xs transition-colors"
              >
                Run Line Producer Audit
              </button>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-neutral-800 bg-neutral-950/60 flex items-center justify-between text-xs text-neutral-400">
          <span>Tier: {budgetTier.name}</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
