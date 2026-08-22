import { Droplets, Layers, MapPinned, Sprout, Waves } from 'lucide-react';

export interface LayerState {
  floodRisk: boolean;
  drainageNetwork: boolean;
  nodes: boolean;
  storage: boolean;
  infiltration: boolean;
}

export const DEFAULT_LAYERS: LayerState = {
  floodRisk: true,
  drainageNetwork: true,
  nodes: true,
  storage: true,
  infiltration: true,
};

const ITEMS: { key: keyof LayerState; label: string; icon: typeof Layers }[] = [
  { key: 'floodRisk', label: 'Flood Risk', icon: Waves },
  { key: 'drainageNetwork', label: 'Drainage Network', icon: MapPinned },
  { key: 'nodes', label: 'HydraGrid Nodes', icon: Droplets },
  { key: 'storage', label: 'Storage', icon: Layers },
  { key: 'infiltration', label: 'Infiltration Zones', icon: Sprout },
];

export default function LayerSelector({ layers, onChange }: { layers: LayerState; onChange: (l: LayerState) => void }) {
  return (
    <div className="glass-panel px-3 py-2.5">
      <div className="label-eyebrow mb-2">Data Layers</div>
      <div className="flex flex-col gap-1.5">
        {ITEMS.map(({ key, label, icon: Icon }) => {
          const on = layers[key];
          return (
            <button
              key={key}
              onClick={() => onChange({ ...layers, [key]: !on })}
              className={`flex items-center gap-2 px-2 py-1 rounded-md text-[11px] font-mono transition-colors ${
                on ? 'text-slate-200' : 'text-slate-600'
              } hover:bg-white/[0.04]`}
            >
              <span
                className={`w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center shrink-0 ${
                  on ? 'bg-cyan-glow/20 border-cyan-glow/70' : 'border-base-500'
                }`}
              >
                {on && <span className="w-1.5 h-1.5 bg-cyan-glow rounded-[1px]" />}
              </span>
              <Icon size={12} className={on ? 'text-cyan-glow' : 'text-slate-600'} />
              <span className="tracking-wide">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
