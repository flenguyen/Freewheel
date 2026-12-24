import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RouteGeometry } from "../public/js/route/geometry.js";

const file = JSON.parse(readFileSync(new URL("../../routes/mont-royal.json", import.meta.url)));

test("the route retains its optional local scenery for the world worker", () => {
  const scenery = { kind: "mont-royal", relief: [[23, 42]] };
  assert.deepEqual(new RouteGeometry({ ...file, scenery }).scenery, scenery);
});
