import { useState } from 'react';
import { CloudLightning, Volume1, Volume2, VolumeX } from 'lucide-react';

interface Props {
  unlocked: boolean;
  unlocking: boolean;
  muted: boolean;
  volume: number;
  onUnlock: () => void;
  onSetMuted: (m: boolean) => void;
  onSetVolume: (v: number) => void;
}

export default function AudioControl({ unlocked, unlocking, muted, volume, onUnlock, onSetMuted, onSetVolume }: Props) {
  const [open, setOpen] = useState(false);

  if (!unlocked) {
    return (
      <button
        onClick={onUnlock}
        disabled={unlocking}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-3.5 py-2 rounded-full glass-panel border-cyan-glow/40 text-cyan-glow font-mono text-[11px] uppercase tracking-widest hover:bg-cyan-glow/10 transition-colors shadow-glow"
      >
        <CloudLightning size={13} className={unlocking ? 'siren-dot' : ''} />
        {unlocking ? 'Loading audio…' : 'Enable Storm Audio'}
      </button>
    );
  }

  const Icon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex items-end gap-2"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {open && (
        <div className="glass-panel px-3 py-2.5 flex items-center gap-2.5 slide-down-in">
          <span className="label-eyebrow whitespace-nowrap">Storm Audio</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(e) => onSetVolume(parseFloat(e.target.value))}
            className="w-24 accent-cyan-glow h-1"
          />
        </div>
      )}
      <button
        onClick={() => onSetMuted(!muted)}
        onFocus={() => setOpen(true)}
        className={`w-10 h-10 rounded-full glass-panel flex items-center justify-center transition-colors ${
          muted ? 'text-slate-500' : 'text-cyan-glow'
        } hover:bg-cyan-glow/10`}
        aria-label={muted ? 'Unmute storm audio' : 'Mute storm audio'}
      >
        <Icon size={16} />
      </button>
    </div>
  );
}
