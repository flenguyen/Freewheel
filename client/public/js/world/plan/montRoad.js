/**
 * Streets seen from the 2025 Montréal circuit. Distances follow the pinned OSM
 * course anchors in routes/sources/mont-royal/road.json. The lookout's drive,
 * parking court and footway are based on ways 561497221, 79875413, 79875417
 * and 410948563. All widths here are scenery and leave the riding line alone.
 */
import { ROAD_LIFT, RoadIndex, roadFrame, roadHalfWidth, roadSurfaceAt } from "../roads.js";
import { ROAD_KIND, roadStrips, TILE } from "./roadStrips.js";
import { createStrips, mergeStrips } from "./strips.js";

const STEP = 4;
const KERB = 0.14;
const MOUNTAIN = [575, 4052];
const ASCENT = [575, 2230];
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
const onAscent = (distance) => between(distance, ASCENT);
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

/** Rasterize street capture into a small spatial index for verge openings. */
function streetMouths(streets) {
  const cell = 24;
  const cells = new Map();
  const key = (x, z) => Math.floor(x / cell) + "," + Math.floor(z / cell);
  for (const [width, points] of streets) {
    const radius = width / 2 + 0.75;
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1];
      const [bx, bz] = points[i];
      const dx = bx - x;
      const dz = bz - z;
      const length = dx * dx + dz * dz;
      if (length === 0) continue;
      const segment = { x, z, dx, dz, length, radius };
      for (let ix = Math.floor((Math.min(x, bx) - radius) / cell); ix <= Math.floor((Math.max(x, bx) + radius) / cell); ix++) {
        for (let iz = Math.floor((Math.min(z, bz) - radius) / cell); iz <= Math.floor((Math.max(z, bz) + radius) / cell); iz++) {
          const id = ix + "," + iz;
          if (!cells.has(id)) cells.set(id, []);
          cells.get(id).push(segment);
        }
      }
    }
  }
  return (x, z) => (cells.get(key(x, z)) ?? []).some((p) => {
    const t = Math.max(0, Math.min(1, ((x - p.x) * p.dx + (z - p.z) * p.dz) / p.length));
    return (x - p.x - t * p.dx) ** 2 + (z - p.z - t * p.dz) ** 2 < p.radius ** 2;
  });
}

/** Offset survey polylines with extra samples so they follow the ground's grade. */
function streetFrames(points) {
  const sampled = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1];
    const [dx, dz] = [points[i][0] - x, points[i][1] - z];
    const count = Math.ceil(Math.hypot(dx, dz) / STEP);
    for (let j = 1; j <= count; j++) sampled.push([x + dx * j / count, z + dz * j / count]);
  }
  return sampled.map(([x, z], i) => {
    const [a, b] = [sampled[Math.max(0, i - 1)], sampled[Math.min(sampled.length - 1, i + 1)]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { x, z, nx: -(b[1] - a[1]) / length, nz: (b[0] - a[0]) / length };
  });
}

/** Existing grade at the mouth; follow the drawn ground further from the ride. */
function mappedStreets(streets, route, terrain, drawnHeight, quad) {
  if (!streets.length) return;
  const index = terrain.index ?? new RoadIndex(route);
  const half = roadHalfWidth(route.lanes);
  const point = (f, across, lift = 0) => {
    const x = f.x + f.nx * across;
    const z = f.z + f.nz * across;
    const ground = Math.max(terrain.height(x, z), drawnHeight(x, z)) + 0.06;
    const near = index.nearest(x, z, 1);
    if (!near || near.distance > 12) return [x, ground + lift, z];
    const along = roadFrame(route, near.sample.distance);
    const dx = x - near.sample.x;
    const dz = z - near.sample.z;
    const t = dx * along.forward[0] + dz * along.forward[2];
    const gap = Math.abs(dx * along.right[0] + dz * along.right[2]);
    const bed = roadSurfaceAt(route, near.sample.distance + t) - 0.045;
    const mix = Math.min(1, Math.max(0, (gap - half) / 5));
    return [x, bed + (ground - bed) * mix + lift, z];
  };
  const band = (a, b, left, right, kind, shade, lift) =>
    quad([point(a, left, lift), point(a, right, lift), point(b, right, lift), point(b, left, lift)], kind, shade);
  for (const [width, points] of streets) {
    const frames = streetFrames(points);
    const outer = width / 2;
    for (let i = 1; i < frames.length; i++) {
      const a = frames[i - 1];
      const b = frames[i];
      band(a, b, -outer, outer, ROAD_KIND.asphalt, 0.95);
      if (width < 6.7) continue;
      // Midline dashes read as another carriageway, stopping near the race road.
      const near = index.nearest((a.x + b.x) / 2, (a.z + b.z) / 2, 1);
      if (i % 3 === 1 && (!near || near.distance > half + 5)) band(a, b, -0.055, 0.055, ROAD_KIND.edge, 0.67, ROAD_LIFT.marking);
    }
  }
}

/** Plans the asphalt, paint, sidewalks and fixed road furniture for this lap. */
export function montRoad(route, terrain, { drawnHeight = terrain.height } = {}) {
  const streets = route.scenery?.streets ?? [];
  const streetMouth = streetMouths(streets);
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
  const kerb = (a, b, side, offset, end = offset, height = KERB) =>
    quad([at(a, offset), at(b, end), at(b, end, height), at(a, offset, height)], ROAD_KIND.gutter, 1, a.right.map((v) => -side * v));

  for (let d = 0; d < route.length; d += STEP) {
    const end = Math.min(route.length, d + STEP);
    const mid = (d + end) / 2;
    const a = frame(d);
    const b = frame(end);
    const mountain = onMountain(mid);
    if (onAscent(mid)) {
      // The two yellow lines mark the centre of the complete road. The
      // virtual race follows its uphill carriageway and paved shoulder.
      const wear = d % 28 === 0 ? 0.76 : 0.93;
      paint(a, b, -3.49, -3.40, ROAD_KIND.yellow, wear);
      paint(a, b, -3.30, -3.21, ROAD_KIND.yellow, wear);
      paint(a, b, -0.07, 0.07, ROAD_KIND.marking, 1);
      const kerbAt = half + 0.23;
      band(a, b, half, kerbAt, half, kerbAt, ROAD_KIND.asphalt, { shade: 0.67 });
      kerb(a, b, 1, kerbAt, kerbAt, 0.065);
      band(a, b, kerbAt, kerbAt + 0.17, kerbAt, kerbAt + 0.17, ROAD_KIND.gutter, { rise: 0.065, shade: 0.75 });
      // Tar seams around repaired patches on the shoulder of the upper climb.
      if (between(mid, [1420, 1990])) {
        const seam = (distance, n) => 0.30 + 0.59 * n + 0.06 * Math.sin(distance * 0.07 + n * 5);
        for (let n = 0; n < 5; n++) {
          if ((Math.floor(mid / 54) + n * 2) % 7 === 0) continue;
          const x = seam(d, n);
          const y = seam(end, n);
          const wide = n % 2 === 0 ? 0.047 : 0.08;
          band(a, b, x, x + wide, y, y + wide, ROAD_KIND.asphalt, { rise: 0.008, shade: 0.37 });
        }
      }
    } else if (mountain) {
      paint(a, b, -3.3, -3.19);
      paint(a, b, 3.19, 3.3);
    }

    if (!onAscent(mid) && !nearCrossing(mid, 9) && !between(mid, HAIRPIN)) {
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
        const [x, , z] = at(a, (inner + outer) / 2);
        const [bx, , bz] = at(b, (inner + outer) / 2);
        if (streetMouth((x + bx) / 2, (z + bz) / 2)) continue;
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

  // One continuous rail at the exposed right verge and a rockfall screen
  // over the concrete wall through the upper road cutting.
  for (const [from, to, side, offset, kind] of [
    [950, 1410, 1, 4.7, "galvanized"],
    [1904, 2036, 1, 4.05, "cutting"],
    [2050, 2310, 1, 4.7, "galvanized"],
    [2570, 2840, -1, 4.8, "galvanized"],
    [3370, 3660, 1, 4.8, "galvanized"],
  ]) {
    for (let d = from; d < to; d += STEP) {
      const a = at(frame(d), side * offset, -0.08);
      const b = at(frame(Math.min(to, d + STEP)), side * offset, -0.08);
      rails.push({ a, b, kind });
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

  mappedStreets(streets, route, terrain, drawnHeight, quad);
  const road = roadStrips(route, { paintAt: () => false, asphaltShade: (d) => onAscent(d) ? 0.69 : 1 });
  const surface = mergeStrips([road, strips.build()]);
  surface.mappedAsphalt = true;
  return { strips: surface, furniture: { rails, lamps } };
}
