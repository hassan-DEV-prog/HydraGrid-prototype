import { useCallback, useEffect, useRef, useState } from 'react';
import { STORM_DURATION_SEC } from '../lib/simulation';

// This hook only owns the simulation *clock*. Snapshot values (flooding,
// node fill, metrics, etc.) are pure functions of elapsed time and are
// computed separately for whichever mode(s) need to be displayed — this lets
// Compare Mode render Traditional and HydraGrid at the exact same instant
// off a single shared clock instead of running two independent simulations.
export function useSimClock() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      lastTsRef.current = null;
      return;
    }
    const tick = (ts: number) => {
      if (lastTsRef.current == null) lastTsRef.current = ts;
      const dt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      setElapsed((prev) => {
        const next = prev + dt;
        if (next >= STORM_DURATION_SEC) {
          setRunning(false);
          return STORM_DURATION_SEC;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const start = useCallback(() => setRunning(true), []);
  const pause = useCallback(() => setRunning(false), []);
  const reset = useCallback(() => {
    setRunning(false);
    setElapsed(0);
  }, []);
  const seek = useCallback((sec: number) => {
    setElapsed(Math.min(STORM_DURATION_SEC, Math.max(0, sec)));
  }, []);
  const setRunningDirect = useCallback((v: boolean) => setRunning(v), []);

  return { elapsed, running, start, pause, reset, seek, setRunningDirect };
}
