import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import type { SensitivityMetric, SensitivityRow } from '../sim/engine';

interface SensitivityPanelProps {
  rows: SensitivityRow[];
  metric: SensitivityMetric;
  onChangeMetric: (metric: SensitivityMetric) => void;
  runsPerTest: number;
  mcStale: boolean;
}

const METRIC_META: Record<
  SensitivityMetric,
  { buttonLabel: string; proseName: string; unit: string; highColor: string }
> = {
  duration: {
    buttonLabel: 'Duration (d)',
    proseName: 'Duration',
    unit: 'd',
    highColor: '#f59e0b',
  },
  escalationL2Plus: {
    buttonLabel: 'Nuke Risk %',
    proseName: 'Nuke Risk (L2+)',
    unit: '%',
    highColor: '#ef4444',
  },
  seoulIntegrity: {
    buttonLabel: 'Seoul %',
    proseName: 'Seoul Integrity',
    unit: '%',
    highColor: '#10b981',
  },
};

const METRIC_ORDER: SensitivityMetric[] = ['duration', 'escalationL2Plus', 'seoulIntegrity'];

function formatSigned(value: number, unit: string): string {
  const sign = value > 0.04 ? '+' : '';
  return `${sign}${value.toFixed(1)}${unit}`;
}

const DivergingTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ payload?: SensitivityRow }>;
  unit: string;
  highColor: string;
}> = ({ active, payload, unit, highColor }) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded border border-zinc-700 bg-zinc-950/95 px-2.5 py-2 font-mono text-[10.5px] shadow-xl">
      <div className="mb-1 border-b border-zinc-800 pb-1 font-semibold text-zinc-100">
        {row.label}
      </div>
      <div className="space-y-0.5 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-cyan-400">Slider −20</span>
          <span className="text-zinc-200">{formatSigned(row.lowDelta, unit)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span style={{ color: highColor }}>Slider +20</span>
          <span className="text-zinc-200">{formatSigned(row.highDelta, unit)}</span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-4 border-t border-zinc-800/80 pt-1">
          <span className="text-zinc-400">Total Swing</span>
          <span className="font-semibold text-amber-300">
            {row.totalSwing.toFixed(1)}
            {unit}
          </span>
        </div>
      </div>
    </div>
  );
};

export const SensitivityPanel: React.FC<SensitivityPanelProps> = ({
  rows,
  metric,
  onChangeMetric,
  runsPerTest,
  mcStale,
}) => {
  const meta = METRIC_META[metric];

  const maxAbs = useMemo(() => {
    let peak = 0;
    for (const r of rows) {
      peak = Math.max(peak, Math.abs(r.lowDelta), Math.abs(r.highDelta));
    }
    if (peak < 0.5) return 1;
    // Nice padded symmetric bound
    return Math.ceil(peak * 1.18 * 2) / 2;
  }, [rows]);

  const topDriver = rows[0];
  const halfSwing = topDriver ? topDriver.totalSwing / 2 : 0;

  return (
    <section
      className={`rounded border border-zinc-800 bg-zinc-900/50 p-4 transition-opacity ${
        mcStale ? 'opacity-75' : 'opacity-100'
      }`}
    >
      {/* Header + Metric Toggle */}
      <div className="flex flex-col gap-2.5 border-b border-zinc-800 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-200">
            What Matters Most
          </h3>
          <span className="rounded border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 font-mono text-[9.5px] text-zinc-400">
            ±20 pt OAT · {runsPerTest}×/test
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded border border-zinc-800 bg-zinc-950 p-0.5">
          {METRIC_ORDER.map((id) => {
            const active = metric === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeMetric(id)}
                className={`rounded px-2.5 py-1 font-mono text-[10.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-zinc-800 text-amber-300 shadow-inner'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {METRIC_META[id].buttonLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1-Line Dynamic Takeaway */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <p className="italic text-zinc-300">
          {topDriver && topDriver.totalSwing > 0.05 ? (
            <>
              Biggest lever:{' '}
              <span className="not-italic font-semibold text-amber-300">
                {topDriver.label}
              </span>{' '}
              swings {meta.proseName} by{' '}
              <span className="not-italic font-mono font-semibold tabular-nums text-zinc-100">
                ±{halfSwing.toFixed(1)}
                {meta.unit}
              </span>
            </>
          ) : (
            'No single ±20 slider shift produces a measurable swing on this metric in the current scenario.'
          )}
        </p>

        <div className="flex items-center gap-3 font-mono text-[10px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-xs bg-cyan-500/85" />
            −20 pts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2 w-2 rounded-xs"
              style={{ backgroundColor: meta.highColor }}
            />
            +20 pts
          </span>
        </div>
      </div>

      {/* Diverging Horizontal Bar Chart */}
      <div className="mt-2 h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ top: 6, right: 20, left: 6, bottom: 4 }}
            barGap={1}
          >
            <CartesianGrid stroke="#27272a" strokeDasharray="3 3" horizontal={false} />
            <XAxis
              type="number"
              domain={[-maxAbs, maxAbs]}
              tickFormatter={(v) => formatSigned(Number(v), meta.unit)}
              tick={{ fill: '#71717a', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: '#27272a' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={185}
              tick={{ fill: '#d4d4d8', fontSize: 10.5, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={false}
              tickLine={false}
            />
            <ReferenceLine x={0} stroke="#52525b" strokeWidth={1.2} />
            <Tooltip
              content={<DivergingTooltip unit={meta.unit} highColor={meta.highColor} />}
              cursor={{ fill: 'rgba(255,255,255,0.03)' }}
            />
            <Bar
              dataKey="lowDelta"
              name="−20 pts"
              fill="#06b6d4"
              fillOpacity={0.85}
              radius={[2, 2, 2, 2]}
              barSize={9}
              isAnimationActive={false}
            />
            <Bar
              dataKey="highDelta"
              name="+20 pts"
              fill={meta.highColor}
              fillOpacity={0.88}
              radius={[2, 2, 2, 2]}
              barSize={9}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
