// Shared type definitions for the HydraGrid conceptual simulation.
// Everything in this file describes an ILLUSTRATIVE model, not real hydrology.

export type RainfallLevel = 'normal' | 'heavy' | 'extreme';
export type CityMode = 'traditional' | 'hydragrid';

export interface Zone {
  id: string; // e.g. "Zone 03"
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
  lowLying: boolean; // flood-prone illustrative flag
}

export type BlockKind = 'building' | 'park' | 'lot' | 'water-feature';

export interface Block {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BlockKind;
  zoneIndex: number;
  height?: number; // illustrative building height for rendering
}

export interface RoadSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
}

export type NodeKind = 'road' | 'park' | 'rooftop' | 'parking';

export interface HydraNode {
  id: string; // "07"
  label: string; // "NODE 07"
  x: number;
  y: number;
  kind: NodeKind;
  zoneIndex: number;
  captureCapacity: number; // m^3, illustrative
  storageCapacity: number; // m^3, illustrative
  infiltrationRate: number; // 0-1 illustrative rate
}

export interface DrainPoint {
  x: number;
  y: number;
  zoneIndex: number;
}

export interface InfiltrationZone {
  x: number;
  y: number;
  r: number;
  zoneIndex: number;
}

export interface CityLayout {
  width: number;
  height: number;
  zones: Zone[];
  blocks: Block[];
  roads: RoadSegment[];
  nodes: HydraNode[];
  drains: DrainPoint[];
  infiltrationZones: InfiltrationZone[];
}

export interface NodeSimState {
  nodeId: string;
  storage: number; // current m^3
  fill: number; // 0-1
  captured: number; // cumulative m^3 captured
  redistributing: boolean;
}

export interface DrainSimState {
  zoneIndex: number;
  load: number; // 0-1+ (can exceed 1 = overloaded)
  status: 'ok' | 'strained' | 'overloaded';
}

export interface Recommendation {
  id: string;
  text: string;
  ts: number;
  severity: 'info' | 'warning' | 'critical';
}

export interface OptimizationResult {
  captureNodes: number;
  storageZones: number;
  infiltrationZones: number;
  suggestedPoints: { x: number; y: number }[];
}

export interface MetricSnapshot {
  peakRunoff: number; // arbitrary illustrative units
  floodedAreaPct: number; // 0-100
  waterCapturedM3: number;
  storageUtilizationPct: number; // 0-100
}

export interface SimulationSnapshot {
  elapsedSec: number;
  elapsedMin: number; // 0-60 mapped
  running: boolean;
  rainfall: RainfallLevel;
  mode: CityMode;
  floodedZones: Set<number>;
  drainStates: Record<number, DrainSimState>;
  nodeStates: Record<string, NodeSimState>;
  metrics: MetricSnapshot;
  drainageOverload: boolean;
  recommendations: Recommendation[];
}
