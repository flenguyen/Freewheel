import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { RouteGeometry } from "../public/js/route/geometry.js";
import { roadFrame } from "../public/js/world/roads.js";
import { montTerrain } from "../public/js/world/plan/montTerrain.js";
import { openGrid } from "../../tools/dem.mjs";
import { reliefGrid } from "../../tools/mont-land.mjs";

const read = (p) => readFileSync(new URL("../../routes/" + p, import.meta.url), "utf8");
const route = new RouteGeometry(JSON.parse(read("mont-royal.json")));
const [lon, lat] = JSON.parse(read("sources/mont-royal/road.json")).points[0];
const terrain = montTerrain(route, reliefGrid({ lon, lat }, openGrid(read("sources/mont-royal/dem.csv"))));

function offsetHeight(distance, offset) {
  const { center, right } = roadFrame(route, distance);
  return terrain.height(center[0] + right[0] * offset, center[2] + right[2] * offset);
}

test("the mountain falls on opposite sides before and after the switchback", () => {
  assert.ok(Math.abs(offsetHeight(1400, -100) - 159) < 3);
  assert.ok(Math.abs(offsetHeight(1400, 100) - 122) < 3);
  assert.ok(Math.abs(offsetHeight(1850, -100) - 149) < 3);
  assert.ok(Math.abs(offsetHeight(1850, 100) - 183) < 3);
});

test("the road bed and the lookout court follow the asphalt even over a drop", () => {
  for (const distance of [50, 680, 1180, 1420, 1850, 2080, 3200, 11500]) {
    assert.ok(Math.abs(offsetHeight(distance, 3) - route.elevationAt(distance) + 0.45) < 0.15);
  }
  assert.ok(Math.abs(offsetHeight(1850, -26) - route.elevationAt(1850)) < 1);
});
