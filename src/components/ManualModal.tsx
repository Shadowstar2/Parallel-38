import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  SlidersHorizontal,
  X,
} from 'lucide-react';

interface ManualModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ManualTab = 'quick-start' | 'glossary' | 'sliders' | 'disclaimer';

const TABS: Array<{ id: ManualTab; label: string; icon: React.ReactNode }> = [
  { id: 'quick-start', label: 'Quick Start', icon: <Compass className="h-3.5 w-3.5" /> },
  { id: 'glossary', label: 'Key Terms', icon: <BookOpen className="h-3.5 w-3.5" /> },
  { id: 'sliders', label: 'Reading the Sliders', icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
  { id: 'disclaimer', label: 'Disclaimer', icon: <AlertTriangle className="h-3.5 w-3.5" /> },
];

const QUICK_START_STEPS = [
  {
    num: '01',
    title: 'Choose a Scenario or Adjust Sliders',
    accent: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    body: 'Pick a preset in the top bar (or drag the 7 left-side sliders to test "what-if" geopolitics).',
  },
  {
    num: '02',
    title: 'Run the Probability Ensemble',
    accent: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    body: 'Click "Run Monte Carlo (1,000x)" to simulate 1,000 slightly different versions of the war at once and see the odds.',
  },
  {
    num: '03',
    title: 'Inspect a Single Timeline',
    accent: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
    body: 'Use the Timeline Explorer at the bottom to step through a single example war 6 hours at a time.',
  },
];

const GLOSSARY_ITEMS: Array<{ term: string; tag: string; tagClass: string; desc: string }> = [
  {
    term: 'Monte Carlo (1,000x)',
    tag: 'SIMULATION',
    tagClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    desc: 'Instead of predicting one fixed outcome, the engine runs the war 1,000 times with small random variations (weather, interception luck, readiness) to show probabilities.',
  },
  {
    term: 'P50 / P90 Duration',
    tag: 'TIMING',
    tagClass: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
    desc: 'P50 (median) = typical war length (half end sooner, half later). P90 = "tail risk" worst-case length (90% end by this day, 10% drag longer).',
  },
  {
    term: 'FLOT / MDL & Frontline Delta',
    tag: 'GEOGRAPHY',
    tagClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    desc: 'MDL (0 km) is the starting border/DMZ. FLOT is where the fighting line is right now. Negative km = North pushed south toward Seoul; positive km = Coalition pushed north.',
  },
  {
    term: 'Escalation Ceiling (L0–L4)',
    tag: 'ESCALATION',
    tagClass: 'border-red-500/40 bg-red-500/10 text-red-300',
    desc: 'L0 Conventional only → L1 Deep Strikes (rear targets) → L2 Nuclear Signaling (alerts/tests) → L3 Tactical Nuke (battlefield use) → L4 Strategic Breakdown.',
  },
  {
    term: 'Seoul Integrity & Shock',
    tag: 'IMPACT',
    tagClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    desc: 'Remaining infrastructure/city health after early artillery/missile barrages, and global economic/semiconductor supply-chain disruption (0–100%).',
  },
  {
    term: 'Attrition (UAV Exp / DPRK Mat)',
    tag: 'LOSSES',
    tagClass: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
    desc: 'Human loss % vs. unmanned drone pool expended vs. heavy equipment lost.',
  },
];

const SLIDER_GUIDE: Array<{
  name: string;
  accent: string;
  summary: string;
  higher: string;
  lower: string;
}> = [
  {
    name: 'US Alliance Commitment',
    accent: 'text-cyan-400',
    summary: 'How quickly and heavily US reinforcements and air sorties join the fight.',
    higher: 'Faster arrival, stronger air superiority, smaller southward push.',
    lower: 'Delayed or absent reinforcements; ROK absorbs longer attrition alone.',
  },
  {
    name: 'US Escalation Posture',
    accent: 'text-amber-400',
    summary: 'Aggressiveness of deep-strike rules of engagement against rear targets and leadership.',
    higher: 'Degrades DPRK faster, but raises L1–L4 escalation risk.',
    lower: 'More restrained strikes; slower collapse with lower nuclear risk.',
  },
  {
    name: 'China Intervention Threshold',
    accent: 'text-red-400',
    summary: 'How much DPRK stability collapse Beijing tolerates before entering as a buffer.',
    higher: 'Later intervention (waits for deeper collapse before PLA entry).',
    lower: 'Earlier intervention (steps in quickly to halt coalition advances).',
  },
  {
    name: 'Russia–DPRK Support',
    accent: 'text-red-400',
    summary: 'Indirect supply of munitions, fuel, and electronic warfare (EW) support to Pyongyang.',
    higher: 'Longer DPRK staying power and stronger jamming vs. precision strikes.',
    lower: 'Faster DPRK munitions drain and less EW disruption.',
  },
  {
    name: 'Japan Logistics Support',
    accent: 'text-cyan-400',
    summary: 'Rear-area basing, missile-defense integration, and theater munitions replenishment.',
    higher: 'Sustains allied munitions/interceptors and boosts sortie turnaround.',
    lower: 'Tighter stockpiles and higher risk of munitions exhaustion.',
  },
  {
    name: 'ROK Unmanned Ratio',
    accent: 'text-emerald-400',
    summary: 'Share of coalition combat attrition absorbed by drones rather than human crews.',
    higher: 'Lower human casualties and armor losses while UAV stocks last.',
    lower: 'More direct strain on manned ground units and armored brigades.',
  },
  {
    name: 'DPRK Nuclear Desperation',
    accent: 'text-amber-400',
    summary: 'How easily regime stress triggers nuclear signaling or battlefield nuclear use.',
    higher: 'Escalates to L2–L4 much earlier as stability erodes.',
    lower: 'Holds out longer conventionally before crossing nuclear thresholds.',
  },
];

export const ManualModal: React.FC<ManualModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<ManualTab>('quick-start');

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manual-modal-title"
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-md border border-zinc-800 bg-zinc-950 shadow-2xl shadow-black/80"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-zinc-800 bg-zinc-900/60 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-amber-400" />
              <h2
                id="manual-modal-title"
                className="font-mono text-sm font-bold uppercase tracking-[0.14em] text-zinc-100"
              >
                Parallel 38 User Guide
              </h2>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Plain-English overview of how to explore scenarios and read the dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-zinc-800 bg-zinc-900 text-zinc-400 transition-colors hover:border-zinc-600 hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <nav
          aria-label="Guide sections"
          className="flex flex-wrap gap-1 border-b border-zinc-800 bg-zinc-950 px-5 py-2.5"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                    : 'border-transparent text-zinc-400 hover:border-zinc-800 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {activeTab === 'quick-start' && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-zinc-300">
                Parallel 38 lets you test how alliances, logistics, drones, and escalation rules
                shape a hypothetical conflict on the Korean Peninsula. You only need three steps:
              </p>

              <div className="space-y-3">
                {QUICK_START_STEPS.map((step) => (
                  <div
                    key={step.num}
                    className="flex gap-3.5 rounded border border-zinc-800 bg-zinc-900/40 p-4"
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded border font-mono text-xs font-bold tabular-nums ${step.accent}`}
                    >
                      {step.num}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-100">{step.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">{step.body}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded border border-cyan-500/30 bg-cyan-500/5 px-3.5 py-2.5 text-xs leading-relaxed text-cyan-200/90">
                <strong className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                  Tip:
                </strong>{' '}
                Use <span className="font-mono text-zinc-200">Copy Scenario Link</span> in the
                header to share your exact slider settings and PRNG seed with anyone.
              </div>
            </div>
          )}

          {activeTab === 'glossary' && (
            <div className="space-y-3">
              {GLOSSARY_ITEMS.map((item) => (
                <div
                  key={item.term}
                  className="rounded border border-zinc-800 bg-zinc-900/40 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-mono text-xs font-semibold text-zinc-100">{item.term}</h3>
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider ${item.tagClass}`}
                    >
                      {item.tag}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{item.desc}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'sliders' && (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-zinc-400">
                Each slider runs from <span className="font-mono text-zinc-200">0</span> to{' '}
                <span className="font-mono text-zinc-200">100</span>. Dragging a slider updates the
                single timeline immediately; click{' '}
                <span className="font-mono text-amber-300">Run Monte Carlo (1,000x)</span> to
                refresh the odds and bar charts.
              </p>

              <div className="divide-y divide-zinc-800/80 rounded border border-zinc-800 bg-zinc-900/35">
                {SLIDER_GUIDE.map((slider) => (
                  <div key={slider.name} className="p-3.5">
                    <div className={`font-mono text-xs font-semibold ${slider.accent}`}>
                      {slider.name}
                    </div>
                    <p className="mt-1 text-xs text-zinc-300">{slider.summary}</p>
                    <div className="mt-2 grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
                      <div className="rounded border border-zinc-800/80 bg-zinc-950/70 px-2.5 py-1.5 text-zinc-400">
                        <span className="font-mono font-semibold text-emerald-400">Higher:</span>{' '}
                        {slider.higher}
                      </div>
                      <div className="rounded border border-zinc-800/80 bg-zinc-950/70 px-2.5 py-1.5 text-zinc-400">
                        <span className="font-mono font-semibold text-amber-400">Lower:</span>{' '}
                        {slider.lower}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'disclaimer' && (
            <div className="space-y-4">
              <div className="rounded border border-amber-500/40 bg-amber-500/10 p-4">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Educational &ldquo;What-If&rdquo; Model</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-200">
                  Parallel 38 is an abstract, educational &ldquo;what-if&rdquo; simulation built on
                  simplified, configurable assumptions—not real-world intelligence, official
                  assessments, or a literal prediction of any future conflict.
                </p>
              </div>

              <div className="space-y-2.5 text-xs leading-relaxed text-zinc-400">
                <p>
                  All force pools, attrition rates, interception probabilities, and escalation
                  thresholds are illustrative approximations designed to highlight trade-offs between
                  deterrence, logistics, alliance speed, unmanned systems, and nuclear risk.
                </p>
                <p>
                  The simulation runs 100% client-side in your browser using a deterministic
                  Mulberry32 pseudo-random number generator. No scenario settings or data are sent
                  to a server.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-900/40 px-5 py-3">
          <span className="font-mono text-[10px] text-zinc-500">
            Press <kbd className="rounded border border-zinc-700 bg-zinc-950 px-1 py-0.5 text-zinc-300">Esc</kbd> to close
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1 font-mono text-[11px] text-zinc-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 cursor-pointer"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
