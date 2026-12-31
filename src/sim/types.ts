/**
 * Pure TypeScript domain types for the Parallel 38 Korean Peninsula simulation.
 * Strictly decoupled from React and UI concerns.
 */

export interface GeopoliticalParams {
  /** 0-100: Controls US reinforcement arrival delay, air sortie rate, and allied munitions surge. */
  usAllianceCommitment: number;
  /** 0-100: Deep-strike ROE, leadership targeting, and coercive signaling intensity. */
  usEscalationPosture: number;
  /** 0-100: % DPRK regime collapse tolerated before PRC enters to hold a buffer zone. */
  chinaInterventionThreshold: number;
  /** 0-100: DPRK munitions, fuel, and electronic warfare resupply from Russia. */
  russiaDprkSupport: number;
  /** 0-100: Rear-area basing, missile defense integration, and logistics replenishment via Japan. */
  japanLogisticsSupport: number;
  /** 0-100: Share of ROK/US combat attrition shifted from manned assets to unmanned systems. */
  rokUnmannedRatio: number;
  /** 0-100: Lowers the stability collapse threshold required for DPRK L2-L4 nuclear escalation. */
  dprkNuclearDesperation: number;
}

export interface ForcePool {
  manpower: number;
  armored: number;
  artillery: number;
  missiles: number;
  airframes: number;
  unmanned: number;
  /** Normalized theater stockpile index (0-130+, starts at 100). */
  munitions: number;
  interceptors: number;
  /** Normalized operational readiness index (0-100). */
  readiness: number;
}

/**
 * 0 = Conventional
 * 1 = Deep Strikes
 * 2 = Nuclear Signaling
 * 3 = Tactical Nuke
 * 4 = Strategic Breakdown
 */
export type EscalationLevel = 0 | 1 | 2 | 3 | 4;

export type SimulationPhase =
  | 'INITIAL_BARRAGE'
  | 'AIR_CONTEST'
  | 'GROUND_ATTRITION'
  | 'STALEMATE'
  | 'ESCALATION_CRISIS'
  | 'TERMINATED';

export type TerminationCause =
  | 'CEASEFIRE'
  | 'MUNITIONS_EXHAUSTION'
  | 'REGIME_COLLAPSE'
  | 'CHINA_BUFFER'
  | 'NUCLEAR_STOP';

export type EventSeverity = 'info' | 'warning' | 'critical' | 'escalation';

export interface SimulationEvent {
  tick: number;
  severity: EventSeverity;
  message: string;
}

export interface SimulationState {
  /** Each tick equals 6 hours. */
  tick: number;
  phase: SimulationPhase;
  escalationLevel: EscalationLevel;
  maxEscalationReached: EscalationLevel;
  firstL2Tick: number | null;
  /** -100 km (south toward Seoul) to +100 km (north into DPRK), 0 = MDL. */
  frontlineDeltaKm: number;
  worstSouthwardPeakKm: number;
  rokUs: ForcePool;
  dprk: ForcePool;
  /** 0-100 structural/economic integrity of the Greater Seoul corridor. */
  seoulIntegrity: number;
  /** 0-100 political/C2 cohesion of the DPRK regime. */
  dprkRegimeStability: number;
  /** 0-100 global trade, semiconductor, and energy supply disruption index. */
  globalSupplyShock: number;
  chinaEntered: boolean;
  russiaIndirectActive: boolean;
  usReinforcementsArrived: boolean;
  terminationCause: TerminationCause | null;
  events: SimulationEvent[];
}

export interface EscalationDistribution {
  L0: number;
  L1: number;
  L2: number;
  L3: number;
  L4: number;
  medianDayToL2Plus: number | null;
}

export interface MonteCarloSummary {
  runs: number;
  durationDays: {
    median: number;
    p90: number;
    pctUnder14Days: number;
  };
  escalationDistribution: EscalationDistribution;
  frontlineDeltaKm: {
    medianAtEnd: number;
    worstSouthwardPeak: number;
  };
  attrition: {
    rokUsHumanLossPct: number;
    dprkHumanLossPct: number;
    rokUsUnmannedExpendedPct: number;
    dprkMaterielLossPct: number;
  };
  shock: {
    medianSeoulIntegrity: number;
    medianGlobalSupplyShock: number;
  };
  triggers: {
    chinaInterventionPct: number;
    russiaIndirectPct: number;
    usReinforcementPct: number;
  };
  terminationBreakdown: Record<TerminationCause, number>;
}

export interface ScenarioPreset {
  id: string;
  name: string;
  shortLabel: string;
  description: string;
  params: GeopoliticalParams;
}

export interface TimelineRun {
  seed: number;
  states: SimulationState[];
  finalState: SimulationState;
}
