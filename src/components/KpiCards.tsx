import React from 'react';
import { Clock, Flame, MapPin, ShieldAlert } from 'lucide-react';
import type { MonteCarloSummary } from '../sim/types';

interface KpiCardsProps {
  summary: MonteCarloSummary;
  mcStale: boolean;
}

const LEVEL_STYLES = [
  { key: 'L0', label: 'L0', cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' },
  { key: 'L1', label: 'L1', cls: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300' },
  { key: 'L2', label: 'L2', cls: 'border-amber-500/40 bg-amber-500/10 text-amber-300' },
  { key: 'L3', label: 'L3', cls: 'border-orange-500/40 bg-orange-500/10 text-orange-300' },
  { key: 'L4', label: 'L4', cls: 'border-red-500/40 bg-red-500/10 text-red-300' },
] as const;

function formatSignedKm(km: number): string {
  const sign = km > 0 ? '+' : '';
  const dir = km > 0.2 ? 'N' : km < -0.2 ? 'S' : 'MDL';
  return `${sign}${km.toFixed(1)} km ${dir}`;
}

export const KpiCards: React.FC<KpiCardsProps> = ({ summary, mcStale }) => {
  const { durationDays, escalationDistribution, frontlineDeltaKm, attrition, shock } = summary;
  const staleClass = mcStale ? 'opacity-75' : 'opacity-100';

  const seoulColor =
    shock.medianSeoulIntegrity >= 70
      ? 'text-emerald-400'
      : shock.medianSeoulIntegrity >= 45
        ? 'text-amber-400'
        : 'text-red-400';

  return (
    <section
      className={`grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 transition-opacity ${staleClass}`}
    >
      {/* 1. Duration */}
      <div className="rounded border border-zinc-800 bg-zinc-900/50 p-3.5">
        <div className="flex items-center justify-between text-zinc-400">
          <span className="font-mono text-[10px] uppercase tracking-wider">
            Duration (P50 / P90)
          </span>
          <Clock className="h-3.5 w-3.5 text-cyan-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
          <span className="text-2xl font-bold text-zinc-100">
            {durationDays.median.toFixed(1)}d
          </span>
          <span className="text-sm text-zinc-500">
            / {durationDays.p90.toFixed(1)}d
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-zinc-800/80 pt-2 font-mono text-[11px]">
          <span className="text-zinc-500">Under 14 days</span>
          <span className="tabular-nums text-cyan-400">
            {durationDays.pctUnder14Days.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* 2. Escalation Ceiling */}
      <div
        className="rounded border border-zinc-800 bg-zinc-900/50 p-3.5"
        title="L0–L4 = Escalation Levels (0 Conventional → 4 Strategic Nuclear)"
      >
        <div className="flex items-center justify-between text-zinc-400">
          <span className="font-mono text-[10px] uppercase tracking-wider">
            Escalation Ceiling
          </span>
          <Flame className="h-3.5 w-3.5 text-amber-400" />
        </div>
        <div className="mt-0.5 font-mono text-[9px] text-zinc-500">
          L0–L4 = Levels (0 Conventional → 4 Strategic)
        </div>
        <div className="mt-1.5 grid grid-cols-5 gap-1">
          {LEVEL_STYLES.map(({ key, label, cls }) => {
            const pct = escalationDistribution[key];
            return (
              <div
                key={key}
                title="L0–L4 = Escalation Levels (0 Conventional → 4 Strategic Nuclear)"
                className={`rounded border px-1 py-1 text-center font-mono ${cls}`}
              >
                <div className="text-[9px] opacity-80">{label}</div>
                <div className="text-[11px] font-semibold tabular-nums">
                  {Math.round(pct)}%
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-zinc-800/80 pt-2 font-mono text-[11px]">
          <span className="text-zinc-500">Median day to L2+</span>
          <span className="tabular-nums text-amber-400">
            {escalationDistribution.medianDayToL2Plus !== null
              ? `Day ${escalationDistribution.medianDayToL2Plus.toFixed(1)}`
              : 'N/A'}
          </span>
        </div>
      </div>

      {/* 3. Frontline Delta */}
      <div className="rounded border border-zinc-800 bg-zinc-900/50 p-3.5">
        <div className="flex items-center justify-between text-zinc-400">
          <span className="font-mono text-[10px] uppercase tracking-wider">
            Frontline Delta (MDL = 0)
          </span>
          <MapPin className="h-3.5 w-3.5 text-emerald-400" />
        </div>
        <div className="mt-2 font-mono tabular-nums">
          <span
            className={`text-2xl font-bold ${
              frontlineDeltaKm.medianAtEnd >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {formatSignedKm(frontlineDeltaKm.medianAtEnd)}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-zinc-800/80 pt-2 font-mono text-[11px]">
          <span className="text-zinc-500">Worst south peak (P10)</span>
          <span className="tabular-nums text-red-400">
            {frontlineDeltaKm.worstSouthwardPeak.toFixed(1)} km
          </span>
        </div>
      </div>

      {/* 4. Attrition & Seoul Integrity */}
      <div className="rounded border border-zinc-800 bg-zinc-900/50 p-3.5">
        <div className="flex items-center justify-between text-zinc-400">
          <span className="font-mono text-[10px] uppercase tracking-wider">
            Attrition &amp; Seoul Integrity
          </span>
          <ShieldAlert className="h-3.5 w-3.5 text-red-400" />
        </div>
        <div className="mt-2 flex items-baseline justify-between font-mono tabular-nums">
          <div>
            <span className={`text-2xl font-bold ${seoulColor}`}>
              {shock.medianSeoulIntegrity.toFixed(1)}%
            </span>
            <span className="ml-1 text-[10px] text-zinc-500">Seoul</span>
          </div>
          <div className="text-right">
            <span className="text-sm font-semibold text-amber-400">
              {shock.medianGlobalSupplyShock.toFixed(0)}
            </span>
            <span className="ml-1 text-[10px] text-zinc-500">Shock</span>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-0.5 border-t border-zinc-800/80 pt-2 font-mono text-[10px] tabular-nums">
          <span className="text-zinc-500">
            ROK/US Loss:{' '}
            <span className="text-cyan-400">{attrition.rokUsHumanLossPct.toFixed(1)}%</span>
          </span>
          <span className="text-right text-zinc-500">
            DPRK Loss:{' '}
            <span className="text-red-400">{attrition.dprkHumanLossPct.toFixed(1)}%</span>
          </span>
          <span className="text-zinc-500">
            UAV Exp:{' '}
            <span className="text-emerald-400">{attrition.rokUsUnmannedExpendedPct.toFixed(0)}%</span>
          </span>
          <span className="text-right text-zinc-500">
            DPRK Mat:{' '}
            <span className="text-amber-400">{attrition.dprkMaterielLossPct.toFixed(0)}%</span>
          </span>
        </div>
      </div>
    </section>
  );
};
