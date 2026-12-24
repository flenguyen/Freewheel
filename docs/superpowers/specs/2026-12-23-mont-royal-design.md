# Mont-Royal circuit — design

## Experience

Ride one closed Grand Prix–style Montréal lap, with a timed Camillien-Houde
ascent through woods, a break in the trees at the lookout and an urban
return. Keep its road and geography independent of Valley Island. The route
picker and exports should tell the same story as the trainer.

## Data and acceptance

Build on the GPX, DEM and Lanzarote tools. Keep a small OSM extract and an
open height sample set with upstream identifiers, acquisition instructions,
licence and attribution. Regeneration must be deterministic and offline.
Measure arc length along the centreline, interpolate elevations by distance,
inspect bridges and turnarounds and smooth over a documented physical
distance. Compare lap and climb statistics with published measurements.
Report any residual discrepancy and the window used for peak grade. Never
stretch the road or add elevation just to match a race number.

Test closure, orientation, origin, segment, zones, trainer gradients and
regeneration. Add all four translations and verify discovery through the
real server. Keep data licensing separate from the code licence.
