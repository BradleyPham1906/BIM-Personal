# V345: one project file, the sister apps' work and their links kept with the project

Date: 2026-12-06. The owner, on all eight getcadcraft apps: "a unified system architecture where everything talks,
understand, no colliding, run smoothly transition". `research-eight-apps.md` D4 makes the unified layer our own design,
and its first step is V345: one project file with a link table.

## 1. Question

- Until V345, the work done inside a sister app's tab (Civil, CAD, Parts, Takeoff, Markup, Model, Detail) lasted only
  for the session. A reload, another project or another browser lost it, and so did the links that tie it to our model
  (Detail's member map, the solids Parts and Model were sent).
- Can each app's work be kept with our project, in the browser and in the project file, without changing the apps?
- Can it come back so that the links still hold: Detail's members updated in place, not added twice?

## 2. Hypotheses (falsifiable)

- **H1.** Each app's own Save can be collected from our page, without a dialog or a download, for all seven apps.
- **H2.** Each app's own Open takes that file back from our page, and a second Save gives the same document.
- **H3.** The links can be kept as plain data beside the documents, and the modes' own sync, given them back, sends
  nothing twice.
- **H4.** The documents fit the pattern the boards' images already use (V174a): kept once by hash in the browser's
  database and written into the project file's envelope.

## 3. Method

- **Reading the apps' shared shell.** Every app's `host.js` is the same file (getcadcraft's shell):
  - `getHost({app})` is one host per app per page.
  - `save` and `saveAs` both ask `control.files.takeSave(data, name)` first. That is the hook an assistant uses to say
    where a save goes.
  - `onOpenFiles(fn)` registers the app's own Open. Its handlers (`openHandlers`) take host files
    (`name`, `file()`, `bytes()`, `text()`).
- **Reading each app's Save.**
  - CAD, Parts, Takeoff, Model and Detail save through the host on Ctrl+S (`file.save` in each `input-*.js`).
  - Markup's `saveFiles` downloads each marked-up PDF through a link (`ui-util.js` `download`).
  - Civil's Save writes a JSON and an IFC side by side, and in a browser asks for a folder. Its project is
    `window.civilcraft.project.toJSON()`, which its Open reads.
  - Takeoff's project names its drawings by hash and name; the PDFs open beside it (`pdfset.js` `matchFiles`).
- **Experiments in Chromium, here** (`docs/research/experiments/v345-craft-roundtrip.mjs` and
  `v345-markup-roundtrip.mjs`).
  - Each app's page alone; its host found by a dynamic import of its own `host.js`.
  - Its Save collected through `takeSave`, `download`, and a capture of `a[download]` clicks.
  - The file given to a fresh page's `openHandlers`, and saved again.
- **Browser check.** `tests/e2e/bim_phase345_project_file_check.mjs`.

## 4. Results (measured here)

| App | Its Save, collected | Round trip (save, open in a fresh page, save) |
|---|---|---|
| Civil | `x.civilcraft.json`, 1.1 KB (from `project.toJSON()`) | same size |
| CAD | `Drawing1.dwg`, 93 KB empty | 124,664 to 124,908 bytes (base64): the DWG is written again |
| Parts | `Part1.partcraft.json` | same |
| Takeoff | `Takeoff.takeoffcraft` | same |
| Markup | `<sheet> (marked up).pdf`, through a download link | 1 file, 4 sheets back |
| Model | `Untitled.modelcraft` | same |
| Detail | `Untitled.detailcraft`, with a member | same, the member back |

| Browser check | Value |
|---|---|
| V345 browser check | 8 of 8; `npm test` 561 |
| Detail after a reload | 3 members, the base plate kept, the 3 links back |
| The project file in a fresh browser | Detail's 3 members and plate; Markup's sheet once |
| Project file with Detail, Model and Markup's work | about 4.2 MB, most of it Markup's PDF of our plan |

## 5. Findings

- **H1 holds (high).** Five apps save through `takeSave` on Ctrl+S, Markup through a link, Civil from its project. No
  dialog, no download.
- **H2 holds (high).** All seven take the file back through their own Open (`openHandlers`).
- **H3 holds (high).** The modes send by themselves only into an empty app (Civil, CAD, Parts, Model, Markup) or by key
  (Takeoff). Detail updates by its member map. With the map back, nothing is added twice. The bring-back baselines
  (Civil's LandXML, CAD's version and base, Parts' STL) are taken again from what came back, so leaving the tab brings
  nothing back that did not change.
- **H4 holds (high).** The documents are kept as `craft:<hash>` in the browser's database and as `crafts` in the envelope.

## 6. What was built

- **`src/js/engine/io/craft-docs.js`.**
  - The table of the seven apps: each one's Save, its link keys, its frame's Load, and its re-baseline.
  - The record: `A3D.crafts = {v:1, apps:{<id>:{files:[{h,name,n}],at}}, links:{<id>:{...}}}`. It is a field of
    `bimProjectRecord`, so it is saved with the project and follows the project tabs. It is not in the undo steps:
    an undo does not lose the apps' work.
  - The documents: kept once by hash, in memory and in the browser's database. In the project file they are the
    envelope's `crafts` field, as the boards' images are its `imgs`.
- **Three moments in each mode.**
  - Ready: the project's document goes in first, then the mode's own sync.
  - Shown again with another project on screen: the frame is loaded afresh.
  - Left: after the mode's own bring-back, its Save is collected and kept.
- **Save with an app's tab open.** Its work is collected first, for at most 4 s, so the save keeps the person's gesture.
- **The test hook.** `window.__a3dCraftDocs` (`state`, `record`, `capture`, `leave`, `flush`, `forFile`).

## 7. Alternatives

| Option | For | Against |
|---|---|---|
| Each app's own Save and Open, collected (chosen) | the apps' own formats; no change to them; their own checks on open | `takeSave` and `openHandlers` are the shell's, not a documented interface |
| Each app's own autosave (IndexedDB) | already there | one copy per app, not per project; not in the project file; it offers, it does not load |
| A format of our own for each app's state | one format | seven formats to follow as the apps change; the apps could not open it |
| The apps' Studio project (SuperCad Studio) | getcadcraft's own | D4: the unified layer is ours; Studio is a desktop program |

## 8. Risks

- **The shell's hooks.** `control.files.takeSave` and `openHandlers` are not a documented interface. The browser check
  runs them in the built app; the upstream watch flags a new shell.
- **Switching project with an app's tab open.** The frame is loaded afresh for the new project. What was done in that tab
  since it was shown is not kept with the old project; the app's own "Recover your work?" still has it.
- **Size.** A project file holds each app's whole document. Markup's sheet of our plan is the largest (about 3 MB).
- **A document this browser does not have** (a project file's missing entry): the app opens empty and its work is not
  saved back over the project's, so nothing is lost by a later save.

## 9. Still open

- V346: Ctrl+K over every tool.
- V347: open any file (routing), workspaces by stage, one export set.
- Keeping an app's work when the project is switched while its tab is open.

## 10. Prior art

- The boards' images (V174a): kept once by hash, in the database and in the envelope.
- The project file (V14, V172g): one envelope, one record (`bimProjectRecord`).

## 11. Second reader

The browser check re-measures H1 to H4 in the built app: through each app's own Save and Open, and the project file
opened in a second, fresh browser context.

## 12. References

- getcadcraft's shared shell, `host.js` (P, read 2026-12-06), as vendored in each app's edition 0.12.1:
  `getHost`, `save`, `saveAs`, `control.files.takeSave`, `deliver`, `onOpenFiles`.
- Each app's `input-*.js` (`file.save`, Ctrl+S); MarkupCraft's `files-ui.js` and `ui-util.js`; CivilCraft's
  `files-ui.js` and `ifc-native-ui.js`; TakeoffCraft's `project-ui.js` and `pdfset.js`; DetailCraft's `detailcraft.js`
  (its autosave and Open).
- `docs/research/research-eight-apps.md` (D4); `src/js/engine/sheets/board-images.js` (V174a).
