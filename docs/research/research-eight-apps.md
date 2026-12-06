# V340: all eight getcadcraft apps in one app, talking to each other

Date: 2026-12-06. The owner: "i think we might need to get all eight apps from cadcraft to make everything unify in our
app ... a unified system architecture where everything talks, understand, no colliding, run smoothly transition." This
changes decisions 10 and 12 of `research-v336-gaps.md` ("not now" for ModelCraft, MarkupCraft, TakeoffCraft and
DetailCraft). Four of the eight are in already: BimCraft (V309), CivilCraft (V337), CadCraft (V338), PartCraft (V339).

## 1. Question

- Can the other four apps (ModelCraft, MarkupCraft, TakeoffCraft, DetailCraft) join as the first four did?
- What makes the eight one system, not eight tabs?

What this phase does not do: copy SuperCad Studio. It is getcadcraft's paid product. Its code is not published, and its
name and look are theirs. The eight apps and CadCraft Studio, their free home screen, are Apache-2.0. The app's
unified layer is its own design, built on the open apps and on Studio's open modules where they fit (reuse first).

## 2. Hypotheses (falsifiable)

- **H1.** Each of the four runs from a sub-folder with plain headers, as the first four do.
- **H2.** Their licences are all on the owner's list.
- **H3.** The four add under 80 MB that the repository does not already have.
- **H4.** All eight editions, as served, fit GitHub Pages' 1 GB site limit with room to spare.
- **H5.** CadCraft Studio's own modules (file routing, the window channel, the hand-off) are Apache-2.0 and DOM-free
  enough to reuse.

## 3. Method

- **Releases.** The four `*-browser-edition-v0.12.1.zip` files, from `github.com/getcadcraft/<app>/releases`, measured
  with BimCraft's copy script (English only), file by file against the four editions already vendored.
- **Reading.** Each app's `THIRD_PARTY.md` and `manifest.json`. Studio at `bd9cfdc`: `README.md` and `hub/route.js`,
  `channel.js`, `handoff.js`.
- **Experiment.** `docs/research/experiments/v340-eight-apps/measure.py` (the measurement below).

## 4. Results (measured here, 2026-12-06)

| App | Zip | Vendored, English only | New to the repository | What the new bytes are |
|---|---|---|---|---|
| ModelCraft | 55.3 MB | 1,547 files, 46.5 MB | 6.9 MB | its own code, Draco |
| MarkupCraft | 61.6 MB | 810 files, 61.3 MB | 45.6 MB | Tesseract OCR 11.9 MB, OCR data for 21 languages 28.5 MB, pdf-lib |
| TakeoffCraft | 33.5 MB | 906 files, 26.4 MB | 3.8 MB | its own code |
| DetailCraft | 31.7 MB | 712 files, 15.8 MB | 3.3 MB | its own code |
| **The four** | | | **59.7 MB** (33 MB with English OCR data only: 2.0 MB) | |

- **Repository and Pages size.**
  - `runtime/` is 342 MB today.
  - The eight editions hold 214 MB of distinct files; the rest of their bytes are libraries each one ships again (three,
    PDF.js, Manifold, fonts, the shell).
  - Served as eight separate folders, the Pages site would be about 0.5 GB. With one shared library store, it would be
    about 0.3 GB.
- **Licences.** The four list MIT, ISC, Apache-2.0, BSD-2/3-Clause, zlib, OFL-1.1 and the Unlicense. The one
  "non-commercial" hit is the Unlicense's own text ("commercial or non-commercial"). OCR data: Apache-2.0
  (tessdata_fast 4.1.0).
- **Manifests.** All four take `handoff` and `live`, as the first four do; ModelCraft also takes `site` and `partlink`.
  None asks for cross-origin isolation.
- **Studio (Apache-2.0).**
  - `route.js` is DOM-free. It maps 60-odd file endings to the app that opens them, and asks which app should open a
    PDF (review or takeoff).
  - `channel.js` is one BroadcastChannel between the apps' windows.
  - `handoff.js` passes a file through IndexedDB without uploading it.
  - `pack/suite.mjs` stores shared libraries once. It needs getcadcraft's site checkout to run, which is not public.

## 5. Findings

- **H1: holds in principle (medium).** It is to be re-measured per app in its own phase, as V337 to V339 were.
- **H2: holds (high).**
- **H3: holds (high).** 59.7 MB, or 33 MB with English OCR data.
- **H4: holds (high).** About 0.5 GB served, under the 1 GB limit. A shared store would leave more room.
- **H5: holds (high)** for `route.js`, `channel.js` and `handoff.js`. `suite.mjs` cannot run here, but its idea can:
  one copy of each library, the apps' import maps pointed at it.
- **What makes one system** goes beyond more tabs. Most of it is in the app already, since V326 to V339:
  - **One hub.** `hub/hub.js` with domains, winners, the event bus and `hubCraftApi`.
  - **One ribbon.** `HUB_CRAFTS`, each app's own toolbar read from its page.
  - **Models kept in step** on open and leave.
- **What is missing:**
  1. The four apps.
  2. **One project file.** It holds what each app saved, with a link table: the app's own project format gains one
     entry per app, so opening the project gives each app its file back.
  3. **One search over every tool.** Ctrl+K over the app's commands and every app's toolbar: the shell's command
     palette, fed from each app's model. It says why a tool cannot run now.
  4. **Live links.** The building's quantities followed into TakeoffCraft as the model changes; a link table records
     which element made which row.
  5. **Open any file.** A dropped file goes to the app that reads it (Studio's `route.js`), asking when two can.
  6. **Workspaces by stage.** Site, Build, Model, Report and price, Issue: each a saved set of ribbon tabs and panels,
     in the app's own words.
  7. **One export set.** PDF, DWG, DXF, IFC, BCF, XLSX and STEP in one zip, each written by the app that owns it.
  8. **One shared library store** (size), when the eight are in.

## 6. Alternatives

| Option | For | Against |
|---|---|---|
| The four as ribbon tabs like the first four, then the unified layer (recommended) | the pattern proven three times; each app whole | 33 to 60 MB more |
| Studio's suite folder as is, beside the app | their hub as built | `suite.mjs` needs their private site; it is a second home screen, not one app |
| Buy SuperCad Studio | done | the owner: no budget; closed; not inside the app |
| Rebuild the four apps' tools in the app's own code | one code base | years of work; against reuse first |

## 7. Plan (each a phase, each merged on green, the owner's "YES TO BOTH")

| Phase | What |
|---|---|
| V341 | TakeoffCraft as the Takeoff tab: the building's quantities sent from BimCraft's model; the start of live links |
| V342 | MarkupCraft as the Markup tab: sheets and PDFs reviewed, markups kept with the project |
| V343 | ModelCraft as the Model tab, beside the app's own modeller (decision 10 changed: two modellers, the app's kept) |
| V344 | DetailCraft as the Detail tab: BimCraft's steel to connections and NC1 |
| V345 | One project file: every app's own save inside the app's project, with the link table |
| V346 | One search over every tool (Ctrl+K), with why a tool cannot run |
| V347 | Open any file (routing), workspaces by stage, one export set |
| V348 | One shared library store, if the Pages site passes 0.6 GB. Measured 2026-12-06, after V347c: 481 MB, so not built yet. 105 MB of it is one library in several apps (RDKit, CoolProp, pdf.js, three.js, Kiri:Moto), what the store would share |

## 8. Risks

- **Size.** About 0.5 GB served; Pages fails above 1 GB. V348 is the remedy.
  Measured 2026-12-06 (`tools/build_site.py`): 481 MB, 471 MB of it `runtime/`; 105 MB duplicated across the apps' editions.
- **Not published interfaces.** Each app is driven through its page's controls and `window.<app>`. The unit tests check
  the vendored pages and the browser checks catch the rest, as for the first four.
- **Trademarks.** As before, every copy runs under the app's own name (TRADEMARKS.md).
- **Two modellers.** ModelCraft overlaps the app's push/pull and components (decision 10). Both stay; the hub's winners
  say which one runs a shared capability.

## 9. The owner's decisions (2026-12-06)

The owner chose every recommended option:

| Number | Decision |
|---|---|
| D1 | All four apps, in the order of section 7: Takeoff, Markup, Model, Detail |
| D2 | MarkupCraft's OCR in English only (2 MB); other languages can follow |
| D3 | ModelCraft as a tab beside the app's modeller, both kept; the hub's winners choose for a shared tool |
| D4 | The unified layer, V345 to V348, as planned, in the app's own design |

## 10. Prior art

- V309 to V339: the BIM, Civil, CAD and Parts modes.
- CadCraft Studio: getcadcraft's free hub for the eight, each app in its own window.
- SuperCad Studio, as getcadcraft's site describes it: one window, one project file and links.

## 11. Second reader

Each app's phase re-measures H1 and its round trip in the built app.

## 12. References

- getcadcraft/modelcraft, markupcraft, takeoffcraft, detailcraft, releases `*-v0.12.1` (P, read 2026-12-06): the zips
  (SHA-256 below), `THIRD_PARTY.md`, `assets/apps/<app>/0.12.1/manifest.json`; MarkupCraft's `tessdata/4.1.0/SOURCE.txt`.
  - modelcraft `a9f9611f1b9c357da9c68be2a10444c3109386e86eb0fc4e252604e3ac0d4691`
  - markupcraft `c766ce9ce32111b10d2f4098760416ebbe06f95d923c75540c5d7f63ae97e00b`
  - takeoffcraft `159015cd39027245268d87d1a73e70d7778074d90dddc93be43865f9b0f97a6c`
  - detailcraft `671a73b04e34dc416952273df647326482be0ae796c3e0a49e4f75423938115d`
- getcadcraft/studio at `bd9cfdc` (P): `README.md`, `hub/route.js`, `hub/channel.js`, `hub/handoff.js`, `LICENSE`.
- GitHub Pages limits: published site at most 1 GB (S, GitHub's documentation as recalled; to be re-read in V348).
- `docs/research/research-v336-gaps.md` decisions 10 and 12, now changed by the owner.
