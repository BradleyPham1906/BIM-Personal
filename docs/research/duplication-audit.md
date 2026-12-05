# Duplication audit: the app, BimCraft and That Open (2026-12-05)

The owner, 2026-12-05: "my decision on merging thatopen and bimcraft came after i found out about them ... while i was
building our app. so that make it a bit crazy mixture. our app should have BIM, CAD, site analysis advance features. but
they should be clearly define for user to use." Then: "please check fully and thoroughly, since this might cost us a lot
down the line as i do something similar again. im planning on cloning the free cad repo into ours."

## 1. The answer

- **Four engines** grew separately in one app:
  - the app's own: 333 ES modules;
  - BimCraft's browser edition (V309): 580 modules plus add-ons, 76 MB, in a frame as the BIM mode;
  - BimCraft's core library (V308): 1.8 MB, behind the DESIGN command and the building model in the project;
  - That Open (V206): 8.6 MB, the IFC reader and Review.
- **The duplication is narrower than feared, but it is live.** Almost all of it sits in one domain, the building:
  - Every one of the app's building tools has a full BimCraft equivalent.
  - Typed commands and the command palette still run the app's own tools, because only the ribbon hands them off (section 2, bug 3).
- **CAD, the site and site analysis are the app's own.** BimCraft duplicates almost nothing the user can do there. Its drafting, trim and dimensions act on the IFC building's views. Its terrain, map layers and site outline act on the building's setting, in the BIM mode.
- **The inventory is badly undercounted.** The hub (`hub/manifests.js`) lists none of the app's CAD, site or analysis capabilities, and none of BimCraft's either. So its overlap report saw only 15 overlaps.
- **The engines are heavily duplicated underneath.** Duplicates the user may load:
  - four IFC readers;
  - two IFC writers;
  - two copies of three.js, cc-dwg and geotiff each;
  - two OpenCASCADE builds;
  - three sun algorithms;
  - up to seven renderers.

**The rule that keeps it clear is one owner per workspace**: the owner's D2 of 2026-11-30, applied to everything.

| Workspace | Owner | The user's work there |
|---|---|---|
| **BIM** | BimCraft (the BIM mode) | The building: elements, levels, rooms, types and families, structure, MEP, the building's drawings, schedules and sheets, building analysis (daylight, energy, PV, acoustics, people, egress, hazards), clash, 4D/5D, IFC open and save |
| **CAD** | The app | Drawing and editing, annotation, layers, blocks, solids (OpenCASCADE), freeform NURBS, Make2D, joints, spreadsheet, DWG/DXF/STEP/IGES/SKP, paper-space layouts |
| **Site analysis** | The app | The map and open data, context and LOD buildings, terrain and grading, survey, property and alignment, the Analyze boards, Ladybug climate, sun and shadows, traffic and walkers, site tools, presentation boards and the report |

That Open is not a workspace. It is the IFC reader under the hood (D1) and Review, for looking at other IFC files without editing them.

## 2. Bugs found on the way (fix first)

| # | Bug | Evidence | Effect |
|---|---|---|---|
| 1 | `bimM3Mul` never ends: its inner loop never increments `k` | `src/js/engine/math/math.js:18` | Any call hangs. This is why `v277a.test.mjs` hangs. v277a WO-02 is ticked although its test cannot finish. |
| 2 | **Fixed (V329):** `bimModel` is a history part. A history version does not keep the building model | `history/element-history.js:12` `BIM_HIST_PARTS` has no `bimModel`; `bimHistStateOf` builds the state from those parts; `bimRestoreState` sets `A3D.bimModel=null` when the state has none (`drawing/plan-mode-sketch.js:357`) | Restoring a version or switching a branch drops the building's IFC while its solids stay. Undo brings it back, but saving afterwards loses it. |
| 3 | **Fixed (V329):** `__a3dRunCmd` asks `bimCmdHandOff` first. Typed commands bypass the hand-off | `commands/command-catalogue.js:268` runs `it.cad` directly; only `bimRunAct` (`ui/dock-tooltips.js:201`) calls `hubHandOff` | WALL, DOOR, WINDOW, COLUMN, FLOOR, CEILING, ROOF, STAIR, BEAM, ROOM, ROOMTAG, GRIDLINE, FOOTING, FOUNDATIONSLAB and ANALYZE, typed or picked from the palette, run the app's own tools. The ribbon gives BimCraft's. |
| 4 | **Fixed (V329):** in the manifests, BimCraft's `[data-ws-command="grid"]`, `[data-mtool="wrejoin"]`, `[data-sp-tagall]`, `[data-cls-open]`. Ribbon actions missing from the hand-off | `bim:grid`, `bim:joinwalls`, `bim:mergewalls`, `bim:tagallrooms`, `bim:classification`; `HUB_WINNERS` has no `grid@building` | The same as 3, from the ribbon |
| 5 | **Closed (the owner, 2026-12-05: two kinds of sun study, the render and the solar panels; both stay).** Two sun positions differ slightly | The app's `site/sun-position.js` (NOAA spreadsheet, with refraction, time zones and DST) for the site's sun study; BimCraft's `render/sun.js` behind its render, daylight and PV | Measured here: elevation differs by up to 0.54 degrees and azimuth by up to 1.47 degrees (5 places by 5 dates, hourly, above 5 degrees): too small to matter for a render or a yield. **Correction (2026-12-05):** PV is not an hour off. `pv-sun.js` works in solar hours (`solarToClock` turns a solar hour into the clock hour `sunAt` asks for, with the same `tz` both ways), so the time-zone default cancels out. Since V329 both read the project's latitude and longitude from the IfcSite |
| 6 | **Fixed (V329):** `bimCraftAppSiteGeo` writes RefLatitude and RefLongitude into the IfcSite sent to BIM (BimCraft's `ifc-geo.js` reads them; TrueNorth is not yet written). The building gets no site location | The app writes no IfcMapConversion or IfcSite latitude and longitude (no hits under `src/`) | BimCraft's map layers, georeference and sun work from its own defaults, not from the project's site |
| 7 | v247's runoff repeats the app's own rain flow | `terrain/runoff.js` and `analysis/simulation.js` `bimRainFlow`: the same Priority-Flood and D8 | A second answer to the same question once v247 is wired |

## 3. The building domain: what goes (verdict REMOVE or MERGE)

Verdicts:
- **REMOVE**: BimCraft covers it for the user and nothing essential depends on it.
- **MERGE**: drop the user-facing tool, keep the part other app code needs.

All rows here were traced to the code that runs (high or medium-high confidence unless marked).

| The app's file | Lines | BimCraft's equivalent | Keep from it (other code depends on it) | Verdict |
|---|---|---|---|---|
| `bim/footings.js` (the wall tool lives here) | 286 | model-walls `addWall`; res-foundation `placeFoundation` | `bimIsFooting`, `bimAlignOffsets` (IFC import, DXF and IFC export, analytical model) | MERGE |
| `bim/columns-openings.js` | 477 | model-columns `placeColumns`, model-openings `addOpening`, model-floors `placeDrawnFloor` | the builders that draw imported IFC elements; `bimRectFootprint` (map) | MERGE |
| `bim/ceiling-floor-profile.js` | 113 | model-slabs `addFloor`, `addCeiling` | `buildFloorSolid` (ifc-editable, until it goes) | MERGE |
| `bim/roofs.js` | 571 | model-roof `roofPlan`, model-slabs `addRoof` | `bimSkelSolve`: the site's LOD2 context roofs use it | MERGE |
| `bim/stairs.js` | 579 | res-stair, stair-sketch, steelstair/ | `bimMeshSanityCheck`, `bimMeshClosureCheck` | MERGE |
| `bim/section-profiles.js` | 239 | analysis-bim profiles, framing.js | `bimSweepMesh`, `bimOffsetRing` (CAD curves) | MERGE |
| `bim/room-tags.js` | 179 | room-bounds `addTag`, spaces-ops `placeTags` | label drawing for imported rooms and DXF export | MERGE |
| `bim/room-colour-fill.js` | 185 | colour by property (color-wire.js), medium | the scheme colours the site lens uses | MERGE |
| `bim/grid-editing.js`, `structural-grids.js` | 213 | model-grids `placeGrid`, `changeGrid` | `drawGrids`, if the site needs grids | MERGE, plus `grid@building` in the hand-off |
| `bim/type-instance-params.js` | 908 | element-types, wall-assemblies, family-model | materials, hatch patterns, graphics overrides (CAD) | MERGE: split it |
| `bim/usages-live-areas.js` | 337 | model-schedule, quantity-schedules (the element schedules) | usages on masses and floors (site, zoning, traffic) | MERGE |
| `bim/classification.js` | 160 | classify-model, classify-ops, classify/ | `refreshLevels` (17 importers): move it first | MERGE |
| `bim/bimcraft-design.js`, `-tools.js`, `-data.js` (the DESIGN command) | 720 | the same operations in the BIM mode's own interface | `bimDsnLoad`, `bimDsnReload`, `A3D_DSN`: `bim/bim-model.js` holds the building through them; move into bim-model | MERGE: the second building editor goes |
| `bim/interiors-routes.js`, `interiors-route-app.js` (v181) | 447 | people-sim `travelDistances`, people-model `runPeople` (`travelLimit`), a crowd model | none; take the egress card out of `analysis/analyze-tab.js` | REMOVE (medium: BimCraft's routes may ignore furniture) |
| `structure/analytical-model.js`, `frame-solve.js`, `analysis-display.js` | 731 | analysis-bim `analyseIfc`, frame/, fem/ (dynamics, pushover), ASCE 7, AISC 360 | none | REMOVE |
| `structure/analysis-properties.js` | 341 | frame-panel | `SCHEDULE_DEFS`, `refreshSchedule` (sheets) | MERGE |
| `structure/tributary-loads.js` | 159 | plates instead (`floorLoadCases`) | `bimClipHalfPlane` (terrain, land-water, shadows) | MERGE |
| `views/schedules.js` | 232 | model-schedule (rooms) | level gross areas (zoning, FAR, boards) | MERGE |
| `io/ifc-editable.js` ("Make editable") | 107 | editing IFC walls and slabs is BimCraft's | none | REMOVE |
| `assets/family-library.js`: Build tab's Component, Save Family, Import Family | 213 | BimCraft's families and library | blocks stay (CAD) | MERGE: hand the Build tab's family tools to BimCraft |

**Before any of these can go, utilities must move out of building files.** `a3dToast` and `objById` live in `bim/csg-booleans.js` (about 200 importers). `saveSoon` lives in `bim/region-regenerate.js` (about 130). `refreshLevels` lives in `bim/classification.js`. The wall tool is in `bim/footings.js` and the wall geometry in `bim/import-compliance.js`: both names mislead.

**The builders cannot simply go.** IFC import, the DXF, DWG and IFC exporters and the site's context roofs draw through them. The MERGE rows keep exactly those parts.

**Kept in the building folder, with reasons:**
- **The bridges:** `bimcraft-app.js`, `bim-model.js`, `bim-mirror.js`.
- **Shared geometry:** `rooms.js` (about 40 site files), `csg-booleans.js`, `region-regenerate.js`, `import-compliance.js`, `wall-corners.js`.
- **The app's levels:** `levels-walls-floors.js`, `level-datum.js` carry CAD and site objects.
- **The site model:** `building-site-hierarchy.js`.
- **Linked clones:** `dependency-graph.js`, `region-dependents.js`, `source-contract.js` (CAD). Review against BimCraft's groups.
- **The programme:** `interiors.js`, `interiors-model.js`, `properties/programme.js`. ADAPT the check to read BimCraft's rooms.
- **Clearances:** `interiors-clearance*.js`. ADAPT to BimCraft's furniture; low confidence.
- **CAD-style tools:** `views/section-tool.js`, `saved-views.js`, `spreadsheet*.js`, `assembly/joints.js`.
- **Civil:** `structure/penndot-input.js`.

Open for the owner: are walls, rooms and grids needed on the site at all? The hub keeps `wall@site` and `room@site` for the app. Section 9, decision 2.

## 4. CAD: no user-facing duplicate

- **Every file in `drawing/`, `editing/`, `annotation/`, `gizmo/`, `solids/`, `layers/`, `assets/` and `math/` stays.**
- BimCraft's counterparts act only on the IFC building:
  - `drafting.js` writes IfcAnnotation lines and hatch in one plan view;
  - `wall-dimensions.js` ties dimensions to walls;
  - `model-trim.js` trims walls;
  - `model-modify.js` moves elements.
- The two ribbons never show together (`ui/ribbon.js`). The one user-facing overlap is the Build tab's family tools (section 3).
- **Duplicates inside the app itself:**
  - v184 surfaces (`drawing/surfaces.js`) and v185 sweeps (`drawing/sweeps.js`) repeat the app's own replicad tools: `solids/occt-tools.js` EXTRUDE, REVOLVE, LOFT and `occt-features.js` `bimOcctSweep`. v189 Make2D (`drawing/make2d.js`) repeats `solids/occt-views.js`'s exact hidden lines for solids. Wiring these should call replicad. The kernel was chosen at V264. Keep the mesh-only paths only where replicad cannot help.
  - Vector helpers appear in at least ten files (v277a C-21's list):
    - `core/mesh-primitives.js:3-6`;
    - `structure/analytical-model.js:45-49`;
    - `io/import-ifc.js:74-75`;
    - `bim/stairs.js:209-210, 388-390`;
    - `render/rendered-core.js:41`;
    - `drawing/sweeps.js:9, 16`;
    - `drawing/sketch-constraints.js:137`;
    - `bim/roofs.js:24-28`;
    - `gizmo/gizmo-handles.js:1195`;
    - `render/headset.js:105`;
    - inline in `editing/mesh-repair.js`, `map/lod-solids.js` and `bim/section-profiles.js`.
- **v188:** outlined text does not need to wait for a font. BimCraft already vendors Liberation Sans (OFL) with glyph outlines (`workplane/glyphs.js`).
- **OpenCASCADE twice:**
  - The replicad build reads STEP (`STEPControl_Reader`; `bimOcctImportStep` at `solids/occt-tools.js:244`). It cannot read IGES (no `IGESControl_Reader`).
  - occt-import-js (7.6 MB) is used only for IGES (`io/iges-io.js`).
  - Both stay unless IGES import is dropped. BimCraft carries a third STEP reader (`step/read.js`).

## 5. Site and site analysis: no user-facing duplicate

- **Every file in `map/`, `terrain/`, `survey/`, `site/`, `site-tools/`, `site-analysis/`, `ladybug/`, `simulation/`, `analysis/` and `weather/` stays.**
- BimCraft has none of these: open-data fetching (Overpass, ArcGIS, WFS, 3DEP, NBI), CityJSON, LOD, classification breaks, CQL filters, alignments, traverses, geoids, viewsheds, suitability, traffic, Ladybug or live weather.
- Engines exist twice, but on different objects:
  - TIN, grading and LandXML (BimCraft `tin.js`, `res-terrain.js`, on the building's IfcGeographicElement);
  - the setback inset (`sitelines.js` `mitreInset` against `bimSetbackRing`);
  - sun and shading (section 2, bug 5).
- **MERGE candidates for later**, through adapters: BimCraft's constrained TIN and LandXML reader. They are ES2015 modules with Delaunator and robust-predicates, which is a library decision.
- **Hand-offs that should exist:**
  - the site's location into the BIM mode (IfcMapConversion; BimCraft's `georef-model.js` can write it);
  - the app's context as a `.ccsite.json`, which BimCraft's `site-ctx-ui.js` reads.
- **Dead code inside BimCraft, harmless:** `survey.js` and `envir/` (site, solar, shade, UTCI) are imported by nothing.
- **A BimCraft add-on breaks the no-CDN rule:** the weather add-on fetches from `cdn.getcadcraft.com`. It is off by default; keep it off.

## 6. Files, rendering, sheets, history, the shell

**IFC: every path today.**

| # | Path | Engine |
|---|---|---|
| 1 | Import IFC (`ifcin`, drop) | That Open web-ifc, then cc-ifc, then the text parser `io/import-ifc.js` |
| 2 | Export IFC (`ifcout`) | IfcOpenShell in Pyodide, about 31 MB the first time |
| 3 | Review | That Open |
| 4 | The BIM mode | BimCraft with its own cc-ifc |
| 5 | Apply to the model (`bimBldCommit`) | BimCraft core with its own cc-ifc |
| 6 | DESIGN | BimCraft core `IfcEditor`, Manifold from `runtime/cc-ifc` |
| 7 | The project file | carries the building's IFC |

**Four IFC readers:** web-ifc, plus cc-ifc three times (`runtime/cc-ifc`, inside the core, inside the edition). **Two writers:** IfcOpenShell and BimCraft.

**Proposed IFC paths:**
- Open or edit a building: the BIM mode only.
- Look at other IFC files: Review.
- An IFC as site context: Import IFC through That Open only.
- Save: the building's IFC as BimCraft keeps it. The app's own site and CAD objects through IfcOpenShell until BimCraft core's writer is tested for them.
- **The blocker for retiring `runtime/cc-ifc`:** the core loader (`bimDsnLoad`) takes Manifold from it. Give it BimCraft's own `vendor/manifold-3d` first. The e03 evidence for retiring cc-ifc as a reader is already in: 12 of 13 files agree, the 13th better.

**Renderers:** up to seven in one session, with two copies of three.js (the app's 0.187.0, shared with That Open; BimCraft's 0.186.1). They are not seen as duplicates by the user, because each view has one owner. Leave them; it is a download cost only.

**Sheets:**
- The app's `sheets/` stays for CAD, the site and the presentation boards; nothing in BimCraft does boards.
- Building drawings can come from three places: the app's sheets, DESIGN's drawing set and BimCraft's sheets (`res-sheets.js`). The building's come from BimCraft only.
- Title blocks and page sizes exist twice (`sheets/page-sizes.js` against `sheet-formats.js`, `title-block.js`). Keep both while each serves its own workspace.

**History:**
- The app's element history, branches and merge stay. BimCraft's `history/` is undo and an autosave journal; `vault/` is folder check-in. Neither branches.
- Fix bug 2 first.
- v216 (sync through GitHub) and v217 (access rules) have no BimCraft equivalent. v216 must decide how the building's IFC is stored in a commit.

**XR:**
- v274 (cardboard, motion sensors), v275 (explode) and v276 (camera hands) have no BimCraft equivalent. BimCraft's `xr/` is WebXR immersive VR only, which the iPhone does not have. Keep all three.

**The shell:**
- One ribbon and one project browser at a time. BimCraft's are hidden by `assets/css/brand.css`.
- Not verified: BimCraft's own Ctrl+K palette and autosave prompt may still fire inside the frame.

## 7. Queued phases against BimCraft

| Phase | BimCraft has | Verdict |
|---|---|---|
| v181 escape routes | people-sim, people-model, regs add-on route.js | **Retire** the app's (built, wired in Analyze) |
| v221 wind, lattice Boltzmann | `addons/roomair/lib/lbm3d.js`: D3Q19, BGK, Guo forcing, Smagorinsky, thermal populations, wall, inlet and outlet flags; one ES module, no imports, Apache-2.0 | **Rescope before Cline starts.** Replace the D2Q9 work orders with an adapter running Lbm3D in a worker on a site voxel grid; keep WO-04's memory estimate. Not tested on an outdoor domain |
| v213 generators | `program-mass.js` `massingOptions`, `buildOption` (programme to massing options, written as levels, walls and slabs) | **Keep** parking and lots; massing through BimCraft's `buildOption` |
| v236 layout view | none (program-mass is massing only) | **Keep**; write its walls and rooms to BimCraft, not as app walls |
| v229 facade split grammar | curtain-wall grid divisions only | **Keep**; drive BimCraft's openings and curtain walls |
| v228 generated elements | none | **Keep**; decide whether keys live on app objects or IFC GlobalIds |
| v204 sketch, Pad, Pocket | families only (`family-model` SOLID_OPS) | **Keep** (CAD) |
| v184, v185, v189 | none in BimCraft; they repeat the app's own replicad tools | **Wire through replicad** |
| v188 | BimCraft's glyph outlines and font | **Reuse the font** |
| v247 stormwater | none | **Keep**; merge with `bimRainFlow` (bug 7) |
| v205 splats | Review already draws splats (`bimRvwSplat`) | **Park or drop** `render/splats.js` |
| v178 report | `report/` writes clause-traced engineering PDFs, not a site report | **Keep**; its PDF writer is a possible reuse |
| v183, v186, v187, v191 to v193, v202, v212, v214, v218 to v220, v224 to v227, v234, v235, v246, v248, v274 to v277a | none found | **Keep** |

## 8. Before the next engine: the overlap gate

This audit cost five parallel reads after the fact; the same read before V308 and V309 would have saved the building
tools that are now duplicates. From now on, an outside engine passes this gate before anything is vendored. It adds to
`plan-block-architecture.md` Phase E, ahead of its step 1.

0. **The overlap read, before research is approved:**
   1. List every user-facing capability of the candidate, from its own commands and menus, not only what the app would wire.
   2. Match each one against the app and every block already in, at the function level, with evidence.
   3. Write the result as hub manifest lines (all of them).
   4. The verdict per capability: the newcomer wins, the existing one wins, or not used. The owner decides.
   5. The size it adds and which of its engines repeat ones already shipped (IFC, OpenCASCADE, three.js, geometry).
1. **The manifest is complete.** `hub/manifests.js` must carry CAD, site and analysis capabilities too (today it has
   none), so `hubOverlaps` can see what a newcomer repeats.
2. **One path per capability.** Every way of starting a tool (ribbon, typed command, palette, dock, touch) goes through
   the hub (bug 3 shows a path that did not).

### FreeCAD against this gate (2026-12-05, a first read)

- **What it is:** a desktop C++/Qt program, LGPL-2.1-or-later.
- **No browser build from the project.** One developer's port with Qt for WebAssembly was reported in mid-2026:
  FreeCAD 1.1.3 at about 196 MB of WebAssembly, about 96 MB transferred on first load
  ([zeli.app](https://zeli.app/story/48867264), [forum.qt.io](https://forum.qt.io/post/840221)). Level U: news reports
  and a forum post, not read at the source. The FreeCAD project's releases list desktop builds only
  ([github.com/FreeCAD/FreeCAD/releases](https://github.com/FreeCAD/FreeCAD/releases)).
- **What its workbenches would repeat:**

| FreeCAD workbench | Already in the app |
|---|---|
| Part, PartDesign | The app's solids: replicad, the same OpenCASCADE kernel. Fillets, drafts, sweeps, shells and STEP were closed in V264 and V266 to V273 (`research-freecad-gap.md`) |
| Sketcher | `drawing/sketch-constraints.js` |
| TechDraw | VIEWBASE (exact hidden lines) |
| Material, Spreadsheet | V268, V269 |
| BIM | BimCraft |
| FEM | BimCraft's fem/ and frame/ |
| Mesh, Points | MESHREPAIR; BimCraft's point clouds |
| Import | STEP, IGES, DXF |

- **What would be new:** CAM, Robot, OpenSCAD, and an assembly solver beyond the app's hinge and BOM.
- **The verdict of a first read:** do not clone FreeCAD into this repository.
  - It would be a fifth engine and a second CAD workspace.
  - It is larger than BimCraft.
  - Most of what it does is already here, on the same kernel.
- **If a FreeCAD feature is wanted:**
  - name it;
  - read its source in a sparse clone kept outside the tracked files (`reuse-first-integration.md`);
  - reuse that piece through replicad or an adapter.

## 9. Decisions for the owner

1. **Fix the bugs in section 2 first.**
   - Bug 1 sits in v277a, the owner's work with Cline. The fix is `k++` in `bimM3Mul`'s loop.
   - Bugs 2, 3, 4 and 6 are Claude's: fixed in V329 (the owner, 2026-12-05: "all of it"), `tests/unit/duplication-fixes.test.mjs`.
   - Bug 5: closed, no change (the owner: two kinds of sun study; see section 2's correction).
2. **Walls, rooms and grids on the site:** keep the app's own for the site and CAD, or let every wall be BimCraft's? This
   decides whether section 3's tools are removed or only moved off the building.
3. **Section 3's removals, in order:**
   1. move the utilities;
   2. route typed commands through the hub;
   3. DESIGN;
   4. structure;
   5. the building tools;
   6. ifc-editable;
   7. v181.

   One branch and pull request each: build, unit tests, one browser check.
4. **v221:** rescope to BimCraft's lattice Boltzmann core before Cline builds it.
5. **cc-ifc:** retire the reader now that e03 is in. Move Manifold to BimCraft's copy first.
6. **IfcOpenShell (31 MB):** keep it as the writer for the app's own objects, or research BimCraft core's writer to replace it.
7. **The overlap gate (section 8):** add it to `plan-block-architecture.md` and the hub's manifests.
8. **FreeCAD:** name the feature wanted; no clone.

### The owner's answers (2026-12-05)

| # | Decision | The owner's answer | What follows |
|---|---|---|---|
| 1 | The bugs | "all of it" | 2, 3, 4, 6 fixed and checked in a browser (V329, PR 148); 5 closed, no change; 1 is v277a's (Cline); 7 when v247 is wired |
| 2 | Walls, rooms and grids on the site | "use BimCraft, remove ours since I probably developed them in the early phase" | Every wall, room and grid tool is BimCraft's, in every domain; the app's go (the MERGE rows keep only what import, export and the site's drawing need). `plan-building-handover.md` |
| 3 | The order of removals | (not answered: the recommended order is used) | `plan-building-handover.md`, V330 to V335 |
| 4 | v221 | (not answered: the recommendation is used) | Parked in QUEUE until its SPEC is rewritten on BimCraft's `lbm3d.js` |
| 5 | cc-ifc | "yes" | Retired: That Open alone reads IFC; Manifold moves to BimCraft's copy first. V334 |
| 6 | IfcOpenShell | "remove since we have That Open" | Removed: the building's IFC is BimCraft's (its own Save as IFC; the app exports the project's building as it is). V334 |
| 7 | The overlap gate | "yes" | In `plan-block-architecture.md` Phase E, step 0 |
| 8 | FreeCAD | "whatever I'm missing right now from BimCraft; they have a CadCraft repo too" | A gap research note (V336): what the app needs that BimCraft lacks, and whether CadCraft or a FreeCAD piece fills it, under the overlap gate: `research-v336-gaps.md` (2026-12-05) |

## 10. Method and limits

- **Who read what:**
  - Five read-only passes on 2026-12-05, one per domain: building and structure; CAD; site and GIS; analysis and simulation; files, rendering, sheets, history and the shell.
  - Each read the app's files, their imports, the command map, the ribbon and the hub. It read BimCraft's module headers, exports, wiring (`*-wire.js`, `input-bimcraft.js`) and, where a verdict depended on it, function bodies.
  - One experiment ran: the two sun positions against each other (scratch, not committed).
  - Claude re-checked bugs 1, 2 and 3 in the code.
- **What was not done:**
  - Nothing ran in a browser.
  - It was not verified which BimCraft add-ons the embedded page enables, whether BimCraft's Ctrl+K and autosave fire inside the frame, or how lbm3d.js behaves outdoors.
  - TIN and grading outputs were not compared numerically.
  - Rows that rest on module headers rather than function bodies are marked medium or low in the passes' notes. They need a function-level read before their code is removed.
