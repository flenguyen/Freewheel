#!/usr/bin/env node
/** Extract compact oriented building masses from OSM map API JSON. */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { projectTrack } from "../client/public/js/route/gpxImport.js";

const SPECIAL_WAYS = new Map([[46867134, 5], [235293860, 6], [4637289, 7], [143352036, 10]]);
const INSTITUTION = new Set(["university", "hospital", "school", "civic", "government", "public", "church"]);
const RETAIL = new Set(["retail", "commercial"]);
const IGNORE = new Set(["garage", "garages", "roof", "shed", "construction", "kiosk", "service", "no"]);
const MAX_BUILDINGS = 2120;
const CLEARANCE = 7.5;

function bounds(points, yaw) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  let left = Infinity, right = -Infinity, back = Infinity, front = -Infinity;
  for (const [x, z] of points) {
    const u = x * c - z * s;
    const v = x * s + z * c;
    left = Math.min(left, u);
    right = Math.max(right, u);
    back = Math.min(back, v);
    front = Math.max(front, v);
  }
  const u = (left + right) / 2;
  const v = (back + front) / 2;
  return [u * c + v * s, -u * s + v * c, right - left, front - back, yaw];
}

/** Fit a rotated rectangle by considering the direction of every footprint edge. */
function footprint(points) {
  let best = null;
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i];
    const [px, pz] = points[i - 1];
    if (Math.hypot(x - px, z - pz) < 1) continue;
    const yaw = Math.atan2(pz - z, x - px);
    const rectangle = bounds(points, yaw);
    if (!best || rectangle[2] * rectangle[3] < best[2] * best[3]) best = rectangle;
  }
  if (!best) return null;
  let [x, z, width, depth, yaw] = best;
  if (width < depth) {
    [width, depth] = [depth, width];
    yaw += Math.PI / 2;
  }
  if (yaw < -Math.PI / 2) yaw += Math.PI;
  if (yaw >= Math.PI / 2) yaw -= Math.PI;
  return [x, z, width, depth, yaw];
}

const metres = (tag) => /^\d+(\.\d+)?\s*m?$/.test(tag ?? "") ? Number.parseFloat(tag) : null;
const round = (value, scale = 10) => Math.round(value * scale) / scale;

function buildingShape(tags, id, area, landmark) {
  const kind = tags.building;
  const institutional = INSTITUTION.has(kind);
  const floor = institutional ? 3.8 : 3.2;
  const taggedHeight = metres(tags.height);
  const taggedLevels = metres(tags["building:levels"]);
  const fallback = institutional ? (area > 1200 ? 5 : 3) : (area > 600 ? 4 : 2 + Number(id % 5 < 3));
  const height = ({ 5: 9, 6: 90, 7: 24, 10: 31 })[landmark] ?? Math.max(3, taggedHeight ?? (taggedLevels || fallback) * floor);
  const levels = Math.min(70, Math.max(1, Math.round(taggedLevels || (taggedHeight ? taggedHeight / floor : fallback))));
  const style = landmark ?? (kind === "office" || height > 42 ? 3
    : institutional ? 2
    : RETAIL.has(kind) ? 8
    : /^(hipped|gabled|mansard)$/.test(tags["roof:shape"]) ? 4
    : tags["building:material"] === "stone" || id % 5 === 1 ? 1
    : id % 5 === 2 ? 9 : 0);
  return [round(height), levels, style];
}

function courseSegments(projected) {
  return projected.slice(1).map(([bx, bz], i) => {
    const [ax, az] = projected[i];
    return { ax, az, dx: bx - ax, dz: bz - az, left: Math.min(ax, bx), right: Math.max(ax, bx), back: Math.min(az, bz), front: Math.max(az, bz) };
  });
}

/** Liang–Barsky segment clipping in the building's local axes, with a pavement buffer. */
function crosses(rect, segment) {
  const [x, z, width, depth, yaw] = rect;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const ax = segment.ax - x, az = segment.az - z;
  const start = [ax * c - az * s, ax * s + az * c];
  const delta = [segment.dx * c - segment.dz * s, segment.dx * s + segment.dz * c];
  const limits = [width / 2 + CLEARANCE, depth / 2 + CLEARANCE];
  let first = 0, last = 1;
  for (let i = 0; i < 2; i++) {
    if (Math.abs(delta[i]) < 1e-9) {
      if (Math.abs(start[i]) > limits[i]) return false;
      continue;
    }
    const a = (-limits[i] - start[i]) / delta[i];
    const b = (limits[i] - start[i]) / delta[i];
    first = Math.max(first, Math.min(a, b));
    last = Math.min(last, Math.max(a, b));
    if (first > last) return false;
  }
  return true;
}

function distanceToCourse(rect, segments, reach) {
  const [x, z, width, depth] = rect;
  const radius = Math.hypot(width, depth) / 2;
  let distance = reach;
  for (const segment of segments) {
    const { ax, az, dx, dz, left, right, back, front } = segment;
    const search = Math.max(distance, radius + CLEARANCE * Math.SQRT2);
    if (x < left - search || x > right + search || z < back - search || z > front + search) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - ax - t * dx, z - az - t * dz);
    if (d < radius + CLEARANCE * Math.SQRT2 && crosses(rect, segment)) return -1;
    distance = Math.min(distance, d);
  }
  return distance;
}

function elementsByType(tiles) {
  const elements = { node: new Map(), way: new Map(), relation: new Map() };
  for (const tile of tiles) for (const element of tile.elements) {
    const collection = elements[element.type];
    if (!collection) continue;
    const current = collection.get(element.id);
    if (!current || (element.version ?? 0) > (current.version ?? 0)) collection.set(element.id, element);
  }
  return elements;
}

export function extractBuildings(road, tiles) {
  const [lon, lat] = road.points[0];
  const project = (points) => projectTrack(points, { lon, lat }).map(({ x, y }) => [x, -y]);
  const segments = courseSegments(project(road.points.map(([lon, lat]) => ({ lon, lat }))));
  const { node, way, relation } = elementsByType(tiles);
  const relationTags = new Map();
  for (const { tags, members } of relation.values()) {
    if (tags?.type !== "multipolygon" || !tags.building) continue;
    for (const member of members) {
      if (member.type === "way" && member.role === "outer") relationTags.set(member.ref, tags);
    }
  }
  const chosen = [];
  const background = new Map();
  for (const [id, { tags: own, nodes }] of [...way].sort(([a], [b]) => a - b)) {
    const tags = own?.building ? own : relationTags.get(id) ?? own;
    const landmark = SPECIAL_WAYS.get(id);
    if (!landmark && (!tags?.building || IGNORE.has(tags.building))) continue;
    if (!nodes || nodes.length < 4 || nodes[0] !== nodes.at(-1)) continue;
    const ring = nodes.map((id) => node.get(id));
    if (ring.some((point) => !point)) continue;
    const rect = footprint(project(ring));
    if (!rect) continue;
    if (landmark === 7) {
      // The long Roger-Gaudry footprint wraps courtyards. Keep the mapped
      // central tower and adjoining mass clear of the neighbouring race road.
      rect[2] *= 0.6;
      rect[3] *= 0.45;
    }
    const [x, z, width, depth, yaw] = rect;
    const area = width * depth;
    if (!landmark && (area < 40 || depth < 3.4)) continue;
    const [height, levels, style] = buildingShape(tags, id, area, landmark);
    const distance = distanceToCourse(rect, segments, 2600);
    if (distance < 0 || distance >= 2600) continue;
    const row = [round(x), round(z), round(width), round(depth), round(yaw, 1000), height, levels, style];
    if (landmark || height >= 36 || distance < 82 || (INSTITUTION.has(tags.building) && distance < 450)) {
      chosen.push({ row, priority: landmark ? -3000 : height >= 36 ? -2000 - height : distance });
      continue;
    }
    // Retain actual surveyed blocks in the city beyond the roadside strip. Distant bins
    // take fewer silhouettes, favouring substantial buildings that are visible from the hill.
    const cell = distance < 240 ? 65 : 135;
    const key = `${cell}/${Math.floor(x / cell)}/${Math.floor(z / cell)}`;
    const score = Math.min(area, 4000) * Math.min(height, 24);
    const bin = background.get(key) ?? [];
    bin.push({ row, score, priority: 450 + distance / 6 - Math.min(400, score / 60) });
    bin.sort((a, b) => b.score - a.score);
    bin.length = Math.min(bin.length, cell === 65 ? 3 : 2);
    background.set(key, bin);
  }
  const selected = [...chosen, ...[...background.values()].flat()]
    .sort((a, b) => a.priority - b.priority)
    .slice(0, MAX_BUILDINGS)
    .map(({ row }) => row)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return { version: 1, buildings: selected };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tiles = process.argv.slice(2).map((name) => JSON.parse(readFileSync(name, "utf8")));
  if (!tiles.length) throw new Error("Pass at least one OSM map API tile as an argument");
  const road = JSON.parse(readFileSync(new URL("../routes/sources/mont-royal/road.json", import.meta.url), "utf8"));
  const { version, buildings } = extractBuildings(road, tiles);
  process.stdout.write(`{"version":${version},"buildings":[\n${buildings.map((row) => JSON.stringify(row)).join(",\n")}\n]}\n`);
}
