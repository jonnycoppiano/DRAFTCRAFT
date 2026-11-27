import { ProjectMetadata } from '../types/script';
import { SAMPLE_SCRIPTS, STANDARD_EQUIPMENT_PACKAGES } from './screenplayParser';

/**
 * Creates the temporary in-memory default sample project ("Neon Cipher").
 * Persistent project saving is strictly gated to authenticated Firebase accounts.
 */
export function createDefaultProject(): ProjectMetadata {
  return {
    id: 'proj_neon_cipher_demo',
    name: 'Neon Cipher',
    author: 'J. Coppola',
    genre: 'Cyberpunk Noir / Action Thriller',
    targetBudget: 750000,
    productionLocation: 'Atlanta, GA (30% Tax Rebate)',
    scriptText: SAMPLE_SCRIPTS.actionThriller,
    tierId: 'low',
    sceneOverrides: {},
    customCastProfiles: {},
    customEquipmentPackages: STANDARD_EQUIPMENT_PACKAGES,
    disabledSceneEquipment: {},
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function createTemporaryProject(params: {
  name: string;
  author: string;
  genre: string;
  targetBudget: number;
  productionLocation: string;
  scriptText?: string;
}): ProjectMetadata {
  return {
    id: `temp_${Date.now()}`,
    name: params.name,
    author: params.author,
    genre: params.genre,
    targetBudget: params.targetBudget,
    productionLocation: params.productionLocation,
    scriptText:
      params.scriptText ??
      'FADE IN:\n\nEXT. NEW LOCATION - DAY\n\nAction description goes here.\n\n',
    tierId: 'low',
    sceneOverrides: {},
    customCastProfiles: {},
    customEquipmentPackages: STANDARD_EQUIPMENT_PACKAGES,
    disabledSceneEquipment: {},
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}
