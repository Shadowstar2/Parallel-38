import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DistributionCharts } from './components/DistributionCharts';
import { EventLog } from './components/EventLog';
import { Header } from './components/Header';
import { KpiCards } from './components/KpiCards';
import { ManualModal } from './components/ManualModal';
import { PeninsulaMap } from './components/PeninsulaMap';
import { SensitivityPanel } from './components/SensitivityPanel';
import { Sidebar } from './components/Sidebar';
import { TimelineExplorer } from './components/TimelineExplorer';
import {
  runMonteCarlo,
  runSensitivityAnalysis,
  runSingleTimeline,
  type SensitivityMetric,
} from './sim/engine';
import {
  decodeParamsFromQuery,
  DEFAULT_MAX_TICKS,
  DEFAULT_PARAMS,
  DEFAULT_SEED,
  encodeParamsToQuery,
  PARAM_KEYS,
  SCENARIO_PRESETS,
} from './sim/presets';
import type { GeopoliticalParams, MonteCarloSummary, ScenarioPreset } from './sim/types';

const MONTE_CARLO_RUNS = 1000;
const SENSITIVITY_RUNS_PER_TEST = 150;

function findMatchingPresetId(params: GeopoliticalParams): string | null {
  for (const preset of SCENARIO_PRESETS) {
    const matches = PARAM_KEYS.every((k) => Math.round(preset.params[k]) === Math.round(params[k]));
    if (matches) return preset.id;
  }
  return null;
}

function getInitialConfig(): { params: GeopoliticalParams; seed: number } {
  if (typeof window === 'undefined') {
    return { params: { ...DEFAULT_PARAMS }, seed: DEFAULT_SEED };
  }
  const decoded = decodeParamsFromQuery(window.location.search, DEFAULT_PARAMS);
  return {
    params: decoded.params,
    seed: decoded.seed ?? DEFAULT_SEED,
  };
}

export const App: React.FC = () => {
  const initialConfig = useMemo(() => getInitialConfig(), []);
  const [params, setParams] = useState<GeopoliticalParams>(initialConfig.params);
  const [seed, setSeed] = useState<number>(initialConfig.seed);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [sensitivityMetric, setSensitivityMetric] = useState<SensitivityMetric>('duration');

  const [mcConfig, setMcConfig] = useState<{ params: GeopoliticalParams; seed: number }>({
    params: initialConfig.params,
    seed: initialConfig.seed,
  });

  const [mcResult, setMcResult] = useState<{
    summary: MonteCarloSummary;
    elapsedMs: number;
  }>(() => {
    const t0 = performance.now();
    const summary = runMonteCarlo(
      initialConfig.params,
      MONTE_CARLO_RUNS,
      DEFAULT_MAX_TICKS,
      initialConfig.seed
    );
    return { summary, elapsedMs: performance.now() - t0 };
  });

  const [mcStale, setMcStale] = useState<boolean>(false);
  const [isRunningMc, setIsRunningMc] = useState<boolean>(false);

  // Sensitivity tornado chart updates when ensemble runs or metric toggle changes
  const sensitivityRows = useMemo(
    () =>
      runSensitivityAnalysis(
        mcConfig.params,
        sensitivityMetric,
        SENSITIVITY_RUNS_PER_TEST,
        DEFAULT_MAX_TICKS,
        mcConfig.seed
      ),
    [mcConfig, sensitivityMetric]
  );

  // Single deterministic timeline updates immediately when sliders or seed change
  const timeline = useMemo(
    () => runSingleTimeline(params, DEFAULT_MAX_TICKS, seed),
    [params, seed]
  );

  // Keep scrubbed tick in bounds when timeline length changes
  const clampedIndex = Math.min(selectedIndex, Math.max(0, timeline.states.length - 1));
  const currentState = timeline.states[clampedIndex];

  // Auto-advance playback when playing
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setSelectedIndex((prev) => {
        if (prev + 1 >= timeline.states.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 90);
    return () => window.clearInterval(timer);
  }, [isPlaying, timeline.states.length]);

  const executeMonteCarlo = useCallback((nextParams: GeopoliticalParams, nextSeed: number) => {
    setIsRunningMc(true);
    window.setTimeout(() => {
      const t0 = performance.now();
      const summary = runMonteCarlo(nextParams, MONTE_CARLO_RUNS, DEFAULT_MAX_TICKS, nextSeed);
      setMcResult({ summary, elapsedMs: performance.now() - t0 });
      setMcConfig({ params: nextParams, seed: nextSeed });
      setMcStale(false);
      setIsRunningMc(false);
    }, 0);
  }, []);

  const handleChangeParam = useCallback((key: keyof GeopoliticalParams, value: number) => {
    setParams((prev) => ({ ...prev, [key]: value }));
    setMcStale(true);
  }, []);

  const handleChangeSeed = useCallback((nextSeed: number) => {
    setSeed(nextSeed);
    setSelectedIndex(0);
    setIsPlaying(false);
    setMcStale(true);
  }, []);

  const handleRandomizeSeed = useCallback(() => {
    const nextSeed = Math.floor(Math.random() * 0x7fffffff);
    handleChangeSeed(nextSeed);
  }, [handleChangeSeed]);

  const handleSelectPreset = useCallback(
    (preset: ScenarioPreset) => {
      const nextParams = { ...preset.params };
      setParams(nextParams);
      setSelectedIndex(0);
      setIsPlaying(false);
      executeMonteCarlo(nextParams, seed);
    },
    [executeMonteCarlo, seed]
  );

  const handleRunMonteCarlo = useCallback(() => {
    executeMonteCarlo(params, seed);
  }, [executeMonteCarlo, params, seed]);

  const handleReset = useCallback(() => {
    const nextParams = { ...DEFAULT_PARAMS };
    setParams(nextParams);
    setSeed(DEFAULT_SEED);
    setSelectedIndex(0);
    setIsPlaying(false);
    executeMonteCarlo(nextParams, DEFAULT_SEED);
    if (typeof window !== 'undefined' && window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [executeMonteCarlo]);

  const handleCopyLink = useCallback(async () => {
    const query = encodeParamsToQuery(params, seed);
    const url = `${window.location.origin}${window.location.pathname}?${query}`;
    try {
      if (window.history.replaceState) {
        window.history.replaceState(null, '', `?${query}`);
      }
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback copy for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
  }, [params, seed]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && clampedIndex >= timeline.states.length - 1) {
        setSelectedIndex(0);
      }
      return !prev;
    });
  }, [clampedIndex, timeline.states.length]);

  const activePresetId = findMatchingPresetId(params);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      <Header
        activePresetId={activePresetId}
        isRunningMc={isRunningMc}
        mcStale={mcStale}
        runs={MONTE_CARLO_RUNS}
        onSelectPreset={handleSelectPreset}
        onRunMonteCarlo={handleRunMonteCarlo}
        onCopyLink={handleCopyLink}
        onReset={handleReset}
        onOpenGuide={() => setIsGuideOpen(true)}
      />

      <div className="mx-auto flex w-full max-w-[1680px] flex-1 flex-col lg:flex-row">
        <Sidebar
          params={params}
          seed={seed}
          mcStale={mcStale}
          lastComputeMs={mcResult.elapsedMs}
          onChangeParam={handleChangeParam}
          onChangeSeed={handleChangeSeed}
          onRandomizeSeed={handleRandomizeSeed}
        />

        <main className="flex-1 space-y-4 p-4">
          {mcStale && (
            <div className="flex items-center justify-between rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-mono text-[11px] text-amber-200">
              <span>
                Parameters or seed modified — single timeline updated live. Click{' '}
                <strong>Run Monte Carlo (1,000x)</strong> to refresh ensemble statistics.
              </span>
              <button
                type="button"
                onClick={handleRunMonteCarlo}
                className="ml-3 shrink-0 rounded border border-amber-400/60 bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
              >
                Refresh Now
              </button>
            </div>
          )}

          <KpiCards summary={mcResult.summary} mcStale={mcStale} />

          <DistributionCharts summary={mcResult.summary} mcStale={mcStale} />

          <SensitivityPanel
            rows={sensitivityRows}
            metric={sensitivityMetric}
            onChangeMetric={setSensitivityMetric}
            runsPerTest={SENSITIVITY_RUNS_PER_TEST}
            mcStale={mcStale}
          />

          <TimelineExplorer
            states={timeline.states}
            selectedIndex={clampedIndex}
            isPlaying={isPlaying}
            onSelectIndex={(idx) => {
              setIsPlaying(false);
              setSelectedIndex(idx);
            }}
            onTogglePlay={handleTogglePlay}
            mapPanel={
              <PeninsulaMap
                state={currentState}
                params={params}
                worstSouthwardPeakKm={currentState.worstSouthwardPeakKm}
              />
            }
          />

          <EventLog
            events={timeline.finalState.events}
            currentTick={currentState.tick}
            onSelectTick={(tick) => {
              const targetIdx = timeline.states.findIndex((s) => s.tick === tick);
              setIsPlaying(false);
              setSelectedIndex(
                targetIdx >= 0
                  ? targetIdx
                  : Math.min(Math.max(0, tick), Math.max(0, timeline.states.length - 1))
              );
            }}
          />

          <footer className="border-t border-zinc-800/80 pt-3 pb-2 text-center font-mono text-[10px] leading-relaxed text-zinc-500">
            Disclaimer: Parallel 38 is an abstract, open-source educational conflict simulation using
            stylized Lanchester and threshold equations (late-2026 baseline). All force pools,
            probabilities, and outcomes are illustrative modeling approximations and do not reflect
            classified data, official assessments, or predictive forecasts. Runs 100% client-side.
          </footer>
        </main>
      </div>

      <ManualModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </div>
  );
};

export default App;
