import { CloudLightning, CloudRain, CloudDrizzle, Pause, Play, RotateCcw, Siren } from 'lucide-react';
import { STORM_DURATION_SEC } from '../lib/simulation';
import type { CityMode, RainfallLevel } from '../lib/types';

interface Props {
  rainfall: RainfallLevel;
  onRainfall: (r: RainfallLevel) => void;
  mode: CityMode;
  onMode: (m: CityMode) => void;
  running: boolean;
  elapsedSec: number;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSeek: (sec: number) => void;
}

const RAINFALL_OPTS: { key: RainfallLevel; icon: typeof CloudDrizzle }[] = [
  { key: 'normal', icon: CloudDrizzle },
  { key: 'heavy', icon: CloudRain },
  { key: 'extreme', icon: CloudLightning },
];
const TICKS = [0, 15, 30, 45, 60];

export default function ControlPanel({
  rainfall,
  onRainfall,
  mode,
  onMode,
  running,
  elapsedSec,
  onStart,
  onPause,
  onReset,
  onSeek,
}: Props) {
  const minutes = Math.min(60, (elapsedSec / STORM_DURATION_SEC) * 60);
  const isExtreme = rainfall === 'extreme';

  return (
    <div className={`glass-panel p-4 w-[320px] flex flex-col gap-4 ${isExtreme ? 'alert-pulse-border' : ''}`}>
      <section>
        <div className="flex items-center justify-between mb-2">
          <span className="label-eyebrow">Rainfall</span>
          {isExtreme && (
            <span className="flex items-center gap-1 text-[9px] font-mono uppercase tracking-widest text-alert-bright">
              <Siren size={10} className="siren-dot" /> Monsoon Watch
            </span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {RAINFALL_OPTS.map(({ key, icon: Icon }) => {
            const selected = rainfall === key;
            const isExtremeOpt = key === 'extreme';
            return (
              <button
                key={key}
                onClick={() => onRainfall(key)}
                className={`relative overflow-hidden flex flex-col items-center gap-1 btn-base rounded-lg py-2 border ${
                  selected
                    ? isExtremeOpt
                      ? 'border-alert bg-alert-deep/30 text-alert-bright shadow-alert'
                      : 'bg-cyan-glow/10 border-cyan-glow/60 text-cyan-glow shadow-glow'
                    : 'border-base-600 text-slate-400 hover:border-base-500 hover:text-slate-300'
                }`}
              >
                {selected && isExtremeOpt && (
                  <span className="absolute inset-x-0 top-0 h-1 bg-hazard-stripes bg-[length:12px_12px] stripe-scroll opacity-70" />
                )}
                <Icon size={14} />
                {key}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <div className="label-eyebrow mb-2">City Mode</div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => onMode('traditional')}
            className={`btn-base rounded-lg py-3 border ${
              mode === 'traditional'
                ? 'bg-alert-deep/25 border-alert/60 text-alert-bright'
                : 'border-base-600 text-slate-400 hover:border-base-500'
            }`}
          >
            Traditional
          </button>
          <button
            onClick={() => onMode('hydragrid')}
            className={`btn-base rounded-lg py-3 border ${
              mode === 'hydragrid'
                ? 'bg-cyan-glow/10 border-cyan-glow/60 text-cyan-glow shadow-glow'
                : 'border-base-600 text-slate-400 hover:border-base-500'
            }`}
          >
            HydraGrid
          </button>
        </div>
      </section>

      <section>
        <div className="label-eyebrow mb-2">Simulation</div>
        <div className="flex gap-1.5 mb-3">
          <button
            onClick={running ? onPause : onStart}
            className={`flex-1 flex items-center justify-center gap-1.5 btn-base rounded-lg py-2 border ${
              !running && isExtreme
                ? 'bg-alert-deep/30 border-alert/70 text-alert-bright shadow-alert'
                : 'bg-cyan-glow/10 border-cyan-glow/60 text-cyan-glow hover:bg-cyan-glow/20'
            }`}
          >
            {running ? <Pause size={12} /> : <Play size={12} />}
            {running ? 'Pause' : 'Start Storm'}
          </button>
          <button
            onClick={onReset}
            className="flex items-center justify-center gap-1.5 btn-base rounded-lg py-2 px-3 border border-base-600 text-slate-400 hover:border-base-500 hover:text-slate-300"
          >
            <RotateCcw size={12} />
            Reset
          </button>
        </div>

        <input
          type="range"
          min={0}
          max={STORM_DURATION_SEC}
          step={0.1}
          value={elapsedSec}
          onChange={(e) => onSeek(parseFloat(e.target.value))}
          className="w-full accent-cyan-glow h-1"
        />
        <div className="flex justify-between mt-1 font-mono text-[10px] text-slate-500">
          {TICKS.map((m) => (
            <span key={m} className={Math.abs(minutes - m) < 3 ? 'text-cyan-glow' : ''}>
              {m}min
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
