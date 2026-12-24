/** Original, simplified silhouettes of landmarks whose footprints are mapped in the Montréal extract. */
import * as THREE from "../../three.js";
import { box, colour, cylinder, ico, rod, taper } from "../assets/geom.js";

const STONE = colour("#ccc2a8");
const LIGHT_STONE = colour("#ddd4bf");
const GRANITE = colour("#99928b");
const BRONZE = colour("#38625a");
const PATINA = colour("#568479");
const COPPER = colour("#457a70");
const SLATE = colour("#49444a");

const block = (parts, w, d, bottom, top, color, x = 0, z = 0) =>
  parts.push(box(w, top - bottom, d, color, x, (bottom + top) / 2, z));

function squareShaft(top, bottom, height, at, color) {
  // The four-sided cylinder's vertices lie on the axes until rotated by 45°.
  return cylinder(top * Math.SQRT1_2, bottom * Math.SQRT1_2, height, 4, color, 0, at, 0).rotateY(Math.PI / 4);
}

function sphere(x, y, z, sx, sy, sz, color, detail = 1) {
  return ico(1, detail, color).scale(sx, sy, sz).translate(x, y, z);
}

function figure(parts, x, y, z, scale = 1) {
  const point = (a, b, c) => [x + a * scale, y + b * scale, z + c * scale];
  parts.push(
    taper(point(0, 0.1, 0), point(0, 1.9, 0), 0.39 * scale, 0.24 * scale, BRONZE, 7, false),
    sphere(...point(0.02, 2.11, 0), 0.20 * scale, 0.26 * scale, 0.19 * scale, BRONZE),
    rod(point(0, 1.76, 0.16), point(0.32, 1.11, 0.37), 0.11 * scale, PATINA),
    rod(point(0, 1.76, -0.16), point(0.4, 1.3, -0.37), 0.11 * scale, BRONZE),
  );
}

function wing(sign) {
  // The quilted surfaces outline the swept bronze feathers on either side of Fame.
  const contour = [[-0.10, 27.9, 0.24], [-0.56, 29.15, 1.18], [-0.82, 29.3, 2.54], [-0.88, 28.6, 2.42], [-0.78, 27.82, 1.88], [-0.42, 27.35, 0.84]];
  const points = contour.map(([x, y, z]) => new THREE.Vector3(x, y, z * sign));
  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const colors = [];
  const middle = [-0.12, 28.26, sign * 1.11];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    const faces = [a.toArray(), b.toArray(), middle];
    positions.push(...faces.flat(), ...faces.reverse().flat());
    const tone = i % 2 ? PATINA : BRONZE;
    for (let j = 0; j < 6; j++) colors.push(tone.r, tone.g, tone.b);
  });
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function cartier(width, depth, detailed) {
  const parts = [];
  block(parts, width, depth, -1.5, 0.14, GRANITE);
  block(parts, width * 0.68, depth * 0.83, 0.14, 1.03, STONE);
  block(parts, width * 0.47, depth * 0.62, 1.03, 1.6, LIGHT_STONE);
  for (const side of [-1, 1]) {
    for (let step = 0; step < 5; step++) {
      block(parts, 0.65, 5.8, 0, 0.18 + step * 0.17, STONE, side * (width * 0.49 - 0.4 - step * 0.59));
    }
    for (const edge of [-1, 1]) {
      const x = side * width * 0.31;
      const z = edge * 4.0;
      block(parts, 2.6, 1.12, 0.65, 1.65, LIGHT_STONE, x, z);
      parts.push(
        sphere(x, 1.98, z, 1.04, 0.42, 0.40, BRONZE),
        sphere(x + side * 0.83, 2.29, z, 0.35, 0.40, 0.35, BRONZE),
      );
      if (detailed) {
        block(parts, 1.9, 2.0, 1.6, 2.6, STONE, side * 3.36, edge * 2.7);
        figure(parts, side * 3.52, 2.6, edge * 2.7, 0.85);
        figure(parts, side * 2.32, 2.1, edge * 3.27, 0.72);
      }
    }
  }
  block(parts, 7.4, 6.1, 1.6, 2.3, GRANITE);
  block(parts, 6.5, 5.3, 2.3, 4.9, STONE);
  block(parts, 5.9, 4.7, 4.9, 5.35, LIGHT_STONE);
  // Rusticated pedestal, moulded transition, and the slightly tapered upper shaft.
  parts.push(squareShaft(3.57, 4.94, 3.4, 7.05, STONE), squareShaft(2.33, 3.48, 15.95, 16.64, LIGHT_STONE));
  block(parts, 2.61, 2.61, 24.61, 25.12, STONE);
  block(parts, 2.22, 2.22, 25.12, 25.48, LIGHT_STONE);
  parts.push(sphere(0, 25.97, 0, 0.82, 0.83, 0.82, PATINA));
  figure(parts, 0, 26.55, 0, 1.36);
  parts.push(
    wing(-1), wing(1),
    rod([0.06, 28.91, -0.23], [0.56, 30.33, -0.80], 0.15, BRONZE, 7),
    sphere(0.57, 30.42, -0.81, 0.18, 0.21, 0.16, BRONZE),
    rod([0.75, 30.4, -0.91], [1.14, 30.71, -1.08], 0.095, PATINA),
  );
  if (detailed) {
    block(parts, 1.33, 1.22, 4.9, 5.35, GRANITE, 3.21);
    figure(parts, 3.27, 5.35, 0, 1.12);
    for (const side of [-1, 1]) {
      block(parts, 3.2, 0.04, 10.7, 12.15, STONE, 0, side * 1.69);
      block(parts, 0.045, 3.0, 9.4, 10.25, GRANITE, side * 1.73);
    }
  }
  return parts;
}

function pitchedRoof(width, depth, y, rise, color) {
  const parts = [];
  for (const side of [-1, 1]) {
    parts.push(box(width, 0.25, Math.hypot(depth / 2, rise), color)
      .rotateX(side * Math.atan2(rise, depth / 2)).translate(0, y + rise / 2, side * depth / 4));
  }
  parts.push(squareShaft(0.14, Math.min(depth, 8) / 2, rise, y + rise / 2, color));
  return parts;
}

export function montLandmark(style, width, depth, height, detail) {
  if (style === 10) return cartier(width, depth, detail);
  const parts = [];
  if (style === 5) {
    block(parts, width, depth, -1.5, height - 1, GRANITE);
    parts.push(...pitchedRoof(width + 1, depth + 1, height - 1, 5, SLATE));
    if (detail) for (let col = -6; col <= 6; col++) {
      block(parts, 1.95, 0.12, 1.7, 6.6, SLATE, col * width / 14, depth / 2);
    }
  }
  if (style === 6) {
    block(parts, width * 0.91, depth * 0.83, -2, 20, GRANITE);
    block(parts, width * 0.62, depth, 20, 36, STONE);
    block(parts, width * 0.38, depth * 0.76, 36, 42, LIGHT_STONE);
    parts.push(cylinder(depth * 0.31, depth * 0.33, 12, 8, STONE, 0, 47, 0));
    parts.push(sphere(0, 53, 0, depth * 0.32, 32, depth * 0.32, COPPER, 2));
    parts.push(cylinder(2.6, 3.2, 4, 8, STONE, 0, 85, 0));
    block(parts, 0.65, 0.65, 86, height, BRONZE);
    block(parts, 3.2, 0.65, 88, 88.6, BRONZE);
  }
  if (style === 7) {
    block(parts, width, depth, -2, height, STONE);
    block(parts, width * 0.16, depth * 0.48, height, height + 34, LIGHT_STONE);
    block(parts, width * 0.125, depth * 0.34, height + 34, height + 42, STONE);
    block(parts, width * 0.095, depth * 0.23, height + 42, height + 48, LIGHT_STONE);
  }
  return parts;
}
