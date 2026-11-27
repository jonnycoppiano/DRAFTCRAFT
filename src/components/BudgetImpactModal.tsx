import React, { useState } from 'react';
import { BudgetImpactRecommendation, BudgetTierConfig } from '../types/script';
import { formatCurrency } from '../utils/screenplayParser';
import {
  TrendingDown,
  Target,
  Sparkles,
  CheckCircle2,
  X,
  ArrowRight,
  ShieldCheck,
  Check,
} from 'lucide-react';

interface BudgetImpactModalProps {
  isOpen: boolean;
  onClose: () => void;
  recommendations: BudgetImpactRecommendation[];
  currentBudget: number;
  targetBudget: number;
  onUpdateTargetBudget: (target: number) => void;
  onApplyRecommendation: (rec: BudgetImpactRecommendation) => void;
  tier: BudgetTierConfig;
}

export const BudgetImpactModal: React.FC<BudgetImpactModalProps> = ({
  isOpen,
  onClose,
  recommendations,
  currentBudget,
  targetBudget,
  onUpdateTargetBudget,
  onApplyRecommendation,
  tier,
}) => {
  const [editingTarget, setEditingTarget] = useState<string>(targetBudget.toString());

  if (!isOpen) return null;

  const budgetDelta = currentBudget - targetBudget;
  const isOverBudget = budgetDelta > 0;
  const totalPotentialSavings = recommendations.reduce((acc, r) => acc + (r.applied ? 0 : r.estimatedSavings), 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/70">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <TrendingDown className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-100">
                Budget Impact Mode
              </h2>
              <p className="text-xs text-neutral-400">
                Adapt your creative screenplay decisions directly to your financing reality.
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Target Budget Comparison Card */}
          <div className="bg-neutral-950/80 border border-neutral-800 rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-[11px] text-neutral-400 uppercase tracking-wider font-semibold">
                  Financing Target vs Current Projection
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-2xl font-bold font-mono-numbers text-neutral-100">
                    {formatCurrency(currentBudget)}
                  </span>
                  <ArrowRight className="w-4 h-4 text-neutral-600" />
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-neutral-400">Target:</span>
                    <input
                      type="number"
                      value={editingTarget}
                      onChange={(e) => {
                        setEditingTarget(e.target.value);
                        const val = parseFloat(e.target.value);
                        if (!isNaN(val) && val > 0) {
                          onUpdateTargetBudget(val);
                        }
                      }}
                      className="w-28 bg-neutral-900 border border-neutral-700 rounded px-2 py-0.5 text-emerald-400 font-mono-numbers font-bold text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <div className="text-[11px] text-neutral-400">Budget Variance</div>
                <div
                  className={`text-lg font-bold font-mono-numbers ${
                    isOverBudget ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {isOverBudget ? `+$${budgetDelta.toLocaleString()} Over` : `-$${Math.abs(budgetDelta).toLocaleString()} Under`}
                </div>
              </div>
            </div>

            {/* Progress bar towards target */}
            <div className="mt-4">
              <div className="flex justify-between text-[11px] text-neutral-500 mb-1 font-mono-numbers">
                <span>Identified Available Reductions: {formatCurrency(totalPotentialSavings)}</span>
                <span>Tier: {tier.name.split(' ')[0]}</span>
              </div>
              <div className="w-full h-2 bg-neutral-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.round((targetBudget / Math.max(1, currentBudget)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Recommendations List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                <span>Verified Creative & Logistical Savings</span>
              </div>
              <span className="text-xs text-neutral-400 font-mono-numbers">
                {recommendations.length} Proposals Available
              </span>
            </div>

            {recommendations.length > 0 ? (
              recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className={`p-4 rounded-xl border transition-all ${
                    rec.applied
                      ? 'bg-emerald-950/20 border-emerald-500/30'
                      : 'bg-neutral-950/70 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">
                          {rec.category}
                        </span>
                        <h3 className="text-sm font-bold text-neutral-200">
                          {rec.title}
                        </h3>
                      </div>
                      <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
                        {rec.description}
                      </p>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <div className="text-xs font-mono-numbers font-bold text-emerald-400">
                        Save ~{formatCurrency(rec.estimatedSavings)}
                      </div>
                      <div className="text-[10px] text-neutral-500">
                        {rec.confidence} Confidence
                      </div>
                    </div>
                  </div>

                  {/* Creative Tradeoff */}
                  <div className="p-2.5 rounded bg-neutral-900/80 border border-neutral-850 text-xs text-neutral-300 mb-3">
                    <strong className="text-teal-400">Creative Tradeoff: </strong>
                    <span>{rec.creativeImpact}</span>
                  </div>

                  {/* Action Button */}
                  <div className="flex justify-end">
                    <button
                      onClick={() => onApplyRecommendation(rec)}
                      disabled={rec.applied}
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        rec.applied
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                          : 'bg-teal-400 hover:bg-teal-300 text-neutral-950 font-semibold shadow-sm'
                      }`}
                    >
                      {rec.applied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Applied to Script</span>
                        </>
                      ) : (
                        <>
                          <span>Apply Recommendation</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-xs text-neutral-500 bg-neutral-950/40 rounded-xl border border-neutral-800">
                Your current screenplay structure is already exceptionally lean for this budget tier!
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-neutral-800 bg-neutral-950/60 flex items-center justify-between text-xs text-neutral-400">
          <span>AI proposes · Budget engine calculates · You approve</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-lg transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
