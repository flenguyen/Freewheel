import { test } from "node:test";
import assert from "node:assert/strict";

import { createSea } from "../public/js/view3d/scene/sea.js";
import { createRiverLayer } from "../public/js/view3d/scene/riverLayer.js";
import { createTracker } from "../public/js/view3d/scene/tracker.js";
import { qualitySettings } from "../public/js/view3d/quality.js";
import { environmentAt, resolvePreset } from "../public/js/world/daylight.js";
import { riverStrips } from "../public/js/world/plan/riverStrips.js";
import { groundFixture } from "./support/groundFixture.js";
import { tinyWorld } from "./support/planFixture.js";

function water(level, ice = false) {
  const tracker = createTracker();
  const options = { settings: qualitySettings(level), track: tracker.track, uniforms: { time: { value: 0 } } };
  const sea = createSea(groundFixture(), options);
  const style = { color: [0.2, 0.4, 0.6], ice };
  const river = createRiverLayer({ strips: riverStrips(tinyWorld().rivers), style }, options);
  return {
    sea, river, tracker,
    seaMaterial: sea.object.material,
    riverMaterial: river.object.getObjectByName("river-water").material,
  };
}

test("only detailed open water compiles weather ripples", () => {
  for (const level of ["low", "medium", "high", "ultra"]) {
    const { sea, river, seaMaterial, riverMaterial, tracker } = water(level);
    for (const material of [seaMaterial, riverMaterial]) {
      assert.equal("WATER_DETAIL" in material.defines, ["high", "ultra"].includes(level));
    }
    sea.dispose();
    river.dispose();
    assert.equal(tracker.live(), 0);
  }
});

test("frozen rivers stay opaque without moving specular detail", () => {
  const { riverMaterial, sea, river } = water("high", true);
  assert.equal("WATER_DETAIL" in riverMaterial.defines, false);
  assert.equal(riverMaterial.depthWrite, true);
  sea.dispose();
  river.dispose();
});

test("ripples use live rain and glints follow the moon at night", () => {
  const { sea, river, seaMaterial, riverMaterial } = water("high");
  const night = resolvePreset("night");
  const rain = environmentAt(night, "summer", { weather: { kind: "rain", strength: 1 }, precipitation: 0.75 });
  const snow = environmentAt(night, "winter", { weather: { kind: "snow", strength: 1 }, precipitation: 1 });
  for (const [layer, material] of [[sea, seaMaterial], [river, riverMaterial]]) {
    layer.setEnvironment(rain);
    assert.equal(material.uniforms.uRain.value, 0.75);
    assert.deepEqual(material.uniforms.uSunDir.value.toArray(), [...rain.moon]);
    layer.setEnvironment(snow);
    assert.equal(material.uniforms.uRain.value, 0);
    layer.dispose();
  }
});
