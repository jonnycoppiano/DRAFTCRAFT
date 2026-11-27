export type ElementType =
  | 'scene_heading'
  | 'action'
  | 'character'
  | 'parenthetical'
  | 'dialogue'
  | 'transition';

export interface ScriptLine {
  id: string;
  type: ElementType;
  text: string;
  sceneId?: string;
}

export type IntExtType = 'INT.' | 'EXT.' | 'INT./EXT.' | 'I/E.';
export type TimeOfDayType = 'DAY' | 'NIGHT' | 'DUSK' | 'DAWN' | 'LATER' | 'CONTINUOUS' | 'SAME';

export interface SceneCostBreakdown {
  castCost: number;
  locationCost: number;
  equipmentCost: number;
  crewLaborCost: number;
  cateringCost: number;
  stuntsAndSpecialCost: number;
  totalSceneCost: number;
  // Audit trail explaining calculation
  costFormulas?: {
    cast: string;
    location: string;
    equipment: string;
    crewLabor: string;
    catering: string;
    stunts: string;
  };
}

export interface ParsedScene {
  id: string; // Persistent unique ID across script changes
  number: number;
  slugline: string;
  intExt: IntExtType;
  location: string;
  timeOfDay: TimeOfDayType;
  lines: ScriptLine[];
  eighths: number; // 1 page = 8 eighths
  pageDisplay: string; // e.g. "1 3/8 pgs"
  characters: {
    name: string;
    lineCount: number;
    wordCount: number;
  }[];
  detectedExtrasCount: number;
  detectedStunts: string[];
  detectedVehicles: string[];
  detectedSoundLightingFlags: string[];
  requiredEquipment: string[]; // Active equipment packages
  disabledEquipmentIds?: string[]; // Equipment user turned off for this scene
  costBreakdown: SceneCostBreakdown;
  userOverrides?: SceneOverride;
  notes?: string;
}

export interface SceneOverride {
  locationFee?: number;
  permitFee?: number;
  customAdjustment?: number;
  notes?: string;
}

export type ActorTier =
  | 'Principal Lead'
  | 'Supporting'
  | 'Day Player'
  | 'Featured Extra';

export interface CharacterProfile {
  name: string;
  actorAssigned?: string;
  tier: ActorTier;
  dayRate: number;
  scenesAppeared: number[];
  sceneIdsAppeared: string[];
  totalLines: number;
  totalWords: number;
  estimatedShootDays: number;
  totalCompensation: number;
  sagPensionHealth: number;
}

export interface EquipmentPackage {
  id: string;
  name: string;
  category: 'Camera & Optics' | 'Lighting & Grip' | 'Sound & Audio' | 'Rigs & Moving' | 'Power & Generator' | 'Special Equipment';
  dailyRate: number;
  description: string;
  autoInferredBy: string[]; // keywords or scene attributes like 'NIGHT', 'EXT.', 'CAR', 'GUN', 'WATER'
  activeByDefault: boolean;
  isSpecialtyAddon?: boolean; // If true, not part of base daily package
}

export interface BudgetTierConfig {
  id: 'micro' | 'low' | 'indie' | 'studio' | 'custom';
  name: string;
  description: string;
  leadDailyRate: number;
  supportingDailyRate: number;
  dayPlayerDailyRate: number;
  extraDailyRate: number;
  crewDayRateAverage: number;
  crewSizeEstimate: number;
  cameraPkgDailyRate: number;
  lightingPkgDailyRate: number;
  soundPkgDailyRate: number;
  locationBaseDaily: number;
  permitBaseFee: number;
  contingencyPercent: number; // e.g. 10%
  insurancePercent: number; // e.g. 3%
  pensionHealthPercent: number; // e.g. 21%
  pagesPerDayTarget: number; // e.g. 4.0
}

export interface BudgetLineItemExplanation {
  accountCode: string;
  name: string;
  category: 'Above-The-Line' | 'Below-The-Line Production' | 'Below-The-Line Post' | 'Fringes & Contingency';
  amount: number;
  formula: string;
  assumptions: string;
}

export interface BudgetTopSheet {
  aboveTheLine: {
    director: number;
    writer: number;
    producers: number;
    principalCast: number;
    subtotal: number;
  };
  belowTheLineProduction: {
    supportingAndDayCast: number;
    backgroundExtras: number;
    cameraDepartment: number;
    lightingAndGrip: number;
    soundDepartment: number;
    locationFeesAndPermits: number;
    equipmentRentals: number;
    productionCrewLabor: number;
    stuntsAndSafety: number;
    cateringAndCraftServices: number;
    subtotal: number;
  };
  belowTheLinePost: {
    editorial: number;
    soundDesignAndMix: number;
    scoreAndMusic: number;
    colorGrading: number;
    visualEffects: number;
    subtotal: number;
  };
  fringesAndContingency: {
    insurance: number;
    contingencyReserve: number;
    sagFringes: number;
    subtotal: number;
  };
  grandTotal: number;
  estimatedProductionDays: number;
  totalPages: number;
  costPerPage: number;
  costPerMinute: number;
  auditTrail: BudgetLineItemExplanation[];
}

export interface BudgetImpactRecommendation {
  id: string;
  title: string;
  category: 'Locations' | 'Time of Day' | 'Cast Consolidation' | 'Equipment';
  description: string;
  creativeImpact: string;
  estimatedSavings: number;
  confidence: 'High' | 'Medium' | 'Low';
  affectedSceneIds: string[];
  applied: boolean;
  actionType: 'convert_night_to_day' | 'merge_location' | 'consolidate_cast' | 'remove_specialty_gear';
  actionData?: any;
}

export interface ProjectMetadata {
  id: string;
  name: string;
  author: string;
  genre: string;
  targetBudget: number;
  productionLocation: string;
  scriptText: string;
  tierId: 'micro' | 'low' | 'indie' | 'studio' | 'custom';
  customTierConfig?: BudgetTierConfig;
  sceneOverrides: Record<string, SceneOverride>;
  customCastProfiles: Record<string, Partial<CharacterProfile>>;
  customEquipmentPackages: EquipmentPackage[];
  disabledSceneEquipment: Record<string, string[]>; // sceneId -> disabled package IDs
  createdAt: number;
  updatedAt: number;
}

export interface AIScriptAudit {
  source: 'gemini_flash' | 'local_heuristic';
  logisticsAudit: {
    category: string;
    severity: 'high' | 'medium' | 'low';
    issue: string;
    recommendation: string;
  }[];
  costReductionSuggestions: {
    action: string;
    estimatedSavings: string;
    impact: string;
  }[];
  shootingScheduleRecommendation: {
    estimatedDays: number;
    pagesPerDay: number;
    pacingComment: string;
  };
  producerNote: string;
}
