# 0053. Include measured scenery with an independent route

Accepted on 2026-12-24.

## Context

The valley planner grows an island around the course. For a real road, the
hillside, gaps in the trees and the positions of buildings are part of how
riders recognise a bend. The elevation profile alone cannot capture them.
A ride must work with the same local server, offline tools and world worker.

## Decision

Allow a route file to include a `scenery` object. The server keeps this field
opaque and excludes it from the simulation. A standalone Mont-Royal file
with the matching kind enters a dedicated planning path in `buildWorld`.
Existing files and network worlds keep their ordinary path.

The generator projects a terrain grid, a canopy sample, building masses and
side streets into the road's coordinates. The worker blends the terrain into
the road bed and samples the rendered mesh to seat the trees and spectators.
Race furniture is tied to lap distances. The result uses the existing scene
transfer, road batches, vegetation instances, crowd animation, local
materials and quality settings. Districts group nearby buildings for culling.
The renderer makes no requests to a mapping service.

## Consequences

Mont-Royal carries more data at load time. The worker and renderer avoid
runtime geospatial parsing or fetching tiles. Placement and appearance can
be revised without changing trainer gradients. The extracts describe a
limited corridor at different dates. Footprints, façades, species, heights
and race decoration are approximations. When the road changes, check the
distance anchors and clearance tests before regenerating the file. See
[the route notes](../routes.md) for inputs and attribution.
