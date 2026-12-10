# V351: Takeoff follows the model, as a schedule does

Dates: 2026-12-08 to 2026-12-09. The owner: "Based on our recent merged from CADCRAFT Apps, can u evaluate if everything is synchronized
like how autodesk work? Like if i draw something in BIM or update an item from BIM craft, the take off will update items
also." The evaluation's answer was no: every link to a sister app is a copy made when its tab is shown or its Send button is
pressed. The owner then asked for the fixes to be written up as a phase ("Yes"). This note is that phase's research,
written to `research-protocol.md`; its plan is `docs/work-orders/v351/`.

## 1. Abstract

**Question.** When the model changes, drawn in the app or changed in the BIM mode, do the sister apps that take it
(Takeoff first) change with it, as Revit's schedules do? **Answer.** Inside the app, yes: its own schedule panel follows
every edit. Across to the sister apps, no. The app announces each change on its event bus (`model.changed`,
`building.changed`), but nothing listens; Takeoff and Detail send again only when their tab is shown. What Takeoff then
receives is wrong in three ways, measured here: rows are never removed (a resized wall type and two deleted doors stay
counted), a renamed project duplicates every row, and the BIM mode's building arrives without sizes ("Walls, 0 mm",
"Doors, 0 x 0 mm"; its ceilings, footings and curtain walls missing). **Recommendation.** No new library and no change to
TakeoffCraft. Takeoff listens to the bus while it is loaded. The building's rows come from TakeoffCraft's own model-takeoff
library reading the building's IFC (measured: the "Exterior 2×6" wall type, 6 walls, 52 m, 115.07 m² of side and
21.158 m³, from the file's own IFC quantity sets). Rows that vanished are set to 0, because TakeoffCraft's import cannot remove a row and 0 keeps the
estimator's rates. The project's key is pinned, and the status line says what changed. Detail joins the same listener. The
plan is 17 tasks: 9 for Cline (pure functions with their tests) and 8 for Claude (the new file, the adapter, the send,
the wait for BIM, the listeners, the save, the browser check, the close).

## 2. The question and the hypotheses

**The question.** What does "in step, like Autodesk" need in this app, and what is the smallest change that gets it without
redoing what TakeoffCraft already does? A good answer says what is live today and what is not, with evidence; measures the
faults; builds the fix on TakeoffCraft's published interface; and says what it costs.

| | Hypothesis (falsifiable) | Outcome | Confidence |
|---|---|---|---|
| H1 | Nothing in the app reacts to a model change except the view that made it. | **Partly refuted.** The app's schedule panel refreshes with every `refreshTree()` (182 calls in 89 files), including after the building is applied. It holds for the sister apps: `hubOn` has no caller in the app's code. | high |
| H2 | Takeoff keeps rows that no longer exist. | **Holds** (e01 A). TakeoffCraft's import only adds or updates. | high |
| H3 | Renaming the project duplicates every row. | **Holds** (e01 B). Rows match on app, project and key; the project is the file's name. | high |
| H4 | The BIM mode's building reaches Takeoff without sizes, and TakeoffCraft's own model takeoff on the building's IFC gives real rows. | **Both hold** (e01 C, e02). | high |
| H5 | Rows that vanished can be cleared through TakeoffCraft's published import alone. | **Holds, with a limit.** A quantity of 0 is valid and updates the row in place, keeping its rates (e01 D); removing a row is not possible through the import. | high |
| H6 | Reading the building's IFC is fast enough to run after each apply. | **Holds for the sample**: 53 elements, 77 to 193 ms in Node 22 (e02). Larger buildings not measured (part 10). | medium |
| H7 | Going straight from the BIM mode to Takeoff shows the building as it was before BIM's changes. | **Holds in the code** (the apply is started and not awaited before Takeoff sends); not measured in a browser (part 10). | medium |

## 3. Method

**Search log (2026-12-08).**

| # | Where | Query or address | What it gave |
|---|---|---|---|
| 1 | this repository | `grep -rn` for `hubOn`, `hubEmit`, `saveSoon`, `refreshTree`, `refreshSchedule`, `takeoffCraftAppSyncIn`, `bimFileStem` | the bus, its emitters, no listener; the call paths in part 8 |
| 2 | TakeoffCraft 0.13.0, vendored | `fixedqty.js`, `takeoffcraft.js`, `project-ui.js`, `modeltakeoff-takeoff.js`, `modeltakeoff/rows.js`, `modeltakeoff/read.js` | the import, its window API, the model-takeoff library |
| 3 | BimCraft 0.13.0, vendored | `model-walls.js`, `quantity-ifc.js`, `samples/sample-house.ifc` | BimCraft writes IFC quantity sets |
| 4 | web search | Revit schedules update automatically when the model changes | Revit help, "About Schedules" |
| 5 | web search | Revit API DocumentChanged GetAddedElementIds GetModifiedElementIds GetDeletedElementIds | the Revit API reference (2026) |
| 6 | web search | Autodesk Takeoff update 3D model takeoff to newer version compare changes quantities | Autodesk blogs and an APS sample; no help page |
| 7 | web search | Autodesk Takeoff help update 3D takeoff package to latest model version | release-note summaries; Navisworks 2015 "Update from model" |
| 8 | web fetch | help.autodesk.com, Takeoff "Upload Models" | loaded; it does not cover model versions |
| 9 | web fetch | nibs.org, IFC4x2 Bridge, `qto_wallbasequantities.htm` | 404 |
| 10 | web fetch | raw.githubusercontent.com, buildingSMART `IFC4.3.x-development`, `reference_schemas/psd/Qto_WallBaseQuantities.xml` | 200; the quantity definitions |
| 11 | web (the second reader) | help.autodesk.com, Takeoff help, sheets and models | found "Working with Existing Takeoff on Updated Sheets & Models" |
| 12 | web fetch (2026-12-09) | help.autodesk.com, Takeoff help: `Updating_Outdated.html`, `Version_in_Sheets_Models.html`, `Compare_Sheets.html` | 200 each; the sentences quoted in 4.12 |

**Sources by kind.** The app's code (P). TakeoffCraft's and BimCraft's code as vendored (P). buildingSMART's schema source
(P). Autodesk's product help and API reference (P). Autodesk's blogs, release notes and search summaries (S, U).

**Experiments,** run here, in `docs/research/experiments/v351-sync/` with their outputs beside them:
- **e01** (`e01-takeoff-rows.mjs`): the app's own quantity writer, loaded as the build joins it, and TakeoffCraft's own
  `readQuantities` and `importQuantities`, on a stand-in for TakeoffCraft's state.
- **e02** (`e02-model-takeoff.mjs`): TakeoffCraft's model-takeoff library on BimCraft's sample building.

**Counter-evidence sought.**
- For H1, any listener at all. Found the schedule refresh through `refreshTree()`, which refutes H1 for the app's own panel
  and corrects one line of the evaluation given before this note (it said the schedules refresh only when opened).
- For H2, any remove path in TakeoffCraft's import. None: its own model-takeoff dialog lists the gone rows (`compare`) and
  leaves them to the estimator.
- For "Autodesk is live", Autodesk's own takeoff product. It is not live: each upload is a new version, and the estimator
  moves the takeoff to it or starts again (P, 4.12).
  So "like Autodesk" means two things: live inside the authoring tool (Revit's schedules), and a takeoff that follows the
  model's changes with a list of what changed (Autodesk Takeoff). The plan gives both.

**Second reader.** A separate research agent re-checked every fact below that the code will use, against the file and line
or the page, and re-ran both experiments (part 4.13).

## 4. Findings

**4.1 Inside the app, the schedule is live** (P, high). `refreshTree()` calls `refreshSchedule()`
(`sheets/presentation-panel.js:436`, `:457`), and `refreshTree()` is called from 182 places in 89 files, every edit among
them. The
building's redraw calls it too (`bim/bim-model.js:149`). The building's elements carry no sizes (4.6), so a schedule of
them has blanks where the sizes go.

**4.2 The bus is one-way** (P, high).
- `hubEmit('model.changed', {})` runs in `saveSoon` (`core/objects-save.js:95`), which 323 places call.
- Each sister app emits `model.changed` on its own send or bring: `takeoff/takeoffcraft-app.js:167`, `detail/detailcraft-app.js:180`,
  `model/modelcraft-app.js:157`, `:181`, `civil/civilcraft-app.js:150`, `:173`, `markup/markupcraft-app.js:113`,
  `parts/partcraft-app.js:175`, `:195`, `cad/cadcraft-app.js:172`, `:193`. A send has `what` ending in "sent"; a bring,
  which changes our model, ends in "brought".
- `hubEmit('building.changed', {rev})` runs after an apply has been drawn (`bim/bim-model.js:157`).
- `hubOn` (`hub/hub.js:182`) has no caller in the app; its one other use is the test hook `window.__a3dHub`
  (`testing/hooks-commands-site.js:730`).

**4.3 Takeoff sends only when shown** (P, high). `takeoffCraftAppSyncIn` (`takeoffcraft-app.js:171`) is called when the
tab is shown (`:264`) and when the frame first becomes ready (`:132`), nowhere else. In split view, the Takeoff pane stays
as it was until its tab is shown again (`ui/view-split.js:61` only lays the panes out).

**4.4 TakeoffCraft's import adds and updates, never removes** (P, high; e01 A).
- `importQuantities` (`fixedqty.js:71-109`): a new key becomes a row with no rates, a known key updates its quantity (and
  its unit), all in one undo step; nothing else in the takeoff is touched.
- `readQuantities` (`fixedqty.js:38-61`) accepts `qty >= 0`, keeps the first 500 items (`QTY_MAX_ITEMS`, `:26`) and counts
  the rest as skipped.
- The window API returns only true or false to us (`takeoffcraft.js:759`); TakeoffCraft shows its own counts (added,
  updated, same, skipped) in its status line for 12 s (`project-ui.js:61-72`).

**4.5 Rows are matched on app, project and key** (P, high; e01 B). `findImported` (`fixedqty.js:63`) compares
`origin.app`, `origin.project` and the key (case ignored). Our project is `bimFileStem()` (`takeoffcraft-app.js:161`),
which follows the project's label (`io/project-file.js:41`). Rename the project, and every row is made again under the new
name while the old rows stay.

**4.6 The building arrives without sizes** (P, high; e01 C). The building is drawn into the app as locked solids, each
with `bim {type, building:true, ifcType, guid, storey}` and no thickness, width or height (`bim/bim-model.js:145`). The
class map (`:31`) covers walls, slabs, roofs, doors, windows, columns, beams and stairs. Coverings, footings, curtain walls,
members and spaces become type `ifc`, which `takeoffCraftAppQty` (`takeoffcraft-app.js:58-99`) skips. A building wall has
no centre line either, so its length and side area are 0 and dropped (`views/schedules.js:20-23`, `takeoffcraft-app.js:96`);
only its volume, from the mesh, survives. So the building gives "Walls, 0 mm, volume" and "Doors, 0 x 0 mm", and loses
its ceilings and footings.

**4.7 TakeoffCraft's model takeoff reads the building as an estimator wants it** (P, high; e02).
- BimCraft writes IFC quantity sets: `Qto_WallBaseQuantities` with Length, Width, Height, GrossFootprintArea,
  GrossSideArea, NetSideArea, GrossVolume and NetVolume (BimCraft's `model-walls.js:865-867`).
- buildingSMART defines NetSideArea as the wall's area seen in elevation that "does take into account all wall
  modifications (such as openings)" (`Qto_WallBaseQuantities.xml`, P).
- TakeoffCraft's reader (`modeltakeoff/read.js:107`) takes the file's quantities first, Net before Gross, and measures the
  shape only where the file is silent. `groupRows` (`rows.js:71`) groups by type: walls by their wall type ("Exterior
  2×6", "Interior 2×4"), doors and windows by type, then floors, roofs, footings, beams and rooms.
- Its keys are stable for the same type: `mt:<group>:<type slug>:<hash>:<kind>` (`rows.js:143-166`).
- TakeoffCraft's own dialog runs the reader exactly so: `./ifc/api.js`, `./ifc/open-async.js` and
  `./modeltakeoff/read.js`, then `readModel(WebIFC, bytes, {openAsync, transfer: true, onProgress})`
  (`modeltakeoff-takeoff.js:70-73`); `openAsync` parses in a worker.

**4.8 Units** (P, high). `quantitiesFile` defaults to imperial (`rows.js:169`); TakeoffCraft's own dialog follows its
length mode (`takeoffcraft.js:847`); the app's own rows are metric (`takeoffcraft-app.js:73-79`). A known row whose unit
changes takes the new unit, and its rate stays per the old one; TakeoffCraft only names it (`unitChanged`,
`fixedqty.js:93`).

**4.9 `compare()` is close, but not usable for our rows** (P, high). It reads `old.qty` (`rows.js:216-230`), and a count
row keeps its number in `given` (`fixedqty.js:81-90`, `:100-101`). TakeoffCraft's one caller passes it only fixed rows
(`modeltakeoff-takeoff.js:97`), because its own model rows are never count rows. The app's own counts (doors, windows,
columns, stairs) are count rows (`takeoffcraft-app.js:85`, `:88`, `:90`, `:93`): passed as TakeoffCraft passes rows, they
would read as added each time; passed all rows, as changed each time. This is a concrete incompatibility, so the change
list is a small function of ours, with its test (`docs/research/reuse-first-integration.md`).

**4.10 The BIM apply is not awaited when the tab changes** (P for the code, medium for the effect).
- Leaving the BIM mode with changes starts `bimCraftAppBring()` and does not wait for it (`bim/bimcraft-app.js:267`).
- The bring is asynchronous: it clicks BimCraft's Save as IFC, catches the download, then commits it (`:184-199`).
- In the same tab switch, `bimShellSetTab` then shows Takeoff (`ui/tool-palette.js:309`, `:313`), which sends what the
  model holds at that moment.
- When the apply lands, `building.changed` is emitted and nothing hears it.

**4.11 Detail has the same pattern, plus one gap of its own** (P, high).
- Its send already updates members in place and removes the ones that went (`detail/detailcraft-app.js:170-181`, its
  `map`), but it too sends only when shown (`:184-190`).
- BIM-mode steel never reaches it: a building element has no section, `bimMemberSection` gives a rectangle
  (`structure/analytical-model.js:12-16`), and `detailCraftAppCustom` drops rectangles (`detail/detailcraft-app.js:38-44`).

**4.12 Prior art** (levels as marked).
- **Revit** (P): "All schedules update automatically when you modify the model" (Revit help, "About Schedules"). Its API
  raises DocumentChanged after each transaction with the added, modified and deleted element ids
  (`DocumentChangedEventArgs`: GetAddedElementIds, GetModifiedElementIds, GetDeletedElementIds; Revit API reference 2026).
  The event is for reading; changing the model in response needs Revit's Updater framework (S, The Building Coder).
- **Autodesk Takeoff** (P): not live. "Takeoff tracks model versions by file name and upload date. Each uploaded model is
  treated as a new version." On a model whose takeoff is on an older version, "you'll be prompted to choose what to do
  with those takeoff items. You can choose to either move the takeoff directly to the new version, or discard all
  existing takeoff and start takeoff over again on the newer file." Its viewer compares 2D sheets only ("You can only
  compare 2D sheets in the Takeoff viewer"); quantity differences between snapshots show in its inventory. Autodesk's
  blogs and a 2022 APS sample that lists added, removed and changed items say the same in other words (S, U).
- **Navisworks Quantification** (U): a help topic titled "Update from model" (2015), seen as a search result only.

So what the owner asked for is Revit's behaviour carried across to Takeoff (live), with Autodesk Takeoff's change list.

**4.13 The second reader** (2026-12-08). A separate research agent re-checked 14 groups of facts against their files,
lines and pages, and re-ran both experiments.
- 10 confirmed as stated; 3 confirmed with a nuance (a count row's unit may be EA or left out, `fixedqty.js:51`;
  app and project are matched exactly, the key with case ignored, `:64`; TakeoffCraft's import returns true even when
  every item was the same); 1 partly right (`compare()`'s caller, now in 4.9).
- e01 reproduced exactly. e02 reproduced exactly but for its read times (194, 78, 76 ms; Node v22.23.5).
- The four web facts confirmed, and Autodesk Takeoff's own help pages found (4.12), which moved that item from U to P.
- Added, and folded into part 7: Undo restores the building's earlier record (`drawing/plan-mode-sketch.js:319`, `:357`)
  and announces `model.changed` (`:374`) but not `building.changed`; restoring a version from History does the same
  (`history/element-history.js:14`); a takeoff holds at most 2000 rows, and an import past that is refused whole
  (`fixedqty.js:98`, TakeoffCraft's `model.js:210-214`); a building wall has no centre line (4.6).

## 5. The alternatives compared

**Where the building's rows come from.**

| | A. Our own reader of the IFC's quantities | **B. TakeoffCraft's model-takeoff library, through an adapter, in its own frame** | C. Hand the IFC to TakeoffCraft's Model takeoff dialog | D. BimCraft's own quantities export |
|---|---|---|---|---|
| Rows | ours to write: a second IFC quantity reader, in ES5 | TakeoffCraft's, by type, the file's quantities first | TakeoffCraft's (the same library) | BimCraft's quantities file (`ifc/ifc43.js` `quantitiesFile`) |
| Reuse | none; it duplicates TakeoffCraft's reader | its library, unchanged, already vendored (V341) | its whole dialog, unchanged | its export |
| Automatic | yes | yes | no: the estimator picks a grouping and presses Import each time | only while BimCraft's frame is loaded |
| Matches what TakeoffCraft shows elsewhere | no (two readers drift) | yes | yes | no (another reader) |
| Gone rows | ours to set to 0 | ours to set to 0 | listed, left to the estimator | ours to set to 0 |
| Our code | the most (a reader) | about 60 lines (load, read, group, cache) | none | coupling to BimCraft's interface and its Save |
| Risk | divergence | the library's folder moves with each version: taken from the frame's own script, not written into our code | not live | BimCraft must be loaded and in step |

**Recommendation: B.** The app's own writer (`takeoffCraftAppQty`) stays for what is drawn in the app, minus the
building's display solids. Since V334 the BIM mode opens the building only, never the app's own drawn model
(`bim/bimcraft-app.js:169-181`), and the wall tool hands off to BIM mode (`hub/manifests.js:237`), so the two sources
cannot count the same wall twice unless the user draws it twice.

**When to send.**

| | Poll on a timer | **The bus, debounced** | Only when shown (today) |
|---|---|---|---|
| Work when nothing changed | every tick | none | none |
| Split view and the saved project in step | yes | yes | no |
| New code | a timer | two listeners | none |

**What to do with a row whose key is gone.**

| | **Send 0** | Delete it in TakeoffCraft's state | Leave it (today) |
|---|---|---|---|
| Through TakeoffCraft's import | yes, one undo step | no: writes another app's state outside its import | yes |
| The estimator's rates and notes | kept | lost | kept |
| Visible | yes, a 0 row | the row is gone | wrong total |
| Comes back with the key | the same row, its rates intact | a new row without rates | the same row |

## 6. The experiments

**e01, the app's writer and TakeoffCraft's own import** (Node 22; output `e01-result.txt`).

| Case | What was done | What Takeoff held after |
|---|---|---|
| A | two 200 mm walls (4 m and 2 m, 3 m high) and two 900 x 2100 doors sent; then the walls changed to 250 mm and both doors deleted, sent again | 200 mm: 18 m², 6 m, 3.6 m³ **still there**; 2 doors **still there**; 250 mm: 18 m², 6 m, 4.5 m³ added |
| B | one wall sent as "House", then as "House v2" | every row twice |
| C | a building drawn as the BIM mode draws it (wall, door, slab, covering, footing, curtain wall) | "Walls, 0 mm, volume 2.4 m³", "Doors, 0 x 0 mm: 1 EA", "Floors, area 20 m²", "Floors, volume 4 m³"; no covering, footing or curtain wall |
| D | as A, with the vanished keys sent again at 0 | 200 mm rows 0 m², 0 m, 0 m³; doors 0 EA; the 250 mm rows right |

**e02, TakeoffCraft's model takeoff on BimCraft's `sample-house.ifc`** (582,194 bytes, IFC4, written by "World BIM
Platform"; output `e02-result.txt`).
- Read times, 3 runs, Node v22.23.5: 193, 77, 81 ms. 53 elements on 2 storeys. Openings are not cut (booleans off).
- Sources by class (elements; values from the file; from the shape): walls 13, 65, 13; slabs 15, 8, 82; doors 7, 7, 35;
  windows 9, 9, 45; spaces 5, 15, 15; footing 1, 3, 3; covering 1, 1, 5; member 1, 1, 5. Every door and window has its
  size and a GlobalId.
- Grouped by type: 21 rows, 52 items. (Node has no language catalog for TakeoffCraft, so the file prints its row names as
  keys such as `mt.group.wall`; in the frame they are TakeoffCraft's English strings, such as "Walls".) Among them: "Exterior 2×6: 6 EA, 52 m, side 115.07 m², 21.158 m³"; "Interior 2×4:
  4 EA, 26 m, 65.368 m², 7.28 m³"; "Slab on grade: 1 EA, 137.82 m², 14.003 m³"; "Single swing door: 4 EA";
  "Double hung window: 8 EA"; "Thickened edge" footing 15.703 m², 3.191 m³.
- With the doors taken out, `compare()` gave: added 0, updated 0, same 48, gone 4 (the four door types).

**What they show.** H2, H3 and H4 are faults of the link, not of TakeoffCraft; a 0 clears a row within TakeoffCraft's own
rules; and TakeoffCraft's library already gives the building's rows an estimator can price.

## 7. Edges

- **500 items.** TakeoffCraft keeps the first 500 of a file. The app's rows, the building's rows and the zeros together
  can pass 500 in a large project. The zeros go in first-class (they correct totals), the rest is cut in order, and the
  status line says how many did not fit.
- **Rows the estimator deleted in Takeoff** are no longer in its state. Only keys TakeoffCraft still holds are set to 0,
  so a deleted row is not brought back as a 0. If the key returns with a quantity, it is added as a new row, correctly.
- **Count rows** keep their number in `given`, others in `qty` (`fixedqty.js:81-101`); every comparison reads the right one.
- **Units** change rates' meaning silently (4.8): the building's rows are metric, as ours are, whatever TakeoffCraft's
  length mode (D3).
- **The building's revision is not a cache key.** A new revision is the last one plus 1 (`bim/bim-model.js:41`); after an
  undo to an earlier building and a new change, the same number can stand for a different text. The cache is keyed on the
  IFC text itself.
- **The building's read fails** (an IFC the reader refuses): its last rows stay as they are (no zeros for `mt:` keys), and
  the status line says the building could not be read.
- **No building** (none yet, or it was removed): its `mt:` rows go to 0, as any vanished row.
- **Undo, and restoring a version from History,** put an earlier building back and announce only `model.changed`
  (4.13). So Takeoff listens to both events, and the building's text, not the event, says whether it changed.
- **2000 rows.** A takeoff holds at most 2000 rows; an import that would pass it is refused whole, and TakeoffCraft's
  state is left as it was (4.13). The status line then says Takeoff is full.
- **Takeoff not loaded yet:** nothing is sent; the first time it opens, it is sent as today.
- **A page opened from `file://`:** TakeoffCraft does not run there (`takeoffcraft-app.js:231`); nothing changes.
- **Undo in Takeoff:** each sync is one undo step there. Undoing it there lasts until the model next changes.
- **A wall type renamed in BIM** gives new keys (the key holds the type's name): the old rows go to 0 and new rows come,
  without rates. Autodesk Takeoff also takes off by type; the note in the status line names the change.
- **Our own events:** `takeoffCraftAppSend` emits `model.changed` itself (`takeoffcraft-app.js:167`). The listener ignores
  its own block's events, and a send whose items are the same as the last is skipped anyway.
- **A send to another app** (`what` ending in "sent") does not change our model and is ignored; a bring does and is not.

## 8. What the app already has (file and line)

| What | Where |
|---|---|
| The bus | `hub/hub.js:182` `hubOn`, `:183` `hubEmit` |
| `model.changed` on every save | `core/objects-save.js:95` |
| `building.changed` after an apply | `bim/bim-model.js:157` |
| The building as IFC text, its bytes | `bim/bim-model.js:16-18`, `:41`, `:165` `bimBldBytes` |
| The building's display solids | `bim/bim-model.js:145` |
| The app's own rows | `takeoff/takeoffcraft-app.js:58-99` `takeoffCraftAppQty` |
| The send, the sync, the signature of what was sent | `takeoffcraft-app.js:158-169`, `:171-177`; `A3D_TCA.sent` (`:25`) |
| The frame's first sync | `takeoffcraft-app.js:132` (`bimCraftDocReady`) |
| What is saved with the project for Takeoff | `io/craft-docs.js:31` (links `['sent']`), `:50` `bimCraftsLinks`, `:200` `bimCraftDocReady` |
| The project's name | `io/project-file.js:41` `bimFileStem` |
| The BIM apply | `bim/bimcraft-app.js:184-199` `bimCraftAppBring`, `:264-267` `bimCraftAppClose` |
| The tab switch | `ui/tool-palette.js:309`, `:313` |
| Loading an ES module from our ES5 code | `bim/bimcraft-core.js:24-28` (`new Function('u', 'return import(u);')`) |
| Detail's send and sync | `detail/detailcraft-app.js:170-181`, `:184-190` |
| The schedule panel's refresh | `sheets/presentation-panel.js:457`, `structure/analysis-properties.js:94` |
| TakeoffCraft: import, window API, model takeoff | `fixedqty.js:26`, `:38-109`; `takeoffcraft.js:756-772`; `modeltakeoff-takeoff.js:70-73`; `modeltakeoff/rows.js:71`, `:143`, `:169`, `:216`; `modeltakeoff/read.js:107` |

## 9. Risks and threats to validity

- **Node is not the browser.** e02 ran the library in Node without its worker. In the frame it runs the same reader through
  `openAsync`, in a worker; the numbers are the same code's, the timing will differ. The phase's browser check measures it.
- **TakeoffCraft's window API is "for tests and the console"** (`takeoffcraft.js:756`). An upstream release can change it.
  The adapter touches only `importQuantities`, `model.state.items` (read only) and the library's exported functions, and
  the phase's browser check covers each: it is the check to run again when an upstream update of TakeoffCraft lands.
- **The frame's module map.** The library is imported in the frame's own realm, so it shares TakeoffCraft's language
  catalog. Its folder is read from the frame's own script address, so a new TakeoffCraft version needs no change of ours.
- **Many small undo steps in Takeoff** while the model is being edited: one per settled change, after a short wait.
- **Zero rows accumulate** in a long project. TakeoffCraft's own tools remove rows; ours never does (D2).
- **H7 is from the code, not measured.**
- **One sample building.** e02's numbers are for one house written by BimCraft. A model written by another tool may carry
  fewer quantity sets; the reader then measures the shape (marked in each row's note).

## 10. What is still open (U)

- **Navisworks "Update from model"**: a page title from a search; not read.
- **The tab-switch timing (H7) in a browser**: not measured (Rule #1: no browser check without the owner). The phase's one
  browser check measures it. Measured at the close (2026-12-09, Chromium 158, `tests/e2e/bim_phase351_sync_check.mjs`):
  two walls drawn were in Takeoff 659 ms later, 600 ms of it the wait for the changes to stop; the sample building's rows
  by type 1080 ms after the apply.
- **Read time on a large building**: only the 53-element sample is in the repository.
- **BIM-mode steel in Detail** (4.11): needs each member's profile read from the IFC, a research of its own (D5).

## 11. The owner's decisions

Asked together, each with the recommendation first.

- **D1. How the building's rows are grouped in Takeoff.** (a) By type, automatically: each wall, slab, door and window type
  is a row with its count, length, area and volume (recommended: what an estimator prices, a rate per type). (b) By level.
  (c) By material.
- **D2. A row whose element is gone.** (a) Set to 0 (recommended: through TakeoffCraft's own import, one undo step, the
  rates and notes kept, the same row back if the element returns). (b) Removed from Takeoff (writes TakeoffCraft's state
  outside its import; rates lost).
- **D3. Units of the building's rows.** (a) Metric, as the app's own rows (recommended: a row never changes unit under its
  rate). (b) TakeoffCraft's length mode.
- **D4. When Takeoff follows the model.** (a) Live while Takeoff is loaded, shown or not, a moment after each change
  (recommended: split view and the saved project always match the model). (b) Live only while Takeoff is on screen, and
  on showing it. (c) Only on showing it (today).
- **D5. Detail.** (a) Detail follows the model live in this phase, the same way; BIM-mode steel into Detail in a later
  phase, after reading member profiles from the IFC is researched (recommended). (b) Both in this phase. (c) Neither.
- **D6. The project's name in Takeoff.** (a) Fixed at the first send and saved with the project, so renaming the project
  keeps the same rows (recommended). (b) Follows the name, as today (each rename duplicates the rows).

Answers (the owner, 2026-12-09): all as recommended, D1 to D6 each (a): "As recommended. Oh, just do it." The owner
also asked for the phase to be built at once, so Claude built every task, Cline's included.
Built and closed the same day: `docs/work-orders/v351/TASKS.md`, every task done; the browser check 15 of 15.

## 12. References

| Source | Address | What was read | Date | Level |
|---|---|---|---|---|
| The app | this repository, the files and lines in part 8 | the code paths named | 2026-12-08 | P |
| TakeoffCraft 0.13.0 browser edition (Apache-2.0), vendored | `runtime/takeoffcraft-app/0.13.0/assets/apps/takeoffcraft/0.13/` | `fixedqty.js` 24-109; `takeoffcraft.js` 756-772, 847; `project-ui.js` 61-72; `modeltakeoff-takeoff.js` 17-18, 70-93; `modeltakeoff/rows.js` 26-230; `modeltakeoff/read.js` 63-107 | 2026-12-08 | P |
| BimCraft 0.13.0 browser edition (Apache-2.0), vendored | `runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/` | `model-walls.js` 865-867; `samples/sample-house.ifc` | 2026-12-08 | P |
| buildingSMART, IFC 4.3 development, Qto_WallBaseQuantities | https://raw.githubusercontent.com/buildingSMART/IFC4.3.x-development/master/reference_schemas/psd/Qto_WallBaseQuantities.xml | the definitions of NetSideArea and GrossSideArea | 2026-12-08 | P |
| buildingSMART, the same, as a page | https://ifc43-docs.standards.buildingsmart.org/IFC/RELEASE/IFC4x3/HTML/lexical/Qto_WallBaseQuantities.htm | seen in a search; the XML above was read | 2026-12-08 | U |
| NIBS, IFC4x2 Bridge, Qto_WallBaseQuantities | https://www.nibs.org/files/docs/IFC4x2_Bridge/schema/ifcsharedbldgelements/qset/qto_wallbasequantities.htm | 404 | 2026-12-08 | refused |
| Autodesk, Revit help, "About Schedules" | https://help.autodesk.com/cloudhelp/2023/ENU/Revit-DocumentPresent/files/GUID-73090B70-8A13-4E12-909C-F25D724D5BA7.htm | "All schedules update automatically when you modify the model" | 2026-12-08 | P |
| Autodesk, Revit API reference 2026, DocumentChangedEventArgs | https://help.autodesk.com/cloudhelp/2026/ENU/Revit-API-MainReference/files/html/8fd170b2-df48-209b-438e-54ec7b01b664.htm | its methods | 2026-12-08 | P |
| The Building Coder, element events | https://raw.githubusercontent.com/jeremytammik/tbc/gh-pages/a/0340_element_events.htm | DocumentChanged is read-only; the Updater framework changes the model | 2026-12-08 | S |
| Autodesk, Takeoff help, "Upload Models" | https://help.autodesk.com/cloudhelp/ENU/Takeoff-Files/files/Upload_Models.html | the upload; nothing on versions | 2026-12-08 | P (silent) |
| Autodesk, Takeoff help, "Working with Existing Takeoff on Updated Sheets & Models" | https://help.autodesk.com/cloudhelp/ENU/Takeoff-Files/files/work-with-sheets-models/Updating_Outdated.html | the prompt: move the takeoff to the new version, or discard it | 2026-12-09 | P |
| Autodesk, Takeoff help, "Versions of Sheets & Models" | https://help.autodesk.com/cloudhelp/ENU/Takeoff-Files/files/work-with-sheets-models/Version_in_Sheets_Models.html | models tracked by file name and upload date; each upload a new version | 2026-12-09 | P |
| Autodesk, Takeoff help, "Comparing Sheets in the Takeoff Viewer" | https://help.autodesk.com/cloudhelp/ENU/Takeoff-Files/files/work-with-sheets-models/Compare_Sheets.html | "You can only compare 2D sheets in the Takeoff viewer" | 2026-12-09 | P |
| Autodesk construction blog, snapshots and comparison | https://www.autodesk.com/blogs/construction/have-you-tried-it-snapshots-and-robust-comparison-capabilities/ | a search summary: compare snapshots with the active takeoff | 2026-12-08 | U |
| Autodesk construction blog, preconstruction | https://www.autodesk.com/blogs/construction/autodesk-preconstruction-advantage/ | a search summary: move a takeoff to newer versions | 2026-12-08 | U |
| Autodesk Platform Services, 31 May 2022 | https://aps.autodesk.com/node/2254 | a search summary: a sample listing added, removed and changed items between versions | 2026-12-08 | U |
| Autodesk Navisworks 2015 help, "Update from model" | https://help.autodesk.com/cloudhelp/2015/ENU/Navisworks/files/GUID-D5BDA713-FAA7-475C-9321-B7912FCD2439.htm | the title, in a search | 2026-12-08 | U |
| Research protocol, reuse first | `docs/research/research-protocol.md`, `docs/research/reuse-first-integration.md` | the method this note follows | 2026-12-08 | P |
| V341's research | `docs/research/research-takeoffcraft.md` | how the link was built | 2026-12-08 | P |
