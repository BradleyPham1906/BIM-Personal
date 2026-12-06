# V341: TakeoffCraft as a block (the takeoff domain), the model's quantities linked

Date: 2026-12-06. The owner, on all eight getcadcraft apps: "a unified system architecture where everything talks,
understand, no colliding". `research-eight-apps.md` D1 puts TakeoffCraft (getcadcraft/takeoffcraft, Apache-2.0) first of
the four still to come, because it is the one that links to the building model.

## 1. Question

- Can TakeoffCraft's browser edition be a tab of the app's ribbon, as Civil, CAD and Parts are?
- Can the model's quantities reach it linked rather than copied: a changed model changing the same rows?

## 2. Hypotheses (falsifiable)

- **H1.** The edition runs from a sub-folder with plain headers and no request off the site.
- **H2.** TakeoffCraft takes another app's quantities through a published file format, without its user opening a file.
- **H3.** Sent again, the same keys update the same rows in place. The estimator's own work on those rows (rates) stays.
- **H4.** The app's walls, slabs, columns and doors give quantities TakeoffCraft's reader accepts: keys, units, counts.

## 3. Method

- **Pinned zip.** `takeoffcraft-browser-edition-v0.12.1.zip`, tag `takeoffcraft-v0.12.1`, SHA-256 `159015cd...7a6c`.
  It is copied by `tools/takeoffcraft/copy_edition.py` (BimCraft's script with TakeoffCraft's pins).
- **Reading its code.**
  - `takeoffcraft.js`: `window.takeoffcraft` (`importQuantities`, `quantities`, `openFiles`, `tool`).
  - `fixedqty.js`: the `cadcraft-quantities` format, `readQuantities` and `importQuantities`.
  - `project-ui.js`: `importQuantityFile`, one Undo step.
  - `units.js`: `UNITS_FOR.fixed`.
  - `tools-ui.js`: `setTool`, which needs a plan open and an item of the tool's kind.
  - Its `index.html` toolbar: `.tc-tools`, `.tc-tool-group`, `.tc-tool-row`, `data-act`, `data-tool`.
- **Unit test.** `tests/unit/takeoffcraft-app.test.mjs` checks a known model's quantities, and every key and unit
  against the vendored `units.js`.
- **Browser check.** `tests/e2e/bim_phase341_takeoffcraft_check.mjs`.

## 4. Results (measured here)

| Measure | Value |
|---|---|
| Vendored, English only | 906 files, 26,381,688 bytes; 3.8 MB new to the repository |
| Ready in Chromium | about 0.5 s after the tab is pressed |
| Requests off the site | none |
| Two walls (4 m and 2 m, 200 mm, 3 m high), a 5 x 4 m slab, a column, two doors | 8 rows: walls area 18 m², length 6 m, volume 3.6 m³; slab area 20 m², volume 4 m³; column 0.27 m³ and 1; doors 900 x 2100 mm: 2 |
| The 2 m wall made 3 m, the tab shown again | walls area 21 m², length 7 m; still 8 rows; a rate of 55 typed in TakeoffCraft kept |
| Shown again with nothing changed | nothing sent |
| TakeoffCraft's toolbar on the ribbon | 6 groups (File, Edit, View, Export, Scale, Takeoff), 47 tools, 41 with icons |
| V341 browser check | 17 of 17; Parts' V339 check still 17 of 17; `npm test` 541 |

## 5. Findings

- **H1 holds (high).**
- **H2 holds (high).** `window.takeoffcraft.importQuantities(json, name)` takes a `cadcraft-quantities` file, version 1,
  with `app`, `project` and items `{key, name, unit, qty, as?}`. TakeoffCraft's source calls this "another app's
  quantities file", and CivilCraft's earthwork already uses it.
- **H3 holds (high).** `fixedqty.js findImported` matches on app, project and key. A known key updates the quantity
  (and the name, for counts). Names, rates, waste and assemblies stay the estimator's.
- **H4 holds (high).**
  - **Keys.** Kind and size: `wall:200mm:area`, `door:900x2100`, and so on.
  - **Units.** TakeoffCraft's own: m, m², m³, EA.
  - **Counts.** Sent with `as: "count"`, so they become true count items.
  - **Volumes.** The solids' own, with openings cut.
  - **Areas.** A wall's area is its centreline length by its height. A slab's or roof's is its plan area, from the
    faces turned up.
- **A finding from the browser check.** TakeoffCraft turns its drawing tools on and off by itself, for example once a
  plan is open. The ribbon read the toolbar only on a click or a key in the frame, so Count stayed greyed after a plan
  opened. The mode now watches the toolbar (a MutationObserver on `.tc-tools`) and redraws the tab.

## 6. What was built

- **The mode.** `src/js/engine/takeoff/takeoffcraft-app.js` holds TakeoffCraft in a frame over the drawing area. It is
  the rail's Takeoff tab (hidden under the ribbon), opened by the `TAKEOFF` command (aliases `TAKEOFFMODE`,
  `TAKEOFFCRAFT`, `ESTIMATE`).
- **One app.** Takeoff is a ribbon tab after Parts (`HUB_CRAFTS`). The tab is TakeoffCraft's own toolbar, read from its
  page and redrawn when the toolbar changes. Send quantities, Help and Settings sit at the tab row's end.
- **Linked.** Each time the tab is shown, the model's quantities are sent again if they changed since the last send.
  There is nothing to bring back: TakeoffCraft does not change the model.
- **The hub.** A new domain, `takeoff`, with 14 TakeoffCraft lines across File, Measure, Count and Export.
- **The upstream watch.** It takes `takeoffcraft-edition`. Fixed in passing: PartCraft's copy script had its release
  address under `getpartcraft` (404); it is `getcadcraft`.

## 7. Alternatives

| Option | For | Against |
|---|---|---|
| Quantities file through `importQuantities` (chosen) | TakeoffCraft's own format and its in-place update; one Undo step there | the app chooses the grouping (kind and size), not the estimator |
| The building's IFC to TakeoffCraft's Model takeoff panel | every IFC element, picked in 3D | the app's own model is not IFC until exported; that suits the BIM mode's building (still open) |
| One row per element | the finest link | TakeoffCraft reads at most 500 items; an estimate prices kinds, not each wall |

## 8. Risks

- **`importQuantities` and `quantities`** are on `window.takeoffcraft`, not a documented interface. The unit test reads
  the vendored `units.js`; the browser check catches the rest.
- **Grouping.** Walls group by thickness, slabs by thickness, doors by size. A wall type with a name of its own is not a
  group yet.
- **Gross wall area.** Openings are not taken off the area; they are taken off the volume.

## 9. Still open

- The BIM mode's building (BimCraft) to TakeoffCraft's Model takeoff, by its IFC.
- Wall and slab types by name, once the app's types carry one.
- The link recorded in the project file (V345).

## 10. Prior art

- The Civil, CAD and Parts modes (V337 to V339).
- CivilCraft's own Earthwork › Send to TakeoffCraft, which writes the same file.

## 11. Second reader

The browser check re-measures H1 to H3 in the built app, through TakeoffCraft's own model state, not through our code's
view of it.

## 12. References

- getcadcraft/takeoffcraft release `takeoffcraft-v0.12.1` (P, read 2026-12-06): the zip; `index.html`; and from
  `assets/apps/takeoffcraft/0.12.1/`: `takeoffcraft.js`, `fixedqty.js`, `project-ui.js`, `units.js`, `tools-ui.js`,
  `files-ui.js` and `samples/kitchen-plan-sheet.pdf`. Also `LICENSE`, `THIRD_PARTY.md` and `TRADEMARKS.md`.
- `docs/research/research-eight-apps.md` (D1 to D4).
