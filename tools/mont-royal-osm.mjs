#!/usr/bin/env node
/** Extract the Montréal race lap from cached OSM API JSON tiles. See road.md for retrieval. */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { toLatLon } from "../client/public/js/route/geo.js";
import { projectTrack } from "../client/public/js/route/gpxImport.js";

const asGeo = ([lon, lat]) => ({ lon, lat });

function waySpan(ways, [id, version, first, last]) {
  const way = ways.get(id);
  if (way?.version !== version) throw new Error(`Expected OSM way ${id} version ${version}`);
  const start = way.nodes.indexOf(first);
  const end = way.nodes.indexOf(last);
  if (start < 0 || end < 0 || start === end) throw new Error(`Invalid course span on way ${id}`);
  return start < end ? way.nodes.slice(start, end + 1) : way.nodes.slice(end, start + 1).reverse();
}

function hairpin(before, entry, exit, after) {
  const origin = asGeo(entry);
  const [a, start, end, b] = projectTrack([before, entry, exit, after].map(asGeo), origin);
  const handle = Math.hypot(end.x - start.x, end.y - start.y) * 2 / 3;
  const incoming = handle / Math.hypot(start.x - a.x, start.y - a.y);
  const outgoing = handle / Math.hypot(b.x - end.x, b.y - end.y);
  const x1 = start.x + (start.x - a.x) * incoming;
  const y1 = start.y + (start.y - a.y) * incoming;
  const x2 = end.x - (b.x - end.x) * outgoing;
  const y2 = end.y - (b.y - end.y) * outgoing;
  const points = [];
  for (let i = 1; i < 10; i++) {
    const t = i / 10;
    const s = 1 - t;
    const c1 = 3 * s * s * t;
    const c2 = 3 * s * t * t;
    const x = s ** 3 * start.x + c1 * x1 + c2 * x2 + t ** 3 * end.x;
    const y = s ** 3 * start.y + c1 * y1 + c2 * y2 + t ** 3 * end.y;
    const { lon, lat } = toLatLon(x, y, origin);
    points.push([Number(lon.toFixed(7)), Number(lat.toFixed(7))]);
  }
  return points;
}

export function extractRoad(elements, course) {
  const ways = new Map();
  const nodes = new Map();
  for (const e of elements) {
    if (e.type === "way") ways.set(e.id, e);
    if (e.type === "node") nodes.set(e.id, [e.lon, e.lat]);
  }

  const legs = course.map(({ at, ways: spans }) => {
    const ids = [];
    for (const span of spans ?? []) {
      const segment = waySpan(ways, span);
      if (ids.length && ids.at(-1) !== segment[0]) throw new Error(`Way ${span[0]} is disconnected at ${at}`);
      ids.push(...(ids.length ? segment.slice(1) : segment));
    }
    const points = ids.map((id) => {
      const point = nodes.get(id);
      if (!point?.every(Number.isFinite)) throw new Error(`Missing OSM node ${id}`);
      return point;
    });
    return { at, ids, points };
  });

  const points = [];
  const anchors = {};
  for (const [i, leg] of legs.entries()) {
    const prior = legs[i - 1];
    if (!leg.ids.length) {
      const next = legs[i + 1];
      anchors[leg.at] = { pointIndex: points.length - 1 };
      points.push(...hairpin(points.at(-2), points.at(-1), next.points[0], next.points[1]));
    } else {
      const join = prior?.ids.length > 0;
      if (join && prior.ids.at(-1) !== leg.ids[0]) throw new Error(`Disconnected at ${leg.at}`);
      const start = join ? 1 : 0;
      anchors[leg.at] = { pointIndex: points.length - start };
      points.push(...leg.points.slice(start));
    }
  }
  if (legs[0].ids[0] !== legs.at(-1).ids.at(-1)) throw new Error("The lap must return to its start node");

  const projected = projectTrack(points.map(asGeo));
  let total = 0;
  const distance = projected.map(({ x, y }, i) => {
    if (i) total += Math.hypot(x - projected[i - 1].x, y - projected[i - 1].y);
    return Math.round(total);
  });
  for (const anchor of Object.values(anchors)) anchor.distance = distance[anchor.pointIndex];
  return { points, anchors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const inputs = process.argv.slice(2);
  if (!inputs.length) throw new Error("usage: node tools/mont-royal-osm.mjs <osm.json> [<osm.json> ...]");
  const course = JSON.parse(readFileSync(new URL("../routes/sources/mont-royal/road-course.json", import.meta.url), "utf8"));
  const elements = inputs.flatMap((file) => JSON.parse(readFileSync(file, "utf8")).elements);
  const { points, anchors } = extractRoad(elements, course);
  const lines = points.map((point) => `    ${JSON.stringify(point)}`).join(",\n");
  const marks = JSON.stringify(anchors, null, 2).replaceAll("\n", "\n  ");
  process.stdout.write(`{\n  "points": [\n${lines}\n  ],\n  "anchors": ${marks}\n}\n`);
}
