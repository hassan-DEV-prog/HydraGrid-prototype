import { useEffect, useMemo, useRef, useState } from 'react';
import { CloudLightning, Columns2, Layers3, Radio, Sparkles } from 'lucide-react';
import { CITY } from './lib/city';
import { getSnapshot, STORM_DURATION_SEC } from './lib/simulation';
import type { CityMode, HydraNode, RainfallLevel } from './lib/types';
import { useSimClock } from './hooks/useSimClock';
import CityCanvas from './components/CityCanvas';
import ControlPanel from './components/ControlPanel';
import LayerSelector, { DEFAULT_LAYERS, LayerState } from './components/LayerSelector';
import MetricsBar from './components/MetricsBar';
import AIPanel from './components/AIPanel';
import NodeInspector from './components/NodeInspector';
import CompareView from './components/CompareView';
import OptimizationOverlay from './components/OptimizationOverlay';
import DemoOverlay from './components/DemoOverlay';
import DangerAlertSystem from './components/DangerAlertSystem';
import AudioControl from './components/AudioControl';
import { useStormAudio } from './hooks/useStormAudio';

type DemoStep = { atMs: number; run: () => void };

export default function App() {
  const [rainfall, setRainfall] = useState<RainfallLevel>('extreme');
  const [mode, setMode] = useState<CityMode>('traditional');
  const [layers, setLayers] = useState<LayerState>(DEFAULT_LAYERS);
  const [selectedNode, setSelectedNode] = useState<HydraNode | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [optimizationOpen, setOptimizationOpen] = useState(false);
  const [optimizationPoints, setOptimizationPoints] = useState<{ x: number; y: number }[] | null>(null);

  const [demoActive, setDemoActive] = useState(false);
  const [demoCaption, setDemoCaption] = useState('');
  const [demoFinal, setDemoFinal] = useState(false);
  const demoTimers = useRef<number[]>([]);

  const { elapsed, running, start, pause, reset, seek, setRunningDirect } = useSimClock();

  const { unlocked: audioUnlocked, unlocking: audioUnlocking, muted: audioMuted, setMuted: setAudioMuted, volume: audioVolume, setVolume: setAudioVolume, unlock: unlockAudio } = useStormAudio(rainfall, running);

  const snapshotTraditional = useMemo(
    () => getSnapshot(elapsed, running, rainfall, 'traditional', CITY),
    [elapsed, running, rainfall]
  );
  const snapshotHydragrid = useMemo(
    () => getSnapshot(elapsed, running, rainfall, 'hydragrid', CITY),
    [elapsed, running, rainfall]
  );
  const activeSnapshot = mode === 'traditional' ? snapshotTraditional : snapshotHydragrid;

  const clearDemoTimers = () => {
    demoTimers.current.forEach((id) => window.clearTimeout(id));
    demoTimers.current = [];
  };

  const runDemo = () => {
    clearDemoTimers();
    setDemoActive(true);
    setDemoFinal(false);
    setCompareOpen(false);
    setOptimizationOpen(false);
    setSelectedNode(null);
    reset();
    setRainfall('extreme');
    setMode('traditional');
    setDemoCaption('Calm before the storm');

    const steps: DemoStep[] = [
      { atMs: 5000, run: () => { setDemoCaption('Monsoon clouds gather'); start(); } },
      { atMs: 10000, run: () => setDemoCaption('Extreme rainfall intensifies') },
      { atMs: 20000, run: () => setDemoCaption('Traditional drainage floods the city') },
      { atMs: 25500, run: () => { pause(); setDemoCaption(''); } },
      { atMs: 26500, run: () => { reset(); setMode('hydragrid'); } },
      { atMs: 30000, run: () => { setDemoCaption('HydraGrid network activated'); start(); } },
      { atMs: 35000, run: () => setDemoCaption('Distributed capture nodes engage') },
      { atMs: 45000, run: () => setDemoCaption('Storage fills across the network') },
      { atMs: 50000, run: () => setDemoCaption('Flooding drops sharply') },
      { atMs: 55000, run: () => setDemoCaption('AI recommends new infrastructure') },
      { atMs: 60000, run: () => setDemoCaption('Final metrics') },
      { atMs: 63500, run: () => { pause(); setDemoFinal(true); } },
    ];
    steps.forEach((s) => {
      const id = window.setTimeout(s.run, s.atMs);
      demoTimers.current.push(id);
    });
  };

  const exitDemo = () => {
    clearDemoTimers();
    setDemoActive(false);
    setDemoFinal(false);
    setDemoCaption('');
    pause();
  };

  useEffect(() => () => clearDemoTimers(), []);

  return (
    <div className="relative w-screen h-screen flex flex-col bg-storm-950 select-none">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3.5 border-b border-white/[0.06] shrink-0 bg-storm-950/60">
        <div className="flex items-baseline gap-3">
          <h1 className="font-display font-bold text-lg tracking-tight text-slate-100">HYDRAGRID</h1>
          <span className="label-eyebrow hidden sm:inline">Intelligent Urban Water Digital Twin</span>
          {rainfall === 'extreme' && (
            <span className="hidden md:flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-alert-bright bg-alert-deep/25 border border-alert/40 rounded-full px-2.5 py-0.5">
              <CloudLightning size={11} className="siren-dot" /> Monsoon Alert
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!demoActive && (
            <>
              <button
                onClick={() => setOptimizationOpen(true)}
                className="flex items-center gap-1.5 btn-base rounded-lg py-1.5 px-3 border border-base-600 text-slate-400 hover:border-signal-amber/50 hover:text-signal-amber"
              >
                <Sparkles size={12} /> Run Optimization
              </button>
              <button
                onClick={() => setCompareOpen((v) => !v)}
                className={`flex items-center gap-1.5 btn-base rounded-lg py-1.5 px-3 border ${
                  compareOpen ? 'border-cyan-glow/60 text-cyan-glow bg-cyan-glow/10' : 'border-base-600 text-slate-400 hover:border-base-500'
                }`}
              >
                <Columns2 size={12} /> Compare
              </button>
              <button
                onClick={runDemo}
                className="flex items-center gap-1.5 btn-base rounded-lg py-1.5 px-3 border border-base-600 text-slate-400 hover:border-cyan-glow/50 hover:text-cyan-glow"
              >
                <Layers3 size={12} /> Demo Mode
              </button>
            </>
          )}
          <div
            className={`flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest pl-2 ${
              running ? 'text-alert-bright' : 'text-signal-green'
            }`}
          >
            <Radio size={11} className={running ? 'siren-dot' : ''} />
            {running ? 'Storm Live' : 'Live Simulation'}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 flex gap-3 p-3 min-h-0">
        {!demoActive && (
          <div className="flex flex-col gap-3 shrink-0 overflow-y-auto">
            <ControlPanel
              rainfall={rainfall}
              onRainfall={setRainfall}
              mode={mode}
              onMode={setMode}
              running={running}
              elapsedSec={elapsed}
              onStart={start}
              onPause={pause}
              onReset={reset}
              onSeek={seek}
            />
            <LayerSelector layers={layers} onChange={setLayers} />
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <div className="flex-1 min-h-0 relative">
            {compareOpen && !demoActive ? (
              <CompareView traditionalSnapshot={snapshotTraditional} hydragridSnapshot={snapshotHydragrid} />
            ) : (
              <CityCanvas
                snapshot={activeSnapshot}
                layers={layers}
                onSelectNode={(n) => setSelectedNode(n)}
                selectedNodeId={selectedNode?.id}
                optimizationPoints={optimizationPoints ?? undefined}
              />
            )}
            {optimizationOpen && (
              <OptimizationOverlay
                onComplete={(pts) => setOptimizationPoints(pts)}
                onClose={() => setOptimizationOpen(false)}
              />
            )}
            {!compareOpen && !demoActive && <DangerAlertSystem snapshot={activeSnapshot} />}
            {demoActive && <DemoOverlay caption={demoCaption} finalScreen={demoFinal} onExit={exitDemo} />}
          </div>
          {!demoActive && (
            <MetricsBar
              mode={mode}
              traditional={snapshotTraditional.metrics}
              hydragrid={snapshotHydragrid.metrics}
              rainfall={rainfall}
              progress={elapsed / STORM_DURATION_SEC}
            />
          )}
        </div>

        {!demoActive && (
          <div className="flex flex-col gap-3 shrink-0 overflow-y-auto">
            {selectedNode ? (
              <NodeInspector
                node={selectedNode}
                state={activeSnapshot.nodeStates[selectedNode.id]}
                onClose={() => setSelectedNode(null)}
              />
            ) : (
              <AIPanel snapshot={activeSnapshot} />
            )}
          </div>
        )}
      </main>

      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[9px] font-mono uppercase tracking-[0.2em] text-slate-700 pointer-events-none">
        Conceptual / illustrative simulation — not a hydrological forecast
      </div>

      <AudioControl
        unlocked={audioUnlocked}
        unlocking={audioUnlocking}
        muted={audioMuted}
        volume={audioVolume}
        onUnlock={unlockAudio}
        onSetMuted={setAudioMuted}
        onSetVolume={setAudioVolume}
      />
    </div>
  );
}
