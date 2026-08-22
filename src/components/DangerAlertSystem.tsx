import { useEffect, useRef, useState } from 'react';
import { AlertOctagon, ShieldAlert, Siren, X } from 'lucide-react';
import type { SimulationSnapshot } from '../lib/types';

type AlertLevel = 'critical' | 'warning' | 'info';

interface DangerAlert {
  id: string;
  level: AlertLevel;
  title: string;
  detail: string;
  ts: number;
}

const LEVEL_STYLE: Record<AlertLevel, { icon: typeof Siren; classes: string; label: string }> = {
  critical: {
    icon: Siren,
    classes: 'glass-panel-alert alert-pulse-border text-alert-bright',
    label: 'CRITICAL',
  },
  warning: {
    icon: AlertOctagon,
    classes: 'bg-signal-amber/10 border border-signal-amber/50 text-signal-amber backdrop-blur-xl rounded-xl shadow-panel',
    label: 'WARNING',
  },
  info: {
    icon: ShieldAlert,
    classes: 'bg-cyan-glow/10 border border-cyan-glow/40 text-cyan-glow backdrop-blur-xl rounded-xl shadow-panel',
    label: 'NETWORK',
  },
};

// This component contains NO simulation logic of its own — it only *reads*
// the existing snapshot from the (unmodified) simulation engine and reacts
// to threshold crossings to surface urgent, dismissible popups.
export default function DangerAlertSystem({ snapshot }: { snapshot: SimulationSnapshot }) {
  const [alerts, setAlerts] = useState<DangerAlert[]>([]);
  const timers = useRef<Record<string, number>>({});

  const prevOverload = useRef(false);
  const prevCriticalFlood = useRef(false);
  const prevElapsed = useRef(0);
  const prevRedistributing = useRef<Set<string>>(new Set());
  const seenIdsThisRun = useRef<Set<string>>(new Set());

  const pushAlert = (level: AlertLevel, title: string, detail: string, dedupeKey: string, ttlMs = 6000) => {
    if (seenIdsThisRun.current.has(dedupeKey)) return;
    seenIdsThisRun.current.add(dedupeKey);
    const id = `${dedupeKey}-${Date.now()}`;
    setAlerts((prev) => [...prev, { id, level, title, detail, ts: Date.now() }]);
    const t = window.setTimeout(() => {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }, ttlMs);
    timers.current[id] = t;
  };

  const dismiss = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    if (timers.current[id]) window.clearTimeout(timers.current[id]);
  };

  useEffect(() => {
    // A rewind/reset happened — clear alert history so the same event can
    // fire again on the next run.
    if (snapshot.elapsedSec < prevElapsed.current - 0.5) {
      seenIdsThisRun.current.clear();
      prevOverload.current = false;
      prevCriticalFlood.current = false;
      prevRedistributing.current = new Set();
      setAlerts([]);
    }
    prevElapsed.current = snapshot.elapsedSec;

    // Traditional-mode drainage overload.
    if (snapshot.mode === 'traditional') {
      if (snapshot.drainageOverload && !prevOverload.current) {
        pushAlert(
          'critical',
          'DRAINAGE OVERLOAD',
          'City-wide storm drain capacity exceeded — multiple zones flooding.',
          'overload'
        );
      }
      prevOverload.current = snapshot.drainageOverload;

      const criticalFlood = snapshot.metrics.floodedAreaPct >= 35;
      if (criticalFlood && !prevCriticalFlood.current) {
        pushAlert(
          'critical',
          'FLASH FLOOD WARNING',
          `Flooded area has reached ${snapshot.metrics.floodedAreaPct}% of the city.`,
          'floodpct'
        );
      }
      prevCriticalFlood.current = criticalFlood;
    }

    // HydraGrid-mode network events.
    if (snapshot.mode === 'hydragrid') {
      const redistributing = new Set(
        Object.values(snapshot.nodeStates)
          .filter((n) => n.redistributing)
          .map((n) => n.nodeId)
      );
      redistributing.forEach((nodeId) => {
        if (!prevRedistributing.current.has(nodeId)) {
          pushAlert(
            'warning',
            `NODE ${nodeId} AT CAPACITY`,
            'Rerouting overflow to nearest storage / infiltration zone.',
            `redist-${nodeId}`,
            5000
          );
        }
      });
      prevRedistributing.current = redistributing;

      if (snapshot.recommendations.some((r) => r.severity === 'critical') && !seenIdsThisRun.current.has('ai-critical')) {
        pushAlert(
          'info',
          'HYDRAGRID AI',
          'Drainage capacity exceeded in a monitored zone — redistribution route activated.',
          'ai-critical',
          5500
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.elapsedSec, snapshot.mode, snapshot.drainageOverload, snapshot.metrics.floodedAreaPct]);

  if (alerts.length === 0) return null;

  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex flex-col gap-2 w-[380px] pointer-events-none">
      {alerts.map((a) => {
        const style = LEVEL_STYLE[a.level];
        const Icon = style.icon;
        return (
          <div
            key={a.id}
            className={`slide-down-in alert-shake pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 ${style.classes}`}
          >
            <Icon size={16} className="mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[10px] tracking-[0.16em]">{style.label}</span>
                <span className="w-1 h-1 rounded-full bg-current siren-dot" />
              </div>
              <div className="font-mono text-[12px] font-semibold tracking-wide leading-tight mt-0.5">{a.title}</div>
              <div className="text-[11px] text-slate-300/90 leading-snug mt-0.5">{a.detail}</div>
            </div>
            <button onClick={() => dismiss(a.id)} className="text-slate-400 hover:text-slate-200 shrink-0">
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
