# V363 spec: field reports with the live model

Research: `docs/research/research-field-report.md` (parts 4 to 9; its experiments in
`docs/research/experiments/field-report/`; its second reader in 3.1). The owner's decisions D1 to D11 (research part 11)
were answered on 2026-12-24: all as recommended ("As recommended"), and the phase built at once by Claude, as V351 and
V362 were; the gate was not used. Written by Claude, 2026-12-24, after the build: `TASKS.md` says what was built.

## 1. The decisions (the owner, 2026-12-24: all as recommended)

- **D1** A report leaves the iPad only as a file the person sends: the share sheet with the file (made before the tap,
  since WebKit lets `share()` run only within 5 seconds of it), downloaded where there is no share sheet. No server.
- **D2** The file is a BCF 2.1 zip with a JSON sidecar (`field-report.json`), written by the app itself: the angle
  converted to 2.1's horizontal one and kept within 45 to 60 degrees, the exact camera in the sidecar; snapshots as PNG,
  photos as documents. It reads BCF 2.1 and 3.0, from this app or another tool.
- **D3** A teammate's report is merged by random ids: comments and photos only added, the later change winning field by
  field, a change made without seeing the other listed for the person. No library.
- **D4** No team server in V363.
- **D5** The report is the app's own record (`A3D.freport`), saved with the project and in this browser.
- **D6** A pin is kept by the element's IFC GlobalId and its offset from the element's centre, the world point as a
  fallback, the camera, the model's revision; in BCF, the selected element and a line whose start and end are the pin.
- **D7** The structure on site: the stored results, and a first-order solve again in a worker when a load or a support
  is changed on site, marked "site edit, not checked"; second order only on request, a combination at a time with its
  progress; Stop. The results open from the member's pin and come forward with a condition state 4 entry. No size limit
  is enforced until one is measured on the owner's iPad.
- **D8** The results as numbers, and a mark above 1.0.
- **D9** The daily report: date, author, weather with timed temperatures, crews, equipment, work and where (by a pin or
  by station and offset), delays, safety, visitors, inspections, photos, signature; for bridges, SNBI element numbers
  and condition states 1 to 4; a CSV export for the agency's own system (PennDOT's), not replacing it.
- **D10** Photos scaled to 2048 px on the longest side, JPEG.
- **D11** The app suggests adding it to the Home Screen and asks for persistent storage, with the warning that a Safari
  tab's reports do not carry over to the Home Screen app; no camera overlay.

## 2. What it does for the user

- **Site, Field report** (command `FIELDREPORT`, aliases `FREPORT`, `DAILYREPORT`, `PUNCHLIST`, `SITEISSUES`): a panel
  with four pages: Items, Daily report, Structure, Send and receive. On a screen 900 px or wider it stands at the right,
  so the model and its pins stay in view; while a pin is placed it shrinks to one line (Cancel or Escape ends it); Hide
  shrinks it on purpose (a phone), and a tap on a pin opens the item and the panel again.
- **Items:** Add a pin, then tap the model: the item is pinned to the element (by its GlobalId) with the view and a
  snapshot. Title, kind (Issue, Observation, Inspection, Safety), status (Open, In progress, Resolved, Closed),
  priority, assigned to, due date, description; the bridge element (an SNBI number from the list, or another) with its
  four condition states and unit; photos (several at once; the library or the camera); comments. Pins are drawn over
  the model, coloured by status and numbered as the list is; "Show its view" goes back to the view a pin was placed
  from. A pin on a member shows the member's stored result.
- **Daily report:** one per author and day, with the fields of D9; a work entry can take its place and station from a
  pin; Sign; "Export for the agency (CSV)".
- **Structure:** "Work out the structure" runs BimCraft's own analysis chain in a worker on the project's building IFC
  and the analysis settings it carries; "Second order"; Stop. The results are kept per element (utilisation and the
  check that governs, the largest moments, shear, axial force, the deflection), with the model's revision and a hash
  of its IFC, so a result never shows as current for another version of the model. A site load (kN at the pin, or kN/m
  along the member, downward) or a support (pinned or fixed) is added from an item's pin; with any, the results are
  marked "site edit, not checked".
- **Send and receive:** the Home Screen hint, the storage asked to be kept, Send (the share sheet) and Download, the file
  made before either is pressed; Receive (any BCF file), merged by ids, with the last merge's conflicts listed; the
  items as CSV.
- A BCF file opened from the app's Open now offers the Field report beside Markup. The project file carries the report
  and its photos.

## 3. The record

`A3D.freport = {v:1, pid, items, days, edits, struct, merge}`. Every item, day, row and site edit has an `id` (UUID 4),
`c` (made, UTC), `by`, and `f`: for each field changed, `{t, by, b}`: when, by whom, and when the value it replaced was
set. Merging two copies: for each field the later `t` wins (ties by `by`, then by value); the other value is listed as a
conflict when it was set after the winner's `b`, that is, without seeing the winner's value. Comments and photos are only
added. A delete is a field (`del`), so it merges like the others. The stored results go to the later run.

## 4. Files

- `src/js/engine/field/fr-model.js` (new, pure): the record, its fields, cleaning, `frSet`, the merge, the CSV.
- `src/js/engine/field/fr-bcf.js` (new, pure): a tolerant XML reader (no document types), the camera both ways, BCF 2.1
  written (version, project, markup, viewpoint, snapshot, photos, sidecar) and 2.1 or 3.0 read.
- `src/js/engine/field/fr-zip.js` (new): the zip reader (stored and deflated; CRC checked; ZIP64 and encryption refused;
  limits of 5000 entries, 64 MB an entry, 256 MB in all).
- `src/js/engine/field/fr-struct.js` (new): the worker and the Structure page.
- `src/js/engine/field/fr-pins.js` (new): pins placed, drawn, tapped; the snapshot; station and offset.
- `src/js/engine/field/fr-panel.js`, `fr-day.js`, `fr-share.js` (new): the panel, the daily report, send and receive.
- `src/js/engine/testing/hooks-field.js` (new): `window.__a3dFieldReport` for the browser check.
- Changed: the project record (`core/objects-save.js`, `core/state.js`, `drawing/plan-mode-sketch.js`); the project
  file's images (`io/project-file.js`); BCF to the Field report or Markup (`io/file-route.js`); the command, the ribbon,
  its handler and icon (`shell/shell.js`, `commands/command-map.js`, `ui/discipline-tabs.js`, `ui/dock-tooltips.js`,
  `ui/touch-input.js`); pins drawn and the panel kept current (`map/terrain-3d.js`); `css/workspace/components.css`;
  `src/index.html`. `io/export-set.js` and `sheets/board-images.js` export what the field files use.

## 5. Tests

- `tests/unit/field-report.test.mjs`: 14 cases (ids and fields, the merge and its conflicts, cleaning, photo sizes, the
  CSV, the XML reader, the camera both ways, BCF written, zipped, unzipped and read back, BCF 3.0, the zip reader).
- `tests/unit/file-route.test.mjs`: a BCF file goes to Markup or the Field report.
- `tests/e2e/bim_phase363_field_report_check.mjs`: the browser check, 59 cases, on `tests/fixtures/ifc/v363_frame.ifc`.

## 6. Not in V363, or still to confirm

- On the owner's iPad: the share sheet, Safari's storage, the solve time and memory for a large frame (D7's limit).
- A member moved in BimCraft keeps its GlobalId: not tried, since BimCraft's Move does not take I-section members (H5).
- Whether other BCF tools draw a line of no length as a point (the standard says it may).
- BimCraft's own BCF writer labels a vertical angle as 2.1's horizontal one: a fault in BimCraft, to be reported
  upstream, not patched here.
- A team server (D4) and a camera overlay (D11).
