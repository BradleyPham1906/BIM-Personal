# V363 work orders: field reports with the live model

Spec: `SPEC.md` in this folder. Research: `docs/research/research-field-report.md`.
The owner, 2026-12-24: "As recommended". So Claude built every task below on its branch, in order; the gate was not
used. Closed 2026-12-24, every task `[x]`.

## [x] C-01 [Claude] H5 and the fixture

- `tests/fixtures/ifc/v363_frame.ifc` (a 2 by 1 bay steel frame with analysis settings) from
  `docs/research/experiments/field-report/frame-ifc.mjs`; BimCraft's chain run on it headless (`frame-chain.mjs`).
- H5 measured: GlobalIds kept 13 of 13 through BIM and back (`h5-globalids.mjs`), 12 of 12 through BimCraft's editor
  and Save (`h5-editor.mjs`). Recorded in the research note, part 2.

## [x] C-02 [Claude] The record and the merge (`field/fr-model.js`)

- Items, days and their rows, site edits, stored results; `frSet`; cleaning; the merge by ids with its conflicts; the
  CSV, its text kept from running as a formula. Test: `tests/unit/field-report.test.mjs`.

## [x] C-03 [Claude] BCF written and read; the zip reader (`field/fr-bcf.js`, `field/fr-zip.js`)

- BCF 2.1 with the sidecar; 2.1 and 3.0 read; the camera both ways (IFC is the app's x, -z, y). Test: the same file.

## [x] C-04 [Claude] Pins on the model (`field/fr-pins.js`, `map/terrain-3d.js`)

- A tap places the pin on the element picked; drawn over the model; a tap on a pin opens its item; the snapshot.

## [x] C-05 [Claude] The structure on site (`field/fr-struct.js`)

- BimCraft's chain in a module worker by address (as `wind-panel.js` does); site loads as their own case at 1.0 in
  every combination, supports at the pin; second order a combination at a time; the results kept per GlobalId.

## [x] C-06 [Claude] The panel, the daily report, send and receive

- `field/fr-panel.js`, `field/fr-day.js`, `field/fr-share.js`; the project record and file; the command, the ribbon
  (Site), its icon; BCF routed to the Field report or Markup; the styles. Test: `tests/unit/file-route.test.mjs`.

## [x] C-07 [Claude] The browser check

- `tests/e2e/bim_phase363_field_report_check.mjs`: 59 of 59, 2026-12-24. A pin placed on Beam B1 by a tap (3.002,
  3.501, 0.003); the item's fields, SNBI element 107 and its condition states, a comment, a 3000 by 2000 photo kept at
  2048 by 1365; the structure worked out in the browser in 0.3 s (B1 at 0.608), again with a 40 kN site load (0.965,
  marked "site edit, not checked"), second order with its progress, Stop; the daily report, Undo, the CSV; the BCF
  file's parts; a teammate on a tablet receives it, both change the title, and the merge keeps the later and lists the
  other; a BCF 3.0 topic from another tool lands on Column C1's centre; the project file carries the report and its
  photos to a fresh browser; a phone's panel fits, and a finger places a pin; no page errors.
- Built beyond the spec, found by the browser check:
  - The panel stood centred over the model, covering where a pin is tapped and the pins: it now stands at the right
    of a wide screen, shrinks to one line while a pin is placed, and has Hide.
  - A file chosen while the panel was drawn again arrived on the input the redraw replaced, and was dropped without a
    word (a received report; on an iPad, a photo, whose picker stays open for seconds): each file input has its own
    listener and the id of the item or day it was chosen for.
  - A comment, site load or temperature not yet added was wiped by a redraw: kept, with the caret; the structure's
    progress waits while a field is being typed in.
  - Undo restored the report before the revision moved, so the panel showed the old one: it also redraws when the
    record is replaced.
  - The rest of a tap that places or opens a pin went on to the model; it stops there until the next gesture.
  - Photos: several at once, one after another; the library or the camera, not the camera only.

Still to try on a real device: the share sheet and the Home Screen on the owner's iPad, a large frame's solve time
there, and a pin placed by a finger on the iPad itself.
