/**
 * The road's look as pure data: the asphalt grain tile, and how a quad kind
 * is coloured. Textures are DataTextures built from typed arrays (no canvas),
 * so node tests can build every road layer.
 */
import * as THREE from "../../three.js";
import { ROAD_KIND } from "../../world/plan/roadStrips.js";

const SIZE = 128;

/**
 * A tileable grain for asphalt: fine speckle, a few darker patches and hairline
 * cracks, as a grey multiplier (about 0.85 on average) over the vertex colour.
 * Deterministic.
 * @returns {import("../../three.js").DataTexture}
 */
export function asphaltTexture() {
  let seed = 4242;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const wrap = (v) => ((v % SIZE) + SIZE) % SIZE;
  const level = new Float32Array(SIZE * SIZE).fill(0.86);
  for (let i = 0; i < SIZE * SIZE; i += 1) level[i] += (random() - 0.5) * 0.24;
  for (let patch = 0; patch < 10; patch += 1) {
    const [cx, cy, r, dark] = [random() * SIZE, random() * SIZE, 8 + random() * 16, 0.05 + random() * 0.07];
    for (let y = -r; y <= r; y += 1) {
      for (let x = -r; x <= r; x += 1) if (x * x + y * y < r * r) level[wrap(Math.round(cy + y)) * SIZE + wrap(Math.round(cx + x))] -= dark;
    }
  }
  for (let crack = 0; crack < 8; crack += 1) {
    let [x, y] = [random() * SIZE, random() * SIZE];
    for (let k = 0; k < 30; k += 1) {
      level[wrap(Math.round(y)) * SIZE + wrap(Math.round(x))] -= 0.2;
      x += (random() - 0.5) * 3;
      y += random() * 2;
    }
  }
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let i = 0; i < SIZE * SIZE; i += 1) {
    const v = Math.round(Math.min(1, Math.max(0, level[i])) * 255);
    data.set([v, v, v, 255], i * 4);
  }
  const texture = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/**
 * The colour of each quad kind for a style (`roadStyle`); kinds a style has no
 * colour for (bank, rut without the season's shapes) fall back to the verge.
 * @param {import("../roadStyle.js").RoadStyle} style
 * @returns {number[][]} indexed by `ROAD_KIND`
 */
export function kindColors(style) {
  const colors = [];
  colors[ROAD_KIND.asphalt] = style.surface;
  colors[ROAD_KIND.verge] = style.verge;
  colors[ROAD_KIND.marking] = style.marking;
  colors[ROAD_KIND.bank] = style.bank?.color ?? style.verge;
  colors[ROAD_KIND.rut] = style.rut?.color ?? style.surface;
  colors[ROAD_KIND.edge] = style.edge;
  colors[ROAD_KIND.yellow] = [0.94, 0.58, 0.045];
  const pavement = style.pavement ?? style.verge;
  colors[ROAD_KIND.pavement] = pavement;
  // Setts in the pavement's stone, darker from the road's dirt.
  colors[ROAD_KIND.gutter] = pavement.map((v) => v * 0.72);
  return colors;
}

/** World-space surface grain shared across road cells, corner pads and side streets. */
export function roadDetailHook(wetness, winter, horizon, standard) {
  const hook = (shader) => {
    shader.uniforms.uRoadWetness = wetness;
    if (standard) shader.uniforms.uRoadHorizon = horizon;
    shader.uniforms.uRoadWinter = { value: Number(winter) };
    shader.vertexShader = `attribute vec2 aRoadSurface;
      varying vec2 vRoadWorld, vRoadSurface;
      ${shader.vertexShader.replace("#include <project_vertex>", ROAD_DETAIL_VERTEX)}`;
    shader.fragmentShader = `uniform float uRoadWetness, uRoadWinter;
      uniform vec3 uRoadHorizon;
      varying vec2 vRoadWorld, vRoadSurface;
      ${shader.fragmentShader
        .replace("#include <map_fragment>", "")
        .replace("#include <color_fragment>", ROAD_DETAIL_FRAGMENT)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.26, roadWet);")}`;
    // Lambert has no view position varying. Keep its textured road for the lighting trial.
    if (standard) shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", ROAD_REFLECTION);
  };
  return Object.assign(hook, { key: standard ? "roadDetail" : "roadDetailLambert" });
}

const ROAD_DETAIL_VERTEX = `#include <project_vertex>
  vRoadWorld = (modelMatrix * vec4(position, 1.0)).xz;
  vRoadSurface = aRoadSurface;`; // i18n-ok: GLSL

// All scales read the scene's mipmapped grain atlas. The broad channel uses
// the same world scale as the ground next to it, while the fine channel shows aggregate.
const ROAD_DETAIL_FRAGMENT = `#include <color_fragment>
  float roadKind = vRoadSurface.x;
  float asphalt = 1.0 - step(0.5, roadKind);
  float verge = 1.0 - step(0.5, abs(roadKind - ${ROAD_KIND.verge}.0));
  float bank = 1.0 - step(0.5, abs(roadKind - ${ROAD_KIND.bank}.0));
  float grit = max(verge, bank);
  float snow = uRoadWinter * grit;
  float macro = texture2D(map, vRoadWorld * 0.012).g;
  // Rotate the middle octave to avoid aligning its repeat with the fine grain.
  vec2 patches = texture2D(map, mat2(0.078,0.041,-0.041,0.078) * vRoadWorld).rg;
  // Bend the fine pattern with that slower sample so the road never shows a grid of repeated tiles.
  float aggregate = texture2D(map, vRoadWorld * 1.45 + patches * 1.4).r - 0.5;
  float roadShade = mix(0.95, 0.83, asphalt) + (macro - 0.5) * 0.24
    + (patches.r - 0.5) * mix(0.24, 0.42, grit)
    + aggregate * mix(mix(0.42, 0.68, grit), 0.23, snow);
  float shoulder = smoothstep(0.1, 0.88, vRoadSurface.y);
  roadShade *= 1.0 - shoulder * (0.08 + 0.13 * macro);
  float roadWet = 0.0;
  if (uRoadWetness > 0.0) {
    float pooling = smoothstep(0.31, 0.68, mix(macro, patches.r, 0.72));
    roadWet = uRoadWetness * mix(0.27, 0.88, pooling) * mix(0.44, 1.0, asphalt) * (1.0 - snow);
    roadShade *= 1.0 - 0.48 * roadWet;
  }
  diffuseColor.rgb *= roadShade;`; // i18n-ok: GLSL


// A rain film reflects the horizon at grazing angles. Use the scene sky and
// the standard material's view-space normal before fog and tone mapping.
// The wetness uniform is shared across all cells and never changes programs.
const ROAD_REFLECTION = `
  if (uRoadWetness > 0.0) {
    float rim = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    float fresnel = 0.025 + 0.54 * rim * rim * rim;
    float film = roadWet * smoothstep(0.26, 0.66, patches.g + 0.28 * aggregate);
    outgoingLight = mix(outgoingLight, uRoadHorizon, asphalt * fresnel * film);
  }
  #include <opaque_fragment>`; // i18n-ok: GLSL
