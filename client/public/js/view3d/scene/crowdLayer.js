/**
 * The roadside crowd: per pose two instanced meshes (the body and the shirt, which carries each person's colour as its
 * instance colour) and one for the flags (instance colour = the flag's). The world's worker places the people
 * (`world.crowd`); the view says each frame which are out and how they cheer (`frame.crowd`, `{index, yaw, lift, pose,
 * flagSwing}` with `index` into `world.crowd.people`), the layer only places them.
 */
import * as THREE from "../../three.js";
import { addHook, cloudShadows, heightFog } from "../assets/materials.js";
import { movingShadows } from "../quality.js";
import { FLAG_HAND, RACE_FLAG_HAND, distantRaceSpectator, flagGeometry, raceFlagGeometry, spectatorGeometry } from "../assets/people/spectator.js";
import { attachMontRacePanels } from "./montRacePanels.js";
import { createOwner } from "./tracker.js";

const RACE_DETAIL_DISTANCE_SQ = 50 ** 2;
const UP = new THREE.Vector3(0, 1, 0);

/**
 * @param {{crowd?: {people: object[], figure: "person"|"penguin"}, furniture?: {panels: object[]}}} world
 * @param {{settings: import("../quality.js").QualitySettings, uniforms?: object, track: import("./tracker.js").Tracker["track"]}} options
 */
export function createCrowdLayer(world, { settings, uniforms, track }) {
  const { own, disposeAll } = createOwner(track);
  const { people = [], figure = "person" } = world.crowd ?? {};
  const object = new THREE.Group();
  object.name = "crowd";
  const capacity = people.length;
  const hook = (material) => (uniforms ? addHook(addHook(material, cloudShadows(uniforms)), heightFog(uniforms)) : material);
  const solid = (side = THREE.FrontSide) => hook(own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side })));

  /** An instanced mesh with room for everyone; `coloured` ones carry a colour per instance. */
  const instanced = (name, geometry, material, coloured, count = capacity) => {
    const mesh = new THREE.InstancedMesh(own(geometry), material, count);
    mesh.name = name;
    mesh.count = 0;
    mesh.castShadow = movingShadows(settings);
    mesh.frustumCulled = false;
    if (coloured) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    object.add(mesh);
    return mesh;
  };

  attachMontRacePanels(object, world.furniture?.panels, { own, hook });
  const styles = new Map();
  for (const { style } of people) styles.set(style, (styles.get(style) ?? 0) + 1);
  const makePoses = (style, count, distant) => [false, true].map((pose) => {
    const level = distant ? "-distant" : "";
    const suffix = style === undefined ? "" : `-race-${style}${level}`;
    const name = (pose ? "up" : "down") + suffix;
    const geometry = distant ? distantRaceSpectator(style, pose) : spectatorGeometry({ figure, pose, style });
    const body = instanced(`crowd-body-${name}`, geometry.body, solid(), false, count);
    const shirt = instanced(`crowd-shirt-${name}`, geometry.shirt, solid(), true, count);
    if (distant) body.castShadow = shirt.castShadow = false;
    return { body, shirt, count: 0 };
  });
  const poses = new Map();
  const distantPoses = new Map();
  for (const [style, count] of styles) {
    poses.set(style, makePoses(style, count, false));
    if (style !== undefined) distantPoses.set(style, makePoses(style, count, true));
  }
  const allPoses = [...poses.values(), ...distantPoses.values()].flat();
  const flags = capacity === 0 ? null : instanced("crowd-flags", flagGeometry(), solid(THREE.DoubleSide), true);
  const raceFlagCapacity = people.filter(({ raceFlag }) => raceFlag).length;
  const raceFlags = raceFlagCapacity === 0 ? null : instanced("crowd-race-flags", raceFlagGeometry(), solid(THREE.DoubleSide), false, raceFlagCapacity);
  const hand = new THREE.Matrix4().makeTranslation(...FLAG_HAND[figure]);
  const raceHand = new THREE.Matrix4().makeTranslation(...RACE_FLAG_HAND);
  const scratch = { model: new THREE.Matrix4(), swing: new THREE.Matrix4(), at: new THREE.Vector3(), turn: new THREE.Quaternion(), size: new THREE.Vector3(), color: new THREE.Color() };
  let drawn = 0;

  return {
    object,
    /** Spectators drawn after the last update (flags not counted). */
    stats: () => ({ drawn }),
    update(frame) {
      drawn = 0;
      if (capacity === 0) return;
      for (const pose of allPoses) pose.count = 0;
      let flagCount = 0;
      let raceFlagCount = 0;
      const { model, swing, at, turn, size, color } = scratch;
      const eye = frame.camera?.position;
      for (const entry of frame.crowd ?? []) {
        const person = people[entry.index];
        if (!person) continue;
        const [x, y, z] = person.position;
        const distant = person.style !== undefined && eye &&
          (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2 > RACE_DETAIL_DISTANCE_SQ;
        const pose = (distant ? distantPoses : poses).get(person.style)[Number(entry.pose || person.raceFlag || false)];
        const i = pose.count++;
        drawn += 1;
        const lift = person.style === undefined ? entry.lift : Math.max(0, entry.lift) * 0.15;
        at.set(x, y + lift, z);
        turn.setFromAxisAngle(UP, entry.yaw);
        model.compose(at, turn, size.setScalar(person.scale));
        pose.body.setMatrixAt(i, model);
        pose.shirt.setMatrixAt(i, model);
        pose.shirt.setColorAt(i, color.setRGB(...person.shirt));
        if (person.raceFlag) {
          model.multiply(raceHand).multiply(swing.makeRotationY(entry.flagSwing));
          raceFlags.setMatrixAt(raceFlagCount++, model);
        } else if (person.flag) {
          // The flag swings about its pole in the raised hand.
          model.multiply(hand).multiply(swing.makeRotationY(entry.flagSwing));
          flags.setMatrixAt(flagCount, model);
          flags.setColorAt(flagCount, color.setRGB(...person.flag));
          flagCount += 1;
        }
      }
      for (const pose of allPoses) {
        for (const mesh of [pose.body, pose.shirt]) {
          mesh.count = pose.count;
          mesh.instanceMatrix.needsUpdate = true;
        }
        pose.shirt.instanceColor.needsUpdate = true;
      }
      flags.count = flagCount;
      flags.instanceMatrix.needsUpdate = true;
      flags.instanceColor.needsUpdate = true;
      if (raceFlags) {
        raceFlags.count = raceFlagCount;
        raceFlags.instanceMatrix.needsUpdate = true;
      }
    },
    setEnvironment() {},
    dispose() {
      for (const mesh of object.children) if (mesh.isInstancedMesh) mesh.dispose();
      object.clear();
      disposeAll();
    },
  };
}
