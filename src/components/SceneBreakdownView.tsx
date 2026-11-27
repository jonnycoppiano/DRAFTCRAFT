import React, { useState } from 'react';
import { ParsedScene, SceneOverride } from '../types/script';
import {
  MapPin,
  Clock,
  Users,
  Video,
  DollarSign,
  AlertCircle,
  Edit2,
  Check,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  ShieldAlert,
  Car,
  Zap,
  HelpCircle,
  EyeOff,
  Eye,
} from 'lucide-react';

interface SceneBreakdownViewProps {
  scenes: ParsedScene[];
  onUpdateSceneOverride: (
    sceneId: string,
    overrides: SceneOverride
  ) => void;
  onToggleSceneEquipment: (sceneId: string, packageId: string) => void;
  selectedSceneId: string | null;
  onSelectScene: (sceneId: string) => void;
}

export const SceneBreakdownView: React.FC<SceneBreakdownViewProps> = ({
  scenes,
  onUpdateSceneOverride,
  onToggleSceneEquipment,
  selectedSceneId,
  onSelectScene,
}) => {
  const [expandedSceneId, setExpandedSceneId] = useState<string | null>(
    selectedSceneId || (scenes.length > 0 ? scenes[0].id : null)
  );

  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [overrideLocFee, setOverrideLocFee] = useState<string>('');
  const [overridePermitFee, setOverridePermitFee] = useState<string>('');
  const [overrideCustomAdjustment, setOverrideCustomAdjustment] = useState<string>('');
  const [overrideNotes, setOverrideNotes] = useState<string>('');

  const handleStartEdit = (scene: ParsedScene) => {
    setEditingSceneId(scene.id);
    setOverrideLocFee(
      scene.userOverrides?.locationFee !== undefined ? scene.userOverrides.locationFee.toString() : ''
    );
    setOverridePermitFee(
      scene.userOverrides?.permitFee !== undefined ? scene.userOverrides.permitFee.toString() : ''
    );
    setOverrideCustomAdjustment(
      scene.userOverrides?.customAdjustment !== undefined ? scene.userOverrides.customAdjustment.toString() : ''
    );
    setOverrideNotes(scene.notes || '');
  };

  const handleSaveEdit = (sceneId: string) => {
    onUpdateSceneOverride(sceneId, {
      locationFee: overrideLocFee !== '' ? parseFloat(overrideLocFee) || 0 : undefined,
      permitFee: overridePermitFee !== '' ? parseFloat(overridePermitFee) || 0 : undefined,
      customAdjustment: overrideCustomAdjustment !== '' ? parseFloat(overrideCustomAdjustment) || 0 : undefined,
      notes: overrideNotes,
    });
    setEditingSceneId(null);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-neutral-950 p-6 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-neutral-100">
              Production Scene Breakdowns
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              Persistent scene-by-scene logistics, cast dialogue requirements, and auditable cost breakdowns.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono-numbers">
            <div className="bg-neutral-900 border border-neutral-800 px-3 py-2 rounded-lg">
              <span className="text-neutral-400">Total Scenes: </span>
              <span className="text-neutral-200 font-semibold">{scenes.length}</span>
            </div>
            <div className="bg-neutral-900 border border-neutral-800 px-3 py-2 rounded-lg">
              <span className="text-neutral-400">Total Page Count: </span>
              <span className="text-neutral-200 font-semibold">
                {(scenes.reduce((acc, s) => acc + s.eighths, 0) / 8).toFixed(1)} pgs
              </span>
            </div>
          </div>
        </div>

        {/* Scene Cards List */}
        <div className="space-y-4">
          {scenes.map((scene) => {
            const isExpanded = expandedSceneId === scene.id;
            const isEditing = editingSceneId === scene.id;
            const cost = scene.costBreakdown;

            return (
              <div
                key={scene.id}
                className={`bg-neutral-900 border rounded-xl overflow-hidden transition-all ${
                  isExpanded ? 'border-teal-500/40 shadow-lg' : 'border-neutral-800 hover:border-neutral-700'
                }`}
              >
                {/* Scene Header Strip */}
                <div
                  onClick={() => {
                    setExpandedSceneId(isExpanded ? null : scene.id);
                    onSelectScene(scene.id);
                  }}
                  className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-neutral-850/50"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-lg bg-neutral-800 border border-neutral-700 flex items-center justify-center font-mono-numbers font-bold text-teal-400 text-sm">
                      #{scene.number}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono-numbers px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 font-semibold">
                          {scene.intExt}
                        </span>
                        <h2 className="text-sm font-semibold text-neutral-100">
                          {scene.location}
                        </h2>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-neutral-400 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-neutral-500" />
                          <span>{scene.timeOfDay}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-numbers">{scene.pageDisplay}</span>
                        <span aria-hidden="true">·</span>
                        <span>{scene.characters.length} Speaking Character{scene.characters.length !== 1 ? 's' : ''}</span>
                        {scene.detectedExtrasCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{scene.detectedExtrasCount} Extras</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-xs text-neutral-400">Projected Scene Cost</div>
                      <div className="text-base font-bold font-mono-numbers text-teal-400">
                        ${cost.totalSceneCost.toLocaleString()}
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-neutral-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-neutral-400" />
                    )}
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-6 py-5 border-t border-neutral-800/80 bg-neutral-950/40 space-y-6">
                    {/* Itemized Cost Grid with Audit Explanations */}
                    <div>
                      <div className="text-xs font-bold text-neutral-300 uppercase tracking-wider mb-3">
                        Cost Breakdown Projection (Audited)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        <div className="bg-neutral-900 p-3 rounded-lg border border-neutral-800 group relative">
                          <div className="text-[11px] text-neutral-400">Cast & Extras</div>
                          <div className="text-sm font-bold font-mono-numbers text-neutral-200 mt-0.5">
                            ${cost.castCost.toLocaleString()}
                          </div>
                          {cost.costFormulas?.cast && (
                            <div className="text-[10px] text-neutral-500 mt-1 truncate" title={cost.costFormulas.cast}>
                              {cost.costFormulas.cast}
                            </div>
                          )}
                        </div>

                        <div className="bg-neutral-900 p-3 rounded-lg border border-neutral-800">
                          <div className="text-[11px] text-neutral-400">Location & Permits</div>
                          <div className="text-sm font-bold font-mono-numbers text-neutral-200 mt-0.5">
                            ${cost.locationCost.toLocaleString()}
                          </div>
                          {cost.costFormulas?.location && (
                            <div className="text-[10px] text-neutral-500 mt-1 truncate" title={cost.costFormulas.location}>
                              {cost.costFormulas.location}
                            </div>
                          )}
                        </div>

                        <div className="bg-neutral-900 p-3 rounded-lg border border-neutral-800">
                          <div className="text-[11px] text-neutral-400">Specialty Gear Add-On</div>
                          <div className="text-sm font-bold font-mono-numbers text-neutral-200 mt-0.5">
                            ${cost.equipmentCost.toLocaleString()}
                          </div>
                          <div className="text-[10px] text-neutral-500 mt-1 truncate">
                            Base kit at project level
                          </div>
                        </div>

                        <div className="bg-neutral-900 p-3 rounded-lg border border-neutral-800">
                          <div className="text-[11px] text-neutral-400">Crew Daily Labor</div>
                          <div className="text-sm font-bold font-mono-numbers text-neutral-200 mt-0.5">
                            ${cost.crewLaborCost.toLocaleString()}
                          </div>
                          {cost.costFormulas?.crewLabor && (
                            <div className="text-[10px] text-neutral-500 mt-1 truncate" title={cost.costFormulas.crewLabor}>
                              {cost.costFormulas.crewLabor}
                            </div>
                          )}
                        </div>

                        <div className="bg-neutral-900 p-3 rounded-lg border border-neutral-800">
                          <div className="text-[11px] text-neutral-400">Catering & Craft</div>
                          <div className="text-sm font-bold font-mono-numbers text-neutral-200 mt-0.5">
                            ${cost.cateringCost.toLocaleString()}
                          </div>
                          {cost.costFormulas?.catering && (
                            <div className="text-[10px] text-neutral-500 mt-1 truncate" title={cost.costFormulas.catering}>
                              {cost.costFormulas.catering}
                            </div>
                          )}
                        </div>

                        <div className="bg-neutral-900 p-3 rounded-lg border border-neutral-800">
                          <div className="text-[11px] text-neutral-400">Stunts & Special FX</div>
                          <div className="text-sm font-bold font-mono-numbers text-neutral-200 mt-0.5">
                            ${cost.stuntsAndSpecialCost.toLocaleString()}
                          </div>
                          <div className="text-[10px] text-neutral-500 mt-1 truncate">
                            {cost.costFormulas?.stunts}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Section: Characters & Equipment */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-neutral-900 p-4 rounded-lg border border-neutral-800">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 text-xs font-bold text-neutral-300 uppercase tracking-wider">
                            <Users className="w-4 h-4 text-teal-400" />
                            <span>Recognized Speaking Cast</span>
                          </div>
                          <span className="text-[11px] text-neutral-400 font-mono-numbers">
                            {scene.characters.length} characters
                          </span>
                        </div>

                        {scene.characters.length > 0 ? (
                          <div className="space-y-2">
                            {scene.characters.map((char) => (
                              <div
                                key={char.name}
                                className="flex items-center justify-between p-2.5 rounded bg-neutral-950/70 border border-neutral-800/80 text-xs"
                              >
                                <span className="font-semibold text-neutral-200">{char.name}</span>
                                <div className="flex items-center gap-3 text-neutral-400 font-mono-numbers">
                                  <span>{char.lineCount} dialogue lines</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{char.wordCount} words</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-xs text-neutral-500 py-3 italic">
                            No speaking dialogue in this scene. Action-only sequence.
                          </div>
                        )}
                      </div>

                      {/* Equipment Packages with Toggle Ability */}
                      <div className="bg-neutral-900 p-4 rounded-lg border border-neutral-800">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 text-xs font-bold text-neutral-300 uppercase tracking-wider">
                            <Video className="w-4 h-4 text-teal-400" />
                            <span>Assigned Equipment Packages</span>
                          </div>
                          <span className="text-[11px] text-neutral-400">
                            Click to toggle gear
                          </span>
                        </div>

                        <div className="space-y-2">
                          {scene.requiredEquipment.map((pkgName) => (
                            <div
                              key={pkgName}
                              className="p-2.5 rounded bg-neutral-950/70 border border-neutral-800/80 text-xs text-neutral-300 flex items-center justify-between"
                            >
                              <span className="truncate mr-2">{pkgName}</span>
                              <span className="text-[11px] text-emerald-400/90 font-mono-numbers font-medium shrink-0">
                                Active
                              </span>
                            </div>
                          ))}
                        </div>

                        {(scene.detectedStunts.length > 0 || scene.detectedVehicles.length > 0) && (
                          <div className="mt-3 pt-3 border-t border-neutral-800 space-y-1.5 text-xs">
                            {scene.detectedStunts.length > 0 && (
                              <div className="flex items-center gap-2 text-teal-400">
                                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                                <span>Stunt Elements: {scene.detectedStunts.join(', ')}</span>
                              </div>
                            )}
                            {scene.detectedVehicles.length > 0 && (
                              <div className="flex items-center gap-2 text-blue-400">
                                <Car className="w-3.5 h-3.5 shrink-0" />
                                <span>Vehicles / Process Rigs: {scene.detectedVehicles.join(', ')}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Section: Persistent Overrides & Notes */}
                    <div className="bg-neutral-900/60 p-4 rounded-lg border border-neutral-800/90">
                      <div className="flex items-center justify-between mb-3">
                        <div className="text-xs font-bold text-neutral-300 uppercase tracking-wider">
                          Line Producer Overrides (Saved with Persistent ID: {scene.id})
                        </div>
                        {!isEditing ? (
                          <button
                            onClick={() => handleStartEdit(scene)}
                            className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-teal-300 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 rounded transition-colors"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>Edit Overrides</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleSaveEdit(scene.id)}
                            className="flex items-center gap-1.5 px-3 py-1 text-xs text-neutral-950 bg-teal-400 hover:bg-teal-300 font-semibold rounded transition-colors"
                          >
                            <Check className="w-3 h-3" />
                            <span>Save Changes</span>
                          </button>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                          <div>
                            <label className="block text-neutral-400 mb-1">Location Rental Fee ($)</label>
                            <input
                              type="number"
                              value={overrideLocFee}
                              onChange={(e) => setOverrideLocFee(e.target.value)}
                              placeholder={`Auto ($${cost.locationCost})`}
                              className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-1.5 text-neutral-200 font-mono-numbers focus:outline-none focus:border-teal-400"
                            />
                          </div>

                          <div>
                            <label className="block text-neutral-400 mb-1">Filming Permit Fee ($)</label>
                            <input
                              type="number"
                              value={overridePermitFee}
                              onChange={(e) => setOverridePermitFee(e.target.value)}
                              placeholder="Municipal permit"
                              className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-1.5 text-neutral-200 font-mono-numbers focus:outline-none focus:border-teal-400"
                            />
                          </div>

                          <div>
                            <label className="block text-neutral-400 mb-1">Special Item Adjustment ($)</label>
                            <input
                              type="number"
                              value={overrideCustomAdjustment}
                              onChange={(e) => setOverrideCustomAdjustment(e.target.value)}
                              placeholder="e.g. +1500 for rain fx"
                              className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-1.5 text-neutral-200 font-mono-numbers focus:outline-none focus:border-teal-400"
                            />
                          </div>

                          <div className="sm:col-span-3">
                            <label className="block text-neutral-400 mb-1">Production Notes for 1st AD / PM</label>
                            <input
                              type="text"
                              value={overrideNotes}
                              onChange={(e) => setOverrideNotes(e.target.value)}
                              placeholder="e.g., Street closure permit required between 10pm and 4am."
                              className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-1.5 text-neutral-200 focus:outline-none focus:border-teal-400"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-neutral-400 flex flex-wrap items-center gap-4">
                          {scene.userOverrides?.locationFee !== undefined && (
                            <span>Custom Location: <strong className="text-neutral-200 font-mono-numbers">${scene.userOverrides.locationFee}</strong></span>
                          )}
                          {scene.userOverrides?.permitFee !== undefined && (
                            <span>Custom Permit: <strong className="text-neutral-200 font-mono-numbers">${scene.userOverrides.permitFee}</strong></span>
                          )}
                          {scene.userOverrides?.customAdjustment !== undefined && (
                            <span>Custom Adjustment: <strong className="text-neutral-200 font-mono-numbers">${scene.userOverrides.customAdjustment}</strong></span>
                          )}
                          {scene.notes ? (
                            <span className="text-neutral-300 italic">"{scene.notes}"</span>
                          ) : (
                            <span className="text-neutral-500">No overrides set. Locked to persistent ID: {scene.id}.</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
