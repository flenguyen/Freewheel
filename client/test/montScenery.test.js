import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RouteGeometry } from "../public/js/route/geometry.js";

import { buildWorld } from "../public/js/view3d/world.js";
import { sceneOf } from "../public/js/view3d/worldScene.js";
import { createWorldScene } from "../public/js/view3d/scene/worldScene.js";
import { qualitySettings } from "../public/js/view3d/quality.js";
import { createForestLayer } from "../public/js/view3d/scene/forestLayer.js";
import { createRoadsideLayer } from "../public/js/view3d/scene/roadsideLayer.js";
import { createSharedUniforms } from "../public/js/view3d/assets/materials.js";
import { createTracker } from "../public/js/view3d/scene/tracker.js";
import { heightSampler } from "../public/js/view3d/scene/grassField.js";
import { roadFrame } from "../public/js/world/roads.js";
import { ROAD_KIND } from "../public/js/world/plan/roadStrips.js";
import { kindColors } from "../public/js/view3d/assets/road.js";

const file = JSON.parse(readFileSync(new URL("../../routes/mont-royal.json", import.meta.url)));

test("the route retains its optional local scenery for the world worker", () => {
  const scenery = { kind: "mont-royal", relief: [[23, 42]] };
  assert.deepEqual(new RouteGeometry({ ...file, scenery }).scenery, scenery);
});

const route = new RouteGeometry(file);
const world = buildWorld(route);

test("the GP lap has no valley cafés, gym, preset villages or farms", () => {
  for (const items of [world.cafeSites, world.gyms, world.boards, world.plan.settlements, world.plan.farms, world.plan.turbines, world.plan.fields]) assert.equal(items.length, 0);
});

test("the worker receives surveyed city blocks and the actual race road", () => {
  assert.ok(world.plan.montBuildings?.buildings.length > 1000);
  assert.ok(world.furniture.lamps.length > 150);
  assert.ok(world.furniture.panels.length > 100);
});

test("the dense part of Camillien-Houde has trees on both verges with room for riders", () => {
  const sides = [0, 0];
  const height = heightSampler(world.ground.near);
  for (const items of Object.values(world.plan.trees)) {
    for (let i = 0; i < items.length; i += 5) {
      const x = items[i], z = items[i + 2];
      const nearest = world.terrain.index.nearest(x, z, 1);
      if (!nearest || nearest.distance > 22) continue;
      assert.ok(nearest.distance >= 5.9);
      const d = nearest.sample.distance;
      if (d < 680 || d > 1750) continue;
      const { center, right } = roadFrame(route, d);
      sides[Number((x - center[0]) * right[0] + (z - center[2]) * right[2] > 0)]++;
      assert.ok(Math.abs(items[i + 1] - height(x, z)) < 0.35);
    }
  }
  assert.ok(Math.min(...sides) >= 50, sides.join(","));
});

test("the near mesh stays below the road on the climb and descent", () => {
  const at = heightSampler(world.ground.near);
  for (let d = 580; d < 3880; d += 2) {
    const { center, right } = roadFrame(route, d);
    for (const side of [-3.5, 0, 3.5]) {
      assert.ok(at(center[0] + right[0] * side, center[2] + right[2] * side) < center[1] + 0.02, "exposed ground at " + d);
    }
  }
});

test("the transferred Montréal scene builds every layer and releases its resources", () => {
  const tracker = createTracker();
  const scene = createWorldScene(structuredClone(sceneOf(world)), { settings: qualitySettings("high"), track: tracker.track });
  assert.ok(scene.scene.getObjectByName("settlements").children.length > 0);
  scene.dispose();
  assert.equal(tracker.live(), 0);
});

test("High retains the sealed asphalt and narrow tar repairs on Camillien-Houde", () => {
  const tracker = createTracker();
  const scene = createWorldScene(sceneOf(world), { settings: qualitySettings("high"), track: tracker.track });
  const base = kindColors(world.roads.style)[ROAD_KIND.asphalt][0];
  const tones = new Set();
  scene.scene.getObjectByName("roads").traverse(({ name, geometry }) => {
    if (name !== "road-surface") return;
    const { color, aRoadSurface } = geometry.attributes;
    for (let i = 0; i < color.count; i += 4) {
      if (aRoadSurface.getX(i) === ROAD_KIND.asphalt) tones.add(Math.round(100 * color.getX(i) / base));
    }
  });
  scene.dispose();
  assert.ok(tones.has(37) && tones.has(69), "both asphalt tones should reach the shader");
});

test("the lookout has a view over the low growth beyond its railing", () => {
  const { center, right, forward } = roadFrame(route, 1880);
  for (const trees of Object.values(world.plan.trees)) {
    for (let i = 0; i < trees.length; i += 5) {
      const x = trees[i] - center[0], z = trees[i + 2] - center[2];
      const across = -x * right[0] - z * right[2];
      const along = x * forward[0] + z * forward[2];
      if (Math.abs(along) < 38 && across > 30 && across < 68) {
        assert.ok(trees[i + 1] + 11 * trees[i + 4] < center[1] - 2, "blocked sightline at " + across);
      }
    }
  }
});

test("street trees stay narrow enough to leave sky above the riding lane", () => {
  const trees = world.plan.trees.broadleaf;
  for (let i = 0; i < trees.length; i += 5) {
    const nearest = world.terrain.roadAt(trees[i], trees[i + 2]);
    if (nearest && nearest.gap < 22) assert.ok(trees[i + 4] <= 1.66);
  }
});

test("the dense mountain forest and undergrowth can be culled in short sections", () => {
  const tracker = createTracker();
  const opts = { settings: qualitySettings("high"), track: tracker.track, uniforms: createSharedUniforms() };
  for (const make of [createForestLayer, createRoadsideLayer]) {
    const plants = make(world.plan, opts);
    const span = Math.max(...plants.chunks.map((c) => Math.max(c.x1 - c.x0, c.z1 - c.z0)));
    plants.dispose();
    assert.ok(span > 0 && span <= 120, "plant batch spans " + span + " m");
  }
  assert.equal(tracker.live(), 0);
});
