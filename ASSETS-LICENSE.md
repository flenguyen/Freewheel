# Artwork licence

The code of OpenRadlr is licensed under the [GNU AGPL v3](LICENSE). The
artwork is licensed separately, under the
[Creative Commons Attribution-ShareAlike 4.0 International licence](https://creativecommons.org/licenses/by-sa/4.0/)
(CC BY-SA 4.0).

## What counts as artwork

The image files in:

- `docs/assets/` (emblem, screenshots)
- `client/public/icons/` (app icons, favicons, brand mark)
- `landing/public/` and `landing/src/assets/` (landing page images and icons)

The 3D world, riders and vehicles are drawn by code in `client/public/js/`
and fall under the AGPL like the rest of the code.

## What you may do

Use, copy, change and share the artwork, also commercially and in forks, as
long as you:

- **credit it**: "Artwork © The OpenRadlr contributors, CC BY-SA 4.0", with a
  link to this repository, and say if you changed it;
- **share alike**: publish your changed versions under CC BY-SA 4.0 too.

## Name and logo

The licence covers the copyright in the files, not the **OpenRadlr name or
the lemon logo as a brand**. See [TRADEMARKS.md](TRADEMARKS.md): a fork can
reuse the art, but must not present itself as OpenRadlr.

## Third-party brand assets

`landing/public/brands/google-play.svg` is the unmodified Google Play download
badge from Google's [Partner Marketing Hub](https://partnermarketinghub.withgoogle.com/brands/google-play/google-play/lockups-icons-badges/).
It is a Google brand asset, excluded from the CC BY-SA artwork licence above,
and used under Google's brand guidelines. Google Play and the Google Play logo
are trademarks of Google LLC.

## Mont-Royal route data

The following data is distributed separately from the code and artwork.

- Road geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
  The [road extract](routes/sources/mont-royal/road.json), its
  [course selection](routes/sources/mont-royal/road-course.json) and the
  [derived circuit](routes/mont-royal.json) are available under the
  [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  The [road notes](routes/sources/mont-royal/road.md) describe the edits
  and the race references used to check the lap.
- Elevation from Natural Resources Canada, High Resolution Digital Elevation
  Model, Ville de Montréal 1 m DTM (2015). The [cropped grid](routes/sources/mont-royal/dem.csv)
  and circuit contain information licensed under the
  [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
  See the [source and resampling notes](routes/sources/mont-royal/dem.md).
