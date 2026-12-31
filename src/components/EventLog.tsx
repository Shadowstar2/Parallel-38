import React from 'react';
import { Terminal } from 'lucide-react';
import { TICKS_PER_DAY } from '../sim/engine';
import type { EventSeverity, SimulationEvent } from '../sim/types';

interface EventLogProps {
  events: SimulationEvent[];
  currentTick: number;
}

const SEVERITY_STYLE: Record<EventSeverity, { badge: string; text: string; label: string }> = {
  info: {
    badge: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
    text: 'text-zinc-300',
    label: 'INFO',
  },
  warning: {
    badge: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    text: 'text-amber-100',
    label: 'WARN',
  },
  escalation: {
    badge: 'border-orange-500/50 bg-orange-500/15 text-orange-300',
    text: 'text-orange-100',
    label: 'ESCAL',
  },
  critical: {
    badge: 'border-red-500/50 bg-red-500/15 text-red-300',
    text: 'text-red-100',
    label: 'CRIT',
  },
};

export const EventLog: React.FC<EventLogProps> = ({ events, currentTick }) => {
  return (
    <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="mb-2.5 flex items-center justify-between border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5 text-amber-400" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-200">
            Operational Event Log
          </h3>
        </div>
        <span className="font-mono text-[10px] tabular-nums text-zinc-500">
          {events.length} events recorded
        </span>
      </div>

      <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px]">
        {events.length === 0 ? (
          <div className="py-4 text-center text-zinc-500">No events logged.</div>
        ) : (
          events.map((ev, idx) => {
            const style = SEVERITY_STYLE[ev.severity];
            const isFuture = ev.tick > currentTick;
            const day = (ev.tick / TICKS_PER_DAY).toFixed(2);
            return (
              <div
                key={`${ev.tick}-${idx}`}
                className={`flex items-start gap-2.5 rounded border border-zinc-800/70 bg-zinc-950/70 px-2.5 py-1.5 transition-opacity ${
                  isFuture ? 'opacity-40' : 'opacity-100'
                }`}
              >
                <span className="w-20 shrink-0 tabular-nums text-zinc-500">
                  D{day} · T{String(ev.tick).padStart(3, '0')}
                </span>
                <span
                  className={`w-12 shrink-0 rounded border px-1 py-0.5 text-center text-[9px] font-semibold ${style.badge}`}
                >
                  {style.label}
                </span>
                <span className={`leading-relaxed ${style.text}`}>{ev.message}</span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
