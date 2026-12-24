# Mont-Royal elevation grid

## Source and licence

This is a cropped, downsampled derivative of the bare-earth Digital Terrain
Model (DTM) from Natural Resources Canada (NRCan), *High Resolution Digital
Elevation Model (HRDEM) – CanElevation Series*, item
`VILLE_MONTREAL-VILLE_MONTREAL-1m` in the official `hrdem-lidar` STAC
collection. The collection identifies this item as a 1 m product, acquisition
date 2015-12-08, and licence `OGL-Canada-2.0`.

- Collection: <https://datacube.services.geo.ca/pgstac/api/collections/hrdem-lidar>
- Item: <https://datacube.services.geo.ca/pgstac/api/collections/hrdem-lidar/items/VILLE_MONTREAL-VILLE_MONTREAL-1m>
- Source DTM COG: <https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/VILLE_MONTREAL-VILLE_MONTREAL-1m-dtm.tif>
- Dataset record and product documentation: <https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995>
- Open Government Licence – Canada: <https://open.canada.ca/en/open-government-licence-canada>

The Open Government Licence – Canada permits copying, modifying, publishing,
translating, adapting, distributing and otherwise using the information for
lawful purposes. Attribute the source as:

> Contains information licensed under the Open Government Licence – Canada.
> Source: Natural Resources Canada, High Resolution Digital Elevation Model
> (HRDEM), Ville de Montréal 1 m DTM, 2015.

## Extent and format

`dem.csv` is a regular EPSG:4326 grid. Its first comment line is the machine
readable header. Values are metres above sea level, with one decimal place.
Rows run from north to south; values within each row run west to east. The
header gives the longitude and latitude of the first sample, the step, and the
number of values is 451 columns by 226 rows. Grid sample coordinates are pixel
centres, including both endpoints:

- west/east: -73.6400 / -73.5500 degrees longitude
- north/south: 45.5330 / 45.4880 degrees latitude
- step: 0.0002 degrees in both directions (about 15 m east-west by 22 m north-south here)
- coverage: 101,926 of 101,926 cells have valid DTM samples
- sampled range: 5.8–233.0 m

The rectangle includes the circuit corridor, the Mont-Royal park and lookout,
the Camillien-Houde climb, Côte-des-Neiges and Polytechnique. The source DTM is
bare earth, so buildings and tree canopy do not inflate the terrain heights.

## Regeneration

The source is a cloud-optimized GeoTIFF and does not need to be downloaded in
full. With GDAL enabled for `/vsicurl/` (Rasterio bundles GDAL), use the URL
above and create a 451 × 226 destination grid in EPSG:4326. Set its affine
transform to `from_origin(-73.6401, 45.5331, 0.0002, 0.0002)` so pixel centres
start at `(-73.6400, 45.5330)`. Warp the source DTM to that grid using bilinear
resampling, then write each row north-to-south and each value west-to-east as
one decimal metre value, preceded by the header shown in `dem.csv`. No vertical
offset, scaling or smoothing is applied. The input is 1 m; the output sampling
is about 15–22 m.

Equivalent Rasterio setup (for example, with Rasterio 1.5.x): open the source
URL as `/vsicurl/https://…/VILLE_MONTREAL-VILLE_MONTREAL-1m-dtm.tif`, create a
`WarpedVRT` with `crs='EPSG:4326'`, `width=451`, `height=226`, the affine
transform above, `resampling=Resampling.bilinear`, then write band 1 in row
order. The 1 m source can contain nodata outside its coverage; the full output
rectangle used here is covered.
