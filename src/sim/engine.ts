/**
 * Pure, deterministic Korean Peninsula conflict simulation engine (late-2026 baseline).
 * Strictly zero React/DOM imports.
 */

import { DEFAULT_MAX_TICKS, DEFAULT_SEED, sanitizeParams } from './presets';
import { clamp, deriveSeed, mulberry32, nonNegative, percentile, randRange, type RngFn } from './rng';
import type {
  EscalationLevel,
  EventSeverity,
  ForcePool,
  GeopoliticalParams,
  MonteCarloSummary,
  SimulationEvent,
  SimulationPhase,
  SimulationState,
  TerminationCause,
  TimelineRun,
} from './types';

export const HOURS_PER_TICK = 6;
export const TICKS_PER_DAY = 4;

export const BASE_ROK_US_FORCES: Readonly<ForcePool> = {
  manpower: 530_000,
  armored: 2_400,
  artillery: 4_800,
  missiles: 1_800,
  airframes: 520,
  unmanned: 4_200,
  munitions: 100,
  interceptors: 1_650,
  readiness: 90,
};

export const BASE_DPRK_FORCES: Readonly<ForcePool> = {
  manpower: 1_150_000,
  armored: 3_200,
  artillery: 8_600,
  missiles: 2_200,
  airframes: 380,
  unmanned: 1_200,
  munitions: 100,
  interceptors: 460,
  readiness: 78,
};

export const US_REINFORCEMENT_PACKAGE: Readonly<ForcePool> = {
  manpower: 68_000,
  armored: 360,
  artillery: 240,
  missiles: 460,
  airframes: 220,
  unmanned: 1_800,
  munitions: 28,
  interceptors: 640,
  readiness: 8,
};

export interface StepOptions {
  recordEvents?: boolean;
}

function clonePool(pool: ForcePool): ForcePool {
  return {
    manpower: pool.manpower,
    armored: pool.armored,
    artillery: pool.artillery,
    missiles: pool.missiles,
    airframes: pool.airframes,
    unmanned: pool.unmanned,
    munitions: pool.munitions,
    interceptors: pool.interceptors,
    readiness: pool.readiness,
  };
}

function sanitizePool(pool: ForcePool): ForcePool {
  return {
    manpower: nonNegative(pool.manpower),
    armored: nonNegative(pool.armored),
    artillery: nonNegative(pool.artillery),
    missiles: nonNegative(pool.missiles),
    airframes: nonNegative(pool.airframes),
    unmanned: nonNegative(pool.unmanned),
    munitions: clamp(pool.munitions, 0, 140),
    interceptors: nonNegative(pool.interceptors),
    readiness: clamp(pool.readiness, 0, 100),
  };
}

function munitionsFactor(munitions: number): number {
  if (munitions <= 0) return 0.08;
  if (munitions < 10) return 0.15 + 0.045 * munitions; // 0.15 -> 0.60
  if (munitions < 25) return 0.6 + ((munitions - 10) / 15) * 0.4; // 0.60 -> 1.00
  return 1.0;
}

function appendEvent(
  events: SimulationEvent[],
  recordEvents: boolean,
  tick: number,
  severity: EventSeverity,
  message: string
): SimulationEvent[] {
  if (!recordEvents) return events;
  return [...events, { tick, severity, message }];
}

function computeMaterielIndex(pool: ForcePool, base: Readonly<ForcePool>): number {
  const armoredRatio = pool.armored / base.armored;
  const artilleryRatio = pool.artillery / base.artillery;
  const missileRatio = pool.missiles / base.missiles;
  const airRatio = pool.airframes / base.airframes;
  return clamp((armoredRatio + artilleryRatio + missileRatio + airRatio) / 4, 0, 1.5);
}

/**
 * Creates the H-hour initial simulation state for the given geopolitical parameters.
 */
export function createInitialState(params: GeopoliticalParams): SimulationState {
  const p = sanitizeParams(params);
  const unmannedScale = 0.65 + (p.rokUnmannedRatio / 100) * 0.75; // 0.65x .. 1.40x baseline
  const rokUs = clonePool(BASE_ROK_US_FORCES);
  rokUs.unmanned = Math.round(BASE_ROK_US_FORCES.unmanned * unmannedScale);
  rokUs.readiness = clamp(82 + (p.usAllianceCommitment / 100) * 10 + (p.japanLogisticsSupport / 100) * 4, 70, 98);

  const dprk = clonePool(BASE_DPRK_FORCES);
  dprk.munitions = clamp(92 + (p.russiaDprkSupport / 100) * 16, 85, 112);

  return {
    tick: 0,
    phase: 'INITIAL_BARRAGE',
    escalationLevel: 0,
    maxEscalationReached: 0,
    firstL2Tick: null,
    frontlineDeltaKm: 0,
    worstSouthwardPeakKm: 0,
    rokUs: sanitizePool(rokUs),
    dprk: sanitizePool(dprk),
    seoulIntegrity: 100,
    dprkRegimeStability: 100,
    globalSupplyShock: 8,
    chinaEntered: false,
    russiaIndirectActive: false,
    usReinforcementsArrived: false,
    terminationCause: null,
    events: [
      {
        tick: 0,
        severity: 'critical',
        message: 'H-Hour: Opening DPRK artillery and ballistic missile salvos detected north of the MDL.',
      },
    ],
  };
}

/**
 * Advances the simulation by exactly one 6-hour tick.
 * Strictly pure: returns a new state object without mutating inputs.
 */
export function stepSimulation(
  state: SimulationState,
  params: GeopoliticalParams,
  rng: RngFn,
  options: StepOptions = {}
): SimulationState {
  if (state.phase === 'TERMINATED') {
    return {
      ...state,
      rokUs: clonePool(state.rokUs),
      dprk: clonePool(state.dprk),
      events: options.recordEvents === false ? state.events : state.events.slice(),
    };
  }

  const recordEvents = options.recordEvents !== false;
  const p = sanitizeParams(params);
  const tick = state.tick + 1;

  const commit = p.usAllianceCommitment / 100;
  const posture = p.usEscalationPosture / 100;
  const prcThreshold = p.chinaInterventionThreshold; // % collapse before PRC enters
  const rusSup = p.russiaDprkSupport / 100;
  const jpnLog = p.japanLogisticsSupport / 100;
  const uavRatio = p.rokUnmannedRatio / 100;
  const nucDesp = p.dprkNuclearDesperation / 100;

  let rokUs = clonePool(state.rokUs);
  let dprk = clonePool(state.dprk);
  let seoulIntegrity = state.seoulIntegrity;
  let dprkRegimeStability = state.dprkRegimeStability;
  let globalSupplyShock = state.globalSupplyShock;
  let frontlineDeltaKm = state.frontlineDeltaKm;
  let worstSouthwardPeakKm = state.worstSouthwardPeakKm;
  let escalationLevel: EscalationLevel = state.escalationLevel;
  let maxEscalationReached: EscalationLevel = state.maxEscalationReached;
  let firstL2Tick: number | null = state.firstL2Tick;
  let chinaEntered = state.chinaEntered;
  let russiaIndirectActive = state.russiaIndirectActive;
  let usReinforcementsArrived = state.usReinforcementsArrived;
  let terminationCause: TerminationCause | null = state.terminationCause;
  let events = state.events;

  const jitter = () => randRange(rng, 0.85, 1.15);

  // ---------------------------------------------------------------------------
  // 1. Strategic triggers: Russia indirect resupply & US reinforcement arrival
  // ---------------------------------------------------------------------------
  if (!russiaIndirectActive && rusSup >= 0.15 && tick >= 4 && tick <= 48) {
    const activationProb = clamp((rusSup - 0.12) * 0.095, 0.006, 0.09);
    if (rng() < activationProb) {
      russiaIndirectActive = true;
      events = appendEvent(
        events,
        recordEvents,
        tick,
        'warning',
        'Russia indirect support confirmed: rail munitions, fuel, and EW jamming active along DPRK northern axis.'
      );
    }
  }

  // Reinforcement timing: high commitment + Japan basing cuts delay sharply
  const reinforcementTargetTick =
    commit < 0.1
      ? 250
      : Math.round(clamp(108 - commit * 78 - jpnLog * 12, 14, 130));

  if (!usReinforcementsArrived && commit >= 0.1 && tick >= reinforcementTargetTick) {
    const arrivalChance = clamp(0.35 + commit * 0.5, 0.2, 0.9);
    if (rng() < arrivalChance || tick >= reinforcementTargetTick + 8) {
      usReinforcementsArrived = true;
      const scale = 0.65 + commit * 0.55;
      rokUs.manpower += US_REINFORCEMENT_PACKAGE.manpower * scale;
      rokUs.armored += US_REINFORCEMENT_PACKAGE.armored * scale;
      rokUs.artillery += US_REINFORCEMENT_PACKAGE.artillery * scale;
      rokUs.missiles += US_REINFORCEMENT_PACKAGE.missiles * scale;
      rokUs.airframes += US_REINFORCEMENT_PACKAGE.airframes * scale;
      rokUs.unmanned += US_REINFORCEMENT_PACKAGE.unmanned * scale;
      rokUs.interceptors += US_REINFORCEMENT_PACKAGE.interceptors * scale;
      rokUs.munitions += US_REINFORCEMENT_PACKAGE.munitions * (0.6 + jpnLog * 0.5);
      rokUs.readiness += US_REINFORCEMENT_PACKAGE.readiness * scale;
      events = appendEvent(
        events,
        recordEvents,
        tick,
        'info',
        'US CONUS/Indo-Pacific reinforcement wave arrived via Busan and Japanese air/sea hubs.'
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Logistics replenishment & Russian EW effects
  // ---------------------------------------------------------------------------
  const ewPenalty = russiaIndirectActive ? 0.08 + rusSup * 0.18 : rusSup * 0.04;
  const rokMunFactor = munitionsFactor(rokUs.munitions);
  const dprkMunFactor = munitionsFactor(dprk.munitions);

  // Ongoing theater replenishment (after opening chaos)
  if (tick > 4) {
    const jpnSupplyBoost = 0.08 + jpnLog * 0.72 + (usReinforcementsArrived ? 0.25 : 0);
    rokUs.munitions += jpnSupplyBoost * (0.6 + commit * 0.4);
    rokUs.interceptors += (1.5 + jpnLog * 9 + (usReinforcementsArrived ? 6 : 0)) * jitter();
    rokUs.readiness += (jpnLog * 0.42 + commit * 0.28) - 0.52;

    const rusSupplyBoost = russiaIndirectActive ? 0.18 + rusSup * 0.58 : rusSup * 0.1;
    const chinaSupplyBoost = chinaEntered ? 0.35 : 0;
    dprk.munitions += rusSupplyBoost + chinaSupplyBoost;
    dprk.readiness += (russiaIndirectActive ? 0.14 : 0) + (chinaEntered ? 0.2 : 0) - 0.4;
  }

  // ---------------------------------------------------------------------------
  // 3. Air contest & sortie balance
  // ---------------------------------------------------------------------------
  const sortieRate = 0.8 + commit * 0.42 + jpnLog * 0.2;
  const rokAirEffective =
    rokUs.airframes * (rokUs.readiness / 100) * sortieRate * rokMunFactor * (1 - ewPenalty * 0.45);
  const dprkAirEffective =
    dprk.airframes * (dprk.readiness / 100) * 0.7 * dprkMunFactor +
    dprk.interceptors * 0.28 * dprkMunFactor;

  const airSuperiority = clamp(
    rokAirEffective / Math.max(40, rokAirEffective + dprkAirEffective),
    0.15,
    0.95
  );

  // Air-to-air / SEAD attrition
  const dprkAirLoss =
    (Math.pow(Math.max(1, rokAirEffective), 0.72) * 0.048 * (0.8 + posture * 0.5) + 0.2) * jitter();
  const rokAirLoss =
    (Math.pow(Math.max(1, dprkAirEffective), 0.68) * 0.032 * (1 + ewPenalty * 0.5)) * jitter();
  const dprkSamLoss =
    Math.pow(Math.max(1, rokAirEffective), 0.7) * 0.085 * (0.85 + posture * 0.45) * jitter();

  dprk.airframes -= dprkAirLoss;
  rokUs.airframes -= rokAirLoss;
  dprk.interceptors -= dprkSamLoss;

  // ---------------------------------------------------------------------------
  // 4. First 12 ticks (72h): DPRK artillery/missile saturation vs Seoul & IAMD
  // ---------------------------------------------------------------------------
  const isInitialBarrage = tick <= 12;
  const barrageMultiplier = isInitialBarrage ? 1.55 - (tick - 1) * 0.04 : 0.3;

  const dprkArtillerySalvo =
    dprk.artillery * 0.048 * dprkMunFactor * (dprk.readiness / 100) * barrageMultiplier * jitter();
  const dprkMissileSalvo =
    Math.min(dprk.missiles, (isInitialBarrage ? 95 : 20) * dprkMunFactor * jitter());

  // Integrated air & missile defense interception
  const interceptorEff = 0.5 + jpnLog * 0.18 + commit * 0.1 + (usReinforcementsArrived ? 0.06 : 0);
  const maxIntercept = Math.min(rokUs.interceptors, dprkMissileSalvo * (0.85 + interceptorEff * 0.45));
  const intercepted = maxIntercept * clamp(interceptorEff - ewPenalty * 0.22, 0.25, 0.92);
  const leakedMissiles = nonNegative(dprkMissileSalvo - intercepted);

  rokUs.interceptors -= maxIntercept * 1.1;
  dprk.missiles -= dprkMissileSalvo;

  // Seoul integrity degradation from artillery + leaked missiles
  const artilleryDamage = (dprkArtillerySalvo / 440) * (isInitialBarrage ? 1.55 : 0.26);
  const missileDamage = leakedMissiles * (isInitialBarrage ? 0.055 : 0.018);
  const seoulHit = (artilleryDamage + missileDamage) * (chinaEntered ? 0.4 : 1.0);
  seoulIntegrity -= seoulHit;

  // ROK/US counter-battery fire + air interdiction against DPRK artillery & missiles
  const counterBatteryPower =
    (rokUs.artillery * 0.6 + rokUs.missiles * 0.78 + rokAirEffective * 3.8) *
    rokMunFactor *
    (0.85 + airSuperiority * 0.4) *
    (1 + uavRatio * 0.22 * (rokUs.unmanned > 100 ? 1 : 0));

  const dprkArtyLoss =
    (Math.pow(Math.max(1, counterBatteryPower), 0.7) * (isInitialBarrage ? 0.44 : 0.24) +
      dprk.artillery * 0.004) *
    jitter();
  const dprkMissileSiteLoss =
    Math.pow(Math.max(1, counterBatteryPower), 0.66) * (0.06 + posture * 0.06) * jitter();

  dprk.artillery -= dprkArtyLoss;
  dprk.missiles -= dprkMissileSiteLoss;

  // Allied missile expenditure
  rokUs.missiles -= (10 + posture * 12 + (isInitialBarrage ? 14 : 4)) * rokMunFactor * jitter();

  // ---------------------------------------------------------------------------
  // 5. Damped Lanchester ground attrition with unmanned offloading
  // ---------------------------------------------------------------------------
  const rokUavAvailable = rokUs.unmanned > 20;
  const rokUavBoost = rokUavAvailable ? 1 + uavRatio * 0.34 * (1 - ewPenalty * 0.45) : 1.0;
  const dprkUavBoost = dprk.unmanned > 20 ? 1.08 : 1.0;

  const rokGroundPower =
    (rokUs.manpower / 1000 * 0.45 +
      rokUs.armored * 0.52 +
      rokUs.artillery * 0.28 +
      rokAirEffective * 3.8 * airSuperiority) *
    rokMunFactor *
    (rokUs.readiness / 100) *
    rokUavBoost;

  const chinaBufferDefense = chinaEntered ? 1.55 : 1.0;
  const dprkGroundPower =
    (dprk.manpower / 1000 * 0.42 +
      dprk.armored * 0.36 +
      dprk.artillery * 0.28) *
    dprkMunFactor *
    (dprk.readiness / 100) *
    dprkUavBoost *
    chinaBufferDefense *
    (isInitialBarrage ? 1.38 : 0.96);

  // Damped exponents soften extreme runaway snowballing
  const rawDprkManpowerLoss =
    Math.pow(Math.max(1, rokGroundPower), 0.72) *
    (6.2 + posture * 1.8) *
    (dprk.manpower / BASE_DPRK_FORCES.manpower + 0.15) *
    jitter();
  const rawRokManpowerLoss =
    Math.pow(Math.max(1, dprkGroundPower), 0.72) *
    (4.0 / (1 + airSuperiority * 0.45)) *
    (rokUs.manpower / BASE_ROK_US_FORCES.manpower + 0.18) *
    jitter();

  // Unmanned attrition shift: protects ROK/US manpower and armor while drones last
  const maxShiftShare = rokUavAvailable ? uavRatio * 0.62 * (1 - ewPenalty * 0.2) : 0;
  const droneCoverage = rokUs.unmanned > 0 ? clamp(rokUs.unmanned / 600, 0, 1) : 0;
  const effectiveShift = maxShiftShare * droneCoverage;

  const rokManpowerLoss = rawRokManpowerLoss * (1 - effectiveShift);
  const rokUnmannedLoss =
    (rawRokManpowerLoss * effectiveShift * 0.032 +
      (rokUavAvailable ? 22 + uavRatio * 56 : 0)) *
    (1 + ewPenalty * 0.3) *
    jitter();
  const dprkUnmannedLoss =
    (dprk.unmanned > 0 ? 12 + airSuperiority * 22 : 0) * jitter();

  const dprkArmorLoss =
    Math.pow(Math.max(1, rokGroundPower), 0.7) * 0.085 * (dprk.armored / BASE_DPRK_FORCES.armored + 0.12) * jitter();
  const rokArmorLoss =
    Math.pow(Math.max(1, dprkGroundPower), 0.7) *
    0.05 *
    (1 - effectiveShift * 0.55) *
    (rokUs.armored / BASE_ROK_US_FORCES.armored + 0.15) *
    jitter();
  const rokArtyLoss =
    Math.pow(Math.max(1, dprkGroundPower), 0.66) * 0.05 * (dprk.artillery / BASE_DPRK_FORCES.artillery + 0.1) * jitter();

  dprk.manpower -= rawDprkManpowerLoss;
  dprk.armored -= dprkArmorLoss;
  dprk.unmanned -= dprkUnmannedLoss;

  rokUs.manpower -= rokManpowerLoss;
  rokUs.armored -= rokArmorLoss;
  rokUs.artillery -= rokArtyLoss;
  rokUs.unmanned -= rokUnmannedLoss;

  // Munitions expenditure
  const rokMunSpend = (isInitialBarrage ? 1.85 : 1.12) + posture * 0.36 + (rokUs.airframes / 520) * 0.25;
  const dprkMunSpend = (isInitialBarrage ? 2.45 : 1.18) + (dprk.artillery / 8600) * 0.32;
  rokUs.munitions -= rokMunSpend * jitter();
  dprk.munitions -= dprkMunSpend * jitter();

  // Deep-strike campaign bonus when posture >= 0.42
  if (tick >= 8 && posture >= 0.42 && escalationLevel < 1) {
    escalationLevel = 1;
    maxEscalationReached = Math.max(maxEscalationReached, 1) as EscalationLevel;
    events = appendEvent(
      events,
      recordEvents,
      tick,
      'warning',
      'Escalation L1: ROK/US coalition initiates deep-strike ROE against DPRK C2, rail nodes, and TEL garrisons.'
    );
  }

  // ---------------------------------------------------------------------------
  // 6. Frontline movement (-100 km south .. +100 km north, 0 = MDL)
  // ---------------------------------------------------------------------------
  const powerBalance = (rokGroundPower - dprkGroundPower) / Math.max(140, rokGroundPower + dprkGroundPower);
  const openingShockPenalty = isInitialBarrage ? -1.85 * (1 - commit * 0.32) : 0;
  let deltaKm = (powerBalance * 2.15 + openingShockPenalty) * jitter();

  if (chinaEntered && frontlineDeltaKm > 10 && deltaKm > 0) {
    // PRC buffer sharply dampens northward advance
    deltaKm *= 0.18;
  }
  if (rokUs.munitions < 10 && deltaKm > 0) {
    deltaKm *= 0.25;
  }
  if (dprk.munitions < 10 && deltaKm < 0) {
    deltaKm *= 0.25;
  }

  frontlineDeltaKm = clamp(frontlineDeltaKm + deltaKm, -100, 100);
  if (frontlineDeltaKm < worstSouthwardPeakKm) {
    worstSouthwardPeakKm = frontlineDeltaKm;
  }

  // ---------------------------------------------------------------------------
  // 7. DPRK regime stability decay & PRC buffer intervention
  // ---------------------------------------------------------------------------
  const dprkMaterielRatio = computeMaterielIndex(dprk, BASE_DPRK_FORCES);
  const northAdvancePressure = Math.max(0, frontlineDeltaKm) * 0.008;
  const deepStrikePressure = (escalationLevel >= 1 ? 0.16 + posture * 0.36 : posture * 0.12) * rokMunFactor;
  const attritionPressure = (1 - dprkMaterielRatio) * 0.34 + (1 - dprkMunFactor) * 0.28;
  const stabilityRelief = (chinaEntered ? 0.34 : 0) + (russiaIndirectActive ? 0.05 + rusSup * 0.06 : 0);

  const stabilityDrop = Math.max(
    0.04,
    (0.18 + deepStrikePressure + northAdvancePressure + attritionPressure - stabilityRelief) * jitter()
  );
  dprkRegimeStability = clamp(dprkRegimeStability - stabilityDrop, 0, 100);

  // Trigger PRC entry when stability < (100 - chinaInterventionThreshold)
  const prcTriggerStability = 100 - prcThreshold;
  if (!chinaEntered && dprkRegimeStability < prcTriggerStability) {
    chinaEntered = true;
    globalSupplyShock += 14;
    dprkRegimeStability = clamp(dprkRegimeStability + 4, 0, 100);
    events = appendEvent(
      events,
      recordEvents,
      tick,
      'escalation',
      `PRC buffer intervention triggered (DPRK stability fell below ${Math.round(prcTriggerStability)}%). PLA northern deployment complicates coalition advance.`
    );
  }

  // ---------------------------------------------------------------------------
  // 8. Nuclear escalation ladder (L2 -> L3 -> L4) driven by desperation
  // ---------------------------------------------------------------------------
  const l2Threshold = clamp(24 + nucDesp * 44 + posture * 9, 15, 78);
  const l3Threshold = clamp(12 + nucDesp * 40 + posture * 10, 6, 62);
  const l4Threshold = clamp(4 + nucDesp * 26 + posture * 7, 2, 42);

  if (escalationLevel < 2 && dprkRegimeStability < l2Threshold && tick >= 10) {
    const signalChance = clamp(0.16 + nucDesp * 0.42 + posture * 0.18, 0.1, 0.8);
    if (rng() < signalChance) {
      escalationLevel = 2;
      maxEscalationReached = Math.max(maxEscalationReached, 2) as EscalationLevel;
      if (firstL2Tick === null) firstL2Tick = tick;
      globalSupplyShock += 15;
      events = appendEvent(
        events,
        recordEvents,
        tick,
        'escalation',
        'Escalation L2: DPRK initiates overt nuclear signaling — mobile ICBM/SRBM dispersal and warhead mating alerts.'
      );
    }
  } else if (
    escalationLevel === 2 &&
    firstL2Tick !== null &&
    tick - firstL2Tick >= 3 &&
    dprkRegimeStability < l3Threshold
  ) {
    const tacChance = clamp(
      0.04 + nucDesp * 0.22 + posture * 0.14 - (chinaEntered ? 0.04 : 0),
      0.02,
      0.52
    );
    if (rng() < tacChance) {
      escalationLevel = 3;
      maxEscalationReached = Math.max(maxEscalationReached, 3) as EscalationLevel;
      seoulIntegrity -= randRange(rng, 16, 28);
      rokUs.manpower -= randRange(rng, 14_000, 26_000);
      rokUs.armored -= randRange(rng, 140, 260);
      rokUs.readiness -= randRange(rng, 10, 18);
      globalSupplyShock += randRange(rng, 22, 32);
      events = appendEvent(
        events,
        recordEvents,
        tick,
        'critical',
        'Escalation L3: Tactical nuclear detonation reported against coalition axis. Severe humanitarian and C2 shock.'
      );
    }
  } else if (escalationLevel === 3 && dprkRegimeStability < l4Threshold) {
    const stratChance = clamp(
      0.04 + nucDesp * 0.2 + posture * 0.16 - (chinaEntered ? 0.04 : 0),
      0.02,
      0.45
    );
    if (rng() < stratChance) {
      escalationLevel = 4;
      maxEscalationReached = 4;
      seoulIntegrity -= randRange(rng, 24, 38);
      globalSupplyShock += 30;
      events = appendEvent(
        events,
        recordEvents,
        tick,
        'critical',
        'Escalation L4: Strategic breakdown — retaliatory counter-force threats trigger global emergency halt diplomacy.'
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 9. Global supply shock update
  // ---------------------------------------------------------------------------
  const seoulDamageShock = (100 - clamp(seoulIntegrity, 0, 100)) * 0.65;
  const escalationShock = escalationLevel * 8.5;
  const durationShock = Math.min(20, tick * 0.11);
  const thirdPartyShock = (chinaEntered ? 16 : 0) + (russiaIndirectActive ? 5 : 0);
  const targetShock = clamp(
    8 + seoulDamageShock + escalationShock + durationShock + thirdPartyShock,
    0,
    100
  );
  globalSupplyShock = clamp(globalSupplyShock + (targetShock - globalSupplyShock) * 0.18, 0, 100);

  // Clamp pools & indices strictly
  rokUs = sanitizePool(rokUs);
  dprk = sanitizePool(dprk);
  seoulIntegrity = clamp(seoulIntegrity, 0, 100);
  dprkRegimeStability = clamp(dprkRegimeStability, 0, 100);
  globalSupplyShock = clamp(globalSupplyShock, 0, 100);

  // ---------------------------------------------------------------------------
  // 10. Phase classification & termination checks
  // ---------------------------------------------------------------------------
  let phase: SimulationPhase;
  if (escalationLevel >= 2) {
    phase = 'ESCALATION_CRISIS';
  } else if (tick <= 12) {
    phase = 'INITIAL_BARRAGE';
  } else if (tick <= 34 && dprk.airframes > 95) {
    phase = 'AIR_CONTEST';
  } else if (tick >= 58 && Math.abs(frontlineDeltaKm - state.frontlineDeltaKm) < 0.7) {
    phase = 'STALEMATE';
  } else {
    phase = 'GROUND_ATTRITION';
  }

  if (tick >= 12) {
    if (escalationLevel === 4 && rng() < 0.55) {
      terminationCause = 'NUCLEAR_STOP';
    } else if (escalationLevel === 3 && rng() < 0.14 + (chinaEntered ? 0.12 : 0) + (1 - posture) * 0.08) {
      terminationCause = 'NUCLEAR_STOP';
    } else if (dprkRegimeStability <= 10 && !chinaEntered) {
      terminationCause = 'REGIME_COLLAPSE';
    } else if (dprk.manpower < 220_000 && dprkMaterielRatio < 0.18 && !chinaEntered) {
      terminationCause = 'REGIME_COLLAPSE';
    } else if (
      chinaEntered &&
      tick >= 44 &&
      ((frontlineDeltaKm >= 16 && rng() < 0.045 + (100 - prcThreshold) * 0.0007) ||
        (dprkRegimeStability <= 22 && rng() < 0.08) ||
        (tick >= 110 && rng() < 0.06))
    ) {
      terminationCause = 'CHINA_BUFFER';
    } else if (
      (rokUs.munitions <= 6 && dprk.munitions <= 22) ||
      (dprk.munitions <= 5 && tick >= 40 && rng() < 0.12) ||
      (rokUs.munitions <= 10 && dprk.munitions <= 10 && tick >= 34)
    ) {
      terminationCause = 'MUNITIONS_EXHAUSTION';
    } else if (tick >= 52) {
      const stalemateProb =
        (phase === 'STALEMATE' ? 0.028 : 0.01) +
        (globalSupplyShock / 100) * 0.018 +
        (escalationLevel === 2 ? 0.012 : 0);
      if (rng() < stalemateProb) {
        terminationCause = 'CEASEFIRE';
      }
    }
  }

  if (terminationCause !== null) {
    phase = 'TERMINATED';
    const causeLabels: Record<TerminationCause, string> = {
      CEASEFIRE: 'Negotiated ceasefire freezes the line of contact under international mediation.',
      MUNITIONS_EXHAUSTION: 'Operational pause triggered by critical theater munitions exhaustion.',
      REGIME_COLLAPSE: 'DPRK central command cohesion collapsed; residual resistance fragments.',
      CHINA_BUFFER: 'PRC buffer-line armistice imposed along northern axis to halt coalition advance.',
      NUCLEAR_STOP: 'Emergency great-power intervention halts hostilities following nuclear threshold breach.',
    };
    events = appendEvent(
      events,
      recordEvents,
      tick,
      terminationCause === 'NUCLEAR_STOP' ? 'critical' : 'info',
      `TERMINATED [${terminationCause}]: ${causeLabels[terminationCause]}`
    );
  }

  return {
    tick,
    phase,
    escalationLevel,
    maxEscalationReached,
    firstL2Tick,
    frontlineDeltaKm,
    worstSouthwardPeakKm,
    rokUs,
    dprk,
    seoulIntegrity,
    dprkRegimeStability,
    globalSupplyShock,
    chinaEntered,
    russiaIndirectActive,
    usReinforcementsArrived,
    terminationCause,
    events,
  };
}

/**
 * Runs a single deterministic timeline and returns all tick snapshots from H-hour to stop.
 */
export function runSingleTimeline(
  params: GeopoliticalParams,
  maxTicks: number = DEFAULT_MAX_TICKS,
  seed: number = DEFAULT_SEED
): TimelineRun {
  const safeMaxTicks = Math.max(1, Math.floor(maxTicks));
  const rng = mulberry32(seed);
  const initial = createInitialState(params);
  const states: SimulationState[] = [initial];
  let current = initial;

  for (let i = 0; i < safeMaxTicks; i++) {
    if (current.phase === 'TERMINATED') break;
    current = stepSimulation(current, params, rng, { recordEvents: true });
    states.push(current);
  }

  return {
    seed,
    states,
    finalState: current,
  };
}

/**
 * Runs a deterministic Monte Carlo ensemble and aggregates operational distributions.
 */
export function runMonteCarlo(
  params: GeopoliticalParams,
  runs: number = 1000,
  maxTicks: number = DEFAULT_MAX_TICKS,
  baseSeed: number = DEFAULT_SEED
): MonteCarloSummary {
  const safeRuns = Math.max(1, Math.floor(runs));
  const safeMaxTicks = Math.max(1, Math.floor(maxTicks));
  const p = sanitizeParams(params);
  const initialBaseline = createInitialState(p);

  const durationsDays: number[] = new Array(safeRuns);
  const endFrontlines: number[] = new Array(safeRuns);
  const worstPeaks: number[] = new Array(safeRuns);
  const seoulEnd: number[] = new Array(safeRuns);
  const shockEnd: number[] = new Array(safeRuns);
  const l2Days: number[] = [];

  const escCounts: Record<EscalationLevel, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
  const termCounts: Record<TerminationCause, number> = {
    CEASEFIRE: 0,
    MUNITIONS_EXHAUSTION: 0,
    REGIME_COLLAPSE: 0,
    CHINA_BUFFER: 0,
    NUCLEAR_STOP: 0,
  };

  let under14DaysCount = 0;
  let chinaCount = 0;
  let russiaCount = 0;
  let usReinfCount = 0;

  let rokHumanLossSum = 0;
  let dprkHumanLossSum = 0;
  let rokUavLossSum = 0;
  let dprkMaterielLossSum = 0;

  const commit = p.usAllianceCommitment / 100;
  const reinfScale = 0.65 + commit * 0.55;

  for (let r = 0; r < safeRuns; r++) {
    const rng = mulberry32(deriveSeed(baseSeed, r));
    let state = createInitialState(p);

    for (let t = 0; t < safeMaxTicks; t++) {
      if (state.phase === 'TERMINATED') break;
      state = stepSimulation(state, p, rng, { recordEvents: false });
    }

    const days = state.tick / TICKS_PER_DAY;
    durationsDays[r] = days;
    if (days < 14) under14DaysCount++;

    endFrontlines[r] = state.frontlineDeltaKm;
    worstPeaks[r] = state.worstSouthwardPeakKm;
    seoulEnd[r] = state.seoulIntegrity;
    shockEnd[r] = state.globalSupplyShock;

    escCounts[state.maxEscalationReached]++;
    if (state.firstL2Tick !== null) {
      l2Days.push(state.firstL2Tick / TICKS_PER_DAY);
    }

    const cause: TerminationCause = state.terminationCause ?? 'CEASEFIRE';
    termCounts[cause]++;

    if (state.chinaEntered) chinaCount++;
    if (state.russiaIndirectActive) russiaCount++;
    if (state.usReinforcementsArrived) usReinfCount++;

    const rokTotalManpower =
      initialBaseline.rokUs.manpower +
      (state.usReinforcementsArrived ? US_REINFORCEMENT_PACKAGE.manpower * reinfScale : 0);
    const rokTotalUnmanned =
      initialBaseline.rokUs.unmanned +
      (state.usReinforcementsArrived ? US_REINFORCEMENT_PACKAGE.unmanned * reinfScale : 0);

    rokHumanLossSum += clamp(
      ((rokTotalManpower - state.rokUs.manpower) / Math.max(1, rokTotalManpower)) * 100,
      0,
      100
    );
    dprkHumanLossSum += clamp(
      ((initialBaseline.dprk.manpower - state.dprk.manpower) / initialBaseline.dprk.manpower) * 100,
      0,
      100
    );
    rokUavLossSum += clamp(
      ((rokTotalUnmanned - state.rokUs.unmanned) / Math.max(1, rokTotalUnmanned)) * 100,
      0,
      100
    );
    const dprkRemainingMateriel = computeMaterielIndex(state.dprk, BASE_DPRK_FORCES);
    dprkMaterielLossSum += clamp((1 - dprkRemainingMateriel) * 100, 0, 100);
  }

  const toPct = (count: number) => (count / safeRuns) * 100;

  return {
    runs: safeRuns,
    durationDays: {
      median: percentile(durationsDays, 0.5),
      p90: percentile(durationsDays, 0.9),
      pctUnder14Days: toPct(under14DaysCount),
    },
    escalationDistribution: {
      L0: toPct(escCounts[0]),
      L1: toPct(escCounts[1]),
      L2: toPct(escCounts[2]),
      L3: toPct(escCounts[3]),
      L4: toPct(escCounts[4]),
      medianDayToL2Plus: l2Days.length > 0 ? percentile(l2Days, 0.5) : null,
    },
    frontlineDeltaKm: {
      medianAtEnd: percentile(endFrontlines, 0.5),
      worstSouthwardPeak: percentile(worstPeaks, 0.1),
    },
    attrition: {
      rokUsHumanLossPct: rokHumanLossSum / safeRuns,
      dprkHumanLossPct: dprkHumanLossSum / safeRuns,
      rokUsUnmannedExpendedPct: rokUavLossSum / safeRuns,
      dprkMaterielLossPct: dprkMaterielLossSum / safeRuns,
    },
    shock: {
      medianSeoulIntegrity: percentile(seoulEnd, 0.5),
      medianGlobalSupplyShock: percentile(shockEnd, 0.5),
    },
    triggers: {
      chinaInterventionPct: toPct(chinaCount),
      russiaIndirectPct: toPct(russiaCount),
      usReinforcementPct: toPct(usReinfCount),
    },
    terminationBreakdown: {
      CEASEFIRE: toPct(termCounts.CEASEFIRE),
      MUNITIONS_EXHAUSTION: toPct(termCounts.MUNITIONS_EXHAUSTION),
      REGIME_COLLAPSE: toPct(termCounts.REGIME_COLLAPSE),
      CHINA_BUFFER: toPct(termCounts.CHINA_BUFFER),
      NUCLEAR_STOP: toPct(termCounts.NUCLEAR_STOP),
    },
  };
}

export type SensitivityMetric = 'duration' | 'escalationL2Plus' | 'seoulIntegrity';

export interface SensitivityRow {
  key: keyof GeopoliticalParams;
  label: string;
  lowDelta: number;
  highDelta: number;
  totalSwing: number;
}

const SENSITIVITY_PARAMS: ReadonlyArray<{ key: keyof GeopoliticalParams; label: string }> = [
  { key: 'usAllianceCommitment', label: 'US Alliance Commitment' },
  { key: 'usEscalationPosture', label: 'US Escalation Posture' },
  { key: 'chinaInterventionThreshold', label: 'China Intervention Threshold' },
  { key: 'russiaDprkSupport', label: 'Russia–DPRK Support' },
  { key: 'japanLogisticsSupport', label: 'Japan Logistics Support' },
  { key: 'rokUnmannedRatio', label: 'ROK Unmanned Ratio' },
  { key: 'dprkNuclearDesperation', label: 'DPRK Nuclear Desperation' },
];

function extractSensitivityMetric(summary: MonteCarloSummary, metric: SensitivityMetric): number {
  switch (metric) {
    case 'duration':
      return summary.durationDays.median;
    case 'escalationL2Plus':
      return (
        summary.escalationDistribution.L2 +
        summary.escalationDistribution.L3 +
        summary.escalationDistribution.L4
      );
    case 'seoulIntegrity':
      return summary.shock.medianSeoulIntegrity;
  }
}

/**
 * Performs one-at-a-time ±20 sensitivity analysis across all 7 geopolitical parameters
 * using common random numbers (same baseSeed) for low-variance comparisons.
 */
export function runSensitivityAnalysis(
  baseParams: GeopoliticalParams,
  metric: SensitivityMetric,
  runsPerTest: number = 150,
  maxTicks: number = DEFAULT_MAX_TICKS,
  baseSeed: number = DEFAULT_SEED
): SensitivityRow[] {
  const safeBase = sanitizeParams(baseParams);
  const baseSummary = runMonteCarlo(safeBase, runsPerTest, maxTicks, baseSeed);
  const baseValue = extractSensitivityMetric(baseSummary, metric);

  const rows: SensitivityRow[] = SENSITIVITY_PARAMS.map(({ key, label }) => {
    const val = safeBase[key];
    const lowParams: GeopoliticalParams = { ...safeBase, [key]: clamp(val - 20, 0, 100) };
    const highParams: GeopoliticalParams = { ...safeBase, [key]: clamp(val + 20, 0, 100) };

    const lowSummary = runMonteCarlo(lowParams, runsPerTest, maxTicks, baseSeed);
    const highSummary = runMonteCarlo(highParams, runsPerTest, maxTicks, baseSeed);

    const lowDelta = extractSensitivityMetric(lowSummary, metric) - baseValue;
    const highDelta = extractSensitivityMetric(highSummary, metric) - baseValue;

    return {
      key,
      label,
      lowDelta,
      highDelta,
      totalSwing: Math.abs(highDelta - lowDelta),
    };
  });

  rows.sort((a, b) => b.totalSwing - a.totalSwing);
  return rows;
}
