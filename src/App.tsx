import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { Header, ActiveTab } from './components/Header';
import { ScreenplayEditor } from './components/ScreenplayEditor';
import { SceneBreakdownView } from './components/SceneBreakdownView';
import { BudgetDashboard } from './components/BudgetDashboard';
import { CastManager } from './components/CastManager';
import { EquipmentLogisticsManager } from './components/EquipmentLogisticsManager';
import { AIAuditModal } from './components/AIAuditModal';
import { ExportModal } from './components/ExportModal';
import { BudgetImpactModal } from './components/BudgetImpactModal';
import { BudgetFormulaAuditModal } from './components/BudgetFormulaAuditModal';
import { ProjectManagerModal } from './components/ProjectManagerModal';
import { MainMenuLeadIn } from './components/MainMenuLeadIn';
import { AuthModal } from './components/AuthModal';
import {
  parseScreenplayText,
  BUDGET_TIERS,
  STANDARD_EQUIPMENT_PACKAGES,
  SAMPLE_SCRIPTS,
} from './utils/screenplayParser';
import { calculateTopSheetBudget } from './utils/budgetEngine';
import { generateBudgetImpactRecommendations } from './utils/budgetOptimizer';
import { createDefaultProject, createTemporaryProject } from './utils/projectStorage';
import {
  ensureUserProfile,
  subscribeToUserProjects,
  saveProjectToFirestore,
  deleteProjectFromFirestore,
  sanitizeProjectId,
} from './utils/firestoreStorage';
import { importDocumentFile } from './utils/documentIo';
import {
  BudgetTierConfig,
  CharacterProfile,
  AIScriptAudit,
  ProjectMetadata,
  SceneOverride,
  EquipmentPackage,
  BudgetImpactRecommendation,
} from './types/script';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function App() {
  // Firebase Authentication & Cloud Projects State
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [cloudProjects, setCloudProjects] = useState<ProjectMetadata[]>([]);
  const [fatalFirestoreError, setFatalFirestoreError] = useState<Error | null>(null);

  if (fatalFirestoreError) {
    throw fatalFirestoreError;
  }

  const isAccountVerified = Boolean(authUser && authUser.emailVerified);
  const isEmailVerificationPending = Boolean(authUser && !authUser.emailVerified);

  // Active Working Project Metadata (in-memory unless saved to verified account)
  const [activeProjectMeta, setActiveProjectMeta] = useState<ProjectMetadata>(() =>
    createDefaultProject()
  );

  // Working Project Editable State
  const [scriptText, setScriptText] = useState<string>(activeProjectMeta.scriptText);
  const [currentTierId, setCurrentTierId] = useState<
    'micro' | 'low' | 'indie' | 'studio' | 'custom'
  >(activeProjectMeta.tierId);
  const [customTierConfig, setCustomTierConfig] = useState<BudgetTierConfig | undefined>(
    activeProjectMeta.customTierConfig
  );
  const [targetBudget, setTargetBudget] = useState<number>(
    activeProjectMeta.targetBudget || 500000
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('editor');
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);

  const [sceneOverrides, setSceneOverrides] = useState<Record<string, SceneOverride>>(
    activeProjectMeta.sceneOverrides || {}
  );
  const [customCastProfiles, setCustomCastProfiles] = useState<
    Record<string, Partial<CharacterProfile>>
  >(activeProjectMeta.customCastProfiles || {});
  const [equipmentPackages, setEquipmentPackages] = useState<EquipmentPackage[]>(
    activeProjectMeta.customEquipmentPackages || STANDARD_EQUIPMENT_PACKAGES
  );
  const [disabledSceneEquipment, setDisabledSceneEquipment] = useState<Record<string, string[]>>(
    activeProjectMeta.disabledSceneEquipment || {}
  );

  // Modals state
  const [auditData, setAuditData] = useState<AIScriptAudit | null>(null);
  const [isAiAuditing, setIsAiAuditing] = useState<boolean>(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isBudgetImpactModalOpen, setIsBudgetImpactModalOpen] = useState<boolean>(false);
  const [isFormulaAuditOpen, setIsFormulaAuditOpen] = useState<boolean>(false);
  const [selectedFormulaItemCode, setSelectedFormulaItemCode] = useState<string | null>(null);
  const [isProjectsModalOpen, setIsProjectsModalOpen] = useState<boolean>(false);
  const [isMainMenuOpen, setIsMainMenuOpen] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authReasonMessage, setAuthReasonMessage] = useState<string | null>(null);

  // Upload & Toast status
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadNotice, setUploadNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Cloud save status
  const [isAutosaved, setIsAutosaved] = useState<boolean>(true);
  const [isSavingToCloud, setIsSavingToCloud] = useState<boolean>(false);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveAfterAuthRef = useRef<boolean>(false);

  const isCurrentProjectSavedInCloud = useMemo(() => {
    if (!isAccountVerified) return false;
    return cloudProjects.some((p) => p.id === activeProjectMeta.id);
  }, [isAccountVerified, cloudProjects, activeProjectMeta.id]);

  const buildCurrentSnapshot = useCallback(
    (overrideId?: string): ProjectMetadata => ({
      ...activeProjectMeta,
      id: overrideId || activeProjectMeta.id,
      scriptText,
      tierId: currentTierId,
      customTierConfig,
      targetBudget,
      sceneOverrides,
      customCastProfiles,
      customEquipmentPackages: equipmentPackages,
      disabledSceneEquipment,
      updatedAt: Date.now(),
    }),
    [
      activeProjectMeta,
      scriptText,
      currentTierId,
      customTierConfig,
      targetBudget,
      sceneOverrides,
      customCastProfiles,
      equipmentPackages,
      disabledSceneEquipment,
    ]
  );

  // Listen for Firebase Auth state changes
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setIsAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Subscribe to Firestore projects ONLY when user is signed in AND email is verified
  useEffect(() => {
    if (!isAuthReady || !authUser || !authUser.emailVerified) {
      setCloudProjects([]);
      return;
    }

    let unsubProjects: (() => void) | undefined;
    let cancelled = false;

    ensureUserProfile(authUser)
      .then(() => {
        if (cancelled) return;
        unsubProjects = subscribeToUserProjects(
          authUser.uid,
          (projects) => {
            setCloudProjects(projects);
          },
          (err) => {
            setFatalFirestoreError(err);
          }
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => {
      cancelled = true;
      if (unsubProjects) unsubProjects();
    };
  }, [isAuthReady, authUser, authUser?.emailVerified]);

  const loadProjectIntoWorkspace = useCallback((proj: ProjectMetadata) => {
    setActiveProjectMeta(proj);
    setScriptText(proj.scriptText);
    setCurrentTierId(proj.tierId);
    setCustomTierConfig(proj.customTierConfig);
    setTargetBudget(proj.targetBudget || 500000);
    setSceneOverrides(proj.sceneOverrides || {});
    setCustomCastProfiles(proj.customCastProfiles || {});
    setEquipmentPackages(proj.customEquipmentPackages || STANDARD_EQUIPMENT_PACKAGES);
    setDisabledSceneEquipment(proj.disabledSceneEquipment || {});
    setSelectedSceneId(null);
    setIsAutosaved(true);
  }, []);

  const showNotice = useCallback((type: 'success' | 'error', message: string, duration = 5000) => {
    setUploadNotice({ type, message });
    setTimeout(() => setUploadNotice(null), duration);
  }, []);

  const handleOpenAuth = useCallback((reason?: string) => {
    setAuthReasonMessage(reason || null);
    setIsAuthModalOpen(true);
  }, []);

  const performCloudSave = useCallback(
    async (user: User, snapshot: ProjectMetadata, existsInCloud: boolean) => {
      setIsSavingToCloud(true);
      try {
        const targetId = existsInCloud
          ? snapshot.id
          : snapshot.id.startsWith('temp_') || snapshot.id === 'proj_neon_cipher_demo'
            ? sanitizeProjectId(`proj_${Date.now()}`)
            : sanitizeProjectId(snapshot.id);

        const saved = await saveProjectToFirestore(
          user,
          { ...snapshot, id: targetId },
          existsInCloud
        );
        setActiveProjectMeta(saved);
        setIsAutosaved(true);
        return saved;
      } finally {
        setIsSavingToCloud(false);
      }
    },
    []
  );

  // Save Project button handler (strictly gated by email & password account)
  const handleSaveProject = useCallback(async () => {
    if (!authUser || !authUser.emailVerified) {
      pendingSaveAfterAuthRef.current = true;
      handleOpenAuth(
        authUser
          ? 'Please verify your email address to save your screenplay and production budget.'
          : 'Create an email & password account or sign in to save your screenplay and production budget.'
      );
      return;
    }

    try {
      const snapshot = buildCurrentSnapshot();
      const existsInCloud = cloudProjects.some((p) => p.id === snapshot.id);
      const saved = await performCloudSave(authUser, snapshot, existsInCloud);
      showNotice('success', `Saved "${saved.name}" to your DraftCraft account.`);
    } catch (err) {
      setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
    }
  }, [
    authUser,
    buildCurrentSnapshot,
    cloudProjects,
    handleOpenAuth,
    performCloudSave,
    showNotice,
  ]);

  // Complete pending save right after user verifies/signs in inside AuthModal
  const handleVerifiedReady = useCallback(
    async (verifiedUser: User) => {
      if (!pendingSaveAfterAuthRef.current) return;
      pendingSaveAfterAuthRef.current = false;
      try {
        const snapshot = buildCurrentSnapshot();
        const existsInCloud = cloudProjects.some((p) => p.id === snapshot.id);
        const saved = await performCloudSave(verifiedUser, snapshot, existsInCloud);
        showNotice('success', `Signed in and saved "${saved.name}" to your account.`);
      } catch (err) {
        setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
      }
    },
    [buildCurrentSnapshot, cloudProjects, performCloudSave, showNotice]
  );

  // Cloud Autosave ONLY for verified authenticated users on already-saved cloud projects
  useEffect(() => {
    if (!isAccountVerified || !authUser || !isCurrentProjectSavedInCloud) {
      setIsAutosaved(false);
      return;
    }

    setIsAutosaved(false);
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);

    autosaveTimerRef.current = setTimeout(() => {
      const snapshot = buildCurrentSnapshot();
      performCloudSave(authUser, snapshot, true).catch((err) => {
        setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
      });
    }, 900);

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [
    scriptText,
    currentTierId,
    customTierConfig,
    targetBudget,
    sceneOverrides,
    customCastProfiles,
    equipmentPackages,
    disabledSceneEquipment,
    isAccountVerified,
    authUser,
    isCurrentProjectSavedInCloud,
    buildCurrentSnapshot,
    performCloudSave,
  ]);

  // Active budget tier calculation
  const currentTier: BudgetTierConfig = useMemo(() => {
    if (currentTierId === 'custom' && customTierConfig) {
      return customTierConfig;
    }
    return BUDGET_TIERS[currentTierId] || BUDGET_TIERS.low;
  }, [currentTierId, customTierConfig]);

  // Parse scenes with persistent IDs & overrides
  const scenes = useMemo(() => {
    return parseScreenplayText(
      scriptText,
      currentTier,
      sceneOverrides,
      disabledSceneEquipment,
      equipmentPackages
    );
  }, [scriptText, currentTier, sceneOverrides, disabledSceneEquipment, equipmentPackages]);

  // Calculate top sheet budget & characters
  const { topSheet, characters, shootDays } = useMemo(() => {
    return calculateTopSheetBudget(scenes, currentTier, customCastProfiles);
  }, [scenes, currentTier, customCastProfiles]);

  // Generate Budget Impact recommendations
  const budgetImpactRecommendations = useMemo(() => {
    return generateBudgetImpactRecommendations(
      scenes,
      characters,
      topSheet.grandTotal,
      targetBudget,
      currentTier
    );
  }, [scenes, characters, topSheet.grandTotal, targetBudget, currentTier]);

  // Switch between cloud-saved projects
  const handleSelectProject = (id: string) => {
    const proj = cloudProjects.find((p) => p.id === id);
    if (!proj) return;
    loadProjectIntoWorkspace(proj);
  };

  // Create project (saved to Firestore if verified account; temporary session draft otherwise)
  const handleCreateProject = async (
    name: string,
    author: string,
    genre: string,
    target: number,
    location: string
  ) => {
    const draft = createTemporaryProject({
      name,
      author,
      genre,
      targetBudget: target,
      productionLocation: location,
    });
    loadProjectIntoWorkspace(draft);

    if (authUser && authUser.emailVerified) {
      try {
        const saved = await performCloudSave(authUser, draft, false);
        showNotice('success', `Created and saved "${saved.name}" to your account.`);
      } catch (err) {
        setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
      }
    } else {
      showNotice(
        'success',
        `Opened "${draft.name}" in temporary session mode. Sign in with email & password to save.`
      );
    }
  };

  const handleDuplicateProject = async (id: string) => {
    if (!authUser || !authUser.emailVerified) {
      handleOpenAuth('Sign in with email & password to duplicate and save projects.');
      return;
    }
    const source = cloudProjects.find((p) => p.id === id);
    if (!source) return;
    const dup: ProjectMetadata = {
      ...source,
      id: sanitizeProjectId(`proj_${Date.now()}`),
      name: `${source.name} (Copy)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    loadProjectIntoWorkspace(dup);
    try {
      await performCloudSave(authUser, dup, false);
      showNotice('success', `Duplicated "${dup.name}".`);
    } catch (err) {
      setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!authUser || !authUser.emailVerified) return;
    try {
      await deleteProjectFromFirestore(authUser.uid, id);
      if (activeProjectMeta.id === id) {
        const remaining = cloudProjects.filter((p) => p.id !== id);
        if (remaining.length > 0) {
          loadProjectIntoWorkspace(remaining[0]);
        } else {
          loadProjectIntoWorkspace(createDefaultProject());
        }
      }
      showNotice('success', 'Project deleted from your account.');
    } catch (err) {
      setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleUploadFile = async (file: File) => {
    setIsUploading(true);
    setUploadNotice(null);
    try {
      const result = await importDocumentFile(file);
      const formatLabel = result.format.toUpperCase();
      const restored = result.restoredProject;
      const importedProj: ProjectMetadata = {
        id: `temp_${Date.now()}`,
        name: result.title || 'Imported Screenplay',
        author: result.author || restored?.author || 'Screenwriter',
        genre: restored?.genre || `Screenplay (.${result.format})`,
        targetBudget: restored?.targetBudget || targetBudget || 500000,
        productionLocation:
          restored?.productionLocation ||
          activeProjectMeta.productionLocation ||
          'Los Angeles, CA',
        scriptText: result.scriptText,
        tierId: restored?.tierId || currentTierId,
        customTierConfig: restored?.customTierConfig || customTierConfig,
        sceneOverrides: restored?.sceneOverrides || {},
        customCastProfiles: restored?.customCastProfiles || {},
        customEquipmentPackages: restored?.customEquipmentPackages || equipmentPackages,
        disabledSceneEquipment: restored?.disabledSceneEquipment || {},
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      loadProjectIntoWorkspace(importedProj);
      setActiveTab('editor');

      if (authUser && authUser.emailVerified) {
        const saved = await performCloudSave(authUser, importedProj, false);
        showNotice(
          'success',
          `Imported & saved "${saved.name}" (.${formatLabel}) — scenes and production budget calculated.`
        );
      } else {
        showNotice(
          'success',
          `Imported "${importedProj.name}" (.${formatLabel}) into temporary session. Click Save to keep it in your account.`
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to import screenplay file.';
      showNotice('error', msg, 6000);
    } finally {
      setIsUploading(false);
    }
  };

  const handleLoadSampleProject = (sampleKey: 'actionThriller') => {
    if (sampleKey !== 'actionThriller') return;
    const sampleProj = createDefaultProject();
    sampleProj.scriptText = SAMPLE_SCRIPTS.actionThriller;
    loadProjectIntoWorkspace(sampleProj);
    setActiveTab('editor');
    setIsMainMenuOpen(false);
  };

  // Persistent Scene Override
  const handleUpdateSceneOverride = (sceneId: string, overrides: SceneOverride) => {
    setSceneOverrides((prev) => ({
      ...prev,
      [sceneId]: overrides,
    }));
  };

  // Scene Equipment Toggle
  const handleToggleSceneEquipment = (sceneId: string, packageId: string) => {
    setDisabledSceneEquipment((prev) => {
      const existing = prev[sceneId] || [];
      const updated = existing.includes(packageId)
        ? existing.filter((id) => id !== packageId)
        : [...existing, packageId];
      return { ...prev, [sceneId]: updated };
    });
  };

  // Update Character Profile
  const handleUpdateCharacter = (name: string, updates: Partial<CharacterProfile>) => {
    setCustomCastProfiles((prev) => ({
      ...prev,
      [name]: { ...(prev[name] || {}), ...updates },
    }));
  };

  // Jump to scene
  const handleSelectSceneFromAnywhere = (sceneId: string) => {
    setSelectedSceneId(sceneId);
    if (activeTab === 'editor') {
      setActiveTab('breakdowns');
    }
  };

  // Apply Budget Impact Recommendation directly to script
  const handleApplyRecommendation = (rec: BudgetImpactRecommendation) => {
    if (rec.actionType === 'convert_night_to_day') {
      let updated = scriptText;
      rec.affectedSceneIds.forEach((sid) => {
        const sc = scenes.find((s) => s.id === sid);
        if (sc) {
          const oldSlug = sc.slugline;
          const newSlug = oldSlug.replace(/-\s*NIGHT/gi, '- DAY');
          updated = updated.replace(oldSlug, newSlug);
        }
      });
      setScriptText(updated);
    } else if (rec.actionType === 'merge_location') {
      const targetLoc = rec.actionData.targetLocation;
      const sourceLocs: string[] = rec.actionData.sourceLocations || [];
      let updated = scriptText;
      sourceLocs.forEach((loc) => {
        const reg = new RegExp(loc, 'gi');
        updated = updated.replace(reg, targetLoc);
      });
      setScriptText(updated);
    } else if (rec.actionType === 'consolidate_cast') {
      const keep = rec.actionData.keepCharacter;
      const replaceList: string[] = rec.actionData.replaceCharacters || [];
      let updated = scriptText;
      replaceList.forEach((char) => {
        const reg = new RegExp(`\\b${char}\\b`, 'g');
        updated = updated.replace(reg, keep);
      });
      setScriptText(updated);
    } else if (rec.actionType === 'remove_specialty_gear') {
      let updated = scriptText.replace(
        /Rain lashes the corrugated/gi,
        'Distant thunder rumbles over the wet'
      );
      updated = updated.replace(/rain-slicked/gi, 'slicked');
      setScriptText(updated);
    }

    rec.applied = true;
  };

  // Run full-script AI Producer Audit
  const handleRunAiAudit = async () => {
    setIsAiAuditing(true);
    setIsAuditModalOpen(true);

    try {
      const scenesSummary = scenes.map((s) => ({
        sceneNumber: s.number,
        sceneId: s.id,
        slugline: s.slugline,
        intExt: s.intExt,
        location: s.location,
        timeOfDay: s.timeOfDay,
        pageLength: s.pageDisplay,
        characters: s.characters.map((c) => c.name),
        extras: s.detectedExtrasCount,
        stunts: s.detectedStunts,
        vehicles: s.detectedVehicles,
        projectedCost: s.costBreakdown.totalSceneCost,
      }));

      const response = await fetch('/api/ai/audit-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scriptTitle: activeProjectMeta.name,
          scriptText: scriptText,
          scenesSummary,
          budgetTier: currentTier.name,
          currentTotal: topSheet.grandTotal,
        }),
      });

      const data = await response.json();
      if (data.analysis) {
        setAuditData(data.analysis);
      }
    } catch (err) {
      console.error('Failed to run AI script audit:', err);
    } finally {
      setIsAiAuditing(false);
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-neutral-950 text-neutral-100">
      {/* 3-Zone Header Contract */}
      <Header
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        onOpenMainMenu={() => setIsMainMenuOpen(true)}
        onOpenAudit={handleRunAiAudit}
        onOpenExport={() => setIsExportModalOpen(true)}
        onOpenBudgetImpact={() => setIsBudgetImpactModalOpen(true)}
        onOpenProjects={() => setIsProjectsModalOpen(true)}
        onQuickUploadFile={handleUploadFile}
        onSaveProject={handleSaveProject}
        onOpenAuth={() => handleOpenAuth()}
        currentProjectName={activeProjectMeta.name}
        totalBudget={topSheet.grandTotal}
        totalPages={topSheet.totalPages}
        estimatedDays={shootDays}
        isAiAuditing={isAiAuditing}
        isAutosaved={isAutosaved}
        isSavingToCloud={isSavingToCloud}
        isAccountVerified={isAccountVerified}
        isEmailVerificationPending={isEmailVerificationPending}
        userEmail={authUser?.email}
        isCurrentProjectSavedInCloud={isCurrentProjectSavedInCloud}
        isUploading={isUploading}
      />

      {/* Upload / Save Notification Toast */}
      {uploadNotice && (
        <div
          className={`px-4 py-2 text-xs font-medium flex items-center justify-between border-b shrink-0 ${
            uploadNotice.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : 'bg-red-950/90 border-red-500/40 text-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {uploadNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{uploadNotice.message}</span>
          </div>
          <button onClick={() => setUploadNotice(null)} className="p-0.5 hover:opacity-80">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Workspace Body */}
      <main className="flex-1 flex overflow-hidden">
        {activeTab === 'editor' && (
          <ScreenplayEditor
            scriptText={scriptText}
            onChangeScriptText={(newText) => setScriptText(newText)}
            scenes={scenes}
            onSelectScene={handleSelectSceneFromAnywhere}
            selectedSceneId={selectedSceneId}
            onUploadFile={handleUploadFile}
            onOpenExport={() => setIsExportModalOpen(true)}
          />
        )}

        {activeTab === 'breakdowns' && (
          <SceneBreakdownView
            scenes={scenes}
            onUpdateSceneOverride={handleUpdateSceneOverride}
            onToggleSceneEquipment={handleToggleSceneEquipment}
            selectedSceneId={selectedSceneId}
            onSelectScene={(id) => setSelectedSceneId(id)}
          />
        )}

        {activeTab === 'budget' && (
          <BudgetDashboard
            topSheet={topSheet}
            currentTier={currentTier}
            onChangeTier={(tierId) => setCurrentTierId(tierId)}
            onUpdateCustomTier={(tier) => {
              setCustomTierConfig(tier);
              setCurrentTierId('custom');
            }}
            onOpenFormulaAudit={(itemCode) => {
              setSelectedFormulaItemCode(itemCode || null);
              setIsFormulaAuditOpen(true);
            }}
            onOpenBudgetImpact={() => setIsBudgetImpactModalOpen(true)}
            targetBudget={targetBudget}
            scenes={scenes}
            onSelectScene={handleSelectSceneFromAnywhere}
          />
        )}

        {activeTab === 'cast' && (
          <CastManager
            characters={characters}
            scenes={scenes}
            onUpdateCharacter={handleUpdateCharacter}
          />
        )}

        {activeTab === 'equipment' && (
          <EquipmentLogisticsManager
            scenes={scenes}
            currentTier={currentTier}
            equipmentPackages={equipmentPackages}
            onUpdatePackages={(pkgs) => setEquipmentPackages(pkgs)}
          />
        )}
      </main>

      {/* Budget Impact Mode Modal */}
      <BudgetImpactModal
        isOpen={isBudgetImpactModalOpen}
        onClose={() => setIsBudgetImpactModalOpen(false)}
        recommendations={budgetImpactRecommendations}
        currentBudget={topSheet.grandTotal}
        targetBudget={targetBudget}
        onUpdateTargetBudget={(val) => setTargetBudget(val)}
        onApplyRecommendation={handleApplyRecommendation}
        tier={currentTier}
      />

      {/* Formula Audit Modal */}
      <BudgetFormulaAuditModal
        isOpen={isFormulaAuditOpen}
        onClose={() => setIsFormulaAuditOpen(false)}
        auditTrail={topSheet.auditTrail}
        selectedItemCode={selectedFormulaItemCode}
      />

      {/* Project Management & Multi-Format Import Modal */}
      <ProjectManagerModal
        isOpen={isProjectsModalOpen}
        onClose={() => setIsProjectsModalOpen(false)}
        projects={cloudProjects}
        currentProjectId={activeProjectMeta.id}
        isAccountVerified={isAccountVerified}
        isEmailVerificationPending={isEmailVerificationPending}
        isCurrentProjectSavedInCloud={isCurrentProjectSavedInCloud}
        onOpenAuth={handleOpenAuth}
        onSaveCurrentProject={handleSaveProject}
        onSelectProject={handleSelectProject}
        onCreateProject={handleCreateProject}
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleDeleteProject}
        onUploadFile={handleUploadFile}
        onLoadSample={handleLoadSampleProject}
        isUploading={isUploading}
      />

      {/* Main Menu Lead-In (Active on app start & accessible anytime) */}
      <MainMenuLeadIn
        isOpen={isMainMenuOpen}
        onClose={() => setIsMainMenuOpen(false)}
        currentProject={activeProjectMeta}
        savedProjects={cloudProjects}
        isAccountVerified={isAccountVerified}
        isEmailVerificationPending={isEmailVerificationPending}
        userEmail={authUser?.email}
        onOpenAuth={handleOpenAuth}
        onSelectProject={(id) => {
          handleSelectProject(id);
          setIsMainMenuOpen(false);
        }}
        onCreateProject={(name, author, genre, target, location) => {
          handleCreateProject(name, author, genre, target, location);
          setIsMainMenuOpen(false);
        }}
        onUploadFile={async (file) => {
          await handleUploadFile(file);
          setIsMainMenuOpen(false);
        }}
        onLoadSample={handleLoadSampleProject}
        isUploading={isUploading}
      />

      {/* AI Producer Audit Modal */}
      <AIAuditModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
        auditData={auditData}
        isLoading={isAiAuditing}
        budgetTier={currentTier}
        onRunAudit={handleRunAiAudit}
        onOpenBudgetImpact={() => setIsBudgetImpactModalOpen(true)}
      />

      {/* Export Production Package Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        scriptText={scriptText}
        project={activeProjectMeta}
        topSheet={topSheet}
        scenes={scenes}
        characters={characters}
      />

      {/* Email & Password Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => {
          pendingSaveAfterAuthRef.current = false;
          setIsAuthModalOpen(false);
        }}
        currentUser={authUser}
        reasonMessage={authReasonMessage}
        onVerifiedReady={handleVerifiedReady}
      />
    </div>
  );
}
