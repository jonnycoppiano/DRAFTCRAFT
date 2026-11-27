import React from 'react';
import { BudgetLineItemExplanation } from '../types/script';
import { formatCurrency } from '../utils/screenplayParser';
import { Calculator, X } from 'lucide-react';

interface BudgetFormulaAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  auditTrail: BudgetLineItemExplanation[];
  selectedItemCode?: string | null;
}

export const BudgetFormulaAuditModal: React.FC<BudgetFormulaAuditModalProps> = ({
  isOpen,
  onClose,
  auditTrail,
  selectedItemCode,
}) => {
  const [filterQuery, setFilterQuery] = React.useState('');

  if (!isOpen) return null;

  const filteredItems = auditTrail.filter((item) => {
    if (!filterQuery) return true;
    const q = filterQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.accountCode.includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/70">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-100">
                Budget Formula & Math Audit Trail
              </h2>
              <p className="text-xs text-neutral-400">
                Transparent breakdown of every line item: "Where did this number come from?"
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

        <div className="px-6 py-3 bg-neutral-950/50 border-b border-neutral-800">
          <input
            type="text"
            placeholder="Search account code or department name..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-1.5 text-xs text-neutral-200 focus:outline-none focus:border-teal-400"
          />
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {filteredItems.map((item) => {
            const isHighlighted = selectedItemCode === item.accountCode;
            return (
              <div
                key={item.accountCode}
                className={`p-4 rounded-xl border transition-all ${
                  isHighlighted
                    ? 'bg-teal-950/20 border-teal-500/50 shadow-md ring-1 ring-teal-500/30'
                    : 'bg-neutral-950/60 border-neutral-800'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono-numbers font-bold text-teal-400 bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800">
                      {item.accountCode}
                    </span>
                    <h3 className="text-sm font-semibold text-neutral-200">{item.name}</h3>
                    <span className="text-[10px] text-neutral-400">· {item.category}</span>
                  </div>
                  <div className="text-sm font-mono-numbers font-bold text-neutral-100">
                    {formatCurrency(item.amount)}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="p-2 rounded bg-neutral-900/90 border border-neutral-800 font-mono-numbers text-teal-300/90">
                    <strong className="text-neutral-400 font-sans">Formula: </strong>
                    {item.formula}
                  </div>
                  <div className="text-neutral-400 text-[11px]">
                    <strong className="text-neutral-300">Underlying Assumptions: </strong>
                    {item.assumptions}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3 border-t border-neutral-800 bg-neutral-950/70 flex justify-end">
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
