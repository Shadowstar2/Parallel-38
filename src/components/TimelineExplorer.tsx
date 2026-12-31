import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Pause, Play } from 'lucide-react';
import { BASE_DPRK_FORCES, BASE_ROK_US_FORCES, TICKS_PER_DAY } from '../sim/engine';
import type { EscalationLevel, SimulationPhase, SimulationState } from '../sim/types';

interface TimelineExplorerProps {
  states: SimulationState[];
  selectedIndex: number;
  isPlaying: boolean;
  onSelectIndex: (idx: number) => void;
  onTogglePlay: () => void;
  mapPanel?: React.ReactNode;
}

const PHASE_BADGE: Record<SimulationPhase, string> = {
  INITIAL_BARRAGE: 'border-red-500/40 bg-red-500/10 text-red-300',
  AIR_CONTEST: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
  GROUND_ATTRITION: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  STALEMATE: 'border-zinc-600 bg-zinc-800/70 text-zinc-300',
  ESCALATION_CRISIS: 'border-orange-500/60 bg-orange-500/15 text-orange-300',
  TERMINATED: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
};

const ESC_LABELS: Record<EscalationLevel, { text: string; cls: string }> = {
  0: { text: 'L0 CONV', cls: 'border-emerald-500/40 text-emerald-300' },
  1: { text: 'L1 DEEP', cls: 'border-cyan-500/40 text-cyan-300' },
  2: { text: 'L2 SIGNAL', cls: 'border-amber-500/40 text-amber-300' },
  3: { text: 'L3 TAC-NUK', cls: 'border-orange-500/50 text-orange-300' },
  4: { text: 'L4 STRAT', cls: 'border-red-500/60 text-red-300' },
};

const ChartTooltip: React.FC<{
  active?: boolean;
  label?: number | string;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
}> = ({ active, label, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded border border-zinc-700 bg-zinc-950/95 px-2.5 py-1.5 font-mono text-[10px] shadow-lg">
      <div className="mb-1 border-b border-zinc-800 pb-0.5 text-zinc-400">
        Day {Number(label).toFixed(2)}
      </div>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-3">
          <span style={{ color: entry.color }}>{entry.name}</span>
          <span className="font-semibold tabular-nums text-zinc-100">
            {(entry.value ?? 0).toFixed(1)}
          </span>
        </div>
      ))}
    </div>
  );
};

export const TimelineExplorer: React.FC<TimelineExplorerProps> = ({
  states,
  selectedIndex,
  isPlaying,
  onSelectIndex,
  onTogglePlay,
  mapPanel,
}) => {
  const safeIdx = Math.min(Math.max(0, selectedIndex), Math.max(0, states.length - 1));
  const current = states[safeIdx];
  const initialUav = Math.max(1, states[0]?.rokUs.unmanned ?? BASE_ROK_US_FORCES.unmanned);
  const currentDay = Number((current.tick / TICKS_PER_DAY).toFixed(2));
  const maxDay = Number(((states[states.length - 1]?.tick ?? 0) / TICKS_PER_DAY).toFixed(2));

  const chartData = useMemo(
    () =>
      states.map((s) => ({
        day: Number((s.tick / TICKS_PER_DAY).toFixed(2)),
        rokForcePct: Number(((s.rokUs.manpower / BASE_ROK_US_FORCES.manpower) * 100).toFixed(1)),
        dprkForcePct: Number(((s.dprk.manpower / BASE_DPRK_FORCES.manpower) * 100).toFixed(1)),
        rokUavPct: Number(Math.min(140, (s.rokUs.unmanned / initialUav) * 100).toFixed(1)),
        rokMunitions: Number(Math.min(130, s.rokUs.munitions).toFixed(1)),
        seoulIntegrity: Number(s.seoulIntegrity.toFixed(1)),
        dprkStability: Number(s.dprkRegimeStability.toFixed(1)),
        supplyShock: Number(s.globalSupplyShock.toFixed(1)),
      })),
    [states, initialUav]
  );

  // Frontline axis: -100 km -> 0%, 0 km -> 50%, +100 km -> 100%
  const frontlinePct = Math.max(0, Math.min(100, ((current.frontlineDeltaKm + 100) / 200) * 100));
  const worstPct = Math.max(0, Math.min(100, ((current.worstSouthwardPeakKm + 100) / 200) * 100));
  const escBadge = ESC_LABELS[current.escalationLevel];

  return (
    <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
      {/* Header + Scrubber */}
      <div className="flex flex-col gap-3 border-b border-zinc-800 pb-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-200">
            Timeline Explorer (Single Deterministic Run)
          </h3>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Scrub 6-hour ticks from Day 0 to Day {maxDay.toFixed(1)} to inspect frontline movement and force decay.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span className="rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 tabular-nums text-zinc-200">
            Day {currentDay.toFixed(2)} (T{current.tick})
          </span>
          <span className={`rounded border px-2 py-0.5 text-[10px] ${PHASE_BADGE[current.phase]}`}>
            {current.phase.replace(/_/g, ' ')}
          </span>
          <span className={`rounded border bg-zinc-950 px-2 py-0.5 text-[10px] ${escBadge.cls}`}>
            {escBadge.text}
          </span>
        </div>
      </div>

      {/* Playback & Slider */}
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={onTogglePlay}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-zinc-700 bg-zinc-950 text-amber-400 transition-colors hover:border-amber-500/60 cursor-pointer"
          title={isPlaying ? 'Pause playback' : 'Play timeline'}
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
        </button>
        <span className="font-mono text-[10px] tabular-nums text-zinc-500">D0</span>
        <input
          type="range"
          min={0}
          max={Math.max(0, states.length - 1)}
          step={1}
          value={safeIdx}
          onChange={(e) => onSelectIndex(Number(e.target.value))}
          className="tactical-slider flex-1"
          style={{
            background: `linear-gradient(to right, #06b6d4 0%, #06b6d4 ${
              states.length > 1 ? (safeIdx / (states.length - 1)) * 100 : 0
            }%, #27272a ${
              states.length > 1 ? (safeIdx / (states.length - 1)) * 100 : 0
            }%, #27272a 100%)`,
          }}
        />
        <span className="font-mono text-[10px] tabular-nums text-zinc-500">
          D{Math.ceil(maxDay)}
        </span>
      </div>

      {/* Frontline Marker (-100 km South to +100 km North) */}
      <div className="mt-4 rounded border border-zinc-800/80 bg-zinc-950/80 p-3">
        <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-zinc-400">
          <span>-100 km (SOUTH / SEOUL AXIS)</span>
          <span className="text-zinc-200">
            FLOT:{' '}
            <strong
              className={`tabular-nums ${
                current.frontlineDeltaKm >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {current.frontlineDeltaKm > 0 ? '+' : ''}
              {current.frontlineDeltaKm.toFixed(1)} km
            </strong>
          </span>
          <span>+100 km (NORTH / PYONGYANG AXIS)</span>
        </div>

        <div className="relative h-5 w-full rounded bg-zinc-900">
          {/* South & North shaded bands */}
          <div className="absolute inset-y-0 left-0 w-1/2 rounded-l bg-red-500/10" />
          <div className="absolute inset-y-0 right-0 w-1/2 rounded-r bg-emerald-500/10" />

          {/* MDL Center Line */}
          <div
            className="absolute inset-y-0 w-px bg-zinc-500"
            style={{ left: '50%' }}
            title="MDL (0 km)"
          />

          {/* Worst Southward Peak Marker */}
          {current.worstSouthwardPeakKm < 0 && (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-red-500/70"
              style={{ left: `${worstPct}%` }}
              title={`Worst southward peak: ${current.worstSouthwardPeakKm.toFixed(1)} km`}
            />
          )}

          {/* Active Frontline Marker */}
          <div
            className="absolute top-1/2 h-4 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-amber-200 bg-amber-400 shadow"
            style={{ left: `${frontlinePct}%` }}
          />
        </div>

        <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-zinc-500">
          <span>Worst South Peak: {current.worstSouthwardPeakKm.toFixed(1)} km</span>
          <div className="flex flex-wrap items-center gap-3">
            <span className={current.usReinforcementsArrived ? 'text-cyan-400' : 'text-zinc-600'}>
              US REINF: {current.usReinforcementsArrived ? 'ARRIVED' : 'PENDING'}
            </span>
            <span className={current.russiaIndirectActive ? 'text-amber-400' : 'text-zinc-600'}>
              RUS EW/LOG: {current.russiaIndirectActive ? 'ACTIVE' : 'OFF'}
            </span>
            <span className={current.chinaEntered ? 'text-red-400' : 'text-zinc-600'}>
              PRC BUFFER: {current.chinaEntered ? 'ENTERED' : 'OUT'}
            </span>
          </div>
        </div>
      </div>

      {/* Map + 2 Stacked Area Charts */}
      <div
        className={`mt-4 grid grid-cols-1 gap-3 ${
          mapPanel ? 'xl:grid-cols-12' : 'xl:grid-cols-2'
        }`}
      >
        {mapPanel && <div className="xl:col-span-5">{mapPanel}</div>}

        <div
          className={`flex flex-col gap-3 ${
            mapPanel ? 'xl:col-span-7' : 'contents'
          }`}
        >
        {/* Chart 1: Force & Unmanned Decay */}
        <div className="flex-1 rounded border border-zinc-800/80 bg-zinc-950/60 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
              Force, Unmanned &amp; Munitions Index (%)
            </span>
            <div className="flex gap-2.5 font-mono text-[9px]">
              <span className="text-cyan-400">■ ROK/US</span>
              <span className="text-red-400">■ DPRK</span>
              <span className="text-emerald-400">■ UAV</span>
              <span className="text-amber-400">■ Munitions</span>
            </div>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#71717a', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: '#27272a' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 140]}
                  tick={{ fill: '#71717a', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <ReferenceLine x={currentDay} stroke="#f59e0b" strokeDasharray="3 2" />
                <Area
                  type="monotone"
                  dataKey="rokForcePct"
                  name="ROK/US Force %"
                  stroke="#06b6d4"
                  fill="#06b6d4"
                  fillOpacity={0.12}
                  strokeWidth={1.8}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="dprkForcePct"
                  name="DPRK Force %"
                  stroke="#ef4444"
                  fill="#ef4444"
                  fillOpacity={0.1}
                  strokeWidth={1.8}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="rokUavPct"
                  name="ROK/US UAV %"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.08}
                  strokeWidth={1.5}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="rokMunitions"
                  name="ROK/US Munitions"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.05}
                  strokeWidth={1.3}
                  strokeDasharray="4 2"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Seoul Integrity, Regime Stability & Supply Shock */}
        <div className="flex-1 rounded border border-zinc-800/80 bg-zinc-950/60 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
              Seoul Integrity, Regime Stability &amp; Shock
            </span>
            <div className="flex gap-2.5 font-mono text-[9px]">
              <span className="text-emerald-400">■ Seoul</span>
              <span className="text-red-400">■ DPRK Stab</span>
              <span className="text-amber-400">■ Shock</span>
            </div>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#71717a', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: '#27272a' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#71717a', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <ReferenceLine x={currentDay} stroke="#f59e0b" strokeDasharray="3 2" />
                <Area
                  type="monotone"
                  dataKey="seoulIntegrity"
                  name="Seoul Integrity"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.14}
                  strokeWidth={1.8}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="dprkStability"
                  name="DPRK Stability"
                  stroke="#ef4444"
                  fill="#ef4444"
                  fillOpacity={0.12}
                  strokeWidth={1.8}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="supplyShock"
                  name="Global Supply Shock"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.1}
                  strokeWidth={1.6}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        </div>
      </div>

      {/* Live Snapshot Force Table */}
      <div className="mt-3 grid grid-cols-1 gap-2 font-mono text-[10px] tabular-nums md:grid-cols-2">
        <div className="rounded border border-cyan-500/20 bg-zinc-950/60 px-3 py-2">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
            ROK / US Theater Pool
          </div>
          <div className="grid grid-cols-4 gap-x-2 gap-y-1 text-zinc-400">
            <span>MAN <strong className="text-zinc-200">{Math.round(current.rokUs.manpower / 1000)}k</strong></span>
            <span>ARM <strong className="text-zinc-200">{Math.round(current.rokUs.armored).toLocaleString()}</strong></span>
            <span>ART <strong className="text-zinc-200">{Math.round(current.rokUs.artillery).toLocaleString()}</strong></span>
            <span>AIR <strong className="text-zinc-200">{Math.round(current.rokUs.airframes)}</strong></span>
            <span>UAV <strong className="text-emerald-300">{Math.round(current.rokUs.unmanned).toLocaleString()}</strong></span>
            <span>INT <strong className="text-zinc-200">{Math.round(current.rokUs.interceptors).toLocaleString()}</strong></span>
            <span>MSL <strong className="text-zinc-200">{Math.round(current.rokUs.missiles).toLocaleString()}</strong></span>
            <span>MUN <strong className="text-amber-300">{current.rokUs.munitions.toFixed(0)}</strong></span>
          </div>
        </div>
        <div className="rounded border border-red-500/20 bg-zinc-950/60 px-3 py-2">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-red-400">
            DPRK Theater Pool
          </div>
          <div className="grid grid-cols-4 gap-x-2 gap-y-1 text-zinc-400">
            <span>MAN <strong className="text-zinc-200">{Math.round(current.dprk.manpower / 1000)}k</strong></span>
            <span>ARM <strong className="text-zinc-200">{Math.round(current.dprk.armored).toLocaleString()}</strong></span>
            <span>ART <strong className="text-zinc-200">{Math.round(current.dprk.artillery).toLocaleString()}</strong></span>
            <span>AIR <strong className="text-zinc-200">{Math.round(current.dprk.airframes)}</strong></span>
            <span>UAV <strong className="text-zinc-200">{Math.round(current.dprk.unmanned).toLocaleString()}</strong></span>
            <span>SAM <strong className="text-zinc-200">{Math.round(current.dprk.interceptors).toLocaleString()}</strong></span>
            <span>MSL <strong className="text-zinc-200">{Math.round(current.dprk.missiles).toLocaleString()}</strong></span>
            <span>MUN <strong className="text-amber-300">{current.dprk.munitions.toFixed(0)}</strong></span>
          </div>
        </div>
      </div>
    </section>
  );
};
