# V336 research: 3D CAD and parametric modelling (PartCraft, ModelCraft, FreeCAD, BimCraft)

Scope of this pass: the app's own 3D CAD against getcadcraft PartCraft and ModelCraft, FreeCAD's workbenches and
BimCraft 0.11's 3D modelling. Read-only; nothing in the repository was changed. 2026-12-05.

## 1. Scope and method

What was read (all P unless marked):
- The app: `src/js/engine/solids/occt-adapter.js`, `occt-tools.js`, `occt-features.js`, `occt-views.js` (OpenCASCADE
  through replicad 1.2.1, `runtime/occt/1.2.1/`, 22 MB wasm); `assembly/joints.js`; `drawing/` (5,135 lines: sketch
  constraints, NURBS, surfaces, sweeps, Make2D); `editing/` (push/pull, mesh repair); `gizmo/`; `assets/` (blocks,
  families); `io/` (STEP through OCCT, IGES through `runtime/occt-import/0.0.23/`, OBJ/STL, glTF, SketchUp through
  `src/js/vendor/openskp.js`); `commands/command-map.js` lines 289-313; `hub/manifests.js`.
- PartCraft: blobless clone `up/partcraft` at 57c507a (2026-11-30, README "0.12.1"). README, LICENSE, THIRD_PARTY.md,
  PROVENANCE.md, TRADEMARKS.md, BUILDING.md, `app/manifest.json`, the heads of about 45 `app/*.js` files and 8 add-on
  manifests.
- ModelCraft: blobless clone `up/modelcraft` at 7a8146b (2026-11-30, "0.12.1"). The same top files, the heads of 20
  `app/*.js` files, `app/tools.js` tool list.
- Studio hub: `up/studio/hub/route.js` (which app opens which file), `hub/drag.js`.
- BimCraft 0.11.0 vendored: `runtime/bimcraft-app/0.11.0/assets/apps/bimcraft/0.11/` (`part-link-bim.js`,
  `part-link-ui.js`, `partlink/index.js`, `step/`, `step-ifc.js`, `print3d.js`, `manifold-host.js`, `model-ops.js`,
  `model-groups.js`, `family-model.js`, `ifc-solids.js`, `fem/`, `addons/`).
- FreeCAD: `src/Mod/CMakeLists.txt` and `.gitmodules` on main (raw.githubusercontent.com, P),
  `src/Mod/OpenSCAD/OpenSCADUtils.py` lines 138-150 (P). wiki.freecad.org refused the fetch (bot wall).
- Repo notes: `research-freecad-gap.md`, `duplication-audit.md` s.8, `plan-parametric-design.md`,
  `solidcraft-integration-map.md`, `research-parametric-history.md`.

Search log:
| # | Search | Where | Found |
|---|---|---|---|
| 1 | `gcode\|toolpath`, `sheet.metal\|k-factor`, `urdf\|robot`, `openscad\|.scad`, `3mf\|slicer` | `src/js/engine` | nothing: the app has no CAM, sheet metal, robot, OpenSCAD or 3D printing |
| 2 | `featureHistory\|regenerat` | `src/js/engine` | no feature history (only `region-regenerate.js`, a HUD refresh) |
| 3 | `scad` | both clones' file lists | only `plcprog/scada.js` (SCADA, not OpenSCAD) |
| 4 | `toolpath`, `urdf`, `sheetmetal`, `openscad`, `solveLoops\|revolute` | BimCraft 0.11 | none (a "K-factor" hit is the sprinkler add-on) |
| 5 | `fillet` | BimCraft 0.11 | only steel-section and weld tables (`frame/`, `shapes/sections.js`) |
| 6 | `partUrl\|modelUrl\|data-part-url` | BimCraft edition | the Part links card exists (`part-link-ui.js`, `clash-wire-2.js:17`) but the edition's `index.html` has no button with a PartCraft URL: off |
| 7 | `isolate` | manifests | PartCraft `"isolate": "require-corp"`; ModelCraft and BimCraft none |
| 8 | GitHub releases API | getcadcraft/partcraft, modelcraft | 403 from the session's proxy: release zip sizes not read (U) |
| 9 | `src/Mod/CMakeLists.txt` | FreeCAD main | Assembly, CAM, Fem, OpenSCAD, Robot, Surface, PartDesign, Sketcher, TechDraw... built in; no SheetMetal (it is an external add-on, S) |
| 10 | `.gitmodules` | FreeCAD main | `src/3rdParty/OndselSolver`: the Assembly solver |
| 11 | `OpenSCADUtils.callopenscad` | FreeCAD | runs the external `openscad` binary by subprocess: not portable to a browser |

Note on the name: PartCraft is not "formerly SolidCraft". `solidcraft-integration-map.md` read tangency-labs/solidcraft,
a different Rust project. PartCraft reads SolidCraft's `.sc` / `.solidcraft` designs (`app/sc-part.js`, ORS4.46;
Studio routes `sc` and `solidcraft` to PartCraft, `route.js:39`). P, high.

## 2. Inventory

### PartCraft 0.12.1 (P, high)
- Licence Apache-2.0; NOTICE; trademarks of The Data Design Group, Inc.: "a fork must rename" (`TRADEMARKS.md`).
- Libraries (`THIRD_PARTY.md`): three.js 0.186.1, three-gpu-pathtracer, three-mesh-bvh (MIT); Manifold 3.5.4 (Apache);
  SMLib 1.0.2, NVIDIA usd-brep built to wasm (Apache); Kiri:Moto 4.7.3 (MIT); wasmoon/Lua (MIT); CPython WASI 3.14.7
  (0BSD and PSF-2.0); h5wasm 0.10.3 (LicenseRef-NIST and BSD-3-Clause); noble-* (MIT); OIDN weights (Apache);
  Bootstrap (MIT); fonts (OFL-1.1); earcut (ISC). README exception: Pyodide (MPL-2.0, CPython PSF) in its own folder.
- Kernels: `kernel.js` (Manifold mesh kernel, ships) rebuilds the feature history; Exact Solids add-on
  (`addons/exact-solids`, default off) uses SMLib for exact B-rep and STEP; `brep.js` (OpenCASCADE via
  replicad-opencascadejs) is "the older OpenCascade path (tests)" (`sheetmetal.js` head). `PROVENANCE.md`: "Solids
  are built with Manifold".
- Browser edition: yes, `partcraft-browser-edition-v0.12.1.zip` in Releases, static files, never contacts
  getcadcraft.com (`BUILDING.md`). Size not read (U). Needs cross-origin isolation (`manifest.json` `isolate:
  require-corp`).
- Hand-off: Studio routes `.step .stp .craft .partcraft.json .sc .solidcraft .sldprt .sldasm` to PartCraft, `.stl` to
  ModelCraft then PartCraft (`route.js:26-40`); drag-out offers a library item or an OBJ (`hub/drag.js`); cc-partlink
  takes a BimCraft element in and sends an update back (`part-link-pc.js`, BimCraft `partlink/index.js`).
- What it does, by area:
  - Sketch and parameters: `sketch*.js`, `solver.js` (damped Newton, Jacobian-rank DOF analysis), `params.js`
    (variables, equations), `configs.js` (design tables), `expr.js`.
  - Part features with history: `part.js`, `kernel.js`, `features-ui.js`, `design-features.js`, `threads.js`, `rib.js`,
    `surface.js`, `form.js` (subdivision Form), `nurbs/`, `stdparts.js`, `script.js` (.pcscript round-trip).
  - Imports: `fcstd-part.js` (FreeCAD .FCStd, history mapped feature by feature), `sldprt-part.js`, `sc-part.js`,
    `swimport.js`, `step/` (cc-step reader), `3dm/`, `dwg/`, `ifc/`, `usd/`, `meshimport.js`.
  - Exports: `export.js` (STL, 3MF, DXF, faceted STEP), `step-exact.js` (exact STEP from the mesh kernel's analytic
    faces), `ifc-export.js`, `usd-partcraft.js`.
  - Assembly: `assembly.js` (rigid, revolute, slider, cylindrical, planar, ball, pin-slot; `solveLoops` closes loops),
    `asm-*.js`, `explode.js`, `bom.js`, `motion.js` (motion studies, clashes), `asm-contact.js`.
  - Drawings: `drawing*.js` (views, hidden lines, dims, PDF, DWG), `gdt.js`.
  - Sheet metal: `sheetmetal.js`, `sheet-mesh.js`, `sheet-unfold.js` (K-factor, bend tables, flat pattern).
  - Weldments: `weldment.js` (AISC/EN sections along sketch lines, miter/butt/cope).
  - CAM (Manufacture workspace): `cam.js` (2.5-axis), `cam-rough3d.js`, `cam-finish.js`, `cam-adaptive.js`,
    `cam-multiaxis.js` (4th axis, 5-axis), `cam-turn.js` (lathe), `cam-sim.js`, `cam-post*.js` (Fanuc, GRBL,
    LinuxCNC, an editable post format), `cam-probe.js`; `laser-ui.js` (laser G-code, Web Serial); `nest/`.
  - Simulation: `fea.js` (voxel hex FEA), `tetmesh.js`, `tetfea.js` (T10 static, modal), `nonlinear.js`, `buckling.js`,
    `thermal.js`, `flow*.js` (CFD), `magnet*.js`, `topopt.js` (SIMP), `calculix.js` (deck out, .frd in; CalculiX
    not bundled); add-ons `fem-solid`, `open-solvers` (OpenFOAM, code_aster, OpenRadioss case folders),
    `advanced-sim`, `coupled-physics`, `em-fields`, `magnetics`.
  - Robot: `asm-robot.js` (assembly to URDF, MJCF, SDF); add-on `robotcell` (URDF robots, paths, collisions, PLC).
  - 3D print: `print3d.js` (byte-identical copy of ModelCraft's), `print-*.js`, slicer and printer add-ons.
  - Scripting: `ws-script.js`, `cs-*.js` (CraftScript, Lua, Python on CPython WASI).
  - Other add-ons: cabinetcraft, trusscraft, harness3d, boardlink, safety.

### ModelCraft 0.12.1 (P, high)
- Licence Apache-2.0; same trademark terms. Libraries: three.js (and its WebGPU build), Manifold 3.5.4, SMLib, Kiri:Moto,
  Draco, meshoptimizer, noble-*, OIDN weights, Bootstrap, fonts; earcut. No Python, no isolation flag.
- Browser edition: yes, `modelcraft-browser-edition-v0.12.1.zip` (size U).
- Hand-off: Studio routes `.modelcraft .dae .obj .glb .gltf .stl`, and `.dwg .dxf` as a third choice; it takes the
  same cc-partlink package as PartCraft (`part-link-mc.js`); `massing-mc.js` hands push/pull masses to IFC; a
  live .3dm link (`link-mc.js`); a render hand-off (`handoff-mc.js`).
- What it does: `model.js` (definitions, groups, components, Z up, metres), `tools.js` (line, rect, circle, polygon,
  ten arc methods, curve, follow, offset, paint, push, move, rotate, scale, erase, tape, protractor, dim, section,
  axes, sculpt, light, divide), `infer.js` (inference snapping), `solids.js` (Manifold union/subtract/intersect),
  `dynamic.js` (dynamic components), `group-mods.js` (modifier stack), `loopcut.js`, `text3d.js`, `terrain.js`
  (contours to TIN, sandbox), `sun.js` (NOAA), `site-context.js`, `skp-import.js` with `skp/` (own SketchUp reader),
  `io.js` (GLB, OBJ, STL, IFC, DAE, DXF, DWG), workspaces Mesh, Sculpt, Curve, UV, Shading, Animate, Render;
  print prep (`print-*.js`), furnish, entourage, XR.

### BimCraft 0.11.0 for 3D modelling (P, high)
- No general solid modeller: `m3d/` holds only camera and view cube. `step/` (cc-step reader) and `step-ifc.js` open a
  STEP as IFC proxies (triangles). `print3d.js` is ModelCraft's checker copy; `addons/print3d` and slicer add-ons
  send building elements to a printer. `manifold-host.js` exposes Manifold 3.5.4. `ifc-solids.js` keeps IFC
  extrusions, revolutions and Booleans editable. `model-groups.js` and `family-model.js` are BIM groups and families.
- The Part links card sends an element to PartCraft or ModelCraft and accepts an update back, but the vendored
  edition draws no button for it (no `data-part-url` in `index.html`).

## 3. Capability table

| Capability | The app today | BimCraft | PartCraft / ModelCraft / FreeCAD | Verdict |
|---|---|---|---|---|
| Exact solids: extrude, revolve, loft, sweep, shell, fillet/chamfer edge, draft, pattern, Booleans | `solids/occt-tools.js`, `occt-features.js` (OCCT 22 MB) | none | PC `kernel.js` (mesh) + Exact Solids add-on (SMLib); FreeCAD Part/PartDesign | OVERLAP with the app's own (PC wins only with history, below) |
| Feature history, parameters, design tables | none (search 2) | none | PC `part.js`, `params.js`, `configs.js`, `script.js` | GAP filled by PartCraft |
| Constrained sketch with DOF analysis | `drawing/sketch-constraints.js`, `sketch-arc-constraints.js` (equation count) | none | PC `solver.js` (Jacobian rank); FreeCAD Sketcher | OVERLAP (PC stronger) |
| STEP in/out | `occt-tools.js` 233-262 (exact, OCCT) | `step/` read, as IFC proxies | PC `step/`, `step-exact.js` | OVERLAP (three readers) |
| IGES in | `io/iges-io.js` (occt-import, 7.5 MB) | none | none found | ALREADY COVERED (app) |
| FreeCAD .FCStd, SolidWorks, SolidCraft files | none | none | PC `fcstd-part.js`, `sldprt-part.js`, `sc-part.js` | GAP filled by PartCraft (if wanted) |
| Assembly joints, loops, BOM, explode, motion | `assembly/joints.js` (fixed, hinge on vertical axis, slider; loops refused) | none | PC `assembly.js` (7 joint types, `solveLoops`), `bom.js`, `motion.js`; FreeCAD Assembly (OndselSolver) | OVERLAP; PartCraft covers FreeCAD's new solver area |
| Drawings of solids, hidden lines, GD&T | `solids/occt-views.js` (VIEWBASE) | BimCraft sheets for the building | PC `drawing*.js`, `gdt.js`; FreeCAD TechDraw | OVERLAP (PC adds GD&T) |
| CAM: milling 2.5D/3D, 4/5-axis, turning, posts, simulation | none | none | PC `cam*.js`, `laser-ui.js`, `nest/`; FreeCAD CAM | GAP filled by PartCraft (NOT NEEDED unless the owner wants fabrication) |
| Sheet metal, flat pattern | none | none | PC `sheetmetal.js`, `sheet-unfold.js`; FreeCAD: external add-on only | GAP filled by PartCraft (low need) |
| Weldments / steel members along lines | none in CAD (structure is BimCraft's) | `frame/` (frame analysis, welds) | PC `weldment.js` | NOT NEEDED (BimCraft's frame holds steel) |
| Robot (URDF, cells) | none | none | PC `asm-robot.js`, add-on `robotcell`; FreeCAD Robot | GAP filled by PartCraft (NOT NEEDED for BIM/site) |
| OpenSCAD (code CSG) | none | none | none in either clone (search 3); FreeCAD calls the `openscad` binary (search 11); nearest: PC CraftScript/Lua/Python (`ws-script.js`) | NOT COVERED in a browser; PC scripting is a substitute, not OpenSCAD |
| FEM for parts (solid tet, modal, thermal, CFD, topology) | none for parts (BimCraft owns building FEM) | `fem/` building frames, plates, `tet10.js` core | PC `tetfea.js`, add-ons `fem-solid`, `open-solvers`, `calculix.js`, `topopt.js`; FreeCAD FEM | GAP filled by PartCraft (shares lib/fem with BimCraft) |
| 3D print check and slicing | none | `print3d.js`, `addons/print3d`, slicers | PC and MC copies | ALREADY COVERED by BimCraft (for building elements) |
| Push/pull modelling, inference snapping, groups/components | `editing/push-pull.js`, `faces-push-pull.js`, `drawing/object-snaps.js`, `assets/blocks.js`, `block-editor.js` | none (building tools only) | MC `tools.js`, `infer.js`, `model.js`, `dynamic.js` | OVERLAP with the app's own (owner may hand it over) |
| Follow me, offset, tape, protractor, 3D text, section | `drawing/sweeps.js`, `curve-offset.js`, annotation tools | none | MC `tools.js`, `text3d.js` | OVERLAP |
| Mesh Booleans | `bim/csg-booleans.js`, OCCT Booleans | `manifold-host.js` | MC `solids.js` (Manifold) | OVERLAP (Manifold already reached through BimCraft, `bim/bimcraft-core.js:11`) |
| Mesh repair, mesh to solid | `editing/mesh-repair.js` | `print3d.js` checks | MC `print-repair.js` | OVERLAP (small) |
| NURBS curves and surfaces, Make2D | `drawing/nurbs.js`, `surfaces.js`, `make2d.js` | none | PC/MC `nurbs/` (cc-nurbs), MC Curve workspace | OVERLAP |
| Sculpt, subdivision, UV, animation | none | none | MC Sculpt, Mesh, UV, Animate workspaces | GAP, NOT NEEDED for BIM/site |
| SketchUp import | `io/sketchup-import.js` + `vendor/openskp.js` (MIT) | none | MC `skp-import.js`, `skp/` | OVERLAP |
| OBJ, STL, glTF, DAE in/out | `io/import-obj-stl.js`, `io/gltf.js` | partial (glTF via render hand-off) | MC `io.js` | OVERLAP |
| Terrain from contours, sun | `terrain/`, `site/` sun position | site tools, climate | MC `terrain.js`, `sun.js` | ALREADY COVERED (the app's site tools are richer) |
| Massing to IFC | site massing in the app | `model-site-mass.js` | MC `massing-mc.js` (same lib/massing as BimCraft) | ALREADY COVERED by BimCraft |
| Element round-trip BIM to part | none | `part-link-bim.js`, `part-link-ui.js` (off in the edition) | PC `part-link-pc.js`, MC `part-link-mc.js` | GAP filled by enabling the link (needs PC or MC hosted) |

## 4. Integration cost

PartCraft, as a second browser edition beside BimCraft (`runtime/partcraft-app/0.12.1/`):
- Size: unread (search 8, U). Lower bound from what BimCraft ships of the same libraries: three 2.2 MB, Manifold
  0.8 MB, Kiri:Moto 9.4 MB (`runtime/bimcraft-app/0.11.0/assets/vendor/`); plus SMLib wasm, CPython WASI, h5wasm,
  wasmoon, Pyodide, help (8,428 help files). Likely the same order as BimCraft's 76 MB (S, low). Loaded on demand only.
- Repeats engines: a third three.js (app 0.187, BimCraft's, PC 0.186.1), a second Manifold, a second Kiri:Moto, and a
  third B-rep path beside the app's OCCT and occt-import. If PartCraft's solids replace the app's, OCCT (22 MB) and
  maybe occt-import (7.5 MB, IGES) could go; IGES would then be lost (PC reads no IGES: search found none).
- Delivery: iframe or tab on the same origin, as BimCraft is. The cc-partlink package waits in IndexedDB or a
  BroadcastChannel (`partlink/index.js`), so same origin is required. PartCraft asks for cross-origin isolation
  (`isolate: require-corp`); GitHub Pages cannot set COOP/COEP headers. How PartCraft behaves without isolation is
  not known (U): this is the first thing to test.
- Adapter surface: small. A hub manifest block `partcraft` (CAD capabilities: part, assembly, drawing, CAM, sheet
  metal, FEM-part, robot), an Open-in hand-off for `.step .stp .fcstd .sldprt`, and the Part links button in
  BimCraft's page (`data-part-url`), which today is absent from the vendored `index.html`.
- Licence fit (CLAUDE.md "Third-party libraries"): Apache, MIT, ISC, OFL, 0BSD, PSF-2.0, MPL-2.0 all fit. One to ask:
  h5wasm's "LicenseRef-NIST" (HDF5 / NIST terms) is not in the app's list. Kept as its own unchanged file it is
  probably permissive, but the owner must approve it by name (U until its text is read).
- Trademarks: an unmodified release may ship under its own name with LICENSE and NOTICE. Any change (the vendored
  BimCraft already shows "World BIM Platform" in place of BimCraft, e.g. `part-link-bim.js` head) means a new name
  and no CadCraft logo.

ModelCraft, as a browser edition: same delivery and trademark terms, no isolation flag, no Python. It overlaps the
app's own CAD tools almost one for one and adds sculpt/UV/animation the app does not need. Its unique value to this
app is small: dynamic components, loop cut, Sculpt. The overlap gate suggests one modeller, not two.

FreeCAD: no project browser build; Assembly needs OndselSolver (C++), OpenSCAD needs the external binary, CAM and Robot
are Python on Qt. Nothing of its new areas is reusable in the browser without a port. PartCraft already covers CAM,
assembly loops, robot export, sheet metal and part FEM in the browser. Verdict stays: no FreeCAD clone.

## 5. Counter-evidence searched

- "BimCraft already covers CAD parts": searched toolpath, urdf, sheet metal, OpenSCAD, joint loops, fillets in
  BimCraft: none outside steel and sprinkler tables (searches 4, 5). It does carry the shared `fem/tet10.js`, so part
  FEM would reuse a core BimCraft already ships; only the part UI is missing. Medium.
- "The app has a feature history": none found (search 2); `research-parametric-history.md` is a draft, not code. High.
- "PartCraft is built on OpenCASCADE like the app": false. Its shipped kernel is Manifold; exact solids are SMLib;
  OCCT is a legacy test path (`sheetmetal.js` head, `PROVENANCE.md`). So "same kernel, swap freely" does not hold:
  a part made in the app's OCCT solids would cross to PartCraft as a mesh or STEP, not as history. High.
- "OpenSCAD is covered somewhere": no `.scad` reader or writer in either clone (search 3). High.
- "PartCraft reads IGES": not found in its file list (`3dm`, `step`, `dwg`, `ifc`, `fcstd`, `sldprt`, `sc` only). Medium
  (file names, not function bodies).
- "The Part links button works today": the code is there, the edition page has no button (search 6). High.

## 6. Open questions (U) and owner decisions

Open (U):
1. PartCraft and ModelCraft browser-edition zip sizes (Releases API refused here).
2. Does PartCraft run without cross-origin isolation (Pages serves no COOP/COEP)? A service-worker shim may be
   needed. Test before any approval.
3. h5wasm's NIST licence text: not read.
4. How the Exact Solids add-on fetches SMLib "when first needed": from the edition folder or the network.
5. Whether the BimCraft edition can draw its Part links button from a host setting, or only from its own `ui.inc`.

Decisions this suggests, with recommendations:
1. **Mechanical parts and assemblies: PartCraft or the app's own OCCT solids?** Recommend: research a PartCraft
   browser edition under the overlap gate (one provider for "part" capabilities), because it brings what the app
   lacks and FreeCAD cannot give in a browser: feature history, parameters, a loop-closing assembly solver, GD&T
   drawings. Keep the app's OCCT solids until PartCraft is measured (size, isolation); then decide "use theirs,
   remove ours" for solids, assembly/joints.js and VIEWBASE, as for the building tools. Keep IGES (occt-import) either
   way, since PartCraft has no IGES.
2. **CAM, sheet metal, robot, part FEM:** they come with PartCraft at no extra adapter cost, but none serves BIM or
   site work directly. Recommend: do not wire them as the app's features; leave them inside PartCraft's own page.
3. **ModelCraft:** recommend not vendoring it. It repeats the app's push/pull, components, SketchUp import and file
   formats; one modeller is enough. If the owner prefers ModelCraft's push/pull to the app's, that is a separate
   "use theirs, remove ours" decision for `editing/push-pull.js`, `assets/blocks.js` and `io/sketchup-import.js`.
4. **OpenSCAD:** not available in the browser from any source read. Recommend: drop it, or accept PartCraft's
   CraftScript/Python scripting as the code-modelling path.
5. **The BIM-to-part link:** if PartCraft is approved, turn on BimCraft's existing Part links card first; it is the
   cheapest proof that the two editions work side by side on one origin.
6. **FreeCAD:** confirm "no clone". Every new FreeCAD area asked about is either in PartCraft (CAM, assembly solver,
   robot export, sheet metal, part FEM) or not browser-portable (OpenSCAD binary).
