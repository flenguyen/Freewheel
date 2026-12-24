/**
 * Streets seen from the 2025 Montréal circuit. Distances follow the pinned OSM
 * course anchors in routes/sources/mont-royal/road.json. The lookout's drive,
 * parking court and footway are based on ways 561497221, 79875413, 79875417
 * and 410948563. All widths here are scenery and leave the riding line alone.
 */
import { ROAD_LIFT, roadFrame, roadHalfWidth, roadSurfaceAt } from "../roads.js";
import { ROAD_KIND, roadStrips, TILE } from "./roadStrips.js";
import { createStrips, mergeStrips } from "./strips.js";

const STEP = 4;
const KERB = 0.14;
const MOUNTAIN = [575, 4052];
const HAIRPIN = [12023, 12088];
const LOOKOUT = [
  [1810, 3.7, 3.7], [1830, 24, 29], [1836, 24, 32], [1868, 25, 32],
  [1888, 20, 29], [1910, 19, 29], [1932, 19, 34], [1952, 20, 28],
  [1960, 16, 16], [1972, 3.7, 3.7],
];
const CROSSINGS = [291, 475, 4040, 5028, 5448, 5599, 5916, 6205, 6694, 7392, 8327, 8636, 9219, 9762, 10905, 11041, 11194];
const ONE_WAY = [[0, 575], [4052, 5608], [10895, 12550]];
const WALK_WIDTH = 1.95;

const between = (distance, [from, to]) => distance >= from && distance < to;
const onMountain = (distance) => between(distance, MOUNTAIN);
const nearCrossing = (distance, margin) => CROSSINGS.some((at) => Math.abs(distance - at) < margin);

function lookoutWidths(distance) {
  const next = LOOKOUT.findIndex(([at]) => distance < at);
  if (next <= 0) return [3.7, 3.7];
  const [start, asphalt, outer] = LOOKOUT[next - 1];
  const [end, nextAsphalt, nextOuter] = LOOKOUT[next];
  const t = (distance - start) / (end - start);
  return [asphalt + (nextAsphalt - asphalt) * t, outer + (nextOuter - outer) * t];
}

export function montRoadClearance(distance, side) {
  return side < 0 ? Math.max(6, lookoutWidths(distance)[1] + 2) : 6;
}

/** Plans the asphalt, paint, sidewalks and fixed road furniture for this lap. */
export function montRoad(route, terrain) {
  const strips = createStrips();
  const half = roadHalfWidth(route.lanes);
  const rails = [];
  const lamps = [];
  const frame = (d) => {
    const f = roadFrame(route, d);
    f.center[1] = roadSurfaceAt(route, d);
    return f;
  };
  const at = (f, across, rise = 0) => [
    f.center[0] + f.right[0] * across,
    f.center[1] + rise,
    f.center[2] + f.right[2] * across,
  ];
  const quad = (corners, kind, shade, facing) => strips.quad(corners, {
    kind, shade, facing, uv: corners.map(([x, , z]) => [x / TILE, z / TILE]),
  });
  const band = (a, b, x0, y0, x1, y1, kind, { rise = 0, outerRise = rise, shade = 1 } = {}) =>
    quad([at(a, x0, rise), at(a, y0, outerRise), at(b, y1, outerRise), at(b, x1, rise)], kind, shade);
  const paint = (a, b, left, right, kind = ROAD_KIND.edge, shade = 0.86) =>
    band(a, b, left, right, left, right, kind, { rise: ROAD_LIFT.marking, shade });
  const kerb = (a, b, side, offset, end = offset) =>
    quad([at(a, offset), at(b, end), at(b, end, KERB), at(a, offset, KERB)], ROAD_KIND.gutter, 1, a.right.map((v) => -side * v));

  for (let d = 0; d < route.length; d += STEP) {
    const end = Math.min(route.length, d + STEP);
    const mid = (d + end) / 2;
    const a = frame(d);
    const b = frame(end);
    const mountain = onMountain(mid);
    const opening = between(mid, [1810, 1972]);
    if (mountain && !opening) {
      // White edge lines leave a narrow paved shoulder on the climb.
      paint(a, b, -3.3, -3.19);
      paint(a, b, 3.19, 3.3);
    } else if (opening) {
      paint(a, b, 3.19, 3.3);
    }

    if (!nearCrossing(mid, 9) && !between(mid, HAIRPIN)) {
      if (ONE_WAY.some((span) => between(mid, span))) {
        if (d % 12 === 0) {
          const lanes = between(mid, [298, 486]) || between(mid, [4052, 5037]) || between(mid, [11050, 11213]) ? [-1.18, 1.18] : between(mid, [5037, 5608]) ? [] : [0];
          for (const offset of lanes) paint(a, b, offset - 0.06, offset + 0.06, ROAD_KIND.marking);
        }
      } else if (mountain || between(mid, [8645, 9229])) {
        const wear = d % 28 === 0 ? 0.76 : 1;
        paint(a, b, -0.20, -0.08, ROAD_KIND.yellow, wear);
        paint(a, b, 0.08, 0.20, ROAD_KIND.yellow, wear);
      } else {
        paint(a, b, -0.06, 0.06, ROAD_KIND.yellow);
      }
    }

    if (!mountain && !nearCrossing(mid, 4) && !between(mid, HAIRPIN)) {
      for (const side of [-1, 1]) {
        const inner = side * half;
        const outer = side * (half + WALK_WIDTH);
        kerb(a, b, side, inner);
        band(a, b, inner, outer, inner, outer, ROAD_KIND.pavement, { rise: KERB, shade: d % 12 ? 1 : 0.94 });
      }
    }
  }

  // Ladder markings across the street at the mapped turns. The bands use
  // the same asphalt profile as the road, including on the downhill approach.
  for (const d of CROSSINGS) {
    const a = frame(d - 1.4);
    const b = frame(d + 1.4);
    for (let across = -half + 0.45; across < half - 0.5; across += 0.74) paint(a, b, across, across + 0.42);
  }

  for (let i = 1; i < LOOKOUT.length; i += 1) {
    const [from] = LOOKOUT[i - 1];
    const [to] = LOOKOUT[i];
    const count = Math.ceil((to - from) / STEP);
    for (let j = 0; j < count; j += 1) {
      const d = from + j / count * (to - from);
      const end = from + (j + 1) / count * (to - from);
      const a = frame(d);
      const b = frame(end);
      const [parking, outer] = lookoutWidths(d);
      const [nextParking, nextOuter] = lookoutWidths(end);
      band(a, b, -half, -parking, -half, -nextParking, ROAD_KIND.asphalt, { outerRise: -0.05, shade: 0.91 });
      if (outer === parking && nextOuter === nextParking) continue;
      band(a, b, -parking, -outer, -nextParking, -nextOuter, ROAD_KIND.pavement, { rise: 0.06, shade: 0.78 });
      kerb(a, b, -1, -parking, -nextParking);
      rails.push({ a: at(a, -outer, 0.06), b: at(b, -nextOuter, 0.06), kind: "lookout" });
      if (d > 1834 && end < 1947) {
        // Parking bay stripes are transverse to the road and end at the kerb.
        const endPaint = frame(d + 0.11);
        paint(a, endPaint, -parking + 0.3, -parking + 4.2, ROAD_KIND.edge, 0.63);
      }
    }
  }

  // The exposed bends get galvanized beams. Keep the lookout access open.
  for (const [from, to, side, offset] of [
    [635, 798, -1, 4.8], [872, 1038, 1, 4.8], [1320, 1440, 1, 4.8], [1660, 1784, -1, 5.1],
    [1974, 2110, -1, 5.1], [2204, 2310, 1, 4.8], [2570, 2840, -1, 4.8], [3370, 3660, 1, 4.8],
  ]) {
    for (let d = from; d < to; d += STEP) {
      const a = at(frame(d), side * offset, -0.08);
      const b = at(frame(Math.min(to, d + STEP)), side * offset, -0.08);
      rails.push({ a, b, kind: "galvanized" });
    }
  }

  for (let d = 25; d < route.length; d += onMountain(d) ? 53 : 39) {
    if (nearCrossing(d, 10) || between(d, HAIRPIN)) continue;
    const side = between(d, [1760, 2010]) || Math.floor(d / 90) % 2 ? 1 : -1;
    const f = frame(d);
    const position = at(f, side * (half + 1.42));
    position[1] = Math.max(terrain.height(position[0], position[2]), f.center[1] + (onMountain(d) ? -0.14 : KERB));
    // The lamp arm's local +x faces across to the carriageway.
    lamps.push({ position, yaw: Math.atan2(side * f.right[2], -side * f.right[0]) });
  }

  return { strips: mergeStrips([roadStrips(route, { paintAt: () => false }), strips.build()]), furniture: { rails, lamps } };
}
