import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MonteCarloSummary } from '../sim/types';

interface DistributionChartsProps {
  summary: MonteCarloSummary;
  mcStale: boolean;
}

interface BarDatum {
  name: string;
  value: number;
  color: string;
}

function formatPctLabel(value: unknown): string {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) return '0%';
  return `${num.toFixed(1)}%`;
}

const DarkTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ value?: number; payload?: BarDatum }>;
}> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  return (
    <div className="rounded border border-zinc-700 bg-zinc-950/95 px-2.5 py-1.5 font-mono text-[11px] shadow-lg">
      <div className="text-zinc-300">{item.payload?.name}</div>
      <div className="font-semibold tabular-nums" style={{ color: item.payload?.color }}>
        {(item.value ?? 0).toFixed(1)}%
      </div>
    </div>
  );
};

export const DistributionCharts: React.FC<DistributionChartsProps> = ({
  summary,
  mcStale,
}) => {
  const escData: BarDatum[] = [
    { name: 'L0 Conv.', value: summary.escalationDistribution.L0, color: '#10b981' },
    { name: 'L1 Deep', value: summary.escalationDistribution.L1, color: '#06b6d4' },
    { name: 'L2 Signal', value: summary.escalationDistribution.L2, color: '#f59e0b' },
    { name: 'L3 TacNuk', value: summary.escalationDistribution.L3, color: '#f97316' },
    { name: 'L4 Strat', value: summary.escalationDistribution.L4, color: '#ef4444' },
  ];

  const termData: BarDatum[] = [
    { name: 'Ceasefire', value: summary.terminationBreakdown.CEASEFIRE, color: '#10b981' },
    { name: 'Munitions', value: summary.terminationBreakdown.MUNITIONS_EXHAUSTION, color: '#06b6d4' },
    { name: 'Collapse', value: summary.terminationBreakdown.REGIME_COLLAPSE, color: '#a855f7' },
    { name: 'PRC Buffer', value: summary.terminationBreakdown.CHINA_BUFFER, color: '#f59e0b' },
    { name: 'Nuc. Stop', value: summary.terminationBreakdown.NUCLEAR_STOP, color: '#ef4444' },
  ];

  const triggerData: BarDatum[] = [
    { name: 'PRC Entry', value: summary.triggers.chinaInterventionPct, color: '#ef4444' },
    { name: 'Russia Ind.', value: summary.triggers.russiaIndirectPct, color: '#f59e0b' },
    { name: 'US Reinf.', value: summary.triggers.usReinforcementPct, color: '#06b6d4' },
  ];

  const charts: Array<{ title: string; subtitle: string; tooltip?: string; data: BarDatum[] }> = [
    {
      title: 'Escalation Distribution',
      subtitle: 'L0–L4 = Levels 0–4 (% of runs)',
      tooltip: 'L0–L4 = Escalation Levels (0 Conventional → 4 Strategic Nuclear)',
      data: escData,
    },
    {
      title: 'Termination Causes',
      subtitle: 'End-state share (% of runs)',
      data: termData,
    },
    {
      title: 'Trigger Rates',
      subtitle: 'External intervention (% of runs)',
      data: triggerData,
    },
  ];

  return (
    <section
      className={`grid grid-cols-1 gap-3 lg:grid-cols-3 transition-opacity ${
        mcStale ? 'opacity-75' : 'opacity-100'
      }`}
    >
      {charts.map((chart) => (
        <div
          key={chart.title}
          title={chart.tooltip}
          className="rounded border border-zinc-800 bg-zinc-900/50 p-3.5"
        >
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-200">
              {chart.title}
            </h3>
            <span className="font-mono text-[10px] text-zinc-500">
              {chart.subtitle}
            </span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chart.data}
                layout="vertical"
                margin={{ top: 4, right: 48, left: 4, bottom: 2 }}
              >
                <CartesianGrid stroke="#27272a" strokeDasharray="3 3" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: '#71717a', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: '#27272a' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={74}
                  tick={{ fill: '#a1a1aa', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<DarkTooltip />}
                  cursor={{ fill: 'rgba(255,255,255,0.03)', stroke: 'none' }}
                />
                <Bar dataKey="value" radius={[0, 2, 2, 0]} barSize={14} isAnimationActive={false}>
                  {chart.data.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} fillOpacity={0.85} />
                  ))}
                  <LabelList
                    dataKey="value"
                    position="right"
                    offset={6}
                    formatter={formatPctLabel}
                    style={{
                      fill: '#e4e4e7',
                      fontSize: 11,
                      fontFamily: 'JetBrains Mono, monospace',
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ))}
    </section>
  );
};
