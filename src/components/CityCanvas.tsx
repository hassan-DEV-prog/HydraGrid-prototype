import { useMemo } from 'react';
import { CITY } from '../lib/city';
import type { HydraNode, SimulationSnapshot } from '../lib/types';
import type { LayerState } from './LayerSelector';
import RainCanvas from './RainCanvas';

interface Props {
  snapshot: SimulationSnapshot;
  layers: LayerState;
  onSelectNode: (node: HydraNode) => void;
  selectedNodeId?: string | null;
  optimizationPoints?: { x: number; y: number }[];
  compact?: boolean;
}

function statusColor(status: 'ok' | 'strained' | 'overloaded') {
  if (status === 'overloaded') return '#ff3b3b';
  if (status === 'strained') return '#f0a84e';
  return '#4ade9c';
}

// Node ring colour ramps from cyan (plenty of headroom) through amber
// (filling up) to red (near capacity) — the same visual language as the
// drain status colours, so the whole map reads with one consistent code.
function fillRingColor(fill: number) {
  if (fill >= 0.86) return '#ff5c5c';
  if (fill >= 0.6) return '#f0a84e';
  return '#5eead4';
}

export default function CityCanvas({ snapshot, layers, onSelectNode, selectedNodeId, optimizationPoints, compact }: Props) {
  const { width, height, zones, blocks, roads, nodes, drains, infiltrationZones } = CITY;
  const { mode, drainStates, floodedZones, nodeStates, rainfall, running } = snapshot;
  const isExtreme = rainfall === 'extreme';
  const stormActive = running || snapshot.elapsedSec > 0;

  const flowSources = useMemo(() => {
    // A few illustrative "water is moving toward this node" source points,
    // derived deterministically from each node's position.
    const map = new Map<string, { x: number; y: number }[]>();
    nodes.forEach((n) => {
      map.set(n.id, [
        { x: n.x - 55, y: n.y - 30 },
        { x: n.x + 60, y: n.y - 18 },
        { x: n.x - 20, y: n.y + 55 },
      ]);
    });
    return map;
  }, [nodes]);

  // Nearest infiltration zone per node — used to draw an illustrative
  // "redistribution route" when a node is overflowing, echoing the AI
  // panel's "Activate redistribution route" recommendation.
  const nearestInfiltration = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    nodes.forEach((n) => {
      let best: { x: number; y: number } | null = null;
      let bestDist = Infinity;
      infiltrationZones.forEach((iz) => {
        const d = (iz.x - n.x) ** 2 + (iz.y - n.y) ** 2;
        if (d < bestDist) {
          bestDist = d;
          best = { x: iz.x, y: iz.y };
        }
      });
      if (best) map.set(n.id, best);
    });
    return map;
  }, [nodes, infiltrationZones]);

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-white/[0.06] bg-[#050b13]">
      {/* monsoon sky + drifting cloud texture */}
      <div className="absolute inset-0 bg-storm-sky pointer-events-none" />
      <div
        className="absolute inset-0 opacity-[0.14] pointer-events-none storm-clouds"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 320px 140px at 10% 10%, rgba(63,169,221,0.5), transparent 60%), radial-gradient(ellipse 260px 120px at 70% 5%, rgba(63,169,221,0.35), transparent 60%)',
          backgroundSize: '600px 300px',
        }}
      />
      {/* base grid texture */}
      <div className="absolute inset-0 bg-grid bg-[length:28px_28px] opacity-30 pointer-events-none" />

      {/* lightning flash — only during extreme, running weather */}
      {isExtreme && stormActive && (
        <div className="absolute inset-0 bg-white pointer-events-none lightning-layer mix-blend-overlay" />
      )}

      <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 w-full h-full">
        <defs>
          <radialGradient id="cityVignette" cx="50%" cy="35%" r="75%">
            <stop offset="0%" stopColor="#0f1922" stopOpacity="0" />
            <stop offset="100%" stopColor="#02050a" stopOpacity="0.7" />
          </radialGradient>
          <linearGradient id="nodeGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="100%" stopColor="#2dd4bf" />
          </linearGradient>
        </defs>

        {/* zone low-lying tint */}
        {layers.floodRisk &&
          zones.map((z) => (
            <rect
              key={`zonebg-${z.index}`}
              x={z.x}
              y={z.y}
              width={z.w}
              height={z.h}
              fill={z.lowLying ? '#0e2a38' : 'transparent'}
              opacity={z.lowLying ? 0.4 : 0}
            />
          ))}

        {/* faint zone identifiers — grounds the abstract grid as a real,
            zoned digital twin rather than an anonymous canvas */}
        {zones.map((z) => (
          <text
            key={`zonelabel-${z.index}`}
            x={z.x + 8}
            y={z.y + 14}
            className="fill-slate-500"
            opacity={0.3}
            style={{ fontSize: 8, fontFamily: 'IBM Plex Mono, monospace', letterSpacing: 0.5 }}
          >
            {z.id.toUpperCase()}
            {z.lowLying ? ' · LOW-LYING' : ''}
          </text>
        ))}

        {/* roads */}
        {layers.drainageNetwork &&
          roads.map((r, i) => (
            <line
              key={`road-${i}`}
              x1={r.x1}
              y1={r.y1}
              x2={r.x2}
              y2={r.y2}
              stroke={r.major ? '#1c2b38' : '#16232e'}
              strokeWidth={r.major ? 5 : 2.5}
              strokeLinecap="round"
            />
          ))}
        {!layers.drainageNetwork &&
          roads
            .filter((r) => r.major)
            .map((r, i) => (
              <line key={`road-min-${i}`} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} stroke="#16232e" strokeWidth={3} />
            ))}

        {/* blocks: buildings / parks / lots, each with a subtle contextual texture */}
        {blocks.map((b, i) => {
          if (b.kind === 'park') {
            const cx = b.x + b.w / 2;
            const cy = b.y + b.h / 2;
            return (
              <g key={`blk-${i}`}>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={6} fill="#0f221c" stroke="#1a352b" strokeWidth={1} />
                {/* faint "vegetation" hint */}
                <circle cx={cx} cy={cy} r={Math.min(b.w, b.h) * 0.22} fill="#2dd4bf" opacity={0.05} />
                <circle cx={cx - b.w * 0.18} cy={cy + b.h * 0.15} r={Math.min(b.w, b.h) * 0.12} fill="#2dd4bf" opacity={0.04} />
              </g>
            );
          }
          if (b.kind === 'lot') {
            return (
              <g key={`blk-${i}`}>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={3} fill="#0b141d" stroke="#16232e" strokeWidth={1} />
                {/* faint pavement hatch */}
                <path
                  d={`M${b.x},${b.y + b.h} L${b.x + b.w},${b.y} M${b.x},${b.y + b.h * 0.5} L${b.x + b.w * 0.5},${b.y}`}
                  stroke="#20303c"
                  strokeWidth={1}
                  opacity={0.35}
                />
              </g>
            );
          }
          const shade = 10 + ((b.height ?? 10) % 18);
          return (
            <g key={`blk-${i}`}>
              <rect
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx={2}
                fill={`rgb(${18 + shade}, ${26 + shade}, ${35 + shade})`}
                stroke="#080f16"
                strokeWidth={1}
              />
              {/* faint top highlight to suggest a footprint catching light — digital-twin feel */}
              <line x1={b.x + 1.5} y1={b.y + 1.5} x2={b.x + b.w - 1.5} y2={b.y + 1.5} stroke="#5b7386" strokeWidth={1} opacity={0.18} />
            </g>
          );
        })}

        {/* infiltration zones */}
        {layers.infiltration &&
          infiltrationZones.map((iz, i) => (
            <circle
              key={`infil-${i}`}
              cx={iz.x}
              cy={iz.y}
              r={iz.r}
              fill="#2dd4bf"
              opacity={mode === 'hydragrid' ? 0.1 : 0.04}
              stroke="#2dd4bf"
              strokeOpacity={0.3}
              strokeDasharray="4 5"
            />
          ))}

        {/* storm drains */}
        {layers.drainageNetwork &&
          drains.map((d, i) => {
            const state = drainStates[d.zoneIndex];
            const color = state ? statusColor(state.status) : '#4ade9c';
            return (
              <g key={`drain-${i}`}>
                <rect x={d.x - 7} y={d.y - 3} width={14} height={6} rx={2} fill="#050a0e" stroke={color} strokeWidth={1.4} />
                <circle cx={d.x} cy={d.y} r={2} fill={color} style={{ animation: 'soft-pulse 1.6s ease-in-out infinite' }} />
              </g>
            );
          })}

        {/* flood overlay per zone, with monsoon puddle ripples on the worst-hit zones */}
        {layers.floodRisk &&
          zones.map((z) => {
            const state = drainStates[z.index];
            if (!state || state.load <= 0.05) return null;
            const isFlooded = floodedZones.has(z.index);
            const opacity = Math.min(0.68, state.load * (isFlooded ? 0.55 : 0.32));
            const color = mode === 'hydragrid' ? '#2472c9' : statusColor(state.status);
            const cx = z.x + z.w / 2;
            const cy = z.y + z.h / 2;
            return (
              <g key={`flood-${z.index}`}>
                <rect
                  x={z.x + 6}
                  y={z.y + 6}
                  width={z.w - 12}
                  height={z.h - 12}
                  rx={10}
                  fill={color}
                  opacity={opacity}
                  stroke={isFlooded ? '#ff3b3b' : 'transparent'}
                  strokeWidth={isFlooded ? 1.4 : 0}
                  strokeOpacity={0.6}
                  style={{ transition: 'opacity 0.4s ease' }}
                />
                {isFlooded && stormActive && (
                  <>
                    <circle cx={cx} cy={cy} r={10} fill="none" stroke="#ff3b3b" strokeWidth={1.2} opacity={0.5} className="ripple" />
                    <circle
                      cx={cx - 30}
                      cy={cy + 20}
                      r={8}
                      fill="none"
                      stroke="#ff3b3b"
                      strokeWidth={1}
                      opacity={0.4}
                      className="ripple"
                      style={{ animationDelay: '0.8s' }}
                    />
                  </>
                )}
              </g>
            );
          })}

        {/* HydraGrid flow lines toward active nodes, with a moving glow
            pulse riding each line to show water actively in transit */}
        {mode === 'hydragrid' &&
          layers.nodes &&
          nodes.map((n) => {
            const state = nodeStates[n.id];
            if (!state || state.fill <= 0.03) return null;
            const sources = flowSources.get(n.id) ?? [];
            return sources.map((s, si) => {
              const dur = 1.1 + si * 0.15;
              return (
                <g key={`flow-${n.id}-${si}`}>
                  <line
                    x1={s.x}
                    y1={s.y}
                    x2={n.x}
                    y2={n.y}
                    stroke="#5eead4"
                    strokeWidth={1.4}
                    strokeDasharray="6 6"
                    opacity={0.3 + state.fill * 0.35}
                    className="flow-line"
                  />
                  <circle r={2.2} fill="#a7f3e8" opacity={0.9}>
                    <animateMotion dur={`${dur}s`} repeatCount="indefinite" path={`M${s.x},${s.y} L${n.x},${n.y}`} />
                  </circle>
                </g>
              );
            });
          })}

        {/* Redistribution routes: overflowing nodes visibly ship water to
            the nearest infiltration zone — the map-level echo of the AI
            panel's "activate redistribution route" recommendation. */}
        {mode === 'hydragrid' &&
          layers.nodes &&
          nodes.map((n) => {
            const state = nodeStates[n.id];
            if (!state?.redistributing) return null;
            const target = nearestInfiltration.get(n.id);
            if (!target) return null;
            return (
              <g key={`redist-${n.id}`}>
                <line
                  x1={n.x}
                  y1={n.y}
                  x2={target.x}
                  y2={target.y}
                  stroke="#f0a84e"
                  strokeWidth={1.6}
                  strokeDasharray="3 5"
                  opacity={0.55}
                  className="flow-line"
                />
                <circle r={2.6} fill="#ffcf87">
                  <animateMotion dur="1s" repeatCount="indefinite" path={`M${n.x},${n.y} L${target.x},${target.y}`} />
                </circle>
              </g>
            );
          })}

        {/* HydraGrid nodes with fill-proportional colour-ramped ring meters */}
        {layers.nodes &&
          nodes.map((n) => {
            const state = nodeStates[n.id];
            const fill = mode === 'hydragrid' ? state?.fill ?? 0 : 0;
            const active = mode === 'hydragrid';
            const isSelected = selectedNodeId === n.id;
            const critical = active && (state?.redistributing ?? false);
            const ringColor = active ? fillRingColor(fill) : '#3a4a56';
            const r = 8;
            return (
              <g
                key={n.id}
                transform={`translate(${n.x}, ${n.y})`}
                onClick={() => onSelectNode(n)}
                className="cursor-pointer"
              >
                {active && (
                  <circle
                    r={r + 6}
                    fill="none"
                    stroke={critical ? '#ff3b3b' : '#5eead4'}
                    strokeWidth={1}
                    opacity={0.35}
                    style={{
                      animation: critical ? 'siren-pulse 0.9s ease-in-out infinite' : 'pulse-node 2.4s ease-in-out infinite',
                      transformOrigin: 'center',
                    }}
                  />
                )}
                {/* background capacity track */}
                {active && <circle r={r - 2.5} fill="none" stroke="#1c2b38" strokeWidth={3} />}
                <circle r={r} fill="#050c10" stroke={active ? (critical ? '#ff3b3b' : 'url(#nodeGlow)') : '#3a4a56'} strokeWidth={2} />
                {active && (
                  <circle
                    r={r - 2.5}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth={3}
                    strokeDasharray={`${fill * (2 * Math.PI * (r - 2.5))} 999`}
                    transform="rotate(-90)"
                    strokeLinecap="round"
                    style={{ transition: 'stroke 0.3s ease' }}
                  />
                )}
                {isSelected && <circle r={r + 11} fill="none" stroke="#f0a84e" strokeWidth={1.5} strokeDasharray="3 3" />}
                {!compact && (
                  <text y={-r - 8} textAnchor="middle" className="fill-slate-400" style={{ fontSize: 8, fontFamily: 'IBM Plex Mono, monospace' }}>
                    {n.id}
                  </text>
                )}
                {!compact && active && fill > 0.03 && (
                  <text
                    y={r + 12}
                    textAnchor="middle"
                    style={{ fontSize: 7, fontFamily: 'IBM Plex Mono, monospace', fill: ringColor }}
                  >
                    {Math.round(fill * 100)}%
                  </text>
                )}
              </g>
            );
          })}

        {/* optimization suggestion markers */}
        {optimizationPoints?.map((p, i) => (
          <g key={`opt-${i}`} transform={`translate(${p.x}, ${p.y})`}>
            <circle r={9} fill="none" stroke="#f0a84e" strokeWidth={1.5} strokeDasharray="2 3" style={{ animation: 'pulse-node 1.5s ease-in-out infinite' }} />
            <path d="M0,-4 L0,4 M-4,0 L4,0" stroke="#f0a84e" strokeWidth={1.4} />
          </g>
        ))}

        <rect x={0} y={0} width={width} height={height} fill="url(#cityVignette)" pointerEvents="none" />
      </svg>

      <RainCanvas rainfall={rainfall} active={stormActive} width={width} height={height} />

      {mode === 'traditional' && snapshot.drainageOverload && (
        <div className="absolute bottom-3 left-3 flex items-center gap-2 px-3.5 py-1.5 rounded-md bg-alert-deep/40 border border-alert alert-shake">
          <span className="w-1.5 h-1.5 rounded-full bg-alert siren-dot" />
          <span className="font-mono text-[11px] tracking-widest uppercase text-alert-bright">Drainage Overload</span>
          <span className="w-6 h-2 rounded-sm bg-hazard-stripes bg-[length:16px_16px] stripe-scroll opacity-80" />
        </div>
      )}
    </div>
  );
}
