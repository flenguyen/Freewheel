import assert from "node:assert/strict";
import test from "node:test";
import { openGrid } from "../../tools/dem.mjs";

const grid = "# west=-74,south=45,east=-73,north=46,step=0.5; rows=north-to-south\n10,20,30\n20,30,40\n40,50,60\n";

test("a cropped elevation grid interpolates from the north-west sample in metres", () => {
  const dem = openGrid(grid);
  assert.equal(dem.elevation(45.75, -73.75), 20);
  assert.equal(dem.elevation(45, -73), 60);
});

test("a road outside the elevation grid gets no invented height", () => {
  assert.ok(Number.isNaN(openGrid(grid).elevation(44.99, -73)));
});

test("a lost elevation sample cannot silently lower the road", () => {
  assert.throws(() => openGrid(grid.replace("40,50", "40,")), /grid/);
});
