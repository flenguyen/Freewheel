import { test } from "node:test";
import assert from "node:assert/strict";
import { createSky } from "../public/js/view3d/scene/sky.js";
import { createTracker } from "../public/js/view3d/scene/tracker.js";
import { environmentAt, resolvePreset } from "../public/js/world/daylight.js";

function skyFixture(worldDetail) {
  const tracker = createTracker();
  const sky = createSky({ uniforms: { time: { value: 0 } }, track: tracker.track, settings: { worldDetail } });
  return { sky, material: sky.object.material, tracker };
}

test("only detailed skies compile the sunward cloud lighting", () => {
  for (const detail of [true, false]) {
    const { sky, material } = skyFixture(detail);
    assert.equal("SKY_SCATTER" in material.defines, detail);
    sky.dispose();
  }
});

test("a golden sky follows the sun and loses its bright rims as a storm closes in", () => {
  const { sky, material, tracker } = skyFixture(true);
  const golden = resolvePreset("golden");
  sky.setEnvironment(environmentAt(golden, "summer"));
  assert.deepEqual(material.uniforms.uSunDir.value.toArray(), [...golden.sun]);
  assert.equal(material.uniforms.uDirect.value, 1);
  sky.setEnvironment(environmentAt(golden, "summer", { weather: { kind: "storm", strength: 1 } }));
  assert.equal(material.uniforms.uDirect.value, 0);
  sky.setEnvironment(environmentAt(resolvePreset("night"), "summer"));
  assert.equal(material.uniforms.uDirect.value, 0);
  sky.dispose();
  assert.equal(tracker.live(), 0);
});
