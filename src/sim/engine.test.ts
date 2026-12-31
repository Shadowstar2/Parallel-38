import { describe, expect, it } from 'vitest';
import { createInitialState, runMonteCarlo, runSingleTimeline, stepSimulation } from './engine';
import { decodeParamsFromQuery, DEFAULT_PARAMS, DEFAULT_SEED, encodeParamsToQuery, SCENARIO_PRESETS } from './presets';
import { mulberry32 } from './rng';
import type { ForcePool, SimulationState } from './types';

function assertValidPool(pool: ForcePool, label: string) {
  for (const [key, value] of Object.entries(pool)) {
    expect(Number.isFinite(value), `${label}.${key} must be finite`).toBe(true);
    expect(value, `${label}.${key} must be >= 0`).toBeGreaterThanOrEqual(0);
  }
}

function assertValidState(state: SimulationState, label: string) {
  expect(Number.isFinite(state.tick), `${label}.tick`).toBe(true);
  expect(state.tick).toBeGreaterThanOrEqual(0);
  expect(Number.isFinite(state.frontlineDeltaKm), `${label}.frontlineDeltaKm`).toBe(true);
  expect(state.frontlineDeltaKm).toBeGreaterThanOrEqual(-100);
  expect(state.frontlineDeltaKm).toBeLessThanOrEqual(100);
  expect(Number.isFinite(state.worstSouthwardPeakKm), `${label}.worstSouthwardPeakKm`).toBe(true);
  expect(state.worstSouthwardPeakKm).toBeGreaterThanOrEqual(-100);
  expect(state.worstSouthwardPeakKm).toBeLessThanOrEqual(0);
  expect(Number.isFinite(state.seoulIntegrity)).toBe(true);
  expect(state.seoulIntegrity).toBeGreaterThanOrEqual(0);
  expect(state.seoulIntegrity).toBeLessThanOrEqual(100);
  expect(Number.isFinite(state.dprkRegimeStability)).toBe(true);
  expect(state.dprkRegimeStability).toBeGreaterThanOrEqual(0);
  expect(state.dprkRegimeStability).toBeLessThanOrEqual(100);
  expect(Number.isFinite(state.globalSupplyShock)).toBe(true);
  expect(state.globalSupplyShock).toBeGreaterThanOrEqual(0);
  expect(state.globalSupplyShock).toBeLessThanOrEqual(100);
  assertValidPool(state.rokUs, `${label}.rokUs`);
  assertValidPool(state.dprk, `${label}.dprk`);
}

describe('Parallel 38 simulation engine', () => {
  it('produces identical results for identical seeds (strict determinism)', () => {
    const runA = runSingleTimeline(DEFAULT_PARAMS, 240, 424242);
    const runB = runSingleTimeline(DEFAULT_PARAMS, 240, 424242);
    expect(runA.finalState).toEqual(runB.finalState);
    expect(runA.states.length).toBe(runB.states.length);

    const mcA = runMonteCarlo(DEFAULT_PARAMS, 100, 240, 12345);
    const mcB = runMonteCarlo(DEFAULT_PARAMS, 100, 240, 12345);
    expect(mcA).toEqual(mcB);
  });

  it('does not mutate input state when stepping', () => {
    const initial = createInitialState(DEFAULT_PARAMS);
    const snapshot = structuredClone(initial);
    const next = stepSimulation(initial, DEFAULT_PARAMS, mulberry32(99));
    expect(initial).toEqual(snapshot);
    expect(next.tick).toBe(1);
    expect(next).not.toBe(initial);
    expect(next.rokUs).not.toBe(initial.rokUs);
    expect(next.dprk).not.toBe(initial.dprk);
  });

  it('maintains zero NaN and zero negatives across 240 ticks on all presets', () => {
    for (const preset of SCENARIO_PRESETS) {
      const timeline = runSingleTimeline(preset.params, 240, DEFAULT_SEED);
      expect(timeline.states.length).toBeGreaterThan(1);
      for (const s of timeline.states) {
        assertValidState(s, `${preset.id}@t${s.tick}`);
      }
      // Also force a full 240-tick step run with edge params
      const extremeRng = mulberry32(777);
      let st = createInitialState(preset.params);
      for (let t = 0; t < 240; t++) {
        st = stepSimulation(st, preset.params, extremeRng);
        assertValidState(st, `${preset.id}-step@t${t}`);
      }
    }
  });

  it('triggers PRC intervention when stability drops below (100 - chinaInterventionThreshold)', () => {
    const params = {
      ...SCENARIO_PRESETS[3].params,
      chinaInterventionThreshold: 20, // PRC enters when stability < 80
    };
    const timeline = runSingleTimeline(params, 240, DEFAULT_SEED);
    const enteredIdx = timeline.states.findIndex((s) => s.chinaEntered);
    expect(enteredIdx).toBeGreaterThan(0);
    // Prior tick should have stability >= 80
    expect(timeline.states[enteredIdx - 1].dprkRegimeStability).toBeGreaterThanOrEqual(80);
  });

  it('differentiates High Escalation Risk from US Strategic Restraint', () => {
    const restraint = runMonteCarlo(SCENARIO_PRESETS[1].params, 200, 240, DEFAULT_SEED);
    const highRisk = runMonteCarlo(SCENARIO_PRESETS[3].params, 200, 240, DEFAULT_SEED);
    const restraintL2Plus = restraint.escalationDistribution.L2 + restraint.escalationDistribution.L3 + restraint.escalationDistribution.L4;
    const highRiskL2Plus = highRisk.escalationDistribution.L2 + highRisk.escalationDistribution.L3 + highRisk.escalationDistribution.L4;
    expect(highRiskL2Plus).toBeGreaterThan(restraintL2Plus);
  });

  it('round-trips URL query parameters accurately', () => {
    const custom = {
      usAllianceCommitment: 81,
      usEscalationPosture: 34,
      chinaInterventionThreshold: 72,
      russiaDprkSupport: 19,
      japanLogisticsSupport: 88,
      rokUnmannedRatio: 64,
      dprkNuclearDesperation: 77,
    };
    const query = encodeParamsToQuery(custom, 991122);
    const decoded = decodeParamsFromQuery(query);
    expect(decoded.matchedAny).toBe(true);
    expect(decoded.params).toEqual(custom);
    expect(decoded.seed).toBe(991122);
  });

  it('completes 500 Monte Carlo runs in under 250ms', () => {
    const start = performance.now();
    const summary = runMonteCarlo(DEFAULT_PARAMS, 500, 240, DEFAULT_SEED);
    const elapsed = performance.now() - start;

    expect(summary.runs).toBe(500);
    expect(
      summary.escalationDistribution.L0 +
        summary.escalationDistribution.L1 +
        summary.escalationDistribution.L2 +
        summary.escalationDistribution.L3 +
        summary.escalationDistribution.L4
    ).toBeCloseTo(100, 5);
    expect(elapsed).toBeLessThan(250);
  });
});
