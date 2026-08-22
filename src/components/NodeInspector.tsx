import { Siren, X } from 'lucide-react';
import type { HydraNode, NodeSimState } from '../lib/types';

const SENSORS = ['Water Level', 'Flow Rate', 'Turbidity', 'Soil Moisture'];

interface Props {
  node: HydraNode;
  state?: NodeSimState;
  onClose: () => void;
}

export default function NodeInspector({ node, state, onClose }: Props) {
  const fillPct = Math.round((state?.fill ?? 0) * 100);
  const storage = Math.round(state?.storage ?? 0);
  const critical = fillPct > 85;
  const recommended = critical ? 'REDISTRIBUTE TO NEARBY NODE' : 'CONTINUE CAPTURE';

  return (
    <div className={`glass-panel p-4 w-[280px] flex flex-col gap-3 slide-down-in ${critical ? 'alert-pulse-border' : ''}`}>
      <div className="flex items-start justify-between">
        <div>
          <div className="label-eyebrow">HydraGrid</div>
          <div className={`font-mono text-sm tracking-wide ${critical ? 'text-alert-bright' : 'text-cyan-glow'}`}>{node.label}</div>
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-300">
          <X size={15} />
        </button>
      </div>

      {critical && (
        <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-alert-bright">
          <Siren size={11} className="siren-dot" /> Near capacity
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
        <div>
          <div className="text-slate-500">Location</div>
          <div className="text-slate-200">Zone {String(node.zoneIndex + 1).padStart(2, '0')}</div>
        </div>
        <div>
          <div className="text-slate-500">Kind</div>
          <div className="text-slate-200 capitalize">{node.kind}</div>
        </div>
        <div>
          <div className="text-slate-500">Capture capacity</div>
          <div className="text-slate-200">{node.captureCapacity} m³</div>
        </div>
        <div>
          <div className="text-slate-500">Current storage</div>
          <div className="text-slate-200">{storage} m³</div>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-[10px] font-mono text-slate-500 mb-1">
          <span>Fill</span>
          <span className={critical ? 'text-alert-bright' : 'text-cyan-glow'}>{fillPct}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-base-700 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              critical ? 'bg-gradient-to-r from-alert/60 to-alert-bright' : 'bg-gradient-to-r from-cyan-glow/60 to-cyan-glow'
            }`}
            style={{ width: `${fillPct}%` }}
          />
        </div>
      </div>

      <div>
        <div className="label-eyebrow mb-1.5">Sensors</div>
        <div className="flex flex-col gap-1">
          {SENSORS.map((s) => (
            <div key={s} className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-400">{s}</span>
              <span className="text-signal-green flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-signal-green" /> Online
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-white/5 pt-2">
        <div className="label-eyebrow mb-1">Recommended action</div>
        <div className={`font-mono text-[11px] tracking-wide ${critical ? 'text-alert-bright' : 'text-signal-amber'}`}>{recommended}</div>
      </div>
    </div>
  );
}
