/**
 * The road's furniture from the placements the world's worker made (`world.furniture`): guard rails (a post and a
 * beam per segment, each kind one instanced mesh), the crowd barriers (a post and a striped board per segment), the warning triangles and village boards (a post mesh and a
 * painted-face mesh per kind) and the flamme rouge over the road. Static. The painted faces glow a little more at
 * dusk and night (`env.night`). Their colours are the biome's palette.
 */
import * as THREE from "../../three.js";
import { addHook, cloudShadows, heightFog } from "../assets/materials.js";
import { box, colour, cylinder, merge, rod, taper } from "../assets/geom.js";
import { createFaceMaterial, flammeRougeParts, villageSignParts, warningSignParts } from "../assets/props/roadSigns.js";
import { shadowReach } from "../quality.js";
import { createNearShadows } from "./nearShadows.js";
import { createOwner } from "./tracker.js";

/** Side (metres) of the areas the furniture is grouped in, so the camera culls the far ones. */
const CELL = 300;

/** How much a sign face gives off of its own colour by day, and the most it adds at night. */
const GLOW = Object.freeze({ day: 0.1, night: 0.6 });
/** A rail's beam: height and depth (metres), and how high it floats above the road. */
const BEAM = Object.freeze({ height: 0.3, depth: 0.06, lift: 0.55 });
/** A rail's post: width, height and how far its centre stands over the road. */
const POST = Object.freeze({ width: 0.12, height: 0.9, lift: 0.2 });
/** A barrier's board: height, depth and how high it floats; its post's width and height. */
const BOARD = Object.freeze({ height: 0.28, depth: 0.04, lift: 0.85 });
const BARRIER_POST = Object.freeze({ width: 0.07, height: 1.0 });
const UP = new THREE.Vector3(0, 1, 0);

const linear = ([r, g, b]) => new THREE.Color().setRGB(r, g, b);

/**
 * @param {{furniture?: {rails: {a: number[], b: number[], kind?: string}[], lamps?: {position: number[], yaw: number}[], signs: {kind: string, position: number[], yaw: number}[],
 *   flammeRouge: {position: number[], yaw: number, halfWidth: number}|null}}} world
 * @param {{biome: import("../biomes/index.js").Biome, settings: import("../quality.js").QualitySettings, uniforms?: object, track: import("./tracker.js").Tracker["track"]}} options
 */
export function createFurnitureLayer(world, { biome, settings, uniforms, track }) {
  const { own, disposeAll } = createOwner(track);
  const { rails = [], signs = [], flammeRouge = null, barriers = [], lamps = [] } = world.furniture ?? {};
  const palette = biome.palette;
  const object = new THREE.Group();
  object.name = "furniture";
  const hook = (material) => (uniforms ? addHook(addHook(material, cloudShadows(uniforms)), heightFog(uniforms)) : material);
  const solid = () => hook(own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })));
  const faces = hook(createFaceMaterial(own));
  const scratch = { matrix: new THREE.Matrix4(), along: new THREE.Vector3(), across: new THREE.Vector3(), at: new THREE.Vector3(), size: new THREE.Vector3(1, 1, 1), turn: new THREE.Quaternion(), angles: new THREE.Euler(0, 0, 0, "YXZ") };

  /** Each kind's instanced meshes, one per area: the camera culls the ones out of view or beyond `reach`, and their
   * shadows are cast from near the rider only (nearShadows.js). The route's furniture in one mesh was drawn whole,
   * every frame, wherever the rider was. */
  const byKind = [];
  /**
   * Instanced meshes of `geometry`, one per `CELL` area, with one matrix per entry (`matrixOf(entry, matrix)` writes
   * it) and, given `colorOf(entry, color)`, a colour.
   */
  const instanced = (name, geometry, material, entries, matrixOf, colorOf = null) => {
    own(geometry);
    const areas = new Map();
    for (const entry of entries) {
      const elements = matrixOf(entry, scratch.matrix).elements.slice();
      const key = `${Math.floor(elements[12] / CELL)},${Math.floor(elements[14] / CELL)}`;
      if (!areas.has(key)) areas.set(key, []);
      areas.get(key).push({ entry, elements });
    }
    const meshes = [];
    const color = new THREE.Color();
    for (const list of areas.values()) {
      const mesh = new THREE.InstancedMesh(geometry, material, list.length);
      mesh.name = name;
      list.forEach(({ entry, elements }, i) => {
        mesh.instanceMatrix.array.set(elements, i * 16);
        if (colorOf) mesh.setColorAt(i, colorOf(entry, color));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      object.add(mesh);
      meshes.push(mesh);
    }
    byKind.push(meshes);
    return meshes;
  };

  const railKinds = new Map();
  for (const rail of rails) {
    const kind = rail.kind ?? "rails";
    if (!railKinds.has(kind)) railKinds.set(kind, []);
    railKinds.get(kind).push(rail);
  }
  for (const [kind, placed] of railKinds) {
    // Stretch a unit-length beam from a to b; posts stand at a.
    const grey = colour("#a4acb0");
    const black = colour("#252a2b");
    let beams;
    let posts;
    if (kind === "lookout") {
      beams = merge([0.23, 0.56, 0.89].map((y) => box(1, 0.042, 0.042, black, 0, y, 0)));
      posts = merge([
        cylinder(0.038, 0.054, 0.98, 8, black, 0, 0.49),
        cylinder(0.044, 0.057, 0.05, 8, black, 0, 0.98),
        cylinder(0.085, 0.085, 0.029, 8, black, 0, 0.015),
      ]);
    } else if (kind === "cutting") {
      const concrete = colour("#91928a");
      const mesh = colour("#68777a");
      const wire = [];
      // Diagonal mesh wires inside a panel stretched to the four-metre
      // roadside span. Clip their ends inside each panel's frame.
      const diagonal = 0.40;
      for (let x = -0.5 - diagonal; x < 0.5; x += 0.06) {
        const a = Math.max(-0.5, x);
        const b = Math.min(0.5, x + diagonal);
        if (b - a < 0.001) continue;
        const low = 0.83 + (a - x) / diagonal * 1.54;
        const high = 0.83 + (b - x) / diagonal * 1.54;
        wire.push(rod([a, low, 0], [b, high, 0], 0.005, mesh, 3, true));
        wire.push(rod([a, 3.2 - low, 0], [b, 3.2 - high, 0], 0.005, mesh, 3, true));
      }
      beams = merge([
        box(1, 0.73, 0.35, concrete, 0, 0.37, 0),
        box(1, 0.11, 0.28, concrete, 0, 0.77, 0),
        box(1, 0.034, 0.045, mesh, 0, 2.38, 0),
        ...wire,
      ]);
      posts = merge([box(0.05, 1.56, 0.056, mesh, 0, 1.60, 0)]);
    } else if (kind === "galvanized") {
      beams = merge([
        box(1, 0.30, 0.035, grey, 0, 0.66, 0),
        box(1, 0.072, 0.095, grey, 0, 0.58, 0),
        box(1, 0.072, 0.095, grey, 0, 0.74, 0),
      ]);
      posts = merge([box(0.14, 1.16, 0.14, colour("#80898e"), 0, 0.23, 0)]);
    } else {
      beams = merge([box(1, BEAM.height, BEAM.depth, linear(palette.metal), 0, BEAM.lift, 0)]);
      posts = merge([box(POST.width, POST.height, POST.width, linear(palette.pole), 0, POST.lift, 0)]);
    }
    const { along, across, at } = scratch;
    instanced(kind, beams, solid(), placed, ({ a, b }, matrix) => {
      along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      across.crossVectors(along, UP).normalize();
      return matrix.makeBasis(along, UP, across).setPosition(at.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2));
    });
    instanced(kind === "rails" ? "rail-posts" : kind + "-posts", posts, solid(), placed, ({ a, b }, matrix) => {
      along.set(b[0] - a[0], 0, b[2] - a[2]).normalize();
      across.crossVectors(along, UP);
      return matrix.makeBasis(along, UP, across).setPosition(at.set(a[0], a[1], a[2]));
    });
  }

  if (barriers.length > 0) {
    // The board is a unit box along x like a rail's beam; its stripe colour is the instance's.
    const stripe = new THREE.Color();
    instanced("barriers", merge([box(1, BOARD.height, BOARD.depth, new THREE.Color().setRGB(1, 1, 1), 0, 0, 0)]), solid(), barriers, ({ a, b }, matrix) => {
      const { along, across, at } = scratch;
      along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      // Where the road's start cuts a segment to nothing there is nothing to draw.
      if (along.lengthSq() < 1e-9) return matrix.makeScale(0, 0, 0);
      across.crossVectors(along, UP).normalize();
      return matrix.makeBasis(along, UP, across).setPosition(at.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + BOARD.lift, (a[2] + b[2]) / 2));
    }, ({ color }, out) => out.copy(stripe.setRGB(...color)));
    const post = box(BARRIER_POST.width, BARRIER_POST.height, BARRIER_POST.width, linear(biome.road.barrier.post), 0, BARRIER_POST.height / 2, 0);
    instanced("barrier-posts", merge([post]), solid(), barriers, ({ a }, matrix) => matrix.makeTranslation(a[0], a[1], a[2]));
  }

  const placeSign = ({ position, yaw }, matrix) => {
    scratch.angles.y = yaw;
    return matrix.compose(scratch.at.fromArray(position), scratch.turn.setFromEuler(scratch.angles), scratch.size);
  };
  if (lamps.length > 0) {
    const metal = colour("#a0a3a0");
    const arm = [[0, 7.2, 0], [0.08, 7.72, 0], [0.30, 8.13, 0], [0.68, 8.44, 0], [1.12, 8.63, 0], [1.58, 8.70, 0], [1.94, 8.70, 0]];
    const housing = merge([
      taper([0, 0, 0], arm[0], 0.104, 0.057, metal, 8),
      ...arm.slice(1).map((p, i) => taper(arm[i], p, 0.059 - i * 0.004, 0.055 - i * 0.004, metal, 7)),
      box(0.59, 0.13, 0.255, metal, 1.98, 8.68, 0),
      cylinder(0.16, 0.18, 0.28, 8, metal, 0, 0.14),
    ]);
    instanced("street-lamps", housing, solid(), lamps, placeSign);
    instanced("lamp-lenses", merge([box(0.42, 0.035, 0.2, colour("#fff2c4"), 2.00, 8.60, 0)]), faces, lamps, placeSign);
  }

  for (const [kind, parts] of [["warning", warningSignParts], ["village", villageSignParts]]) {
    const placed = signs.filter((sign) => sign.kind === kind);
    if (placed.length === 0) continue;
    const { geometry, glow } = parts(palette);
    instanced(`${kind}-posts`, geometry, solid(), placed, placeSign);
    instanced(`${kind}-faces`, glow, faces, placed, placeSign);
  }

  if (flammeRouge) {
    const { geometry, glow } = flammeRougeParts(flammeRouge.halfWidth, palette);
    const group = new THREE.Group();
    group.name = "flamme-rouge";
    const frame = new THREE.Mesh(own(geometry), solid());
    frame.castShadow = settings.shadows;
    group.add(frame, new THREE.Mesh(own(glow), faces));
    group.position.fromArray(flammeRouge.position);
    group.rotation.y = flammeRouge.yaw;
    object.add(group);
  }

  const shadows = createNearShadows({ own });
  for (const meshes of byKind) {
    if (settings.shadows) shadows.add(meshes, object);
    else for (const mesh of meshes) mesh.castShadow = false;
  }
  /** How far (metres) the furniture is drawn: the level's posts and rails. */
  const reach = settings.roadDetail?.posts ?? Infinity;
  return {
    object,
    update(frame) {
      const eye = frame.camera?.position;
      shadows.update(frame.focus ?? [eye?.x ?? 0, 0, eye?.z ?? 0], shadowReach(settings));
      if (!eye) return;
      for (const meshes of byKind) {
        for (const mesh of meshes) {
          const { center, radius } = mesh.boundingSphere;
          mesh.visible = Math.hypot(center.x - eye.x, center.y - eye.y, center.z - eye.z) - radius <= reach;
        }
      }
    },
    setEnvironment(env) {
      faces.emissiveIntensity = GLOW.day + GLOW.night * Math.min(1, Math.max(0, env.night ?? 0));
    },
    dispose() {
      object.clear();
      disposeAll();
    },
  };
}
