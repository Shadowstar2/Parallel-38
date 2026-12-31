import React, { useState } from 'react';
import { Check, HelpCircle, Link2, Play, RotateCcw, Crosshair } from 'lucide-react';
import { SCENARIO_PRESETS } from '../sim/presets';
import type { ScenarioPreset } from '../sim/types';

interface HeaderProps {
  activePresetId: string | null;
  isRunningMc: boolean;
  mcStale: boolean;
  runs: number;
  onSelectPreset: (preset: ScenarioPreset) => void;
  onRunMonteCarlo: () => void;
  onCopyLink: () => Promise<void> | void;
  onReset: () => void;
  onOpenGuide: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activePresetId,
  isRunningMc,
  mcStale,
  runs,
  onSelectPreset,
  onRunMonteCarlo,
  onCopyLink,
  onReset,
  onOpenGuide,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await onCopyLink();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1680px] flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Title & Baseline Badge */}
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded border border-amber-500/40 bg-amber-500/10 text-amber-400">
            <Crosshair className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-mono text-base font-bold tracking-[0.18em] text-zinc-100">
                PARALLEL 38
              </h1>
              <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                Late-2026 Baseline
              </span>
            </div>
            <p className="text-[11px] text-zinc-500">
              Client-side Korean Peninsula conflict &amp; escalation simulator
            </p>
          </div>
        </div>

        {/* Preset Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          {SCENARIO_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                title={preset.description}
                className={`rounded border px-2.5 py-1.5 font-mono text-[11px] transition-colors cursor-pointer ${
                  active
                    ? 'border-amber-500/70 bg-amber-500/15 text-amber-300'
                    : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Primary Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRunMonteCarlo}
            disabled={isRunningMc}
            className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
              mcStale
                ? 'border-amber-400 bg-amber-500 text-zinc-950 hover:bg-amber-400'
                : 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
            }`}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {isRunningMc
              ? 'Running...'
              : `Run Monte Carlo (${runs.toLocaleString()}x)`}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono text-[11px] text-zinc-300 transition-colors hover:border-cyan-500/50 hover:text-cyan-300 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-300">Link Copied</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" />
                <span>Copy Scenario Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded border border-zinc-800 bg-zinc-900/70 px-2.5 py-1.5 font-mono text-[11px] text-zinc-400 transition-colors hover:border-zinc-600 hover:text-zinc-200 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono text-[11px] text-amber-300 transition-colors hover:border-amber-500/60 hover:bg-amber-500/10 cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Guide</span>
          </button>
        </div>
      </div>
    </header>
  );
};
