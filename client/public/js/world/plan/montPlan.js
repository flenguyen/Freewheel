/** Route-local vegetation follows the LiDAR crowns, with the asphalt and terraces cut out. */
import { roadFrame } from "../roads.js";
import { buildMasks, gapByte, maskAt, MASK, stampBuilt, stampPavementGap } from "./masks.js";
import { montRoadClearance } from "./montRoad.js";
import { FAR_SHARE, placeLot } from "./thin.js";

function surfaceMasks(route, roads, bounds) {
  const masks = buildMasks({ roads, rivers: [], bounds, cell: 2 });
  for (const [x, z, width, depth, yaw] of route.scenery.buildings.buildings) {
    stampBuilt(masks, { x, z, width, depth, yaw: -yaw });
  }
  for (const [width, path] of route.scenery.streets) stampPavementGap(masks, path, width / 2 + 0.45);
  for (const s of roads.samples) {
    const d = s.distance;
    if (d > 575 && d < 4052 && !(d > 1800 && d < 1980)) continue;
    const left = montRoadClearance(d, -1);
    const { right } = roadFrame(route, d);
    // Clear the pavement asymmetrically where the turnout extends to the left.
    const offset = (6 - left) / 2;
    stampPavementGap(masks, [[s.x, s.z], [s.x + right[0] * 2 * offset, s.z + right[2] * 2 * offset]], 6);
  }
  return masks;
}

function clear(masks, x, z) {
  const i = Math.floor((x - masks.x0) / masks.cell);
  const j = Math.floor((z - masks.z0) / masks.cell);
  return maskAt(masks, x, z) !== MASK.built && masks.roadGap[j * masks.columns + i] > gapByte(0.4);
}

export function montPlan(route, terrain, bounds, groundAt, detail) {
  const masks = surfaceMasks(route, terrain.index, bounds);
  const wood = {}, verge = {};
  // Keep the view from the centre of the belvédère open over a belt of shorter growth.
  const lookout = roadFrame(route, 1880);
  function inView(x, z, height) {
    const dx = x - lookout.center[0], dz = z - lookout.center[2];
    const across = -dx * lookout.right[0] - dz * lookout.right[2];
    if (across < 26 || across > 135) return false;
    const along = dx * lookout.forward[0] + dz * lookout.forward[2];
    return Math.abs(along) < 45 + across * 0.22 && groundAt(x, z) + height > lookout.center[1] - 0.13 * across;
  }
  const place = (list, kind, x, z, scale) => {
    (list[kind] ??= []).push(x, groundAt(x, z) - 0.1, z, placeLot(z, x) * 2 * Math.PI, scale);
  };
  for (const [x, z, height] of route.scenery.canopy) {
    if (!clear(masks, x, z)) continue;
    const road = terrain.roadAt(x, z);
    if (road && road.gap < montRoadClearance(road.along, road.side)) continue;
    if ((!road || road.gap > 75) && placeLot(x, z) > FAR_SHARE[detail]) continue;
    const seed = placeLot(x + 27, z - 5);
    if (inView(x, z, Math.max(7, height * 1.12))) {
      place(verge, "bush", x, z, 1 + seed);
      continue;
    }
    // Match model heights and rein in the spreading crowns closest to the street.
    const kind = seed < 0.06 ? "poplar" : seed < 0.32 ? "birch" : "broadleaf";
    const modelHeight = kind === "poplar" ? 14.65 : kind === "birch" ? 10.66 : 9.95;
    const limit = kind === "broadleaf" && road?.gap < 25 ? 1.35 + 0.3 * seed : 2.05;
    const size = Math.min(limit, Math.max(0.62, height / modelHeight));
    place(wood, kind, x, z, size);
    // Low growth along the mountain cut fills the space under the high crowns.
    if (!road || road.gap > 28 || road.along < 570 || road.along > 3930) continue;
    for (let i = 0; i < 3; i++) {
      const theta = 2 * Math.PI * placeLot(x + i, z);
      const bx = x + Math.cos(theta) * 3.5, bz = z + Math.sin(theta) * 3.5;
      const edge = terrain.roadAt(bx, bz);
      if (!edge || edge.gap < montRoadClearance(edge.along, edge.side) || !clear(masks, bx, bz)) continue;
      const rock = edge.side > 0 && edge.along > 1880 && edge.along < 2050;
      place(verge, rock ? "rock" : "bush", bx, bz, 0.8 + seed * (rock ? 3 : 1.1));
    }
  }
  const packed = (group) => Object.fromEntries(Object.entries(group).map(([kind, sites]) => [kind, Float32Array.from(sites)]));
  return {
    // Short batches keep trees behind tight bends out of the draw. Beyond the
    // shadow box, hand the dense forest to the locally baked atlas earlier.
    plantCell: 110, treeSwitch: 165,
    masks, trees: packed(wood), roadside: packed(verge), montBuildings: route.scenery.buildings,
    settlements: [], farms: [], fields: [], islands: [], landmarks: [], turbines: [],
    landUse: { parcels: [] }, landRows: {}, scrub: {}, landEdges: { wall: new Float32Array(), hedge: new Float32Array() },
    fauna: { herds: [], wild: [], flocks: [], butterflies: [], dolphins: [] },
  };
}
