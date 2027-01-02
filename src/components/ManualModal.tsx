import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  Cpu,
  Map,
  SlidersHorizontal,
  X,
} from 'lucide-react';

interface ManualModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ManualTab =
  | 'quick-start'
  | 'sliders'
  | 'map-charts'
  | 'glossary'
  | 'model-notes'
  | 'disclaimer';

const TABS: Array<{ id: ManualTab; label: string; icon: React.ReactNode }> = [
  { id: 'quick-start', label: 'Quick Start', icon: <Compass className="h-3.5 w-3.5" /> },
  { id: 'sliders', label: 'Sliders (0–100)', icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
  { id: 'map-charts', label: 'Map & Charts', icon: <Map className="h-3.5 w-3.5" /> },
  { id: 'glossary', label: 'Glossary', icon: <BookOpen className="h-3.5 w-3.5" /> },
  { id: 'model-notes', label: 'Model Notes', icon: <Cpu className="h-3.5 w-3.5" /> },
  { id: 'disclaimer', label: 'Disclaimer', icon: <AlertTriangle className="h-3.5 w-3.5" /> },
];

const QUICK_START_STEPS = [
  {
    num: '01',
    title: 'Pick a Preset or Tweak the 7 Sliders',
    accent: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    body: 'Choose one of the 4 baseline presets in the top bar, or drag the 7 left-side geopolitical sliders (0–100) to build your own "what-if" scenario.',
  },
  {
    num: '02',
    title: 'Run Monte Carlo (1,000x)',
    accent: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    body: 'Click "Run Monte Carlo (1,000x)" to simulate 1,000 randomized variations of the conflict at once and compute reliable probability distributions.',
  },
  {
    num: '03',
    title: 'Check "What Matters Most"',
    accent: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
    body: 'Switch between Duration (d), Nuke Risk %, and Seoul % in the diverging tornado chart to see which single ±20 slider shift drives the biggest swing.',
  },
  {
    num: '04',
    title: 'Scrub & Play the Timeline Explorer',
    accent: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    body: 'Press Play or drag the Day 0 → End scrubber to step 6 hours at a time through one reproducible conflict on the Peninsula Sector Map and Event Log.',
  },
];

const SLIDER_DETAILS: Array<{
  name: string;
  accent: string;
  mechanism: string;
  low: string;
  mid: string;
  high: string;
}> = [
  {
    name: 'US Alliance Commitment',
    accent: 'text-cyan-400',
    mechanism: 'Controls US reinforcement arrival delay (delayed/minimal at low end down to rapid early surge) and allied air sortie rate.',
    low: 'Slow or absent reinforcements; ROK shoulders opening weeks with fewer airframes and interceptors.',
    mid: 'Standard paced reinforcements and balanced allied air support.',
    high: 'Fast reinforcement wave via Busan/Japan, higher air sortie rate, and stronger allied munitions surge.',
  },
  {
    name: 'US Escalation Posture',
    accent: 'text-amber-400',
    mechanism: 'Sets rules of engagement from defensive-only containment up to deep strikes against rear command posts, rail nodes, and leadership targets.',
    low: 'Restrained, mostly defensive posture; keeps conflict conventional longer (lower nuclear escalation risk).',
    mid: 'Selective strikes on military targets near the front while avoiding major leadership escalation.',
    high: 'Early deep-strike campaign; degrades DPRK stability faster while increasing nuclear escalation risk.',
  },
  {
    name: 'China Intervention Threshold',
    accent: 'text-red-400',
    mechanism: 'Share of DPRK regime collapse tolerated before PRC buffer troops enter (higher values mean Beijing waits longer before stepping in).',
    low: 'Very tight Beijing red line; PLA buffer intervention triggers early even after modest stability loss.',
    mid: 'Beijing stays neutral during early fighting and steps in only if North Korea loses substantial ground or stability.',
    high: 'Beijing waits for deep regime collapse before intervening, giving coalition forces more room to advance.',
  },
  {
    name: 'Russia–DPRK Support',
    accent: 'text-red-400',
    mechanism: 'Indirect resupply rate of artillery shells, fuel, and electronic warfare (EW) jamming backing DPRK forces.',
    low: 'Minimal rail resupply and weak EW; DPRK munitions and readiness drain more rapidly.',
    mid: 'Steady but limited flow of munitions, fuel, and diplomatic cover.',
    high: 'Sustained munitions trickle, readiness floor, and EW penalty reducing allied precision and drone efficiency.',
  },
  {
    name: 'Japan Logistics Support',
    accent: 'text-cyan-400',
    mechanism: 'Rear-area basing access, integrated missile defense support, and naval/air munitions replenishment.',
    low: 'Tight interceptor and munitions stockpiles; higher risk of operational pause or munitions exhaustion.',
    mid: 'Reliable rear basing and partial missile-defense coordination without full-scale surge capacity.',
    high: 'Strong replenishment throughput, better missile interception rate, and faster allied sortie turnaround.',
  },
  {
    name: 'ROK Unmanned Ratio',
    accent: 'text-emerald-400',
    mechanism: 'Shifts combat attrition from manned ROK/US infantry and armor to the expendable drone/unmanned pool.',
    low: 'Lower initial UAV pool; manned brigades absorb more direct ground casualties and armor losses.',
    mid: 'Balanced mix of manned forces and drones, sharing attrition across both pools.',
    high: 'Larger UAV pool absorbing frontline attrition while drones remain available, preserving human forces.',
  },
  {
    name: 'DPRK Nuclear Desperation',
    accent: 'text-amber-400',
    mechanism: 'Raises how readily Pyongyang crosses into nuclear signaling and battlefield nuclear use as regime stability drops.',
    low: 'Regime tolerates deeper conventional setbacks before risking nuclear signaling or battlefield use.',
    mid: 'Nuclear threats remain possible if the war turns badly, but aren’t triggered at the first setback.',
    high: 'Triggers nuclear signaling, tactical use, and strategic breakdown at much higher remaining stability.',
  },
];

const MAP_SYMBOLS: Array<{
  title: string;
  desc: string;
  swatch: React.ReactNode;
}> = [
  {
    title: 'MDL (0 km)',
    desc: 'Static dashed reference line representing the starting Military Demarcation Line / DMZ border.',
    swatch: (
      <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true">
        <line x1="1" y1="6" x2="25" y2="6" stroke="#a1a1aa" strokeWidth="1.4" strokeDasharray="3 3" />
      </svg>
    ),
  },
  {
    title: 'FLOT (Current Frontline)',
    desc: 'Glowing solid line translated south (−100 km) or north (+100 km) relative to the MDL. Green when north of MDL, red when south.',
    swatch: (
      <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true">
        <line x1="1" y1="6" x2="25" y2="6" stroke="#34d399" strokeWidth="4" strokeOpacity="0.28" strokeLinecap="round" />
        <line x1="1" y1="6" x2="25" y2="6" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Worst South Peak',
    desc: 'Faint thin dashed red line marking the deepest southward DPRK advance recorded up to the currently scrubbed tick.',
    swatch: (
      <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true">
        <line x1="1" y1="6" x2="25" y2="6" stroke="#f87171" strokeOpacity="0.8" strokeWidth="1.2" strokeDasharray="2 2.5" />
      </svg>
    ),
  },
  {
    title: 'Territorial Delta Shading',
    desc: 'Translucent shaded band between the MDL and FLOT, clipped to the coastline, highlighting net ground gained or lost.',
    swatch: (
      <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true">
        <rect x="2" y="2" width="22" height="8" rx="1" fill="#10b981" fillOpacity="0.32" stroke="#34d399" strokeOpacity="0.5" strokeWidth="0.8" />
      </svg>
    ),
  },
  {
    title: 'Seoul / Pyongyang Stability Rings',
    desc: 'Pulsing status rings colored by infrastructure/regime health: Emerald (>75%), Amber (40–75%), Red (<40%).',
    swatch: (
      <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true">
        <circle cx="5" cy="6" r="3.2" fill="none" stroke="#10b981" strokeWidth="1" />
        <circle cx="5" cy="6" r="1.5" fill="#10b981" />
        <circle cx="13" cy="6" r="3.2" fill="none" stroke="#f59e0b" strokeWidth="1" />
        <circle cx="13" cy="6" r="1.5" fill="#f59e0b" />
        <circle cx="21" cy="6" r="3.2" fill="none" stroke="#ef4444" strokeWidth="1" />
        <circle cx="21" cy="6" r="1.5" fill="#ef4444" />
      </svg>
    ),
  },
  {
    title: 'Barrage / Deep Strike Arcs',
    desc: 'Animated dashed artillery and ballistic missile arcs firing toward Seoul during the opening 72-hour barrage phase.',
    swatch: (
      <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true">
        <path d="M 1 10 Q 13 0, 25 9" fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 2.5" />
      </svg>
    ),
  },
  {
    title: 'PRC Buffer Highlight',
    desc: 'Yalu/Tumen northern border flashes amber-red with diagonal hatching when China enters to impose a northern buffer zone.',
    swatch: (
      <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true">
        <rect x="2" y="2" width="22" height="8" rx="1" fill="#7f1d1d" fillOpacity="0.6" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="3 2" />
      </svg>
    ),
  },
  {
    title: 'Click-to-Pin Node Inspector',
    desc: 'Hover any node (Seoul, Pyongyang, Busan, Yalu, Japan Flank) for live telemetry, or click it to pin the mini-inspector card while scrubbing.',
    swatch: (
      <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true">
        <rect x="7" y="2" width="12" height="8" rx="1.5" fill="#06b6d4" fillOpacity="0.25" stroke="#22d3ee" strokeWidth="1.2" />
        <circle cx="13" cy="6" r="1.6" fill="#cffafe" />
      </svg>
    ),
  },
];

const ESCALATION_LADDER: Array<{
  level: string;
  label: string;
  badgeClass: string;
  desc: string;
}> = [
  {
    level: 'Level 0',
    label: 'Conventional',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    desc: 'Standard artillery, armor, air, and drone combat only.',
  },
  {
    level: 'Level 1',
    label: 'Deep Strikes',
    badgeClass: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
    desc: 'Non-nuclear long-range strikes against rear command posts, supply lines, and infrastructure.',
  },
  {
    level: 'Level 2',
    label: 'Nuclear Signaling',
    badgeClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    desc: 'No nuclear detonation, but heightened alerts, missile dispersal, or nuclear threats/tests used as leverage.',
  },
  {
    level: 'Level 3',
    label: 'Tactical Nuclear Use',
    badgeClass: 'border-orange-500/50 bg-orange-500/15 text-orange-300',
    desc: 'Small-yield nuclear weapons used on the battlefield.',
  },
  {
    level: 'Level 4',
    label: 'Strategic Breakdown',
    badgeClass: 'border-red-500/60 bg-red-500/15 text-red-300',
    desc: 'Full nuclear deterrence failure / strategic exchange risk.',
  },
];

const EscalationLadderCard: React.FC = () => (
  <div className="rounded border border-zinc-800 bg-zinc-900/45 p-3.5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-300">
        Escalation Levels (Level 0–4)
      </h4>
      <span className="font-mono text-[10px] text-zinc-500">
        &ldquo;L&rdquo; = Level (severity ladder)
      </span>
    </div>
    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
      On the dashboard, <strong className="font-mono text-zinc-200">L0–L4</strong> simply stands
      for <strong className="text-zinc-200">Level 0 through Level 4</strong>—a 0-to-4 ladder of
      how severe the conflict gets (not physics or astronomy terms):
    </p>
    <div className="mt-2.5 space-y-1.5">
      {ESCALATION_LADDER.map((item) => (
        <div
          key={item.level}
          className="flex flex-col gap-1 rounded border border-zinc-800/80 bg-zinc-950/75 px-2.5 py-2 sm:flex-row sm:items-center sm:gap-3"
        >
          <span
            className={`w-fit shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold tabular-nums ${item.badgeClass}`}
          >
            {item.level}
          </span>
          <div className="text-xs leading-snug text-zinc-400">
            <strong className="font-semibold text-zinc-200">{item.label}:</strong> {item.desc}
          </div>
        </div>
      ))}
    </div>
  </div>
);

const CHART_GUIDES: Array<{ title: string; badge: string; badgeClass: string; desc: string }> = [
  {
    title: 'Duration (P50 / P90)',
    badge: 'KPI CARD',
    badgeClass: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
    desc: 'P50 (median) shows the typical conflict length where half of runs end sooner and half later. P90 shows tail risk—90% of runs conclude by this day while 10% drag longer.',
  },
  {
    title: 'Escalation Distribution (Level 0–4)',
    badge: 'BAR CHART',
    badgeClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    desc: 'Percent of the 1,000 runs reaching each maximum severity level, where "L" stands for Level—from Level 0 (Conventional) through Level 4 (Strategic Breakdown).',
  },
  {
    title: 'Termination Causes',
    badge: 'BAR CHART',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    desc: 'Share of runs ending via Ceasefire, Munitions Exhaustion, Regime Collapse, PRC Buffer Armistice, or Nuclear Stop.',
  },
  {
    title: 'Trigger Rates',
    badge: 'BAR CHART',
    badgeClass: 'border-red-500/40 bg-red-500/10 text-red-300',
    desc: 'Frequency of major external events across the ensemble: PRC Entry, Russia Indirect Support, and US Reinforcements Arrived.',
  },
  {
    title: 'What Matters Most (Tornado Chart)',
    badge: 'SENSITIVITY',
    badgeClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    desc: 'Diverging horizontal bar chart testing each slider at −20 (cyan) vs. +20 (amber/red/emerald) around your baseline using common random seeds. Sorted descending by total swing.',
  },
];

const GLOSSARY_TERMS: Array<{ term: string; tag: string; tagClass: string; def: string }> = [
  {
    term: 'Monte Carlo',
    tag: 'METHOD',
    tagClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    def: 'Running the simulation many times (1,000x) with small random variations in combat luck, interception, and timing to reveal outcome odds instead of a single guess.',
  },
  {
    term: 'PRNG Seed (Mulberry32)',
    tag: 'ENGINE',
    tagClass: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
    def: 'A deterministic 32-bit starting number for the pseudo-random generator. Same sliders + same seed = 100% identical timeline every time.',
  },
  {
    term: 'P50 / P90',
    tag: 'STATS',
    tagClass: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
    def: 'Percentiles from the 1,000 runs. P50 is the median (typical result); P90 is the upper tail where only 10% of runs last longer.',
  },
  {
    term: 'FLOT',
    tag: 'GEOGRAPHY',
    tagClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    def: 'Forward Line of Own Troops — the live, moving line of active contact between coalition and DPRK ground forces.',
  },
  {
    term: 'MDL',
    tag: 'GEOGRAPHY',
    tagClass: 'border-zinc-600 bg-zinc-800/70 text-zinc-300',
    def: 'Military Demarcation Line (0 km) — the starting DMZ border separating South and North Korea at H-Hour.',
  },
  {
    term: 'Tick (6h)',
    tag: 'TIME',
    tagClass: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
    def: 'The discrete simulation step. One tick equals 6 hours of conflict time (4 ticks per day; 240-tick cap = 60 days).',
  },
  {
    term: 'L0–L4 Escalation Levels',
    tag: 'RISK',
    tagClass: 'border-red-500/40 bg-red-500/10 text-red-300',
    def: 'Here "L" simply stands for Level on a 0-to-4 conflict severity ladder: Level 0 Conventional → Level 1 Deep Strikes → Level 2 Nuclear Signaling → Level 3 Tactical Nuclear Use → Level 4 Strategic Breakdown.',
  },
  {
    term: 'Lanchester Attrition',
    tag: 'MATH',
    tagClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    def: 'Classic force-on-force attrition equations damped with fractional exponents and readiness/munitions multipliers to prevent unrealistic instant wipeouts.',
  },
  {
    term: 'Seoul Integrity',
    tag: 'IMPACT',
    tagClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    def: '0–100 index of Greater Seoul infrastructure and economic resilience after artillery barrages, leaked ballistic missiles, or nuclear escalation.',
  },
  {
    term: 'Global Supply Shock',
    tag: 'IMPACT',
    tagClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    def: '0–100 index estimating disruption to global semiconductors, shipping lanes, and energy markets driven by Seoul damage, duration, escalation, and third-party entry.',
  },
  {
    term: 'UAV Exp',
    tag: 'LOSSES',
    tagClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    def: 'Percentage of total deployed ROK/US unmanned drones and loitering munitions expended (including reinforcement waves).',
  },
  {
    term: 'DPRK Mat',
    tag: 'LOSSES',
    tagClass: 'border-red-500/40 bg-red-500/10 text-red-300',
    def: 'Average percentage loss across DPRK armored vehicles, artillery tubes, missile stocks, and airframes relative to H-Hour baseline.',
  },
  {
    term: 'Intervention Trigger',
    tag: 'GEOPOLITICS',
    tagClass: 'border-red-500/40 bg-red-500/10 text-red-300',
    def: 'Threshold condition causing outside powers to step in — for example, Chinese buffer forces entering once North Korean stability drops past Beijing’s tolerance level.',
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
        className="flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-md border border-zinc-800 bg-zinc-950 shadow-2xl shadow-black/80"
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
              <span className="rounded border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-zinc-400">
                Late-2026 Model
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Complete guide to running scenarios, reading probability distributions, and understanding model mechanics.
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

        {/* 6 Clean Tabs */}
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
          {/* 1. Quick Start */}
          {activeTab === 'quick-start' && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-zinc-300">
                Parallel 38 explores how deterrence, logistics, unmanned systems, and escalation
                thresholds interact in a hypothetical Korean Peninsula conflict. Follow these four steps:
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {QUICK_START_STEPS.map((step) => (
                  <div
                    key={step.num}
                    className="flex gap-3 rounded border border-zinc-800 bg-zinc-900/40 p-3.5"
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded border font-mono text-[11px] font-bold tabular-nums ${step.accent}`}
                    >
                      {step.num}
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-zinc-100">{step.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">{step.body}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Key mental model callout */}
              <div className="grid grid-cols-1 gap-3 rounded border border-zinc-800 bg-zinc-900/50 p-4 sm:grid-cols-2">
                <div className="rounded border border-emerald-500/30 bg-emerald-500/5 p-3">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                    Top Half · Monte Carlo (1,000 runs)
                  </div>
                  <div className="mt-1 text-sm font-semibold text-zinc-100">
                    &ldquo;What are the odds?&rdquo;
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    KPI cards, distribution bars, and What Matters Most aggregate 1,000 slightly
                    varied conflicts to show typical outcomes and tail risks.
                  </p>
                </div>

                <div className="rounded border border-cyan-500/30 bg-cyan-500/5 p-3">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
                    Bottom Half · Timeline Explorer (1 run)
                  </div>
                  <div className="mt-1 text-sm font-semibold text-zinc-100">
                    &ldquo;How does one example play out?&rdquo;
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    The map, force decay curves, and event log show one repeatable conflict locked
                    to your <span className="font-mono text-zinc-200">PRNG Seed</span>—updating
                    instantly as you drag sliders.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 2. Sliders (0–100) */}
          {activeTab === 'sliders' && (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-zinc-400">
                All 7 sliders use a{' '}
                <span className="font-mono text-zinc-200 tabular-nums">0–100</span> scale.
                Dragging a slider updates the single timeline immediately; click{' '}
                <span className="font-mono text-amber-300">Run Monte Carlo (1,000x)</span> to
                refresh the ensemble probabilities and sensitivity chart.
              </p>

              <div className="space-y-2.5">
                {SLIDER_DETAILS.map((s) => (
                  <div
                    key={s.name}
                    className="rounded border border-zinc-800 bg-zinc-900/40 p-3.5"
                  >
                    <h3 className={`font-mono text-xs font-semibold ${s.accent}`}>{s.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-300">{s.mechanism}</p>
                    <div className="mt-2 grid grid-cols-1 gap-2 text-[11px] md:grid-cols-3">
                      <div className="rounded border border-zinc-800/80 bg-zinc-950/75 px-2.5 py-1.5 text-zinc-400">
                        <span className="font-mono text-[10px] font-semibold text-cyan-400">
                          Low (0–30):
                        </span>{' '}
                        {s.low}
                      </div>
                      <div className="rounded border border-zinc-800/80 bg-zinc-950/75 px-2.5 py-1.5 text-zinc-300">
                        <span className="font-mono text-[10px] font-semibold text-emerald-400">
                          Mid (31–69):
                        </span>{' '}
                        {s.mid}
                      </div>
                      <div className="rounded border border-zinc-800/80 bg-zinc-950/75 px-2.5 py-1.5 text-zinc-400">
                        <span className="font-mono text-[10px] font-semibold text-amber-400">
                          High (70–100):
                        </span>{' '}
                        {s.high}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Reading the Map & Charts */}
          {activeTab === 'map-charts' && (
            <div className="space-y-5">
              <div>
                <h3 className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-400">
                  Peninsula Sector Map Symbols
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {MAP_SYMBOLS.map((sym) => (
                    <div
                      key={sym.title}
                      className="flex items-start gap-3 rounded border border-zinc-800 bg-zinc-900/40 p-3"
                    >
                      <div className="mt-0.5 flex h-6 w-8 shrink-0 items-center justify-center rounded border border-zinc-800 bg-zinc-950">
                        {sym.swatch}
                      </div>
                      <div>
                        <div className="font-mono text-[11px] font-semibold text-zinc-200">
                          {sym.title}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-zinc-400">{sym.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-400">
                  Charts &amp; KPI Panels
                </h3>
                <div className="space-y-2">
                  {CHART_GUIDES.map((c) => (
                    <div
                      key={c.title}
                      className="rounded border border-zinc-800 bg-zinc-900/40 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-zinc-100">
                          {c.title}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[8.5px] font-semibold tracking-wider ${c.badgeClass}`}
                        >
                          {c.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">{c.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <EscalationLadderCard />
            </div>
          )}

          {/* 4. Glossary */}
          {activeTab === 'glossary' && (
            <div className="space-y-4">
              <EscalationLadderCard />
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {GLOSSARY_TERMS.map((item) => (
                  <div
                    key={item.term}
                    className="rounded border border-zinc-800 bg-zinc-900/40 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-mono text-xs font-semibold text-zinc-100">{item.term}</h3>
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[8.5px] font-semibold tracking-wider ${item.tagClass}`}
                      >
                        {item.tag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{item.def}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. Model Notes & Shortcuts */}
          {activeTab === 'model-notes' && (
            <div className="space-y-4">
              <div className="rounded border border-zinc-800 bg-zinc-900/40 p-4">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-400">
                  Engine Assumptions
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-zinc-300">
                  <li>
                    • <strong className="font-mono text-zinc-100">6-hour discrete ticks</strong>{' '}
                    (4 ticks/day) up to a hard cap of{' '}
                    <strong className="font-mono text-zinc-100 tabular-nums">
                      240 ticks (60 days)
                    </strong>
                    .
                  </li>
                  <li>
                    • <strong className="font-mono text-zinc-100">Opening 12 ticks (72h)</strong>{' '}
                    represent the DPRK artillery &amp; ballistic missile barrage phase vs. Seoul
                    integrity and integrated air/missile defenses, with active counter-battery fire.
                  </li>
                  <li>
                    • <strong className="font-mono text-zinc-100">Pure client-side math</strong> —
                    strictly zero backend, zero telemetry, and zero external tile or API calls.
                  </li>
                  <li>
                    • <strong className="font-mono text-zinc-100">Bounded calculations</strong> —
                    every force count, index, and frontline measurement is kept within valid limits
                    so values never go negative or break.
                  </li>
                </ul>
              </div>

              <div className="rounded border border-amber-500/35 bg-amber-500/5 p-4">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                  Open-Source Tuning &amp; Contributions
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                  The simulation core is strictly decoupled from React inside{' '}
                  <code className="rounded border border-zinc-700 bg-zinc-950 px-1 py-0.5 font-mono text-[11px] text-amber-200">
                    src/sim/
                  </code>
                  . Contributors on GitHub are encouraged to inspect, challenge, and tune force
                  assumptions, attrition exponents, and escalation thresholds directly in{' '}
                  <code className="rounded border border-zinc-700 bg-zinc-950 px-1 py-0.5 font-mono text-[11px] text-cyan-200">
                    src/sim/engine.ts
                  </code>{' '}
                  and scenario baselines in{' '}
                  <code className="rounded border border-zinc-700 bg-zinc-950 px-1 py-0.5 font-mono text-[11px] text-cyan-200">
                    src/sim/presets.ts
                  </code>
                  .
                </p>
              </div>

              <div className="rounded border border-zinc-800 bg-zinc-900/40 p-4">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-400">
                  Tips &amp; Shortcuts
                </h3>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
                  <div className="rounded border border-zinc-800 bg-zinc-950/75 p-2.5">
                    <div className="font-mono text-[10px] font-semibold text-zinc-200">
                      Copy Scenario Link
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-zinc-400">
                      Encodes all 7 sliders and your seed into URL query params for instant sharing.
                    </p>
                  </div>
                  <div className="rounded border border-zinc-800 bg-zinc-950/75 p-2.5">
                    <div className="font-mono text-[10px] font-semibold text-zinc-200">
                      PRNG Seed
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-zinc-400">
                      Lock the integer seed to reproduce any timeline run identically, or click the dice icon to re-roll.
                    </p>
                  </div>
                  <div className="rounded border border-zinc-800 bg-zinc-950/75 p-2.5">
                    <div className="font-mono text-[10px] font-semibold text-zinc-200">
                      Keyboard Shortcut
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-zinc-400">
                      Press{' '}
                      <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1 py-0.5 font-mono text-[10px] text-zinc-200">
                        Esc
                      </kbd>{' '}
                      at any time to close this guide. Clicking outside the panel also dismisses it.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 6. Disclaimer */}
          {activeTab === 'disclaimer' && (
            <div className="space-y-4">
              <div className="rounded border border-amber-500/40 bg-amber-500/10 p-4">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Abstract Systems-Modeling Sandbox</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-200">
                  Parallel 38 is an open-source, abstract systems-modeling sandbox based on
                  configurable assumptions—not classified data, official military assessments, or
                  predictive intelligence.
                </p>
              </div>

              <div className="space-y-2.5 text-xs leading-relaxed text-zinc-400">
                <p>
                  All baseline force pools, attrition equations, reinforcement timelines,
                  interception rates, and escalation thresholds are simplified educational
                  approximations intended solely to illustrate strategic trade-offs and sensitivity
                  dynamics.
                </p>
                <p>
                  No real-world conflict can be reduced to seven sliders. Treat outputs as relative
                  &ldquo;what-if&rdquo; comparisons rather than literal forecasts of casualties,
                  duration, economic impact, or state behavior.
                </p>
                <p>
                  This application executes entirely client-side inside your browser with zero
                  server storage or tracking.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-900/40 px-5 py-3">
          <span className="font-mono text-[10px] text-zinc-500">
            Press{' '}
            <kbd className="rounded border border-zinc-700 bg-zinc-950 px-1 py-0.5 text-zinc-300">
              Esc
            </kbd>{' '}
            to close · Click backdrop to dismiss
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
