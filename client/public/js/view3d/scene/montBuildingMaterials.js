/** Montréal façades use one shaded wall per side. The repeated masonry and windows add no geometry. */
import { addHook } from "../assets/materials.js";
import { createBuildingMaterials } from "./buildingMerge.js";

function facadeShader(shader) {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nattribute float facadeTile; varying vec3 montFacade;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nmontFacade = vec3(uv, facadeTile);");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>
varying vec3 montFacade;
float montBand(float x, float lo, float hi, float aa) {
  return smoothstep(lo-aa, lo+aa, x) * (1.0-smoothstep(hi-aa, hi+aa, x));
}
`)
    .replace("#include <color_fragment>", `#include <color_fragment>
vec2 aa = clamp(fwidth(montFacade.xy), vec2(0.007), vec2(0.16));
if (montFacade.z > 0.5) {
  vec2 bay = fract(montFacade.xy);
  float mode = montFacade.z;
  bool office = mode > 2.5 && mode < 3.5;
  bool shop = mode > 3.5 && montFacade.y < 1.0;
  float side = shop ? 0.08 : office ? 0.14 : 0.25;
  float low = shop ? 0.08 : office ? 0.25 : 0.27;
  float high = shop ? 0.80 : office ? 0.83 : 0.78;
  float reveal = montBand(bay.x, side-0.035, 1.035-side, aa.x) * montBand(bay.y, low-0.04, high+0.04, aa.y);
  float window = montBand(bay.x, side, 1.0-side, aa.x) * montBand(bay.y, low, high, aa.y);
  float mortar = montBand(fract(bay.y * 12.0), 0.04, 0.14, aa.y * 1.35);
  float sill = montBand(bay.x, side-0.08, 1.08-side, aa.x) * montBand(bay.y, low-0.075, low-0.02, aa.y);
  float mullion = montBand(bay.x, 0.485, 0.515, aa.x) + montBand(bay.y, high-0.13, high-0.105, aa.y);
  float variation = fract(sin(dot(floor(montFacade.xy), vec2(12.9898, 78.233))) * 43758.54);
  vec3 glass = mix(vec3(0.025, 0.045, 0.062), vec3(0.12, 0.17, 0.19), variation);
  vec3 wall = diffuseColor.rgb * (1.0 - mortar * (office ? 0.0 : 0.10));
  wall = mix(wall, wall * 1.32 + 0.025, clamp(sill + reveal * 0.78, 0.0, 1.0));
  diffuseColor.rgb = mix(wall, mix(glass, wall * 0.67, clamp(mullion, 0.0, 0.9)), window * 0.95);
}`);
}
facadeShader.key = "mont-facade";

export function createMontBuildingMaterials({ uniforms, own }) {
  const materials = createBuildingMaterials({ uniforms, own });
  addHook(materials.solid, facadeShader);
  return materials;
}
