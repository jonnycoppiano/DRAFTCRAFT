import React, { useState } from 'react';
import { CharacterProfile, ActorTier, ParsedScene } from '../types/script';
import { formatCurrency } from '../utils/screenplayParser';
import {
  Users,
  UserCheck,
  DollarSign,
  Calendar,
  MessageSquare,
  FileSpreadsheet,
  Check,
  Edit2,
  Clock,
} from 'lucide-react';

interface CastManagerProps {
  characters: CharacterProfile[];
  scenes: ParsedScene[];
  onUpdateCharacter: (name: string, updates: Partial<CharacterProfile>) => void;
}

export const CastManager: React.FC<CastManagerProps> = ({
  characters,
  scenes,
  onUpdateCharacter,
}) => {
  const [editingCharName, setEditingCharName] = useState<string | null>(null);
  const [editActorName, setEditActorName] = useState<string>('');
  const [editTier, setEditTier] = useState<ActorTier>('Principal Lead');
  const [editDayRate, setEditDayRate] = useState<string>('');

  const handleStartEdit = (char: CharacterProfile) => {
    setEditingCharName(char.name);
    setEditActorName(char.actorAssigned || '');
    setEditTier(char.tier);
    setEditDayRate(char.dayRate.toString());
  };

  const handleSave = (charName: string) => {
    onUpdateCharacter(charName, {
      actorAssigned: editActorName,
      tier: editTier,
      dayRate: parseFloat(editDayRate) || 0,
    });
    setEditingCharName(null);
  };

  const totalCastCost = characters.reduce((acc, c) => acc + c.totalCompensation, 0);
  const totalSagFringes = characters.reduce((acc, c) => acc + c.sagPensionHealth, 0);

  return (
    <div className="flex-1 overflow-y-auto bg-neutral-950 p-6 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-neutral-100">
              Cast & Actor Dialogue Recognition
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              Characters automatically identified from screenplay dialogue blocks with line counts, estimated shoot days, and SAG rate cards.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono-numbers">
            <div className="bg-neutral-900 border border-neutral-800 px-3 py-2 rounded-lg">
              <span className="text-neutral-400">Cast Payroll: </span>
              <span className="text-teal-400 font-bold">{formatCurrency(totalCastCost)}</span>
            </div>
            <div className="bg-neutral-900 border border-neutral-800 px-3 py-2 rounded-lg">
              <span className="text-neutral-400">SAG P&H Fringes: </span>
              <span className="text-neutral-200 font-bold">{formatCurrency(totalSagFringes)}</span>
            </div>
          </div>
        </div>

        {/* Character Roster Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {characters.map((char) => {
            const isEditing = editingCharName === char.name;

            return (
              <div
                key={char.name}
                className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-xl p-5 transition-all space-y-4"
              >
                {/* Character Name & Role Tier */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-neutral-100">
                        {char.name}
                      </h2>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 font-medium">
                        {char.tier}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-400 mt-1">
                      {char.actorAssigned ? (
                        <span>Cast: <strong className="text-neutral-200">{char.actorAssigned}</strong></span>
                      ) : (
                        <span className="text-neutral-500 italic">No actor assigned yet</span>
                      )}
                    </div>
                  </div>

                  {!isEditing ? (
                    <button
                      onClick={() => handleStartEdit(char)}
                      className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors"
                      title="Edit Actor Rate & Tier"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSave(char.name)}
                      className="p-1.5 rounded-lg bg-teal-400 hover:bg-teal-300 text-neutral-950 font-semibold transition-colors"
                      title="Save"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Edit Form (if toggled) */}
                {isEditing ? (
                  <div className="space-y-3 pt-2 border-t border-neutral-800 text-xs">
                    <div>
                      <label className="block text-neutral-400 mb-1">Actor Wishlist / Assigned Name</label>
                      <input
                        type="text"
                        value={editActorName}
                        onChange={(e) => setEditActorName(e.target.value)}
                        placeholder="e.g. John Boyega"
                        className="w-full bg-neutral-950 border border-neutral-700 rounded px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-teal-400"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-neutral-400 mb-1">Role Tier</label>
                        <select
                          value={editTier}
                          onChange={(e) => setEditTier(e.target.value as ActorTier)}
                          className="w-full bg-neutral-950 border border-neutral-700 rounded px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-teal-400"
                        >
                          <option value="Principal Lead">Principal Lead</option>
                          <option value="Supporting">Supporting</option>
                          <option value="Day Player">Day Player</option>
                          <option value="Featured Extra">Featured Extra</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-neutral-400 mb-1">Daily Rate ($)</label>
                        <input
                          type="number"
                          value={editDayRate}
                          onChange={(e) => setEditDayRate(e.target.value)}
                          className="w-full bg-neutral-950 border border-neutral-700 rounded px-2.5 py-1.5 text-neutral-200 font-mono-numbers focus:outline-none focus:border-teal-400"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Read-Only Stats Grid */
                  <div className="grid grid-cols-3 gap-2.5 text-xs font-mono-numbers">
                    <div className="bg-neutral-950/60 p-2.5 rounded border border-neutral-800/80">
                      <div className="text-[10px] text-neutral-400">Speaking Lines</div>
                      <div className="text-sm font-semibold text-neutral-200 mt-0.5">
                        {char.totalLines} lines
                      </div>
                      <div className="text-[10px] text-neutral-500 mt-0.5">
                        {char.totalWords} words
                      </div>
                    </div>

                    <div className="bg-neutral-950/60 p-2.5 rounded border border-neutral-800/80">
                      <div className="text-[10px] text-neutral-400">Day Rate</div>
                      <div className="text-sm font-semibold text-neutral-200 mt-0.5">
                        ${char.dayRate.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-neutral-500 mt-0.5">
                        {char.estimatedShootDays} shoot days
                      </div>
                    </div>

                    <div className="bg-neutral-950/60 p-2.5 rounded border border-neutral-800/80">
                      <div className="text-[10px] text-neutral-400">Total Payroll</div>
                      <div className="text-sm font-semibold text-teal-400 mt-0.5">
                        {formatCurrency(char.totalCompensation)}
                      </div>
                      <div className="text-[10px] text-neutral-500 mt-0.5">
                        +${char.sagPensionHealth.toLocaleString()} P&H
                      </div>
                    </div>
                  </div>
                )}

                {/* Scenes appeared in */}
                <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-xs text-neutral-400">
                  <span>Appears in {char.scenesAppeared.length} scene{char.scenesAppeared.length !== 1 ? 's' : ''}:</span>
                  <div className="flex items-center gap-1.5 font-mono-numbers flex-wrap">
                    {char.scenesAppeared.map((sceneNum) => (
                      <span
                        key={sceneNum}
                        className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 text-[11px]"
                      >
                        #{sceneNum}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Cast Attendance Matrix for 1st AD */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-neutral-200 uppercase tracking-wider">
                Cast Call Sheet Schedule Matrix (By Scene)
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Overview of actor on-set requirements across each scene for block shooting efficiency.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-800 text-neutral-400 font-mono-numbers">
                  <th className="py-2.5 px-3">Character</th>
                  {scenes.map((s) => (
                    <th key={s.id} className="py-2.5 px-3 text-center">
                      Sc {s.number}
                    </th>
                  ))}
                  <th className="py-2.5 px-3 text-right">Total Shoot Days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-850">
                {characters.map((char) => (
                  <tr key={char.name} className="hover:bg-neutral-850/50">
                    <td className="py-3 px-3 font-semibold text-neutral-200">
                      {char.name}
                    </td>
                    {scenes.map((s) => {
                      const isPresent = char.scenesAppeared.includes(s.number);
                      return (
                        <td key={s.id} className="py-3 px-3 text-center font-mono-numbers">
                          {isPresent ? (
                            <span className="inline-block w-5 h-5 rounded-full bg-teal-500/20 text-teal-300 font-bold leading-5">
                              ✓
                            </span>
                          ) : (
                            <span className="text-neutral-600">-</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="py-3 px-3 text-right font-mono-numbers font-semibold text-neutral-200">
                      {char.estimatedShootDays} Days
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
