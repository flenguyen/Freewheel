import assert from "node:assert/strict";
import test from "node:test";
import { RouteGeometry } from "../public/js/route/geometry.js";
import { montRoad } from "../public/js/world/plan/montRoad.js";
import { ROAD_KIND } from "../public/js/world/plan/roadStrips.js";
import { extractStreets } from "../../tools/mont-streets.mjs";

test("extract keeps a parallel boulevard and clips it to the ride corridor", () => {
  const road = { points: [[-73.59, 45.51], [-73.59, 45.511]] };
  const elements = [
    { id: 1, type: "node", lon: -73.5902, lat: 45.506 },
    { id: 2, type: "node", lon: -73.5902, lat: 45.515 },
    { id: 3, type: "way", nodes: [1, 2], tags: { highway: "primary", lanes: "3" } },
    { id: 4, type: "way", nodes: [2, 1], tags: { highway: "footway" } },
    { id: 5, type: "way", nodes: [2, 1], tags: { highway: "primary", lanes: "3" } },
  ];
  const found = extractStreets(road, [{ elements }, { elements }], new Set([5]));
  assert.equal(found.length, 1);
  const [[width, points]] = found;
  assert.ok(width >= 8);
  assert.ok(points.every(([x, z]) => x < -10 && x > -25 && z < 140 && z > -252));
});

test("a mapped side street occupies its mapped ground with the drawn terrain height", () => {
  const route = new RouteGeometry({
    id: "mont-royal", lanes: 4, seed: 4, loop: false,
    points: [[0, 0, 10], [400, 0, 10]],
    scenery: { streets: [[7, [[120, 0], [120, 35]]]] },
  });
  const { strips: { kinds, positions } } = montRoad(route, { height: () => 10 }, { drawnHeight: () => 10.25 });
  const street = [];
  for (let i = 0; i < kinds.length; i++) {
    if (kinds[i] === ROAD_KIND.asphalt && positions[i * 3] > 110 && positions[i * 3] < 130 && positions[i * 3 + 2] > 20) street.push(positions[i * 3 + 1]);
  }
  assert.ok(street.length > 0);
  assert.ok(street.every((y) => y >= 10.25 && y < 10.4));
});
