import React from 'react';
import { Dices, SlidersHorizontal } from 'lucide-react';
import type { GeopoliticalParams } from '../sim/types';

interface ParamMeta {
  key: keyof GeopoliticalParams;
  label: string;
  hint: string;
  accentClass: string;
}

const PARAM_CONFIG: ParamMeta[] = [
  {
    key: 'usAllianceCommitment',
    label: 'US Alliance Commitment',
    hint: 'Shortens reinforcement arrival delay and raises air sortie rate.',
    accentClass: 'text-cyan-400',
  },
  {
    key: 'usEscalationPosture',
    label: 'US Escalation Posture',
    hint: 'Deep-strike ROE & leadership targeting; speeds collapse but raises risk.',
    accentClass: 'text-amber-400',
  },
  {
    key: 'chinaInterventionThreshold',
    label: 'China Intervention Threshold',
    hint: '% DPRK collapse before PRC buffer entry (higher = later entry).',
    accentClass: 'text-red-400',
  },
  {
    key: 'russiaDprkSupport',
    label: 'Russia–DPRK Support',
    hint: 'Munitions, fuel, and EW jamming backing DPRK staying power.',
    accentClass: 'text-red-400',
  },
  {
    key: 'japanLogisticsSupport',
    label: 'Japan Logistics Support',
    hint: 'Rear basing, missile defense integration, and munitions resupply.',
    accentClass: 'text-cyan-400',
  },
  {
    key: 'rokUnmannedRatio',
    label: 'ROK Unmanned Ratio',
    hint: 'Shifts coalition combat attrition from manned units to drone pool.',
    accentClass: 'text-emerald-400',
  },
  {
    key: 'dprkNuclearDesperation',
    label: 'DPRK Nuclear Desperation',
    hint: 'Raises stability threshold triggering L2–L4 nuclear escalation.',
    accentClass: 'text-amber-400',
  },
];

interface SidebarProps {
  params: GeopoliticalParams;
  seed: number;
  mcStale: boolean;
  lastComputeMs: number | null;
  onChangeParam: (key: keyof GeopoliticalParams, value: number) => void;
  onChangeSeed: (seed: number) => void;
  onRandomizeSeed: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  params,
  seed,
  mcStale,
  lastComputeMs,
  onChangeParam,
  onChangeSeed,
  onRandomizeSeed,
}) => {
  return (
    <aside className="w-full shrink-0 border-b border-zinc-800 bg-zinc-950 p-4 lg:w-80 lg:border-b-0 lg:border-r">
      <div className="mb-4 flex items-center justify-between border-b border-zinc-800 pb-2.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-zinc-300">
            Parameters
          </h2>
        </div>
        <span className="font-mono text-[10px] text-zinc-500">SCALE 0–100</span>
      </div>

      <div className="space-y-4">
        {PARAM_CONFIG.map(({ key, label, hint, accentClass }) => {
          const val = Math.round(params[key]);
          return (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`param-${key}`}
                  className="text-xs font-medium text-zinc-200"
                >
                  {label}
                </label>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${accentClass}`}
                >
                  {val}
                </span>
              </div>
              <input
                id={`param-${key}`}
                type="range"
                min={0}
                max={100}
                step={1}
                value={val}
                onChange={(e) => onChangeParam(key, Number(e.target.value))}
                className="tactical-slider"
                style={{
                  background: `linear-gradient(to right, #f59e0b 0%, #f59e0b ${val}%, #27272a ${val}%, #27272a 100%)`,
                }}
              />
              <p className="text-[11px] leading-snug text-zinc-500">{hint}</p>
            </div>
          );
        })}
      </div>

      {/* Deterministic Seed Input */}
      <div className="mt-6 border-t border-zinc-800 pt-4">
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="sim-seed-input"
            className="font-mono text-[11px] uppercase tracking-wider text-zinc-400"
          >
            PRNG Seed (Mulberry32)
          </label>
          <span className="font-mono text-[10px] text-zinc-500">OPTIONAL</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            id="sim-seed-input"
            type="number"
            min={0}
            step={1}
            value={seed}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              if (Number.isFinite(parsed) && parsed >= 0) {
                onChangeSeed(Math.floor(parsed) >>> 0);
              }
            }}
            className="w-full rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 font-mono text-xs text-zinc-100 tabular-nums focus:border-amber-500/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={onRandomizeSeed}
            title="Generate random seed"
            className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded border border-zinc-800 bg-zinc-900 text-zinc-400 transition-colors hover:border-amber-500/50 hover:text-amber-300 cursor-pointer"
          >
            <Dices className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Status Box */}
      <div className="mt-5 rounded border border-zinc-800/90 bg-zinc-900/40 p-3 font-mono text-[11px]">
        <div className="flex items-center justify-between text-zinc-400">
          <span>Engine State</span>
          <span className={mcStale ? 'text-amber-400' : 'text-emerald-400'}>
            {mcStale ? 'TIMELINE LIVE / MC STALE' : 'SYNCHRONIZED'}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-zinc-500">
          <span>Tick Resolution</span>
          <span className="tabular-nums text-zinc-300">6h (4/day)</span>
        </div>
        <div className="mt-1 flex items-center justify-between text-zinc-500">
          <span>Horizon Cap</span>
          <span className="tabular-nums text-zinc-300">240 ticks (60d)</span>
        </div>
        {lastComputeMs !== null && (
          <div className="mt-1 flex items-center justify-between text-zinc-500">
            <span>Last Ensemble</span>
            <span className="tabular-nums text-zinc-300">
              {lastComputeMs.toFixed(0)} ms
            </span>
          </div>
        )}
        <div className="mt-2 border-t border-zinc-800 pt-2 text-[10px] leading-relaxed text-zinc-500">
          PRC buffer triggers when DPRK stability falls below{' '}
          <span className="tabular-nums text-red-400">
            {Math.round(100 - params.chinaInterventionThreshold)}%
          </span>
          .
        </div>
      </div>
    </aside>
  );
};
