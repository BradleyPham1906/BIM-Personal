# V347a: open any file, to the app that reads it

Date: 2026-12-06. The owner, on all eight getcadcraft apps: "a unified system architecture where everything talks,
understand, no colliding, run smoothly transition". `research-eight-apps.md` D4, step 5 of the unified layer: a dropped
file goes to the app that reads it, asking when two can. V347 is split in three: a (open any file), b (workspaces by
stage), c (one export set).

## 1. Question

- The app took files only through Open (project files) and Import (its own model importers). Nothing could be dropped
  on it.
- A sister app's file (a `.detailcraft`, a PDF for markup) could only be opened from inside that app's tab.
- Can one way in take any file to the app that reads it?

## 2. Hypotheses (falsifiable)

- **H1.** What each sister app opens is in its own page: the `accept` lists of its file inputs.
- **H2.** A file given to a sister app's own Open from our page (V345's delivery) opens as if it was chosen there.
- **H3.** Most kinds have one reader. For the ones that do not (DWG, DXF, IFC, PDF, STL and others), one question, with
  the last answer offered first, is enough.

## 3. Method

- **Reading what each app opens.**
  - Each vendored page's `accept` attributes (`runtime/<app>-app/0.12.1/index.html`).
  - The app's own `io/import-entry.js` (`bimHandleImportFile`) and `io/project-file.js` (`bimOpenProjectFileObj`).
- **Reading the app's file entry points.**
  - `#a3d-filein` (Import) and `#a3d-projin` (Open) in `ui/build-ui.js`.
  - No drop handler for files anywhere in the app.
- **getcadcraft's Studio routing.** Studio's `route.js` is not in the browser editions: the `route.js` files in them are
  circuit-board and harness routers. So the routing here is our own (D4).
- **Unit test.** `tests/unit/file-route.test.mjs`. **Browser check.** `tests/e2e/bim_phase347a_open_any_file_check.mjs`.

## 4. Results (measured here)

| Dropped | What happened |
|---|---|
| `Other.acad3d.json` (a project file) | opened as a project in a tab of its own; no question |
| `kitchen.dwg` | asked: our model, Civil, CAD, Takeoff, Model. CAD chosen: CAD opened it (254 entities) |
| A second DWG | asked again, CAD offered first |
| `sheet.pdf` | asked: Civil, Takeoff, Markup. Markup chosen: a sheet there |
| A `.detailcraft` file | to Detail, no question |
| V347a browser check | 8 of 8; `npm test` 570 |

## 5. Findings

- **H1 holds (high).** The unit test checks each entry of the routing table against the app's own page, and the app's own
  entries against its import.
- **H2 holds (high).** The file reaches the app through its own `onOpenFiles` handlers (V345's
  `bimCraftDocDeliver`, now taking bytes). It waits until the app's tab is ready and its project work restored.
- **H3 holds (medium).**
  - Of the 61 kinds, 41 have one reader.
  - The others ask once per drop, the last answer offered first.
  - The question is not skipped when there is a last answer: a DWG can be a plan to trace in our model or a drawing to
    edit in CAD, and the same person wants both. The owner may prefer "always use this"; that is one line to add.

## 6. What was built

- **`src/js/engine/io/file-route.js`**:
  - `BIM_ROUTE_READS`: who reads what.
  - `BIM_ROUTE_OWN`: a sister app's own formats.
  - `bimRouteKind`: a file's kind, by name and, for JSON, by its first bytes.
  - `bimRouteTargets`: the readers in order.
  - `bimRouteFile`: one reader goes at once, several ask.
  - `bimRouteGo`: to the app.
  - A drop handler on the window. A drop on a sister app's own page stays that app's.
- **Import goes through the same routing**, with every kind in its picker.
- **`window.__a3dRoute`**, the test hook.

## 7. Alternatives

| Option | For | Against |
|---|---|---|
| A table checked against each page, asking for shared kinds (chosen) | every kind; the person decides where it matters | one question per shared drop |
| Always to the app's own import | no question | a PDF or a `.detailcraft` has nowhere to go |
| Guess by content (a DWG with paper-space layouts to CAD) | no question | guesses wrong; hard to explain |
| Studio's `route.js` | getcadcraft's own | not in the browser editions; D4: ours |

## 8. Risks

- **A file a sister app reads only in some forms** (a `.zip` of shapefiles for Civil) goes to that app, which says so if
  it cannot read it.
- **Plain `.json`** that is not a project, GeoJSON or CityJSON has no reader here, and the app says so.

## 9. Still open

- V347b: workspaces by stage. V347c: one export set.

## 10. Prior art

- V345's delivery into each app's own Open (`craft-docs.js`).
- The app's Import and Open (V14, V115, V172g).

## 11. Second reader

The unit test re-reads each app's page and the app's import for every entry of the table. The browser check drops real
files on the built app.

## 12. References

- Each sister app's vendored page, edition 0.12.1 (P, read 2026-12-06): its file inputs' `accept`.
- The app's own `io/import-entry.js`, `io/project-file.js`, `ui/build-ui.js`, `io/craft-docs.js`.
- `docs/research/research-eight-apps.md` (D4).
