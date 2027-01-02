import React, { useMemo, useState } from 'react';
import { AlertTriangle, Crosshair, Info, ShieldAlert, X } from 'lucide-react';
import type { GeopoliticalParams, SimulationState } from '../sim/types';

export interface PeninsulaMapProps {
  state: SimulationState;
  params: GeopoliticalParams;
  worstSouthwardPeakKm: number;
}

type MarkerId = 'seoul' | 'pyongyang' | 'busan' | 'yalu' | 'japan';

interface MarkerDetail {
  id: MarkerId;
  label: string;
  role: string;
  status: string;
  statusClass: string;
  metrics: Array<{ k: string; v: string; cls?: string }>;
}

const MDL_BASE_Y = 238;
const PX_PER_KM = 0.66;

/**
 * Stylized silhouette paths matching a crisp, recognizable Korean Peninsula.
 * Coordinates live in viewBox="0 0 380 460".
 */
const PENINSULA_PATH = [
  'M 72 128', // Yalu estuary (Sinuiju)
  'C 96 112, 134 94, 166 74', // Yalu river northeast
  'C 180 65, 194 56, 204 54', // Mt. Paektu ridge
  'C 220 58, 244 64, 274 70', // Tumen border east
  'C 268 88, 256 106, 242 122', // Chongjin coast
  'C 232 138, 224 156, 204 176', // Hamhung -> Wonsan bay
  'C 202 190, 214 206, 228 228', // East coast toward Goseong/MDL
  'C 238 252, 246 284, 250 314', // Gangneung -> Pohang
  'C 252 332, 242 356, 224 374', // Ulsan -> Busan
  'C 202 384, 174 390, 146 386', // South coast (Geoje -> Yeosu)
  'C 130 384, 120 378, 120 364', // Mokpo
  'C 122 346, 128 326, 124 306', // Gunsan -> Taean
  'C 128 294, 134 282, 120 272', // Asan -> Incheon bay
  'C 118 260, 114 248, 116 240', // Imjin / Han estuary
  'C 98 232, 78 218, 76 204', // Hwanghae peninsula
  'C 88 194, 98 184, 96 172', // Nampo / Pyongyang bay
  'C 90 158, 82 142, 72 128', // Chongchon -> Sinuiju
  'Z',
].join(' ');

const NORTH_BORDER_PATH =
  'M 72 128 C 96 112, 134 94, 166 74 C 180 65, 194 56, 204 54 C 220 58, 244 64, 274 70';

const JAPAN_SILHOUETTE_PATH =
  'M 326 420 C 334 398, 344 378, 356 360 C 364 348, 372 338, 382 332 L 382 434 L 320 434 Z';

const MANCHURIA_BAND_PATH =
  'M 0 0 L 310 0 L 298 66 C 266 60, 232 54, 204 50 C 190 52, 174 62, 158 72 C 128 92, 92 108, 66 124 L 0 120 Z';

function mdlCurve(dy: number): string {
  const y0 = MDL_BASE_Y + 8 + dy;
  const y1 = MDL_BASE_Y + 2 + dy;
  const y2 = MDL_BASE_Y - 6 + dy;
  const y3 = MDL_BASE_Y - 12 + dy;
  return `M 40 ${y0} C 110 ${y1}, 178 ${y2}, 280 ${y3}`;
}

function deltaZonePath(dy: number): string {
  const baseL = MDL_BASE_Y + 8;
  const baseC1 = MDL_BASE_Y + 2;
  const baseC2 = MDL_BASE_Y - 6;
  const baseR = MDL_BASE_Y - 12;

  return [
    `M 40 ${baseL}`,
    `C 110 ${baseC1}, 178 ${baseC2}, 280 ${baseR}`,
    `L 280 ${baseR + dy}`,
    `C 178 ${baseC2 + dy}, 110 ${baseC1 + dy}, 40 ${baseL + dy}`,
    'Z',
  ].join(' ');
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const PeninsulaMap: React.FC<PeninsulaMapProps> = ({
  state,
  params,
  worstSouthwardPeakKm,
}) => {
  const [hoveredId, setHoveredId] = useState<MarkerId | null>(null);
  const [pinnedId, setPinnedId] = useState<MarkerId | null>(null);

  const activeMarkerId = pinnedId;

  // Negative frontlineDeltaKm moves south (+Y). Positive moves north (-Y).
  const flotDy = clamp(-state.frontlineDeltaKm * PX_PER_KM, -74, 74);
  const worstDy = clamp(-Math.min(0, worstSouthwardPeakKm) * PX_PER_KM, 0, 74);
  const isNorthGain = state.frontlineDeltaKm >= 0;
  const showBarrage = state.phase === 'INITIAL_BARRAGE' || state.tick <= 12;
  const showEscWarning = state.escalationLevel >= 2;
  const showCrisisRing = state.escalationLevel >= 3;

  const prcTriggerStability = Math.round(100 - params.chinaInterventionThreshold);
  const prcMargin = state.dprkRegimeStability - prcTriggerStability;

  const seoulColor =
    state.seoulIntegrity > 75
      ? '#10b981' // emerald
      : state.seoulIntegrity >= 40
        ? '#f59e0b' // amber
        : '#ef4444'; // red

  const pyongyangColor =
    state.dprkRegimeStability > 60
      ? '#ef4444'
      : state.dprkRegimeStability > 30
        ? '#f59e0b'
        : '#f97316';

  const markerDetails = useMemo<Record<MarkerId, MarkerDetail>>(
    () => ({
      seoul: {
        id: 'seoul',
        label: 'Seoul Capital Corridor',
        role: 'ROK Political / Economic Core',
        status:
          state.seoulIntegrity > 75
            ? 'INTACT'
            : state.seoulIntegrity >= 40
              ? 'STRESSED'
              : 'CRITICAL',
        statusClass:
          state.seoulIntegrity > 75
            ? 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10'
            : state.seoulIntegrity >= 40
              ? 'text-amber-400 border-amber-500/40 bg-amber-500/10'
              : 'text-red-400 border-red-500/40 bg-red-500/10',
        metrics: [
          { k: 'Integrity', v: `${state.seoulIntegrity.toFixed(1)}%` },
          { k: 'IAMD Interceptors', v: Math.round(state.rokUs.interceptors).toLocaleString() },
          { k: 'Global Shock', v: `${state.globalSupplyShock.toFixed(0)}/100` },
        ],
      },
      pyongyang: {
        id: 'pyongyang',
        label: 'Pyongyang C2 Node',
        role: 'DPRK Regime & Strategic Command',
        status:
          state.dprkRegimeStability > 60
            ? 'COHESIVE'
            : state.dprkRegimeStability > 30
              ? 'STRAINED'
              : 'FRACTURING',
        statusClass:
          state.dprkRegimeStability > 60
            ? 'text-red-300 border-red-500/40 bg-red-500/10'
            : state.dprkRegimeStability > 30
              ? 'text-amber-300 border-amber-500/40 bg-amber-500/10'
              : 'text-orange-300 border-orange-500/50 bg-orange-500/15',
        metrics: [
          { k: 'Regime Stability', v: `${state.dprkRegimeStability.toFixed(1)}%` },
          { k: 'DPRK Artillery', v: Math.round(state.dprk.artillery).toLocaleString() },
          { k: 'Escalation', v: `L${state.escalationLevel}` },
        ],
      },
      busan: {
        id: 'busan',
        label: 'Busan Port & Airhead',
        role: 'US Reinforcement Reception Hub',
        status: state.usReinforcementsArrived
          ? 'ARRIVED'
          : params.usAllianceCommitment < 10
            ? 'MINIMAL'
            : 'IN TRANSIT',
        statusClass: state.usReinforcementsArrived
          ? 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10'
          : 'text-zinc-300 border-zinc-700 bg-zinc-900',
        metrics: [
          { k: 'US Commitment', v: `${Math.round(params.usAllianceCommitment)}/100` },
          { k: 'ROK/US Manpower', v: `${Math.round(state.rokUs.manpower / 1000)}k` },
          { k: 'Theater Munitions', v: state.rokUs.munitions.toFixed(0) },
        ],
      },
      yalu: {
        id: 'yalu',
        label: 'Yalu / Tumen PRC Border',
        role: 'Northern Buffer Intervention Line',
        status: state.chinaEntered ? 'BUFFER ACTIVE' : 'MONITORING',
        statusClass: state.chinaEntered
          ? 'text-amber-300 border-red-500/50 bg-red-500/15'
          : 'text-zinc-300 border-zinc-700 bg-zinc-900',
        metrics: [
          { k: 'Trigger Level', v: `< ${prcTriggerStability}% stab` },
          {
            k: 'Collapse Margin',
            v: state.chinaEntered ? 'BREACHED' : `${Math.max(0, prcMargin).toFixed(1)} pts`,
            cls: state.chinaEntered ? 'text-red-400' : 'text-emerald-400',
          },
          { k: 'RUS Support', v: state.russiaIndirectActive ? 'ACTIVE' : 'INACTIVE' },
        ],
      },
      japan: {
        id: 'japan',
        label: 'Japan Rear Flank',
        role: 'Basing, IAMD & Logistics Corridor',
        status:
          params.japanLogisticsSupport >= 70
            ? 'FULL SURGE'
            : params.japanLogisticsSupport >= 40
              ? 'ACTIVE'
              : 'LIMITED',
        statusClass: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10',
        metrics: [
          { k: 'Logistics Index', v: `${Math.round(params.japanLogisticsSupport)}/100` },
          {
            k: 'Sortie / Resupply',
            v: `+${Math.round(params.japanLogisticsSupport * 0.22)}% boost`,
          },
          { k: 'ROK/US Airframes', v: `${Math.round(state.rokUs.airframes)}` },
        ],
      },
    }),
    [state, params, prcTriggerStability, prcMargin]
  );

  const activeDetail = activeMarkerId ? markerDetails[activeMarkerId] : null;

  const handleTogglePin = (id: MarkerId) => {
    setPinnedId((prev) => (prev === id ? null : id));
  };

  return (
    <div
      className={`relative flex h-full flex-col overflow-hidden rounded border bg-zinc-950/90 transition-colors ${
        showCrisisRing
          ? 'border-red-500/70 shadow-[0_0_24px_-8px_rgba(239,68,68,0.45)]'
          : showEscWarning
            ? 'border-amber-500/50'
            : 'border-zinc-800'
      }`}
    >
      {/* Inline scoped SVG animations so index.css stays untouched */}
      <style>{`
        @keyframes p38-dash {
          from { stroke-dashoffset: 24; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes p38-pulse {
          0% { transform: scale(0.92); opacity: 0.75; }
          70% { transform: scale(1.65); opacity: 0; }
          100% { transform: scale(1.65); opacity: 0; }
        }
        .p38-barrage-arc {
          stroke-dasharray: 4 4;
          animation: p38-dash 0.9s linear infinite;
        }
        .p38-pulse-ring {
          transform-box: fill-box;
          transform-origin: center;
          animation: p38-pulse 1.9s ease-out infinite;
        }
        .p38-pulse-fast {
          transform-box: fill-box;
          transform-origin: center;
          animation: p38-pulse 1.15s ease-out infinite;
        }
      `}</style>

      {/* Top header strip */}
      <div className="flex items-center justify-between border-b border-zinc-800/90 bg-zinc-900/40 px-3 py-2">
        <div className="flex items-center gap-1.5">
          <Crosshair className="h-3.5 w-3.5 text-cyan-400" />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-200">
            Peninsula Sector Map
          </span>
        </div>
        <span className="font-mono text-[10px] tabular-nums text-zinc-500">
          38°N · MDL {state.frontlineDeltaKm >= 0 ? '+' : ''}
          {state.frontlineDeltaKm.toFixed(1)} km
        </span>
      </div>

      {/* SVG Map Canvas */}
      <div className="relative flex-1 bg-[radial-gradient(circle_at_50%_45%,rgba(24,24,27,0.85),rgba(9,9,11,1))]">
        {/* Escalation warning badge */}
        {showEscWarning && (
          <div
            className={`pointer-events-none absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-wider backdrop-blur-xs ${
              showCrisisRing
                ? 'border-red-500/70 bg-red-950/85 text-red-200'
                : 'border-amber-500/60 bg-amber-950/80 text-amber-200'
            }`}
          >
            {showCrisisRing ? (
              <ShieldAlert className="h-3 w-3 text-red-400" />
            ) : (
              <AlertTriangle className="h-3 w-3 text-amber-400" />
            )}
            <span>
              {state.escalationLevel === 4
                ? 'L4 Strategic Breakdown'
                : state.escalationLevel === 3
                  ? 'L3 Tactical Nuclear Alert'
                  : 'L2 Nuclear Signaling'}
            </span>
          </div>
        )}

        {/* Click hint */}
        <div className="pointer-events-none absolute top-2.5 right-2.5 z-10 rounded border border-zinc-800/80 bg-zinc-950/80 px-1.5 py-0.5 font-mono text-[9px] text-zinc-500">
          Click nodes to inspect
        </div>

        <svg
          viewBox="0 0 380 450"
          className="h-full max-h-[430px] w-full select-none"
          role="img"
          aria-label="Interactive stylized tactical map of the Korean Peninsula"
          onClick={() => setPinnedId(null)}
        >
          <defs>
            <clipPath id="p38-peninsula-clip">
              <path d={PENINSULA_PATH} />
            </clipPath>

            <filter id="p38-flot-glow" x="-20%" y="-80%" width="140%" height="260%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <pattern
              id="p38-grid"
              width="28"
              height="28"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 28 0 L 0 0 0 28"
                fill="none"
                stroke="#27272a"
                strokeOpacity="0.35"
                strokeWidth="0.6"
              />
            </pattern>

            <pattern
              id="p38-prc-hatch"
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="10"
                stroke={state.chinaEntered ? '#ef4444' : '#3f3f46'}
                strokeOpacity={state.chinaEntered ? '0.28' : '0.18'}
                strokeWidth="2"
              />
            </pattern>
          </defs>

          {/* Tactical grid */}
          <rect width="380" height="450" fill="url(#p38-grid)" />

          {/* Subtle Manchuria / PRC backdrop north of Yalu-Tumen */}
          <path
            d={MANCHURIA_BAND_PATH}
            fill={state.chinaEntered ? '#450a0a' : '#18181b'}
            fillOpacity={state.chinaEntered ? 0.55 : 0.45}
          />
          <path d={MANCHURIA_BAND_PATH} fill="url(#p38-prc-hatch)" />
          <text
            x="18"
            y="28"
            fill={state.chinaEntered ? '#fca5a5' : '#52525b'}
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="1.6"
          >
            {state.chinaEntered ? 'PRC BUFFER ACTIVE' : 'PRC / MANCHURIA'}
          </text>

          {/* Sea labels */}
          <text
            x="24"
            y="302"
            fill="#3f3f46"
            fontSize="8.5"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="1.2"
          >
            YELLOW
          </text>
          <text
            x="32"
            y="313"
            fill="#3f3f46"
            fontSize="8.5"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="1.2"
          >
            SEA
          </text>
          <text
            x="278"
            y="206"
            fill="#3f3f46"
            fontSize="8.5"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="1.2"
          >
            EAST SEA
          </text>

          {/* Subtle Japan rear edge */}
          <path
            d={JAPAN_SILHOUETTE_PATH}
            fill="#18181b"
            fillOpacity="0.85"
            stroke="#27272a"
            strokeWidth="1"
          />
          {/* Logistics flow line from Japan flank to Busan */}
          <path
            d="M 336 374 Q 284 374, 224 368"
            fill="none"
            stroke="#06b6d4"
            strokeOpacity={0.2 + (params.japanLogisticsSupport / 100) * 0.55}
            strokeWidth="1.2"
            strokeDasharray="3 4"
            className="p38-barrage-arc"
          />

          {/* Peninsula Base Landmass */}
          <path
            d={PENINSULA_PATH}
            fill="#121215"
            stroke="#3f3f46"
            strokeWidth="1.4"
          />

          {/* Subtle Jeju Island */}
          <ellipse
            cx="128"
            cy="420"
            rx="16"
            ry="6.5"
            fill="#121215"
            stroke="#3f3f46"
            strokeWidth="1.1"
          />

          {/* Subtle North / South shading inside clipped peninsula */}
          <g clipPath="url(#p38-peninsula-clip)">
            {/* North of MDL base tint */}
            <rect x="0" y="0" width="380" height={MDL_BASE_Y + 2} fill="#7f1d1d" fillOpacity="0.16" />
            {/* South of MDL base tint */}
            <rect x="0" y={MDL_BASE_Y - 12} width="380" height="240" fill="#064e3b" fillOpacity="0.14" />

            {/* Territory gained/lost shaded band relative to MDL */}
            {Math.abs(state.frontlineDeltaKm) > 0.2 && (
              <path
                d={deltaZonePath(flotDy)}
                fill={isNorthGain ? '#10b981' : '#ef4444'}
                fillOpacity={0.28}
              />
            )}

            {/* Worst Southward Peak faint reference line */}
            {worstSouthwardPeakKm < -0.5 && (
              <path
                d={mdlCurve(worstDy)}
                fill="none"
                stroke="#f87171"
                strokeOpacity="0.6"
                strokeWidth="1.1"
                strokeDasharray="2 3"
              />
            )}

            {/* Live glowing FLOT line */}
            <path
              d={mdlCurve(flotDy)}
              fill="none"
              stroke={isNorthGain ? '#34d399' : '#f87171'}
              strokeWidth="2.4"
              filter="url(#p38-flot-glow)"
            />
          </g>

          {/* Static 38th / MDL (0 km) reference line extending slightly outside coast */}
          <path
            d="M 86 242 C 122 238, 178 232, 250 227"
            fill="none"
            stroke="#a1a1aa"
            strokeOpacity="0.65"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <text
            x="255"
            y="229"
            fill="#71717a"
            fontSize="8"
            fontFamily="JetBrains Mono, monospace"
          >
            MDL 0km
          </text>

          {/* Yalu / Tumen River Northern Border highlight */}
          <path
            d={NORTH_BORDER_PATH}
            fill="none"
            stroke={state.chinaEntered ? '#f59e0b' : '#52525b'}
            strokeWidth={state.chinaEntered ? '2.4' : '1.4'}
            strokeDasharray={state.chinaEntered ? '5 3' : undefined}
            className={state.chinaEntered ? 'p38-barrage-arc' : undefined}
          />

          {/* Phase: INITIAL_BARRAGE artillery/missile arcs from North of MDL to Seoul */}
          {showBarrage && (
            <g opacity={0.9}>
              <path
                d="M 122 214 Q 124 242, 144 269"
                fill="none"
                stroke="#ef4444"
                strokeWidth="1.3"
                className="p38-barrage-arc"
              />
              <path
                d="M 154 208 Q 160 238, 148 269"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="1.2"
                className="p38-barrage-arc"
              />
              <path
                d="M 184 204 Q 178 242, 152 271"
                fill="none"
                stroke="#f97316"
                strokeWidth="1.1"
                className="p38-barrage-arc"
              />
            </g>
          )}

          {/* Escalation >= 3: pulsing red alert ring around crisis zone */}
          {showCrisisRing && (
            <g>
              <circle
                cx="148"
                cy={clamp(MDL_BASE_Y + flotDy * 0.5, 175, 275)}
                r="46"
                fill="#ef4444"
                fillOpacity="0.08"
                stroke="#ef4444"
                strokeWidth="1.4"
                className="p38-pulse-fast"
              />
              <circle
                cx="148"
                cy={clamp(MDL_BASE_Y + flotDy * 0.5, 175, 275)}
                r="26"
                fill="none"
                stroke="#f97316"
                strokeOpacity="0.65"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            </g>
          )}

          {/* Interactive Marker: Yalu / PRC Border */}
          <g
            transform="translate(172, 74)"
            className="cursor-pointer"
            onMouseEnter={() => setHoveredId('yalu')}
            onMouseLeave={() => setHoveredId(null)}
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePin('yalu');
            }}
          >
            {state.chinaEntered && (
              <circle r="11" fill="none" stroke="#f59e0b" strokeWidth="1.5" className="p38-pulse-fast" />
            )}
            {(hoveredId === 'yalu' || pinnedId === 'yalu') && (
              <circle r="9" fill="none" stroke="#fbbf24" strokeOpacity="0.65" strokeWidth="1" />
            )}
            <circle
              r={pinnedId === 'yalu' ? 6 : 4.5}
              fill={state.chinaEntered ? '#ef4444' : '#27272a'}
              stroke={state.chinaEntered ? '#fbbf24' : '#a1a1aa'}
              strokeWidth="1.5"
            />
            <text
              x="9"
              y="3"
              fill={state.chinaEntered ? '#fbbf24' : '#a1a1aa'}
              fontSize="8.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight={state.chinaEntered ? 700 : 500}
            >
              YALU {!state.chinaEntered && prcMargin < 20 ? `(${Math.max(0, prcMargin).toFixed(0)}%)` : ''}
            </text>
          </g>

          {/* Interactive Marker: Pyongyang */}
          <g
            transform="translate(128, 176)"
            className="cursor-pointer"
            onMouseEnter={() => setHoveredId('pyongyang')}
            onMouseLeave={() => setHoveredId(null)}
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePin('pyongyang');
            }}
          >
            <circle
              r="9"
              fill="none"
              stroke={pyongyangColor}
              strokeWidth="1.2"
              className="p38-pulse-ring"
            />
            {(hoveredId === 'pyongyang' || pinnedId === 'pyongyang') && (
              <circle r="9" fill="none" stroke={pyongyangColor} strokeOpacity="0.7" strokeWidth="1.2" />
            )}
            <circle
              r={pinnedId === 'pyongyang' ? 5.5 : 4.2}
              fill={pyongyangColor}
              stroke="#09090b"
              strokeWidth="1.2"
            />
            <text
              x="-8"
              y="-9"
              textAnchor="middle"
              fill="#e4e4e7"
              fontSize="8.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight={600}
            >
              PYONGYANG
            </text>
          </g>

          {/* Interactive Marker: Seoul */}
          <g
            transform="translate(148, 272)"
            className="cursor-pointer"
            onMouseEnter={() => setHoveredId('seoul')}
            onMouseLeave={() => setHoveredId(null)}
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePin('seoul');
            }}
          >
            <circle
              r="11"
              fill="none"
              stroke={seoulColor}
              strokeWidth="1.5"
              className={state.seoulIntegrity < 55 ? 'p38-pulse-fast' : 'p38-pulse-ring'}
            />
            {(hoveredId === 'seoul' || pinnedId === 'seoul') && (
              <circle r="9.5" fill="none" stroke={seoulColor} strokeOpacity="0.75" strokeWidth="1.2" />
            )}
            <circle
              r={pinnedId === 'seoul' ? 6 : 4.8}
              fill={seoulColor}
              stroke="#09090b"
              strokeWidth="1.2"
            />
            <text
              x="11"
              y="3"
              fill="#f4f4f5"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
              fontWeight={700}
            >
              SEOUL {Math.round(state.seoulIntegrity)}%
            </text>
          </g>

          {/* Interactive Marker: Busan */}
          <g
            transform="translate(218, 368)"
            className="cursor-pointer"
            onMouseEnter={() => setHoveredId('busan')}
            onMouseLeave={() => setHoveredId(null)}
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePin('busan');
            }}
          >
            {state.usReinforcementsArrived && (
              <circle r="9" fill="none" stroke="#06b6d4" strokeWidth="1.2" className="p38-pulse-ring" />
            )}
            {(hoveredId === 'busan' || pinnedId === 'busan') && (
              <circle r="8.5" fill="none" stroke="#22d3ee" strokeOpacity="0.75" strokeWidth="1.2" />
            )}
            <rect
              x="-4"
              y="-4"
              width="8"
              height="8"
              rx="1.5"
              fill={state.usReinforcementsArrived ? '#06b6d4' : '#3f3f46'}
              stroke={state.usReinforcementsArrived ? '#cffafe' : '#71717a'}
              strokeWidth="1"
            />
            <text
              x="-9"
              y="14"
              textAnchor="middle"
              fill={state.usReinforcementsArrived ? '#67e8f9' : '#a1a1aa'}
              fontSize="8"
              fontFamily="JetBrains Mono, monospace"
              fontWeight={600}
            >
              BUSAN · {state.usReinforcementsArrived ? 'US REINF' : 'TRANSIT'}
            </text>
          </g>

          {/* Interactive Marker: Japan Rear Flank */}
          <g
            transform="translate(338, 374)"
            className="cursor-pointer"
            onMouseEnter={() => setHoveredId('japan')}
            onMouseLeave={() => setHoveredId(null)}
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePin('japan');
            }}
          >
            {(hoveredId === 'japan' || pinnedId === 'japan') && (
              <circle r="8.5" fill="none" stroke="#22d3ee" strokeOpacity="0.75" strokeWidth="1.2" />
            )}
            <circle
              r={pinnedId === 'japan' ? 5.5 : 4.2}
              fill="#06b6d4"
              fillOpacity={0.35 + (params.japanLogisticsSupport / 100) * 0.65}
              stroke="#22d3ee"
              strokeWidth="1.2"
            />
            <text
              x="-4"
              y="-10"
              textAnchor="middle"
              fill="#67e8f9"
              fontSize="7.8"
              fontFamily="JetBrains Mono, monospace"
              fontWeight={600}
            >
              JPN FLANK
            </text>
            <text
              x="-4"
              y="14"
              textAnchor="middle"
              fill="#71717a"
              fontSize="7.5"
              fontFamily="JetBrains Mono, monospace"
            >
              LOG {Math.round(params.japanLogisticsSupport)}
            </text>
          </g>

          {/* Territory label hint */}
          <text
            x="170"
            y="138"
            textAnchor="middle"
            fill="#71717a"
            fillOpacity="0.65"
            fontSize="8.5"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="2"
          >
            DPRK
          </text>
          <text
            x="182"
            y="328"
            textAnchor="middle"
            fill="#71717a"
            fillOpacity="0.65"
            fontSize="8.5"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="2"
          >
            ROK
          </text>
        </svg>
      </div>

      {/* Dedicated Fixed-Height Node Inspector Row (never overlaps map) */}
      <div className="flex h-[96px] shrink-0 flex-col justify-center border-t border-zinc-800 bg-zinc-950 px-3 py-2">
        {activeDetail ? (
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-zinc-100">
                    {activeDetail.label}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[8.5px] font-semibold ${activeDetail.statusClass}`}
                  >
                    {activeDetail.status}
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] text-zinc-500">{activeDetail.role}</div>
              </div>
              <button
                type="button"
                onClick={() => setPinnedId(null)}
                className="shrink-0 rounded border border-zinc-800 bg-zinc-900 p-0.5 text-zinc-400 transition-colors hover:border-zinc-600 hover:text-zinc-200 cursor-pointer"
                aria-label="Close node inspector"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5 border-t border-zinc-800/80 pt-1.5 font-mono text-[9.5px] tabular-nums">
              {activeDetail.metrics.map((m) => (
                <div key={m.k}>
                  <div className="text-zinc-500">{m.k}</div>
                  <div className={`font-semibold ${m.cls ?? 'text-zinc-200'}`}>{m.v}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] text-zinc-500">
            <Info className="h-3 w-3 shrink-0" />
            <span>Click any node on the map to inspect its status.</span>
          </div>
        )}
      </div>

      {/* Always-Visible Docked Map Key */}
      {(() => {
        const hasTerritorialDelta = Math.abs(state.frontlineDeltaKm) > 0.2;
        const hasWorstPeak = worstSouthwardPeakKm < -0.5;
        const strikesActive = showBarrage || state.escalationLevel >= 1;
        const statusStressed = state.seoulIntegrity < 75 || state.dprkRegimeStability < 40;
        const flotStroke = isNorthGain ? '#34d399' : '#f87171';

        const keyItemClass = (active: boolean, activeClass: string) =>
          `flex items-start gap-2 rounded border px-2 py-1.5 transition-colors ${
            active
              ? activeClass
              : 'border-zinc-800/70 bg-zinc-900/35 text-zinc-400'
          }`;

        return (
          <div className="border-t border-zinc-800 bg-zinc-950/95 px-2.5 py-2 font-mono">
            <div className="mb-1.5 flex items-center justify-between px-0.5">
              <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Map Key
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {/* MDL (0 km) */}
              <div className={keyItemClass(false, '')}>
                <svg
                  width="20"
                  height="10"
                  viewBox="0 0 20 10"
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  <line
                    x1="1"
                    y1="5"
                    x2="19"
                    y2="5"
                    stroke="#a1a1aa"
                    strokeOpacity="0.7"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                </svg>
                <div className="flex flex-col text-[9px] leading-tight">
                  <strong className="font-semibold text-zinc-300">MDL (0 km)</strong>
                  <span className="text-zinc-500">DMZ border</span>
                </div>
              </div>

              {/* FLOT */}
              <div
                className={keyItemClass(
                  hasTerritorialDelta,
                  isNorthGain
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-red-500/40 bg-red-500/10 text-red-200'
                )}
              >
                <svg
                  width="20"
                  height="10"
                  viewBox="0 0 20 10"
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  <line
                    x1="1"
                    y1="5"
                    x2="19"
                    y2="5"
                    stroke={flotStroke}
                    strokeWidth="3.5"
                    strokeOpacity="0.28"
                    strokeLinecap="round"
                  />
                  <line
                    x1="1"
                    y1="5"
                    x2="19"
                    y2="5"
                    stroke={flotStroke}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="flex flex-col text-[9px] leading-tight">
                  <strong className={`font-semibold ${hasTerritorialDelta ? '' : 'text-zinc-300'}`}>
                    FLOT
                  </strong>
                  <span className={hasTerritorialDelta ? 'opacity-80' : 'text-zinc-500'}>
                    Current frontline
                  </span>
                </div>
              </div>

              {/* Worst South Peak */}
              <div
                className={keyItemClass(
                  hasWorstPeak,
                  'border-red-500/35 bg-red-500/8 text-red-200'
                )}
              >
                <svg
                  width="20"
                  height="10"
                  viewBox="0 0 20 10"
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  <line
                    x1="1"
                    y1="5"
                    x2="19"
                    y2="5"
                    stroke="#f87171"
                    strokeOpacity={hasWorstPeak ? '0.85' : '0.55'}
                    strokeWidth="1.1"
                    strokeDasharray="2 2.5"
                  />
                </svg>
                <div className="flex flex-col text-[9px] leading-tight">
                  <strong className={`font-semibold ${hasWorstPeak ? '' : 'text-zinc-300'}`}>
                    Worst South Peak
                  </strong>
                  <span className={hasWorstPeak ? 'opacity-80' : 'text-zinc-500'}>
                    Deepest DPRK push
                  </span>
                </div>
              </div>

              {/* Territorial Delta */}
              <div
                className={keyItemClass(
                  hasTerritorialDelta,
                  isNorthGain
                    ? 'border-emerald-500/35 bg-emerald-500/8 text-emerald-200'
                    : 'border-red-500/35 bg-red-500/8 text-red-200'
                )}
              >
                <svg
                  width="20"
                  height="10"
                  viewBox="0 0 20 10"
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  <rect
                    x="1"
                    y="1.5"
                    width="18"
                    height="7"
                    rx="1"
                    fill={isNorthGain ? '#10b981' : '#ef4444'}
                    fillOpacity={hasTerritorialDelta ? '0.38' : '0.24'}
                    stroke={isNorthGain ? '#34d399' : '#f87171'}
                    strokeOpacity="0.45"
                    strokeWidth="0.7"
                  />
                </svg>
                <div className="flex flex-col text-[9px] leading-tight">
                  <strong className={`font-semibold ${hasTerritorialDelta ? '' : 'text-zinc-300'}`}>
                    Territorial Delta
                  </strong>
                  <span className={hasTerritorialDelta ? 'opacity-80' : 'text-zinc-500'}>
                    Gain/loss vs. MDL
                  </span>
                </div>
              </div>

              {/* Seoul / Pyongyang Status */}
              <div
                className={keyItemClass(
                  statusStressed,
                  'border-amber-500/35 bg-amber-500/8 text-amber-200'
                )}
              >
                <svg
                  width="20"
                  height="12"
                  viewBox="0 0 20 12"
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  <circle cx="4" cy="6" r="3" fill="none" stroke="#10b981" strokeOpacity="0.7" strokeWidth="1" />
                  <circle cx="4" cy="6" r="1.4" fill="#10b981" />
                  <circle cx="10" cy="6" r="3" fill="none" stroke="#f59e0b" strokeOpacity="0.7" strokeWidth="1" />
                  <circle cx="10" cy="6" r="1.4" fill="#f59e0b" />
                  <circle cx="16" cy="6" r="3" fill="none" stroke="#ef4444" strokeOpacity="0.7" strokeWidth="1" />
                  <circle cx="16" cy="6" r="1.4" fill="#ef4444" />
                </svg>
                <div className="flex flex-col text-[9px] leading-tight">
                  <strong className={`font-semibold ${statusStressed ? '' : 'text-zinc-300'}`}>
                    Seoul / Pyongyang
                  </strong>
                  <span className={statusStressed ? 'opacity-80' : 'text-zinc-500'}>
                    &gt;75% · 40–75% · &lt;40%
                  </span>
                </div>
              </div>

              {/* Barrage / Strikes */}
              <div
                className={keyItemClass(
                  strikesActive,
                  'border-amber-500/45 bg-amber-500/10 text-amber-200'
                )}
              >
                <svg
                  width="20"
                  height="12"
                  viewBox="0 0 20 12"
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    d="M 1 10 Q 10 0, 19 9"
                    fill="none"
                    stroke={strikesActive ? '#f59e0b' : '#ef4444'}
                    strokeOpacity={strikesActive ? '1' : '0.65'}
                    strokeWidth="1.4"
                    strokeDasharray="3 2.5"
                    className={strikesActive ? 'p38-barrage-arc' : undefined}
                  />
                </svg>
                <div className="flex flex-col text-[9px] leading-tight">
                  <strong className={`font-semibold ${strikesActive ? '' : 'text-zinc-300'}`}>
                    Barrage / Strikes
                  </strong>
                  <span className={strikesActive ? 'opacity-80' : 'text-zinc-500'}>
                    Active fire arcs
                  </span>
                </div>
              </div>

              {/* PRC Buffer (full width row in 2-col grid) */}
              <div
                className={`sm:col-span-2 ${keyItemClass(
                  state.chinaEntered,
                  'border-red-500/55 bg-red-950/50 text-amber-200'
                )}`}
              >
                <svg
                  width="20"
                  height="10"
                  viewBox="0 0 20 10"
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  <rect
                    x="1"
                    y="1.5"
                    width="18"
                    height="7"
                    rx="1"
                    fill={state.chinaEntered ? '#7f1d1d' : '#18181b'}
                    fillOpacity={state.chinaEntered ? '0.65' : '0.8'}
                    stroke={state.chinaEntered ? '#f59e0b' : '#52525b'}
                    strokeWidth="1.2"
                    strokeDasharray={state.chinaEntered ? '3 2' : undefined}
                  />
                </svg>
                <div className="flex flex-1 flex-col text-[9px] leading-tight">
                  <strong className={`font-semibold ${state.chinaEntered ? 'text-amber-300' : 'text-zinc-300'}`}>
                    PRC Buffer
                  </strong>
                  <span className={state.chinaEntered ? 'text-red-200/90' : 'text-zinc-500'}>
                    China intervention zone (Yalu/Tumen)
                  </span>
                </div>
                {state.chinaEntered && (
                  <span className="shrink-0 self-center rounded border border-amber-500/50 bg-amber-500/15 px-1 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-amber-300">
                    Active
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
