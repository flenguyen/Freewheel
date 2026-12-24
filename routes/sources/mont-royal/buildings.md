# Montréal streetscape extract

The mapped footprints and building tags are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licensed under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The input is the public OSM map API capture from December 23, 2026, local time (2026-12-24 03:57–03:59 UTC). Landmark geometry is original artwork following the repository's asset licence. The Cartier Monument's stepped terrace, bronze figures and finial follow the [City of Montréal art inventory](https://artpublic.ville.montreal.qc.ca/en/oeuvre/monument-a-sir-george-etienne-cartier/) and the published 30.78 m height in the [race organizer's points of interest](https://gpcqm.ca/wp-content/uploads/2022/08/MTL-TourAn-2022-8-8-22-1.pdf).

## Compact format

`buildings.json` holds an object with `version: 1` and `buildings` rows. Each row is `[x, z, width, depth, yaw, height, storeys, style]`. Position, horizontal dimensions and height are in metres. The origin is the first road point, x points east, z points south and yaw is radians about the scene's vertical axis. Rectangles follow the bearing and bounds of the mapped footprint. The rendering samples the same ground as the roads.

The extractor reads explicit heights and floor counts when supplied. With only one tag available it estimates the other. Untagged buildings use estimated heights and floor counts based on footprint size and use. Rendering styles cover brick and stone plexes, institutional masonry, offices, pitched roofs and retail. OpenStreetMap's footprint and height coverage varies by block. Courtyards, setbacks, exact roof outlines and decorative details are simplified. The Roger-Gaudry mass is narrowed around its centre to preserve roadway clearance beside its large and irregular footprint.

The roadside band keeps mapped buildings whose rectangles clear the race centreline by at least 7.5 m. Beyond that band, spatial bins retain selected larger footprints and volumes, including mapped downtown towers. This keeps both the skyline and nearer city blocks in view from the hill while limiting the inlined payload to about 87 kB. The [Cartier Monument](https://www.openstreetmap.org/way/143352036), [Chalet](https://www.openstreetmap.org/way/46867134), [Saint Joseph's Oratory](https://www.openstreetmap.org/relation/6275154) and [Pavillon Roger-Gaudry](https://www.openstreetmap.org/way/4637289) have individually modelled silhouettes.

## Regeneration

From the repository root, run the extractor with the source tiles as JSON arguments. The option-free build is offline and deterministic for the same tile snapshots and `road.json`.

```sh
osm_cache="$HOME/.cache/openradlr/overnight/osm"
node tools/mont-buildings.mjs "$osm_cache"/map-*.json > routes/sources/mont-royal/buildings.json
```

The source tile coordinates below are the southwest corners multiplied by 100. Each tile spans 0.01° east and north. Fresh tiles are available at `https://api.openstreetmap.org/api/0.6/map.json?bbox=west,south,east,north`. A refresh can change the result because the map evolves.

| West × 100 | South × 100 |
| --- | --- |
| −7358 | 4550 |
| −7359 | 4549–4552 |
| −7360 | 4549–4552 |
| −7361 | 4549–4552 |
| −7362 | 4549–4552 |
| −7363 | 4549–4551 |
