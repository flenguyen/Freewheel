/** Mapped Montréal blocks, batched into street-scale districts with bare massing at distance. */
import * as THREE from "../../three.js";
import { box, colour, merge, paint } from "../assets/geom.js";
import { createLod } from "./buildingMerge.js";
import { createMontBuildingMaterials } from "./montBuildingMaterials.js";
import { montLandmark } from "./montLandmarks.js";

const CELL = 220;
const PALETTES = {
  0: ["#a27665", "#a88368", "#985e53", "#bc8a72"],
  1: ["#a7a096", "#a49a8e", "#b8ae9c", "#92948e"],
  2: ["#b5a997", "#bcb4a4", "#9b9892", "#aa8b7a"],
  3: ["#929c9c", "#a7adac", "#7d8a90", "#89969c"],
  4: ["#9f7f68", "#a78d7a", "#a68a75", "#bca089"],
  8: ["#b4a89b", "#a58474", "#b2987d", "#97766b"],
  9: ["#c3b9a1", "#b4aa94", "#b1a79a", "#c1ad96"],
};
const ROOFS = ["#675d57", "#716762", "#535453", "#777371"].map(colour);
const TRIM = colour("#b4ad9f");
const FOUNDATION = colour("#8c8880");

function wall(width, height, y, x, z, yaw, levels, style, color) {
  const source = new THREE.PlaneGeometry(width, height);
  const geometry = source.toNonIndexed();
  source.dispose();
  const { position, uv } = geometry.attributes;
  const columns = Math.max(1, Math.round(width / (style === 3 ? 2.85 : 3.3)));
  const mode = style === 3 ? 3 : style === 8 ? 4 : style === 2 ? 2 : 1;
  const tiles = new Float32Array(position.count).fill(mode);
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, uv.getX(i) * columns, uv.getY(i) * levels);
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("facadeTile", new THREE.BufferAttribute(tiles, 1));
  return geometry.rotateY(yaw).translate(x, y, z);
}

function ordinaryBuilding(row, footing, detailed, detail) {
  const [x, z, width, depth, , height, levels, style] = row;
  const variation = Math.abs(Math.round(x * 11 + z * 37)) % ROOFS.length;
  const base = colour((PALETTES[style] ?? PALETTES[0])[variation]);
  const roof = ROOFS[variation];
  const pitched = style === 4 ? Math.min(3.6, depth * 0.24) : 0;
  const top = height - pitched;
  const roofLip = levels <= 6 ? 0.25 : 0.13;
  const parts = [];
  if (detailed) {
    const bottom = Math.min(0, -footing);
    const y = (top + bottom) / 2;
    const rise = top - bottom;
    parts.push(
      wall(width, rise, y, 0, depth / 2, 0, levels, style, base),
      wall(width, rise, y, 0, -depth / 2, Math.PI, levels, style, base),
      wall(depth, rise, y, width / 2, 0, Math.PI / 2, levels, style, base),
      wall(depth, rise, y, -width / 2, 0, -Math.PI / 2, levels, style, base),
    );
    if (detail && style !== 3 && levels <= 5) {
      parts.push(box(width + 0.21, 0.22, depth + 0.21, FOUNDATION, 0, 0.27, 0));
      if (variation % 2 === 0) parts.push(box(width + 0.18, 0.16, depth + 0.18, TRIM, 0, top * 0.35, 0));
    }
  } else {
    parts.push(box(width, top + footing, depth, base, 0, (top - footing) / 2, 0));
  }
  const cap = Math.max(pitched, roofLip);
  if (pitched) {
    const geometry = new THREE.CylinderGeometry(0, 1, cap, 4, 1).rotateY(Math.PI / 4)
      .scale(width * Math.SQRT1_2, 1, depth * Math.SQRT1_2).translate(0, top + cap / 2, 0);
    parts.push(paint(geometry, roof));
  } else {
    parts.push(box(width + roofLip, cap, depth + roofLip, roof, 0, top + cap / 2, 0));
    if (detailed && levels >= 5 && width > 12) {
      parts.push(box(width * 0.23, 1.25, depth * 0.29, FOUNDATION, width * 0.16, top + 0.63, -depth * 0.13));
    }
  }
  return parts;
}

function foundation(row, heightAt) {
  const [x, z, width, depth, yaw] = row;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const centre = heightAt(x, z);
  let lowest = centre;
  for (const u of [-width / 2, width / 2]) for (const v of [-depth / 2, depth / 2]) {
    lowest = Math.min(lowest, heightAt(x + u * c + v * s, z - u * s + v * c));
  }
  return { y: centre, footing: centre - lowest + 0.4 };
}

function districtGroups(buildings) {
  const cells = new Map();
  for (const row of buildings) {
    const key = `${Math.floor(row[0] / CELL)}-${Math.floor(row[1] / CELL)}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(row);
  }
  return cells;
}

export function mountMontBuildings(buildings, { object, settings, uniforms, own, heightAt = () => 0 }) {
  const materials = createMontBuildingMaterials({ uniforms, own });
  const districts = [];
  for (const [key, rows] of districtGroups(buildings)) {
    const near = [], far = [];
    let sumX = 0, sumZ = 0;
    for (const row of rows) {
      const [x, z, width, depth, yaw, height, , style] = row;
      const { y, footing } = foundation(row, heightAt);
      const parts = (detail) => {
        const special = montLandmark(style, width, depth, height, detail);
        if (special.length && footing > 1.4) special.push(box(width * 0.92, footing, depth * 0.84, FOUNDATION, 0, -footing / 2, 0));
        return special.length ? special : ordinaryBuilding(row, footing, detail, settings.detail);
      };
      for (const geometry of parts(true)) near.push(geometry.rotateY(yaw).translate(x, y, z));
      for (const geometry of parts(false)) far.push(geometry.rotateY(yaw).translate(x, y, z));
      sumX += x;
      sumZ += z;
    }
    // Keep the façade shader's attribute present even in a district containing only a landmark.
    const batch = (parts) => {
      const result = own(merge(parts));
      if (!result.attributes.uv) result.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(result.attributes.position.count * 2), 2));
      if (!result.attributes.facadeTile) result.setAttribute("facadeTile", new THREE.BufferAttribute(new Float32Array(result.attributes.position.count), 1));
      return result;
    };
    const lod = createLod({ near: batch(near), far: batch(far) }, {
      materials, centre: [sumX / rows.length, sumZ / rows.length],
      reach: settings.buildings, name: `mont-buildings-${key}`,
    });
    districts.push(lod);
    object.add(lod.object);
  }
  return {
    update(camera) {
      for (const district of districts) district.update(camera);
    },
  };
}
