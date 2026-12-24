import assert from "node:assert/strict";
import test from "node:test";
import { extractRoad } from "../../tools/mont-royal-osm.mjs";

const nodes = [
  { type: "node", id: 1, lon: -73.58, lat: 45.51, user: "discarded" },
  { type: "node", id: 2, lon: -73.579, lat: 45.51 },
  { type: "node", id: 3, lon: -73.579, lat: 45.5098 },
  { type: "node", id: 4, lon: -73.58, lat: 45.5098 },
];
const elements = [...nodes,
  { type: "way", id: 11, version: 1, nodes: [2, 1] },
  { type: "way", id: 12, version: 1, nodes: [3, 4, 1] },
];

test("the race trace can run against a road's mapped direction", () => {
  const { points } = extractRoad([...elements, { type: "way", id: 13, version: 1, nodes: [2, 3] }], [
    { at: "startFinish", ways: [[11, 1, 1, 2], [13, 1, 2, 3], [12, 1, 3, 1]] },
  ]);
  assert.deepEqual(points, [...nodes, nodes[0]].map(({ lon, lat }) => [lon, lat]));
});

test("the temporary race turnaround arcs right between the divided carriageways", () => {
  const { points, anchors } = extractRoad(elements, [
    { at: "startFinish", ways: [[11, 1, 1, 2]] },
    { at: "hairpin" },
    { at: "finishStraight", ways: [[12, 1, 3, 1]] },
  ]);
  const curve = points.slice(anchors.hairpin.pointIndex, anchors.finishStraight.pointIndex + 1);
  assert.ok(curve.slice(1, -1).every(([lon, lat]) => lon > -73.579 && lat < 45.51 && lat > 45.5098));
  assert.ok(curve.length > 4);
});

test("a missing mapped connection fails instead of drawing a shortcut", () => {
  assert.throws(() => extractRoad(elements, [
    { at: "startFinish", ways: [[11, 1, 1, 2], [12, 1, 3, 1]] },
  ]), /Way 12 is disconnected/);
});
