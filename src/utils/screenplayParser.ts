import {
  ParsedScene,
  ScriptLine,
  ElementType,
  IntExtType,
  TimeOfDayType,
  BudgetTierConfig,
  SceneCostBreakdown,
  SceneOverride,
  EquipmentPackage,
} from '../types/script';
import { formatCurrency } from './budgetEngine';

export { formatCurrency };

// Standard equipment catalogue distinguishing base daily kits from specialty add-ons
export const STANDARD_EQUIPMENT_PACKAGES: EquipmentPackage[] = [
  {
    id: 'a-cam-package',
    name: 'A-Camera Cinema Package (ARRI Alexa 35 / Cooke S4i Primes)',
    category: 'Camera & Optics',
    dailyRate: 1450,
    description: '4K High dynamic range cinema camera, prime lens set, wireless monitor, matte box, follow focus.',
    autoInferredBy: ['ALL_SCENES'],
    activeByDefault: true,
    isSpecialtyAddon: false,
  },
  {
    id: 'sound-field-kit',
    name: 'Production Sound Package (Sound Devices 833 / Shotgun & 4x Lavs)',
    category: 'Sound & Audio',
    dailyRate: 650,
    description: 'High-end multi-track recorder, boom pole, shotgun mic with wind protection, 4 digital wireless lavaliers.',
    autoInferredBy: ['ALL_SCENES'],
    activeByDefault: true,
    isSpecialtyAddon: false,
  },
  {
    id: 'interior-soft-lighting',
    name: 'Interior Soft Lighting Kit (SkyPanels & Astera Titan Tubes)',
    category: 'Lighting & Grip',
    dailyRate: 750,
    description: 'Arri SkyPanel S60-C, 8x Astera Titan wireless tubes, honeycomb grids, C-stands, flag kit.',
    autoInferredBy: ['INT.'],
    activeByDefault: true,
    isSpecialtyAddon: false,
  },
  {
    id: 'night-lighting-hmi',
    name: 'Night Lighting & Generator Package (18kW HMI + 100kW Generator)',
    category: 'Power & Generator',
    dailyRate: 1850,
    description: 'Mobile diesel whisper generator, heavy 18K/12K daylight HMI fresnels, distribution boxes, cable ramps.',
    autoInferredBy: ['NIGHT', 'EXT.'],
    activeByDefault: false,
    isSpecialtyAddon: true,
  },
  {
    id: 'moving-vehicle-rig',
    name: 'Process Car Mount / Hostess Tray Rig & Wireless Video',
    category: 'Rigs & Moving',
    dailyRate: 850,
    description: 'Suction hostess tray, hood mount, safety harnesses, remote Teradek wireless monitoring system.',
    autoInferredBy: ['CAR', 'VEHICLE', 'HIGHWAY', 'CRUISER', 'TRUCK'],
    activeByDefault: false,
    isSpecialtyAddon: true,
  },
  {
    id: 'steadicam-gimbal',
    name: 'Steadicam / Ronin 2 Gimbal System + Operator Rig',
    category: 'Rigs & Moving',
    dailyRate: 950,
    description: 'Heavy payload 3-axis stabilizer, vest, arm, wireless focus puller for dynamic tracking shots.',
    autoInferredBy: ['CHASE', 'ALLEYWAY', 'SUBWAY', 'RUNS', 'FIGHT'],
    activeByDefault: false,
    isSpecialtyAddon: true,
  },
  {
    id: 'rain-wetdown-fx',
    name: 'Rain Machine & Wetdown Water Truck Package',
    category: 'Special Equipment',
    dailyRate: 1600,
    description: 'Rain towers, pump truck, street wet-down gear, waterproof camera raincovers.',
    autoInferredBy: ['RAIN', 'DOWNPOUR', 'STORM', 'WET'],
    activeByDefault: false,
    isSpecialtyAddon: true,
  },
  {
    id: 'stunt-safety-mats',
    name: 'Stunt Wire Rigging & High-Impact Deceleration Mats',
    category: 'Special Equipment',
    dailyRate: 1200,
    description: 'Certified stunt fall bags, impact pads, stunt coordinator safety kit, fire extinguishers.',
    autoInferredBy: ['EXPLOSION', 'FALLS', 'JUMPS', 'CRASH', 'FIGHT'],
    activeByDefault: false,
    isSpecialtyAddon: true,
  },
];

// Budget tiers configurations
export const BUDGET_TIERS: Record<string, BudgetTierConfig> = {
  micro: {
    id: 'micro',
    name: 'Micro-Budget Indie ($100k - $250k)',
    description: 'Ultra-lean skeleton crew, non-union or SAG Ultra Low Budget Agreement, owned/budget gear.',
    leadDailyRate: 350,
    supportingDailyRate: 250,
    dayPlayerDailyRate: 175,
    extraDailyRate: 75,
    crewDayRateAverage: 300,
    crewSizeEstimate: 8,
    cameraPkgDailyRate: 450,
    lightingPkgDailyRate: 350,
    soundPkgDailyRate: 300,
    locationBaseDaily: 800,
    permitBaseFee: 250,
    contingencyPercent: 10,
    insurancePercent: 3,
    pensionHealthPercent: 0,
    pagesPerDayTarget: 4.5,
  },
  low: {
    id: 'low',
    name: 'Low-Budget SAG Agreement ($500k - $1.2M)',
    description: 'Professional indie production, SAG-AFTRA Modified Low Budget agreement, standard rental houses.',
    leadDailyRate: 850,
    supportingDailyRate: 550,
    dayPlayerDailyRate: 350,
    extraDailyRate: 125,
    crewDayRateAverage: 550,
    crewSizeEstimate: 16,
    cameraPkgDailyRate: 1100,
    lightingPkgDailyRate: 850,
    soundPkgDailyRate: 600,
    locationBaseDaily: 1800,
    permitBaseFee: 650,
    contingencyPercent: 10,
    insurancePercent: 3.5,
    pensionHealthPercent: 21,
    pagesPerDayTarget: 3.8,
  },
  indie: {
    id: 'indie',
    name: 'Mid-Tier Independent ($2.5M - $6M)',
    description: 'Full union agreements, experienced key department heads, multi-cam, dedicated location managers.',
    leadDailyRate: 2200,
    supportingDailyRate: 1400,
    dayPlayerDailyRate: 750,
    extraDailyRate: 200,
    crewDayRateAverage: 850,
    crewSizeEstimate: 28,
    cameraPkgDailyRate: 2200,
    lightingPkgDailyRate: 1750,
    soundPkgDailyRate: 950,
    locationBaseDaily: 3500,
    permitBaseFee: 1200,
    contingencyPercent: 10,
    insurancePercent: 3.5,
    pensionHealthPercent: 21,
    pagesPerDayTarget: 3.2,
  },
  studio: {
    id: 'studio',
    name: 'Studio Production ($15M+)',
    description: 'Top-tier A-list talent, major studio union contracts (IATSE, Teamsters, DGA), expansive support infrastructure.',
    leadDailyRate: 7500,
    supportingDailyRate: 3500,
    dayPlayerDailyRate: 1500,
    extraDailyRate: 280,
    crewDayRateAverage: 1400,
    crewSizeEstimate: 55,
    cameraPkgDailyRate: 4500,
    lightingPkgDailyRate: 3800,
    soundPkgDailyRate: 1600,
    locationBaseDaily: 8500,
    permitBaseFee: 2500,
    contingencyPercent: 12,
    insurancePercent: 4,
    pensionHealthPercent: 22,
    pagesPerDayTarget: 2.5,
  },
};

const SCENE_HEADING_REGEX = /^(INT|EXT|INT\/EXT|INT\.\/EXT\.|I\/E)[\.\s](.+)/i;
const CHARACTER_NAME_REGEX = /^[A-Z0-9\s\.\'\-]{2,35}(\s*\(.*?\))?$/;
const TRANSITION_REGEX = /^(FADE IN:|FADE OUT:|CUT TO:|DISSOLVE TO:|SMASH CUT TO:|MATCH CUT TO:|JUMP CUT TO:)$/i;
const PARENTHETICAL_REGEX = /^\s*\(.+?\)\s*$/;

// Non-character structural headings or chyron headers that appear in ALL-CAPS
export const NON_CHARACTER_HEADINGS = new Set([
  'COLD OPEN',
  'ACT ONE',
  'ACT TWO',
  'ACT THREE',
  'ACT FOUR',
  'ACT FIVE',
  'TAG',
  'THE END',
  'TITLE CARD',
  'SUPER',
  'SUPERIMPOSE',
  'INSERT',
  'CHYRON',
  'INTERCUT',
  'FLASHBACK',
  'END OF FLASHBACK',
  'BACK TO SCENE',
  'CREDITS',
  'MAIN TITLES',
  'END CREDITS',
]);

// Common non-character all-caps action phrases
const ACTION_VERBS_REGEX = /\b(EXPLODES|CRASHES|SHATTERS|RUMBLES|COLLAPSES|BURSTS|IGNITES|FIRES|SCREAMS|SHUTS|CLOSES|OPENS|TURNS|LOOKS|WALKS|RUNS|FALLS)\b/;

// Helper to generate stable persistent scene ID based on slugline and occurrence index
export function generatePersistentSceneId(slugline: string, index: number): string {
  const sanitized = slugline
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 30);
  return `sc_${sanitized || 'scene'}_${index}`;
}

/**
 * Automatically applies industry-standard screenplay indentation
 * (20 spaces character, 10 spaces dialogue, 15 spaces parenthetical, 45 spaces transition)
 */
export function autoFormatScreenplayText(rawText: string): string {
  const rawLines = rawText.split(/\r?\n/);
  const formatted: string[] = [];
  let inDialogue = false;

  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      formatted.push('');
      inDialogue = false;
      continue;
    }

    // Sluglines (INT./EXT.)
    if (SCENE_HEADING_REGEX.test(trimmed)) {
      formatted.push(trimmed.toUpperCase());
      inDialogue = false;
      continue;
    }

    // Transitions
    if (TRANSITION_REGEX.test(trimmed) || (trimmed.endsWith('TO:') && trimmed === trimmed.toUpperCase())) {
      formatted.push(`                                             ${trimmed.toUpperCase()}`);
      inDialogue = false;
      continue;
    }

    // Centered Act breaks
    if (NON_CHARACTER_HEADINGS.has(trimmed.toUpperCase())) {
      formatted.push(`                          ${trimmed.toUpperCase()}`);
      inDialogue = false;
      continue;
    }

    // Parentheticals
    if (PARENTHETICAL_REGEX.test(trimmed)) {
      formatted.push(`               ${trimmed}`);
      inDialogue = true;
      continue;
    }

    // Character Cue Check
    const isCharacter =
      CHARACTER_NAME_REGEX.test(trimmed) &&
      trimmed === trimmed.toUpperCase() &&
      !trimmed.endsWith('.') &&
      !trimmed.startsWith('THE ') &&
      !trimmed.includes(' - ') &&
      !trimmed.startsWith('TITLE CARD:') &&
      !trimmed.startsWith('SUPER:') &&
      !ACTION_VERBS_REGEX.test(trimmed);

    if (isCharacter && !inDialogue) {
      formatted.push(`                    ${trimmed}`);
      inDialogue = true;
      continue;
    }

    // Dialogue lines (immediately following character or parenthetical)
    if (inDialogue) {
      formatted.push(`          ${trimmed}`);
      continue;
    }

    // Action line
    formatted.push(trimmed);
  }

  return formatted.join('\n');
}

export function parseScreenplayText(
  rawText: string,
  tier: BudgetTierConfig = BUDGET_TIERS.low,
  overridesById: Record<string, SceneOverride> = {},
  disabledEquipmentBySceneId: Record<string, string[]> = {},
  allEquipmentPackages: EquipmentPackage[] = STANDARD_EQUIPMENT_PACKAGES
): ParsedScene[] {
  const lines = rawText.split(/\r?\n/);
  const rawSceneChunks: { headerLine: string; lines: ScriptLine[] }[] = [];

  let currentChunk: { headerLine: string; lines: ScriptLine[] } | null = null;
  let inDialogueBlock = false;

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) {
      inDialogueBlock = false;
      return;
    }

    const sceneMatch = trimmed.match(SCENE_HEADING_REGEX);
    if (sceneMatch) {
      if (currentChunk) {
        rawSceneChunks.push(currentChunk);
      }
      currentChunk = {
        headerLine: trimmed,
        lines: [
          {
            id: `line-${index}`,
            type: 'scene_heading',
            text: trimmed,
          },
        ],
      };
      inDialogueBlock = false;
      return;
    }

    if (!currentChunk) {
      currentChunk = {
        headerLine: 'INT. UNTITLED LOCATION - DAY',
        lines: [],
      };
    }

    const indent = line.length - line.trimStart().length;
    let lineType: ElementType = 'action';

    if (TRANSITION_REGEX.test(trimmed) || (trimmed.endsWith('TO:') && trimmed === trimmed.toUpperCase())) {
      lineType = 'transition';
      inDialogueBlock = false;
    } else if (NON_CHARACTER_HEADINGS.has(trimmed.toUpperCase())) {
      lineType = 'action';
      inDialogueBlock = false;
    } else if (PARENTHETICAL_REGEX.test(trimmed)) {
      lineType = 'parenthetical';
      // keep inDialogueBlock active so next lines are parsed as dialogue
    } else if (inDialogueBlock && indent >= 6 && !trimmed.startsWith('INT.') && !trimmed.startsWith('EXT.')) {
      // Indented dialogue line
      lineType = 'dialogue';
    } else if (
      // Character Cue:
      // Either standard 18-25 space indent, or unindented all-caps line
      ((indent >= 16 && indent <= 26) || (indent < 6 && !inDialogueBlock)) &&
      CHARACTER_NAME_REGEX.test(trimmed) &&
      trimmed === trimmed.toUpperCase() &&
      !trimmed.endsWith('.') &&
      !trimmed.startsWith('THE ') &&
      !trimmed.includes(' - ') &&
      !trimmed.startsWith('TITLE CARD:') &&
      !trimmed.startsWith('SUPER:') &&
      !ACTION_VERBS_REGEX.test(trimmed)
    ) {
      lineType = 'character';
      inDialogueBlock = true;
    } else if (inDialogueBlock && indent < 6) {
      // In unindented script, lines immediately continuing speech before a blank line are dialogue
      lineType = 'dialogue';
    } else {
      lineType = 'action';
      inDialogueBlock = false;
    }

    currentChunk.lines.push({
      id: `line-${index}`,
      type: lineType,
      text: line,
    });
  });

  if (currentChunk) {
    rawSceneChunks.push(currentChunk);
  }

  // Parse each scene chunk with persistent unique sceneId
  return rawSceneChunks.map((chunk, index) => {
    const sceneNumber = index + 1;
    const header = chunk.headerLine;
    const parsedSlug = parseSlugline(header);
    const sceneId = generatePersistentSceneId(header, sceneNumber);

    // Calculate length in standard production eighths (approx 55 lines = 1 page = 8 eighths)
    const lineCount = chunk.lines.length;
    const eighths = Math.max(1, Math.round((lineCount / 55) * 8));
    const fullPages = Math.floor(eighths / 8);
    const remEighths = eighths % 8;
    const pageDisplay =
      fullPages > 0
        ? remEighths > 0
          ? `${fullPages} ${remEighths}/8 pgs`
          : `${fullPages} pg${fullPages > 1 ? 's' : ''}`
        : `${remEighths}/8 pgs`;

    // Detect characters and dialogue counts
    const characterStats = new Map<string, { lineCount: number; wordCount: number }>();
    let currentSpeakingChar: string | null = null;

    let detectedExtrasCount = 0;
    const detectedStunts: string[] = [];
    const detectedVehicles: string[] = [];
    const detectedSoundLightingFlags: string[] = [];

    const fullSceneText = chunk.lines.map((l) => l.text).join(' ').toLowerCase();

    // Check for extras/crowd
    if (fullSceneText.includes('crowd') || fullSceneText.includes('mob') || fullSceneText.includes('patrons') || fullSceneText.includes('pedestrians')) {
      detectedExtrasCount = Math.max(detectedExtrasCount, 15);
    } else if (fullSceneText.includes('waiters') || fullSceneText.includes('passersby') || fullSceneText.includes('guards') || fullSceneText.includes('officers')) {
      detectedExtrasCount = Math.max(detectedExtrasCount, 5);
    } else if (fullSceneText.includes('customers') || fullSceneText.includes('bystanders')) {
      detectedExtrasCount = Math.max(detectedExtrasCount, 8);
    }

    // Check for stunts
    const stuntKeywords = ['explosion', 'fight', 'crash', 'punches', 'shoots', 'gunfire', 'bleeding', 'dives', 'shatters', 'tackle', 'jumps from'];
    stuntKeywords.forEach((keyword) => {
      if (fullSceneText.includes(keyword)) {
        detectedStunts.push(keyword.toUpperCase());
      }
    });

    // Check for vehicles
    const vehicleKeywords = ['car', 'motorcycle', 'police cruiser', 'van', 'sedan', 'truck', 'subway', 'helicopter'];
    vehicleKeywords.forEach((vk) => {
      if (fullSceneText.includes(vk)) {
        detectedVehicles.push(vk.toUpperCase());
      }
    });

    // Sound / lighting flags
    if (parsedSlug.timeOfDay === 'NIGHT') {
      detectedSoundLightingFlags.push('NIGHT RIGGING');
    }
    if (fullSceneText.includes('rain') || fullSceneText.includes('downpour')) {
      detectedSoundLightingFlags.push('WETDOWN & RAIN FX');
    }
    if (fullSceneText.includes('siren') || fullSceneText.includes('gunshot') || fullSceneText.includes('screaming')) {
      detectedSoundLightingFlags.push('HIGH-SPL AUDIO');
    }

    // Process lines for characters and speech
    chunk.lines.forEach((line) => {
      line.sceneId = sceneId;

      if (line.type === 'character') {
        const cleanName = line.text
          .trim()
          .replace(/\s*\(.*?\)/g, '')
          .toUpperCase()
          .trim();

        if (cleanName && !NON_CHARACTER_HEADINGS.has(cleanName)) {
          currentSpeakingChar = cleanName;
          if (!characterStats.has(cleanName)) {
            characterStats.set(cleanName, { lineCount: 0, wordCount: 0 });
          }
        }
      } else if (line.type === 'dialogue' && currentSpeakingChar) {
        const stats = characterStats.get(currentSpeakingChar)!;
        stats.lineCount += 1;
        stats.wordCount += line.text.trim().split(/\s+/).filter(Boolean).length;
      } else if (line.type !== 'parenthetical') {
        currentSpeakingChar = null;
      }
    });

    const charactersList = Array.from(characterStats.entries()).map(([name, stats]) => ({
      name,
      lineCount: stats.lineCount,
      wordCount: stats.wordCount,
    }));

    // Inferred required equipment packages (respecting disabled list for this scene)
    const disabledList = disabledEquipmentBySceneId[sceneId] || [];
    const requiredEquipment: string[] = [];

    allEquipmentPackages.forEach((pkg) => {
      if (disabledList.includes(pkg.id)) return;

      const isAuto = pkg.autoInferredBy.some((trigger) => {
        if (trigger === 'ALL_SCENES') return true;
        if (trigger === parsedSlug.timeOfDay) return true;
        if (trigger === parsedSlug.intExt) return true;
        return fullSceneText.includes(trigger.toLowerCase()) || header.toLowerCase().includes(trigger.toLowerCase());
      });

      if (isAuto) {
        requiredEquipment.push(pkg.name);
      }
    });

    // Check for user overrides by persistent sceneId
    const userOverrides = overridesById[sceneId];

    const costBreakdown = calculateSceneCost({
      characters: charactersList,
      intExt: parsedSlug.intExt,
      timeOfDay: parsedSlug.timeOfDay,
      eighths,
      detectedExtrasCount,
      detectedStunts,
      requiredEquipment,
      allPackages: allEquipmentPackages,
      tier,
      userOverrides,
    });

    return {
      id: sceneId,
      number: sceneNumber,
      slugline: header,
      intExt: parsedSlug.intExt,
      location: parsedSlug.location,
      timeOfDay: parsedSlug.timeOfDay,
      lines: chunk.lines,
      eighths,
      pageDisplay,
      characters: charactersList,
      detectedExtrasCount,
      detectedStunts,
      detectedVehicles,
      detectedSoundLightingFlags,
      requiredEquipment,
      disabledEquipmentIds: disabledList,
      costBreakdown,
      userOverrides,
      notes: userOverrides?.notes || '',
    };
  });
}

function parseSlugline(slugline: string): {
  intExt: IntExtType;
  location: string;
  timeOfDay: TimeOfDayType;
} {
  const clean = slugline.trim();
  let intExt: IntExtType = 'INT.';
  if (clean.startsWith('EXT.') || clean.startsWith('EXT ')) intExt = 'EXT.';
  else if (clean.startsWith('INT./EXT.') || clean.startsWith('I/E.')) intExt = 'INT./EXT.';
  else intExt = 'INT.';

  let timeOfDay: TimeOfDayType = 'DAY';
  const parts = clean.split(/\s*-\s*/);
  if (parts.length > 1) {
    const timeCandidate = parts[parts.length - 1].trim().toUpperCase();
    if (timeCandidate.includes('NIGHT')) timeOfDay = 'NIGHT';
    else if (timeCandidate.includes('DUSK')) timeOfDay = 'DUSK';
    else if (timeCandidate.includes('DAWN')) timeOfDay = 'DAWN';
    else if (timeCandidate.includes('LATER')) timeOfDay = 'LATER';
    else if (timeCandidate.includes('CONTINUOUS')) timeOfDay = 'CONTINUOUS';
    else timeOfDay = 'DAY';
  }

  let location = 'LOCATION';
  const withoutIntExt = clean.replace(/^(INT\.|EXT\.|INT\/EXT\.|I\/E\.|INT|EXT|I\/E)\s+/i, '');
  const locParts = withoutIntExt.split(/\s*-\s*/);
  if (locParts.length > 0 && locParts[0].trim()) {
    location = locParts[0].trim().toUpperCase();
  }

  return { intExt, location, timeOfDay };
}

// Scene cost projection formula with explicit audit explanation
function calculateSceneCost(params: {
  characters: { name: string; lineCount: number }[];
  intExt: IntExtType;
  timeOfDay: TimeOfDayType;
  eighths: number;
  detectedExtrasCount: number;
  detectedStunts: string[];
  requiredEquipment: string[];
  allPackages: EquipmentPackage[];
  tier: BudgetTierConfig;
  userOverrides?: SceneOverride;
}): SceneCostBreakdown {
  const { characters, intExt, timeOfDay, eighths, detectedExtrasCount, detectedStunts, requiredEquipment, allPackages, tier, userOverrides } = params;

  // Fraction of a shoot day represented by this scene:
  const targetEighthsPerDay = tier.pagesPerDayTarget * 8;
  const baseDayFraction = Math.max(0.12, eighths / targetEighthsPerDay);

  // Night shoot or exterior night multiplier: adds turnaround & lighting setup
  const timeMultiplier = timeOfDay === 'NIGHT' ? (intExt === 'EXT.' ? 1.35 : 1.2) : 1.0;
  const shootDayFraction = +(baseDayFraction * timeMultiplier).toFixed(2);

  // 1. Cast cost
  let castCost = 0;
  characters.forEach((char, idx) => {
    const rate = idx < 2 ? tier.leadDailyRate : tier.supportingDailyRate;
    castCost += Math.round(rate * Math.max(0.25, shootDayFraction));
  });

  const extrasCost = detectedExtrasCount * tier.extraDailyRate;
  castCost += extrasCost;

  // 2. Location & Permits
  let locationCost = 0;
  if (userOverrides?.locationFee !== undefined) {
    locationCost += userOverrides.locationFee;
  } else {
    const baseLoc = intExt === 'EXT.' ? tier.locationBaseDaily * 0.75 : tier.locationBaseDaily;
    locationCost += Math.round(baseLoc * shootDayFraction);
  }

  if (userOverrides?.permitFee !== undefined) {
    locationCost += userOverrides.permitFee;
  } else {
    const permit = intExt === 'EXT.' ? tier.permitBaseFee : tier.permitBaseFee * 0.4;
    locationCost += Math.round(permit * shootDayFraction);
  }

  // 3. Equipment rental allocation (Only specialty add-ons per scene, base packages handled at project level)
  let specialtyEquipCost = 0;
  requiredEquipment.forEach((pkgName) => {
    const pkg = allPackages.find((p) => p.name === pkgName);
    if (pkg && pkg.isSpecialtyAddon) {
      const scale = tier.cameraPkgDailyRate / 1100;
      specialtyEquipCost += Math.round(pkg.dailyRate * scale * shootDayFraction);
    }
  });

  // 4. Crew Labor
  const crewLaborCost = Math.round(tier.crewSizeEstimate * tier.crewDayRateAverage * shootDayFraction);

  // 5. Catering & Craft Services ($45/person/day)
  const totalHeadcount = tier.crewSizeEstimate + characters.length + detectedExtrasCount;
  const cateringCost = Math.round(totalHeadcount * 45 * shootDayFraction);

  // 6. Stunts & Special Effects
  let stuntsAndSpecialCost = 0;
  if (detectedStunts.length > 0) {
    stuntsAndSpecialCost = Math.round(1500 * (tier.crewDayRateAverage / 550) * detectedStunts.length * 0.5);
  }

  if (userOverrides?.customAdjustment) {
    stuntsAndSpecialCost += userOverrides.customAdjustment;
  }

  const totalSceneCost = castCost + locationCost + specialtyEquipCost + crewLaborCost + cateringCost + stuntsAndSpecialCost;

  return {
    castCost,
    locationCost,
    equipmentCost: specialtyEquipCost,
    crewLaborCost,
    cateringCost,
    stuntsAndSpecialCost,
    totalSceneCost,
    costFormulas: {
      cast: `${characters.length} actors + ${detectedExtrasCount} extras prorated for ${shootDayFraction} shoot day`,
      location: userOverrides?.locationFee !== undefined ? `Custom Override: $${userOverrides.locationFee}` : `Base day allocation (${shootDayFraction} day × $${tier.locationBaseDaily})`,
      equipment: `Specialty add-on rentals prorated for this setup`,
      crewLabor: `${tier.crewSizeEstimate} crew members × $${tier.crewDayRateAverage}/day average × ${shootDayFraction} day`,
      catering: `${totalHeadcount} headcount × $45/day × ${shootDayFraction} day`,
      stunts: detectedStunts.length > 0 ? `${detectedStunts.length} stunt sequences coordinator & safety margin` : 'Standard safety coverage',
    },
  };
}

// Preloaded original default sample script
export const SAMPLE_SCRIPTS = {
  actionThriller: `FADE IN:

EXT. METRO VIADUCT - NIGHT

Rain lashes the corrugated zinc rooftops. Steam hisses through iron grates.

KALE (30s), drenched in a high-collar trench coat, checks a cracked biometric tracker strapped to his forearm. The display flashes amber: SIGNAL ACQUIRED: 180 METERS.

He racks the slide of his sidearm, slipping it under his lapel.

VEX (20s) drops from an overhead catwalk, landing on the gravel without a sound. Her optic visor glows faint electric cyan.

VEX
You're four minutes late, Kale. The convoy already crossed the bridge.

KALE
(wiping rain from his eyes)
Traffic was crawling with tactical cruisers. Where's Chen?

VEX
Inside the vault. We have six minutes before the municipal power grid cycles back.

A distant SIREN echoes off the wet concrete. Two heavy headlights sweep across the rain-slicked rails.

KALE
Move. Now!

They sprint down the catwalk toward the security intake.

INT. ARCHIVAL VAULT - NIGHT

VEX wedges a magnetic bypass wedge into the heavy hydraulic lock. SPARKS ERUPT in a cascade of orange fire.

The multi-ton blast doors groan and retract with a heavy hiss of compressed air.

INSPECTOR CHEN (50s), sharp suit, cold gaze, steps into the light from the interior shadows. Two ARMED BODYGUARDS flank him, weapons drawn.

INSPECTOR CHEN
I wondered which of you would have the courage to walk into my trap.

KALE
Stand down, Inspector. Internal Affairs already signed the seizure warrant.

CHEN
(chuckles, gestures to guards)
Warrants don't stop nine-millimeter rounds, detective.

Chen's bodyguards RAISE THEIR WEAPONS.

Kale DIVES behind a steel pillar as GUNFIRE SHATTERS the glass display cases. Vex sweeps the guard's legs with a lightning kick, sending his rifle skittering across the marble floor.

EXT. LOWER HARBOR PIER - DAWN

The gray morning light creeps over the oily harbor water. Dense morning fog muffles the distant foghorns.

Kale sits on an overturned wooden crate, breathing heavily while a PARAMEDIC bandages his forearm.

Vex stands at the water's edge, holding a sealed titanium drive.

VEX
It's all on here. Every account, every wire transfer.

KALE
Will it be enough to convince the bureau?

VEX
If it isn't, we're both going to need new passports.

She tosses him the drive. Kale catches it with a grim nod.

FADE OUT.`,
};
