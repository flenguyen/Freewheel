/** JSON with each point on its own line, like the committed routes. */
export function formatRoute(route) {
  const { points, markers, scenery, ...rest } = route;
  let head = JSON.stringify(rest, null, 2).slice(0, -2);
  // Keep each measured row together so a local change is easy to inspect in a diff.
  if (scenery) {
    const rows = (items) => "[\n" + items.map((item) => "      " + JSON.stringify(item)).join(",\n") + "\n    ]";
    const { heights, ...grid } = scenery.relief;
    const { buildings, ...version } = scenery.buildings;
    head += `,\n  "scenery": {\n    "kind": ${JSON.stringify(scenery.kind)},`;
    head += `\n    "relief": ${JSON.stringify(grid).slice(0, -1)},"heights":${rows(heights)}},`;
    head += `\n    "buildings": ${JSON.stringify(version).slice(0, -1)},"buildings":${rows(buildings)}},`;
    head += `\n    "streets": ${rows(scenery.streets)},\n    "canopy": ${rows(scenery.canopy)}\n  }`;
  }
  const lines = points.map((p) => `    ${JSON.stringify(p)}`).join(",\n");
  const marks = markers.map((m) => `    ${JSON.stringify(m)}`).join(",\n");
  return `${head},\n  "points": [\n${lines}\n  ],\n  "markers": [\n${marks}\n  ]\n}\n`;
}
