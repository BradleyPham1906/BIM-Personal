# V342: MarkupCraft as a block (the markup domain), our plan sent for review

Date: 2026-12-06. The owner, on all eight getcadcraft apps: "a unified system architecture where everything talks,
understand, no colliding". `research-eight-apps.md` D1 puts MarkupCraft (getcadcraft/markupcraft, Apache-2.0) second of
the four; D2 keeps its OCR data to English.

## 1. Question

- Can MarkupCraft's browser edition be a tab of the app's ribbon, as Civil, CAD, Parts and Takeoff are?
- Can our plan reach it for review without its user saving and opening a file?
- Can its OCR data be cut to English and the edition still work?

## 2. Hypotheses (falsifiable)

- **H1.** The edition runs from a sub-folder with plain headers and no request off the site.
- **H2.** MarkupCraft opens a PDF handed to it in code, through its own open, as a sheet with its own name.
- **H3.** A second sending is a second sheet, beside the first, so MarkupCraft's Compare can set them side by side.
- **H4.** With only `eng.traineddata.gz` copied, English OCR still finds its data, and the edition loads with no error.

## 3. Method

- **Pinned zip.** `markupcraft-browser-edition-v0.12.1.zip`, tag `markupcraft-v0.12.1`, SHA-256 `c766ce9c...e00b`.
  It is copied by `tools/markupcraft/copy_edition.py`: BimCraft's script with MarkupCraft's pins, and a filter that leaves
  out every tessdata language but those in `OCR_KEEP` (`eng`).
- **Reading its code.**
  - `markupcraft.js`: `window.markupcraft` (`openFiles`, `files`, `sheets`, `store`, `tool`, `exportSet`).
  - `files-ui.js`: `openFiles(list)`, which takes PDFs and project bundles and refuses the rest.
  - `ocr.js` and `ocr-ui.js`: `OCR_LANGS`, `defaultLangs(locale)`: English plus the interface's language.
  - Its `index.html` toolbar: `.mc-tools`, `.mc-tool-group` (File, Edit, Select, Draw, Revise, Annotate, Measure),
    `.mc-tool-row`, `button.mc-tool` with `data-act` or `data-tool`.
- **The plan as a PDF.** The app's own PDF export: `bimWithPlotPass`, `bimGetCanvasRGB`, `bimBuildSimplePdf`
  (`annotation/annotation-pick.js`), one page, the plotted drawing area as its image.
- **Unit test.** `tests/unit/markupcraft-app.test.mjs`.
- **Browser check.** `tests/e2e/bim_phase342_markupcraft_check.mjs`.

## 4. Results (measured here)

| Measure | Value |
|---|---|
| Vendored, English only | 790 files, 34,799,673 bytes (61.3 MB with every OCR language) |
| OCR data kept | `eng.traineddata.gz` only (20 languages left out) |
| Ready in Chromium | about 0.5 s after the tab is pressed |
| Requests off the site | none |
| First open, our model on the drawing area | one sheet, `<project>-plan-<date>-<time>.pdf`, opened by itself |
| Shown again with a sheet open | nothing sent |
| Send sheet after the model changed | a second sheet beside the first, both named by their time |
| MarkupCraft's toolbar on the ribbon | 7 groups, 61 tools, 47 with icons |
| Measure from the hub on a sheet with no scale | MarkupCraft asks for the scale first (Calibrate) |
| V342 browser check | 16 of 16; Takeoff's V341 check still 17 of 17; `npm test` 547 |

## 5. Findings

- **H1 holds (high).**
- **H2 holds (high).** `window.markupcraft.openFiles([file])` is the same path as its Open button and its sample file.
  The file must be a `File` of the frame's own window, with a `.pdf` name or the PDF type.
- **H3 holds (high).** Each sending is a file of its own in MarkupCraft's set. The name carries the time to the second,
  so two sendings never share a name.
- **H4 holds (high).** English is served (200); no other language is in the copy. The OCR language follows the
  interface's language, which is English in this copy.
- **A finding from the browser check.** MarkupCraft's Measure asks for a scale before it measures: on a new sheet the hub's
  Measure starts Calibrate. That is MarkupCraft's own rule, kept.

## 6. What was built

- **The mode.** `src/js/engine/markup/markupcraft-app.js` holds MarkupCraft in a frame over the drawing area. It is the
  rail's Markup tab (hidden under the ribbon), opened by the `MARKUP` command (aliases `MARKUPMODE`, `MARKUPCRAFT`,
  `REVIEWPDF`).
- **One app.** Markup is a ribbon tab after Takeoff (`HUB_CRAFTS`). The tab is MarkupCraft's own toolbar, read from its
  page and redrawn when the toolbar changes (a MutationObserver on `.mc-tools`, as V341 found was needed). Send sheet,
  Help and Settings sit at the tab row's end.
- **Our plan for review.** The first time the tab is shown with nothing open there, our plan goes in by itself. Send
  sheet sends the plan as it is now, a new sheet to compare with the earlier ones. There is nothing to bring back:
  markups are on the sheet, not in the model.
- **The hub.** A new domain, `markup`, with 13 MarkupCraft lines across File, Revise, Annotate and Measure.
- **The upstream watch.** It takes `markupcraft-edition`.

## 7. Alternatives

| Option | For | Against |
|---|---|---|
| The plan as a one-page PDF through `openFiles` (chosen) | MarkupCraft's own open; any review tool reads it | an image, not vectors: MarkupCraft's text search and snapping to lines do not see it |
| The app's sheets (layouts) as a multi-page PDF | every sheet at once | the app's sheet export is not a PDF yet; to follow with V347's one export set |
| A project bundle (`.ccbundle`) | MarkupCraft opens it as its layout sheets | written by BimCraft and CadCraft, not by the app's own model |
| All 21 OCR languages | OCR in any language | 28.5 MB more; the owner chose English (D2) |

## 8. Risks

- **`openFiles`, `files`, `sheets` and `store`** are on `window.markupcraft`, not a documented interface. The browser check
  reads them through MarkupCraft's own state.
- **OCR languages.** MarkupCraft's OCR dialog still lists the other languages; choosing one fails to load its data. The
  default (English) works. Adding a language is one entry in `OCR_KEEP` and a re-copy.
- **Sheet size.** The PDF holds the drawing area's pixels uncompressed, as the app's PDF export does: a large screen
  makes a sheet of several MB.

## 9. Still open

- The app's layout sheets as vector PDFs (V347, one export set).
- Markups kept with the project file (V345).
- MarkupCraft's BCF issues linked to the model's elements.

## 10. Prior art

- The Civil, CAD, Parts and Takeoff modes (V337 to V341).
- The app's own PDF export (V121), whose plot pass and page builder the sheet reuses.

## 11. Second reader

The browser check re-measures H1 to H4 in the built app, through MarkupCraft's own state (`files`, `sheets`, `tool`) and
the served files, not through our code's view of them.

## 12. References

- getcadcraft/markupcraft release `markupcraft-v0.12.1` (P, read 2026-12-06): the zip; `index.html`; and from
  `assets/apps/markupcraft/0.12.1/`: `markupcraft.js`, `files-ui.js`, `ocr.js`, `ocr-ui.js`, `tools-ui.js`.
  Also `assets/vendor/tessdata/4.1.0/SOURCE.txt`, `LICENSE`, `THIRD_PARTY.md` and `TRADEMARKS.md`.
- `docs/research/research-eight-apps.md` (D1 to D4).
