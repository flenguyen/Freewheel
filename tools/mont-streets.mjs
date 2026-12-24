#!/usr/bin/env node
/** Extract the streets near the course from cached OSM map API JSON tiles. */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { projectTrack } from "../client/public/js/route/gpxImport.js";

const REACH = 130;
const SAMPLE = 18;
const ROADS = new Set(["primary", "secondary", "tertiary", "residential", "unclassified", "service", "living_street", "primary_link", "secondary_link", "tertiary_link"]);
const LOOKOUT_DRIVE = new Set([561497221, 79875413]);
const positive = (value) => /^\d+(?:\.\d+)?\s*m?$/.test(value ?? "") ? Number.parseFloat(value) : null;
const round = (n) => Math.round(n * 10) / 10;

function widthOf(tags) {
  const width = positive(tags.width);
  if (width >= 2.8 && width <= 20) return round(width);
  const lanes = positive(tags.lanes);
  if (lanes) return round(Math.min(16, lanes * 3.05));
  if (tags.highway === "service" || tags.highway.endsWith("_link")) return 3.5;
  return ["primary", "secondary"].includes(tags.highway) ? 7.1 : 6.0;
}

function nearCourse(point, segments) {
  const [x, z] = point;
  return segments.some(({ a: [ax, az], dx, dz, squared, bounds }) => {
    if (x < bounds[0] || x > bounds[1] || z < bounds[2] || z > bounds[3]) return false;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (squared || 1)));
    return (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2 <= REACH ** 2;
  });
}

/** Consecutive sampled pieces of a way within the course corridor. */
function fragments(points, segments) {
  const result = [];
  let run = [];
  const finish = () => {
    if (run.length >= 2) result.push(run);
    run = [];
  };
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1];
    const [bx, bz] = points[i];
    const count = Math.ceil(Math.hypot(bx - ax, bz - az) / SAMPLE);
    const at = (part) => [round(ax + (bx - ax) * part / count), round(az + (bz - az) * part / count)];
    for (let j = 0; j < count; j++) {
      if (nearCourse(at(j + 0.5), segments)) {
        if (run.length === 0) run.push(at(j));
        run.push(at(j + 1));
      } else finish();
    }
  }
  finish();
  return result;
}

export function extractStreets(road, tiles, riddenWays) {
  const [lon, lat] = road.points[0];
  const project = (points) => projectTrack(points, { lat, lon }).map(({ x, y }) => [x, -y]);
  const course = project(road.points.map(([lon, lat]) => ({ lon, lat })));
  const segments = course.slice(1).map((b, i) => {
    const a = course[i];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const bounds = [Math.min(a[0], b[0]) - REACH, Math.max(a[0], b[0]) + REACH, Math.min(a[1], b[1]) - REACH, Math.max(a[1], b[1]) + REACH];
    return { a, dx, dz, squared: dx * dx + dz * dz, bounds };
  });
  const nodes = new Map();
  const ways = new Map();
  for (const tile of tiles) for (const element of tile.elements) {
    const list = element.type === "node" ? nodes : element.type === "way" ? ways : null;
    if (list && (!list.has(element.id) || list.get(element.id).version < element.version)) list.set(element.id, element);
  }
  const streets = [];
  for (const [id, { tags, nodes: refs }] of [...ways].sort(([a], [b]) => a - b)) {
    if (!ROADS.has(tags?.highway) || tags.area === "yes" || tags.bridge === "yes" || tags.tunnel === "yes") continue;
    if (riddenWays.has(id) || LOOKOUT_DRIVE.has(id) || tags.service === "driveway" || tags.access === "private") continue;
    const points = refs.map((ref) => nodes.get(ref));
    if (points.some((point) => !point)) continue;
    const width = widthOf(tags);
    for (const path of fragments(project(points), segments)) streets.push([width, path]);
  }
  return streets;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = (source) => JSON.parse(readFileSync(source, "utf8"));
  const road = read(new URL("../routes/sources/mont-royal/road.json", import.meta.url));
  const manifest = read(new URL("../routes/sources/mont-royal/road-course.json", import.meta.url));
  const riddenWays = new Set(manifest.flatMap(({ ways = [] }) => ways.map(([id]) => id)));
  const tiles = process.argv.slice(2).map(read);
  if (tiles.length === 0) throw new Error("Pass at least one OSM map API tile");
  const rows = extractStreets(road, tiles, riddenWays);
  process.stdout.write("[\n" + rows.map((row) => "  " + JSON.stringify(row)).join(",\n") + "\n]\n");
}
