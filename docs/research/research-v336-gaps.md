# V336: what the app needs that BimCraft lacks, and who fills it

Research, 2026-12-05. The owner, on FreeCAD (`duplication-audit.md` decision 8): "whatever I'm missing right now from
BimCraft; they have a CadCraft repo too ... FreeCAD is more famous to me". Levels P, S, U and the twelve parts as in
`research-protocol.md`. Three research agents read one side each, in parallel; their notes are the evidence, beside
this one in `research-v336-gaps/`:

| Part | Scope | File |
|---|---|---|
| Brief | the question, sources and rules every reader followed | `research-v336-gaps/brief.md` |
| Site | the app's map, terrain, survey, site, analysis against CivilCraft and BimCraft's site files | `research-v336-gaps/site-civilcraft.md` |
| 3D CAD | the app's solids, assembly, drawing views against PartCraft, ModelCraft, FreeCAD | `research-v336-gaps/cad3d-partcraft-freecad.md` |
| Drafting | the app's drafting, annotation, DXF and DWG against CadCraft, DetailCraft, MarkupCraft, TakeoffCraft | `research-v336-gaps/drafting-cadcraft.md` |

## 1. Abstract

BimCraft's publisher, getcadcraft, publishes eight apps, all Apache-2.0, each with a browser edition: CadCraft
(drafting), BimCraft (building), ModelCraft (3D modelling), PartCraft (mechanical parts), CivilCraft (civil and site),
DetailCraft (fabrication), MarkupCraft (PDF review), TakeoffCraft (PDF takeoff). Their own home screen, CadCraft Studio,
routes files between them and hands them off through one shared store (P: `getcadcraft/studio` `hub/route.js`,
`hub/handoff.js`). For each of the app's three domains a sister app is deeper than the app's own code:

- **Site:** CivilCraft fills the largest gaps (corridors, pipe networks, survey adjustment, GIS formats and coordinate
  systems, civil IFC 4x3) and repeats the app's TIN, grading, alignment and traverse, more deeply. The app stays ahead in
  site analysis (the boards, Ladybug, traffic simulation, zoning), where CivilCraft has no equivalent.
- **3D CAD:** PartCraft covers in a browser every FreeCAD area the app lacks except OpenSCAD (CAM, an assembly solver,
  sheet metal, robot export, part FEM), and the app's own gaps (feature history, parameters, GD&T). FreeCAD itself has
  no browser build from its project; a clone is not needed.
- **Drafting:** CadCraft is a full AutoCAD-style drafting app; it repeats the app's V249 to V265 drafting and adds what
  the app lacks (associative dimensions, multileaders, tables, fields, dynamic blocks, plot styles, sheet sets).

Recommendation: the same pattern as BimCraft, one app at a time, each an unmodified browser edition behind the hub:
first BimCraft to 0.12.1 (the sister apps are 0.12.1), then CivilCraft, then CadCraft, then PartCraft; ModelCraft,
MarkupCraft and TakeoffCraft not now; DetailCraft only if steel fabrication becomes a goal. Each one first gets its own
measured note (size, cross-origin isolation, a hand-off round trip) before the owner decides what of the app's own code
it replaces.

## 2. The question and the hypotheses

Question: for the app's goals in BIM, CAD and site, what does BimCraft not do, and does a getcadcraft sister app or a
FreeCAD piece do it in a browser, under the overlap gate (one provider per capability and domain)?

| Hypothesis | Outcome |
|---|---|
| H1: BimCraft leaves few building gaps; the gaps are on site and in CAD | Held. BimCraft's 0.11.0 edition has about 600 modules, MEP, energy, PV, carbon, 4D and 5D, clash, FEM, permits, RVT reading. It does site work only at building scale (P: its `res-terrain.js`, `georef-model.js`) and drafting only in one plan view (`drafting.js`) |
| H2: FreeCAD's missing areas need FreeCAD | Refuted. PartCraft has CAM, assembly, robot export, sheet metal and part FEM in the browser (P: `app/cam-*.js`, `assembly.js`, `asm-robot.js`, `sheetmetal.js`); OpenSCAD runs a desktop program and has no browser path from any source |
| H3: getcadcraft's CadCraft is the CADCraft of `research-cadcraft-gap.md` | Refuted. That note read `storytold/cadcraft` (Rust, egui). getcadcraft's CadCraft is a JavaScript browser app sharing BimCraft's shell and engines (P: its README, PROVENANCE.md) |
| H4: PartCraft is SolidCraft renamed (`plan-parametric-design.md`, issue #44) | Refuted. SolidCraft there is another project; PartCraft reads SolidCraft's `.sc` and `.solidcraft` files as meshes (P: `app/sc-part.js` header) |
| H5: the sister apps fit the third-party rule as BimCraft does | Held, with one licence to approve by name: h5wasm (NIST statement and BSD-3-Clause) in PartCraft (P: its THIRD_PARTY.md) |

## 3. Method

- Sources: the vendored BimCraft edition (`runtime/bimcraft-app/0.11.0`); blobless clones of the seven sister
  repositories and Studio at their heads of 2026-11-30 to 2026-12-02 (cadcraft 78b478b, modelcraft 7a8146b, markupcraft
  5197d49, takeoffcraft b0a0a2f, civilcraft f4cbad7, detailcraft dd93d4b, partcraft 57c507a, studio), kept outside the
  repository (`reuse-first-integration.md`), files read one by one with `git show`; the app's `src/`; earlier notes.
- Each part's search log is in its section 1; its counter-evidence searches in section 5.
- Second reader (Claude, 2026-12-05), each re-read at the source:
  - PartCraft's CAM, assembly and sheet-metal files: confirmed.
  - PartCraft's libraries (Manifold 3.5.4, SMLib 1.0.2, h5wasm 0.10.3, NIST): confirmed.
  - `sc-part.js` reads SolidCraft designs: confirmed.
  - BimCraft's `tin.js` is CivilCraft's engine (same header): confirmed.
  - CivilCraft's `app/corridor.js`: confirmed.
  - **Corrected:** the 3D part says BimCraft's Part links card is off. It is loaded, and its command label "Part links"
    is in the edition's `index.html`; only a ribbon button is missing. Whether it runs is not tested.
  - BimCraft 0.12.0 and 0.12.1 are released (tags `bimcraft-v0.12.0`, `bimcraft-v0.12.1`): confirmed.

## 4. Findings, by domain

### Site (CivilCraft 0.12.1)

| Kind | What | Confidence |
|---|---|---|
| Gap, filled by CivilCraft | corridors and assemblies, superelevation, cross sections, mass haul; spirals, intersections, parking, swept paths; gravity pipe networks, storm, sanitary, ponds, water mains; least-squares adjustment, point groups, staking; a CRS catalog and reprojection, Shapefile, GeoPackage, LAS/LAZ with ground classes, GeoTIFF; kriging; civil IFC 4x3 | medium (file heads and docs, not run) |
| Overlap, CivilCraft deeper | TIN and LandXML (`terrain/terrain-tin.js`, `breaklines.js`), pad grading (`terrain/grading.js`), alignment and profile (`site/alignment-profile.js`), traverse (`survey/traverse-control.js`), runoff (`terrain/runoff.js`), GeoJSON and KML import, basemap tiles | medium |
| Overlap, the app equal or ahead | zoning envelope and yield, sun, shadows and sun hours, UTCI and weather (Ladybug), the climate board, context from OSM, 3DEP and FEMA | medium |
| The app's alone | access and movement, land use and Spacematrix, suitability, traffic and walker simulation, CityJSON and LOD roofs, the geoid datum, the open-data finder, drone planning | high |

BimCraft already carries CivilCraft's engines (`tin.js`, `crs.js` with proj4, `las.js`, `terrain.js`, `survey.js`), so
CivilCraft adds one library the edition does not ship: sql.js, 0.75 MB (P: its THIRD_PARTY.md).

### 3D CAD (PartCraft 0.12.1, ModelCraft 0.12.1, FreeCAD)

| Kind | What | Confidence |
|---|---|---|
| Gap, filled by PartCraft | feature history and parameters, design tables, a loop-closing assembly solver (7 joint types; the app's hinge is one axis and refuses loops), GD&T on drawings | medium |
| FreeCAD's new areas, all in PartCraft | CAM (2.5D to 5-axis, turning, posts, simulation), sheet metal with flat patterns, robot export (URDF, MJCF, SDF), part FEM (static, modal, thermal) | medium |
| Not in any browser source | OpenSCAD (FreeCAD runs the `openscad` program); PartCraft's scripting is the nearest | high |
| Overlap with PartCraft | the app's solids (`solids/occt-*.js`), `assembly/joints.js`, VIEWBASE, the sketch solver, STEP | medium |
| Overlap with ModelCraft | almost the whole of the app's own modeller: push/pull, snaps, blocks, follow me, SketchUp, OBJ, STL, glTF, NURBS | medium |
| Kernel difference | PartCraft ships Manifold (mesh) with an SMLib exact-solid add-on; the app's solids are OpenCASCADE. Parts cross as meshes or STEP, not as editable history | high |
| Keep either way | IGES import (`occt-import-js`): PartCraft has no IGES reader | medium |

### Drafting and documents (CadCraft, DetailCraft, MarkupCraft, TakeoffCraft, 0.12.1)

| Kind | What | Confidence |
|---|---|---|
| Gap, filled by CadCraft | associative dimensions, multileaders, table objects, fields, dynamic blocks, layer states and filters, CTB and STB plot styles, sheet sets and publish, PDF underlay, drawing compare, SHX fonts, XCLIP, LISP | medium (by grep on both sides) |
| Overlap with CadCraft | snaps, draw and modify, dimensions, text, hatch, blocks and attributes, BEDIT, XATTACH, layers, inquiry, layouts, DXF and DWG. The app's DXF writer is the weakest of the three copies | medium |
| One engine, three copies | cc-dwg: CadCraft's `app/dwg/`, BimCraft's `dwg/` and the app's `runtime/cc-dwg/e36a94d`; CadCraft's write side is newest | high |
| Already in BimCraft | model quantities and 5D cost, BCF and issue logs; hand-off buttons to DetailCraft, TakeoffCraft and "Edit in drafting app", none with a target in the app today | high |
| Outside the app's goals | MarkupCraft (PDF markup, OCR, RFIs); TakeoffCraft beyond BimCraft (PDF takeoff, bids); DetailCraft (steel connections, NC1, nesting) unless fabrication is a goal | medium |

## 5. The alternatives compared

| Option | Fills the gaps | Repeats the app | Cost | Fit |
|---|---|---|---|---|
| A. Sister apps as blocks, one at a time, browser editions behind the hub | most, in all three domains | yes, by design: the owner decides per capability, as for BimCraft | one edition each (sizes U; BimCraft's is the model), hub lines, a hand-off | the same delivery, licence family and shell as BimCraft |
| B. FreeCAD (a WebAssembly port) | 3D CAD only | the app's solids, sketches, drawings, materials; BimCraft's BIM and FEM | about 196 MB of WebAssembly (U: a port by one developer, not the project's) | a fifth engine, Qt in a browser, LGPL; no site or drafting gain |
| C. Write the gaps in the app's own code | any, slowly | no | months per domain | against reuse-first |
| D. Nothing | none | no | none | the gaps stay |

Recommendation: A.

## 6. Experiments

None run. The editions' sizes, their cross-origin isolation needs and a hand-off round trip are measured in each app's
own note before its integration (section 10).

## 7. Edges

- **Versions:** the sister apps are 0.12.1, the vendored BimCraft 0.11.0. They share a shell and engines; mixing builds
  is untested. The daily upstream watch saw BimCraft 0.12.1 on 2026-12-01 but GitHub has not run its schedule since;
  it was started by hand on 2026-12-05 (run 47538134680).
- **Cross-origin isolation:** PartCraft asks for it; GitHub Pages cannot send the headers. A service-worker shim or
  running without it are both untested.
- **The site in 3D:** the app's drafting draws on the site model and map in 3D; CadCraft draws a DWG as a document. A
  site plan handed to CadCraft and back must keep its georeference (U).

## 8. What the app already has

The hub (`src/js/engine/hub/manifests.js`, `HUB_WINNERS`) takes a new block as lines with `block`, `cap`, `domain` and
`press`; BimCraft's edition is vendored by `tools/bimcraft/copy_edition.py` and pinned in `runtime/MANIFEST.json`; the
upstream watch (`tools/upstream_update.py`) takes its releases. A sister app follows the same three steps. The app's own
code each sister app overlaps is listed by file in section 4 and in the parts.

## 9. Risks and threats to validity

- Every finding about the sister apps is from their source and documents, not a run: medium confidence at best.
- Release sizes were not read (the GitHub releases API is refused from this session).
- The parts compared capabilities by name and file; quality (accuracy, robustness) was not compared.
- getcadcraft's apps move fast (0.11 to 0.12.1 in under a week); a decision made on 0.12.1 may meet a changed app.

## 10. What is still open (U)

Edition sizes; whether 0.12 apps run beside BimCraft 0.11 (moot after the update); whether each app exposes a page API
like BimCraft's `addons/bimcraft-api.js`; PartCraft without cross-origin isolation; h5wasm's NIST statement read in
full; how CivilCraft's add-ons meet the "free, keyless, credited" rule; a CadCraft round trip keeping georeference.

## 11. The owner's decisions

| # | Question | Recommendation |
|---|---|---|
| 1 | BimCraft to 0.12.1 first | Yes: the watch is taking it now; it merges itself when every check passes |
| 2 | CivilCraft as a block owning a new "civil" domain (corridors, pipes, survey adjustment, GIS formats, CRS, IFC 4x3) | Yes, first of the sister apps: the largest gaps, no new library but sql.js |
| 3 | Hand CivilCraft the overlaps where it is deeper (TIN editing, grading, alignment and profile, traverse, runoff, GeoJSON and KML) | Yes once it is in, as for the building; keep a thin TIN reader for the analysis boards |
| 4 | Keep the app's site analysis (boards, Ladybug, zoning, traffic) as the winner where CivilCraft overlaps | Yes |
| 5 | CadCraft as a block owning a "drawing" domain (DWG and DXF as documents, layouts, sheet sets, plot) and as BimCraft's "Edit in drafting app" | Yes, second |
| 6 | Remove the app's own drafting (about 12k lines) for CadCraft | Not yet: per capability, after a site plan round trip is proven; the DXF and DWG writers first |
| 7 | Refresh `runtime/cc-dwg` from upstream | Yes, small |
| 8 | PartCraft as the block for parts and assemblies (history, parameters, assembly solver, GD&T; CAM, sheet metal, robot and part FEM inside its own page) | Yes, third, after measuring its size and the isolation question; approve h5wasm's licence by name |
| 9 | Then remove the app's solids, joints and VIEWBASE for PartCraft | Decide after 8's measurements; keep IGES import either way |
| 10 | ModelCraft | No: one modeller; the app's push/pull and components stay unless the owner prefers ModelCraft's |
| 11 | FreeCAD | No clone; OpenSCAD dropped (PartCraft's scripting instead) |
| 12 | DetailCraft, MarkupCraft, TakeoffCraft | Not now; DetailCraft only if steel fabrication becomes a goal |

### The owner's answers (2026-12-05)

The owner: "all as recommended". So:

- Decision 1 is done: BimCraft 0.12.1 is in (PR 159, with the core 60cc5666 in PR 158).
- Decisions 2 to 4: CivilCraft is next, as V337 (its measured note, then its integration).
- Decisions 5 to 7: CadCraft follows as V338, with the cc-dwg refresh. The app's own drafting stays until a round trip is proven.
- Decisions 8 and 9: PartCraft follows as V339, with h5wasm's licence approved by name once measured.
- Decisions 10 to 12: no ModelCraft and no FreeCAD clone; OpenSCAD is dropped; DetailCraft, MarkupCraft and TakeoffCraft are not now.

## 12. References

- getcadcraft repositories at the heads in section 3: README.md, LICENSE, THIRD_PARTY.md, PROVENANCE.md, TRADEMARKS.md,
  and the source files named in the parts (P, read 2026-12-05).
- getcadcraft/studio `hub/route.js`, `hub/news.js` (the eight apps), `README.md` (P).
- getcadcraft/bimcraft tags (`git ls-remote`, 2026-12-05) (P).
- The vendored BimCraft 0.11.0 edition and the app's `src/` (P).
- FreeCAD: `duplication-audit.md` section 8 and `research-freecad-gap.md`; the WebAssembly port reports stay U.
- The parts' own reference lists.
