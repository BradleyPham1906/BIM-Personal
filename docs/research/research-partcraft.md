# V339: PartCraft as a block (the parts domain)

Date: 2026-12-06. The owner: "all as recommended" on `research-v336-gaps.md`. Decision 8 makes PartCraft
(getcadcraft/partcraft, Apache-2.0) the block for parts and assemblies, third after CivilCraft and CadCraft. It comes
"after measuring its size and the isolation question", with h5wasm's licence approved by name. The app's OpenCASCADE
solids stay.

## 1. Question

Can PartCraft's browser edition be held inside the app the way CivilCraft's (V337) and CadCraft's (V338) are? Two
things decide it:

- **Isolation.** It asks for cross-origin isolation, which GitHub Pages cannot give.
- **Size.** It carries the heaviest libraries of the sister apps.

## 2. Hypotheses (falsifiable)

- **H1.** PartCraft runs without cross-origin isolation, served with plain headers. Test: `window.partcraft` ready,
  `crossOriginIsolated` false, no page error.
- **H2.** Vendored English-only, it adds under 40 MB that the other editions do not already have.
- **H3.** h5wasm's licence is permissive, so it can be approved by name.
- **H4.** The app's solids open in PartCraft at their true size and place, and its part comes back to the same place.
  Test: a 40 x 20 x 10 mm block.

## 3. Method

- **Pinned zip.** `partcraft-browser-edition-v0.12.1.zip`, tag `partcraft-v0.12.1`, SHA-256 `d3454a2b...b333b0`,
  copied by `tools/partcraft/copy_edition.py` (BimCraft's script with PartCraft's pins).
- **Reading its code.**
  - `partcraft.js`: `window.partcraft`, `exportBytes`, `commit`, `P`, `built`.
  - `pool.js`: the thread pool, used only when the page is isolated.
  - `files-ui.js`: an `.stl` goes to `importMesh`.
  - `drawing-export-ui.js`: `importMesh`, its dialog with units, up axis and the Open or Add to part choice.
  - `export.js`: `stlBinary`, Z up.
  - `meshimport.js`: STL carries no unit, mm by default.
  - `manifest.json`: `isolate: require-corp`.
- **Experiment.** PartCraft's page served plainly and opened in Chromium; an STL given to its file input.
- **Browser check.** `tests/e2e/bim_phase339_partcraft_check.mjs` runs the round trip inside the built app.

## 4. Results (measured here)

| Measure | Value |
|---|---|
| Release zip | 84.6 MB; 386 MB unpacked, 2,511 files |
| Vendored, English only | 1,715 files, 64,469,943 bytes |
| New to the repository (not byte-identical to the BIM, Civil or CAD editions) | 37.9 MB (CPython WASI, SMLib, h5wasm, Kiri:Moto, the part code) |
| Ready in Chromium, not isolated | 1.0 to 1.2 s; `crossOriginIsolated` false; no page error |
| Requests off the site | none |
| The 40 x 20 x 10 mm block in PartCraft | one `import` feature, 40 by 20 by 10 mm |
| A linear pattern added there, brought back | 24 triangles, from (1, 0, 2) to (1.1, 0.01, 2.02) m, in the block's place |
| PartCraft's toolbar on the ribbon | 7 groups, 219 tools, 146 with icons |
| V339 browser check | 17 of 17; `npm test` 535 |

## 5. Findings

- **H1 holds (high).** Not isolated, PartCraft runs its solvers on one thread (`pool.js isolated()` is false), with no
  page error. No service-worker shim is needed.
- **H2 holds, narrowly.** 37.9 MB new, under 40 MB. It is the largest of the three sister apps.
- **H3 holds.** h5wasm 0.10.3 combines two permissive texts: NIST's statement (use, copy, change and distribute; keep the
  notice; credit NIST; no warranty) and HDF5's BSD-style licence (keep the notice; no endorsement). Neither is copyleft or
  non-commercial. The owner's "all as recommended" approved it by name once measured. It is recorded in CLAUDE.md's
  licence list and in MANIFEST.json, and its licence ships in its folder.
- **H4 holds (high).**
  - **Sending.** The selected solids go as one binary STL in PartCraft's own STL axes: our metres with Y up, (x, y, z),
    become its millimetres with Z up, (x, -z, y), as its `export.js zUp` does. PartCraft's mesh dialog is answered with
    its defaults (mm, Z up). The block opens at 40 by 20 by 10 mm.
  - **Bringing back.** `exportBytes('stl')` turns into our mesh, welded, in the block's place. Neither way loses an axis
    or a unit.

## 6. What was built

- **The mode.** `src/js/engine/parts/partcraft-app.js` holds PartCraft in a frame over the drawing area. It is the
  rail's Parts tab (hidden under the ribbon), opened by the `PARTS` command (aliases `PARTMODE`, `PARTCRAFT`,
  `PARTDESIGN`).
- **One app.** Parts is a ribbon tab after CAD, in the BIM mode's ribbon too (`HUB_CRAFTS`). The tab shows PartCraft's
  own toolbar, read from its page each time. The mode's two moves, Send part and Bring back, are on the tab row with
  Help and Settings.
- **Models in step.**
  - **On open.** Parts gets the selected solids when the selection changed and PartCraft has no part. Sending more
    solids adds them to the part, which PartCraft's own Add to part does.
  - **On leave.** A part that changed comes back in one Undo step, in place of the solids sent and of what it brought
    before (`fromPart`).
  - **No needless bring.** A part that is only what was sent is not brought back.
- **The hub.** A new domain, `parts`, has 15 PartCraft lines across File, Sketch, Features, Drawing and Assembly.
  `hubCraftApi` serves it as it serves Civil and CAD.
- **The upstream watch.** `tools/upstream_check.py` and `tools/upstream_update.py` take `partcraft-edition`.

## 7. Alternatives

| Option | For | Against |
|---|---|---|
| The whole edition in a frame, not isolated (chosen) | every tool as PartCraft ships it; no server headers | 37.9 MB new; solvers on one thread |
| A service worker adding COOP/COEP | multi-threaded solvers | a worker over the whole site, against the app's own loading; not needed to run |
| STEP both ways | exact faces | PartCraft writes exact STEP only with its SMLib kernel; the app's solids are meshes here |
| Bring the part as an editable OCCT solid | edits in the app | the kernels differ (decision 8: parts cross as meshes or STEP) |

## 8. Risks

- **The mesh dialog.** Its markup (`[data-mesh-import]`, `[data-mesh-closed]`, `.pc-btn.is-primary`) is not a published
  interface. A release that changes it stops Send part, and the browser check catches it.
- **Open solids.** PartCraft takes closed meshes only. The status says so, and nothing is changed.
- **Single thread.** Big assemblies solve slower than on an isolated page.
- **Web only.** As the other modes: a `file://` page shows a link to the web version.

## 9. Still open

- Handing the app's overlapping tools to PartCraft (sketch solver, joints, VIEWBASE), once the owner sees the round trip.
- Exact STEP both ways, once PartCraft's SMLib kernel is measured in the frame.

## 10. Prior art

The Civil and CAD modes (V337, V338) and the BIM mode (V309 to V323).

## 11. Second reader

The browser check re-measures H1 and H4 in the built app, independent of the experiment's page.

## 12. References

- getcadcraft/partcraft release `partcraft-v0.12.1` (P, read 2026-12-06):
  - the zip and its `index.html`;
  - from `assets/apps/partcraft/0.12.1/`: `partcraft.js`, `pool.js`, `files-ui.js`, `drawing-export-ui.js`,
    `export.js`, `meshimport.js`, `part.js` and `manifest.json`;
  - `LICENSE`, `THIRD_PARTY.md` (h5wasm's NIST statement and HDF5's licence) and `TRADEMARKS.md`.
- `docs/research/research-v336-gaps.md` decision 8 and `research-v336-gaps/cad3d-partcraft-freecad.md`.
