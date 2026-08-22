// Generates a deterministic, stylized fictional city layout used purely for
// illustration. No real geodata / mapping APIs are involved — this is an
// abstract SVG/Canvas city so the prototype never needs external map keys.

import type {
  Block,
  CityLayout,
  DrainPoint,
  HydraNode,
  InfiltrationZone,
  NodeKind,
  RoadSegment,
  Zone,
} from './types';

// Small deterministic PRNG so the layout is stable across reloads/demo runs.
function mulberry32(seed: number) {
  let a = seed;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WIDTH = 1000;
const HEIGHT = 640;
const COLS = 4;
const ROWS = 3;

// Zones marked as illustrative flood-prone low-lying districts.
// Chosen so "Zone 03", "Zone 07" and "Zone 12" (1-indexed labels) line up
// with the AI recommendation copy in the brief.
const LOW_LYING = new Set([2, 6, 11]);
const PARK_ZONES = new Set([1, 3, 7, 9]);

export function buildCityLayout(): CityLayout {
  const rand = mulberry32(1337);
  const zoneW = WIDTH / COLS;
  const zoneH = HEIGHT / ROWS;

  const zones: Zone[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const index = r * COLS + c;
      zones.push({
        id: `Zone ${String(index + 1).padStart(2, '0')}`,
        index,
        x: c * zoneW,
        y: r * zoneH,
        w: zoneW,
        h: zoneH,
        lowLying: LOW_LYING.has(index),
      });
    }
  }

  const roads: RoadSegment[] = [];
  // Major arterials along zone boundaries.
  for (let c = 0; c <= COLS; c++) {
    roads.push({ x1: c * zoneW, y1: 0, x2: c * zoneW, y2: HEIGHT, major: true });
  }
  for (let r = 0; r <= ROWS; r++) {
    roads.push({ x1: 0, y1: r * zoneH, x2: WIDTH, y2: r * zoneH, major: true });
  }

  const blocks: Block[] = [];
  const drains: DrainPoint[] = [];
  const infiltrationZones: InfiltrationZone[] = [];

  const margin = 14;
  const innerCols = 3;
  const innerRows = 2;

  zones.forEach((zone) => {
    const isPark = PARK_ZONES.has(zone.index);
    const cellW = (zone.w - margin * 2) / innerCols;
    const cellH = (zone.h - margin * 2) / innerRows;

    // Minor internal roads (rendered lighter than arterials).
    for (let i = 1; i < innerCols; i++) {
      const x = zone.x + margin + i * cellW;
      roads.push({ x1: x, y1: zone.y + margin * 0.4, x2: x, y2: zone.y + zone.h - margin * 0.4, major: false });
    }
    for (let i = 1; i < innerRows; i++) {
      const y = zone.y + margin + i * cellH;
      roads.push({ x1: zone.x + margin * 0.4, y1: y, x2: zone.x + zone.w - margin * 0.4, y2: y, major: false });
    }

    for (let ry = 0; ry < innerRows; ry++) {
      for (let cx = 0; cx < innerCols; cx++) {
        const bx = zone.x + margin + cx * cellW + 4;
        const by = zone.y + margin + ry * cellH + 4;
        const bw = cellW - 8;
        const bh = cellH - 8;

        const roll = rand();
        let kind: Block['kind'] = 'building';
        if (isPark && roll < 0.55) kind = 'park';
        else if (roll < 0.12) kind = 'park';
        else if (roll < 0.22) kind = 'lot';
        else kind = 'building';

        blocks.push({
          x: bx,
          y: by,
          w: bw,
          h: bh,
          kind,
          zoneIndex: zone.index,
          height: kind === 'building' ? 8 + Math.floor(rand() * 26) : 0,
        });
      }
    }

    // One storm drain per zone, sitting on the nearest arterial edge.
    drains.push({
      x: zone.x + zone.w * (0.25 + rand() * 0.5),
      y: zone.y + zone.h - 2,
      zoneIndex: zone.index,
    });

    if (isPark) {
      infiltrationZones.push({
        x: zone.x + zone.w * 0.5,
        y: zone.y + zone.h * 0.5,
        r: 34,
        zoneIndex: zone.index,
      });
    }
  });

  // HydraGrid distributed capture nodes: mix of road, park, rooftop, parking.
  const nodeSpecs: { zoneIndex: number; kind: NodeKind }[] = [
    { zoneIndex: 0, kind: 'rooftop' },
    { zoneIndex: 1, kind: 'park' },
    { zoneIndex: 2, kind: 'road' },
    { zoneIndex: 2, kind: 'parking' },
    { zoneIndex: 3, kind: 'park' },
    { zoneIndex: 4, kind: 'rooftop' },
    { zoneIndex: 5, kind: 'road' },
    { zoneIndex: 6, kind: 'road' },
    { zoneIndex: 6, kind: 'parking' },
    { zoneIndex: 7, kind: 'park' },
    { zoneIndex: 8, kind: 'rooftop' },
    { zoneIndex: 9, kind: 'park' },
    { zoneIndex: 10, kind: 'rooftop' },
    { zoneIndex: 11, kind: 'road' },
    { zoneIndex: 11, kind: 'parking' },
    { zoneIndex: 5, kind: 'rooftop' },
  ];

  const nodes: HydraNode[] = nodeSpecs.map((spec, i) => {
    const zone = zones[spec.zoneIndex];
    const jitterX = (rand() - 0.5) * zone.w * 0.5;
    const jitterY = (rand() - 0.5) * zone.h * 0.5;
    const id = String(i + 1).padStart(2, '0');
    return {
      id,
      label: `NODE ${id}`,
      x: zone.x + zone.w / 2 + jitterX,
      y: zone.y + zone.h / 2 + jitterY,
      kind: spec.kind,
      zoneIndex: spec.zoneIndex,
      captureCapacity: 90 + Math.floor(rand() * 60),
      storageCapacity: 100 + Math.floor(rand() * 60),
      infiltrationRate: 0.2 + rand() * 0.3,
    };
  });

  return { width: WIDTH, height: HEIGHT, zones, blocks, roads, nodes, drains, infiltrationZones };
}

export const CITY = buildCityLayout();
