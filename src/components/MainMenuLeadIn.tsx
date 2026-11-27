import React, { useState, useRef } from 'react';
import { ProjectMetadata } from '../types/script';
import { formatCurrency } from '../utils/screenplayParser';
import {
  Clapperboard,
  Plus,
  FolderOpen,
  Upload,
  ArrowRight,
  ChevronLeft,
  Film,
  Users,
  MapPin,
  Sparkles,
  BookOpen,
  X,
  CheckCircle2,
  Lock,
} from 'lucide-react';

export type MainMenuView = 'main' | 'create' | 'load';

export interface ExampleScreenplayCard {
  id: 'actionThriller';
  title: string;
  author: string;
  genre: string;
  logline: string;
  pages: number;
  scenesCount: number;
  charactersCount: number;
  estimatedBudget: number;
  location: string;
  tag: string;
}

export const EXAMPLE_SCREENPLAYS: ExampleScreenplayCard[] = [
  {
    id: 'actionThriller',
    title: 'Neon Cipher',
    author: 'J. Coppola',
    genre: 'Cyberpunk Noir / Action Thriller',
    logline:
      'In a rain-drenched megacity, a disgraced cybernetic detective and an agile operative infiltrate a high-security biometric vault under armed pursuit.',
    pages: 4,
    scenesCount: 4,
    charactersCount: 4,
    estimatedBudget: 750000,
    location: 'Atlanta, GA (30% Tax Rebate)',
    tag: 'Feature Action Excerpt',
  },
];

interface MainMenuLeadInProps {
  isOpen: boolean;
  onClose: () => void;
  currentProject: ProjectMetadata;
  savedProjects: ProjectMetadata[];
  isAccountVerified: boolean;
  isEmailVerificationPending?: boolean;
  userEmail?: string | null;
  onOpenAuth: (reason?: string) => void;
  onSelectProject: (id: string) => void;
  onCreateProject: (
    name: string,
    author: string,
    genre: string,
    targetBudget: number,
    location: string
  ) => void;
  onUploadFile: (file: File) => Promise<void> | void;
  onLoadSample: (sampleKey: 'actionThriller') => void;
  isUploading?: boolean;
}

export const MainMenuLeadIn: React.FC<MainMenuLeadInProps> = ({
  isOpen,
  onClose,
  currentProject,
  savedProjects,
  isAccountVerified,
  isEmailVerificationPending = false,
  userEmail,
  onOpenAuth,
  onSelectProject,
  onCreateProject,
  onUploadFile,
  onLoadSample,
  isUploading = false,
}) => {
  const [view, setView] = useState<MainMenuView>('main');
  const [loadTab, setLoadTab] = useState<'upload' | 'saved' | 'examples'>('upload');

  // Create form fields
  const [newName, setNewName] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newGenre, setNewGenre] = useState('Feature Film');
  const [newBudget, setNewBudget] = useState('500000');
  const [newLoc, setNewLoc] = useState('Atlanta, GA');

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = newName.trim() || 'Untitled Screenplay';
    onCreateProject(
      finalTitle,
      newAuthor.trim() || 'Screenwriter',
      newGenre.trim() || 'Feature Film',
      parseFloat(newBudget) || 500000,
      newLoc.trim() || 'Los Angeles, CA'
    );
    setView('main');
    onClose();
  };

  const handleQuickBlank = () => {
    onCreateProject(
      'Untitled Screenplay',
      'Screenwriter',
      'Feature Film',
      500000,
      'Los Angeles, CA'
    );
    setView('main');
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await onUploadFile(file);
    e.target.value = '';
    onClose();
  };

  const handleSelectSample = (key: 'actionThriller') => {
    onLoadSample(key);
    setView('main');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950/90 backdrop-blur-md flex items-center justify-center p-4 md:p-8 overflow-y-auto">
      {/* Outer Card Container */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col relative my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Top Decorative Glow / Branding Ribbon */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-teal-500/0 via-teal-400 to-teal-500/0" />

        {/* Modal Header */}
        <div className="px-8 pt-8 pb-4 flex items-center justify-between border-b border-neutral-800/80 bg-neutral-950/60">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 shadow-inner">
              <Clapperboard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-neutral-100">
                  Draft<span className="text-teal-400">Craft</span>
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20">
                  Studio Edition
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                Screenplay Production Intelligence · Real-Time Logical Scene Budgeting
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenAuth()}
              className="px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-medium text-neutral-200 flex items-center gap-1.5 transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-teal-400" />
              <span>
                {isAccountVerified
                  ? userEmail || 'Account'
                  : isEmailVerificationPending
                    ? 'Verify Email'
                    : 'Sign In / Save'}
              </span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-neutral-400 hover:text-white rounded-xl hover:bg-neutral-800 transition-colors"
              title="Continue to current workspace"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* VIEW 1: Main Welcome & Decision Lead-In */}
        {view === 'main' && (
          <div className="p-8 space-y-8">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <h1 className="text-2xl md:text-3xl font-extrabold text-neutral-100 tracking-tight">
                How would you like to begin?
              </h1>
              <p className="text-sm text-neutral-400 leading-relaxed">
                Create a new screenplay from a blank page or load and upload an existing script to instantly calculate scene breakdowns and budgets.
              </p>
            </div>

            {/* Two Primary Paths: Create vs Load */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Path 1: Create New Script */}
              <div
                onClick={() => setView('create')}
                className="group relative p-6 rounded-2xl bg-neutral-950 border border-neutral-800 hover:border-teal-500/60 hover:bg-neutral-950/90 transition-all cursor-pointer shadow-lg flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 group-hover:scale-105 group-hover:border-teal-400 transition-all">
                    <Plus className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-neutral-100 group-hover:text-teal-300 transition-colors">
                      Create New Script
                    </h2>
                    <p className="text-xs text-neutral-400 leading-relaxed mt-1.5">
                      Start writing with standard 10-cpi Courier formatting. Set title, screenwriter, genre, target budget, and production location.
                    </p>
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-neutral-800/80 flex items-center justify-between text-xs font-semibold text-teal-400">
                  <span>Start a New Script</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>

              {/* Path 2: Load / Upload Existing Script */}
              <div
                onClick={() => {
                  setView('load');
                  setLoadTab('upload');
                }}
                className="group relative p-6 rounded-2xl bg-neutral-950 border border-neutral-800 hover:border-teal-500/60 hover:bg-neutral-950/90 transition-all cursor-pointer shadow-lg flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 group-hover:scale-105 group-hover:border-teal-400 transition-all">
                    <FolderOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-neutral-100 group-hover:text-teal-300 transition-colors">
                      Load or Upload Script
                    </h2>
                    <p className="text-xs text-neutral-400 leading-relaxed mt-1.5">
                      Upload screenplay files (.pdf, .docx, .fdx, .txt, .fountain), open your account&apos;s saved scripts, or load the Neon Cipher example screenplay.
                    </p>
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-neutral-800/80 flex items-center justify-between text-xs font-semibold text-teal-400">
                  <span>Open Load Hub & Example</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>

            {/* Bottom: Quick Resume of Active Project */}
            {currentProject && (
              <div className="p-4 rounded-xl bg-neutral-950/60 border border-neutral-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                  <div className="text-neutral-300">
                    <span className="text-neutral-500 mr-1.5">Currently Active:</span>
                    <span className="font-bold text-neutral-100">{currentProject.name}</span>
                    <span className="text-neutral-500 mx-2">·</span>
                    <span className="text-neutral-400 font-mono-numbers">
                      Target: {formatCurrency(currentProject.targetBudget || 500000)}
                    </span>
                  </div>
                </div>

                <button
                  onClick={onClose}
                  className="px-4 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white font-medium transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <span>Continue Editing Draft</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: Create New Script Form (NO example scripts here) */}
        {view === 'create' && (
          <div className="p-8 space-y-6">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setView('main')}
                className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-teal-300 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back to Main Menu</span>
              </button>
              <button
                onClick={handleQuickBlank}
                className="text-xs text-teal-400 hover:text-teal-300 underline font-medium"
              >
                Skip details & start with blank draft →
              </button>
            </div>

            {!isAccountVerified && (
              <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800 flex items-center justify-between gap-3 text-xs">
                <span className="text-neutral-300">
                  Guest drafts stay in temporary memory. Create an email &amp; password account to save your work.
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenAuth(
                      'Create an email & password account or sign in to save projects across sessions.'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-teal-400 hover:bg-teal-300 text-neutral-950 font-bold shrink-0 transition-colors"
                >
                  Sign In / Sign Up
                </button>
              </div>
            )}

            <div>
              <h2 className="text-xl font-bold text-neutral-100">Configure New Screenplay</h2>
              <p className="text-xs text-neutral-400 mt-1">
                Enter your production parameters. DraftCraft will configure initial top-sheet projections accordingly.
              </p>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-neutral-300 font-medium mb-1.5">
                  Screenplay Title <span className="text-teal-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Midnight Horizon"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-4 py-2.5 text-neutral-100 text-sm focus:outline-none focus:border-teal-400 transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-neutral-300 font-medium mb-1.5">Screenwriter</label>
                  <input
                    type="text"
                    placeholder="e.g. Jane Doe"
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-4 py-2.5 text-neutral-100 text-sm focus:outline-none focus:border-teal-400 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-neutral-300 font-medium mb-1.5">Genre</label>
                  <input
                    type="text"
                    placeholder="e.g. Neo-Noir Thriller"
                    value={newGenre}
                    onChange={(e) => setNewGenre(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-4 py-2.5 text-neutral-100 text-sm focus:outline-none focus:border-teal-400 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-neutral-300 font-medium mb-1.5">
                    Target Production Budget ($)
                  </label>
                  <input
                    type="number"
                    value={newBudget}
                    onChange={(e) => setNewBudget(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-4 py-2.5 text-neutral-100 font-mono-numbers text-sm focus:outline-none focus:border-teal-400 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-neutral-300 font-medium mb-1.5">
                    Planned Production Hub
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Atlanta, GA (30% Tax Incentive)"
                    value={newLoc}
                    onChange={(e) => setNewLoc(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-4 py-2.5 text-neutral-100 text-sm focus:outline-none focus:border-teal-400 transition-colors"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setView('main')}
                  className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-neutral-950 font-bold transition-colors shadow-md"
                >
                  Create & Open Screenplay
                </button>
              </div>
            </form>
          </div>
        )}

        {/* VIEW 3: Load or Upload Hub (ONLY here does the example script appear) */}
        {view === 'load' && (
          <div className="p-8 space-y-6">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setView('main')}
                className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-teal-300 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back to Main Menu</span>
              </button>
              <span className="text-xs text-neutral-500 font-mono-numbers">
                {isAccountVerified
                  ? `${savedProjects.length} Saved Script${savedProjects.length !== 1 ? 's' : ''}`
                  : 'Sign in to save scripts'}
              </span>
            </div>

            {/* Load Hub Navigation Tabs */}
            <div className="flex items-center gap-1 p-1 bg-neutral-950 rounded-xl border border-neutral-800 text-xs">
              <button
                onClick={() => setLoadTab('upload')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-medium transition-all ${
                  loadTab === 'upload'
                    ? 'bg-neutral-800 text-teal-300 shadow-sm border border-neutral-700'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File</span>
              </button>

              <button
                onClick={() => setLoadTab('saved')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-medium transition-all ${
                  loadTab === 'saved'
                    ? 'bg-neutral-800 text-teal-300 shadow-sm border border-neutral-700'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Saved Projects ({isAccountVerified ? savedProjects.length : 0})</span>
              </button>

              <button
                onClick={() => setLoadTab('examples')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-medium transition-all ${
                  loadTab === 'examples'
                    ? 'bg-teal-500/20 text-teal-300 shadow-sm border border-teal-500/30'
                    : 'text-neutral-400 hover:text-teal-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                <span>Example Screenplay</span>
              </button>
            </div>

            {/* TAB 1: File Upload */}
            {loadTab === 'upload' && (
              <div className="space-y-4">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="p-10 border-2 border-dashed border-neutral-700 hover:border-teal-400 rounded-2xl bg-neutral-950/70 hover:bg-neutral-950 flex flex-col items-center justify-center text-center cursor-pointer transition-all group"
                >
                  <div className="w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mb-3 group-hover:scale-105 transition-transform">
                    <Upload className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-bold text-neutral-100 group-hover:text-teal-300 transition-colors">
                    {isUploading ? 'Importing Screenplay...' : 'Click or Drag Screenplay File Here'}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1 max-w-md">
                    Universal support for PDF (.pdf), Microsoft Word (.docx), Final Draft (.fdx), Plain Text (.txt), and Fountain (.fountain).
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-[11px] text-neutral-500 font-mono-numbers">
                    <span>PDF</span>
                    <span>·</span>
                    <span>DOCX</span>
                    <span>·</span>
                    <span>FDX</span>
                    <span>·</span>
                    <span>FOUNTAIN</span>
                    <span>·</span>
                    <span>TXT</span>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.doc,.fdx,.fountain,.txt,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className="p-3 bg-neutral-950/40 rounded-xl border border-neutral-800/80 text-[11px] text-neutral-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>
                    Screenplay formatting coordinates, character cues (20 spaces), and dialogue blocks (10 spaces) are automatically preserved.
                  </span>
                </div>
              </div>
            )}

            {/* TAB 2: Saved Projects (Account-Gated) */}
            {loadTab === 'saved' && (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {!isAccountVerified ? (
                  <div className="p-8 rounded-2xl bg-neutral-950 border border-neutral-800 text-center space-y-4">
                    <div className="w-12 h-12 mx-auto rounded-xl bg-teal-500/10 border border-teal-500/25 flex items-center justify-center text-teal-400">
                      <Lock className="w-6 h-6" />
                    </div>
                    <div className="space-y-1.5 max-w-md mx-auto">
                      <h3 className="text-base font-bold text-neutral-100">
                        {isEmailVerificationPending
                          ? 'Verify Your Email to Access Saved Projects'
                          : 'Sign In to Save & Load Cloud Projects'}
                      </h3>
                      <p className="text-xs text-neutral-400 leading-relaxed">
                        Saving screenplays and budget breakdowns requires a verified email &amp; password account.
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        onOpenAuth(
                          'Create an email & password account or sign in to view and save your screenplay projects.'
                        )
                      }
                      className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-neutral-950 font-bold text-xs transition-colors"
                    >
                      {isEmailVerificationPending
                        ? 'Check Verification Status'
                        : 'Create Account or Sign In'}
                    </button>
                  </div>
                ) : savedProjects.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-neutral-950 border border-neutral-800 text-center space-y-2 text-xs text-neutral-400">
                    <p className="text-sm font-semibold text-neutral-200">No saved projects yet</p>
                    <p>Create a new script or upload a file and click Save in the workspace to store it in your account.</p>
                  </div>
                ) : (
                  savedProjects.map((proj) => {
                    const isActive = proj.id === currentProject?.id;
                    return (
                      <div
                        key={proj.id}
                        onClick={() => {
                          onSelectProject(proj.id);
                          onClose();
                        }}
                        className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                          isActive
                            ? 'bg-neutral-950 border-teal-500/60 shadow-md ring-1 ring-teal-500/20'
                            : 'bg-neutral-950/60 border-neutral-800 hover:border-neutral-700 hover:bg-neutral-950'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-neutral-100 truncate">
                              {proj.name}
                            </h4>
                            {isActive && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30 shrink-0">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-neutral-400 mt-1 flex-wrap">
                            <span>By {proj.author}</span>
                            <span aria-hidden="true">·</span>
                            <span>{proj.genre}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-numbers">
                              Target: {formatCurrency(proj.targetBudget)}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectProject(proj.id);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-teal-300 text-xs font-semibold shrink-0 transition-colors"
                        >
                          Open Draft
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB 3: Example Screenplay (ONLY available here in the load flow!) */}
            {loadTab === 'examples' && (
              <div className="space-y-3.5 max-h-[420px] overflow-y-auto pr-1">
                <div className="text-xs text-neutral-400 mb-1">
                  Load the default sample screenplay to explore real-time scene budgets, cast compensation, and equipment packages:
                </div>

                {EXAMPLE_SCREENPLAYS.map((sample) => (
                  <div
                    key={sample.id}
                    className="p-5 rounded-2xl bg-neutral-950 border border-neutral-800 hover:border-teal-500/50 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-5 group"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h4 className="text-base font-bold text-neutral-100 group-hover:text-teal-300 transition-colors">
                          {sample.title}
                        </h4>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20 font-mono-numbers">
                          {sample.tag}
                        </span>
                      </div>

                      <p className="text-xs text-neutral-300 leading-relaxed">
                        {sample.logline}
                      </p>

                      <div className="flex items-center gap-3 text-[11px] text-neutral-400 flex-wrap font-mono-numbers pt-1">
                        <span className="flex items-center gap-1">
                          <BookOpen className="w-3 h-3 text-neutral-500" />
                          <span>{sample.pages} Pages</span>
                        </span>
                        <span>·</span>
                        <span className="flex items-center gap-1">
                          <Film className="w-3 h-3 text-neutral-500" />
                          <span>{sample.scenesCount} Scenes</span>
                        </span>
                        <span>·</span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3 text-neutral-500" />
                          <span>{sample.charactersCount} Speaking Roles</span>
                        </span>
                        <span>·</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-neutral-500" />
                          <span className="font-sans">{sample.location}</span>
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleSelectSample(sample.id)}
                      className="w-full md:w-auto px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-neutral-950 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-colors shadow-sm"
                    >
                      <span>Load Screenplay</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Modal Footer */}
        <div className="px-8 py-4 border-t border-neutral-800/80 bg-neutral-950/70 flex items-center justify-between text-xs text-neutral-500">
          <div className="flex items-center gap-2">
            <span>DraftCraft Film & Television Platform</span>
            <span>·</span>
            <span>10-CPI Courier Standard</span>
          </div>

          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-200 transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
