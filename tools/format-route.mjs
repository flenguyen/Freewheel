/** JSON with each point on its own line, like the committed routes. */
export function formatRoute(route) {
  const { points, markers, ...rest } = route;
  const head = JSON.stringify(rest, null, 2).slice(0, -2);
  const lines = points.map((p) => `    ${JSON.stringify(p)}`).join(",\n");
  const marks = markers.map((m) => `    ${JSON.stringify(m)}`).join(",\n");
  return `${head},\n  "points": [\n${lines}\n  ],\n  "markers": [\n${marks}\n  ]\n}\n`;
}
