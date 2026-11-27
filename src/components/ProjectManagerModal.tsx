import React, { useState, useRef } from 'react';
import { ProjectMetadata } from '../types/script';
import {
  FolderKanban,
  Plus,
  Copy,
  Trash2,
  Upload,
  X,
  Sparkles,
  ArrowRight,
  Lock,
  Save,
} from 'lucide-react';
import { formatCurrency } from '../utils/screenplayParser';
import { EXAMPLE_SCREENPLAYS } from './MainMenuLeadIn';

interface ProjectManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: ProjectMetadata[];
  currentProjectId: string;
  isAccountVerified: boolean;
  isEmailVerificationPending?: boolean;
  isCurrentProjectSavedInCloud: boolean;
  onOpenAuth: (reason?: string) => void;
  onSaveCurrentProject: () => void;
  onSelectProject: (id: string) => void;
  onCreateProject: (
    name: string,
    author: string,
    genre: string,
    targetBudget: number,
    location: string
  ) => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onUploadFile: (file: File) => Promise<void> | void;
  onLoadSample?: (sampleKey: 'actionThriller') => void;
  isUploading?: boolean;
}

export const ProjectManagerModal: React.FC<ProjectManagerModalProps> = ({
  isOpen,
  onClose,
  projects,
  currentProjectId,
  isAccountVerified,
  isEmailVerificationPending = false,
  isCurrentProjectSavedInCloud,
  onOpenAuth,
  onSaveCurrentProject,
  onSelectProject,
  onCreateProject,
  onDuplicateProject,
  onDeleteProject,
  onUploadFile,
  onLoadSample,
  isUploading = false,
}) => {
  const [activeTab, setActiveTab] = useState<'saved' | 'examples'>('saved');
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newGenre, setNewGenre] = useState('');
  const [newBudget, setNewBudget] = useState('500000');
  const [newLoc, setNewLoc] = useState('Atlanta, GA');

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateProject(
      newName.trim(),
      newAuthor.trim() || 'Anonymous',
      newGenre.trim() || 'Feature Film',
      parseFloat(newBudget) || 500000,
      newLoc.trim() || 'Los Angeles, CA'
    );
    setIsCreating(false);
    setNewName('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await onUploadFile(file);
    e.target.value = '';
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/70">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <FolderKanban className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-100">DraftCraft Project Manager</h2>
              <p className="text-xs text-neutral-400">
                Manage cloud-saved screenplays, production profiles, and multi-format imports.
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

        {/* Tabs: Saved Projects vs Example Screenplay */}
        <div className="px-6 pt-3 pb-0 bg-neutral-950/60 border-b border-neutral-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setActiveTab('saved');
                setIsCreating(false);
              }}
              className={`pb-2.5 font-medium border-b-2 transition-all ${
                activeTab === 'saved'
                  ? 'border-teal-400 text-teal-300'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Saved Projects ({isAccountVerified ? projects.length : 0})
            </button>
            <button
              onClick={() => {
                setActiveTab('examples');
                setIsCreating(false);
              }}
              className={`pb-2.5 font-medium border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === 'examples'
                  ? 'border-teal-400 text-teal-300'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Sparkles className="w-3 h-3 text-teal-400" />
              <span>Example Screenplay</span>
            </button>
          </div>

          <div className="flex items-center gap-2 pb-2">
            {!isCurrentProjectSavedInCloud && (
              <button
                onClick={onSaveCurrentProject}
                className="flex items-center gap-1 px-2.5 py-1 bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 font-semibold rounded-md transition-colors"
              >
                <Save className="w-3 h-3" />
                <span>Save Active Draft</span>
              </button>
            )}
            <button
              onClick={() => {
                if (!isAccountVerified) {
                  onOpenAuth(
                    'Sign in or create an email & password account to create saved screenplay projects.'
                  );
                  return;
                }
                setIsCreating(true);
                setActiveTab('saved');
              }}
              className="flex items-center gap-1 px-2.5 py-1 bg-teal-400 hover:bg-teal-300 text-neutral-950 font-semibold rounded-md transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>New</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="flex items-center gap-1 px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 rounded-md transition-colors disabled:opacity-50"
            >
              <Upload className="w-3 h-3 text-teal-400" />
              <span>{isUploading ? 'Importing...' : 'Upload'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.doc,.fdx,.fountain,.txt,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>

        {/* Project List / Create Form / Example */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {activeTab === 'examples' ? (
            <div className="space-y-3.5">
              <div className="text-xs text-neutral-400 mb-2">
                Explore the default sample screenplay with production breakdowns and scene budgeting:
              </div>
              {EXAMPLE_SCREENPLAYS.map((sample) => (
                <div
                  key={sample.id}
                  className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 hover:border-teal-500/50 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-neutral-100 group-hover:text-teal-300 transition-colors">
                        {sample.title}
                      </h4>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20 font-mono-numbers">
                        {sample.tag}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-300 leading-relaxed">{sample.logline}</p>
                    <div className="flex items-center gap-2.5 text-[11px] text-neutral-400 font-mono-numbers pt-0.5">
                      <span>{sample.pages} Pages</span>
                      <span>·</span>
                      <span>{sample.scenesCount} Scenes</span>
                      <span>·</span>
                      <span>{sample.charactersCount} Cast</span>
                      <span>·</span>
                      <span>{sample.location}</span>
                    </div>
                  </div>

                  {onLoadSample && (
                    <button
                      onClick={() => {
                        onLoadSample(sample.id);
                        onClose();
                      }}
                      className="w-full sm:w-auto px-3.5 py-1.5 rounded-lg bg-teal-400 hover:bg-teal-300 text-neutral-950 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                    >
                      <span>Load Script</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : !isAccountVerified ? (
            <div className="p-8 rounded-2xl bg-neutral-950 border border-neutral-800 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-xl bg-teal-500/10 border border-teal-500/25 flex items-center justify-center text-teal-400">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="text-base font-bold text-neutral-100">
                  {isEmailVerificationPending
                    ? 'Email Verification Required to Save'
                    : 'Account Required to Save Projects'}
                </h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  You can write, import, and estimate budgets in temporary session mode without an account. To save projects persistently, create or sign into an email &amp; password account.
                </p>
              </div>
              <button
                onClick={() =>
                  onOpenAuth(
                    'Create an email & password account or sign in to save your active screenplay and budget.'
                  )
                }
                className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-neutral-950 font-bold text-xs transition-colors"
              >
                {isEmailVerificationPending
                  ? 'Verify Email & Unlock Saving'
                  : 'Sign In / Create Account'}
              </button>
            </div>
          ) : isCreating ? (
            <form
              onSubmit={handleCreateSubmit}
              className="p-4 bg-neutral-950 border border-neutral-800 rounded-xl space-y-3 text-xs"
            >
              <div className="font-bold text-sm text-neutral-200 mb-2">
                Create New Screenplay Project
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">Project / Screenplay Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Midnight Horizon"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-neutral-900 border border-neutral-700 rounded px-3 py-1.5 text-neutral-200 focus:outline-none focus:border-teal-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">Screenwriter</label>
                  <input
                    type="text"
                    placeholder="e.g. Jane Doe"
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-700 rounded px-3 py-1.5 text-neutral-200 focus:outline-none focus:border-teal-400"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">Genre</label>
                  <input
                    type="text"
                    placeholder="e.g. Neo-Noir Thriller"
                    value={newGenre}
                    onChange={(e) => setNewGenre(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-700 rounded px-3 py-1.5 text-neutral-200 focus:outline-none focus:border-teal-400"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">Target Budget ($)</label>
                  <input
                    type="number"
                    value={newBudget}
                    onChange={(e) => setNewBudget(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-700 rounded px-3 py-1.5 text-neutral-200 font-mono-numbers focus:outline-none focus:border-teal-400"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">Planned Production Hub</label>
                  <input
                    type="text"
                    placeholder="e.g. Atlanta, GA"
                    value={newLoc}
                    onChange={(e) => setNewLoc(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-700 rounded px-3 py-1.5 text-neutral-200 focus:outline-none focus:border-teal-400"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-3 py-1.5 bg-neutral-800 text-neutral-300 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-teal-400 hover:bg-teal-300 text-neutral-950 font-semibold rounded transition-colors"
                >
                  Create & Save Project
                </button>
              </div>
            </form>
          ) : projects.length === 0 ? (
            <div className="p-8 rounded-2xl bg-neutral-950 border border-neutral-800 text-center space-y-3 text-xs text-neutral-400">
              <p className="text-sm font-semibold text-neutral-200">
                No projects saved to your account yet
              </p>
              <p>Click &ldquo;Save Active Draft&rdquo; above to save your current workspace, or create a new project.</p>
            </div>
          ) : (
            projects.map((proj) => {
              const isActive = proj.id === currentProjectId;
              return (
                <div
                  key={proj.id}
                  className={`p-4 rounded-xl border transition-all flex items-center justify-between gap-4 ${
                    isActive
                      ? 'bg-neutral-950 border-teal-500/50 shadow-md ring-1 ring-teal-500/20'
                      : 'bg-neutral-950/60 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  <div
                    onClick={() => {
                      onSelectProject(proj.id);
                      onClose();
                    }}
                    className="flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-neutral-200">{proj.name}</h3>
                      {isActive && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-neutral-400 mt-1">
                      <span>By {proj.author}</span>
                      <span aria-hidden="true">·</span>
                      <span>{proj.genre}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-numbers">
                        Target: {formatCurrency(proj.targetBudget)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onDuplicateProject(proj.id)}
                      className="p-1.5 text-neutral-400 hover:text-neutral-200 rounded hover:bg-neutral-800"
                      title="Duplicate Project"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteProject(proj.id)}
                      className="p-1.5 text-neutral-500 hover:text-red-400 rounded hover:bg-neutral-800"
                      title="Delete Project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="px-6 py-3 border-t border-neutral-800 bg-neutral-950/70 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-lg text-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
