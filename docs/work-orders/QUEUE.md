# The work-order queue

Claude keeps this list full; Cline takes from the top. A phase is listed here only when its research
is done, the owner's decisions are made, and every `[Cline]` task has its test and names its file(s).

Cline: `/ship-task` with no arguments takes the first open `[Cline]` task below.

The owner's decisions (2026-11-14): for every phase below, all as its research recommends (each SPEC lists them;
overrule any there). V177's D1 to D4 and That Open's four were answered 2026-11-13. The phases are numbered in one
sequence, 175c to 248 (228 to 232 are algorithmic design, the owner's thirteen decisions, 2026-11-15; 233 to 238 program to plan, the owner's ten decisions, 2026-11-16; 239 to 247 the physical world, the owner's answer 2026-11-22: standard and scalable, `research-physical-world.md` part 11), in `docs/dev/PIPELINE.md`; there are no "later" rows.

## Ready for Cline, in order (152 tasks)

| Phase | What | Tasks | Where | Tests |
|---|---|---|---|---|
| v202 | Site context C3: measured heights, ground and bridges; part B, the Site and Map interface; part C, heights on one datum and the GEM-15 surface model (the owner, 2026-11-21: next) | WO-01 to WO-05, WO-12 to WO-14, WO-22 to WO-26 (13), any order | `v202/TASKS.md` | `v202/v202.test.mjs`, `v202/v202-ui.test.mjs`, `v202/v202-datum.test.mjs`, `v202/v202-surface.test.mjs` |
| v178 | Presentation P3, the report (Site Analysis and DA), styles, export | WO-01 to WO-12 (12) | `v178/TASKS.md` | `v178/v178.test.mjs` |
| v182 | Interiors I4, sightlines and views | WO-01 to WO-05 (5) | `v182/TASKS.md` | `v182/v182.test.mjs` |
| v191 | LOD-D, LOD1.3 and LOD2.2 roofs from LiDAR | WO-01 to WO-05 (5) | `v191/TASKS.md` | `v191/v191.test.mjs` |
| v192 | LOD-E, facade images rectified onto walls | WO-01 to WO-06 (6) | `v192/TASKS.md` | `v192/v192.test.mjs` |
| v193 | LOD-F, LOD3 openings on rectified facades | WO-01 to WO-05 (5) | `v193/TASKS.md` | `v193/v193.test.mjs` |
| v205 | LOD-G, Gaussian splats as a backdrop | WO-01 to WO-05 (5) | `v205/TASKS.md` | `v205/v205.test.mjs` |
| v213 | Generators: massing (parking and lots dropped, 2026-12-08) | WO-01 and WO-02 (2) | `v213/TASKS.md` | `v213/v213.test.mjs` |
| v214 | Costs and pro forma | WO-01 to WO-04 (4) | `v214/TASKS.md` | `v214/v214.test.mjs` |
| v215 | Flows and an app SDK | WO-01 to WO-04 (4) | `v215/TASKS.md` | `v215/v215.test.mjs` |
| v216 | Hub H4, share and sync through GitHub | WO-01 to WO-05 (5) | `v216/TASKS.md` | `v216/v216.test.mjs` |
| v217 | Hub H5, the server's access rules | WO-01 to WO-04 (4) | `v217/TASKS.md` | `v217/v217.test.mjs` |
| v218 | Streaming: OGC 3D Tiles | WO-01 to WO-03 (3) | `v218/TASKS.md` | `v218/v218.test.mjs` |
| v219 | WebGPU compute: the CPU reference first | WO-01 to WO-04 (4) | `v219/TASKS.md` | `v219/v219.test.mjs` |
| v220 | Water and presentation rendering | WO-01 to WO-04 (4) | `v220/TASKS.md` | `v220/v220.test.mjs` |
| v224 | Track E, field work: positions without GPS and step-by-step instructions | WO-01 to WO-04 (4) | `v224/TASKS.md` | `v224/v224.test.mjs` |
| v225 | The OpenBridge UI foundation | WO-01 to WO-04 (4) | `v225/TASKS.md` | `v225/v225.test.mjs` |
| v226 | Track C, the PennDOT LRFD input writer | WO-01 to WO-03 (3) | `v226/TASKS.md` | `v226/v226.test.mjs` |
| v227 | Track D, the drone bridge project: flight planning | WO-01 to WO-05 (5) | `v227/TASKS.md` | `v227/v227.test.mjs` |
| v228 | Generated elements: a stable key, re-run in place, hand overrides | WO-01 to WO-05 (5) | `v228/TASKS.md` | `v228/v228.test.mjs` |
| v229 | A split grammar for facades | WO-01 to WO-05 (5) | `v229/TASKS.md` | `v229/v229.test.mjs` |
| v234 | The programme graph engine: bubble diagram, matrix, links from parameters | WO-01 to WO-07 (7) | `v234/TASKS.md` | `v234/v234.test.mjs` |
| v235 | Graph analysis and user paths | WO-01 to WO-09 (9) | `v235/TASKS.md` | `v235/v235.test.mjs` |
| v236 | The layout view: bay grid, corridors from paths, scorecard | WO-01 to WO-08 (8) | `v236/TASKS.md` | `v236/v236.test.mjs` |
| v246 | Form-finding: force density, dynamic relaxation | WO-01 to WO-03 (3) | `v246/TASKS.md` | `v246/v246.test.mjs` |
| v248 | The shape of the ground: curvature, ruggedness, a viewshed | WO-01 to WO-03 (3) | `v248/TASKS.md` | `v248/v248.test.mjs` |
| v277a | The math core, layer 1: vectors, rotations (quaternions [x, y, z, w]), Mandel tensors, Jacobi principal values, orthotropic timber (the owner, 2026-11-24: all as recommended, `research-tensors-rotations.md`) | WO-01 to WO-19 (19), in order | `v277a/TASKS.md` | `v277a/v277a.test.mjs` |
| v304 | Live weather, the pure part: WMO codes, fog from visibility, the WeatherState, blending, wetness, the Open-Meteo request, sampling, when to fetch, the fallback order (the owner, 2026-11-24: "do what best", `research-world-look.md`) | WO-01 to WO-12 (12), in order | `v304/TASKS.md` | `v304/v304.test.mjs` |
| v275 | The Explode view: storeys pulled apart upward by one amount, display only (the owner's decisions E1, E2, 2026-11-23, `research-xr-interaction.md`) | WO-01 to WO-06 (6) | `v275/TASKS.md` | `v275/v275.test.mjs` |
| v276 | The input layer and the simulated hand: MediaPipe's 21 points as WebXR's 25 joints, the One Euro filter, pinch, depth, palm facing, a capsule on every bone, two hands, the pointer (the owner's E4, 2026-11-23) | WO-01 to WO-08 (8) | `v276/TASKS.md` | `v276/v276.test.mjs` |
| v274 | XR-1, the headset view: a cardboard viewer's settings from its QR link, lenses, each eye's field, the head from the motion sensors (the owner's decisions 2026-11-23, `research-devices-xr.md`) | WO-01 to WO-09 (9) | `v274/TASKS.md` | `v274/v274.test.mjs` |
| v221 | Wind around buildings, on BimCraft's lattice Boltzmann solver: the wind frame, the domain, the buildings as cells, the speeds read back (rescoped 2026-12-05: the solver is BimCraft's `lbm3d.js`, D3Q19; qualitative until a benchmark) | WO-01 to WO-05 (5) | `v221/TASKS.md` | `v221/v221.test.mjs` |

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
| v351 Takeoff follows the model | Done 2026-12-09: the owner's D1 to D6 all as recommended ("As recommended. Oh, just do it."), so Claude built every task, Cline's WO-01 to WO-09 included, without the gate; C-10 to C-14 wire it (`takeoff/takeoff-model.js`, `hub/hub-live.js`); the browser check 15 of 15 (`tests/e2e/bim_phase351_sync_check.mjs`); `tests/unit/takeoff-link.test.mjs` 26 cases. PR #203. |
| v206 That Open | Done 2026-11-28: WO-01 to WO-07 shipped by Cline (WO-03, WO-04 rewritten without BigInt in the audit); Claude's WO-08 (the Review view, 18 of 18) and WO-09 (the import through That Open, e03: 12 of 13 agree, the 13th better). cc-ifc's retirement and the gap plan wait for the owner: `docs/research/research-thatopen-gap.md` part 11 |
| v203 Walkthrough W1 | Done 2026-11-21: WO-01 to WO-08 shipped by Cline; Claude's C-02 to C-08 (WALK, its controls, the rendered view's moving mode, the browser check 25 of 25) |
| v175c | Done 2026-11-21: WO-11 to WO-17 shipped; Claude's WO-18 (Open as layout, Work in viewport, the vector page; 13 of 13) and WO-19 |
| v177 | Done 2026-11-21: steps 1, 2a and 2b; the browser check on Cline's functions and Make editable, 26 of 26 |
| v194 | Done 2026-11-21: T-07's looks wired into the materials; T-06's browser check, 15 of 15 |
