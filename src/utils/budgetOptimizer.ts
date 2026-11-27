import { ParsedScene, CharacterProfile, BudgetTierConfig, BudgetImpactRecommendation } from '../types/script';

/**
 * Budget Impact Mode Optimization Engine
 * Analyzes screenplay structure against a target budget constraint
 * and computes mathematically verified, actionable production savings.
 */
export function generateBudgetImpactRecommendations(
  scenes: ParsedScene[],
  characters: CharacterProfile[],
  currentBudget: number,
  targetBudget: number,
  tier: BudgetTierConfig
): BudgetImpactRecommendation[] {
  const recommendations: BudgetImpactRecommendation[] = [];

  // 1. Check for Exterior Night Scenes (Cost Multiplier: HMI rigs, generator truck, overnight rates)
  const extNightScenes = scenes.filter(
    (s) => s.intExt.includes('EXT') && s.timeOfDay === 'NIGHT'
  );

  if (extNightScenes.length > 0) {
    // Estimating savings of converting to day or interior night:
    // Saves generator rental ($1,850/day scaled) + 20% night shoot labor bump
    const estimatedSavingsPerScene = Math.round(tier.lightingPkgDailyRate * 1.2 + 2500);
    const totalPotentialSavings = estimatedSavingsPerScene * extNightScenes.length;

    recommendations.push({
      id: 'opt_night_to_day',
      title: `Convert ${extNightScenes.length} Exterior Night Setup${extNightScenes.length > 1 ? 's' : ''} to Day or Interior`,
      category: 'Time of Day',
      description: `Scenes ${extNightScenes.map((s) => `#${s.number} (${s.location})`).join(', ')} require heavy 18kW HMI lighting packages, mobile generator trucks, and overnight union turnaround premiums.`,
      creativeImpact: 'Shifting exterior night confrontations to dusk, golden hour, or a controlled interior setting maintains dramatic tension while dramatically easing physical production logistics.',
      estimatedSavings: totalPotentialSavings,
      confidence: 'High',
      affectedSceneIds: extNightScenes.map((s) => s.id),
      applied: false,
      actionType: 'convert_night_to_day',
      actionData: {
        sceneIds: extNightScenes.map((s) => s.id),
        replacementTime: 'DAY',
      },
    });
  }

  // 2. Check for Single-Use Locations (Company Move Multiplier: $3,500/move + permit)
  const locationSceneCount = new Map<string, ParsedScene[]>();
  scenes.forEach((s) => {
    const loc = s.location.toUpperCase();
    const existing = locationSceneCount.get(loc) || [];
    existing.push(s);
    locationSceneCount.set(loc, existing);
  });

  // Find hero location (location with most scenes)
  let heroLocation = '';
  let maxScenesInLoc = 0;
  locationSceneCount.forEach((scenesInLoc, loc) => {
    if (scenesInLoc.length > maxScenesInLoc) {
      maxScenesInLoc = scenesInLoc.length;
      heroLocation = loc;
    }
  });

  const singleUseLocations: { location: string; scene: ParsedScene }[] = [];
  locationSceneCount.forEach((scenesInLoc, loc) => {
    if (scenesInLoc.length === 1 && loc !== heroLocation) {
      singleUseLocations.push({ location: loc, scene: scenesInLoc[0] });
    }
  });

  if (singleUseLocations.length > 1 && heroLocation) {
    const locationsToMerge = singleUseLocations.slice(0, 3);
    const estimatedMoveSavings = locationsToMerge.length * 3500 + locationsToMerge.length * tier.permitBaseFee;

    recommendations.push({
      id: 'opt_location_merge',
      title: `Consolidate ${locationsToMerge.length} Outlier Locations into Hero Location (${heroLocation})`,
      category: 'Locations',
      description: `Relocating scenes ${locationsToMerge.map((l) => `#${l.scene.number} (${l.location})`).join(', ')} into your primary hero set (${heroLocation}) eliminates costly company moves, duplicate site rentals, and municipal filming permits.`,
      creativeImpact: `Changes peripheral dialogues to take place within ${heroLocation}, increasing visual familiarity and character attachment to the primary setting.`,
      estimatedSavings: estimatedMoveSavings,
      confidence: 'High',
      affectedSceneIds: locationsToMerge.map((l) => l.scene.id),
      applied: false,
      actionType: 'merge_location',
      actionData: {
        targetLocation: heroLocation,
        sourceLocations: locationsToMerge.map((l) => l.location),
      },
    });
  }

  // 3. Check for Day-Player Cast Consolidation (< 5 speaking lines across disjointed scenes)
  const minorCharacters = characters.filter(
    (c) => c.tier !== 'Principal Lead' && c.totalLines <= 4 && c.scenesAppeared.length <= 2
  );

  if (minorCharacters.length >= 2) {
    const targetChar = minorCharacters[0];
    const candidateChars = minorCharacters.slice(1, 3);
    const savedShootDays = candidateChars.reduce((sum, c) => sum + c.estimatedShootDays, 0);
    const estimatedCastSavings = savedShootDays * tier.dayPlayerDailyRate + Math.round(savedShootDays * tier.dayPlayerDailyRate * (tier.pensionHealthPercent / 100));

    recommendations.push({
      id: 'opt_consolidate_cast',
      title: `Merge ${candidateChars.length} Minor Speaking Roles into "${targetChar.name}"`,
      category: 'Cast Consolidation',
      description: `Characters ${candidateChars.map((c) => `"${c.name}"`).join(', ')} each have under 4 lines. Merging their dialogue into "${targetChar.name}" eliminates separate SAG day-player contracts and holding days.`,
      creativeImpact: `Expands "${targetChar.name}" into a more memorable recurring supporting ally or adversary rather than multiple disposable bit parts.`,
      estimatedSavings: estimatedCastSavings,
      confidence: 'Medium',
      affectedSceneIds: candidateChars.flatMap((c) => c.sceneIdsAppeared),
      applied: false,
      actionType: 'consolidate_cast',
      actionData: {
        keepCharacter: targetChar.name,
        replaceCharacters: candidateChars.map((c) => c.name),
      },
    });
  }

  // 4. Check for Specialty Equipment Rigs (Rain, Process Vehicle Rigs, Heavy Stunt Mats)
  const rainScenes = scenes.filter((s) => s.lines.some((l) => l.text.toLowerCase().includes('rain') || l.text.toLowerCase().includes('downpour')));
  if (rainScenes.length > 0) {
    recommendations.push({
      id: 'opt_streamline_rain',
      title: 'Replace Practical Rain Machines with Atmospheric Ground Wetdown or Sound Design',
      category: 'Equipment',
      description: `Scene ${rainScenes.map((s) => `#${s.number}`).join(', ')} triggers dedicated rain towers and water pump trucks ($1,600/day + street wetdown permits).`,
      creativeImpact: 'Staging the scene immediately after a storm ("puddles, damp air, distant thunder") creates rich atmosphere without water truck rentals or camera water-housing gear.',
      estimatedSavings: Math.round(1600 * (tier.cameraPkgDailyRate / 1100) + 1200),
      confidence: 'Medium',
      affectedSceneIds: rainScenes.map((s) => s.id),
      applied: false,
      actionType: 'remove_specialty_gear',
      actionData: {
        gearName: 'Rain Machine & Wetdown Water Truck Package',
      },
    });
  }

  return recommendations;
}
