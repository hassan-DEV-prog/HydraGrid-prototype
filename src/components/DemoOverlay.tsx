import { CloudLightning, X } from 'lucide-react';

interface Props {
  caption: string;
  finalScreen: boolean;
  onExit: () => void;
}

export default function DemoOverlay({ caption, finalScreen, onExit }: Props) {
  const isDanger = /flood|overload/i.test(caption);

  return (
    <>
      <button
        onClick={onExit}
        className="absolute top-5 right-5 z-40 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-slate-400 hover:text-slate-200 bg-black/40 px-3 py-1.5 rounded-lg border border-white/10"
      >
        <X size={12} /> Exit demo
      </button>

      {!finalScreen && caption && (
        <div
          className={`absolute bottom-8 left-1/2 -translate-x-1/2 z-30 px-5 py-2.5 rounded-xl backdrop-blur-md border slide-down-in ${
            isDanger ? 'bg-alert-deep/40 border-alert/60 alert-pulse-border' : 'bg-black/55 border-white/10'
          }`}
        >
          <span className={`font-mono text-[13px] tracking-wide flex items-center gap-2 ${isDanger ? 'text-alert-bright' : 'text-slate-100'}`}>
            {isDanger && <CloudLightning size={14} className="siren-dot" />}
            {caption}
          </span>
        </div>
      )}

      {finalScreen && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-storm-950/92 backdrop-blur-md text-center px-10">
          <div className="label-eyebrow mb-4">HydraGrid</div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-slate-100 max-w-2xl leading-snug">
            "What if cities could capture the rain instead of simply draining it?"
          </h1>
          <div className="mt-8 font-mono text-xs tracking-[0.3em] text-cyan-glow uppercase">
            Capture &nbsp;·&nbsp; Store &nbsp;·&nbsp; Optimize &nbsp;·&nbsp; Reuse
          </div>
          <button
            onClick={onExit}
            className="mt-10 btn-base rounded-lg py-2 px-5 bg-cyan-glow/10 border border-cyan-glow/60 text-cyan-glow hover:bg-cyan-glow/20"
          >
            Exit demo
          </button>
        </div>
      )}
    </>
  );
}
