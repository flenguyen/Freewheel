import assert from "node:assert/strict";
import test from "node:test";
import { canopyPeaks } from "../../tools/mont-canopy.mjs";

const grid = { x0: -10, z0: -10, cell: 2, columns: 11, rows: 11 };
const heights = new Uint8Array(121);
for (let z = 3; z <= 7; z++) for (let x = 3; x <= 7; x++) heights[z * 11 + x] = 20 - Math.abs(x - 5) - Math.abs(z - 5);

test("one surveyed crown produces one peak at its measured height", () => {
  assert.deepEqual(canopyPeaks(grid, heights, () => false), [[0, 0, 20]]);
});

test("a roof or a single tall pixel cannot seed a tree", () => {
  assert.deepEqual(canopyPeaks(grid, heights, () => true), []);
  const spike = new Uint8Array(121);
  spike[60] = 30;
  assert.deepEqual(canopyPeaks(grid, spike, () => false), []);
});

test("trees along the edge of continuous layered woodland survive peak suppression", () => {
  const woodland = Uint8Array.from(heights, (_, k) => 8 + Math.floor(k % 11));
  assert.ok(canopyPeaks(grid, woodland, () => false, () => true).length > 0);
});
