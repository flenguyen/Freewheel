#!/usr/bin/env node
/** Select crown candidates from a cropped surface-minus-ground raster. See canopy.md. */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { RouteGeometry } from "../client/public/js/route/geometry.js";
import { RoadIndex } from "../client/public/js/world/roads.js";
import { buildMasks, MASK, maskAt, stampBuilt } from "../client/public/js/world/plan/masks.js";

/** Thin a crown to its local high point. Require neighbouring returns and reject flat roofs. */
export function canopyPeaks({ x0, z0, cell, columns, rows }, heights, occupied, woodland = null) {
  if (columns * rows !== heights.length) throw new Error("Invalid canopy raster dimensions");
  const points = [];
  for (let j = 2; j < rows - 2; j++) {
    pixel: for (let i = 2; i < columns - 2; i++) {
      const at = j * columns + i, h = heights[at];
      if (h < 5 || h > 32) continue;
      let support = 0, below = 0, equal = 0;
      for (let dj = -2; dj <= 2; dj++) {
        for (let di = -2; di <= 2; di++) {
          const k = at + dj * columns + di;
          if (heights[k] > h || (heights[k] === h && k < at)) continue pixel;
          if (heights[k] >= h * 0.4) support++;
          if (heights[k] < h - 2) below++;
          if (heights[k] === h) equal++;
        }
      }
      if (support < 5 || below < 4 || equal > 9) continue;
      const x = x0 + i * cell, z = z0 + j * cell;
      if (!occupied(x, z)) points.push([x, z, h]);
    }
  }
  // On the road-facing edge of the wood a lower crown can be hidden by a taller one
  // upslope. Use the centre of support in covered 8 m squares between local maxima.
  if (!woodland) return points;
  const taken = new Uint8Array(heights.length);
  for (const [x, z] of points) taken[(z - z0) / cell * columns + (x - x0) / cell] = 1;
  for (let j = 2; j < rows - 2; j += 4) {
    for (let i = 2; i < columns - 2; i += 4) {
      if (!woodland(x0 + i * cell, z0 + j * cell)) continue;
      let sx = 0, sz = 0, n = 0, min = Infinity, max = 0, nearby = false;
      for (let b = j - 2; b <= j + 2; b++) for (let a = i - 2; a <= i + 2; a++) {
        const h = heights[b * columns + a];
        if (taken[b * columns + a]) nearby = true;
        if (h >= 5 && h <= 32) {
          sx += a;
          sz += b;
          n++;
          min = Math.min(min, h);
          max = Math.max(max, h);
        }
      }
      if (nearby || n < 8 || max - min < 3) continue;
      const x = Math.round(x0 + sx / n * cell), z = Math.round(z0 + sz / n * cell);
      if (!occupied(x, z)) points.push([x, z, max]);
    }
  }
  return points;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2];
  const source = (name) => new URL("../routes/sources/mont-royal/" + name, import.meta.url);
  const read = (path) => JSON.parse(readFileSync(path, "utf8"));
  const route = new RouteGeometry(read(new URL("../routes/mont-royal.json", import.meta.url)));
  const roads = new RoadIndex([route]);
  const bounds = { x0: -3800, z0: -1400, x1: 1500, z1: 2500 };
  const masks = buildMasks({ roads, bounds, rivers: [], cell: 2 });
  for (const [x, z, width, depth, yaw] of read(source("buildings.json")).buildings) {
    stampBuilt(masks, { x, z, width: width + 2, depth: depth + 2, yaw: -yaw });
  }
  const blocked = (x, z) => {
    if (maskAt(masks, x, z) === MASK.built) return true;
    // Keep the close roadside survey and a coarser population on the surrounding mountain.
    const gap = roads.nearest(x, z, 2)?.distance ?? Infinity;
    const park = x > -2480 && x < -200 && z > 0 && z < 2000;
    return gap > 110 && (!park || (Math.floor(x / 2) + Math.floor(z / 2)) % 3 !== 0);
  };
  const woodland = (x, z) => {
    const near = roads.nearest(x, z, 1);
    if (!near) return false;
    const d = near.sample.distance;
    const hill = (d > 500 && d < 4000) || (d > 5900 && d < 7100) || (d > 9600 && d < 10920);
    return near.distance <= (hill ? 72 : 25);
  };
  const crowns = canopyPeaks(read(join(dir, "height.json")), readFileSync(join(dir, "height.bin")), blocked, woodland);
  writeFileSync(source("canopy.json"), "[\n" + crowns.map((p) => JSON.stringify(p)).join(",\n") + "\n]\n");
  console.log(crowns.length, "candidate tree crowns");
}
