# V338: CadCraft as a block (the cad domain), and cc-dwg from CadCraft

Date: 2026-12-06. The owner: "all as recommended" on `research-v336-gaps.md`. Decision 2 makes CadCraft
(getcadcraft/cadcraft, Apache-2.0) the drawing block, with a refresh of the app's DWG library (cc-dwg) from it. The app's
own drafting stays until a round trip is proven. The owner, 2026-12-05, on the sister apps: "they must act like in the
same app not separate system that dont talk to each other".

## 1. Question

Can CadCraft's browser edition be held inside the app the way CivilCraft's is (V337)?

- It is pinned, loaded on demand and runs under the app's name, with nothing leaving the site.
- It is a tab of the app's ribbon, its tools CadCraft's own.
- The model's drawing goes to it and what is drawn there comes back, without doubling what was sent.

## 2. Hypotheses (falsifiable)

- **H1.** The edition runs from a sub-folder with plain headers and no request off the site.
- **H2.** CadCraft opens the app's own DXF (`io/export-mappings.js bimBuildDXF`) at its true size. Test: a 10 x 6
  rectangle measures 10 by 6 in CadCraft's drawing.
- **H3.** CadCraft's own DXF writer can be reached without a download (`window.cadcraft.exportSet.run('dxf')`), and the
  app's DXF import reads it.
- **H4.** What comes back can be limited to what is new or changed, whatever handles CadCraft writes.
- **H5.** Its licences are all on the owner's list.
- **H6.** CadCraft's `dwg/` is cc-dwg, newer on the write side, and the app's DWG open and save pass on it unchanged.

## 3. Method

- **Pinned zip.** `cadcraft-browser-edition-v0.12.1.zip`, tag `cadcraft-v0.12.1`, SHA-256 `c0767f4b...ae3d6b`, copied by
  `tools/cadcraft/copy_edition.py` (BimCraft's script with CadCraft's pins: English only, the app's name and look).
- **Reading its code.** `cadcraft.js` (`window.cadcraft`, the `?handoff=` path), `open-ui.js` (`openLocal`: a drawing
  open already keeps its tab), `save-ui.js` (`exportSet.run`), `doc.js` (`version`, `model`, `change`, `add`), its
  `index.html` toolbar (`.cc-tools`, `.cc-tool-group`, `.cc-tool-row`, `[data-cmd]`, `input[data-file]`).
- **Browser check.** `tests/e2e/bim_phase338_cadcraft_check.mjs` runs the round trip inside the built app.
- **DWG.** CadCraft's `dwg/` compared file by file with `vendor/cc-dwg/dwg/`; the bundle rebuilt by
  `tools/dwg/build_dwg.mjs`; `tests/unit/dwg-io.test.mjs` and `tests/e2e/bim_phase252_dwg_check.mjs` run on it.

## 4. Results (measured here)

| Measure | Value |
|---|---|
| Release zip | 104.9 MB; 460 MB unpacked, 5,447 files |
| Vendored, English only | 2,832 files, 70,416,089 bytes |
| New to the repository (not byte-identical to BimCraft's or CivilCraft's editions) | 22.6 MB, almost all `assets/apps/cadcraft` |
| Requests off the site | none |
| The app's 10 x 6 drawing in CadCraft | 2 entities, extents 0, 0 to 10, 6 |
| Bring back with nothing changed | nothing brought |
| A circle drawn, then a second | 1, then 2 entities back, the first bring replaced |
| CadCraft's toolbar on the ribbon | 10 groups, 304 tools, 55 with icons |
| cc-dwg files changed in CadCraft's copy | 11 of 36 (mostly the write side); `index.js` and `civil.js` only in BimCraft's |
| Bundle | 318,765 bytes (was 315,128) |
| V338 browser check | 20 of 20; Civil's V337 check still 21 of 21 |
| V252 DWG browser check on the new bundle | 12 of 12; `npm test` 529 |

## 5. Findings

- **H1 holds (high).** No request leaves the site; the hardware report (`cc-hw-share`) is off before the page loads.
- **H2 holds (high).** CadCraft opens the app's DXF through its own file input (`input[data-file]`), as a file dropped on it,
  at its true size. CadCraft's manifest also takes `handoff` (IndexedDB `cadcraft-handoff`), but that reloads the page;
  the file input keeps CadCraft's session and opens the drawing in a tab of its own when one is open.
- **H3 holds (high).** `exportSet.run('dxf')` gives R2000 DXF bytes and starts no download; the app's import reads them.
- **H4 holds (high).** Right after the drawing is opened, CadCraft's own DXF of it is the base: each entity's group codes,
  less its handle and owners (5, 330, 360), counted. A bring keeps only the entities not in the base. The same writer
  writes both, so numbers are written the same way. A polyline's vertices and an insert's attributes stay with their
  entity. Unit tested with renumbered handles, a moved line, a new circle and a copy of a sent line.
- **H5 holds.** `THIRD_PARTY.md`: MIT, Apache-2.0, ISC, BSD-3-Clause and OFL-1.1 (Bootstrap and its icons, CoolProp,
  laz-perf, Manifold, noble, PDF.js, Proj4js, RDKit, three.js, web-e57, fonts; earcut in two files). No GPL or LGPL.
- **H6 holds (high).** The 11 changed files are the same library, newer. The app's DWG read and write pass unchanged.

## 6. What was built

- **The mode.** `src/js/engine/cad/cadcraft-app.js`: CadCraft in a frame over the drawing area, the rail's CAD tab
  (hidden under the ribbon), the `CAD` command (aliases `CADMODE`, `CADCRAFT`, `DRAFTING`).
- **One app.** CAD is a tab of the ribbon after Civil, in the BIM mode's ribbon too (`HUB_CRAFTS`). The tab is
  CadCraft's own toolbar, read from its page each time; its own toolbar and the app's left panel give way on a computer.
  The mode's two moves (Send drawing, Bring back), Help and Settings sit at the tab row's end.
- **Models in step.** Opened, CAD gets our model when it changed and CAD has nothing of its own; otherwise the status says
  Send drawing opens it in a tab of its own. Left, what CAD drew or changed comes back in one Undo step, in place of what
  it brought before (`fromCad`).
- **The hub.** A new domain, `cad`, with 13 CadCraft lines (Open, Save, Plot, Line, Polyline, Circle, Move, Offset, Trim,
  Linear dimension, Leader, Insert block, New sheet); a cad tool run from anywhere opens the CAD tab first.
  `hub.js hubCraftApi` and `hubCraftPress` serve every sister app (Civil's hand-off uses them too), and `ribbon.js
  bimRibPrev` sends a sister app's tab back to the app's tab it came from, never to another mode.
- **cc-dwg.** `runtime/cc-dwg/cadcraft-v0.12.1/`, from `vendor/cc-dwg/dwg/` refreshed with CadCraft's files.
  `tools/dwg/build_dwg.mjs` now uses tools/thatopen's esbuild 0.28.2 (tools/ifc went with V334).
- **The upstream watch.** `tools/upstream_check.py` and `tools/upstream_update.py` take `cadcraft-edition`.

## 7. Alternatives

| Option | For | Against |
|---|---|---|
| The whole edition in a frame (chosen) | every tool as CadCraft ships it; the update is one script; the same as BIM and Civil | 22.6 MB new |
| The handoff (`?handoff=`) to open the drawing | CadCraft's documented way | reloads CadCraft, losing its session |
| Bring the whole drawing back | simple | doubles everything that was sent |
| Replace the app's drafting now | one drafting tool | decision 2 keeps it until a round trip is proven |

## 8. Risks

- **A renamed control or toolbar class.** The unit test checks every pressed `[data-cmd]` and the toolbar classes in the
  vendored page; the browser check catches the rest.
- **`window.cadcraft` and `exportSet`.** Not a published interface; a release that renames them breaks Bring back, and the
  browser check catches it.
- **Erasures.** An entity erased in CAD is not erased from our model (a bring adds and replaces only what CAD brought).
- **Web only.** As BIM and Civil: a `file://` page shows a link to the web version, and the app's own tools run.

## 9. Still open

- The app's drafting tools handed to CadCraft (as V337b did for Civil), once the owner sees the round trip work.
- Erasures in CAD carried back.

## 10. Prior art

The Civil mode (V337, `civil/civilcraft-app.js`) and the BIM mode (V309 to V323) are the pattern.

## 11. Second reader

The browser check re-measures H1 to H4 in the built app; the V252 DWG suite re-measures H6.

## 12. References

- getcadcraft/cadcraft release `cadcraft-v0.12.1` (P, read 2026-12-06): the zip; `index.html`;
  `assets/apps/cadcraft/0.12.1/` `cadcraft.js`, `open-ui.js`, `save-ui.js`, `doc.js`, `handoff.js`, `dwg/`; `LICENSE`,
  `THIRD_PARTY.md`, `TRADEMARKS.md`.
- AutoCAD DXF reference, group codes 0, 5, 330, 360 (P, as read for V56's export).
- `docs/research/research-v336-gaps.md` decision 2 and `research-v336-gaps/drafting-cadcraft.md` (row 3: cc-dwg).
