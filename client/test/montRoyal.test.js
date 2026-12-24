import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GRADE_WINDOW_M, RouteGeometry } from "../public/js/route/geometry.js";
import { resolveZones } from "../public/js/world/zones.js";
import { buildCircuit } from "../../tools/mont-royal.mjs";

const read = (name) => readFileSync(new URL("../../routes/" + name, import.meta.url), "utf8");
const file = () => JSON.parse(read("mont-royal.json"));

test("the committed Mont-Royal lap regenerates offline from the road and elevation extracts", () => {
  const road = JSON.parse(read("sources/mont-royal/road.json"));
  const local = (name) => JSON.parse(read("sources/mont-royal/" + name + ".json"));
  const scenery = { buildings: local("buildings"), canopy: local("canopy"), streets: local("streets") };
  assert.deepEqual(buildCircuit(road, read("sources/mont-royal/dem.csv"), scenery), file());
});

test("Mont-Royal is a closed, independent world with its own virtual export origin", () => {
  const route = new RouteGeometry(file());
  assert.equal(route.map, null);
  assert.equal(route.loop, true);
  assert.deepEqual(route.nodes[0], route.nodes.at(-1));
  assert.deepEqual(route.geo, { lat: 38.5, lon: 2.6 });
});

test("the Mont-Royal lap follows the 2025 circuit distance and ascent", () => {
  const route = new RouteGeometry(file());
  const gain = route.nodes.slice(1).reduce((sum, node, i) => sum + Math.max(0, node.elevation - route.nodes[i].elevation), 0);
  assert.ok(Math.abs(route.length - 12300) < 250, route.length);
  assert.ok(Math.abs(gain - 269) < 27, gain);
});

test("Camillien-Houde starts near Parc and finishes at the crest", () => {
  const route = new RouteGeometry(file());
  const climb = route.markers.find((m) => m.name === "Camillien-Houde" && m.type === "climb");
  assert.ok(climb && Math.abs(climb.distance - 300) < 100);
  assert.ok(Math.abs(climb.length - 1800) < 100);
  const summit = route.elevationAt(climb.distance + climb.length);
  assert.ok(route.maxElevation - summit < 3, summit);
  const grade = 100 * (summit - route.elevationAt(climb.distance)) / climb.length;
  assert.ok(grade > 7 && grade < 8.5, grade);
});

test("every trainer grade stays within 12%, including corners and the lap seam", () => {
  const route = new RouteGeometry(file());
  // Slope over a sliding window is piecewise linear. Its extrema occur when either edge meets a node.
  for (const d of route.cumulative) {
    for (const at of [d - GRADE_WINDOW_M / 2, d + GRADE_WINDOW_M / 2]) {
      assert.ok(Math.abs(route.gradeAt(at)) <= 12, `${route.gradeAt(at)}% at ${at}`);
    }
  }
});

test("the lookout opens between two wooded stretches above the city", () => {
  const route = new RouteGeometry(file());
  const { cities, forests, lookouts } = resolveZones(route);
  const [{ at }] = lookouts;
  assert.ok(at > 1000 && at < 2100);
  assert.ok(forests.some((z) => z.to < at) && forests.some((z) => z.from > at));
  assert.ok(cities.some((z) => z.from < 300) && cities.some((z) => z.to > 9000));
});
