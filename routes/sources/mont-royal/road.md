# Mont-Royal road geometry

The road geometry is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licensed under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The OSM road extract covers Montréal, Canada. It was retrieved from the public OSM map API on December 23, 2026, local time (2026-12-24 03:57–03:59 UTC).

`road.json` holds the closed course in `[longitude, latitude]` order. Its anchors identify the source point and cumulative horizontal distance in metres. `road-course.json` lists the exact OSM spans as `[way ID, way version, first node ID, last node ID]` in ride order. The origin is OSM node [29784597](https://www.openstreetmap.org/node/29784597) on Avenue du Parc, opposite the [George-Étienne Cartier monument](https://www.openstreetmap.org/way/143352036). The lookout anchor is on the road beside [the lookout](https://www.openstreetmap.org/way/410948563) and the crest anchor is the peak of the elevation model on the route.

The [2025 organizer map](https://gpcqm.ca/wp-content/uploads/2025/08/11165907/GPC-11938-CarteGPC-2025_MTL-FR_VF-1.pdf) and [race roadbook](https://cyclingcanada.ca/wp-content/uploads/2025/09/FR_Guide-Technique_2025_WEB.pdf#page=35) were used to identify the race streets and check their order. The race uses the split carriageways in the directions shown in the organizer’s close-up, and rides Avenue Maréchal against its mapped one-way restriction. At the lower end of Avenue du Parc, the ride follows a smooth right-hand curve between the two mapped carriageways to represent the temporary race turnaround. The 12.59 km centreline reconstruction runs about 2.4% longer than the published 12.3 km lap. The turn locations follow the map and the geometry keeps its measured scale. The organizer references contain no coordinates used in the extract and are linked for reference.

## Refresh the road extract

The committed `road.json` is the geometry input for offline route builds. To repeat the OSM extraction, generate a historical Overpass query from the way IDs in the manifest. Use an Overpass endpoint with attic data for the pinned date, or use fresh OSM `/api/0.6/map.json` tiles of at most 0.01° × 0.01° within `-73.63,45.49,-73.57,45.53` (west, south, east, north). The extractor checks way versions, including when OSM data has changed since the capture.

```sh
osm_cache="$HOME/.cache/openradlr/overnight/osm"
mkdir -p "$osm_cache"
node --input-type=module - <<'JS' > "$osm_cache/road.overpass"
import { readFileSync } from "node:fs";
const course = JSON.parse(readFileSync("routes/sources/mont-royal/road-course.json", "utf8"));
const ways = [...new Set(course.flatMap((leg) => (leg.ways ?? []).map(([id]) => id)))];
console.log(`[out:json][date:"2026-12-24T03:59:00Z"]; way(id:${ways.join(",")}); out meta; >; out skel;`);
JS
curl --fail --get --data-urlencode "data@$osm_cache/road.overpass" \
  https://overpass-api.de/api/interpreter -o "$osm_cache/road-osm.json"
node tools/mont-royal-osm.mjs "$osm_cache/road-osm.json" > routes/sources/mont-royal/road.json
```

The CLI also accepts multiple cached tiles as arguments. The raw API responses contain metadata and surrounding features. The committed extract retains only the course centreline, anchors and the way and node references needed to reproduce it.
