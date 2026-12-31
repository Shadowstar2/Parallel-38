import { clamp } from './rng';
import type { GeopoliticalParams, ScenarioPreset } from './types';

export const DEFAULT_SEED = 20261103;
export const DEFAULT_MAX_TICKS = 240; // 60 days (6h per tick)

export const PARAM_KEYS: ReadonlyArray<keyof GeopoliticalParams> = [
  'usAllianceCommitment',
  'usEscalationPosture',
  'chinaInterventionThreshold',
  'russiaDprkSupport',
  'japanLogisticsSupport',
  'rokUnmannedRatio',
  'dprkNuclearDesperation',
];

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'baseline-2026',
    name: 'Baseline 2026',
    shortLabel: 'Baseline 2026',
    description:
      'Late-2026 posture: steady USFK commitment, moderate deep-strike ROE, active Russia-DPRK munitions trade, and partial ROK unmanned integration.',
    params: {
      usAllianceCommitment: 68,
      usEscalationPosture: 48,
      chinaInterventionThreshold: 62,
      russiaDprkSupport: 52,
      japanLogisticsSupport: 65,
      rokUnmannedRatio: 45,
      dprkNuclearDesperation: 50,
    },
  },
  {
    id: 'us-strategic-restraint',
    name: 'US Strategic Restraint',
    shortLabel: 'Restraint',
    description:
      'Slower US reinforcement surge and tighter deep-strike ROE to reduce escalation risk, leaving ROK forces to shoulder longer initial attrition.',
    params: {
      usAllianceCommitment: 32,
      usEscalationPosture: 22,
      chinaInterventionThreshold: 58,
      russiaDprkSupport: 56,
      japanLogisticsSupport: 48,
      rokUnmannedRatio: 52,
      dprkNuclearDesperation: 42,
    },
  },
  {
    id: 'full-coalition-surge',
    name: 'Full Coalition Surge',
    shortLabel: 'Coalition Surge',
    description:
      'Rapid US reinforcement, maximal Japan basing/logistics, high ROK unmanned ratio, and aggressive counter-battery and deep-strike posture.',
    params: {
      usAllianceCommitment: 95,
      usEscalationPosture: 68,
      chinaInterventionThreshold: 55,
      russiaDprkSupport: 40,
      japanLogisticsSupport: 92,
      rokUnmannedRatio: 78,
      dprkNuclearDesperation: 48,
    },
  },
  {
    id: 'high-escalation-risk',
    name: 'High Escalation Risk',
    shortLabel: 'High Escalation',
    description:
      'Aggressive deep-strike doctrine collides with high DPRK nuclear desperation, strong Russian EW/munitions backing, and an earlier PRC red line.',
    params: {
      usAllianceCommitment: 78,
      usEscalationPosture: 90,
      chinaInterventionThreshold: 40,
      russiaDprkSupport: 78,
      japanLogisticsSupport: 68,
      rokUnmannedRatio: 38,
      dprkNuclearDesperation: 85,
    },
  },
];

export const DEFAULT_PARAMS: GeopoliticalParams = { ...SCENARIO_PRESETS[0].params };

const QUERY_KEY_MAP: Record<keyof GeopoliticalParams, string> = {
  usAllianceCommitment: 'usac',
  usEscalationPosture: 'usep',
  chinaInterventionThreshold: 'prc',
  russiaDprkSupport: 'rus',
  japanLogisticsSupport: 'jpn',
  rokUnmannedRatio: 'uav',
  dprkNuclearDesperation: 'nuc',
};

/**
 * Encodes scenario parameters (and optional seed) into a URL query string without leading '?'.
 */
export function encodeParamsToQuery(params: GeopoliticalParams, seed?: number): string {
  const sp = new URLSearchParams();
  for (const key of PARAM_KEYS) {
    const val = Math.round(clamp(params[key], 0, 100));
    sp.set(QUERY_KEY_MAP[key], String(val));
  }
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    sp.set('seed', String(Math.floor(Math.abs(seed)) >>> 0));
  }
  return sp.toString();
}

/**
 * Decodes scenario parameters (and optional seed) from a URL query string, falling back to defaults.
 */
export function decodeParamsFromQuery(
  query: string,
  fallback: GeopoliticalParams = DEFAULT_PARAMS
): { params: GeopoliticalParams; seed: number | null; matchedAny: boolean } {
  const cleaned = query.startsWith('?') ? query.slice(1) : query;
  const sp = new URLSearchParams(cleaned);
  const next: GeopoliticalParams = { ...fallback };
  let matchedAny = false;

  for (const key of PARAM_KEYS) {
    const raw = sp.get(QUERY_KEY_MAP[key]);
    if (raw !== null && raw.trim() !== '') {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) {
        next[key] = Math.round(clamp(parsed, 0, 100));
        matchedAny = true;
      }
    }
  }

  let seed: number | null = null;
  const rawSeed = sp.get('seed');
  if (rawSeed !== null && rawSeed.trim() !== '') {
    const parsedSeed = Number(rawSeed);
    if (Number.isFinite(parsedSeed) && parsedSeed >= 0) {
      seed = Math.floor(parsedSeed) >>> 0;
      matchedAny = true;
    }
  }

  return { params: next, seed, matchedAny };
}

export function sanitizeParams(params: GeopoliticalParams): GeopoliticalParams {
  return {
    usAllianceCommitment: clamp(params.usAllianceCommitment, 0, 100),
    usEscalationPosture: clamp(params.usEscalationPosture, 0, 100),
    chinaInterventionThreshold: clamp(params.chinaInterventionThreshold, 0, 100),
    russiaDprkSupport: clamp(params.russiaDprkSupport, 0, 100),
    japanLogisticsSupport: clamp(params.japanLogisticsSupport, 0, 100),
    rokUnmannedRatio: clamp(params.rokUnmannedRatio, 0, 100),
    dprkNuclearDesperation: clamp(params.dprkNuclearDesperation, 0, 100),
  };
}
