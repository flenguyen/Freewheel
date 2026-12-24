/** Montréal is continuous land. The road cuts into the hillside instead of defining it. */
import { mapBounds, RoadIndex, waterLevel } from "../roads.js";
import { montRoadClearance } from "./montRoad.js";

const clamp = (v, max = 1) => Math.min(max, Math.max(0, v));

export function montTerrain(route, { x0, z0, cell, heights }) {
  const index = new RoadIndex([route], { step: 4, cell: 40 });
  const rows = heights.length, columns = heights[0].length;
  const mix = (a, b, t) => a + t * (b - a);
  function natural(x, z) {
    const u = clamp((x - x0) / cell, columns - 1);
    const v = clamp((z - z0) / cell, rows - 1);
    const i = Math.min(columns - 2, Math.floor(u)), j = Math.min(rows - 2, Math.floor(v));
    const at = (row) => mix(row[i], row[i + 1], u - i);
    return mix(at(heights[j]), at(heights[j + 1]), v - j);
  }

  const samples = index.samples;
  const segments = samples.map((a, i) => {
    const b = samples[(i + 1) % samples.length];
    const dx = b.x - a.x, dz = b.z - a.z;
    return { a, b, dx, dz, length2: dx * dx + dz * dz };
  });
  function project(k, x, z) {
    const { a, b, dx, dz, length2 } = segments[k];
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (length2 || 1));
    const side = Math.sign((z - a.z) * dx - (x - a.x) * dz);
    return { side, gap: Math.hypot(x - a.x - dx * t, z - a.z - dz * t), along: a.distance + 4 * t, bed: mix(a.elevation, b.elevation, t) - 0.45 };
  }
  // Project onto the two adjacent segments instead of stepping the ground up at every road sample.
  function roadAt(x, z) {
    const near = index.nearest(x, z, 1);
    if (!near) return null;
    const k = near.sample.distance / 4;
    const a = project(k, x, z), b = project((k + samples.length - 1) % samples.length, x, z);
    return a.gap <= b.gap ? a : b;
  }

  return {
    index, seed: route.seed, bounds: mapBounds([route]), seaLevel: waterLevel(index), roadAt,
    height(x, z) {
      const level = natural(x, z);
      const road = roadAt(x, z);
      if (!road) return level;
      const clear = Math.max(12, montRoadClearance(road.along, road.side) + 4);
      const t = clamp((road.gap - clear) / 17);
      return mix(road.bed, level, t * t * (3 - 2 * t));
    },
    distanceToRoad: (x, z) => index.nearest(x, z, 1)?.distance ?? 10000,
    riverDistance: () => Infinity,
  };
}
