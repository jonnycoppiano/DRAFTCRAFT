import React, { useState } from 'react';
import { BudgetTopSheet, BudgetTierConfig, ParsedScene } from '../types/script';
import { BUDGET_TIERS, formatCurrency } from '../utils/screenplayParser';
import {
  DollarSign,
  Calendar,
  FileText,
  Clock,
  TrendingDown,
  ShieldCheck,
  Film,
  Layers,
  ChevronDown,
  ChevronUp,
  Percent,
  Calculator,
  Sliders,
  Check,
} from 'lucide-react';

interface BudgetDashboardProps {
  topSheet: BudgetTopSheet;
  currentTier: BudgetTierConfig;
  onChangeTier: (tierId: 'micro' | 'low' | 'indie' | 'studio' | 'custom') => void;
  onUpdateCustomTier?: (tier: BudgetTierConfig) => void;
  onOpenFormulaAudit: (itemCode?: string) => void;
  onOpenBudgetImpact: () => void;
  targetBudget: number;
  scenes: ParsedScene[];
  onSelectScene: (sceneId: string) => void;
}

export const BudgetDashboard: React.FC<BudgetDashboardProps> = ({
  topSheet,
  currentTier,
  onChangeTier,
  onUpdateCustomTier,
  onOpenFormulaAudit,
  onOpenBudgetImpact,
  targetBudget,
  scenes,
  onSelectScene,
}) => {
  const [taxIncentivePercent, setTaxIncentivePercent] = useState<number>(0);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    atl: true,
    btlProd: true,
    btlPost: true,
    fringes: true,
  });

  const [isEditingTier, setIsEditingTier] = useState(false);
  const [customCrewSize, setCustomCrewSize] = useState(currentTier.crewSizeEstimate.toString());
  const [customCrewRate, setCustomCrewRate] = useState(currentTier.crewDayRateAverage.toString());
  const [customPagesPerDay, setCustomPagesPerDay] = useState(currentTier.pagesPerDayTarget.toString());
  const [customContingency, setCustomContingency] = useState(currentTier.contingencyPercent.toString());

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const qualifiedExpenditure = topSheet.grandTotal * 0.75;
  const estimatedTaxCredit = Math.round(qualifiedExpenditure * (taxIncentivePercent / 100));
  const netBudget = topSheet.grandTotal - estimatedTaxCredit;

  const sortedScenesByCost = [...scenes].sort(
    (a, b) => b.costBreakdown.totalSceneCost - a.costBreakdown.totalSceneCost
  );

  const handleSaveCustomTier = () => {
    if (!onUpdateCustomTier) return;
    onUpdateCustomTier({
      ...currentTier,
      id: 'custom',
      name: 'Custom Production Profile',
      description: 'Filmmaker-defined labor brackets, crew sizes, and shooting ratios.',
      crewSizeEstimate: parseInt(customCrewSize, 10) || 12,
      crewDayRateAverage: parseFloat(customCrewRate) || 450,
      pagesPerDayTarget: parseFloat(customPagesPerDay) || 3.5,
      contingencyPercent: parseFloat(customContingency) || 10,
    });
    setIsEditingTier(false);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-neutral-950 p-6 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Title and Tier Selector Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-4 border-b border-neutral-800">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold tracking-tight text-neutral-100">
                Active Production Budget Top Sheet
              </h1>
              <button
                onClick={() => onOpenFormulaAudit()}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-teal-300 bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/30 rounded-lg transition-colors font-medium"
                title="Inspect math formulas behind each number"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Audit Formulas</span>
              </button>
            </div>
            <p className="text-xs text-neutral-400 mt-1">
              Double-count free film budgeting with explicit line-item formulas, SAG scale, and schedule-linked equipment rentals.
            </p>
          </div>

          {/* Budget Tier Switcher */}
          <div className="flex items-center gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800 shrink-0">
            {(Object.keys(BUDGET_TIERS) as Array<'micro' | 'low' | 'indie' | 'studio'>).map((tierKey) => {
              const tier = BUDGET_TIERS[tierKey];
              const isSelected = currentTier.id === tierKey;
              return (
                <button
                  key={tierKey}
                  onClick={() => onChangeTier(tierKey)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'bg-teal-500/20 text-teal-300 font-semibold border border-teal-500/30'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {tier.name.split(' ')[0]}
                </button>
              );
            })}
            <button
              onClick={() => setIsEditingTier(!isEditingTier)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                currentTier.id === 'custom'
                  ? 'bg-teal-500/20 text-teal-300 font-semibold border border-teal-500/30'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Custom Profile
            </button>
          </div>
        </div>

        {/* Custom Tier Drawer if expanded */}
        {isEditingTier && (
          <div className="p-5 bg-neutral-900 border border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-neutral-200">
                Custom Production Assumptions Profile
              </h2>
              <button
                onClick={handleSaveCustomTier}
                className="flex items-center gap-1 px-3 py-1 bg-teal-400 hover:bg-teal-300 text-neutral-950 font-semibold rounded text-xs transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Profile</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block text-neutral-400 mb-1">Crew Size (Headcount)</label>
                <input
                  type="number"
                  value={customCrewSize}
                  onChange={(e) => setCustomCrewSize(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded px-2.5 py-1.5 text-neutral-200 font-mono-numbers"
                />
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">Avg Crew Day Rate ($)</label>
                <input
                  type="number"
                  value={customCrewRate}
                  onChange={(e) => setCustomCrewRate(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded px-2.5 py-1.5 text-neutral-200 font-mono-numbers"
                />
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">Target Pages / Day</label>
                <input
                  type="number"
                  step="0.1"
                  value={customPagesPerDay}
                  onChange={(e) => setCustomPagesPerDay(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded px-2.5 py-1.5 text-neutral-200 font-mono-numbers"
                />
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">Contingency (%)</label>
                <input
                  type="number"
                  value={customContingency}
                  onChange={(e) => setCustomContingency(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded px-2.5 py-1.5 text-neutral-200 font-mono-numbers"
                />
              </div>
            </div>
          </div>
        )}

        {/* 4-KPI Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-neutral-400 text-xs mb-1.5">
              <span>Grand Total Projected</span>
              <DollarSign className="w-4 h-4 text-teal-400" />
            </div>
            <div className="text-2xl font-bold font-mono-numbers text-neutral-100">
              {formatCurrency(topSheet.grandTotal)}
            </div>
            <div className="text-[11px] text-neutral-500 mt-1">
              Target: {formatCurrency(targetBudget)}
            </div>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-neutral-400 text-xs mb-1.5">
              <span>Estimated Shoot Days</span>
              <Calendar className="w-4 h-4 text-teal-400" />
            </div>
            <div className="text-2xl font-bold font-mono-numbers text-neutral-100">
              {topSheet.estimatedProductionDays} <span className="text-sm font-normal text-neutral-400">Days</span>
            </div>
            <div className="text-[11px] text-neutral-500 mt-1">
              Pace: {currentTier.pagesPerDayTarget} pgs/day
            </div>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-neutral-400 text-xs mb-1.5">
              <span>Cost Per Script Page</span>
              <FileText className="w-4 h-4 text-teal-400" />
            </div>
            <div className="text-2xl font-bold font-mono-numbers text-neutral-100">
              {formatCurrency(topSheet.costPerPage)}
            </div>
            <div className="text-[11px] text-neutral-500 mt-1">
              {topSheet.totalPages} total pages
            </div>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-neutral-400 text-xs mb-1.5">
              <span>Cost Per Screen Minute</span>
              <Clock className="w-4 h-4 text-teal-400" />
            </div>
            <div className="text-2xl font-bold font-mono-numbers text-neutral-100">
              {formatCurrency(topSheet.costPerMinute)}
            </div>
            <div className="text-[11px] text-neutral-500 mt-1">
              ~60s runtime per page
            </div>
          </div>
        </div>

        {/* Budget Impact Mode Callout */}
        <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <TrendingDown className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-neutral-100">
                Budget Impact Mode Available
              </div>
              <div className="text-xs text-neutral-400">
                Identify location consolidations, night-to-day shifts, and cast optimizations to meet your target.
              </div>
            </div>
          </div>
          <button
            onClick={onOpenBudgetImpact}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-xs rounded-lg transition-colors whitespace-nowrap shadow-sm"
          >
            Open Budget Impact Mode
          </button>
        </div>

        {/* Top Sheet Accounts with Formula Audit Buttons */}
        <div className="space-y-4">
          {/* 1. ATL */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden">
            <div
              onClick={() => toggleSection('atl')}
              className="px-6 py-3.5 bg-neutral-900 flex items-center justify-between cursor-pointer hover:bg-neutral-850"
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono-numbers font-bold text-teal-400">1000</span>
                <span className="text-sm font-semibold text-neutral-200">
                  Above-The-Line (ATL)
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-bold font-mono-numbers text-neutral-200">
                  {formatCurrency(topSheet.aboveTheLine.subtotal)}
                </span>
                {expandedSections.atl ? (
                  <ChevronUp className="w-4 h-4 text-neutral-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-neutral-400" />
                )}
              </div>
            </div>

            {expandedSections.atl && (
              <div className="px-6 py-3 border-t border-neutral-800/80 bg-neutral-950/40 text-xs font-mono-numbers divide-y divide-neutral-850">
                <div
                  onClick={() => onOpenFormulaAudit('1010')}
                  className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer"
                >
                  <span>1010 Director Fee & Rehearsal</span>
                  <span>{formatCurrency(topSheet.aboveTheLine.director)}</span>
                </div>
                <div
                  onClick={() => onOpenFormulaAudit('1020')}
                  className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer"
                >
                  <span>1020 Screenplay & Rights</span>
                  <span>{formatCurrency(topSheet.aboveTheLine.writer)}</span>
                </div>
                <div
                  onClick={() => onOpenFormulaAudit('1030')}
                  className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer"
                >
                  <span>1030 Producers Allowance</span>
                  <span>{formatCurrency(topSheet.aboveTheLine.producers)}</span>
                </div>
                <div
                  onClick={() => onOpenFormulaAudit('1040')}
                  className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer"
                >
                  <span>1040 Principal Cast (Leads)</span>
                  <span className="text-teal-400">{formatCurrency(topSheet.aboveTheLine.principalCast)}</span>
                </div>
              </div>
            )}
          </div>

          {/* 2. BTL Production */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden">
            <div
              onClick={() => toggleSection('btlProd')}
              className="px-6 py-3.5 bg-neutral-900 flex items-center justify-between cursor-pointer hover:bg-neutral-850"
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono-numbers font-bold text-teal-400">2000</span>
                <span className="text-sm font-semibold text-neutral-200">
                  Below-The-Line Production (BTL)
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-bold font-mono-numbers text-neutral-200">
                  {formatCurrency(topSheet.belowTheLineProduction.subtotal)}
                </span>
                {expandedSections.btlProd ? (
                  <ChevronUp className="w-4 h-4 text-neutral-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-neutral-400" />
                )}
              </div>
            </div>

            {expandedSections.btlProd && (
              <div className="px-6 py-3 border-t border-neutral-800/80 bg-neutral-950/40 text-xs font-mono-numbers divide-y divide-neutral-850">
                <div onClick={() => onOpenFormulaAudit('2010')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>2010 Supporting Cast & Day Players</span>
                  <span>{formatCurrency(topSheet.belowTheLineProduction.supportingAndDayCast)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('2020')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>2020 Background Extras</span>
                  <span>{formatCurrency(topSheet.belowTheLineProduction.backgroundExtras)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('2030')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>2030 Base Camera Package</span>
                  <span>{formatCurrency(topSheet.belowTheLineProduction.cameraDepartment)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('2040')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>2040 Lighting & Grip Truck Package</span>
                  <span>{formatCurrency(topSheet.belowTheLineProduction.lightingAndGrip)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('2050')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>2050 Sound Package</span>
                  <span>{formatCurrency(topSheet.belowTheLineProduction.soundDepartment)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('2060')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>2060 Locations & Permits</span>
                  <span className="text-teal-400">{formatCurrency(topSheet.belowTheLineProduction.locationFeesAndPermits)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('2070')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>2070 Specialty Gear Add-Ons</span>
                  <span>{formatCurrency(topSheet.belowTheLineProduction.equipmentRentals)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('2080')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>2080 Crew Production Labor</span>
                  <span>{formatCurrency(topSheet.belowTheLineProduction.productionCrewLabor)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('2090')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>2090 Stunts & Safety Marshals</span>
                  <span>{formatCurrency(topSheet.belowTheLineProduction.stuntsAndSafety)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('2100')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>2100 Catering & Craft Services</span>
                  <span>{formatCurrency(topSheet.belowTheLineProduction.cateringAndCraftServices)}</span>
                </div>
              </div>
            )}
          </div>

          {/* 3. BTL Post */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden">
            <div
              onClick={() => toggleSection('btlPost')}
              className="px-6 py-3.5 bg-neutral-900 flex items-center justify-between cursor-pointer hover:bg-neutral-850"
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono-numbers font-bold text-teal-400">3000</span>
                <span className="text-sm font-semibold text-neutral-200">
                  Below-The-Line Post-Production (POST)
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-bold font-mono-numbers text-neutral-200">
                  {formatCurrency(topSheet.belowTheLinePost.subtotal)}
                </span>
                {expandedSections.btlPost ? (
                  <ChevronUp className="w-4 h-4 text-neutral-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-neutral-400" />
                )}
              </div>
            </div>

            {expandedSections.btlPost && (
              <div className="px-6 py-3 border-t border-neutral-800/80 bg-neutral-950/40 text-xs font-mono-numbers divide-y divide-neutral-850">
                <div onClick={() => onOpenFormulaAudit('3010')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>3010 Picture Editing & Assembly</span>
                  <span>{formatCurrency(topSheet.belowTheLinePost.editorial)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('3020')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>3020 Sound Design & Atmos Mix</span>
                  <span>{formatCurrency(topSheet.belowTheLinePost.soundDesignAndMix)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('3030')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>3030 Original Score & Sync</span>
                  <span>{formatCurrency(topSheet.belowTheLinePost.scoreAndMusic)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('3040')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>3040 DI Color Grading</span>
                  <span>{formatCurrency(topSheet.belowTheLinePost.colorGrading)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('3050')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>3050 Visual Effects (VFX)</span>
                  <span>{formatCurrency(topSheet.belowTheLinePost.visualEffects)}</span>
                </div>
              </div>
            )}
          </div>

          {/* 4. Fringes */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden">
            <div
              onClick={() => toggleSection('fringes')}
              className="px-6 py-3.5 bg-neutral-900 flex items-center justify-between cursor-pointer hover:bg-neutral-850"
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono-numbers font-bold text-teal-400">4000</span>
                <span className="text-sm font-semibold text-neutral-200">
                  Fringes, Insurance & Contingency
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-bold font-mono-numbers text-neutral-200">
                  {formatCurrency(topSheet.fringesAndContingency.subtotal)}
                </span>
                {expandedSections.fringes ? (
                  <ChevronUp className="w-4 h-4 text-neutral-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-neutral-400" />
                )}
              </div>
            </div>

            {expandedSections.fringes && (
              <div className="px-6 py-3 border-t border-neutral-800/80 bg-neutral-950/40 text-xs font-mono-numbers divide-y divide-neutral-850">
                <div onClick={() => onOpenFormulaAudit('4010')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>4010 Production Insurance ({currentTier.insurancePercent}%)</span>
                  <span>{formatCurrency(topSheet.fringesAndContingency.insurance)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('4020')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>4020 Contingency Reserve ({currentTier.contingencyPercent}%)</span>
                  <span className="text-teal-400">{formatCurrency(topSheet.fringesAndContingency.contingencyReserve)}</span>
                </div>
                <div onClick={() => onOpenFormulaAudit('4030')} className="py-2 flex items-center justify-between text-neutral-300 hover:text-teal-300 cursor-pointer">
                  <span>4030 SAG-AFTRA P&H ({currentTier.pensionHealthPercent}%)</span>
                  <span>{formatCurrency(topSheet.fringesAndContingency.sagFringes)}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section: Tax Incentive Simulator */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-neutral-200 uppercase tracking-wider">
                Production Incentive & Location Simulator
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Model state/country tax rebates (e.g. Georgia 30%, UK 25.5%, New Mexico 25-35%).
              </p>
            </div>
            <span className="text-xs font-mono-numbers font-semibold text-teal-400">
              {taxIncentivePercent}% Tax Credit
            </span>
          </div>

          <div className="space-y-2">
            <input
              type="range"
              min="0"
              max="35"
              step="5"
              value={taxIncentivePercent}
              onChange={(e) => setTaxIncentivePercent(parseInt(e.target.value, 10))}
              className="w-full accent-teal-400 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-neutral-500 font-mono-numbers">
              <span>0% (No rebate)</span>
              <span>15%</span>
              <span>25% (UK / NM)</span>
              <span>30% (GA / NJ)</span>
              <span>35% (Max Tier)</span>
            </div>
          </div>

          {taxIncentivePercent > 0 && (
            <div className="pt-3 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-4 text-xs font-mono-numbers">
              <span className="text-neutral-400">
                Estimated Tax Rebate: <strong className="text-emerald-400 font-bold">{formatCurrency(estimatedTaxCredit)}</strong>
              </span>
              <span className="text-neutral-200">
                Net Production Budget: <strong className="text-teal-300 text-sm font-bold">{formatCurrency(netBudget)}</strong>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
