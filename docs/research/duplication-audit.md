# Duplication audit: the app, BimCraft and That Open (2026-12-05)

The owner, 2026-12-05: "my decision on merging thatopen and bimcraft came after i found out about them ... while i was
building our app. so that make it a bit crazy mixture. our app should have BIM, CAD, site analysis advance features. but
they should be clearly define for user to use."

## The answer in short

The app holds four engines that grew separately: its own (333 ES modules), BimCraft's browser edition (V309, 580
modules plus add-ons, 76 MB), BimCraft's core library (V308, 1.8 MB) and That Open (V206, 8.6 MB). The hub
(`hub/manifests.js`, V326) lists about 70 capabilities and finds 15 overlaps; the real overlap is larger, because the
manifest names only the BimCraft tools someone wired a button to. BimCraft also carries map layers, CRS, terrain and TIN,
survey, site massing, daylight, energy, PV, acoustics, hazards, people simulation, structural design, 4D/5D, drafting,
sheets and schedules.

The rule that removes the confusion is the one the owner chose on 2026-11-30 (D2), applied to everything and not only to
the 15 overlaps the hub saw: **one owner per workspace.**

| Workspace | Owner | What the user does there |
|---|---|---|
| **BIM** | BimCraft (the BIM mode) | The building: elements, levels, rooms, structure, MEP, schedules and sheets of the building, building analysis (daylight, energy, PV, acoustics, people, hazards), clash, 4D/5D, IFC open and save |
| **CAD** | The app | Drawing and editing, annotation, solids (OpenCASCADE), freeform NURBS, Make2D, blocks, DWG/DXF, layouts of drawings |
| **Site analysis** | The app | The map, open data, terrain, survey, the Analyze boards, Ladybug climate and sun, traffic and walkers, site tools, the report |

That Open stops being a place the user goes: it stays as the IFC reader under the hood (web-ifc, the owner's D1), and its
Review view is either folded into BIM or kept for one job only (decision 3).

## What duplicates what

Evidence: file names, each module's header comment, and searches of the code, read 2026-12-05. A row marked *checked*
was traced to the code that runs; *by name* means BimCraft has modules for it, not yet compared function by function.

| Area | The app's own | BimCraft | That Open | Proposed | Level |
|---|---|---|---|---|---|
| Building elements: walls, doors, windows, columns, slabs, roofs, stairs, rooms, tags, levels, grids, footings | `bim/` 17 files, 4,392 lines | `model-*.js` (41), `wall-*` (21), `stair-*`, `spaces-*` | none | **Remove the app's.** The ribbon already hands these to BimCraft (V327); typed commands still run the app's own | checked |
| A second building editor | `bim/bimcraft-design*.js` (720 lines): the DESIGN command opens a wall and door editor on BimCraft's core | the same tools in the BIM mode | none | **Remove the DESIGN command and its editor.** Keep `bimDsnLoad`: `bim/bim-model.js` (V311) uses the core to hold the building in the project | checked |
| Structure: analytical model, frame solve, tributary loads, results | `structure/` 1,317 lines | `analysis-bim.js`, `fem/`, `frame/` (ASCE 7 wind and seismic, AISC 360) | none | **Remove the app's**, except `penndot-input.js` (v226, the bridge track: BimCraft has none) | checked |
| Schedules, sections of the building | `views/schedules.js`, `views/section-tool.js` (459 lines) | `schedule-*`, `section-*` | section plane | Remove for the building; keep a section of the site model only if wanted | by name |
| IFC reading | `io/ifc-full.js` | cc-ifc (in `runtime/cc-ifc`) | web-ifc (the winner, D1) | **Retire cc-ifc**: e03 found 12 of 13 files agree and the 13th better through That Open; the retirement waits only on the owner (`research-thatopen-gap.md` part 11) | checked |
| IFC: a third engine | `io/ifcos-*.js`, IfcOpenShell 0.8.5 in Python | none | none | Decide: keep only if it does something the other two cannot (validation, IDS) | by name |
| Opening an IFC file | the app's Import IFC (site), its Export IFC | Open IFC, Save as IFC (BIM mode) | Review IFC | **One button, Open IFC, into the BIM mode.** Three today | checked |
| Viewing IFC: measure, section, hide and isolate | none | all of them | all of them (Review) | Decision 3 | checked |
| Point clouds | removed 2026-12-05 | `addons/pointcloud` | point cloud in Review | Done: BimCraft's | checked |
| Rendered view, walk, VR | `render/`, `walk/`, `render/headset.js`, `xr/` | `render/`, `walk-*`, `xr/` (headset design review) | none | Keep both, one button each, routed by workspace (the hub does this) | checked |
| Sheets and layouts | `sheets/` 27 files, 7,613 lines (boards, presentation, layouts) | `sheet-*`, `plan-pages.js`, `layout-*` | none | Keep the app's for CAD and site boards; the building's sheets are BimCraft's | by name |
| Families and libraries | `assets/` (blocks, families, materials) | `family-*`, `library-*`, `assets-*` | none | Blocks stay (CAD); building families are BimCraft's | by name |
| DWG and DXF | `io/dwg-io.js`, `dxf-*` | `dwg-*`, `dxf-model.js` | none | Keep: both use one library, cc-dwg; no user-facing duplicate | checked |
| Site data inside BimCraft: CRS, map layers, terrain, TIN, survey, site mass, site constraints | `map/`, `terrain/`, `survey/`, `site/` | `crs-*`, `maplayers.js`, `basemap.js`, `terrain.js`, `tin.js`, `survey.js`, `model-site*` | none | Keep the app's (site analysis). BimCraft's stay for the building's own setting-out; decision 4 | by name |
| Analysis | `ladybug/`, `site-analysis/`, `simulation/` (outdoor climate, sun, traffic) | daylight per room, energy (EnergyPlus), PV, acoustics, hazards, people, carbon | none | No real overlap: outdoors and the site are the app's, inside the building BimCraft's | by name |
| OpenCASCADE, twice | `runtime/occt` (replicad, solids) and `runtime/occt-import` (STEP and IGES import) | `step/` | none | To check: if replicad reads STEP and IGES, one build goes | not yet |
| three.js, three times | `runtime/three` | its own copy | its own copy | Leave: not seen by the user; a size cost only | checked |

## The phases still queued, against BimCraft

These matter most: Claude is about to wire them and Cline to build the rest.

| Phase | BimCraft has | Proposed |
|---|---|---|
| v181 circulation and escape routes | `people-sim.js`, `people-model.js`; egress in `opening-types.js`, `study/` | Check before wiring: inside the building it is BimCraft's |
| v213 generators: massing, parking, lots | `program-mass.js` (a room programme to massing options), `model-site-mass.js` | Keep parking and lots (site); check massing against `program-mass.js` |
| v234 to v236 the programme graph, analysis, layout | `program-mass.js`; no bubble diagram, no graph analysis | Keep: the app's own. Hand the result to BimCraft's model, not to the app's own walls |
| v221 wind, lattice Boltzmann | `addons/roomair/lib/lbm3d.js`, a 3D lattice Boltzmann core (indoor air) | Before Cline starts: reuse its core for outdoor wind (reuse-first), or confirm ours is different enough |
| v274 to v276 XR, the hand | `xr/xr-core.js`, `xr-session.js` (WebXR design review) | Keep the phone viewer and the hand (BimCraft has neither); the headset view of the building is BimCraft's |
| v214 costs and pro forma | `cost5d.js` (construction cost on the 4D schedule) | Keep: development finance, a different question |
| v183 to v189 freeform, v192, v193 facades, v202, v212, v218, v219, v224, v225, v247, v248, v277a | none found | Keep |

## Decisions for the owner

1. **Remove the app's own building tools** (17 files, 4,392 lines) and the DESIGN command's editor (about 600 lines);
   the building is BimCraft's everywhere, typed commands included.
2. **Remove the app's own structural analysis** (5 files, about 1,100 lines), keeping the PennDOT input writer.
3. **Review (That Open):** fold it into BIM, so an IFC opens in one place, or keep it only for looking at several IFC
   files together without editing them.
4. **BimCraft's own site panels** (map layers, CRS, terrain) in the BIM mode: leave them, or hide them so the site is
   only in the site workspace. BimCraft is vendored unchanged, so hiding means its settings or add-on list, not edits.
5. **cc-ifc:** retire it (the e03 evidence is in).
6. **IfcOpenShell:** keep for a named job, or retire.
7. **The queued phases:** check v181, v213 and v221 against BimCraft before they are wired or built.

Each removal is its own branch and pull request, in the order above, with the build, the unit tests and one browser check.

## Method and limits

The app's side was read from `src/js/engine/` and the hub; BimCraft's from
`runtime/bimcraft-app/0.11.0/assets/apps/bimcraft/0.11/` (module names, header comments, searches); That Open's from the
hub and `io/thatopen-*.js`. Rows marked *by name* need a function-level comparison before their code is removed. Not
covered: BimCraft's add-ons one by one, and whether every BimCraft panel is reachable in the embedded page.
