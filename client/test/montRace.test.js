import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { RouteGeometry } from "../public/js/route/geometry.js";
import { montRace } from "../public/js/view3d/montRace.js";
import { roadFrame, roadHalfWidth, roadSurfaceAt } from "../public/js/world/roads.js";

const route = new RouteGeometry(JSON.parse(readFileSync(new URL("../../routes/mont-royal.json", import.meta.url), "utf8")));
const terrain = { height: () => 100 };
const plan = () => montRace(route, terrain, { drawnHeight: () => 102 });
const nearest = ([x, , z]) => {
  let best = { gap: Infinity };
  for (let d = 600; d <= 2300; d += 2) {
    const { center, right } = roadFrame(route, d);
    const dx = x - center[0];
    const dz = z - center[2];
    const gap = Math.hypot(dx, dz);
    if (gap < best.gap) best = { gap, d, lateral: dx * right[0] + dz * right[2] };
  }
  return best;
};

test("Mont-Royal has two continuous runs of left-side race wraps", () => {
  const { panels } = plan();
  const wraps = panels.filter(({ wrap }) => wrap);
  const runs = wraps.filter(({ a }, i) => i === 0 || a !== wraps[i - 1].b);
  assert.equal(runs.length, 2);
  assert.deepEqual(new Set(wraps.map(({ wrap }) => wrap)), new Set(["snow", "blue", "navy"]));
  for (const { a } of wraps) assert.ok(nearest(a).lateral < -roadHalfWidth(route.lanes));
});

test("the busiest left-hand crowd comes out for a solo rider", () => {
  const { people } = plan();
  const nearRace = people.filter(({ position }) => {
    const { d, lateral } = nearest(position);
    return d >= 970 && d <= 1350 && lateral < -roadHalfWidth(route.lanes);
  });
  assert.ok(nearRace.length > 180);
  assert.ok(nearRace.every(({ rank }) => rank === 0));
});

test("spectator feet meet the drawn verge", () => {
  const { people } = plan();
  assert.ok(people.length > 0);
  const offApron = people.filter(({ position }) => {
    const { d } = nearest(position);
    return d < 1814 || d > 1968;
  });
  assert.ok(offApron.every(({ position }) => position[1] === 102));
});

test("spectators at the lookout stand on its paved apron", () => {
  const { people } = plan();
  const lookout = people.filter(({ position }) => {
    const { d } = nearest(position);
    return d >= 1904 && d < 1920;
  });
  assert.ok(lookout.length > 0);
  for (const { position } of lookout) assert.ok(Math.abs(position[1] - roadSurfaceAt(route, nearest(position).d)) < 0.2);
});

test("an unrelated route gets no Mont-Royal race dressings", () => {
  assert.deepEqual(montRace({ id: "other" }, terrain), { people: [], barriers: [], panels: [] });
});
