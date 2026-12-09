# v178 TASKS-2: the archiMap additions and PowerPoint

Written 2026-12-09 at WO-15. These orders are held: none goes to Cline until its source (or library) is checked
under `docs/research/research-protocol.md` and the owner approves it. Each will name its file and its test, as the
gate requires.

| Order | What | Gate before Cline | File and test, once open |
|---|---|---|---|
| WO-16 | Distance rings on the context board (`bimRptRings`, built in WO-04): 0.4, 0.8 and 1.6 km, cumulative | none (pure, local) | `sheets/report-build.js`; `tests/unit/report-build.test.mjs` |
| WO-17 | Street context: the street names and classes within the rings | the street source and licence checked (OpenStreetMap, ODbL: attribution and share-alike of a derived database) | `map/` adapter; a unit test on a saved response |
| WO-18 | Lots: the parcels around the site | a free, keyless parcel source per jurisdiction, its licence and CORS measured | `map/` adapter; a unit test on a saved response |
| WO-19 | Heights and coverage within 200 m | building footprints with heights (OSM `height`/`building:levels`, or open city data), how complete they are measured | `site-analysis/`; a unit test |
| WO-20 | The business mix within the rings | OSM shop and amenity tags, their coverage measured against a known area | `site-analysis/`; a unit test |
| WO-21 | Export to PowerPoint (decision 4) | a library researched and approved under the library rule (CLAUDE.md, third-party libraries) | an adapter in `sheets/`; a unit test on the written package's parts |
