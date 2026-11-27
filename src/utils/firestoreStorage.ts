import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db, OperationType, handleFirestoreError } from '../firebase';
import { ProjectMetadata } from '../types/script';
import { STANDARD_EQUIPMENT_PACKAGES } from './screenplayParser';

export const BLUEPRINT_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DISPLAY_NAME_MAX: 100,
  EMAIL_MAX: 320,
  NAME_MAX: 200,
  AUTHOR_MAX: 150,
  GENRE_MAX: 100,
  LOCATION_MAX: 200,
  SCRIPT_MAX: 500000,
  MAX_BUDGET: 2000000000,
  MAX_OVERRIDES: 500,
  MAX_CAST_PROFILES: 300,
  MAX_EQUIPMENT_PACKAGES: 50,
} as const;

export function sanitizeProjectId(rawId?: string): string {
  if (rawId && BLUEPRINT_LIMITS.ID_PATTERN.test(rawId) && rawId.length <= BLUEPRINT_LIMITS.ID_MAX) {
    return rawId;
  }
  return `proj_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function boundedRecord<T>(rec: Record<string, T> | undefined, maxKeys: number): Record<string, T> {
  if (!rec || typeof rec !== 'object') return {};
  const entries = Object.entries(rec).slice(0, maxKeys);
  return stripUndefinedDeep(Object.fromEntries(entries)) as Record<string, T>;
}

function toEpochMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  if (val && typeof (val as { toMillis?: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(userRef, {
        uid: user.uid,
        email: (user.email || '').slice(0, BLUEPRINT_LIMITS.EMAIL_MAX),
        displayName: (user.displayName || '').slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }
}

export function subscribeToUserProjects(
  uid: string,
  onProjects: (projects: ProjectMetadata[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/projects`;
  const q = query(collection(db, 'users', uid, 'projects'), where('ownerId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const loaded: ProjectMetadata[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: typeof d.name === 'string' ? d.name : 'Untitled Screenplay',
          author: typeof d.author === 'string' ? d.author : 'Screenwriter',
          genre: typeof d.genre === 'string' ? d.genre : 'Feature Film',
          targetBudget: typeof d.targetBudget === 'number' ? d.targetBudget : 500000,
          productionLocation:
            typeof d.productionLocation === 'string' ? d.productionLocation : 'Los Angeles, CA',
          scriptText: typeof d.scriptText === 'string' ? d.scriptText : '',
          tierId: d.tierId || 'low',
          customTierConfig: d.customTierConfig,
          sceneOverrides: d.sceneOverrides || {},
          customCastProfiles: d.customCastProfiles || {},
          customEquipmentPackages: Array.isArray(d.customEquipmentPackages)
            ? d.customEquipmentPackages
            : STANDARD_EQUIPMENT_PACKAGES,
          disabledSceneEquipment: d.disabledSceneEquipment || {},
          createdAt: toEpochMillis(d.createdAt),
          updatedAt: toEpochMillis(d.updatedAt),
        };
      });
      loaded.sort((a, b) => b.updatedAt - a.updatedAt);
      onProjects(loaded);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveProjectToFirestore(
  user: User,
  project: ProjectMetadata,
  existsInCloud: boolean
): Promise<ProjectMetadata> {
  await ensureUserProfile(user);

  const safeId = sanitizeProjectId(project.id);
  const path = `users/${user.uid}/projects/${safeId}`;
  const docRef = doc(db, 'users', user.uid, 'projects', safeId);

  const validTierIds = ['micro', 'low', 'indie', 'studio', 'custom'] as const;
  const safeTierId = validTierIds.includes(project.tierId) ? project.tierId : 'low';
  const safeTargetBudget = Math.min(
    BLUEPRINT_LIMITS.MAX_BUDGET,
    Math.max(0, Number.isFinite(project.targetBudget) ? project.targetBudget : 500000)
  );
  const safeEquipment = stripUndefinedDeep(
    (project.customEquipmentPackages || STANDARD_EQUIPMENT_PACKAGES).slice(
      0,
      BLUEPRINT_LIMITS.MAX_EQUIPMENT_PACKAGES
    )
  );

  const mutableFields: Record<string, unknown> = {
    name: (project.name.trim() || 'Untitled Screenplay').slice(0, BLUEPRINT_LIMITS.NAME_MAX),
    author: (project.author || '').slice(0, BLUEPRINT_LIMITS.AUTHOR_MAX),
    genre: (project.genre || '').slice(0, BLUEPRINT_LIMITS.GENRE_MAX),
    targetBudget: safeTargetBudget,
    productionLocation: (project.productionLocation || '').slice(0, BLUEPRINT_LIMITS.LOCATION_MAX),
    scriptText: (project.scriptText || '').slice(0, BLUEPRINT_LIMITS.SCRIPT_MAX),
    tierId: safeTierId,
    sceneOverrides: boundedRecord(project.sceneOverrides, BLUEPRINT_LIMITS.MAX_OVERRIDES),
    customCastProfiles: boundedRecord(project.customCastProfiles, BLUEPRINT_LIMITS.MAX_CAST_PROFILES),
    customEquipmentPackages: safeEquipment,
    disabledSceneEquipment: boundedRecord(
      project.disabledSceneEquipment,
      BLUEPRINT_LIMITS.MAX_OVERRIDES
    ),
    updatedAt: serverTimestamp(),
  };

  if (project.customTierConfig) {
    mutableFields.customTierConfig = stripUndefinedDeep(project.customTierConfig);
  }

  if (existsInCloud) {
    try {
      await updateDoc(docRef, mutableFields);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(docRef, {
        id: safeId,
        ownerId: user.uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  return {
    ...project,
    id: safeId,
    updatedAt: Date.now(),
  };
}

export async function deleteProjectFromFirestore(uid: string, projectId: string): Promise<void> {
  const safeId = sanitizeProjectId(projectId);
  const path = `users/${uid}/projects/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'projects', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
