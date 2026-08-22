import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';

const STEPS = ['Rainfall', 'Topography', 'Runoff', 'Drainage', 'Land use', 'Storage'];

interface Props {
  onComplete: (points: { x: number; y: number }[]) => void;
  onClose: () => void;
}

// Deterministic illustrative suggested-placement points across the fictional
// city grid (1000x640 viewBox) — not derived from any real optimization.
const SUGGESTED_POINTS = [
  { x: 120, y: 150 }, { x: 340, y: 90 }, { x: 610, y: 130 }, { x: 860, y: 170 },
  { x: 150, y: 330 }, { x: 420, y: 300 }, { x: 700, y: 340 }, { x: 900, y: 300 },
  { x: 90, y: 520 }, { x: 300, y: 560 }, { x: 560, y: 540 }, { x: 820, y: 560 },
];

export default function OptimizationOverlay({ onComplete, onClose }: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (stepIndex >= STEPS.length) {
      const t = setTimeout(() => {
        setDone(true);
        onComplete(SUGGESTED_POINTS);
      }, 350);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStepIndex((i) => i + 1), 420);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex]);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-storm-950/75 backdrop-blur-sm">
      <div className="glass-panel p-6 w-[360px]">
        {!done ? (
          <>
            <div className="flex items-center gap-2 mb-4">
              <Loader2 size={16} className="text-cyan-glow animate-spin" />
              <span className="font-mono text-xs uppercase tracking-widest text-slate-300">Analyzing</span>
            </div>
            <div className="flex flex-col gap-2">
              {STEPS.map((s, i) => (
                <div key={s} className={`flex items-center gap-2 text-[12px] font-mono transition-colors ${i < stepIndex ? 'text-cyan-glow' : i === stepIndex ? 'text-slate-200' : 'text-slate-600'}`}>
                  {i < stepIndex ? <CheckCircle2 size={12} /> : <span className="w-3 h-3 rounded-full border border-current" />}
                  {s}
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 size={16} className="text-signal-green" />
              <span className="font-mono text-xs uppercase tracking-widest text-slate-200">Optimization Complete</span>
            </div>
            <div className="flex flex-col gap-1.5 font-mono text-[12px] text-slate-300 mb-3">
              <div>+12 capture nodes</div>
              <div>+3 storage zones</div>
              <div>+5 infiltration zones</div>
            </div>
            <div className="text-[9px] font-mono text-slate-600 uppercase tracking-wide mb-3">Conceptual optimization</div>
            <button
              onClick={onClose}
              className="w-full btn-base rounded-lg py-2 bg-cyan-glow/10 border border-cyan-glow/60 text-cyan-glow hover:bg-cyan-glow/20"
            >
              View on map
            </button>
          </>
        )}
      </div>
    </div>
  );
}
