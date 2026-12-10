# V351 work orders: Takeoff follows the model

Spec: `SPEC.md` in this folder (part 5 has every function in full). Research: `docs/research/research-model-sync.md`.
The owner, 2026-12-09: "As recommended. Oh, just do it." So Claude built every task below, the `[Cline]` ones included,
on its branch, in the order given; the gate was not used. Implementation target, as written for Cline: local `main`. One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass),
`[skipped]` left for Claude. Claude's C-00 comes first: it makes the file WO-01 to WO-08 write into.

Every `[Cline]` task from WO-01 to WO-08: add its function to `src/js/engine/takeoff/takeoff-link.js`, below the file's
header comment and the earlier tasks' functions, and change nothing else: not another file, not the `import`/`export`
lines, not `canvas_v10.html` (the gate rebuilds it). WO-09 changes one function of `takeoffcraft-app.js` and nothing else.
ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names
listed; never a name from another file. Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v351/v351.test.mjs`, outside `npm test` while the orders are open, so `main` stays
green. They take their expected values from the spec, TakeoffCraft's own import (`fixedqty.js`, vendored) and the
research's experiments, not from an implementation. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v351/v351.test.mjs
    node --check src/js/engine/takeoff/takeoff-link.js
    npm test

Nothing calls these functions until Claude's C-11 and C-13. Scores are from `../ROUTING.md`.

Closed 2026-12-09, every task `[x]`: the 17 cases pass, and at the close they joined `npm test` in
`tests/unit/takeoff-link.test.mjs` with 9 cases of the wiring (C-11 to C-14); this folder's copy stays as the phase's record.
The browser check (C-15) passed 15 of 15. What was built where the spec was not exact is under each `[Claude]` task.

---

## [x] C-00 [Claude] The file for WO-01 to WO-08

- Make `src/js/engine/takeoff/takeoff-link.js` with its header comment only, its `<!-- @include -->` line in
  `src/index.html` right after `takeoff/takeoffcraft-app.js`, then `npm run modules` and the build.
- Claude's: `src/index.html` is a protected path.

---

## [x] WO-01 [Cline] `bimTakeoffHeld(items, app, project)`

- **Implement:** SPEC 5 WO-01 in full.
- **It must:** return the rows of `items` (TakeoffCraft's state) that our app made for this project, each as
  `{key, name, unit, qty, count}`, in order. Held: an object whose `origin` is an object with `app === app`,
  `project === project` (exact), a non-empty string `key`, and `type` `'fixed'`, or `type` `'count'` with `given !==
  undefined`. The number: `given` for a count row, else `qty`; 0 when not a number. `name`: `it.name` when a non-empty
  string, else the key. `unit`: `it.unit` when a string, else `''`. Not an array: `[]`.
- **Example:** a count row `{type: 'count', name: 'Doors, 900 x 2100 mm', unit: 'EA', given: 2, origin: {app: 'World BIM
  Platform', project: 'House', key: 'door:900x2100'}}` gives `{key: 'door:900x2100', name: 'Doors, 900 x 2100 mm', unit:
  'EA', qty: 2, count: true}`.
- **User path:** internal only (C-11 calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/takeoff/takeoff-link.js`, `docs/work-orders/v351/v351.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v351/v351.test.mjs`.
- **Distinguishing case:** reading `qty` for a count row gives 0 instead of 2; matching the project with case ignored
  holds a row of project `'house'` for `'House'`. Both are asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v351 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Cline] `bimTakeoffGone(held, items, keep)`

- **Implement:** SPEC 5 WO-02 in full.
- **It must:** return a 0 item for each held row with a number above 0 whose key (case ignored) is not among `items`'
  keys, in `held`'s order, each key once. Skip rows whose lowercased key starts with `keep` lowercased when `keep` is a
  non-empty string. A fixed row gives `{key, name, unit, qty: 0}`; a count row `{key, name, unit: 'EA', qty: 0, as:
  'count'}`. Non-arrays are taken as `[]`.
- **Example:** held `[{key: 'wall:200mm:area', name: 'Walls, 200 mm, area', unit: 'm²', qty: 18, count: false}]`, items
  `[{key: 'wall:250mm:area', qty: 18}]`, keep `''` gives `[{key: 'wall:200mm:area', name: 'Walls, 200 mm, area', unit:
  'm²', qty: 0}]`.
- **User path:** internal only (C-11 calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/takeoff/takeoff-link.js`, `docs/work-orders/v351/v351.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v351/v351.test.mjs`, one of them with TakeoffCraft's own
  `readQuantities` and `importQuantities`.
- **Distinguishing case:** a row already at 0 sent again; a key compared with case kept (`'Wall:200MM:area'` against
  `'wall:200mm:area'` is the same key in TakeoffCraft); `keep` ignored, which zeroes the building's rows when its read
  failed. All asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v351 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-03 [Cline] `bimTakeoffMerge(lists, zeros, max)`

- **Implement:** SPEC 5 WO-03 in full.
- **It must:** return `{items, cut}`: the real items of `lists` in order (each key once, case ignored, the first wins, a
  repeat not counted), then the zeros (none whose key is a real item's or an earlier zero's); at most `m` items, where
  `m` is `Math.floor(max)` for a number of 1 or more, else 500. The zeros are kept first: the first `m` zeros, then as
  many real items as there is room for. `cut`: the real items and zeros left out. The items are the objects given.
- **Example:** lists `[[a, b], [c]]`, zeros `[z]`, max 3 gives `{items: [a, b, z], cut: 1}`.
- **User path:** internal only (C-11 calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/takeoff/takeoff-link.js`, `docs/work-orders/v351/v351.test.mjs`
- **Budget:** 40
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v351/v351.test.mjs`, one of them the whole link through
  TakeoffCraft's own import (it uses WO-01 and WO-02 too).
- **Distinguishing case:** cutting the zeros before the real items leaves a vanished row counted; counting a repeated
  key as cut. Both asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v351 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-04 [Cline] `bimTakeoffChanges(held, items)`

- **Implement:** SPEC 5 WO-04 in full.
- **It must:** return `{added, updated, same, gone, changes}`. For each item with a string key and a number qty, against
  the held row with the same key (case ignored, the first wins): none and qty above 0, added; same qty and same unit,
  same; qty 0 where the held row was above 0, gone, with `{name, from, to: 0, unit}` in changes; otherwise updated, with
  `{name, from, to, unit}` in changes (`name` and `from` from the held row, `unit` from the item).
- **Example:** held `[{key: 'k', name: 'K', unit: 'm', qty: 4}]`, items `[{key: 'k', unit: 'm', qty: 6}]` gives
  `{added: 0, updated: 1, same: 0, gone: 0, changes: [{name: 'K', from: 4, to: 6, unit: 'm'}]}`.
- **User path:** internal only (C-11 calls it for the status line).
- **May use:** nothing.
- **Files:** `src/js/engine/takeoff/takeoff-link.js`, `docs/work-orders/v351/v351.test.mjs`
- **Budget:** 35
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v351/v351.test.mjs`.
- **Distinguishing case:** a 0 counted as updated instead of gone; a unit change with the same number counted as same.
  Both asserted.
- **Evidence:** the assertions in the `WO-04` cases.
- **Done when:** `python3 tools/gate.py check v351 WO-04` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-05 [Cline] `bimTakeoffStatus(ch, cut)`

- **Implement:** SPEC 5 WO-05 in full.
- **It must:** return `'Takeoff is up to date with the model'` when nothing was added, updated or gone; else
  `'Takeoff updated from the model: '` and the parts above 0, in order, joined with `', '`: `N new`, `N changed`,
  `N gone (set to 0)`. When `cut` is a number above 0, add `'. '`, the number, `' quantity'` or `' quantities'`, and
  `' did not fit (Takeoff takes 500 at a time)'`.
- **Example:** `({added: 1, updated: 3, same: 10, gone: 4}, 0)` gives `'Takeoff updated from the model: 1 new, 3
  changed, 4 gone (set to 0)'`.
- **User path:** Takeoff's status line, after C-11.
- **May use:** nothing.
- **Files:** `src/js/engine/takeoff/takeoff-link.js`, `docs/work-orders/v351/v351.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v351/v351.test.mjs`.
- **Distinguishing case:** "1 quantities"; listing a part that is 0. Both asserted.
- **Evidence:** the assertions in the `WO-05` cases.
- **Done when:** `python3 tools/gate.py check v351 WO-05` passes; then ship it.
- **Score:** 0+0+0+0+0+0 = 0.

---

## [x] WO-06 [Cline] `bimTakeoffProject(pinned, stem)`

- **Implement:** SPEC 5 WO-06 in full.
- **It must:** clean a string as TakeoffCraft does (each character U+0000 to U+001F and U+007F made a space, then trimmed,
  then its first 200 characters, then trimmed again); return the cleaned `pinned` when not empty, else the cleaned
  `stem` when not empty, else `'Project'`. Anything but a string cleans to `''`.
- **Example:** `('House', 'House v2')` gives `'House'`; `('  ', 'House v2')` gives `'House v2'`.
- **User path:** internal only (C-11 calls it; renaming the project then changes nothing in Takeoff).
- **May use:** nothing.
- **Files:** `src/js/engine/takeoff/takeoff-link.js`, `docs/work-orders/v351/v351.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-06 ...` in `docs/work-orders/v351/v351.test.mjs`.
- **Distinguishing case:** a name with a tab kept as it is (TakeoffCraft stores a space there, so the rows would never
  match again); cutting before trimming; a cut ending on a space left there (TakeoffCraft trims it). All asserted.
- **Evidence:** the assertions in the `WO-06` cases.
- **Done when:** `python3 tools/gate.py check v351 WO-06` passes; then ship it.
- **Score:** 0+0+0+0+0+0 = 0.

---

## [x] WO-07 [Cline] `bimTakeoffCore(src)`

- **Implement:** SPEC 5 WO-07 in full.
- **It must:** return the folder of a script's address, ending in `/`: the address up to its first `?` or `#`, then up to
  and including its last `/`. `''` for anything but a string, an address not ending in `.js` (before `?` or `#`), or one
  with no `/`.
- **Example:** `'./assets/apps/takeoffcraft/0.13/takeoffcraft.js'` gives `'./assets/apps/takeoffcraft/0.13/'`.
- **User path:** internal only (C-10 calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/takeoff/takeoff-link.js`, `docs/work-orders/v351/v351.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-07 ...` in `docs/work-orders/v351/v351.test.mjs`.
- **Distinguishing case:** a `/` inside the query (`'a/b.js?x=/c'`) taken as the last one. Asserted.
- **Evidence:** the assertions in the `WO-07` cases.
- **Done when:** `python3 tools/gate.py check v351 WO-07` passes; then ship it.
- **Score:** 0+0+0+0+0+0 = 0.

---

## [x] WO-08 [Cline] `bimLinkDue(ev, self)`

- **Implement:** SPEC 5 WO-08 in full.
- **It must:** return true when a bus event's data means the model may have changed for the listener `self`: true for
  anything but an object; false when `self` is a non-empty string and `ev.block === self`; false when `ev.what` is a
  string ending in `' sent'`; true otherwise.
- **Example:** `({block: 'cadcraft', what: 'drawing brought'}, 'takeoffcraft')` gives true; `({block: 'cadcraft',
  what: 'drawing sent'}, 'takeoffcraft')` gives false.
- **User path:** internal only (C-13 calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/takeoff/takeoff-link.js`, `docs/work-orders/v351/v351.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-08 ...` in `docs/work-orders/v351/v351.test.mjs`.
- **Distinguishing case:** `saveSoon`'s `{}` taken as no change; `'sent'` alone (no space before it) taken as a send.
  Both asserted.
- **Evidence:** the assertions in the `WO-08` cases.
- **Done when:** `python3 tools/gate.py check v351 WO-08` passes; then ship it.
- **Score:** 0+0+0+0+0+0 = 0.

---

## [x] WO-09 [Cline] `takeoffCraftAppQty` leaves the BIM mode's building out

- **Implement:** SPEC 5 WO-09: in `takeoffCraftAppQty(objs, project, made)` (`src/js/engine/takeoff/takeoffcraft-app.js`),
  skip an object whose `bim.building` is true, next to the existing `if(!b||!b.type)continue;`. Nothing else changes.
- **It must:** give no rows for the building's display solids (no `wall:0mm:...`, no `door:0x0`, no `floor:...` from
  them), and the same rows as before for everything else.
- **Example:** a 200 mm wall drawn in the app and a building wall from the BIM mode give the wall's three rows
  (`wall:200mm:area`, `:length`, `:volume`) and nothing more.
- **User path:** Takeoff tab: after the BIM mode's building is applied, no "Walls, 0 mm" row is made.
- **May use:** nothing new.
- **Files:** `src/js/engine/takeoff/takeoffcraft-app.js`, `docs/work-orders/v351/v351.test.mjs`
- **Budget:** 3
- **Test:** the cases named `WO-09 ...` in `docs/work-orders/v351/v351.test.mjs`, and `tests/unit/takeoffcraft-app.test.mjs`
  unchanged.
- **Distinguishing case:** skipping every `bim.imported` object, which would drop an imported wall that has its sizes.
  Asserted.
- **Evidence:** the assertions in the `WO-09` cases.
- **Done when:** `python3 tools/gate.py check v351 WO-09` passes; then ship it.
- **Score:** 0+0+0+0+0+0 = 0.

---

## [x] C-10 [Claude] The building's rows from TakeoffCraft's own library

- SPEC 6 C-10: `bimTakeoffBuilding()` in `src/js/engine/takeoff/takeoff-model.js` (new; its include line, `npm run
  modules`). Claude's: asynchronous, loads modules in another frame's realm, reads the owner's building.
- **Built:** `bimTakeoffBuilding()` and `bimTakeoffMods(w)` (TakeoffCraft's five modules, imported in its frame's realm
  once per frame window, through a function made by the frame's `Function`). The building's text is kept with its items;
  a read that failed is not tried again for the same text in the same frame. A failure toasts once per text.

---

## [x] C-11 [Claude] The send with the link

- SPEC 6 C-11: `takeoffCraftAppSend` and `takeoffCraftAppSyncIn` use WO-01 to WO-06 and C-10; the send returns a
  Promise; its callers and the V341 browser check still pass. Claude's: crosses files, asynchronous, another app's state.
- **Built:** `takeoffCraftAppFile` (the sending worked out after the BIM wait and the building's read),
  `takeoffCraftAppPush(always)` (one import; skipped when nothing is new and no row goes to 0, unless `always`; dropped
  when the frame or the project changed while it waited), `takeoffCraftAppQueue(always)` (one sending at a time, one more
  after it for anything asked meanwhile), `takeoffCraftAppSend()` = the queue with `always`, `takeoffCraftAppSyncIn()` =
  the queue without it; both return a Promise of the number sent. `takeoffCraftAppLoad` clears `project` and `sent` (a
  fresh frame; the project's own come back with its work). Status lines: WO-05's, "Waiting for BIM's changes to reach the
  model...", "Takeoff is full: it holds at most 2000 rows. Remove some there, then send again.".

---

## [x] C-12 [Claude] Wait for a BIM apply in flight

- SPEC 6 C-12: `bimCraftAppPending()` in `src/js/engine/bim/bimcraft-app.js`. Claude's: asynchronous, the owner's
  building.
- **Built:** `A3D_BCA.applying` holds `bimCraftAppBring`'s promise until it settles; `bimCraftAppPending()` returns it,
  or `null` when nothing is in flight (the spec said a resolved promise: `null` lets the send say it waits only when it
  does).

---

## [x] C-13 [Claude] Takeoff and Detail hear the bus

- SPEC 6 C-13: `bimLinkLive()` in `src/js/engine/hub/hub-live.js` (new), run once at start; 600 ms after the last change.
  Claude's: shared state, cross-file wiring.
- **Built:** `src/js/engine/hub/hub-live.js`: `A3D_HUBLIVE` (not `A3D_LIVE`, which `sheets/live-sources.js` uses),
  `HUB_LIVE_APPS`, `bimLinkHeard(ev)` (a timer per app, set only when the app is loaded and following, so nothing waits
  in Node or before a frame opens), `bimLinkRun(id)` (checks `bimCraftDocLive` when the timer fires), `bimLinkLive()`.

---

## [x] C-14 [Claude] The pinned project name saved with the project

- SPEC 6 C-14: `io/craft-docs.js:31` links `['sent', 'project']`; `A3D_TCA.project`. Claude's: saving and loading the
  owner's files.
- **Built:** the links `['sent', 'project']`, and `bimCraftDocLive(id)` in `io/craft-docs.js`: the frame is ready, not being
  restored or kept, and holds the active project's work.

---

## [x] C-15 [Claude] The browser check

- SPEC 6 C-15: `tests/e2e/bim_phase351_sync_check.mjs`, once, before the phase closes (Rule #1).
- **Built:** `tests/e2e/bim_phase351_sync_check.mjs`, 15 of 15 on 2026-12-09 (Chromium 158). The model is changed
  through the app's own code (its wall, door and column builders, Properties' wall rebuild, Delete, the title block, the
  type assignment, `bimBldCommit` as BIM's Apply), each passing the bus as a drawn change does. Measured: two walls in
  Takeoff 659 ms after they were drawn (600 ms of it the wait for the changes to stop); the sample building's rows by
  type 1080 ms after the apply.

---

## [x] C-16 [Claude] The tests and the records

- SPEC 6 C-16: the V351 tests to `tests/unit/takeoff-link.test.mjs`; `npm run modules`; the build; `npm test`;
  `npm run check`; the engineering log, the guide, `QUEUE.md`, `PIPELINE.md`, Notion.
- **Built:** `tests/unit/takeoff-link.test.mjs` (26 cases: the 17 above and 9 of the wiring); 682 unit tests pass;
  `npm run check` passes. The phase marker `window.__acad3dV351`.
