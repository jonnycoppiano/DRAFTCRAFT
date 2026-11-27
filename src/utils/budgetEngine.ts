import {
  ParsedScene,
  BudgetTierConfig,
  BudgetTopSheet,
  CharacterProfile,
  ActorTier,
  BudgetLineItemExplanation,
} from '../types/script';
import { BUDGET_TIERS } from './screenplayParser';

export function calculateTopSheetBudget(
  scenes: ParsedScene[],
  tier: BudgetTierConfig = BUDGET_TIERS.low,
  customCastProfiles?: Record<string, Partial<CharacterProfile>>
): {
  topSheet: BudgetTopSheet;
  characters: CharacterProfile[];
  shootDays: number;
} {
  // 1. Calculate overall screenplay volume in eighths and pages
  const totalEighths = scenes.reduce((acc, s) => acc + s.eighths, 0);
  const totalPages = Math.max(1, +(totalEighths / 8).toFixed(2));

  // 2. Shooting Schedule Projection
  const nightCount = scenes.filter((s) => s.timeOfDay === 'NIGHT').length;
  const stuntCount = scenes.filter((s) => s.detectedStunts.length > 0).length;
  const uniqueLocations = new Set(scenes.map((s) => s.location.toUpperCase())).size;

  const baseDays = totalPages / tier.pagesPerDayTarget;
  const nightPenaltyDays = nightCount * 0.15;
  const stuntPenaltyDays = stuntCount * 0.25;
  const locationMoveDays = Math.max(0, (uniqueLocations - 1) * 0.15);

  const estimatedProductionDays = Math.max(
    2,
    Math.ceil(baseDays + nightPenaltyDays + stuntPenaltyDays + locationMoveDays)
  );

  // 3. Roll up character profiles & calculate actor costs
  const characterMap = new Map<
    string,
    {
      scenes: number[];
      sceneIds: string[];
      lineCount: number;
      wordCount: number;
    }
  >();

  scenes.forEach((scene) => {
    scene.characters.forEach((char) => {
      const existing = characterMap.get(char.name) || {
        scenes: [],
        sceneIds: [],
        lineCount: 0,
        wordCount: 0,
      };
      if (!existing.scenes.includes(scene.number)) {
        existing.scenes.push(scene.number);
      }
      if (!existing.sceneIds.includes(scene.id)) {
        existing.sceneIds.push(scene.id);
      }
      existing.lineCount += char.lineCount;
      existing.wordCount += char.wordCount;
      characterMap.set(char.name, existing);
    });
  });

  const sortedNames = Array.from(characterMap.keys()).sort((a, b) => {
    return (characterMap.get(b)?.lineCount || 0) - (characterMap.get(a)?.lineCount || 0);
  });

  const characters: CharacterProfile[] = sortedNames.map((name, index) => {
    const data = characterMap.get(name)!;
    const custom = customCastProfiles?.[name];

    let defaultTier: ActorTier = 'Day Player';
    let defaultRate = tier.dayPlayerDailyRate;

    if (index === 0 || index === 1) {
      defaultTier = 'Principal Lead';
      defaultRate = tier.leadDailyRate;
    } else if (index < 4) {
      defaultTier = 'Supporting';
      defaultRate = tier.supportingDailyRate;
    }

    const assignedTier = (custom?.tier || defaultTier) as ActorTier;
    const dayRate = custom?.dayRate !== undefined ? custom.dayRate : defaultRate;

    // Schedule-aware shoot days estimate
    let actorShootDays = Math.max(1, Math.min(estimatedProductionDays, data.scenes.length));
    if (assignedTier === 'Principal Lead') {
      actorShootDays = Math.max(actorShootDays, Math.ceil(estimatedProductionDays * 0.75));
    } else if (assignedTier === 'Supporting') {
      actorShootDays = Math.max(actorShootDays, Math.ceil(data.scenes.length * 1.1));
    }

    const totalCompensation = actorShootDays * dayRate;
    const sagPensionHealth = Math.round(totalCompensation * (tier.pensionHealthPercent / 100));

    return {
      name,
      actorAssigned: custom?.actorAssigned || '',
      tier: assignedTier,
      dayRate,
      scenesAppeared: data.scenes,
      sceneIdsAppeared: data.sceneIds,
      totalLines: data.lineCount,
      totalWords: data.wordCount,
      estimatedShootDays: actorShootDays,
      totalCompensation,
      sagPensionHealth,
    };
  });

  // 4. Above-the-Line calculations
  const principalCastTotal = characters
    .filter((c) => c.tier === 'Principal Lead')
    .reduce((sum, c) => sum + c.totalCompensation, 0);

  const directorBase = Math.round(tier.crewDayRateAverage * 2.2 * estimatedProductionDays * 1.5);
  const writerBase = Math.round(directorBase * 0.75);
  const producersBase = Math.round(directorBase * 1.2);

  const aboveTheLineSubtotal = directorBase + writerBase + producersBase + principalCastTotal;

  // 5. Below-the-Line Production calculations
  const supportingAndDayCast = characters
    .filter((c) => c.tier !== 'Principal Lead')
    .reduce((sum, c) => sum + c.totalCompensation, 0);

  const totalExtrasCount = scenes.reduce((sum, s) => sum + s.detectedExtrasCount, 0);
  const backgroundExtras = totalExtrasCount * tier.extraDailyRate;

  // Base department gear packages: charged per production day
  const cameraDepartment = Math.round(tier.cameraPkgDailyRate * estimatedProductionDays);
  const lightingAndGrip = Math.round(tier.lightingPkgDailyRate * estimatedProductionDays);
  const soundDepartment = Math.round(tier.soundPkgDailyRate * estimatedProductionDays);

  // Scene-specific specialty rentals (stunt rigs, process mounts, rain machines, heavy night HMIs)
  // FIXED: No double counting of camera/lighting base packages!
  const specialtyEquipmentRentals = scenes.reduce((sum, s) => sum + s.costBreakdown.equipmentCost, 0);

  const sceneLocationFees = scenes.reduce((sum, s) => sum + s.costBreakdown.locationCost, 0);
  const sceneCrewLabor = scenes.reduce((sum, s) => sum + s.costBreakdown.crewLaborCost, 0);
  const sceneStunts = scenes.reduce((sum, s) => sum + s.costBreakdown.stuntsAndSpecialCost, 0);
  const sceneCatering = scenes.reduce((sum, s) => sum + s.costBreakdown.cateringCost, 0);

  const belowTheLineProductionSubtotal =
    supportingAndDayCast +
    backgroundExtras +
    cameraDepartment +
    lightingAndGrip +
    soundDepartment +
    specialtyEquipmentRentals +
    sceneLocationFees +
    sceneCrewLabor +
    sceneStunts +
    sceneCatering;

  // 6. Below-the-Line Post-Production calculations
  const editorial = Math.round(estimatedProductionDays * tier.crewDayRateAverage * 1.8);
  const soundDesignAndMix = Math.round(editorial * 0.85);
  const scoreAndMusic = Math.round(editorial * 0.75);
  const colorGrading = Math.round(editorial * 0.65);
  const visualEffects = stuntCount > 0 ? Math.round(stuntCount * 3200 * (tier.crewDayRateAverage / 550)) : 1500;

  const belowTheLinePostSubtotal = editorial + soundDesignAndMix + scoreAndMusic + colorGrading + visualEffects;

  // 7. Fringes, Reserves & Contingency
  const directSubtotal = aboveTheLineSubtotal + belowTheLineProductionSubtotal + belowTheLinePostSubtotal;
  const insurance = Math.round(directSubtotal * (tier.insurancePercent / 100));
  const contingencyReserve = Math.round(directSubtotal * (tier.contingencyPercent / 100));
  const sagFringes = characters.reduce((sum, c) => sum + c.sagPensionHealth, 0);

  const fringesSubtotal = insurance + contingencyReserve + sagFringes;
  const grandTotal = directSubtotal + fringesSubtotal;

  const costPerPage = Math.round(grandTotal / totalPages);
  const costPerMinute = costPerPage;

  // 8. Transparent Audit Trail Explanations
  const auditTrail: BudgetLineItemExplanation[] = [
    {
      accountCode: '1010',
      name: 'Director Fee & Prep/Rehearsal',
      category: 'Above-The-Line',
      amount: directorBase,
      formula: `${tier.crewDayRateAverage} avg crew rate × 2.2 DGA index × ${estimatedProductionDays} days × 1.5 prep/rehearsal ratio`,
      assumptions: 'Includes pre-production breakdown, shot-listing, rehearsal, and principle photography directing.',
    },
    {
      accountCode: '1020',
      name: 'Screenplay & Literary Acquisition',
      category: 'Above-The-Line',
      amount: writerBase,
      formula: `75% of Director scale allocation ($${directorBase})`,
      assumptions: 'WGA minimum basic agreement indie scale allowance for feature draft & polish.',
    },
    {
      accountCode: '1030',
      name: 'Producer Fee & Line Producer Allowance',
      category: 'Above-The-Line',
      amount: producersBase,
      formula: `120% of Director base fee ($${directorBase})`,
      assumptions: 'Covering lead producer, executive oversight, and line producer packaging.',
    },
    {
      accountCode: '1040',
      name: 'Principal Cast (Lead Roles)',
      category: 'Above-The-Line',
      amount: principalCastTotal,
      formula: `Sum of lead actor daily rates × scheduled shoot days (${characters.filter(c => c.tier === 'Principal Lead').map(c => `${c.name}: $${c.dayRate}/day × ${c.estimatedShootDays}d`).join(', ') || 'None'})`,
      assumptions: 'Principal talent contract day rates plus guaranteed rehearsal days.',
    },
    {
      accountCode: '2010',
      name: 'Supporting Cast & Day Players',
      category: 'Below-The-Line Production',
      amount: supportingAndDayCast,
      formula: `Sum of supporting & day player rates × days (${characters.filter(c => c.tier !== 'Principal Lead').map(c => `${c.name}: $${c.dayRate}×${c.estimatedShootDays}d`).join(', ') || 'None'})`,
      assumptions: 'SAG-AFTRA modified low budget day player scale minimums.',
    },
    {
      accountCode: '2020',
      name: 'Background Talent / Extras',
      category: 'Below-The-Line Production',
      amount: backgroundExtras,
      formula: `${totalExtrasCount} total detected extras appearances across scenes × $${tier.extraDailyRate}/day standard indie rate`,
      assumptions: 'Non-speaking crowd, patrons, and atmospheric background extras.',
    },
    {
      accountCode: '2030',
      name: 'Base Camera Package & Lenses',
      category: 'Below-The-Line Production',
      amount: cameraDepartment,
      formula: `$${tier.cameraPkgDailyRate}/day rental house package × ${estimatedProductionDays} production shoot days`,
      assumptions: 'A-Camera body, prime lens set, wireless monitor, matte box, and media storage.',
    },
    {
      accountCode: '2040',
      name: 'Base Lighting & Grip Truck Package',
      category: 'Below-The-Line Production',
      amount: lightingAndGrip,
      formula: `$${tier.lightingPkgDailyRate}/day grip/lighting package × ${estimatedProductionDays} shoot days`,
      assumptions: '3-ton/5-ton grip truck, LED panels, stands, diffusion rags, and power distribution.',
    },
    {
      accountCode: '2050',
      name: 'Production Sound Package',
      category: 'Below-The-Line Production',
      amount: soundDepartment,
      formula: `$${tier.soundPkgDailyRate}/day sound package × ${estimatedProductionDays} shoot days`,
      assumptions: 'Multi-track field recorder, shotgun boom pole, and 4x digital wireless lavaliers.',
    },
    {
      accountCode: '2060',
      name: 'Location Rentals & Municipal Permits',
      category: 'Below-The-Line Production',
      amount: sceneLocationFees,
      formula: `Sum of ${scenes.length} scene site allocations (Base: $${tier.locationBaseDaily}/day + permits $${tier.permitBaseFee}) plus manual scene overrides`,
      assumptions: 'Location deposits, municipal street permits, parking, and fire marshals.',
    },
    {
      accountCode: '2070',
      name: 'Specialty Equipment Add-Ons',
      category: 'Below-The-Line Production',
      amount: specialtyEquipmentRentals,
      formula: `Prorated specialty rentals for scenes with night HMI generators, car process mounts, rain machines, and steadicam`,
      assumptions: 'Separate from base camera/lighting packages to prevent double-charging.',
    },
    {
      accountCode: '2080',
      name: 'Physical Crew Labor',
      category: 'Below-The-Line Production',
      amount: sceneCrewLabor,
      formula: `${tier.crewSizeEstimate} active crew members × $${tier.crewDayRateAverage} average rate × shoot days prorated`,
      assumptions: 'DP, 1st AD, Gaffer, Key Grip, Sound Mixer, Hair/Makeup, Wardrobe, Script Supervisor, PAs.',
    },
    {
      accountCode: '2090',
      name: 'Stunt Coordinator & Safety Marshals',
      category: 'Below-The-Line Production',
      amount: sceneStunts,
      formula: `${stuntCount} stunt/weapon scenes × stunt safety coordinator and rig fees`,
      assumptions: 'Certified stunt coordinator on set for high-impact falls, combat, and weapons handling.',
    },
    {
      accountCode: '2100',
      name: 'Catering & Craft Services',
      category: 'Below-The-Line Production',
      amount: sceneCatering,
      formula: `(Crew size ${tier.crewSizeEstimate} + cast + extras) × $45/person/day × shoot days`,
      assumptions: 'Hot breakfast, lunch, and continuous craft services mandated by union guidelines.',
    },
    {
      accountCode: '3010',
      name: 'Picture Editorial & Assembly',
      category: 'Below-The-Line Post',
      amount: editorial,
      formula: `${estimatedProductionDays} shoot days × $${tier.crewDayRateAverage} rate × 1.8 post ratio`,
      assumptions: 'Editor assembly, director cuts, fine cut lock, and assistant editor ingest.',
    },
    {
      accountCode: '3050',
      name: 'Visual Effects (VFX)',
      category: 'Below-The-Line Post',
      amount: visualEffects,
      formula: stuntCount > 0 ? `${stuntCount} action scenes requiring wire removal / muzzle flash comps` : 'Basic cleanup & paintout',
      assumptions: 'Screen replacements, paintouts, muzzle flashes, and digital cleanups.',
    },
    {
      accountCode: '4010',
      name: 'Comprehensive Production Insurance',
      category: 'Fringes & Contingency',
      amount: insurance,
      formula: `${tier.insurancePercent}% of direct production subtotal ($${directSubtotal.toLocaleString()})`,
      assumptions: 'General liability, equipment floater, cast non-appearance, and negative/digital media.',
    },
    {
      accountCode: '4020',
      name: 'Contingency Reserve Fund',
      category: 'Fringes & Contingency',
      amount: contingencyReserve,
      formula: `${tier.contingencyPercent}% contingency reserve on direct spend ($${directSubtotal.toLocaleString()})`,
      assumptions: 'Essential reserve demanded by completion bond guarantors and bank financiers for weather/overruns.',
    },
    {
      accountCode: '4030',
      name: 'SAG-AFTRA Pension & Health (P&H)',
      category: 'Fringes & Contingency',
      amount: sagFringes,
      formula: `${tier.pensionHealthPercent}% on total cast payroll ($${(principalCastTotal + supportingAndDayCast).toLocaleString()})`,
      assumptions: 'Mandatory union fringe benefits contribution under SAG theatrical agreements.',
    },
  ];

  return {
    topSheet: {
      aboveTheLine: {
        director: directorBase,
        writer: writerBase,
        producers: producersBase,
        principalCast: principalCastTotal,
        subtotal: aboveTheLineSubtotal,
      },
      belowTheLineProduction: {
        supportingAndDayCast,
        backgroundExtras,
        cameraDepartment,
        lightingAndGrip,
        soundDepartment,
        locationFeesAndPermits: sceneLocationFees,
        equipmentRentals: specialtyEquipmentRentals,
        productionCrewLabor: sceneCrewLabor,
        stuntsAndSafety: sceneStunts,
        cateringAndCraftServices: sceneCatering,
        subtotal: belowTheLineProductionSubtotal,
      },
      belowTheLinePost: {
        editorial,
        soundDesignAndMix,
        scoreAndMusic,
        colorGrading,
        visualEffects,
        subtotal: belowTheLinePostSubtotal,
      },
      fringesAndContingency: {
        insurance,
        contingencyReserve,
        sagFringes,
        subtotal: fringesSubtotal,
      },
      grandTotal,
      estimatedProductionDays,
      totalPages,
      costPerPage,
      costPerMinute,
      auditTrail,
    },
    characters,
    shootDays: estimatedProductionDays,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}
