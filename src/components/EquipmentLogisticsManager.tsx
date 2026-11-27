import React, { useState } from 'react';
import { ParsedScene, EquipmentPackage, BudgetTierConfig } from '../types/script';
import { formatCurrency } from '../utils/screenplayParser';
import {
  Video,
  Zap,
  Truck,
  ShieldAlert,
  Car,
  CloudRain,
  MapPin,
  CheckCircle2,
  Sliders,
  DollarSign,
  AlertTriangle,
  Plus,
  Trash2,
  Edit2,
  Check,
} from 'lucide-react';

interface EquipmentLogisticsManagerProps {
  scenes: ParsedScene[];
  currentTier: BudgetTierConfig;
  equipmentPackages: EquipmentPackage[];
  onUpdatePackages: (packages: EquipmentPackage[]) => void;
}

export const EquipmentLogisticsManager: React.FC<EquipmentLogisticsManagerProps> = ({
  scenes,
  currentTier,
  equipmentPackages,
  onUpdatePackages,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRate, setEditRate] = useState<string>('');

  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<EquipmentPackage['category']>('Camera & Optics');
  const [newRate, setNewRate] = useState('500');
  const [newDesc, setNewDesc] = useState('');

  // Group locations
  const locationStats = new Map<
    string,
    {
      scenes: number[];
      intExt: string;
      times: string[];
      totalCost: number;
    }
  >();

  scenes.forEach((s) => {
    const loc = s.location.toUpperCase();
    const existing = locationStats.get(loc) || {
      scenes: [],
      intExt: s.intExt,
      times: [],
      totalCost: 0,
    };
    if (!existing.scenes.includes(s.number)) existing.scenes.push(s.number);
    if (!existing.times.includes(s.timeOfDay)) existing.times.push(s.timeOfDay);
    existing.totalCost += s.costBreakdown.locationCost;
    locationStats.set(loc, existing);
  });

  const uniqueLocationsCount = locationStats.size;

  const handleStartEdit = (pkg: EquipmentPackage) => {
    setEditingId(pkg.id);
    setEditRate(pkg.dailyRate.toString());
  };

  const handleSaveRate = (id: string) => {
    const rate = parseFloat(editRate) || 0;
    const updated = equipmentPackages.map((p) => (p.id === id ? { ...p, dailyRate: rate } : p));
    onUpdatePackages(updated);
    setEditingId(null);
  };

  const handleDeletePackage = (id: string) => {
    onUpdatePackages(equipmentPackages.filter((p) => p.id !== id));
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const newPkg: EquipmentPackage = {
      id: `custom_equip_${Date.now()}`,
      name: newName.trim(),
      category: newCat,
      dailyRate: parseFloat(newRate) || 0,
      description: newDesc.trim() || 'Custom production rental item',
      autoInferredBy: ['ALL_SCENES'],
      activeByDefault: true,
      isSpecialtyAddon: true,
    };
    onUpdatePackages([...equipmentPackages, newPkg]);
    setIsAddingNew(false);
    setNewName('');
    setNewDesc('');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-neutral-950 p-6 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-neutral-100">
              Interactive Equipment & Logistics Manager
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              Add custom rental items, override vendor rates, and track location company moves.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsAddingNew(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-400 hover:bg-teal-300 text-neutral-950 font-semibold rounded-lg text-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Equipment Item</span>
            </button>
            <div className="bg-neutral-900 border border-neutral-800 px-3 py-1.5 rounded-lg text-xs font-mono-numbers">
              <span className="text-neutral-400">Locations: </span>
              <span className="text-neutral-200 font-bold">{uniqueLocationsCount}</span>
            </div>
          </div>
        </div>

        {/* Add New Gear Form */}
        {isAddingNew && (
          <form onSubmit={handleAddSubmit} className="p-5 bg-neutral-900 border border-neutral-800 rounded-xl space-y-3 text-xs">
            <div className="font-bold text-sm text-neutral-200">Add New Production Equipment / Rig</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-neutral-400 mb-1">Equipment Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dana Dolly & Track Set"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-teal-400"
                />
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">Category</label>
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value as any)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-teal-400"
                >
                  <option value="Camera & Optics">Camera & Optics</option>
                  <option value="Lighting & Grip">Lighting & Grip</option>
                  <option value="Sound & Audio">Sound & Audio</option>
                  <option value="Rigs & Moving">Rigs & Moving</option>
                  <option value="Power & Generator">Power & Generator</option>
                  <option value="Special Equipment">Special Equipment</option>
                </select>
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">Daily Rental Rate ($)</label>
                <input
                  type="number"
                  value={newRate}
                  onChange={(e) => setNewRate(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded px-2.5 py-1.5 text-neutral-200 font-mono-numbers focus:outline-none focus:border-teal-400"
                />
              </div>
            </div>
            <div>
              <label className="block text-neutral-400 mb-1">Description / Vendor Notes</label>
              <input
                type="text"
                placeholder="e.g. Wooden camera slider kit with 6ft speed rail"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-700 rounded px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-teal-400"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddingNew(false)}
                className="px-3 py-1.5 bg-neutral-800 text-neutral-300 rounded"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-teal-400 hover:bg-teal-300 text-neutral-950 font-semibold rounded transition-colors"
              >
                Save Item
              </button>
            </div>
          </form>
        )}

        {/* Section: Unique Locations & Company Moves Analysis */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-neutral-200 uppercase tracking-wider">
                Script Location Directory & Company Move Overhead
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Every distinct physical location adds setup, strike, and travel overhead (~$3,500/move).
              </p>
            </div>
            {uniqueLocationsCount > 3 && (
              <span className="flex items-center gap-1.5 text-xs text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2.5 py-1 rounded">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>High Location Count</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from(locationStats.entries()).map(([locName, data]) => (
              <div
                key={locName}
                className="bg-neutral-950/70 border border-neutral-800/80 rounded-lg p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-teal-400 shrink-0" />
                      <h3 className="text-sm font-bold text-neutral-200 truncate">{locName}</h3>
                    </div>
                    <div className="text-[11px] text-neutral-400 mt-0.5">
                      {data.intExt} · {data.times.join(', ')}
                    </div>
                  </div>
                  <span className="text-xs font-mono-numbers font-semibold text-teal-300">
                    {formatCurrency(data.totalCost)}
                  </span>
                </div>

                <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-xs text-neutral-400 font-mono-numbers">
                  <span>Filmed in {data.scenes.length} scene{data.scenes.length !== 1 ? 's' : ''}:</span>
                  <div className="flex gap-1">
                    {data.scenes.map((sn) => (
                      <span key={sn} className="px-1.5 py-0.2 rounded bg-neutral-800 text-[11px] text-neutral-300">
                        #{sn}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section: Interactive Equipment Packages */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-neutral-200 uppercase tracking-wider">
              Production Equipment Packages & Custom Rates
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Click daily rate to modify rental quotes. Changes immediately update your active budget.
            </p>
          </div>

          <div className="space-y-3">
            {equipmentPackages.map((pkg) => {
              const matchedScenes = scenes.filter((s) => s.requiredEquipment.includes(pkg.name));
              const isTriggered = matchedScenes.length > 0;
              const isEditingThis = editingId === pkg.id;

              return (
                <div
                  key={pkg.id}
                  className={`p-4 rounded-lg border transition-all ${
                    isTriggered
                      ? 'bg-neutral-950/70 border-neutral-800'
                      : 'bg-neutral-950/30 border-neutral-850 opacity-60'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-neutral-800 flex items-center justify-center text-teal-400 shrink-0">
                        {pkg.category === 'Camera & Optics' && <Video className="w-4 h-4" />}
                        {pkg.category === 'Power & Generator' && <Zap className="w-4 h-4" />}
                        {pkg.category === 'Rigs & Moving' && <Car className="w-4 h-4" />}
                        {pkg.category === 'Special Equipment' && <CloudRain className="w-4 h-4" />}
                        {pkg.category === 'Lighting & Grip' && <Truck className="w-4 h-4" />}
                        {pkg.category === 'Sound & Audio' && <Sliders className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs font-semibold text-neutral-200">{pkg.name}</h3>
                          <span className="text-[10px] text-neutral-400 bg-neutral-800 px-2 py-0.5 rounded">
                            {pkg.category}
                          </span>
                          {pkg.isSpecialtyAddon && (
                            <span className="text-[10px] text-teal-400 bg-teal-500/10 px-1.5 py-0.2 rounded border border-teal-500/20">
                              Specialty Add-On
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-400 mt-0.5">{pkg.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-mono-numbers shrink-0">
                      <div>
                        <div className="text-[10px] text-neutral-500">Day Rental Rate</div>
                        {isEditingThis ? (
                          <div className="flex items-center gap-1 mt-0.5">
                            <input
                              type="number"
                              value={editRate}
                              onChange={(e) => setEditRate(e.target.value)}
                              className="w-20 bg-neutral-900 border border-neutral-700 rounded px-1.5 py-0.5 text-xs text-neutral-200 font-mono-numbers focus:outline-none focus:border-teal-400"
                            />
                            <button
                              onClick={() => handleSaveRate(pkg.id)}
                              className="p-1 rounded bg-teal-400 text-neutral-950 font-bold"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={() => handleStartEdit(pkg)}
                            className="text-xs font-bold text-neutral-200 hover:text-teal-300 cursor-pointer flex items-center gap-1"
                            title="Click to edit day rate"
                          >
                            <span>{formatCurrency(pkg.dailyRate)} / day</span>
                            <Edit2 className="w-2.5 h-2.5 text-neutral-500" />
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-neutral-500">Assigned Scenes</div>
                        <div className="text-xs font-bold text-teal-400">
                          {matchedScenes.length} Scene{matchedScenes.length !== 1 ? 's' : ''}
                        </div>
                      </div>
                      {pkg.id.startsWith('custom_') && (
                        <button
                          onClick={() => handleDeletePackage(pkg.id)}
                          className="p-1 text-neutral-500 hover:text-red-400"
                          title="Remove custom package"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-neutral-850 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
                    <div className="flex items-center gap-1.5">
                      <span>Trigger Conditions:</span>
                      <span className="text-neutral-300 font-mono-numbers">
                        [{pkg.autoInferredBy.join(', ')}]
                      </span>
                    </div>

                    {isTriggered && (
                      <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Active in Scenes {matchedScenes.map((s) => `#${s.number}`).join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
