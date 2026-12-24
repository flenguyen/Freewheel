# Mont-Royal circuit implementation plan

[Design](../specs/2026-12-23-mont-royal-design.md)

- [x] Read the existing generators, route documentation and format tests. Identify race benchmarks and redistributable sources.
- [x] Capture the minimal OSM and elevation inputs. Record provenance and attribution alongside them and in ASSETS-LICENSE.md.
- [x] Start with a failing offline route test. Generate the independent circuit, geo origin, marker and scenery using the existing pipeline.
- [x] Inspect raw and smoothed elevation, climb boundaries, lap seam and extrema. Document measured values and regeneration in docs/routes.md.
- [x] Add localized descriptions and check the picker, map, climb and ride in a real server session.
- [x] Run make check, inspect screenshots, review main...HEAD and publish the fork draft.
