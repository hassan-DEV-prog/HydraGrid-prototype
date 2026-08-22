import { useMemo } from 'react';
import { CITY } from '../lib/city';
import { getSnapshot, STORM_DURATION_SEC } from '../lib/simulation';
import type { RainfallLevel } from '../lib/types';

const SAMPLES = 28;

export interface MetricCurves {
  times: number[];
  traditionalRunoff: number[];
  hydragridRunoff: number[];
  maxRunoff: number;
}

// Samples the (unchanged, pure) simulation snapshot function at a fixed set
// of points across the full storm duration, purely to draw a reference
// "shape of the curve" sparkline. This never mutates or steps simulation
// state — it's read-only sampling of the same function the live UI already
// calls every frame.
export function useMetricCurve(rainfall: RainfallLevel): MetricCurves {
  return useMemo(() => {
    const times: number[] = [];
    const traditionalRunoff: number[] = [];
    const hydragridRunoff: number[] = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const t = (i / SAMPLES) * STORM_DURATION_SEC;
      times.push(t);
      traditionalRunoff.push(getSnapshot(t, false, rainfall, 'traditional', CITY).metrics.peakRunoff);
      hydragridRunoff.push(getSnapshot(t, false, rainfall, 'hydragrid', CITY).metrics.peakRunoff);
    }
    const maxRunoff = Math.max(1, ...traditionalRunoff, ...hydragridRunoff);
    return { times, traditionalRunoff, hydragridRunoff, maxRunoff };
  }, [rainfall]);
}
