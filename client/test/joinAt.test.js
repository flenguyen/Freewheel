import { test } from "node:test";
import assert from "node:assert/strict";

import { joinAtMetres, joinRouteId } from "../public/js/ride/joinAt.js";

test("reads the join point in metres", () => assert.equal(joinAtMetres("?at=6490"), 6490));

test("no at parameter joins at the start as usual", () => assert.equal(joinAtMetres(""), null));

test("a negative join point is ignored", () => assert.equal(joinAtMetres("?at=-5"), null));

test("a join point that is not a number is ignored", () => assert.equal(joinAtMetres("?at=abc"), null));

test("an empty join point is ignored", () => assert.equal(joinAtMetres("?at="), null));

test("a climb link selects its course over saved or first-run choices", () => {
  const query = "?route=mont-royal&at=1118&season=summer";
  assert.equal(joinRouteId(query, null), "mont-royal");
  assert.equal(joinRouteId(query, "rolling-hills"), "mont-royal");
});

test("an invitation takes priority over a route preview", () => {
  assert.equal(joinRouteId("?route=mont-royal", "cape-loop", { routeId: "rolling-hills" }), "rolling-hills");
});

test("a missing or empty route keeps the saved choice", () => {
  for (const search of ["", "?at=730", "?route=%20"]) assert.equal(joinRouteId(search, "cape-loop"), "cape-loop");
});

test("a route-specific jump cannot place a rider on another road", () => {
  const query = "?route=mont-royal&at=1118";
  assert.equal(joinAtMetres(query, "mont-royal"), 1118);
  assert.equal(joinAtMetres(query, "rolling-hills"), null);
  assert.equal(joinAtMetres("?at=1118", "rolling-hills"), 1118);
});
