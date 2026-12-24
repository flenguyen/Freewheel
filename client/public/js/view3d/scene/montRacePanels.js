import * as THREE from "../../three.js";
import { box, colour, merge, orientedBox } from "../assets/geom.js";

const THEMES = {
  snow: { base: "#f2f3ed", text: "#17374e", accent: "#116596", label: "MONTRÉAL", sub: "CAMILLIEN-HOUDE" },
  blue: { base: "#15608c", text: "#f5fafb", accent: "#8acbdf", label: "QUÉBEC", sub: "GRAND PRIX CYCLISTE" }, // i18n-ok French lettering printed on the course barrier.
  navy: { base: "#182c45", text: "#f5f6f2", accent: "#62afce", label: "MONT-ROYAL", sub: "MONTRÉAL  ·  CIRCUIT" },
};

const steel = colour("#adb6bb");
const darkSteel = colour("#7c888e");

/** Print one reusable design per colour; the lines evoke the summit road. */
function print(theme, own) {
  const canvas = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(768, 224) : globalThis.document?.createElement("canvas");
  if (!canvas) return null;
  canvas.width = 768;
  canvas.height = 224;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = theme.base;
  ctx.fillRect(0, 0, 768, 224);
  ctx.fillStyle = theme.accent;
  ctx.fillRect(0, 0, 768, 9);
  ctx.fillRect(0, 214, 768, 10);
  ctx.strokeStyle = theme.accent;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (let y = 0; y < 32; y += 15) {
    ctx.beginPath();
    ctx.moveTo(44, 127 + y);
    ctx.lineTo(91, 68 + y);
    ctx.lineTo(115, 89 + y);
    ctx.lineTo(140, 55 + y);
    ctx.lineTo(184, 124 + y);
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.fillStyle = theme.text;
  ctx.font = "800 77px system-ui, sans-serif";
  ctx.fillText(theme.label, 218, 126, 509);
  ctx.font = "600 25px system-ui, sans-serif";
  ctx.fillText(theme.sub, 223, 167, 504);
  // Grommets and hem threads catch some light along the top edge.
  for (let x = 16; x < 768; x += 92) {
    ctx.fillStyle = "#84909b";
    ctx.fillRect(x, 13, 7, 7);
    ctx.fillStyle = "#263945";
    ctx.fillRect(x + 2, 15, 3, 3);
  }
  const texture = own(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function cloth(a, b, right) {
  const geo = new THREE.PlaneGeometry(1, 1, 5, 2);
  const points = geo.attributes.position;
  for (let i = 0; i < points.count; i += 1) {
    const t = points.getX(i) + 0.5;
    const h = points.getY(i) + 0.5;
    const drape = 0.07 + Math.sin(t * Math.PI * 4) * 0.017 * Math.sin(h * Math.PI);
    points.setXYZ(i, a[0] + (b[0] - a[0]) * t + right[0] * drape,
      a[1] + (b[1] - a[1]) * t + 0.23 + h * 0.81 - Math.sin(t * Math.PI) * 0.025,
      a[2] + (b[2] - a[2]) * t + right[2] * drape);
  }
  geo.computeVertexNormals();
  const result = geo.toNonIndexed();
  geo.dispose();
  return result;
}

/** Batch the reusable wraps and their galvanized crowd-control frames. */
export function attachMontRacePanels(group, panels, { own, hook }) {
  if (!panels?.length) return;
  const frames = [];
  const fabrics = new Map();
  for (const { a, b, wrap } of panels) {
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const width = Math.hypot(dx, dz);
    if (width < 0.05) continue;
    const right = [-dz / width, 0, dx / width];
    const along = [dx, b[1] - a[1], dz];
    const middle = a.map((v, i) => (v + b[i]) / 2);
    for (const h of [0.21, 1.06]) {
      frames.push(orientedBox([middle[0], middle[1] + h, middle[2]], along, [0, 0.045, 0], right.map((v) => v * 0.045), steel));
    }
    frames.push(box(0.052, 1.08, 0.052, steel, a[0], a[1] + 0.54, a[2]));
    frames.push(orientedBox([a[0], a[1] + 0.035, a[2]], [dx / width * 0.07, 0, dz / width * 0.07], [0, 0.07, 0], right.map((v) => v * 0.6), darkSteel));
    if (wrap) {
      if (!fabrics.has(wrap)) fabrics.set(wrap, []);
      fabrics.get(wrap).push(cloth(a, b, right));
    } else {
      for (let i = 1; i < 10; i += 1) {
        const t = i / 10;
        frames.push(box(0.025, 0.81, 0.025, steel, a[0] + dx * t, a[1] + along[1] * t + 0.64, a[2] + dz * t));
      }
    }
  }
  const add = (name, parts, options) => {
    if (!parts.length) return;
    const mesh = new THREE.Mesh(own(merge(parts)), hook(own(new THREE.MeshStandardMaterial(options))));
    mesh.name = name;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  add("race-panel-supports", frames, { vertexColors: true, roughness: 0.57, metalness: 0.26 });
  for (const [wrap, parts] of fabrics) {
    const theme = THEMES[wrap] ?? THEMES.snow;
    const map = print(theme, own);
    add(`race-wrap-${wrap}`, parts, { map, color: map ? "#ffffff" : theme.base, side: THREE.DoubleSide, roughness: 0.89 });
  }
}
