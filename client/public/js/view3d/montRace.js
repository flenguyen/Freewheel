/** Roadside race dressing along the ascent of Camillien-Houde. */
import { roadFrame, roadHalfWidth, roadSurfaceAt } from "../world/roads.js";
import { seededRandom } from "../world/noise.js";
import { yawFor } from "./math.js";

const WRAPS = ["navy", "snow", "blue", "snow", "navy", "blue"];
const JACKETS = [
  [0.08, 0.16, 0.25], [0.34, 0.05, 0.10], [0.73, 0.20, 0.08],
  [0.14, 0.32, 0.51], [0.12, 0.28, 0.21], [0.73, 0.69, 0.57],
  [0.42, 0.24, 0.44], [0.76, 0.42, 0.12], [0.19, 0.18, 0.22],
  [0.32, 0.41, 0.50], [0.44, 0.48, 0.16], [0.15, 0.33, 0.35],
];

/** The route worker transfers these plain placements to the instanced crowd layer. */
export function montRace(route, terrain, { drawnHeight = terrain.height, detail = true } = {}) {
  const people = [];
  const barriers = [];
  const panels = [];
  if (route.id !== "mont-royal") return { people, barriers, panels };

  const random = seededRandom((route.seed ?? 0) ^ 0x8a4f);
  const edge = roadHalfWidth(route.lanes);
  const at = (distance, across, frame = roadFrame(route, distance)) => {
    const x = frame.center[0] + frame.right[0] * across;
    const z = frame.center[2] + frame.right[2] * across;
    const y = drawnHeight(x, z);
    // At the lookout the paved apron overlays the lower terrain mesh.
    const apron = distance >= 1814 && distance <= 1968 ? roadSurfaceAt(route, distance) - 0.015 : -Infinity;
    return [x, Math.max(y, apron), z];
  };
  const line = (start, end, wrapped) => {
    const count = Math.ceil((end - start) / 3.2);
    let a = at(start, -edge - 0.48);
    for (let i = 0; i < count; i += 1) {
      const b = at(start + (end - start) * (i + 1) / count, -edge - 0.48);
      const wrap = wrapped ? WRAPS[Math.floor(i / 8) % WRAPS.length] : null;
      panels.push({ a, b, wrap });
      a = b;
    }
  };

  line(620, 950, true);
  line(1560, 2200, true);
  // Silver crowd-control rails where a packed viewing line approaches the pavement.
  for (const [start, end] of [[976, 1040], [1080, 1184], [1210, 1340]]) line(start, end, false);

  const fan = (distance, offset, flagChance) => {
    const frame = roadFrame(route, distance);
    const position = at(distance, -edge - offset, frame);
    const raceFlag = random() < flagChance;
    const style = raceFlag ? 0 : Math.floor(random() * 3);
    const phase = random() * Math.PI * 2;
    people.push({
      position, style, raceFlag, phase, flag: null, rank: 0,
      scale: 0.83 + random() * 0.15,
      shirt: JACKETS[Math.floor(random() * JACKETS.length)],
      yaw: yawFor(frame.right) + (random() - 0.5) * 0.65,
      armsUp: raceFlag,
      motion: style === 1 ? "clap" : "jump",
    });
  };

  for (const [start, end] of [[976, 1040], [1080, 1184], [1210, 1340]]) {
    for (let d = start + 1; d < end - 1; d += 0.82 + random() * 0.43) {
      fan(d, 1.2 + random() * 0.38, 0.025);
      if (random() < (detail ? 0.68 : 0.22)) fan(d + 0.3, 2.08 + random() * 0.45, 0.015);
    }
  }
  for (const d of [644, 682, 771, 835, 927, 1394, 1478, 1593, 1715, 1798, 1905, 2015, 2147, 2233]) {
    const count = 3 + Math.floor(random() * 6);
    for (let i = 0; i < count; i += 1) fan(d + i * 0.9, 1.25 + random() * 1.1, 0.08);
  }
  return { people, barriers, panels };
}
