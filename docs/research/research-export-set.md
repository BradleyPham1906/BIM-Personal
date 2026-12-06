# V347c: one export set

Date: 2026-12-06. The owner, on all eight getcadcraft apps: "a unified system architecture where everything talks,
understand, no colliding, run smoothly transition". `research-eight-apps.md` D4, step 3c of the unified layer: one export
set (PDF, DWG, DXF, IFC, BCF, XLSX, STEP) in one zip, each written by the app that owns it.

## 1. Question

- Each format was written in one place: our plan by the app's own Export panel, the rest inside each sister app's tab.
- Can one command write them all, each through the app that owns it, into one file to hand on?
- Can it say, before and after, which files could not be written and why?

## 2. Hypotheses (falsifiable)

- **H1.** Each sister app's export can be pressed from our page and its file caught without a download or dialog. This
  uses V345's catcher (`takeSave`, the host's `download`, `a[download]` clicks), with a control pressed in place of Save.
- **H2.** An app's question before its export (Detail's IFC schema) can be answered with the app's own default.
- **H3.** What an app needs before it can export (work in the project; Markup's issues) can be told beforehand.
- **H4.** A zip written by our own code (stored, CRC-32) is read by a standard reader.

## 3. Method

- **Reading each app's export, as text** (P, the vendored edition 0.12.1):
  - Takeoff: `act:export-xlsx`.
  - Detail: `export-ui.js` `exportIfc` and `pickIfcSchema`: asks IFC4 or IFC 4.3 in its own dialog (`.dc-dlg-foot
    button[data-key]`).
  - Markup: `field-ui.js` `exportBcf`, which lists the review records (`store.records`); with none it writes nothing.
  - Parts: `cmd:export-step`.
  - CAD: its Save is the DWG (V345).
- **The app's own writers:**
  - `markupCraftAppPlanPdf` (our plan as a PDF);
  - `bimBuildDXF`;
  - `bimExportDWG` (cc-dwg, CadCraft's library, V252);
  - `bimCraftAppIfcText` (the building as BimCraft wrote it, V334);
  - `bimOcctExportStep` (OpenCASCADE).
- **Unit test.** `tests/unit/export-set.test.mjs`. **Browser check.** `tests/e2e/bim_phase347c_export_set_check.mjs`. The
  check reads the zip with Python's `zipfile` (`testzip`) and checks each file's signature.

## 4. Who writes what

| File | By | How |
|---|---|---|
| PDF, our plan | the app | `markupCraftAppPlanPdf` |
| PDF, the marked-up sheets | Markup | its Save, or its kept document when its tab is not open |
| DWG, our plan | the app | cc-dwg (CadCraft's own library) |
| DWG, the drawing made in CAD | CAD | its Save, or its kept document |
| DXF, our plan | the app | `bimBuildDXF` |
| IFC, the building | BIM (BimCraft) | the IFC BimCraft wrote, kept in the project |
| IFC, the steel | Detail | its IFC export, IFC4 answered |
| BCF, the issues | Markup | its BCF export, when its review list has issues |
| XLSX, the estimate | Takeoff | its XLSX export |
| STEP, the part | Parts | its STEP AP242 export |
| STEP, our solids | the app | OpenCASCADE |

## 5. Results (measured here)

| Measure | Value |
|---|---|
| A project with work in Detail, Markup and Takeoff | 6 files in 20 s: our plan as PDF, DWG and DXF; Detail's IFC; Markup's sheet; Takeoff's XLSX |
| Left out, with why | CAD and Parts: no work in this project; the building: none drawn; our solids: none; BCF: no issues |
| Python `zipfile` | reads it, `testzip` clean; each file's signature what its name says |
| The tab on screen | shown again after the apps were opened in turn |
| V347c browser check | 10 of 10; `npm test` 579 |

## 6. Findings

- **H1 holds (high) for Takeoff and Detail.** Takeoff's XLSX and Detail's IFC were caught by the same catcher V345
  uses for their Saves.
  - Markup's BCF goes through the same `download` and is expected to hold. It was not run here with issues in the
    list (see Still open).
  - Parts' STEP was not run here (no part in the check).
- **H2 holds (high).** Detail's question is answered IFC4, its own export's label ("Export IFC4").
- **H3 holds (high).**
  - Each row says why it cannot be written, before (in the dialog) and after (in README.txt).
  - A sister app with no work in the project is not opened.
- **H4 holds (high).** Python's reader accepts the zip; the unit test checks CRC-32's check value and every header.

## 7. Alternatives

| Option | For | Against |
|---|---|---|
| Each app's own export, pressed and caught (chosen) | the owner's "each written by the app that owns it"; the apps' own checks | the apps are opened in turn, about 20 s |
| Our own writers for every format | fast | XLSX, BCF and Detail's IFC would be ours, not the apps'; two writers to keep |
| A zip library (JSZip, fflate) | compression | a library for 60 lines; the formats are compressed already (XLSX, BCF, DWG) or small |

## 8. Risks and limits

- **The apps open in turn.** A set with Takeoff, Detail and Markup work takes about 20 s, and their tabs are shown
  meanwhile.
- **Parts' STEP and Markup's BCF** were not exercised end to end here.
- **The catcher** relies on the shells' `takeSave` and `download` (V345's risk).

## 9. Still open

- Markup's BCF with issues in its review list, and Parts' STEP with a part, in a browser check.
- V348: a shared library store, if the Pages site passes 0.6 GB.

## 10. Prior art

- V345's catcher (`bimCraftDocCapture`).
- The app's Export panel (V121, V177, V252).

## 11. Second reader

The unit test re-derives the zip's structure from its bytes. The browser check reads the zip with an independent reader
(Python's `zipfile`) and checks each file's signature (`%PDF-`, `AC10`, `ISO-10303-21`, `PK`, `SECTION`).

## 12. References

- Each sister app's vendored edition 0.12.1 (P, read 2026-12-06):
  - DetailCraft's `export-ui.js` and `detailcraft.js` (`ask`);
  - MarkupCraft's `field-ui.js`, `act-ui.js` and `model.js`;
  - TakeoffCraft's and PartCraft's toolbars (`tools/craft_tools.py`'s index).
- PKWARE's APPNOTE.TXT (the zip format: local header, central directory, end record; stored method; UTF-8 flag, bit 11)
  (S, as known and re-checked by Python's reader here).
- The app's own code: `io/craft-docs.js`, `io/export-mappings.js`, `io/dwg-io.js`, `bim/bimcraft-app.js`,
  `solids/occt-tools.js`, `markup/markupcraft-app.js`.
