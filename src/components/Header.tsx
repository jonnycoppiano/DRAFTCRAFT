import React, { useRef } from 'react';
import {
  Clapperboard,
  Sparkles,
  Download,
  Upload,
  DollarSign,
  Film,
  Users,
  Video,
  Sliders,
  FolderKanban,
  TrendingDown,
  Save,
  Lock,
  UserCheck,
} from 'lucide-react';

export type ActiveTab = 'editor' | 'breakdowns' | 'budget' | 'cast' | 'equipment';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenMainMenu: () => void;
  onOpenAudit: () => void;
  onOpenExport: () => void;
  onOpenBudgetImpact: () => void;
  onOpenProjects: () => void;
  onQuickUploadFile: (file: File) => void;
  onSaveProject: () => void;
  onOpenAuth: () => void;
  currentProjectName: string;
  totalBudget: number;
  totalPages: number;
  estimatedDays: number;
  isAiAuditing: boolean;
  isAutosaved: boolean;
  isSavingToCloud?: boolean;
  isAccountVerified: boolean;
  isEmailVerificationPending?: boolean;
  userEmail?: string | null;
  isCurrentProjectSavedInCloud: boolean;
  isUploading?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onOpenMainMenu,
  onOpenAudit,
  onOpenExport,
  onOpenBudgetImpact,
  onOpenProjects,
  onQuickUploadFile,
  onSaveProject,
  onOpenAuth,
  currentProjectName,
  totalBudget,
  totalPages,
  estimatedDays,
  isAiAuditing,
  isAutosaved,
  isSavingToCloud = false,
  isAccountVerified,
  isEmailVerificationPending = false,
  userEmail,
  isCurrentProjectSavedInCloud,
  isUploading,
}) => {
  const quickFileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onQuickUploadFile(file);
      e.target.value = '';
    }
  };

  return (
    <header className="flex items-center justify-between gap-4 px-5 py-3 border-b border-neutral-800 bg-neutral-950/90 backdrop-blur-md sticky top-0 z-40 select-none">
      {/* Zone 1: Brand Wordmark + Main Menu + Active Project Switcher */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          onClick={onOpenMainMenu}
          className="flex items-center gap-2.5 text-left group hover:opacity-90 transition-opacity"
          title="Open Main Menu Lead-In"
        >
          <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 group-hover:border-teal-400/60 transition-colors">
            <Clapperboard className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-neutral-100 whitespace-nowrap">
            Draft<span className="text-teal-400">Craft</span>
          </span>
        </button>

        <button
          onClick={onOpenMainMenu}
          className="hidden md:flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-teal-300 bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/20 font-medium transition-colors"
          title="Open start menu to create, load, or open the example screenplay"
        >
          <span>Main Menu</span>
        </button>

        <button
          onClick={onOpenProjects}
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[11px] text-neutral-300 transition-colors"
          title="Manage Saved Projects & Imports"
        >
          <FolderKanban className="w-3 h-3 text-teal-400" />
          <span className="max-w-[120px] truncate">{currentProjectName}</span>
        </button>
      </div>

      {/* Zone 2: Navigation Workspaces */}
      <nav className="hidden lg:flex items-center gap-1 bg-neutral-900/70 p-1 rounded-lg border border-neutral-800/80">
        <button
          onClick={() => onSelectTab('editor')}
          className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'editor'
              ? 'bg-neutral-800 text-neutral-100 shadow-sm'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Film className="w-3.5 h-3.5 text-teal-400" />
          <span>Screenplay</span>
        </button>

        <button
          onClick={() => onSelectTab('breakdowns')}
          className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'breakdowns'
              ? 'bg-neutral-800 text-neutral-100 shadow-sm'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-teal-400" />
          <span>Breakdowns</span>
        </button>

        <button
          onClick={() => onSelectTab('budget')}
          className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'budget'
              ? 'bg-neutral-800 text-neutral-100 shadow-sm'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <DollarSign className="w-3.5 h-3.5 text-teal-400" />
          <span>Top Sheet</span>
        </button>

        <button
          onClick={() => onSelectTab('cast')}
          className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'cast'
              ? 'bg-neutral-800 text-neutral-100 shadow-sm'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Users className="w-3.5 h-3.5 text-teal-400" />
          <span>Cast & Rates</span>
        </button>

        <button
          onClick={() => onSelectTab('equipment')}
          className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'equipment'
              ? 'bg-neutral-800 text-neutral-100 shadow-sm'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Video className="w-3.5 h-3.5 text-teal-400" />
          <span>Gear & Locations</span>
        </button>
      </nav>

      {/* Zone 3: Live Quick Stats, Save & File I/O Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Live Quick Totals */}
        <div className="hidden sm:flex items-center gap-2 text-xs text-neutral-400 border-r border-neutral-800 pr-2.5 font-mono-numbers">
          <span className="text-neutral-200 font-semibold">
            ${totalBudget.toLocaleString()}
          </span>
          <span aria-hidden="true" className="text-neutral-600">·</span>
          <span>{totalPages} pgs</span>
          <span aria-hidden="true" className="text-neutral-600">·</span>
          <span>{estimatedDays}d</span>
        </div>

        {/* Save / Account Button */}
        <button
          onClick={onSaveProject}
          disabled={isSavingToCloud}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
            isAccountVerified && isCurrentProjectSavedInCloud
              ? 'bg-neutral-900 hover:bg-neutral-800 border-neutral-700 text-teal-300'
              : 'bg-teal-500/10 hover:bg-teal-500/20 border-teal-500/30 text-teal-300'
          }`}
          title={
            isAccountVerified
              ? isCurrentProjectSavedInCloud
                ? 'Sync active project to your account'
                : 'Save current draft to your account'
              : 'Sign in or create an email & password account to save'
          }
        >
          {isAccountVerified ? (
            <Save className="w-3.5 h-3.5" />
          ) : (
            <Lock className="w-3.5 h-3.5" />
          )}
          <span className="hidden md:inline">
            {isSavingToCloud
              ? 'Saving...'
              : isAccountVerified
                ? isCurrentProjectSavedInCloud
                  ? isAutosaved
                    ? 'Saved'
                    : 'Save'
                  : 'Save Draft'
                : isEmailVerificationPending
                  ? 'Verify to Save'
                  : 'Save'}
          </span>
        </button>

        {/* Budget Impact Mode CTA */}
        <button
          onClick={onOpenBudgetImpact}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-colors whitespace-nowrap"
          title="Optimize screenplay for target budget"
        >
          <TrendingDown className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Budget Impact</span>
        </button>

        {/* AI Producer Audit */}
        <button
          onClick={onOpenAudit}
          disabled={isAiAuditing}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-teal-300 bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/30 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
          title="Run Line Producer AI Risk & Cost Optimization Audit"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">{isAiAuditing ? 'Auditing...' : 'AI Audit'}</span>
        </button>

        {/* Direct Upload Script Button (.pdf, .docx, .fdx, .txt, .fountain) */}
        <button
          onClick={() => quickFileInputRef.current?.click()}
          disabled={isUploading}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-neutral-200 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
          title="Upload Screenplay (.pdf, .docx, .fdx, .txt, .fountain)"
        >
          <Upload className="w-3.5 h-3.5 text-teal-400" />
          <span className="hidden md:inline">{isUploading ? 'Importing...' : 'Upload'}</span>
        </button>
        <input
          ref={quickFileInputRef}
          type="file"
          accept=".pdf,.docx,.doc,.fdx,.fountain,.txt,.json"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Export Package */}
        <button
          onClick={onOpenExport}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-950 bg-teal-400 hover:bg-teal-300 font-semibold rounded-lg transition-colors whitespace-nowrap"
          title="Export to PDF, DOCX, FDX, TXT, Fountain, or CSV"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export</span>
        </button>

        {/* Account Trigger */}
        <button
          onClick={onOpenAuth}
          className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-teal-300 transition-colors"
          title={
            isAccountVerified
              ? `Account (${userEmail || 'Signed in'})`
              : 'Sign in or create account'
          }
        >
          {isAccountVerified ? (
            <UserCheck className="w-4 h-4 text-teal-400" />
          ) : (
            <Lock className="w-4 h-4 text-neutral-400" />
          )}
        </button>
      </div>
    </header>
  );
};
