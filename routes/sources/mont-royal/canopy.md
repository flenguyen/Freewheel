# Mont-Royal canopy

`canopy.json` records candidate crown centres and approximate heights in metres
as `[east, south, height]` from the first point of `road.json`. These are
inferred from 2015 LiDAR. They are not a census of stems or species. The
surface also includes vehicles, street furniture and buildings.

Source: Natural Resources Canada, High Resolution Digital Elevation Model
(HRDEM), Ville de Montréal, 2015. Contains information licensed under the
[Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
See [DEM notes](dem.md) for the item and [DTM](https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/VILLE_MONTREAL-VILLE_MONTREAL-1m-dtm.tif).
The corresponding [DSM](https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/VILLE_MONTREAL-VILLE_MONTREAL-1m-dsm.tif)
provides the upper surface. The filtering uses [OSM buildings](buildings.md)
and the [course](road.md), © OpenStreetMap contributors. This derived
database is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

The committed candidates are sufficient for offline regeneration. For a new
survey, warp the two rasters with GDAL to the following equirectangular grid,
2 m pixels, 2650 columns, 1950 rows. The top left corner is (-3800, 1400)
in east/north metres. North is up. Check the DTM at the origin (about 78 m).

```
+proj=eqc +lat_0=45.5146439 +lat_ts=45.5146439 +lon_0=-73.5848332 +R=6371008.8 +units=m +no_defs +type=crs
```

Take the maximum DSM and mean DTM within each pixel. Check valid coverage,
subtract terrain from surface, clip to [0,80] and round to the nearest metre.
Save north-to-south bytes in row-major order as `height.bin`, with `height.json`
containing `{"x0":-3799,"z0":-1399,"cell":2,"columns":2650,"rows":1950}`.
Run `node tools/mont-canopy.mjs /path/to/grid` after updating the buildings.
This filters mapped roofs, isolated returns and plateaus, retains local high
points and fills surveyed woodland edges. Adjacent streets, the race road
and the lookout are cleared when building the scene.
