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

## Mont-Royal route data and visual references

The route file combines the following source data. The linked notes record
the input versions, modifications and regeneration steps.

- Road geometry, secondary streets and mapped building footprints and tags
  are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
  The [road extract](routes/sources/mont-royal/road.md), including the course
  selection, the [street extract](routes/sources/mont-royal/streets.md), the
  [building extract](routes/sources/mont-royal/buildings.md) and the
  [derived circuit database](routes/mont-royal.json) are available under the
  [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- The terrain and canopy use Natural Resources Canada’s High Resolution
  Digital Elevation Model (HRDEM), Ville de Montréal, 2015. The
  [terrain grid](routes/sources/mont-royal/dem.md) uses the 1 m bare-earth DTM.
  The [canopy candidates](routes/sources/mont-royal/canopy.md) use heights
  inferred from the paired 1 m DSM and DTM and filtered with OSM footprints
  and course data. The canopy database is available under ODbL 1.0.
  The grid, canopy and circuit contain information licensed under the
  [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

The Montréal façades and roofs, Cartier Monument, Chalet du Mont-Royal,
Saint Joseph’s Oratory, Pavillon Roger-Gaudry, tree forms, roadway markings
and lookout details, and race-day barriers, panels and spectators are drawn
by original procedural code under the same AGPL terms as the rest of the
3D world. The building notes credit the City of Montréal art inventory
and the organizer’s published dimensions for the monument.

The [2025 race route map](https://gpcqm.ca/wp-content/uploads/2025/08/11165907/GPC-11938-CarteGPC-2025_MTL-FR_VF-1.pdf)
and [race roadbook](https://cyclingcanada.ca/wp-content/uploads/2025/09/FR_Guide-Technique_2025_WEB.pdf#page=35)
guided the course selection. Preview frames from two public YouTube links
were consulted as visual references for the climb and race-day scene.
The repository contains no imported footage or preview frames.
[Race video](https://www.youtube.com/watch?v=BN8FfPScjkE) ·
[Race short](https://www.youtube.com/shorts/liWOmtaX8P8)
