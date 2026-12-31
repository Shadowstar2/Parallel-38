/**
 * Deterministic 32-bit PRNG (Mulberry32) and pure numeric helpers.
 * No React or external dependencies.
 */

export type RngFn = () => number;

/**
 * Returns a deterministic pseudo-random generator yielding floats in [0, 1).
 */
export function mulberry32(seed: number): RngFn {
  let state = seed >>> 0;
  return function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Mixes a base seed with a run index to produce a stable per-run seed.
 */
export function deriveSeed(baseSeed: number, runIndex: number): number {
  let h = (baseSeed ^ Math.imul(runIndex + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Uniform random float in [min, max).
 */
export function randRange(rng: RngFn, min: number, max: number): number {
  return min + (max - min) * rng();
}

/**
 * Clamps a numeric value to [min, max], guarding against NaN/Infinity.
 */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Ensures a value is a non-negative finite number.
 */
export function nonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

/**
 * Computes a linear-interpolated percentile (p in [0, 1]) from a numeric array.
 */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const clampedP = clamp(p, 0, 1);
  const idx = clampedP * (sorted.length - 1);
  const lower = Math.floor(idx);
  const upper = Math.ceil(idx);
  if (lower === upper) return sorted[lower];
  const weight = idx - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}
