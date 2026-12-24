/** Resample Montréal's pinned DTM in the same metres as the route, with south positive. */
import { toLatLon } from "../client/public/js/route/geo.js";

export function reliefGrid(origin, dem) {
  const x0 = -3680, z0 = -1440, cell = 20;
  const heights = Array.from({ length: 211 }, (_, j) => Array.from({ length: 273 }, (_, i) => {
    const { lat, lon } = toLatLon(x0 + i * cell, -z0 - j * cell, origin);
    const h = dem.elevation(lat, lon);
    if (!Number.isFinite(h)) throw new Error("Missing mountain terrain");
    return Math.round(h);
  }));
  return { x0, z0, cell, heights };
}
