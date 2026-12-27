# Opening a Revit file

Rank 15 of `research-giraffe-snaptrude.md`. Read 2026-12-27. Levels: P read in its own source, S a dependable second source, U a pointer only.

**Decided by the owner, 2026-12-27: "drop the library, stay with ifc".** `rvt` is not used, and nothing more is built for it. IFC from Revit is the way in (V400).

## 1. Abstract

Can the app open the building in a Revit file without Revit, free, in the browser? The comparison note said that no free reader of the geometry was known to us. That is out of date: `rvt` (rvt-rs, Apache-2.0) reads projects saved in 2023 to 2025 in part,
and other years as an experiment, and turns them into IFC4 inside a browser tab. It is three months old, names one author, and by its own account draws many elements as boxes. Shipping it would need the owner's approval as a new library. What needs
no library is built now (V400): a Revit file dropped here shows what it says about itself and leads to Revit's own IFC export. Recommendation: keep IFC as the way in, and try `rvt` on two or three of the owner's own files before deciding anything more.

## 2. The question and the hypotheses

| | Hypothesis | Outcome |
|---|---|---|
| H1 | No free reader gives a Revit project's geometry | **False.** `rvt` does [R1, R2], and RvtIO (MIT, .NET) says that it does [R6] |
| H2 | One of them runs in a browser with nothing sent away | **True** for `rvt`: its own viewer does it [R1, R4]. Not stated for RvtIO [R6] |
| H3 | Its result is as good as Revit's own IFC export | **False**, by its own documents: boxes, missing railings, experimental years [R1, R2] |
| H4 | Our app already does something sensible with a dropped .rvt | **False.** It went to the Takeoff mode, which refuses it. Put right in V400 |

## 3. Method

The crate's own archive was downloaded and read as text (README, support matrix, notice, dependency list, 2026-12-27). Its evidence page, its discussion page, its browser documentation and RvtIO's page were read by a separate reader; the
evidence page was read word for word for its first 40 per cent, and the rest through a summary. **Nothing was built or run**: `reuse-first-integration.md` asks for the owner's approval first. So no accuracy figure here is ours. Searches: "Export a Project to
IFC" with Revit's help; "open source read Revit .rvt geometry without Revit".

## 4. Findings

1. **What `rvt` reads** (P, high). Projects: 2023, 2024 and 2025 are "partial"; 2008 to 2022, 2026 and 2027 are "experimental". Families: metadata, previews and types only. Out come IFC4, glTF and a plan as SVG [R1, R3].
2. **How close it is, by its own measurements** (P for the claim, low for the truth: nobody else has published a measurement that we found). Against Revit's own IFC: 5,945 of 5,968 elements in one 2024 model, 113 of 115 in one 2026 house; the length
   agrees on 35 of that house's 59 walls. Many of its test files are "local only", which others cannot check [R2].
3. **What it does not do** (P, high). Outside 2024 and 2025 most bodies are the element's bounding box, unless Revit's saved mesh can be read. Not decoded: hip roofs over a T or U, walls with an edited profile. Some railings and ground surfaces have no body [R1].
4. **The project itself** (P, high). First published 2026-09-27; 34 versions in three months; 190 stars; 88 open issues; the page that asks other people for their results has no replies [R1, R5].
5. **Its cost** (P, high for the size, medium for the speed). The browser build on its own site is 17.6 MB, 5.5 MB compressed (asked of the server, 2026-12-27). One office model took 24.3 s and 944 MB with the command-line tool [R1]; a phone would likely not open that one (our inference, not measured).
6. **Licences** (P, medium). The library is Apache-2.0. Its own dependencies were listed, not checked one by one.
7. **The law** (medium). Its notice argues that reading the format for interoperability is lawful, and says it holds no Autodesk code [R1]. That is its author's view, not legal advice to us.
8. **What we have already** (P, high; our copy of the code). BimCraft's edition holds `rvt-reader.js`, which reads the release, the project details, linked files and the picture, and `rvt-convert.js`, which would hand a file to `rvt`. The library is not in our copy, so that part never runs. It calls
   `openRvtBytesWithDiagnostics`; the names in `rvt` 0.31's documents are `openRvtBytesWithDiagnosticsMode` and `...ModeAndOpenLimits` [R4], so it would need an older version or a small change.
9. **Revit's own way out** (P, high). File, Export, IFC; nine setups come with it, one for each IFC version it writes [R7]. The app reads IFC2x3, IFC4 and IFC4.3.

## 5. The alternatives compared

| | In the browser, offline | Free licence that we may ship | Fidelity | Work | Risk |
|---|---|---|---|---|---|
| IFC from Revit (**now, V400**) | yes | nothing to ship | Revit's own | done | the person needs Revit, or someone who has it |
| `rvt` as WebAssembly | yes | Apache-2.0 | partial, boxes | medium: build, pin, adapter, a clear warning | young, one named author, changes weekly |
| RvtIO | not stated | MIT | "partial for some element kinds", a preview | large: .NET in the browser | young, 39 open issues |
| Open Design Alliance BimRv | not checked | no, paid membership (U) | said to be high (U) | large | a cost each year |
| Autodesk's cloud | no: the file leaves the computer | no, paid by use (U) | Revit's own (U) | needs our server | against "free, keyless" |

What would change the recommendation: `rvt` doing well on the owner's own files, or an outside measurement of it.

## 6. Experiments

None of the library (see part 3). Of our own code: `tests/unit/revit-file.test.mjs` and `tests/e2e/bim_phase400_revit_file_check.mjs`, on files made by `tests/unit/helpers/revit.mjs`. Those are laid out as Revit's are and hold no building. **No real Revit file has been tried here**; none is in the repository.

## 7. Edges

A file cut short in copying is said to be so. A family has no building; the steps are different. Linked files are separate and need an export each. A page opened as `file://` cannot load the reader; the window still gives the steps.

## 8. What the app already has

`src/js/engine/io/file-route.js` (which app gets a file), `io/ifc-full.js` (IFC), `io/revit-file.js` (V400), `runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/rvt-reader.js` and `rvt-convert.js`.

## 9. Risks and threats to validity

The accuracy figures are the author's own. One of our sources was partly read through a summary. The library changes quickly, so this note ages quickly.

## 10. Still open

How `rvt` does on real files from practice; the licences of its dependencies; its memory in a browser on a phone; the prices and terms of the paid ways (U above).

## 11. The owner's decisions

1. **May `rvt` 0.31.0 be built here, apart from the project, and tried?** The commands: unpack the crate and its WebAssembly part in a folder outside the repository, `cargo build` for `wasm32-unknown-unknown` with its locked dependencies from crates.io, then `wasm-bindgen`; no keys, nothing sent.
   Two or three Revit files of the owner's, with an IFC export of each, would show how good it is. They would stay out of the repository, which is public. **Begun and dropped, 2026-12-27:** its build was started outside the project and stopped before it finished, on the owner's word. No Revit file was opened with it, so there is still no measurement of ours.
2. If it does well: ship it as a preview, with a plain warning on every file, or wait for its 1.0? **Neither: the owner stays with IFC.**

## 12. References

| | Source | Read | Level |
|---|---|---|---|
| R1 | `rvt` 0.31.0 from crates.io: README.md, NOTICE, Cargo.toml; crates.io's record of its versions; https://github.com/DrunkOnJava/rvt-rs | README and NOTICE, 2026-12-27 | P |
| R2 | https://raw.githubusercontent.com/DrunkOnJava/rvt-rs/main/docs/evidence.md | first 40 per cent whole, the rest summarised | P, in part S |
| R3 | docs/support-matrix.json in the crate | in part | P |
| R4 | https://raw.githubusercontent.com/DrunkOnJava/rvt-rs/main/docs/viewer-api.md, and the same page at v0.31.0 | whole; names compared | P |
| R5 | https://github.com/DrunkOnJava/rvt-rs/discussions/982 | whole | P |
| R6 | https://github.com/IOExtend/RvtIO | the front page | P |
| R7 | https://help.autodesk.com/cloudhelp/2026/ENU/Revit-DocumentPresent/files/GUID-14037C31-EBAD-41A8-9099-E6DD65BB626E.htm | whole | P |
