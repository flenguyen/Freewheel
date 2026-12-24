import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "../public/js/three.js";
import { createSharedUniforms } from "../public/js/view3d/assets/materials.js";
import { createSettlementLayer } from "../public/js/view3d/scene/settlementLayer.js";
import { createTracker } from "../public/js/view3d/scene/tracker.js";
import { qualitySettings } from "../public/js/view3d/quality.js";
import { extractBuildings } from "../../tools/mont-buildings.mjs";

const origin = [-73.58, 45.51];
const road = { points: [origin, [-73.57, 45.51]] };

test("the extract keeps mapped height, aligns to the road origin and excludes roofs overlapping the road", () => {
  const rectangle = (lon, lat, id, tags) => [
    ...[[0, 0], [0, 0.0001], [0.0002, 0.0001], [0.0002, 0]].map(([dx, dy], i) => ({ type: "node", id: id + i, lon: lon + dx, lat: lat + dy })),
    { type: "way", id, nodes: [id, id + 1, id + 2, id + 3, id], tags },
  ];
  const elements = [
    ...rectangle(-73.579, 45.5102, 1, { building: "apartments", height: "18 m", "building:levels": "5" }),
    ...rectangle(-73.579, 45.50995, 5, { building: "house" }),
  ];
  const { buildings } = extractBuildings(road, [{ elements }]);
  assert.equal(buildings.length, 1);
  const [[x, z, width, depth, yaw, height, levels]] = buildings;
  assert.ok(x > 84 && x < 88 && z < -27 && z > -29);
  assert.ok(width > 15 && depth > 10 && Math.abs(yaw) < 0.01);
  assert.deepEqual([height, levels], [18, 5]);
});

test("the bundled sample includes blocks and skyline and fits the route size budget", () => {
  const source = readFileSync(new URL("../../routes/sources/mont-royal/buildings.json", import.meta.url), "utf8");
  const crowds = JSON.parse(source).buildings;
  assert.ok(crowds.length > 1000);
  assert.ok(source.length < 100_000);
  assert.ok(crowds.some((row) => row[5] > 100));
});

test("mapped blocks produce batched façades, stand on the terrain and release their geometry", () => {
  const tracker = createTracker();
  const layer = createSettlementLayer({ settlements: [], montBuildings: { buildings: [[0, 0, 12, 10, 0, 12, 4, 0], [20, 10, 12, 10, 0, 15, 5, 1]] } }, {
    settings: qualitySettings("high"), uniforms: createSharedUniforms(), track: tracker.track,
    ground: { near: { x0: -100, z0: -100, cell: 200, columns: 2, rows: 2, heights: new Float32Array(4).fill(50) } },
  });
  const camera = new THREE.PerspectiveCamera();
  layer.update({ camera });
  const near = layer.object.getObjectByName("mont-buildings-0-0-near");
  const far = layer.object.getObjectByName("mont-buildings-0-0-far");
  assert.ok(near.isMesh && near.visible && near.castShadow);
  assert.ok(near.geometry.attributes.position.count > far.geometry.attributes.position.count);
  near.geometry.computeBoundingBox();
  assert.ok(near.geometry.boundingBox.min.y > 49 && near.geometry.boundingBox.max.y >= 65);
  camera.position.x = 1000;
  layer.update({ camera });
  assert.ok(!near.visible && far.visible);
  camera.position.x = 5000;
  layer.update({ camera });
  assert.equal(far.visible, false);
  layer.dispose();
  assert.equal(tracker.live(), 0);
});

test("the Cartier Monument stands on the mapped Avenue du Parc terrace with a full-height bronze finial", () => {
  const { buildings } = JSON.parse(readFileSync(new URL("../../routes/sources/mont-royal/buildings.json", import.meta.url), "utf8"));
  const monument = buildings.find((row) => row[7] === 10);
  assert.ok(monument && Math.hypot(monument[0], monument[1]) < 65 && monument[0] < 0);
  const tracker = createTracker();
  const layer = createSettlementLayer({ settlements: [], montBuildings: { buildings: [monument] } }, {
    settings: qualitySettings("high"), uniforms: createSharedUniforms(), track: tracker.track,
  });
  layer.update({ camera: new THREE.PerspectiveCamera() });
  const geometry = layer.object.getObjectByName("mont-buildings--1-0-near").geometry;
  geometry.computeBoundingBox();
  assert.ok(geometry.boundingBox.max.y > 30 && geometry.boundingBox.max.y < 32);
  const { position, color } = geometry.attributes;
  assert.ok(Array.from({ length: position.count }, (_, i) => i)
    .some((i) => position.getY(i) > 27 && color.getY(i) > color.getX(i) * 1.2));
  layer.dispose();
  assert.equal(tracker.live(), 0);
});
