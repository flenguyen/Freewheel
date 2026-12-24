import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { RouteGeometry } from "../public/js/route/geometry.js";
import { montRoad, montRoadClearance } from "../public/js/world/plan/montRoad.js";
import { ROAD_KIND } from "../public/js/world/plan/roadStrips.js";
import { roadFrame } from "../public/js/world/roads.js";

const route = new RouteGeometry(JSON.parse(readFileSync(new URL("../../routes/mont-royal.json", import.meta.url), "utf8")));
const plan = montRoad(route, { height: () => 0 });
const point = (d, across) => {
  const { center, right } = roadFrame(route, d);
  return [center[0] + right[0] * across, center[2] + right[2] * across];
};
const quadsNear = (point, kind, radius) => {
  const { kinds, positions } = plan.strips;
  const found = [];
  for (let i = 0; i < kinds.length; i += 4) {
    if (kinds[i] !== kind) continue;
    const j = i * 3;
    const x = (positions[j] + positions[j + 3] + positions[j + 6] + positions[j + 9]) / 4;
    const z = (positions[j + 2] + positions[j + 5] + positions[j + 8] + positions[j + 11]) / 4;
    if (Math.hypot(x - point[0], z - point[1]) < radius) found.push([x, z]);
  }
  return found;
};

test("the uphill carriageway has two separate yellow lines at its left margin", () => {
  const centers = quadsNear(point(1502, -3.35), ROAD_KIND.yellow, 0.25);
  assert.equal(centers.length, 2);
  const gap = Math.hypot(centers[0][0] - centers[1][0], centers[0][1] - centers[1][1]);
  assert.ok(gap >= 0.16 && gap <= 0.25);
  assert.equal(quadsNear(point(1502, 0), ROAD_KIND.yellow, 0.5).length, 0);
});

test("the climb has a continuous white divider and no white shoulder lines", () => {
  for (const distance of [602, 998, 1502, 1834, 2110]) {
    assert.equal(quadsNear(point(distance, 0), ROAD_KIND.marking, 0.5).length, 1);
    for (const side of [-1, 1]) {
      assert.equal(quadsNear(point(distance, side * 3.25), ROAD_KIND.edge, 0.45).length, 0);
    }
  }
});

test("the viewpoint terrace and its railing are on the rider's left", () => {
  assert.equal(quadsNear(point(1878, -26), ROAD_KIND.pavement, 2).length, 1);
  assert.equal(quadsNear(point(1878, 26), ROAD_KIND.pavement, 2).length, 0);
  assert.ok(montRoadClearance(1878, -1) >= 29);
  assert.equal(montRoadClearance(1878, 1), 6);
  assert.ok(plan.furniture.rails.some(({ kind }) => kind === "lookout"));
});

test("the one-way Parc start straight has white lane separation", () => {
  assert.ok(quadsNear(point(86, 0), ROAD_KIND.marking, 1).length);
  assert.equal(quadsNear(point(86, 0), ROAD_KIND.yellow, 1).length, 0);
});
