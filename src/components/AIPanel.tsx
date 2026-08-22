import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Info, Sparkles, Siren, Zap } from 'lucide-react';
import type { Recommendation, SimulationSnapshot } from '../lib/types';

const SEVERITY_ICON: Record<Recommendation['severity'], typeof Info> = {
  info: Info,
  warning: AlertTriangle,
  critical: Siren,
};

const SEVERITY_COLOR: Record<Recommendation['severity'], string> = {
  info: 'text-cyan-glow border-cyan-glow/30 bg-cyan-glow/5',
  warning: 'text-signal-amber border-signal-amber/30 bg-signal-amber/5',
  critical: 'text-alert-bright border-alert/50 bg-alert-deep/15 alert-pulse-border',
};

// Strict severity ranking so critical alerts always snap to the top,
// regardless of the order the simulation engine produced them in.
const SEVERITY_RANK: Record<Recommendation['severity'], number> = { critical: 0, warning: 1, info: 2 };

function ExecuteButton({ done, onClick }: { done: boolean; onClick: () => void }) {
  if (done) {
    return (
      <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-widest text-signal-green shrink-0">
        <Check size={11} /> Executed
      </span>
    );
  }
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-widest border rounded px-1.5 py-0.5 shrink-0 border-current/50 hover:bg-current/10 transition-colors"
    >
      <Zap size={10} /> Execute
    </button>
  );
}

export default function AIPanel({ snapshot }: { snapshot: SimulationSnapshot }) {
  const stormActive = snapshot.elapsedSec > 0.5 && snapshot.rainfall === 'extreme';
  const [executed, setExecuted] = useState<Set<string>>(new Set());
  const prevElapsed = useRef(0);

  useEffect(() => {
    // Reset the "human operator" execution state whenever the storm is
    // rewound/reset, same as everything else derived from the snapshot.
    if (snapshot.elapsedSec < prevElapsed.current - 0.5) {
      setExecuted(new Set());
    }
    prevElapsed.current = snapshot.elapsedSec;
  }, [snapshot.elapsedSec]);

  const recs = [...snapshot.recommendations].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  const hasCritical = recs.some((r) => r.severity === 'critical');

  const markExecuted = (id: string) => setExecuted((prev) => new Set(prev).add(id));

  return (
    <div className={`glass-panel p-4 w-[280px] flex flex-col gap-3 ${hasCritical ? 'alert-pulse-border' : ''}`}>
      <div className="flex items-center gap-2">
        <Sparkles size={14} className="text-cyan-glow" />
        <span className="font-mono text-xs tracking-wider text-slate-200">HYDRAGRID AI</span>
      </div>

      {stormActive && (
        <div className="text-[10px] font-mono uppercase tracking-widest text-alert-bright flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-alert siren-dot" />
          Storm event detected
        </div>
      )}

      <div className="flex flex-col gap-1.5 min-h-[120px]">
        {snapshot.mode !== 'hydragrid' && (
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Switch to HydraGrid mode to activate distributed sensing and receive live infrastructure recommendations.
          </p>
        )}
        {snapshot.mode === 'hydragrid' && recs.length === 0 && (
          <p className="text-[11px] text-slate-500 leading-relaxed">Monitoring network. No action needed yet — start the storm.</p>
        )}
        {snapshot.mode === 'hydragrid' &&
          recs.map((r) => {
            const Icon = SEVERITY_ICON[r.severity];
            const isDone = executed.has(r.id);
            return (
              <div
                key={r.id}
                className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-[11px] leading-snug slide-down-in ${SEVERITY_COLOR[r.severity]} ${isDone ? 'opacity-60' : ''}`}
              >
                <Icon size={13} className={`mt-0.5 shrink-0 ${r.severity === 'critical' && !isDone ? 'siren-dot' : ''}`} />
                <span className="flex-1">{r.text}</span>
                <ExecuteButton done={isDone} onClick={() => markExecuted(r.id)} />
              </div>
            );
          })}
      </div>

      <div className="text-[9px] font-mono text-slate-600 uppercase tracking-wide border-t border-white/5 pt-2">
        AI recommendation — illustrative prototype. Execute keeps a human operator in the loop.
      </div>
    </div>
  );
}
