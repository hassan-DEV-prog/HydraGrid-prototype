import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Banknote, Droplets } from 'lucide-react';
import type { CityMode, MetricSnapshot, RainfallLevel } from '../lib/types';
import { computeEconomics, formatUsd } from '../lib/economics';
import { useMetricCurve } from '../hooks/useMetricCurve';

interface CardDef {
  label: string;
  unit: string;
  traditional: number;
  hydragrid: number;
  dangerTrad?: boolean;
}

function useAnimatedNumber(target: number) {
  const [value, setValue] = useState(target);
  const rafRef = useRef<number | null>(null);
  useEffect(() => {
    const start = value;
    const delta = target - start;
    const duration = 320;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      setValue(start + delta * (1 - Math.pow(1 - p, 3)));
      if (p < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  return value;
}

// Minimalist "flatten the curve" sparkline: Traditional's sharp spike vs
// HydraGrid's flattened, delayed curve, drawn from pre-sampled points of the
// existing (unmodified) simulation function. A vertical marker shows how far
// into the storm the live simulation currently is.
function CurveSparkline({
  times,
  traditional,
  hydragrid,
  maxVal,
  progress,
}: {
  times: number[];
  traditional: number[];
  hydragrid: number[];
  maxVal: number;
  progress: number;
}) {
  const w = 96;
  const h = 30;
  const pad = 2;
  const toPath = (vals: number[]) =>
    vals
      .map((v, i) => {
        const x = pad + (i / (vals.length - 1)) * (w - pad * 2);
        const y = h - pad - (v / maxVal) * (h - pad * 2);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const markerX = pad + Math.min(1, Math.max(0, progress)) * (w - pad * 2);

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="opacity-90">
      <path d={toPath(traditional)} fill="none" stroke="#e2543f" strokeWidth={1.3} strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />
      <path d={toPath(hydragrid)} fill="none" stroke="#5eead4" strokeWidth={1.3} strokeLinejoin="round" strokeLinecap="round" opacity={0.95} />
      {progress > 0 && (
        <line x1={markerX} y1={0} x2={markerX} y2={h} stroke="#f0a84e" strokeWidth={1} strokeDasharray="2 2" opacity={0.8} />
      )}
      <line x1={0} y1={h - pad} x2={w} y2={h - pad} stroke="#33495d" strokeWidth={0.5} opacity={0.6} />
    </svg>
  );
}

function MetricCard({ label, unit, traditional, hydragrid, mode, dangerTrad }: CardDef & { mode: CityMode }) {
  const animTrad = useAnimatedNumber(traditional);
  const animHydra = useAnimatedNumber(hydragrid);
  const tradIsActive = mode === 'traditional';
  const hydraIsActive = mode === 'hydragrid';
  const showDanger = dangerTrad && tradIsActive;

  return (
    <div
      className={`glass-panel px-4 py-3 flex-1 min-w-[150px] transition-shadow ${
        showDanger ? 'alert-pulse-border' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="label-eyebrow">{label}</span>
        {showDanger && <AlertTriangle size={11} className="text-alert-bright siren-dot" />}
      </div>
      <div className="flex items-end gap-3">
        <div className={tradIsActive ? 'opacity-100' : 'opacity-40'}>
          <div className={`font-mono text-lg tabular-nums ${showDanger ? 'text-alert-bright' : 'text-signal-red'}`}>
            {animTrad.toFixed(0)}
            <span className="text-[10px] ml-0.5 text-slate-500">{unit}</span>
          </div>
          <div className="text-[9px] font-mono text-slate-600 uppercase tracking-wide">traditional</div>
        </div>
        <div className={hydraIsActive ? 'opacity-100' : 'opacity-40'}>
          <div className="font-mono text-lg text-cyan-glow tabular-nums">
            {animHydra.toFixed(0)}
            <span className="text-[10px] ml-0.5 text-slate-500">{unit}</span>
          </div>
          <div className="text-[9px] font-mono text-slate-600 uppercase tracking-wide">hydragrid</div>
        </div>
      </div>
    </div>
  );
}

function RunoffCard({ traditional, hydragrid, mode, dangerTrad, curve, progress }: CardDef & { mode: CityMode; curve: ReturnType<typeof useMetricCurve>; progress: number }) {
  const animTrad = useAnimatedNumber(traditional);
  const animHydra = useAnimatedNumber(hydragrid);
  const tradIsActive = mode === 'traditional';
  const hydraIsActive = mode === 'hydragrid';
  const showDanger = dangerTrad && tradIsActive;

  return (
    <div className={`glass-panel px-4 py-3 flex-1 min-w-[210px] transition-shadow ${showDanger ? 'alert-pulse-border' : ''}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="label-eyebrow">Peak Runoff</span>
        {showDanger && <AlertTriangle size={11} className="text-alert-bright siren-dot" />}
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-end gap-3">
          <div className={tradIsActive ? 'opacity-100' : 'opacity-40'}>
            <div className={`font-mono text-lg tabular-nums ${showDanger ? 'text-alert-bright' : 'text-signal-red'}`}>
              {animTrad.toFixed(0)}
              <span className="text-[10px] ml-0.5 text-slate-500">u</span>
            </div>
            <div className="text-[9px] font-mono text-slate-600 uppercase tracking-wide">traditional</div>
          </div>
          <div className={hydraIsActive ? 'opacity-100' : 'opacity-40'}>
            <div className="font-mono text-lg text-cyan-glow tabular-nums">
              {animHydra.toFixed(0)}
              <span className="text-[10px] ml-0.5 text-slate-500">u</span>
            </div>
            <div className="text-[9px] font-mono text-slate-600 uppercase tracking-wide">hydragrid</div>
          </div>
        </div>
        <CurveSparkline
          times={curve.times}
          traditional={curve.traditionalRunoff}
          hydragrid={curve.hydragridRunoff}
          maxVal={curve.maxRunoff}
          progress={progress}
        />
      </div>
    </div>
  );
}

function EconomicsCard({ traditional, hydragrid }: { traditional: MetricSnapshot; hydragrid: MetricSnapshot }) {
  const econ = computeEconomics(traditional, hydragrid);
  return (
    <div className="glass-panel px-4 py-3 flex-1 min-w-[190px]">
      <div className="label-eyebrow mb-2">Economic Impact</div>
      <div className="flex items-end gap-4">
        <div>
          <div className="flex items-center gap-1 font-mono text-lg text-signal-green tabular-nums">
            <Banknote size={13} className="opacity-70" />
            {formatUsd(econ.damageAvoidedUsd)}
          </div>
          <div className="text-[9px] font-mono text-slate-600 uppercase tracking-wide">damage avoided</div>
        </div>
        <div>
          <div className="flex items-center gap-1 font-mono text-lg text-cyan-glow tabular-nums">
            <Droplets size={13} className="opacity-70" />
            {formatUsd(econ.waterValueUsd)}
          </div>
          <div className="text-[9px] font-mono text-slate-600 uppercase tracking-wide">water reused value</div>
        </div>
      </div>
    </div>
  );
}

interface Props {
  mode: CityMode;
  traditional: MetricSnapshot;
  hydragrid: MetricSnapshot;
  rainfall: RainfallLevel;
  progress: number; // 0-1 through the storm timeline
}

export default function MetricsBar({ mode, traditional, hydragrid, rainfall, progress }: Props) {
  const dangerFlood = traditional.floodedAreaPct >= 35;
  const dangerRunoff = traditional.peakRunoff >= 60;
  const curve = useMetricCurve(rainfall);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="label-eyebrow">Live Metrics</span>
        <span className="text-[9px] font-mono uppercase tracking-[0.15em] text-signal-amber/80 border border-signal-amber/30 rounded px-1.5 py-0.5">
          Illustrative Simulation
        </span>
      </div>
      <div className="flex gap-2.5 flex-wrap">
        <RunoffCard
          label="Peak Runoff"
          unit="u"
          traditional={traditional.peakRunoff}
          hydragrid={hydragrid.peakRunoff}
          mode={mode}
          dangerTrad={dangerRunoff}
          curve={curve}
          progress={progress}
        />
        <MetricCard
          label="Flooded Area"
          unit="%"
          traditional={traditional.floodedAreaPct}
          hydragrid={hydragrid.floodedAreaPct}
          mode={mode}
          dangerTrad={dangerFlood}
        />
        <MetricCard
          label="Water Captured"
          unit="m³"
          traditional={traditional.waterCapturedM3}
          hydragrid={hydragrid.waterCapturedM3}
          mode={mode}
        />
        <MetricCard
          label="Storage Utilization"
          unit="%"
          traditional={traditional.storageUtilizationPct}
          hydragrid={hydragrid.storageUtilizationPct}
          mode={mode}
        />
        <EconomicsCard traditional={traditional} hydragrid={hydragrid} />
      </div>
    </div>
  );
}
