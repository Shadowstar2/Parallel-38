import React, { useMemo, useState } from 'react';
import { Terminal } from 'lucide-react';
import { TICKS_PER_DAY } from '../sim/engine';
import type { EventSeverity, SimulationEvent } from '../sim/types';

interface EventLogProps {
  events: SimulationEvent[];
  currentTick: number;
  onSelectTick?: (tick: number) => void;
}

type LogViewMode = 'live' | 'all';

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

export const EventLog: React.FC<EventLogProps> = ({
  events,
  currentTick,
  onSelectTick,
}) => {
  const [mode, setMode] = useState<LogViewMode>('live');

  const visibleEvents = useMemo(
    () => (mode === 'live' ? events.filter((ev) => ev.tick <= currentTick) : events),
    [events, currentTick, mode]
  );

  const counterText =
    mode === 'live'
      ? `${visibleEvents.length} / ${events.length} events`
      : `${events.length} events`;

  return (
    <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5 text-amber-400" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-200">
            Operational Event Log
          </h3>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10px] tabular-nums text-zinc-500">
            {counterText}
          </span>
          <div
            className="flex items-center rounded border border-zinc-800 bg-zinc-950 p-0.5 font-mono text-[10px]"
            role="group"
            aria-label="Event log view mode"
          >
            <button
              type="button"
              onClick={() => setMode('live')}
              className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                mode === 'live'
                  ? 'bg-zinc-800 text-amber-300'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Live
            </button>
            <button
              type="button"
              onClick={() => setMode('all')}
              className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                mode === 'all'
                  ? 'bg-zinc-800 text-amber-300'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              All
            </button>
          </div>
        </div>
      </div>

      <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px]">
        {visibleEvents.length === 0 ? (
          <div className="py-4 text-center text-zinc-500">
            No events recorded up to tick T{String(currentTick).padStart(3, '0')}.
          </div>
        ) : (
          visibleEvents.map((ev, idx) => {
            const style = SEVERITY_STYLE[ev.severity];
            const isFuture = mode === 'all' && ev.tick > currentTick;
            const isClickable = mode === 'all' && typeof onSelectTick === 'function';
            const day = (ev.tick / TICKS_PER_DAY).toFixed(2);
            const rowClasses = `flex w-full items-start gap-2.5 rounded border border-zinc-800/70 bg-zinc-950/70 px-2.5 py-1.5 text-left transition-all ${
              isFuture ? 'opacity-40' : 'opacity-100'
            } ${
              isClickable
                ? 'cursor-pointer hover:border-amber-500/40 hover:bg-zinc-900/90 hover:opacity-100'
                : ''
            }`;

            const content = (
              <>
                <span className="w-20 shrink-0 tabular-nums text-zinc-500">
                  D{day} · T{String(ev.tick).padStart(3, '0')}
                </span>
                <span
                  className={`w-12 shrink-0 rounded border px-1 py-0.5 text-center text-[9px] font-semibold ${style.badge}`}
                >
                  {style.label}
                </span>
                <span className={`leading-relaxed ${style.text}`}>{ev.message}</span>
              </>
            );

            if (isClickable) {
              return (
                <button
                  key={`${ev.tick}-${idx}`}
                  type="button"
                  onClick={() => onSelectTick(ev.tick)}
                  title={`Jump timeline to Day ${day} (T${ev.tick})`}
                  className={rowClasses}
                >
                  {content}
                </button>
              );
            }

            return (
              <div key={`${ev.tick}-${idx}`} className={rowClasses}>
                {content}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
