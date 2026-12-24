# Mont-Royal side streets

The [road extraction](road.md) includes the OSM tile capture date and download
details. The secondary street extract uses those same tiles. Each row of
`streets.json` gives the approximate full carriageway width in metres and the
centreline in local world `[x, z]` metres (east and south). Width uses the
mapped value when available and falls back to lane counts or road class.
The extractor clips to a 130 m corridor sampled along the course. It omits
footpaths, private drives, bridges and tunnels, and ways already drawn as part
of the race road and lookout.

Roads © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

```sh
node tools/mont-streets.mjs /path/to/osm/map-*.json > routes/sources/mont-royal/streets.json
```
