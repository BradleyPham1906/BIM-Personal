# V336 research: the SITE domain (the app's own site code vs CivilCraft and BimCraft)

Date 2026-12-05. Read-only research; nothing in the repository was changed.

## 1. Scope and method

Read:
- The app: heads (first comment block) of every file in `src/js/engine/{map,terrain,survey,site,site-analysis,site-tools,simulation,ladybug,analysis,weather}/`, `io/import-entry.js` (formats), `hub/manifests.js` (blocks and winners). Line counts by `wc -l`.
- CivilCraft (getcadcraft/civilcraft, HEAD f4cbad76, 2026-11-30, README says 0.12.1): README.md, LICENSE, NOTICE, THIRD_PARTY.md, PROVENANCE.md, TRADEMARKS.md, BUILDING.md, web/README.md, devshell/vendor.json, app/addons/index.json, and the head comment of about 90 `app/*.js` files and the `envir/ wind/ climate/ pv/ landscape/ powerline/ process/` folders (via `git show HEAD:<path>`).
- BimCraft 0.11.0 (vendored, `runtime/bimcraft-app/0.11.0/assets/apps/bimcraft/0.11/`): heads of model-site*.js, terrain.js, tin.js, survey.js, georef-*.js, crs*.js, maps-bim.js, sitelines/sitelines.js, site-context.js, site-ctx-build.js, climate.js, climate/, pv*.js, las.js, res-terrain.js, rsu-terrain.js; its `assets/vendor/`.
- Studio hub: `up/studio/hub/route.js`, `hub/handoff.js`, `hub/drag.js`, `pack/suite.mjs`.

Search log (where, what, result):
1. `grep landxml|geojson|shapefile|LAS|laz|geotiff|proj4|EPSG src/js/engine` : app has LandXML surfaces (terrain/breaklines.js 213-256, import-entry.js 45), GeoJSON/KML (import-entry.js 48), CityJSON (map/cityjson.js), its own UTM (cityjson.js 24-46), geotiff.js for COGs (map/cog-datum.js). No proj4, no shapefile, no GeoPackage, no LAS reader (toast: "point clouds open in BIM mode"). P.
2. `grep IfcMapConversion|IfcProjectedCRS|.prj src/js/engine` : no hit. App has no CRS catalog and writes no IFC georeference. P.
3. `grep IfcAlignment src/js/engine` : no hit. P.
4. `grep spiral|clothoid|corridor|superelev site/alignment-profile.js` : PIs with circular curves, PVIs with parabolic curves; no spirals, no corridor. P.
5. `grep pipe|sewer|manhole|least.squares|mass.haul|swept|parking` app : no civil networks, no adjustment, no swept paths; "parking" only as a count in zoning-envelope.js 317. P.
6. `grep fema|ssurgo|usgs|3dep|overpass|open-meteo` app : FEMA (land-water.js), 3DEP (measured-context.js), Overpass (site-context.js, access-data.js, surroundings-3d.js), Open-Meteo (climate-board.js). P.
7. `ls` BimCraft for site files : BimCraft already carries CivilCraft's own engines as synced copies: tin.js ("CivilCraft's surface engine"), crs.js ("coordinate reference systems for CivilCraft"), las.js, terrain.js (GeoTIFF/LAS into "a CivilCraft project"), survey.js, sitelines/, site-context.js. P.
8. `grep -l civilcraft` BimCraft : 20+ files; handoff.js 24: CivilCraft's masses go to BimCraft as IFC with meta {kind:'mass'}; model-site-mass.js reads them. P.
9. Studio route.js 29-31, 37: landxml, xml, geojson, kml, kmz, shp, gpkg, las, laz, tif, tiff, .civilcraft open in CivilCraft only; dwg/dxf also offer it. P.
10. `gh api .../releases/latest` : refused (no GitHub access in this session). Zip size not read: U.
11. `git ls-tree -l HEAD app/` : timed out (blobless clone fetches per blob). Source size not measured: U.

## 2. Inventory: CivilCraft

- Version: 0.12.1 (README.md, P). BimCraft vendored here is 0.11.0: one minor behind.
- Licence: Apache-2.0, Copyright 2026 The Data Design Group, Inc. (LICENSE, NOTICE, P). PROVENANCE.md: own code; copyleft programs used only as test oracles, never shipped (P).
- Libraries it loads (THIRD_PARTY.md, P): CoolProp 6.6.0 MIT; Delaunator 5.1.0 ISC; geotiff.js 3.0.5 MIT; laz-perf 0.0.7 Apache-2.0; noble-ciphers/curves/hashes 2.4.0 MIT; PDF.js 6.3.289 Apache-2.0; Proj4js 2.22.0 MIT; RDKit 2026.9.1 BSD-3; robust-predicates 3.0.3 Unlicense; sql.js 1.14.2 MIT; three.js 0.186.1 MIT; Bootstrap 5.3.8 MIT; Bootstrap Icons MIT; Archivo and Noto Sans Lao OFL-1.1; earcut-derived app/usd/earcut.js ISC. All inside the app's licence rule. Every one but sql.js is already in BimCraft's `assets/vendor/` here (P, ls).
- Browser edition: yes. `civilcraft-browser-edition-v0.12.1.zip` on Releases, or `node devshell/edition.mjs` (needs Node and PHP) (web/README.md, BUILDING.md 44-58, P). Static files, never calls getcadcraft.com (BUILDING.md 46-48, P). Size: not read (U); by analogy BimCraft's edition is 76 MB in `runtime/bimcraft-app` (P, du), and Studio's `pack/suite.mjs` 26-28, 132-143 stores each library once by version across apps (P), so a second app beside BimCraft would add mostly its own `apps/civilcraft/` code, help and sql.js.
- Hand-off: Studio route.js sends GIS and civil formats to CivilCraft (P). Files move between apps through IndexedDB "cadcraft-handoff" (`hub/handoff.js` 4-12, P); `app/handoff.js` is BimCraft's canonical copy; CivilCraft sends masses as IFC with meta kind 'mass' (P). Earthwork to TakeoffCraft as a quantities file (`app/qtyout.js`, P). Site context as `*.ccsite.json` to BimCraft/ModelCraft (`app/site-context.js`, P).
- Trademarks: "CivilCraft" is a trademark; a fork must rename and remove the logo (TRADEMARKS.md, NOTICE, P). Using an unmodified release under its own name is allowed (TRADEMARKS.md, P), as BimCraft is used now.

What it does, by area (all `app/`, P from each file's head):
- Surfaces: tin.js (constrained Delaunay, contours, slopes, bands), extra-surfaces.js (many named TINs), surface-merge.js (merge order, clip, ownership), terrain-own.js, gridding.js (IDW, kriging, minimum curvature, natural neighbour, ABOS), thin.js, terrain-filters.js, contour-smooth.js.
- Points and survey: points.js (CSV/TXT formats, groups, lasso), point-groups.js, desckeys.js, design-points.js, traverse.js (Bowditch), adjust.js (least-squares networks: distances, directions, GNSS vectors, levelling; w-test, chi-square, error ellipses), survey.js (levels from text, survey check), staking.js (stakeout reports CSV/PDF), parcels.js (deed calls, closure, legal description), collector.js, landbook.js.
- Alignments and roads: alignment.js (PIs, circular curves, clothoid and other transitions, line 15-26), alignment-table.js, profile.js (EG sampling, PVIs), corridor.js, templates.js (assembly library), superelev.js, sections.js and section-view.js, masshaul.js, pp-sheets.js (plan and profile sheets), intersection.js (striping, signs, sight distance), junction.js, roadstd-check.js, drive.js (drive-through, sun), route.js (least-cost route over terrain), swept.js (vehicle swept paths), parking.js (lot generator).
- Grading and earthwork: grading.js (pad daylight, proposed surface, cut/fill), featureline.js and feature-grade.js, platform.js (sloped pads, cut/fill map), earthwork.js (balancer, haul), mining.js and pit-geom.js (block model, open pit).
- Networks and water: pipes.js (gravity storm/sanitary, rules), pipe-profile.js, sewer.js (design flows), hydro.js (rational method, HGL), storm-route.js (Muskingum-Cunge), detention.js (CN, Modified Puls), rain.js (2D overland flow), river.js and river-unsteady.js (1D steady and Saint-Venant), water.js (pressure mains, Todini-Pilati), utilnet.js (utility networks from OSM), telecom.js, powerline/ (sag, checks), rail*.js and turnout.js.
- GIS: crs.js (catalog + proj4), crs-pick.js, shapefile.js (read/write), gpkg.js (via sql.js), geojson.js, kml.js, dbf.js, las.js (LAS 1.0-1.4, LAZ via laz-perf), ground-classify.js (progressive morphological filter), raster.js (GeoTIFF, ASCII grid), geotiff-write.js, gis-analysis.js (buffer, overlay, dissolve, join), gis-symbology.js, basemap.js (WMS/WMTS/XYZ, warping).
- Site study: massing.js, massing-options.js, zoning.js (setbacks, height cap, sky-exposure plane, FAR, coverage; typed by the person), sunhours.js, solar.js (ground PV on terrain, using BimCraft's pv/), envir/ (EPW, UTCI, shade), wind/ (3D lattice-Boltzmann pedestrian wind, Lawson and NEN 8100), climate/ (flood, heat, fire, FWI, morphing), landscape/ (planting, irrigation, hardscape), geotech.js (borings, Bishop slope stability, settlement).
- Open data add-ons (addons/index.json): site-geocode-osm, site-osm-buildings, site-usgs-elevation, site-fema-flood, site-ssurgo-soil, site-county-parcels, five French sources, weather, outdoor-noise, wind-openfoam, pointcloud, waterworks, wastewater, swept-path, land rules (US-CA, LA, TR). site-fetch.js: one service per button press, no key, https only.
- Exchange: landxml.js (1.2 points, surfaces, alignments in and out), dxf.js, dwg-write.js (cc-dwg), ifc-civil*.js (IFC 2x3/4/4x3: IfcAlignment with horizontal, vertical, cant; IfcTriangulatedIrregularNetwork; IfcEarthworksCut/Fill; IfcPipeSegment; confirmed by grep), ifc-massing.js, site3d-export.js (GLB/OBJ), plot.js (vector PDF).

BimCraft's site share (P, file heads): model-site.js (IfcSite from an outline), model-site-constraints.js with sitelines/ (setbacks, building lines, servitudes; advisory warnings), model-site-mass.js (CivilCraft masses into buildings), res-terrain.js (ground from points, contours, LAS, GeoTIFF; pad with daylight slopes; driveways; cut/fill; LandXML in and out; "CivilCraft's surface engine, tin.js, a shared copy"), crs.js, crs-georef.js and georef-model.js (IfcMapConversion, IfcProjectedCRS, IFC2X3 ePSets), georef-cloud.js, maps-bim.js (map drape under a georeferenced model), site-context.js and site-ctx-build.js (accepted context becomes walls and the site outline), pv*.js (roof and ground PV, yield), climate.js and climate/ (scenario packs, no data shipped).

## 3. Capability table

Legend: GAP = the app lacks it; OVERLAP = the app's own code does it and a sister app does too (the owner may hand it over); COVERED = the app has it and no sister does it better; NOT NEEDED = outside the app's goals as far as the code shows.

| Capability | The app today | BimCraft | CivilCraft | Verdict (confidence) |
|---|---|---|---|---|
| TIN from points, contours, cut/fill vs flat pad | terrain/terrain-tin.js (Bowyer-Watson, prism volumes) | tin.js + res-terrain.js (constrained Delaunay) | tin.js, extra-surfaces.js, surface-merge.js | OVERLAP; CivilCraft deeper (high) |
| Breaklines, boundary, LandXML surface in/out | terrain/breaklines.js | res-terrain.js readLandXmlSurfaces, landXml | landxml.js (points, surfaces, alignments) | OVERLAP (high) |
| Gridding methods (kriging etc.) | none | none | gridding.js | GAP filled by CivilCraft (high) |
| Pad grading, daylight, proposed surface | terrain/grading.js (V145) | res-terrain.js pads (building pad only) | grading.js, platform.js, featureline.js, feature-grade.js | OVERLAP; CivilCraft deeper (high) |
| Earthwork balance, haul, mass-haul | cut/fill totals only | cutFill only | earthwork.js, masshaul.js | GAP filled by CivilCraft (high) |
| Runoff / flow on a grid | terrain/runoff.js (fill sinks, D8) | none | rain.js (2D overland flow, ponding) | OVERLAP; CivilCraft deeper (medium) |
| Horizontal alignment, stationing | site/alignment-profile.js (PIs, circular) | none | alignment.js (+ spirals, rail transitions) | OVERLAP; CivilCraft adds spirals (high) |
| Vertical profile (PVIs) | site/alignment-profile.js | none | profile.js, profile-view.js, pp-sheets.js | OVERLAP (high) |
| Corridors, assemblies, superelevation, sections | none | none | corridor.js, templates.js, superelev.js, sections.js | GAP filled by CivilCraft (high) |
| Intersections, junctions, parking lots, swept paths | none (parking count only, zoning-envelope.js 317) | none | intersection.js, junction.js, parking.js, swept.js | GAP filled by CivilCraft (high) |
| Pipe networks, storm, sanitary, detention, water mains | none | none (sprinkler add-on is building MEP) | pipes.js, hydro.js, sewer.js, storm-route.js, detention.js, water.js, utilnet.js | GAP filled by CivilCraft (high) |
| Rivers, rail, power lines, telecom, mining, geotech | none | none | river*.js, rail*.js, powerline/, telecom.js, mining.js, geotech.js | GAP filled by CivilCraft; owner to say if wanted (medium) |
| Bearings, property legs, setbacks ring | survey/survey-arithmetic.js, site/property.js | sitelines/ (setbacks, servitudes) | parcels.js (deed calls, legal description) | OVERLAP three ways (high) |
| Traverse closure, compass rule | survey/traverse-control.js (V212) | none | traverse.js | OVERLAP (high) |
| Least-squares network adjustment | none | none | adjust.js | GAP filled by CivilCraft (high) |
| Survey check of a point set | survey/survey-check.js (busts, check shots, control) | survey.js (levels from text, check on import) | survey.js (same synced file) | OVERLAP, different checks (medium) |
| Point files, groups, description keys, staking | none beyond terrain points | parsePointText (res-terrain.js) | points.js, point-groups.js, desckeys.js, staking.js | GAP filled by CivilCraft (high) |
| CRS catalog, reprojection, .prj | none (own UTM in map/cityjson.js only) | crs.js, crs-georef.js (CivilCraft's catalog + proj4) | crs.js, crs-pick.js | GAP filled by BimCraft/CivilCraft (high) |
| IFC georeference (IfcMapConversion) | none | georef-model.js | ifc-civil.js | GAP filled by BimCraft for the building (high) |
| Shapefile, GeoPackage | none | none | shapefile.js, gpkg.js (sql.js) | GAP filled by CivilCraft (high) |
| GeoJSON, KML/KMZ | io/import-entry.js 48 (bimGeoImportFile) | none | geojson.js, kml.js | OVERLAP (high) |
| LAS/LAZ, ground classification | none ("point clouds open in BIM mode") | las.js, pointcloud add-on | las.js, ground-classify.js, thin.js | GAP filled by CivilCraft (ground from clouds) (high) |
| GeoTIFF elevation read/write | read COGs (map/cog-datum.js, runtime/geotiff) | terrain.js (read) | raster.js, geotiff-write.js | OVERLAP read; GAP write (medium) |
| Geoid datum shift (NAVD88/EGM96) | map/cog-datum.js | none found | none found (U) | COVERED by the app (medium) |
| Basemap tiles | map/map-tiles.js (OSM, Esri, own) | maps-bim.js (drape) | basemap.js (WMS/WMTS/XYZ, warp) | OVERLAP (high) |
| Context from OSM, terrain tiles, 3DEP, FEMA | map/site-context.js, measured-context.js, land-water.js | site-ctx-build.js (consumer) | site-sources.js + add-ons (OSM, USGS, FEMA, SSURGO, parcels, FR) | OVERLAP; CivilCraft adds soils, parcels (high) |
| CityJSON, LOD1/LOD2 roofs, GEM-15 DSM | map/cityjson.js, lod-solids.js, lod2-roofs.js, roofs-lidar.js, surface-model.js | none | none found | COVERED by the app (high) |
| Open-data portal finder | map/find-open-data.js | none | none | COVERED by the app (high) |
| GIS analysis (buffer, overlay, join), symbology | map/layer-filter.js, data-symbology.js, classify.js | none | gis-analysis.js, gis-symbology.js, gis-table.js | OVERLAP partly; CivilCraft adds geoprocessing (medium) |
| Zoning envelope, FAR, coverage, sky plane, yield | site-analysis/zoning-envelope.js (1003 lines) | model-site-constraints.js (advisory) | zoning.js, massing.js, massing-options.js | OVERLAP (high) |
| Sun position, shadows, sun hours | site/sun-position.js, shadows.js, site-analysis/sun-path.js, ladybug/studies.js | pv-sun.js | sunhours.js, envir/shade.js, drive.js | OVERLAP (high) |
| UTCI, wind rose, psychrometrics, design days | ladybug/ (Pyodide + Ladybug wheels) | none | envir/utci.js, epw.js (no psychro found) | OVERLAP on UTCI; app ahead on breadth (medium) |
| Pedestrian wind CFD | none (wind rose only) | none | wind/lbm3.js, study.js, comfort.js | GAP filled by CivilCraft (high) |
| Climate risk board, climate futures | site-analysis/climate-board.js, climate-data.js (Open-Meteo) | climate.js, climate/ | climate/ (flood, heat, fire, FWI, morph) | OVERLAP partly (medium) |
| Access, movement, land use, Spacematrix, 3-30-300 | site-analysis/access-*.js, movement-*.js, land-use.js | none | none found | COVERED by the app (high) |
| Suitability, buildable area | site-tools/suitability.js, capacity.js | none | none found | COVERED by the app (medium) |
| Traffic and walker simulation | simulation/ (V171) | none | none (intersection.js: "No signal timing") | COVERED by the app (high) |
| Ground PV arrays on terrain | none | pv*.js (roofs, flat ground rows) | solar.js (terrain-following) | GAP filled by CivilCraft/BimCraft (medium) |
| Landscape planting, irrigation | none | none found | landscape/ | GAP; owner to say if wanted (medium) |
| Civil IFC 4x3 (IfcAlignment, TIN, earthworks, pipes) | none | none | ifc-civil*.js | GAP filled by CivilCraft (high) |
| Drone flight planning | site/drone-plan.js | none | none found | COVERED by the app (medium) |

## 4. Integration cost per candidate

A. CivilCraft browser edition, unmodified, beside BimCraft (as BimCraft is now: `runtime/bimcraft-app/`).
- Size: zip not read (U). Its library set overlaps BimCraft's almost fully; only sql.js (0.75 MB, vendor.json, P) is new. If packed as Studio does (pack/suite.mjs: libraries once by version, P), the added bytes are CivilCraft's own `apps/civilcraft/` code, help and add-ons. Without shared packing, expect a second edition of tens of MB (S, by analogy with BimCraft's 76 MB).
- Delivery: pinned in `runtime/` with MANIFEST.json sizes and SHA-256, loaded on demand (the same path V309 used for BimCraft). Version skew: CivilCraft 0.12.1 vs BimCraft 0.11.0; the shared shell (`devshell/site/`) may differ between them (U); pin both at one release line.
- Adapter: the app's hub (`hub/hub.js`, `hub/manifests.js`) gains `block:'civilcraft'` lines with `press:` selectors, plus file hand-off through the "cadcraft-handoff" IndexedDB record that both apps already read (handoff.js, P). Data back into the app: LandXML (both sides read it), `.ccsite.json`, IFC 4x3 civil, GLB.
- Licence: Apache-2.0, all libraries permissive (fits CLAUDE.md "Third-party libraries"). Trademark: shipping the unmodified release under its own name is allowed; any change means a rename.

B. Source core only (DOM-free engines: tin.js, alignment.js, corridor.js, pipes.js, crs.js, shapefile.js, landxml.js...).
- They are ES2015+ modules ("No DOM" in each head, P); the app's rule lets a library's own code skip ES5 if it sits behind an adapter and is pinned under `runtime/`. Each would need its own research note and MANIFEST entry. A changed copy is a fork of files, not of the app name, so the trademark rule bites only on the app's name (S: TRADEMARKS.md speaks of the app's name in the UI).
- Cost: many small adapters, and the app keeps its own UI for each; this repeats work CivilCraft's UI already does. Lower bytes, much higher effort.

C. BimCraft's already-vendored copies (crs.js, crs-georef.js, tin.js, las.js) reached through the hub.
- Zero new bytes. They are BimCraft-internal ES modules; reaching them from the app would bind to non-public paths (U whether bimcraft-api.js exposes them; `addons/bimcraft-api.js` exists, not read).

## 5. Counter-evidence searched

- "BimCraft lacks alignments/corridors": grepped BimCraft file names for alignment/corridor/pipe: no site-civil files; its pipes are building MEP (sprinkler add-on). Holds.
- "The app lacks spirals": alignment-profile.js has no spiral/clothoid/transition word. Holds.
- "CivilCraft lacks traffic simulation": intersection.js head says "No signal timing"; no traffic or agent files in the list. Holds (medium: add-ons not all read).
- "CivilCraft has no CityJSON/LOD": no cityjson/lod file names in civilcraft.files top level; usd/ and site3d are its 3D. Holds (medium).
- "The app has no CRS": its own UTM in cityjson.js is a single projection, not a catalog; no .prj handling. Holds.
- "The app's survey check repeats CivilCraft's": they check different things (app: busts, check shots, control tolerances; CivilCraft/BimCraft survey.js: levels from drawing text). Partial overlap only.
- "CivilCraft would need network": BUILDING.md 46-48 says the edition never contacts getcadcraft.com; data add-ons fetch only on a button (site-fetch.js). Consistent with the app's offline rule.

## 6. Open questions (U) and owner decisions

Open: edition zip size and file count; whether CivilCraft 0.12.1 and BimCraft 0.11.0 share one shell version; whether CivilCraft exposes a page API like `addons/bimcraft-api.js` for `press:` driving; how CivilCraft's add-ons honour the app's "free, keyless, credited" rule (each add-on's source not read); whether its psychrometric or design-day tools exist (not found).

Decisions this suggests:
- D1. Bring CivilCraft in as a third block (unmodified browser edition, hub lines, hand-off), owner of a new "civil" domain: corridors, pipe networks, earthwork balance, survey adjustment, GIS formats, CRS, IFC 4x3 civil. Recommendation: yes; it fills the largest gaps the app has, under a permissive licence, with libraries BimCraft already ships. Ask for a research note per the protocol first (size, version pin, API surface).
- D2. Overlaps where CivilCraft is plainly deeper (the owner may decide "use theirs, remove ours", as for the building): TIN and LandXML (terrain/terrain-tin.js, breaklines.js), pad grading (terrain/grading.js), alignment and profile (site/alignment-profile.js), traverse (survey/traverse-control.js), runoff (terrain/runoff.js), GeoJSON/KML import, basemap tiles. Recommendation: hand over alignment, profile, grading and TIN editing to CivilCraft once D1 lands; keep a thin reader in the app so the site model and analysis boards still show the ground (they read the TIN: survey-check.js, land-water.js).
- D3. Overlaps where the app is equal or ahead: zoning envelope and yield, sun and shadow studies, UTCI and weather (Ladybug), climate board, context from OSM/3DEP/FEMA. Recommendation: keep the app's, declare CivilCraft's as not offered in the site domain (hub winner = app), to obey one provider per capability.
- D4. Keep as the app's own, no sister equivalent: access and movement boards, land use and Spacematrix, suitability and buildable area, traffic and walker simulation, CityJSON and LOD roofs, GEM-15 and geoid datum, open-data finder, drone planning, motion. Recommendation: keep.
- D5. Specialist CivilCraft areas (rivers, rail, power lines, telecom, mining, geotech, landscape, process): recommendation: available through the block, not promoted in the app's UI until the owner asks.
- D6. CRS: the app needs one catalog for every GIS file. Recommendation: use CivilCraft's crs.js (proj4) through the block; do not add a separate proj4 to the app.
