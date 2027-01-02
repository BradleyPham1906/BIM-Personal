# The work-order queue

Claude keeps this list full; Cline takes from the top. A phase is listed here only when its research
is done, the owner's decisions are made, and every `[Cline]` task has its test and names its file(s).

Cline: `/ship-task` with no arguments takes the first open `[Cline]` task below.

The owner's decisions (2026-11-14): for every phase below, all as its research recommends (each SPEC lists them;
overrule any there). V177's D1 to D4 and That Open's four were answered 2026-11-13. The phases are numbered in one
sequence, 175c to 361 (228 to 232 are algorithmic design, the owner's thirteen decisions, 2026-11-15; 233 to 238 program to plan, the owner's ten decisions, 2026-11-16; 239 to 247 the physical world, the owner's answer 2026-11-22: standard and scalable, `research-physical-world.md` part 11; 353 to 361 adaptive layout, landscape and the plug-in path, the owner's eighteen decisions as recommended, 2026-12-12, `research-adaptive-layout.md` part 11), in `docs/dev/PIPELINE.md`; there are no "later" rows.

## Ready for Cline, in order (0 tasks; v202, v205, v178, v182, v193, v213 to v216, v218 to v220, v227 to v229, v246, v248, v274, v275, v276, v304, v224, v225, v192, v221, v234, v235, v236 and v277a closed (v234: its WO-08 core; the rest of the workspace left open in v234/TASKS.md), v191, v217 and v226 parked 2026-12-10)

No open Cline tasks in this queue. The owner, 2026-12-27: "no more cline u work on them all": Claude builds V402 to V409, the `[Cline]` functions too.

## Decided, in order: the order of the interface, V402 to V409 (2026-12-27)

Research: `docs/research/research-interface-order.md`; the owner answered D1 to D7 as recommended, 2026-12-27. V402 to V408 are complete.

| Phase | What | Functions with tests | The rest | After |
|---|---|---|---|---|
| v402 | Seven faults on the screen: covered and cut tools, Ctrl+A, the card over the numbers, m³ in a feet project | none | complete | |
| v403 | One look: sizes, colours and layers under names, and a check that keeps them | none | complete | |
| v404 | One place for each thing: six zones, the Menu from 47 entries to 15, nothing removed | none | complete | |
| v405 | The toolbar: an icon, a name, groups, variants | none | complete | |
| v406 | The left panel: names on the rail, one project list | none | complete | |
| v407 | The right side: one fixed panel, four tabs | none | complete | |
| v408 | All tools: seven tabs in place of sixteen | none | complete | |
| v409 | The proof: measured again, five first-click tasks | none | C-03, once five people have tried it (`../research/experiments/v409-first-click/`) | the owner's test |

## Decided, in order: Present as a page-layout tool, V418 to V424 (2026-12-28)

The owner's yes, 2026-12-28; the design is in `v418/SPEC.md`. Title blocks as in Revit were asked for the same day (`v419/SPEC.md`) and
come first, so the later parts have new numbers. Claude builds them.

| Phase | What | State |
|---|---|---|
| v418 | One screen, text frames, fonts, columns, paragraph and character styles | complete |
| v419 | Title blocks filled in and edited on the sheet, their own fields, a list and a library of them | complete |
| v420 | The layers one view on a sheet shows, kept under a name and copied to other views | complete |
| v421 | Markup on the pages, its comment list, measurements at each view's scale (the owner put it first, 2026-12-28) | complete |
| v422 | A title block from a DWG, DXF, PDF or picture; the revision table | complete |
| v423 | Parent pages, page numbers, margins, guides, bleed, linked frames, text around pictures | complete |
| v424 | PDF: placed as pages, search, OCR, compare, the set exported as one. The Markup tab goes when the owner says so | complete |
| v425 | Markup's old work brought onto the sheets; a scale for a PDF page | complete |
| v426 | The Markup tab taken out | complete |
| v427 | Punch items on the sheets: who, when, numbers | complete |
| v430 | Out to others: markups Bluebeam and Acrobat list, the PDF summary | complete |
| v429 | The markups as a table under the sheet, with the project's own columns and statuses | complete |
| v431 | A legend that counts itself, the punch list on a sheet, and measures | complete |
| v432 | A new issue: what changed since, clouds, a newer PDF set by number, marks that lead to their sheets | complete |
| v433 | Pages first in the Presentation panel; a view's scale in the bottom bar, in the project's units | complete |
| v434 | Sheets that look right from the start: views fill the page, numbered titles, marks that follow a view, sheets named, inches | complete |
| v435 | A marked-up PDF back onto the sheets it came from: new marks, answers, and what was changed there to take or leave | complete |

## V353 to V361 and V230 and V232 integrated locally, 2026-12-25

The first nine task lists contain 53 implementation orders plus 19 integration and record tasks. V230 and V232 add 20 implementation orders and four integration and record tasks.
See [Adaptive design](../dev/ADAPTIVE_DESIGN.md) for commands, examples and test instructions.

| Phase | What | Tasks | Where | Tests |
|---|---|---|---|---|
| v353 | Tools and definitions: schema check, tool args, versions, definitions, Python header inputs, forms | WO-01 to WO-07 (7) | `v353/TASKS.md` | `tests/unit/v353.test.mjs` |
| v354 | The adjacency calculation: REL values, letters, TCR, CORELAP, CRAFT, QAP | WO-01 to WO-12 (12) | `v354/TASKS.md` | `tests/unit/v354.test.mjs` |
| v355 | Alternatives compared: seeded variants, measures, signatures, Pareto | WO-01 to WO-07 (7) | `v355/TASKS.md` | `tests/unit/v355.test.mjs` |
| v356 | Live re-dimensioning: simplex, arrangement, LP re-size | WO-01 to WO-03 (3) | `v356/TASKS.md` | `tests/unit/v356.test.mjs` |
| v357 | Grid growth in real boundaries (Lopes et al. 2010) | WO-01 to WO-09 (9) | `v357/TASKS.md` | `tests/unit/v357.test.mjs` |
| v358 | Adaptive reuse screen and stacking | WO-01 to WO-05 (5) | `v358/TASKS.md` | `tests/unit/v358.test.mjs` |
| v359 | Parking-lot landscape: stalls, trees, islands | WO-01 to WO-05 (5) | `v359/TASKS.md` | `tests/unit/v359.test.mjs` |
| v360 | Paths within a slope limit | WO-01 to WO-03 (3) | `v360/TASKS.md` | `tests/unit/v360.test.mjs` |
| v361 | Water quality volume and bioretention | WO-01 to WO-02 (2) | `v361/TASKS.md` | `tests/unit/v361.test.mjs` |
| v230 | The model graph on the registry: order, loops, checks, stamps, lacing, run with a cache, the expression language (after v353) | WO-01 to WO-11 (11) | `v230/TASKS.md` | `tests/unit/v230.test.mjs` |
| v232 | The graph canvas: boxes, ports, hits, wires, zoom, pinch, BimCraft graphs brought in, auto layout, snap | WO-01 to WO-09 (9) | `v232/TASKS.md` | `tests/unit/v232.test.mjs` |

## For ChatGPT (the owner, 2026-12-25)

Not Cline's, and not through the gate: one branch and one pull request a part, as its `START.md` says.

| Phase | What | Tasks | Where | Tests |
|---|---|---|---|---|

## Dropped and parked against BimCraft and the sister apps (the owner, 2026-11-29; 2026-12-08)

`OVERLAP-BIMCRAFT.md` has the evidence. Dropped: BimCraft does it on the building, in the BIM mode (PR 140). Parked: partly done there, or to re-scope for the app's own side; out of Cline's way until the owner puts one back.
`tools/gate.py` refuses every phase this table marks Dropped or Parked. The Dropped phases' folders and their source files were removed on 2026-11-29 (the owner); on 2026-12-05 the owner dropped the parked ones too, and their folders and unused source files went the same way (v305, v306, v239, v243, v222, v223, v207 to v211). v190's point clouds, though wired into the app, went too (the owner: no duplicate of BimCraft's). All are in git history: `git log --all -- docs/work-orders/v241`. On 2026-12-08 the owner dropped the phases a sister app does (the freeform set v183 to v189 and v204 against ModelCraft and PartCraft; v212, v247 and v213's parking and lots against CivilCraft), their folders and unused source files removed the same way.

| Phase | What | Verdict | Why |
|---|---|---|---|
| v181 | Interiors I3, circulation and escape routes | Dropped | BimCraft's people-sim and people-model (travel distances, crowds); the owner, 2026-12-05: the building is BimCraft's; the app's built routes went in V335 (`plan-building-handover.md`) |
| v307 | OB3, types as IFC type objects (after v305 WO-01) | Dropped | IfcWallType and kin with layer sets: wall-assemblies.js |
| v201 | MEP runs, first slice (a checked tree, straight friction only) | Dropped | pipe and duct runs, sizing, pressure drop: mep-model.js, mep-calc.js |
| v240 | Wind loads: Kz, q, Cp, storey forces, load cases | Dropped | ASCE 7 wind, 7-10 and 7-16 forms (7-16 accepted by the owner): wind-asce7.js |
| v241 | Earthquake loads: spectra, ELF, the USGS service, drift | Dropped | site coefficients, SDS, SD1, the USGS lookup, ELF, drift: seismic-asce7.js, loads-asce7.js |
| v242 | Modes and the response spectrum | Dropped | modal, response spectrum: fem/frame-dyn.js |
| v244 | Steel members: AISC 360-22 checks | Dropped | AISC 360-16 LRFD (accepted by the owner in place of 360-22): frame-design-aisc.js |
| v245 | The building under a ground motion | Dropped | time history, pushover: fem/frame-dyn.js, fem/frame-push.js |
| v305 | OB1, IFC identity: GlobalIds that last across saves (the owner, 2026-11-28: the gap plan's first) | Dropped | the building's GlobalIds are BimCraft's; only the app's own objects outside it need this |
| v306 | OB2, IFC class and predefined type (IFC4's lists, from web-ifc's schema) | Dropped | as v305 |
| v239 | Floor loads: live loads, reduction, roof | Dropped | re-scope as the source of the live loads BimCraft's frame panel takes |
| v243 | Concrete members: cracking and strength | Dropped | strength is BimCraft's (rc-aci318.js); the cracking part to re-scope |
| v222 | 4D/5D construction planning, CP0 to CP3: quantities, cost lines, allocation | Dropped | 4D and quantities are BimCraft's; cost lines and allocation to re-scope |
| v223 | 4D/5D construction planning, CP4 and CP5: procurement and drawing intake | Dropped | follows v222 |
| v191 | LOD-D, LOD1.3 and LOD2.2 roofs from LiDAR | Parked | 2026-12-09: the pure part done and tested (`map/roofs-lidar.js`, `tests/unit/roofs-lidar.test.mjs`); WO-06 needs classified building points, which v190's drop left to BimCraft; re-scope as a hand-off from its pointcloud addon |
| v226 | Track C, the PennDOT LRFD input writer | Parked | 2026-12-10: the command tables (audited: the first pass had invented names; now the research's inventories) and the order check are done and tested (`structure/penndot-input.js`, `tests/unit/penndot-input.test.mjs`); WO-04, the writer, needs the manuals' field definitions, and penndot.engrprograms.com resets connections from the cloud container: run `docs/research/penndot/fetch_manuals.sh` on the owner's machine, then extract |
| v217 | Hub H5, the server's access rules | Parked | 2026-12-10: the rules (audited) and the app's Sharing panel and access log are done (`history/hub-share.js`); the server and the private check wait for the owner's choice of host and account system and a security review (SPEC 7) |
| v190 | LOD-C point clouds, first slice (local LAS and PLY) | Dropped | BimCraft's addons/pointcloud does it (LAS, LAZ, E57, classify, clean, compare); the owner, 2026-12-05: no duplicate, so the app's own was removed and point clouds open in BIM mode |
| v183 | Freeform F1, NURBS curves | Dropped | the owner, 2026-12-08: ModelCraft's and PartCraft's NURBS curves (Model and Parts tabs); Cline's pure part and the work orders removed |
| v184 | Freeform F2, surfaces from curves | Dropped | the owner, 2026-12-08: ModelCraft's and PartCraft's surfaces; Cline's pure part and the work orders removed |
| v185 | Freeform F3, sweeps, pipes and caps | Dropped | the owner, 2026-12-08: ModelCraft's and PartCraft's sweeps and pipes; Cline's pure part and the work orders removed |
| v186 | Freeform F4, surface analysis | Dropped | the owner, 2026-12-08: ModelCraft's and PartCraft's surface analysis; Cline's pure part and the work orders removed |
| v187 | Freeform F5, point editing and blends | Dropped | the owner, 2026-12-08: ModelCraft's and PartCraft's point editing; Cline's pure part and the work orders removed |
| v188 | Freeform F6, picture planes, text objects, flow along a surface | Dropped | the owner, 2026-12-08: ModelCraft's picture planes and flow; Cline's pure part and the work orders removed |
| v189 | Freeform F7, Make2D (hidden-line drawings) | Dropped | the owner, 2026-12-08: PartCraft's and CadCraft's hidden-line drawings; Cline's pure part and the work orders removed |
| v204 | The Parametric Design Foundation, sketch to Pad to Pocket | Dropped | the owner, 2026-12-08: PartCraft's sketch, Pad and Pocket, with its feature history; Cline's pure part and the work orders removed |
| v212 | Survey control, traverses and closure | Dropped | the owner, 2026-12-08: CivilCraft's survey and traverse adjustment (handed to it in V337b); Cline's pure part and the work orders removed |
| v247 | Stormwater runoff on the site | Dropped | the owner, 2026-12-08: CivilCraft's Make it rain (runoff, handed to it in V337b); Cline's pure part and the work orders removed |
| v213 WO-03 to WO-05 | Generators: stalls, parking modules, lots | Dropped | the owner, 2026-12-08: CivilCraft's Parking lot; the massing part (WO-01, WO-02) stays |
| v207 | glTF models in Assets, and valdrada's credited models | Dropped | the design side's Assets; revisit |
| v208 | Walkthrough W2, drive | Dropped | walks inside the building are BimCraft's; the site's to revisit |
| v209 | Walkthrough W3, fly and drone | Dropped | as v208 |
| v210 | Walkthrough W4, swim | Dropped | as v208 |
| v211 | Walkthrough W5, record and replay | Dropped | as v208 |

Every test was run against a reference version that was not committed (all passing) and against the empty files
(every case failing), so a task is done exactly when its own cases pass. Each phase's new file is already in the
build order with its header only; `npm test` and `npm run check` are green. After a phase's `[Cline]` tasks, its
TASKS file lists Claude's own: wiring the functions into the app, the one browser check of the new interface, the
records.

## Elsewhere

Claude's own phases, the building handed over to BimCraft (the owner, 2026-12-05): V330 to V336, then the other blocks
(V337 CivilCraft, V338 CadCraft, V339 PartCraft; the owner's "all as recommended", 2026-12-05) in
`docs/research/plan-building-handover.md`, one pull request each, in order.

| Phase | Where |
|---|---|
| v374 Work by role | Done 2026-12-25: the owner's D1 to D8 all as recommended ("Go as recommended"), so Claude built all five parts without the gate (`v374/SPEC.md`, `v374/TASKS.md`): the phone, everyday words, one unit for every app, a start by role, and the Field report on site. Browser check `tests/e2e/bim_phase374_work_by_role_check.mjs`. |
| v372 The tool ring, the app's tools around the hand | Done 2026-12-25: the owner's D1 to D9 all as recommended ("As recommended"), so Claude built every task without the gate (`v372/SPEC.md`, `v372/TASKS.md`). A fist opened into a flat palm toward the screen, the key below Escape or a "Tool ring" button opens eight tools around the hand; the palm's direction lights one, a pinch runs it. E5 and E6 added the closed-hand pinch gate and kept the depth's filter. The owner, on Move by hand: "Drop on release", so a let-go element drops where it is (C-08); the hands panel, cleaner (C-09). Checks: the browser check 48 of 48, V276's 25 of 25 and V362's 19 of 19 rerun, 1143/1143 unit tests. PR #254. |
| v363 Field reports with the live model | Done 2026-12-24: the owner's D1 to D11 all as recommended ("As recommended"), so Claude built every task without the gate (`field/fr-model.js`, `field/fr-bcf.js`, `field/fr-zip.js`, `field/fr-struct.js`, `field/fr-pins.js`, `field/fr-panel.js`, `field/fr-day.js`, `field/fr-share.js`); the browser check 59 of 59 (`tests/e2e/bim_phase363_field_report_check.mjs`); `tests/unit/field-report.test.mjs` 14 cases. PR #254. |
| v362 The user's own hand, calibrated and fitted | Done 2026-12-14: the owner's D1 to D6 all as recommended ("as recommended do it"), so Claude built every task without the gate (`xr/hand-fit.js`, `xr/hand-calib.js`, `xr/hand-track.js`, `xr/hand-view.js`); the browser check 19 of 19 (`tests/e2e/bim_phase362_hand_calib_check.mjs`); `tests/unit/hand-fit.test.mjs` 11 cases. PR #253, merged 2026-12-14. |
| v351 Takeoff follows the model | Done 2026-12-09: the owner's D1 to D6 all as recommended ("As recommended. Oh, just do it."), so Claude built every task, Cline's WO-01 to WO-09 included, without the gate; C-10 to C-14 wire it (`takeoff/takeoff-model.js`, `hub/hub-live.js`); the browser check 15 of 15 (`tests/e2e/bim_phase351_sync_check.mjs`); `tests/unit/takeoff-link.test.mjs` 26 cases. PR #203, merged 2026-12-10. |
| v206 That Open | Done 2026-11-28: WO-01 to WO-07 shipped by Cline (WO-03, WO-04 rewritten without BigInt in the audit); Claude's WO-08 (the Review view, 18 of 18) and WO-09 (the import through That Open, e03: 12 of 13 agree, the 13th better). cc-ifc's retirement and the gap plan wait for the owner: `docs/research/research-thatopen-gap.md` part 11 |
| v203 Walkthrough W1 | Done 2026-11-21: WO-01 to WO-08 shipped by Cline; Claude's C-02 to C-08 (WALK, its controls, the rendered view's moving mode, the browser check 25 of 25) |
| v175c | Done 2026-11-21: WO-11 to WO-17 shipped; Claude's WO-18 (Open as layout, Work in viewport, the vector page; 13 of 13) and WO-19 |
| v177 | Done 2026-11-21: steps 1, 2a and 2b; the browser check on Cline's functions and Make editable, 26 of 26 |
| v194 | Done 2026-11-21: T-07's looks wired into the materials; T-06's browser check, 15 of 15 |
