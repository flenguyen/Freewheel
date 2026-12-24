#!/usr/bin/env node
/** Regenerate the 2025-style lap from the two local extracts with node tools/mont-royal.mjs. */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { toLatLon } from "../client/public/js/route/geo.js";
import { RouteGeometry, GRADE_WINDOW_M } from "../client/public/js/route/geometry.js";
import { gpxToRoute, projectTrack, resample } from "../client/public/js/route/gpxImport.js";
import { reliefGrid } from "./mont-land.mjs";
import { openGrid } from "./dem.mjs";
import { formatRoute } from "./format-route.mjs";

/** Sample along long straights too. OSM puts nodes at bends, regardless of changes in slope. */
function roadTrack(points, dem) {
  const road = points.map(([lon, lat]) => ({ lon, lat, ele: 0 }));
  const samples = resample(projectTrack(road), 5);
  const track = samples.map(({ x, y }) => {
    const { lat, lon } = toLatLon(x, y, road[0]);
    const height = dem.elevation(lat, lon);
    if (!Number.isFinite(height)) throw new Error(`Missing terrain at ${lat}, ${lon}`);
    return `<trkpt lat="${lat}" lon="${lon}"><ele>${height}</ele></trkpt>`;
  });
  return `<gpx><trk><trkseg>${track.join("\n")}</trkseg></trk></gpx>`;
}

export function buildCircuit({ points, anchors }, grid, { buildings, streets, canopy }) {
  const { route } = gpxToRoute(roadTrack(points, openGrid(grid)), {
    id: "mont-royal",
    name: "Mont-Royal",
    description: "Climb Camillien-Houde past the lookout, then race back through Montréal to Avenue du Parc. © OpenStreetMap contributors (ODbL) · NRCan",
    seed: 1974,
    // As for Lanzarote, keep virtual activities clear of real outdoor segments.
    geo: { lat: 38.5, lon: 2.6 },
    sigma: 25,
    markers: [{ type: "climb", name: "Camillien-Houde", distance: 1200 }],
  });
  const lookout = anchors.lookout.distance;
  route.zones = [
    { type: "city", from: 0, to: 400 },
    { type: "forest", from: 510, to: lookout - 80 },
    { type: "lookout", at: lookout },
    { type: "forest", from: lookout + 80, to: 3830 },
    { type: "city", from: 4300, to: 4850 },
    { type: "city", from: 5120, to: 5560 },
    { type: "forest", from: 6010, to: 6740 },
    { type: "city", from: 7450, to: 8060 },
    { type: "city", from: 8750, to: 9210 },
    { type: "city", from: 10100, to: 10600 },
    { type: "city", from: 11400, to: 11900 },
  ];
  const [lon, lat] = points[0];
  route.scenery = { kind: "mont-royal", relief: reliefGrid({ lon, lat }, openGrid(grid)), buildings, streets, canopy };
  return route;
}

/** Evaluate the rounded file with the same sliding grade window as the trainer. */
function report(file) {
  const route = new RouteGeometry(file);
  const climb = route.markers.find((m) => m.name === "Camillien-Houde");
  if (!climb) throw new Error("No Camillien-Houde ascent detected");
  const gain = route.nodes.slice(1).reduce((sum, n, i) => sum + Math.max(0, n.elevation - route.nodes[i].elevation), 0);
  const rise = route.elevationAt(climb.distance + climb.length) - route.elevationAt(climb.distance);
  const edges = route.cumulative.flatMap((d) => [d - GRADE_WINDOW_M / 2, d + GRADE_WINDOW_M / 2]);
  const slopes = edges.map((d) => route.gradeAt(d));
  const uphill = edges.filter((d) => d >= climb.distance && d <= climb.distance + climb.length);
  console.log(`Lap: ${route.length.toFixed(0)} m, +${gain.toFixed(1)} m, grades ${Math.min(...slopes).toFixed(1)} to ${Math.max(...slopes).toFixed(1)}%`);
  console.log(`Camillien-Houde: at ${climb.distance} m, ${climb.length} m, +${rise.toFixed(1)} m, ${(100 * rise / climb.length).toFixed(1)}% average, ${Math.max(...uphill.map((d) => route.gradeAt(d))).toFixed(1)}% peak`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = (name) => readFileSync(new URL("../routes/sources/mont-royal/" + name, import.meta.url), "utf8");
  const file = buildCircuit(JSON.parse(read("road.json")), read("dem.csv"), {
    buildings: JSON.parse(read("buildings.json")),
    streets: JSON.parse(read("streets.json")),
    canopy: JSON.parse(read("canopy.json")),
  });
  report(file);
  writeFileSync(new URL("../routes/mont-royal.json", import.meta.url), formatRoute(file));
}
