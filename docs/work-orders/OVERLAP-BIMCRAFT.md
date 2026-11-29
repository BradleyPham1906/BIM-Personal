# Cline's queue against BimCraft: drop, park or keep

2026-11-29. The owner: "yes please check" (the queued phases that may duplicate what the BIM mode now has, PR 140). The
owner holds Cline meanwhile. Each phase's SPEC title against BimCraft 0.11.0 as copied in `runtime/bimcraft-app/0.11.0`,
read in its own module headers (P, 2026-11-29); "the BIM mode" is where those modules run, on the project's building
(V311 to V315). Applied 2026-11-29 with the owner's "yes" (ASCE 7-16 wind and AISC 360-16 steel accepted): the dropped and parked phases are out of `QUEUE.md`'s ready table, listed below it; v223 is parked with v222, which it follows.

- **Drop**: BimCraft does it on the building; building it again in the app's engine is duplicate work.
- **Park**: BimCraft does part of it, or the phase serves the app's own objects (site, context) where BimCraft does not
  reach; revisit once the BIM mode's use settles.
- **Keep**: BimCraft does not do it; the phase stays where it is in the queue.

| Phase | What it builds | What BimCraft has (file) | Verdict |
|---|---|---|---|
| v305 OB1 | Lasting GlobalIds for the app's elements | The building's elements are IFC with their own GlobalIds (`ifc-edit.js`, `model-write.js`) | Park: only the app's own objects outside the building still need it, for IFC export |
| v306 OB2 | IFC class and predefined type at creation | Written by every BimCraft tool (`model-ops.js`, `res-stair.js`, ...) | Park, as v305 |
| v307 OB3 | Types as IfcWallType and kin | `wall-assemblies.js` writes IfcWallType, IfcSlabType, IfcCoveringType with layer sets (V314 uses it) | Drop |
| v201 | MEP runs, a checked tree, straight friction | `mep-model.js` (pipe and duct runs), `mep-calc.js` (pipe and duct sizing, pressure drop, cable trays, lighting), `process/hydraulics.js` (Darcy, Swamee-Jain, Colebrook) | Drop |
| v239 | Floor loads from the place: live loads, reduction, roof | Dead and live load cases are typed by the person (`frame-loads-panel.js`); no occupancy live-load table or reduction found | Park: re-scope as the source of the live loads BimCraft's frame panel takes |
| v240 | Wind loads: Kz, q, Cp, storey forces | `frame/wind-asce7.js`: ASCE 7 directional procedure, 7-10 and 7-16 forms, storey forces (7-22 not built) | Drop, unless ASCE 7-22 wind is required |
| v241 | Earthquake loads: spectra, ELF, USGS, drift | `seismic-asce7.js` (Fa, Fv, SDS, SD1, R, Omega0, Cd, the USGS lookup), `loads-asce7.js` (ELF by 7-22, drift check), `spectrum-asce7.js` | Drop |
| v242 | Modes and the response spectrum | `fem/frame-dyn.js` responseSpectrum (CQC, SRSS, 100-30), `frame-fem.js` modal | Drop |
| v243 | Concrete members: cracking and strength | `frame/rc-aci318.js` (ACI 318-19 strength: flexure, axial, shear), `rc-design.js`, `slab-design.js` | Drop the strength; Park the cracking (serviceability) part, not found |
| v244 | Steel members: AISC 360-22 | `frame-design-aisc.js` (AISC 360-16 LRFD), `frame-design-en.js` (EN 1993-1-1) | Drop, unless the 2022 edition is required |
| v245 | The building under a ground motion | `fem/frame-dyn.js` timeHistory (modal or direct, Rayleigh damping), `fem/frame-push.js` (pushover) | Drop |
| v222 | 4D/5D, CP0 to CP3: quantities, cost lines, allocation | The 4D schedule (task list CSV, played by date: `fd.*`), quantity takeoff (`res-takeoff.js`, `quantity-schedules.js`, type rates) | Park: 4D and quantities are there; cost lines and allocation are not |
| v223 | 4D/5D, CP4 and CP5: procurement and drawing intake | Not found | Keep (after v222's decision) |
| v190 | LOD-C point clouds, local LAS and PLY | `addons/pointcloud` (LAS, LAZ, E57, classify, compare), registration | Park: for the building it is there; for the site context in the app's map it is not |
| v183 to v189 | Freeform NURBS: curves, surfaces, sweeps, analysis, editing, Make2D | NURBS only read from DWG files (`dwg/`) | Keep |
| v207 | glTF models in Assets | glTF export of the model, a library of its own | Park: the app's Assets are the design side's |
| v208 to v211 | Walkthrough: drive, fly, swim, record | Walk, live view, VR (`rt/rt-walk.js`, `xr/`) inside the building | Park: the app's walks are about the site |
| v213 | Generators: massing, parking, lots | Massing option sets read from senders (`mass-options.js`); no generators | Keep |
| v214 | Costs and pro forma | No pro forma found | Keep |
| v247 | Stormwater runoff on the site | Not found (flood maps only, `climate/flood.js`) | Keep |

The app's own structure (frame solve, tributary loads, results display; `src/js/engine/structure/`) overlaps BimCraft's
frame and finite-element analysis in the same way: once v239 to v245 are decided, the same question applies to it.

## In short

- Drop: v307, v201, v240, v241, v242, v243 (strength), v244, v245: 8 phases, about 45 Cline tasks.
- Park: v305, v306, v239, v243 (cracking), v222, v190, v207, v208 to v211.
- Keep: v223, v183 to v189, v213, v214, v247, and everything on the app's own side not listed here (site, analysis,
  survey, programme, weather, presentation), including v236, which Cline is on now.

## v236, where Cline is

WO-03 (`bimPlBands`) was where Cline stopped: its draft special-cased the test's numbers instead of the SPEC's rule.
Claude wrote it as SPEC 5 states (PR 140, GATE-LOG row of 2026-11-29); the v236 tests for WO-01 to WO-03 pass, so Cline
goes on at WO-04 once PR 140 is in main. Before that, in Cline's checkout: drop its own WO-03 edit
(`git checkout -- src/js/engine/bim/program-layout.js`), then `git pull` after the merge.
