# The BIM mode, one feature at a time: the gap, the overlap, the plan

2026-11-29. The owner: "i want this PR include the gaps we need to bridge ... this feels like i already have some
function in the app already like wall, line, walk, render and stuff. why this overlap? since BIMCraft is more
established so that's why i want u to plug one feature at a time into our current app and then develop the mode for
BIM." Sources: `research-thatopen-gap.md` (the openBIM gap, OB1 to OB8), `research-bimcraft-gap.md` and its parts (what
BimCraft's core does, against the app's), BimCraft 0.11.0 as copied in `runtime/bimcraft-app/0.11.0` (its command table
`input-bimcraft.js`, 164 commands, and its module files, read 2026-11-29, P), and the app's command table
(`src/js/shell/shell.js`, 250 commands, P).

## 1. Why the two overlap

Both are general CAD and BIM apps for buildings, so both start from the same basics, under the same names. What differs
is how deep each basic goes. The app grew phase by phase across site, analysis, CAD and a first layer of BIM; BimCraft
went deep on the building model itself. So most of the overlap is the same word for a different depth:

| Feature | The app (measured in research-bimcraft-gap parts) | BimCraft (modules in its 0.11 app) |
|---|---|---|
| Walls | one thickness, no type, do not join; straight | compound types by layer (`wall-assemblies.js`), L, T and X joins (`wall-joins.js`), arcs, rectangle and polygon, split, attach to roof, profile, slant, layer priority |
| Doors, windows | a hole with a marker, no type, no leaf | typed (`opening-types.js`), hosted, plan symbols with swing (`plan-symbols.js`) |
| Floors, ceilings, roofs | floor, ceiling and roof commands, plain solids | by room or outline (`model-floors.js`), roof planes, dormers (`model-roof.js`, `res-roofplane.js`) |
| Stairs | STAIR, a solid | sketched stairs, a stair family, railings, ramps (`stair-sketch.js`, `stair-family.js`, `res-railing.js`, `model-ramps.js`) |
| Rooms | ROOM, ROOMTAG, AREAPLAN | rooms and areas with separators, tags and numbers (`model-rooms.js`, `room-bounds.js`, `tags.js`) |
| Plan | the 3D camera looking down: no cut, no view range | a true plan cut with poche and symbols (`model-planview.js`, `model-plan.js`) |
| Sections, elevations | a section plane in 3D | drawings from the model (`res-views.js`, `sections.js`) |
| Sheets | boards and layouts, made by hand | the drawing set from the model, title blocks, PDF (`res-sheets.js`, `plan-export.js`) |
| Schedules | 17 schedule views over the app's objects | schedules and quantities from IFC (`model-schedule.js`, `quantity-schedules.js`, `res-takeoff.js`) |
| Grids, columns | GRIDLINE, COLUMN | grids and columns as IFC (`model-grids.js`, `model-columns.js`) |
| Walk, render | WALK, RENDER (three.js) | walk, live view, path-traced render, VR (`render/`, `xr/`) |
| Lines, text, hatch | the full CAD set (about 120 drafting and editing commands, dimensions, blocks, xrefs, solids) | a small drafting set (line, polyline, rectangle, hatch, text) |
| Terrain | TIN, breaklines, grading, cut and fill, slope maps, LandXML | a terrain and pads (`terrain.js`) |

And each has a side the other lacks:

- **Only the app**: site and context (map, open data, CityJSON, LOD), Analyze (climate, sun, wind, noise, access, daily
  needs), zoning and the envelope, suitability and capacity, traffic, survey and alignments, Ladybug, the programme and
  usages, the pro forma, history with branches and merge, boards and presentation, the deep CAD set.
- **Only BimCraft**: curtain walls, families and their editor, types and type packs, workplanes, shafts, MEP (pipes,
  ducts, valves, equipment, sizing), structural analysis (frame and finite elements, ASCE 7, ACI 318, AISC 360 named in
  its code), clash with fixes, BCF issues, IDS checking, model audit, quantity takeoff, energy (EnergyPlus), daylight,
  point-cloud registration.

The overlap that matters is the BIM half: walls to schedules. There the app has the name and BimCraft has the depth.

## 2. What "one feature at a time" means in practice

Today's BIM mode is BimCraft whole, in a frame, joined to the app by IFC (Load and Apply). Plugging one feature at a
time into the app itself is the route DESIGN (V308) already proved: BimCraft's own modules, copied unchanged, run
inside the app's page with no frame; the app draws the panel and calls them. DESIGN draws typed, joined walls, doors and
windows by type, floors, roofs, rooms and section lines on BimCraft's plan view, and makes the drawing set, from 181 of
BimCraft's files (e05 11 of 11, its check 17 of 17).

The one rule that makes this work: **BimCraft's model is IFC, written through one writer with an undo journal**
(`model-write.js`, `ifc-edit.js`; architecture.md 1-2). Its features read and write that model, not the app's objects.
So each plugged feature works on a building model in IFC, and the app shows it.

So the BIM mode becomes:

- **The building in IFC** (BimCraft's model, one per project, saved with it): the source of truth for walls, openings,
  slabs, roofs, stairs, rooms, grids, types and families.
- **The app's model** keeps everything else: site, context, analysis, CAD, boards. The building shows in the app's 3D
  view from the IFC model (BimCraft's `modelTriangles`, as DESIGN's send does today), so Design and BIM see one
  building.
- **The app's interface**: its rail, its ribbon, its Properties panel, its viewport. BimCraft's panels are not shown; its
  functions are called.

In this design the app's own weak versions (WALL, DOOR, WINDOW, FLOOR, ROOF, STAIR in BIM) are not developed further:
in the BIM mode the same commands run BimCraft's. That ends the overlap rather than keeping two of each.

## 3. The order

Each step is one phase, shipped on its own, with a browser check, the frame mode still there until its features have
moved. Each names the BimCraft modules it plugs in (all are in the copied edition) and what of the app's it replaces.

| Step | Feature | BimCraft's modules | What of the app's it replaces |
|---|---|---|---|
| B1 | The building model in the project: an IFC model per project, saved and reopened with it, shown in the app's 3D view, undo as one journal | `ifc-model.js`, `ifc-edit.js`, `new-model.js`, `res-views.js` (`modelTriangles`) | DESIGN's separate session; the That Open plan's OB1 (lasting GlobalIds) |
| B2 | Walls: types, joins, arcs, rectangle, split, attach | `model-walls.js`, `wall-joins.js`, `wall-assemblies.js`, `model-ops.js` | WALL in BIM; OB3 (types), OB4 (layer sets), OB7 (joins) |
| B3 | Doors and windows by type, hosted, with swings | `model-openings.js`, `opening-types.js`, `plan-symbols.js` | DOOR, WINDOW in BIM |
| B4 | Floors, ceilings, roofs, rooms and areas | `model-floors.js`, `model-roof.js`, `model-rooms.js`, `room-bounds.js` | FLOOR, CEILING, ROOF, ROOM in BIM; OB6 (IfcSpace) |
| B5 | The plan view as the app's 2D view in BIM: the cut, poche, symbols, dimensions, tags | `model-planview.js`, `plan-export.js`, `wall-dimensions.js`, `tags.js` | the plan as the 3D camera looking down |
| B6 | Sections, elevations and the drawing set on the app's sheets | `res-views.js`, `res-sheets.js`, `sections.js` | hand-made sheets for the building |
| B7 | Stairs, railings, ramps, curtain walls, columns, grids | `stair-sketch.js`, `stair-family.js`, `res-railing.js`, `model-ramps.js`, `model-curtain.js`, `model-grids.js`, `model-columns.js` | STAIR, GRIDLINE, COLUMN in BIM |
| B8 | Types, families and their editor; the library | `element-types.js`, `family-model.js`, `family-editor.js`, `type-pack-ifc.js` | the app's family import |
| B9 | Schedules and quantities | `model-schedule.js`, `quantity-schedules.js`, `res-takeoff.js` | schedules of the building |
| B10 | Coordination: clash, BCF, IDS, audit | `clash.js`, `bcf.js`, `ids.js`, `modelaudit/` | the Review view's gaps (That Open plan's BCF and IDS) |
| B11 | Structure: loads, frame and finite elements, design checks | `frame/`, `fem/` | the app's frame solve, if the owner chooses |
| B12 | MEP, energy, daylight | `mep-model.js`, `mep-calc.js`, `energy-bim.js`, `daylight-bim.js` | none (new) |

B1 is the foundation: until the building has one IFC model in the project, every later step would be another separate
session like DESIGN. B2 to B5 are what makes BIM feel like Revit day to day.

## 4. What this means for the earlier plans

- **The That Open plan (OB1 to OB8)** meant building an IFC-native model in the app ourselves: lasting GlobalIds,
  classes, types, layer sets, standard sets, spaces, joins, classification. BimCraft's model is all of that already. If
  the building model is BimCraft's (B1), OB1 to OB8 are done by reuse, not written; v305 to v307 (Cline's) become
  unnecessary as written. That Open stays as the reader for opening other people's IFC and the Review view.
- **Cline's queue** (held by the owner, 2026-11-29): the phases that build what BimCraft has would be dropped or
  parked: v305 to v307 (OB1 to OB3), v201 (MEP runs), v239 to v245 (loads and member checks), v222 and v223 (4D/5D),
  likely v190 (point clouds) and v183 to v189 (NURBS), each once checked against BimCraft feature by feature. The phases
  on the app's own side (site, analysis, survey, generators, programme, pro forma, weather, presentation) keep their
  place.
- **The frame mode** stays as it is (V309, V310) until B1 to B7 cover daily work, so nothing is lost meanwhile.

## 5. Risks

- **Two models in one project.** Site in the app's model, building in IFC. Sync points: the levels (the app's levels
  and the IFC storeys), the site's placement, and what Analyze reads (it needs the building's solids: from the IFC
  model's triangles). Each is a named step in B1.
- **BimCraft's modules expect their shell.** DESIGN met this (i18n, Manifold, the writer) and solved it in the bundle
  (`tools/bimcraft/build_bimcraft.mjs`); each step adds its modules to that bundle and its check.
- **Size.** DESIGN's bundle is 554 KB compressed for 181 files; each step adds its modules. Loaded only in BIM.
- **Upstream moves weekly.** The bundle pins a commit; a step moves the pin only with its checks re-run.
- **The name.** The plugged modules are changed only by bundling, but the mode as a whole is shared publicly, so it
  keeps the app's name (V310) and the credit (THIRD_PARTY_NOTICES.md).

## 6. Decisions for the owner

Answered 2026-11-29: 1, BimCraft's IFC model; 2, B1 first; 3, park or drop the overlapping queue phases after a
feature-by-feature check (the owner holds Cline meanwhile); 4, "u should do the whole thing": Claude builds every step.

B1 done (V311): `bim/bim-model.js`, its check 14 of 14.

Done 2026-11-29, all in the app: B2 to B4 and B7 in Design (V312), B5 and B6 as Presentation pages (V313), B8 and B9
wall types and schedules in Design (V314); B10 to B12 through the BIM mode, which now loads and applies the building by
itself (V315). Still in the BIM mode only: families with parameters and their editor, and the panels of clash, BCF,
IDS, structure, MEP, energy and daylight (they work on the one building). The app's own views do not cut the building
as a plan; Design's plan does.

### The questions as asked

1. The building's source of truth in BIM: BimCraft's IFC model (recommended), or the app's objects with BimCraft's
   functions translated onto them (much more code, and the overlap stays).
2. The order of part 3, B1 first (recommended), or another.
3. Cline's queue: drop or park the overlapping phases listed in part 4, after a feature-by-feature check of each
   against BimCraft (recommended), or keep them.
4. Who builds: Claude for B1 (it touches the app's model and save), then B2 onward as work orders for Cline with
   Claude's audit, as before.
