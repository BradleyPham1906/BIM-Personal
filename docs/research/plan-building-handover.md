# The building handed over to BimCraft: the removal plan (2026-12-05)

The owner, 2026-12-05, on `duplication-audit.md`'s decisions:
- walls, rooms and grids: "use BimCraft, remove ours since I probably developed them in the early phase";
- cc-ifc: "yes" (retire it);
- IfcOpenShell: "remove since we have That Open";
- the overlap gate: "yes";
- the order of removals and v221: not answered, so the audit's recommendations are used.

The result: three workspaces, one owner each, no tool in two places.
- **BIM:** BimCraft, in the BIM mode. Every building element, rooms, grids, levels, families, schedules, structure,
  IFC editing and writing.
- **CAD:** the app's drawing, editing, solids (replicad), annotation, layers, sheets.
- **Site:** the app's site, terrain, map, survey, site analysis, simulation.
- **That Open:** no workspace of its own; the hidden IFC reader behind Import IFC (the owner, 2026-12-05: Review retired, V334).

## How each phase is done

- One branch and one pull request per phase. Claude does them: each touches many engine files (CLAUDE.md, Delegating).
- Checks per phase: the syntax of the changed files, `npm run modules`, the build, `npm test`, and one browser check.
  The browser check is the V327 and V329 hand-off checks, plus the checks of what the phase touches.
- **What goes:** the user-facing tool, which means its ribbon entry, typed command, dock and palette entry, and dialog.
  Its starter code goes with it.
- **What stays:** what other code needs. The builders that draw imported IFC elements, the DXF and DWG writers, and the
  site's drawing (section 3's "Keep from it" column).
- **A ribbon button whose tool left:** it stays, and hands off to BimCraft's tool (V327, V329).
- **Projects saved with the app's own walls, rooms or grids still open.** Those objects stay in the model as drawn
  solids, and can be selected, moved and deleted. To edit one as a wall, open the building in the BIM mode.
- **Unit tests of a removed tool go with it.**
- **A browser suite of a removed tool:** retired in the same pull request, and named in it.

## The phases, in order

| Phase | What | The files | Done when |
|---|---|---|---|
| V330 | Move the utilities out of building files | `a3dToast`, `objById` (`bim/csg-booleans.js`), `saveSoon` (`bim/region-regenerate.js`), `refreshLevels` (`bim/classification.js`) to `core/`; the wall tool's start out of `bim/footings.js`, the wall geometry's name out of `bim/import-compliance.js` | The build is byte-identical apart from order; `npm run modules -- --check` passes; no building file is imported only for a utility |
| V331 | The building tools leave the app | The tool starters and dialogs: wall, door, window, column, floor, ceiling, roof, stair, beam, room, tag room, tag all rooms, room colour fill, grid, footing, foundation wall and slab, join and merge walls. They come out of `bim/footings.js`, `columns-openings.js`, `ceiling-floor-profile.js`, `roofs.js`, `stairs.js`, `section-profiles.js`, `room-tags.js`, `room-colour-fill.js`, `grid-editing.js`, `structural-grids.js`; the hub drops the app's `wall@site` and `room@site` | Every one of these, from the ribbon, typed, from the palette or the dock, opens BimCraft's tool; IFC import, DXF and DWG export, and the site's context roofs still draw. **Done (2026-12-05):** about 800 lines out (the starters, their sketch branches, dialogs and finishers, found unused by a parser pass); typed names stay and hand off (`bimBuildingCmd`); the builders stay (`bimCreateRoom`, `bimAddGrid`, the footing and slab builders, `buildWallSolid`) for import and old projects. `bim_phase331_building_tools_check.mjs`: 18 ribbon actions and 16 typed names reach BimCraft. Retired suites of the removed tools: phase 43 (stair landings), 101 (room tags), 102 (foundations). Suites that use a removed tool only as an example, to update when next run: phases 71, 76, 116, 118, 128, 129, 130, 150 and `ui_interactive_test.py` |
| V332 | The DESIGN command goes | `bim/bimcraft-design.js`, `-tools.js`, `-data.js`; `bimDsnLoad`, `bimDsnReload`, `A3D_DSN` move into `bim/bim-model.js` | DESIGN opens the BIM mode; the project's building still saves, undoes and reloads. **Done (2026-12-05):** the three files and their stylesheet rules gone; the core loader is `bim/bimcraft-core.js` (`bimCoreLoad`, `A3D_BCC`); `bim_phase332_design_gone_check.mjs` 5 of 5; suites retired: 308 (Design), 311 (the building drawn in Design), 312 (Design's tools); `tools/upstream_update.py` runs 327, 329, 331 and 332 in their place |
| V333 | The app's structural analysis goes | `structure/analytical-model.js`, `frame-solve.js`, `analysis-display.js`, the user-facing part of `analysis-properties.js` and `tributary-loads.js` (`SCHEDULE_DEFS`, `refreshSchedule`, `bimClipHalfPlane` stay) | ANALYZE opens BimCraft's analysis; terrain, shadows and sheets unchanged. **Done (2026-12-05):** `analysis-display.js` and `frame-solve.js` deleted; the rest of the frame analysis, the tributary areas (TRIBAREA) and the load takedown found unused and removed (about 1,000 lines); ANALYZE and the ribbon's button hand off; ANALYZEOFF, SUPPORT, LOAD and TRIBAREA gone; the Column Loads, Member Forces and Reactions schedules and the Analyze tab's frame card gone. Kept: `bimRectSection`, `bimMemberSection`, `bimIsFrameMember` (section profiles, schedules), `bimClipHalfPlane` (terrain), the schedules, `bimAnzAreasHtml`, `penndot-input.js` (bridge input, unused before V333). `bim_phase333_structure_gone_check.mjs` 6 of 6. Retired suites: phase 106 (tributary loads), 125 (the frame). Suites that use the analysis only in part, to update when next run: phases 126, 141, 166b, 171c |
| V334 | IFC: That Open reads, BimCraft writes | cc-ifc retired: `runtime/cc-ifc`, the fallback in `io/ifc-full.js`, its uses in `io/ifc-review.js`, `bim/bim-model.js` and `io/thatopen-runtime.js`. Manifold moves to BimCraft's copy first. IfcOpenShell removed: `runtime/ifcos`, `io/ifcos-worker.js`, `io/ifcos-py.js`, `src/py/bim_ifcos.py`. IFCOUT writes the project's building as it is, with the site place (V329); with no building it says to draw one in the BIM mode, and the BIM mode then opens empty. `io/ifc-editable.js` (Make editable) goes. **Review retired** (the owner, 2026-12-05, "yes": That Open and BimCraft both view IFC with measure, section, hide and point clouds): the Review mode, its ribbon entry and REVIEW command go, an IFC to look at opens in the BIM mode; That Open stays only as the hidden reader behind Import IFC; its splat view parks with v205 | `tools/check_runtime.py` passes without the two; IFC import through That Open (e03's check); IFCOUT gives the building's IFC; the app opens and works offline. **Done (2026-12-05):** Manifold now comes from BimCraft's own copy (`bimCoreManifold`, manifold-3d 3.5.4 in `runtime/bimcraft-app`); `runtime/cc-ifc` and `runtime/ifcos` (15 MB of wheels) deleted with their MANIFEST entries and `tools/ifc`; `io/ifc-save.js`, `ifcos-worker.js`, `ifcos-py.js`, `ifc-editable.js`, `thatopen-review.js` and `src/py/bim_ifcos.py` deleted, and cc-ifc's reader in `ifc-full.js` with Review's helpers found unused after; IFCOUT (`bimIfcExport`, `bim/bimcraft-app.js`) saves the building with the site's place, or opens the BIM mode with none; sending to the BIM mode with no building opens it empty; REVIEW opens the BIM mode; the hub keeps That Open only as `ifc.read`. potree-core stays pinned, as That Open's build makes it, but is no longer fetched. `bim_phase334_ifc_check.mjs` 10 of 10, offline from file:// included. e03 compared cc-ifc with That Open and needs both, so it is historical now. Retired suites: 177 (IfcOpenShell export), 206 (Review); V327's check now proves there is no Review button |
| V335 | The rest of section 3 | v181's escape routes (`bim/interiors-routes.js`, `interiors-route-app.js`, its Analyze card); the Build tab's family tools hand off to BimCraft; the user-facing parts of `views/schedules.js`, `bim/usages-live-areas.js`, `bim/classification.js` and `bim/type-instance-params.js` go, and what the site and CAD use stays | Section 3 has no REMOVE or MERGE row left open |
| V336 | Research: what the app needs that BimCraft lacks | A note by `research-protocol.md`: BimCraft's commands against the app's goals for BIM, CAD and site; for each gap, BimCraft's sister CadCraft (getcadcraft) and FreeCAD's piece, under the overlap gate (`plan-block-architecture.md` Phase E, step 0) | The owner chooses per gap |
| v221 | Wind around buildings, rescoped | The SPEC and TASKS rewritten: an adapter running BimCraft's `addons/roomair/lib/lbm3d.js` (D3Q19) in a worker on a site voxel grid, in place of the D2Q9 work orders; WO-04's memory estimate kept | Back in QUEUE for Cline |

## What the audit marked open, settled here

- **Rooms and the site:** `bim/rooms.js` stays. It is shared geometry, used by about 40 site files. Only the room tools go.
- **The site lens:** keeps the scheme colours from `room-colour-fill.js`. Only the tool goes.
- **The programme check and the clearances** (`interiors*.js`): adapted to read BimCraft's rooms and furniture in
  V335, not removed.
- **v236's layout view and v229's facade grammar:** write to BimCraft, not as app walls, when Cline builds them
  (`duplication-audit.md` section 7).
