// -----------------------------------------------------------------------------
// Illustrative municipal economics layer.
// -----------------------------------------------------------------------------
// These are simple, clearly-labeled illustrative conversions applied ON TOP of
// the existing (untouched) simulation metrics — they do not change or feed
// back into the simulation engine in any way. Judges should read these as
// "here's the kind of ROI story a real deployment would need to tell", not as
// actuarial or hydrological fact.
// -----------------------------------------------------------------------------

import type { MetricSnapshot } from './types';

// Illustrative constants — a rough per-percentage-point municipal flood
// damage cost, and a rough blended value per m³ of water reused
// (avoided potable supply + avoided drainage load). Round numbers, chosen
// only to make the story legible on a dashboard card.
const DAMAGE_COST_PER_FLOODED_PCT = 18_000; // $ per 1% of city area flooded
const VALUE_PER_M3_REUSED = 2.4; // $ per m³ captured & reused/infiltrated

export interface EconomicsSnapshot {
  damageAvoidedUsd: number;
  waterValueUsd: number;
}

export function computeEconomics(traditional: MetricSnapshot, hydragrid: MetricSnapshot): EconomicsSnapshot {
  const floodDelta = Math.max(0, traditional.floodedAreaPct - hydragrid.floodedAreaPct);
  const damageAvoidedUsd = Math.round(floodDelta * DAMAGE_COST_PER_FLOODED_PCT);
  const waterValueUsd = Math.round(hydragrid.waterCapturedM3 * VALUE_PER_M3_REUSED);
  return { damageAvoidedUsd, waterValueUsd };
}

export function formatUsd(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value}`;
}
