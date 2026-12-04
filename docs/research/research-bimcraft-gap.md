# BimCraft: Revit-style design on its authoring core, copied unchanged

Research and integration, 2026-11-28 (V308). Levels as in `research-protocol.md`. The owner: "we need to update to
bridge the gap for BIM design features like revit. Check BIMCraft repo also" and, on how, "copy their code ... reuse the
codes, dont write new stuff". The evidence is in four parts and two experiments:

| Part | What it covers | File |
|---|---|---|
| Walls and openings | joins (L, T, X), layered types, location lines, doors and windows by type, curtain walls, against the app's walls | `research-bimcraft-gap/walls-openings.md` |
| Views and drawings | plan cut and view range, poche, door swings, elevations and sections from the model, sheets, against the app's plan (the 3D camera looking down) | `research-bimcraft-gap/views-drawings.md` |
| Families and data | families with parameters and formulas, schedules, phases, design options, against the app's types and schedules | `research-bimcraft-gap/families-data.md` |
| Architecture | how BimCraft stores its model (IFC itself, one writer with an undo journal), its module graph, self-containment, licence and trademarks, tests and churn; the integration plan | `research-bimcraft-gap/architecture.md` |
| e05 | BimCraft's own test house built through the copied core in this app's runtime: 11 of 11 of their hand-worked checks, http and file:// | `experiments/bimcraft/e05/` |
| Browser check | DESIGN driven by clicks on BimCraft's plan view: 17 of 17, http and file:// | `tests/e2e/bim_phase308_design_check.mjs` |
| e06 | BimCraft's whole browser edition, unchanged, in a frame on this app's origin, handed an IFC by its own protocol | `experiments/bimcraft/e06/` |
| Browser check (V309) | BIMCRAFT: walls drawn in BimCraft brought into the model, the model sent back as IFC: 14 of 14 (http), 3 of 3 (file://) | `tests/e2e/bim_phase309_bimcraft_check.mjs` |

## 1. Findings

- The app's floor plan is the 3D renderer looking down: no cut plane, no view range, no door swing; its doors and windows
  are holes with a marker, without type or leaf; its walls have one thickness and do not join (views-drawings.md 1,
  families-data.md, walls-openings.md). That is the gap with Revit's design core.
- BimCraft (Apache-2.0, our IFC engine's source) is a BIM authoring app whose core does exactly that: compound walls by
  type that join at L, T and X; doors and windows by type with plan symbols; floors, ceilings and roofs by room; rooms with
  numbers and areas; curtain walls; levels and grids; families with formulas; phases; and the drawing set (plans, four
  elevations, sections, schedules on sheets with title blocks, PDF, and the plan as DWG and DXF). Its model is IFC itself,
  written through one writer whose journal gives one undo step per action (architecture.md 1-2).
- The core has no DOM in its model path and runs headless in BimCraft's own Node tests (architecture.md 3); the four
  part notes recommended porting methods, before the owner's decision to copy. e05 settles it: copied unchanged and
  bundled, it runs in this app's runtime and passes their own checks.

## 2. The decision and what was built

The owner chose option A, copy unchanged (2026-11-28). Built:

- `vendor/bimcraft/`: 181 files of BimCraft @ 79b603f6 (the 35 roots of `tools/bimcraft/roots.mjs` and all they import,
  with their English wording `lang/en.json`), byte-identical (`copy_upstream.mjs --check`), with LICENSE, NOTICE,
  PROVENANCE, TRADEMARKS and THIRD_PARTY.
- `runtime/bimcraft/79b603f6/bim-craft.min.js`: one classic script (global BIMCRAFT, 1.78 MB, 554 KB compressed),
  pinned in `runtime/MANIFEST.json`, loaded only by DESIGN. Left out: manifold-3d (the app's own is handed over, over
  http), and `tin.js` with delaunator and robust-predicates (the Unlicense is not in the library rule's list); English
  strings cut to the 3,926 of 12,997 whose key families the copied code names.
- DESIGN (`bim/bimcraft-design.js`, `css/workspace/design.css`): the building starts on the app's levels; Wall (by
  type, joined), Door and Window (by type, on a click on a wall), Floor, Ceiling, Roof (on a click in a room), Section
  line; BimCraft's own live plan view (PlanView, its scene from planSceneOf: cut walls in layers, door swings, window
  symbols, rooms with areas); lists of walls, doors, windows and rooms; Undo and Redo (BimCraft's journal); Plan PDF;
  Drawing set PDF; Save IFC; Send to model, through the app's IFC import (GlobalIds, storeys, property sets kept; a second
  send replaces the first).

## 3. Edges and risks

- Two models: the design lives in BimCraft's IFC model; Send brings a copy into the app's model, locked (Make editable
  works for walls and slabs). Changes made in the app are not sent back (architecture.md, the plan).
- From file:// the browser refuses Manifold's WebAssembly, so openings are not cut in 3D meshes there; the plan, the
  drawings and the send do not need them (e05, the browser check).
- Upstream releases about weekly; the pin moves only with e05 and the browser check re-run (architecture.md 6).
- The design session is not yet saved with the project file (it is saved as IFC, and its result is sent to the model).

## 4. What is next (in this pull request or after)

Keep the design in the project file and reopen it; Open IFC into DESIGN; curtain walls, stairs and families in the panel
(the code is in the bundle: model-curtain, stair-family, family-model); grids; phases; the plan in the app's sheets.

## 5. Everything: BimCraft's whole browser edition (V309)

The owner, after DESIGN: "no i want everything and dont want you to skip things like that. i want all those files".
DESIGN carries 181 of the 1,589 files of BimCraft's app; what it leaves out (curtain walls, stairs, families, phases,
grids, sheets, schedules, clash, energy, the add-ons and the rest) is most of BimCraft. Copying all of it into the
engine's ES5 closure is not possible as it stands: it is ES modules with import maps, workers and WebAssembly, written
against its own shell (host.js, i18n, the settings dialog).

- e06 (`experiments/bimcraft/e06/`): BimCraft's own release, the browser edition 0.11.0, unchanged, served on this
  app's origin beside it and opened in a frame, handed an IFC by BimCraft's own protocol (handoff.js: IndexedDB
  "cadcraft-handoff", then `?handoff=<id>`). It loaded in 6.2 s, no failed request, no page error, and said "Opened
  from-our-app.ifc, sent from bim-personal." (P, measured here).
- The release is 4,905 files, 431 MB unpacked: help in 76 languages 242 MB, app wording 79 MB, add-ons 33 MB, libraries
  42 MB. The owner's choices (2026-11-28): everything with English help and wording (2,275 files, 73 MB); the OFL-1.1,
  Unlicense and PSF-2.0 libraries in it allowed; web only (a file:// page cannot load ES modules).
- Built: `tools/bimcraft/copy_edition.py` copies the zip (pinned by SHA-256) byte for byte but for the other languages,
  and edits `index.html` twice so it asks for none of them (its language list; its offline list). `FILES.json` pins every
  file; `tools/check_runtime.py` checks the folder through it. BIMCRAFT (`bim/bimcraft-app.js`), a mode of the left rail beside Analyze, opens the
  edition in a frame: Send our model (the model as IFC through IfcOpenShell, handed by BimCraft's protocol), Bring into our model
  (BimCraft's own Save as IFC, caught as it downloads, through the app's IFC import, a second bring replacing the
  first), Close keeping BimCraft's session. The app's offline worker leaves the folder to BimCraft's own "Save for
  offline".
- Found by the browser check and settled: BimCraft posts an anonymous hardware report to getcadcraft.com once a month,
  on by default in a browser (compute/report.js). BIMCRAFT starts it off through BimCraft's own setting (cc-hw-share),
  which the person can turn on; the check asserts no request leaves the app's site.
- Edges: two models, joined by IFC both ways (what our model cannot write, IfcOpenShell skips and the console lists);
  Bring needs a change in BimCraft (its Save is off without one); upstream moves weekly, and a new edition is a new folder
  through the same script with the browser check re-run.

### 5.1 Made the app's own (V310)

The owner, 2026-11-29, after using the mode: it "felt like autodesk forma and revit and autocad in the same app", but
"i don't like seeing BIMcraft stuff in the BIM mode". BimCraft's TRADEMARKS.md (read 2026-11-29, P): the code may be
changed and shared under Apache-2.0; a changed copy that is shared takes a name of its own and loses the CadCraft logo;
"based on CadCraft" may be said truthfully. So the copy is rebranded by the copy script, its look is the app's
(brand.css on BimCraft's own tokens), and the app's slim bar replaces BimCraft's. Measured: no BimCraft or CadCraft in
any visible text or title of the mode (the browser check); 643 of 2,274 files renamed; no code compares those names (a
search of every string test and regular expression, 2026-11-29), so the rename changes words, not behaviour.
Open: the help still links getcadcraft.com pages; features that need BimCraft's site (the add-on store, accounts,
Studio) remain in the menus.

## 6. References

BimCraft @ 79b603f6683f2f000b9e8346c1fc92cf466ab01d, https://github.com/getcadcraft/bimcraft, read and copied
2026-11-28 (P). BimCraft's browser edition 0.11.0, the release bimcraft-v0.11.0's zip, run and copied 2026-11-28 (P). The four part notes list every file and line read.
