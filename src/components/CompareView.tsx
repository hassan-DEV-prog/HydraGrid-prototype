import type { HydraNode, SimulationSnapshot } from '../lib/types';
import CityCanvas from './CityCanvas';
import { DEFAULT_LAYERS } from './LayerSelector';

interface Props {
  traditionalSnapshot: SimulationSnapshot;
  hydragridSnapshot: SimulationSnapshot;
}

export default function CompareView({ traditionalSnapshot, hydragridSnapshot }: Props) {
  const noop = (_n: HydraNode) => {};
  return (
    <div className="grid grid-cols-2 gap-3 w-full h-full">
      <div className="relative flex flex-col gap-2">
        <div className="absolute top-3 left-3 z-10 font-mono text-[11px] uppercase tracking-widest text-signal-red bg-black/40 px-2 py-1 rounded">
          Traditional
        </div>
        <CityCanvas snapshot={traditionalSnapshot} layers={DEFAULT_LAYERS} onSelectNode={noop} compact />
      </div>
      <div className="relative flex flex-col gap-2">
        <div className="absolute top-3 left-3 z-10 font-mono text-[11px] uppercase tracking-widest text-cyan-glow bg-black/40 px-2 py-1 rounded">
          HydraGrid
        </div>
        <CityCanvas snapshot={hydragridSnapshot} layers={DEFAULT_LAYERS} onSelectNode={noop} compact />
      </div>
    </div>
  );
}
