# PARALLEL 38

Client-side Korean Peninsula conflict & escalation simulation (late-2026 baseline) built with React, Vite, TypeScript, Tailwind CSS, Recharts, lucide-react, and Vitest. Designed to deploy as a static Cloudflare Pages bundle with zero backend.

## Architecture

- **`src/sim/`** — Pure, deterministic simulation engine with zero React/DOM imports:
  - `rng.ts`: Mulberry32 PRNG, seed derivation, numeric clamping, and percentile helpers.
  - `types.ts`: Domain types for geopolitical parameters, force pools, escalation levels, timeline states, and Monte Carlo summaries.
  - `engine.ts`: Pure state transitions (`createInitialState`, `stepSimulation`, `runSingleTimeline`, `runMonteCarlo`) modeling the 72-hour artillery/missile barrage, air contest, damped Lanchester attrition with unmanned offloading, logistics/EW effects, PRC buffer intervention, and nuclear escalation thresholds.
  - `presets.ts`: Four baseline scenarios and URL query encode/decode helpers (`encodeParamsToQuery`, `decodeParamsFromQuery`).
  - `engine.test.ts`: Determinism, purity, numeric safety across all presets, intervention triggers, and 500-run Monte Carlo speed checks.
- **`src/components/`** — Dark-mode tactical dashboard UI (`Header`, `Sidebar`, `KpiCards`, `DistributionCharts`, `TimelineExplorer`, `EventLog`).

## Scripts

```bash
npm run dev      # Start local Vite dev server
npm test         # Run Vitest unit tests
npm run build    # Type-check and build static dist/ bundle
npm run preview  # Preview production build locally
```

## Cloudflare Pages Deployment

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Framework preset:** Vite

## Disclaimer

Parallel 38 is an abstract educational simulation using stylized Lanchester and threshold equations. All force pools, probabilities, and outcomes are illustrative approximations and do not reflect classified data, official assessments, or predictive forecasts.
