# V351 spec: Takeoff follows the model

Research: `docs/research/research-model-sync.md` (parts 4 to 7; its experiments in
`docs/research/experiments/v351-sync/`; its second reader in 4.13). The owner's decisions D1 to D6 (research part 11)
were answered on 2026-12-09: all as recommended ("As recommended. Oh, just do it."), and the phase built at once by
Claude, Cline's tasks included. Written by Claude, 2026-12-09. Built and closed the same day: `TASKS.md` says what was
built where this was not exact.

## 1. The decisions (the owner, 2026-12-09: all as recommended)

- **D1** The building's rows are grouped by type: each wall, slab, door and window type is a row with its count, length,
  area and volume (TakeoffCraft's `groupRows(model, {by: 'type'})`).
- **D2** A row whose element is gone is set to 0 through TakeoffCraft's own import. Nothing is ever removed from Takeoff.
- **D3** The building's rows are metric, as the app's own rows are.
- **D4** Takeoff follows the model while it is loaded, shown or not: 600 ms after the last change.
- **D5** Detail follows the model the same way in this phase. BIM-mode steel into Detail is a later phase.
- **D6** The project's name in Takeoff is fixed at the first send and saved with the project.

## 2. What it does for the user

- Draw or change something in the app, or apply a change from the BIM mode: Takeoff's rows change by themselves, a moment
  later, whether Takeoff is on screen (split view) or not. The same goes for Detail's members.
- The BIM mode's building comes into Takeoff as an estimator wants it: a row per wall type, slab type, door type and
  window type, with real lengths, areas and volumes, taken from the building's own IFC quantity sets. Its ceilings,
  footings and beams come too. No more "Walls, 0 mm" or "Doors, 0 x 0 mm".
- A wall type resized, a door deleted: the old row goes to 0 instead of being counted twice. The estimator's rates on it
  stay, and come back into use if the element returns.
- Renaming the project changes nothing in Takeoff.
- Takeoff's status line says what changed: "Takeoff updated from the model: 1 new, 3 changed, 4 gone (set to 0)".
- The same on phone, tablet and desktop: nothing new to tap; the link works by itself.

## 3. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/takeoff/takeoff-link.js` | new, right after `takeoff/takeoffcraft-app.js` in `src/index.html` | 8 pure functions (part 5) | Claude makes the file (C-00); Cline writes WO-01 to WO-08 |
| `src/js/engine/takeoff/takeoffcraft-app.js` | changed | the building's display solids skipped (WO-09); the send with the link (C-11) | Cline (WO-09), Claude (C-11) |
| `src/js/engine/takeoff/takeoff-model.js` | new | `bimTakeoffBuilding`: the building's rows from TakeoffCraft's own library (C-10) | Claude |
| `src/js/engine/bim/bimcraft-app.js` | changed | the BIM apply in flight, `bimCraftAppPending` (C-12) | Claude |
| `src/js/engine/hub/hub-live.js` | new | `bimLinkLive`: Takeoff and Detail hear the bus (C-13) | Claude |
| `src/js/engine/io/craft-docs.js` | changed | the pinned project name saved with the project (C-14) | Claude |
| `docs/work-orders/v351/v351.test.mjs` | new | the tests of WO-01 to WO-09 | Claude (done) |
| `tests/e2e/bim_phase351_sync_check.mjs` | new | the one browser check (C-15) | Claude |

## 4. Data

- **A quantities item**, what TakeoffCraft's import reads (`fixedqty.js:38-61`): `{key, name, unit, qty, as?}`. The key
  matches `/^[a-z0-9][a-z0-9:._-]{0,79}$/i`; qty is a number, 0 or more. A count has `as: 'count'`, unit `'EA'` and a
  whole number. Example: `{key: 'door:900x2100', name: 'Doors, 900 x 2100 mm', unit: 'EA', qty: 2, as: 'count'}`.
- **A quantities file**: `{format: 'cadcraft-quantities', version: 1, app: 'World BIM Platform', project, made, items}`.
  TakeoffCraft keeps its first 500 items (`QTY_MAX_ITEMS`).
- **TakeoffCraft's row**, read from `window.takeoffcraft.model.state.items`, never written: `{id, name, type, unit, qty?,
  given?, origin?: {app, project, key, at}}`. A row made by an import has `origin`. A fixed row keeps its number in `qty`;
  a count row in `given` (`fixedqty.js:81-101`).
- **A held row** (WO-01): `{key, name, unit, qty, count}`, one of TakeoffCraft's rows that our app made for this project.
  `qty` is its number, whichever field it is in; `count` is true for a count row.
- **A change summary** (WO-04): `{added, updated, same, gone, changes: [{name, from, to, unit}]}`.
- **A bus event's data**, the second argument of `hubEmit(name, data)`: `{}` from `saveSoon`; `{block, what, ...}` from a
  sister app's send ("... sent") or bring ("... brought"); `{rev}` from `building.changed`.

## 5. Functions, `src/js/engine/takeoff/takeoff-link.js`

ES5: `var` and `function` only. Every function is pure: it never changes what it is given, and uses no name from another
file. "A number" means `typeof x === 'number'` and finite. "Lowercased" means `String(x).toLowerCase()`. "An object" means
`x !== null && typeof x === 'object'`.

- **WO-01** `bimTakeoffHeld(items, app, project)`: the rows TakeoffCraft holds that our app made for this project.
  - items not an array: `[]`.
  - An element `it` is held when all of these are true: it is an object; `it.origin` is an object;
    `it.origin.app === app`; `it.origin.project === project`; `it.origin.key` is a string and not `''`; and `it.type` is
    `'fixed'`, or `it.type` is `'count'` and `it.given !== undefined` (TakeoffCraft's own rule, `fixedqty.js:63-65`).
  - Its number: `it.given` for a count row, else `it.qty`; 0 when that is not a number.
  - Each held row, in the order of items: `{key: it.origin.key, name: it.name if a non-empty string else it.origin.key,
    unit: it.unit if a string else '', qty: its number, count: it.type === 'count'}`.
- **WO-02** `bimTakeoffGone(held, items, keep)`: a 0 for each held row whose key the model no longer gives.
  - held or items not an array: taken as `[]`.
  - The keys now: the lowercased `key` of each element of items that is an object with a string key.
  - k: keep lowercased when keep is a non-empty string, else `''`.
  - For each element h of held, in order, skip it when: h is not an object; h.key is not a non-empty string; h.qty is not
    a number above 0 (already 0); its lowercased key is among the keys now; k is not `''` and its lowercased key starts
    with k (the building could not be read: its rows are kept); or its lowercased key was already returned.
  - Otherwise return `{key: h.key, name: h.name, unit: h.unit, qty: 0}`, or for a count row (h.count true)
    `{key: h.key, name: h.name, unit: 'EA', qty: 0, as: 'count'}`.
- **WO-03** `bimTakeoffMerge(lists, zeros, max)`: one file's items, at most max, the zeros kept first.
  - m: `Math.floor(max)` when max is a number of 1 or more, else 500.
  - The real items: for each element of lists that is an array (lists not an array: none), each element in order that is
    an object with a string key, unless its lowercased key was already taken (the first wins; a repeat is not counted).
  - The zeros: each element of zeros (not an array: none) that is an object with a string key whose lowercased key is
    neither a real item's nor an earlier zero's.
  - Kept zeros: the first m zeros. Room: m minus the kept zeros.
  - Returns `{items: the first room real items, then the kept zeros; cut: the real items left out plus the zeros left
    out}`. The items are the objects given, not copies.
- **WO-04** `bimTakeoffChanges(held, items)`: what sending items does to the held rows.
  - From held (not an array: `[]`): each element that is an object with a string key, by its lowercased key (the first
    wins).
  - Start from `{added: 0, updated: 0, same: 0, gone: 0, changes: []}`.
  - For each element q of items (not an array: none) that is an object with a string key and a number qty; h is the held
    row with its lowercased key:
    - no h, and q.qty above 0: added + 1 (no h and 0: nothing);
    - h, `h.qty === q.qty` and `h.unit === q.unit`: same + 1;
    - h, q.qty 0 and h.qty above 0: gone + 1, and `{name: h.name, from: h.qty, to: 0, unit: q.unit}` added to changes;
    - h otherwise: updated + 1, and `{name: h.name, from: h.qty, to: q.qty, unit: q.unit}` added to changes.
- **WO-05** `bimTakeoffStatus(ch, cut)`: the status line's text.
  - a, u, g: ch.added, ch.updated, ch.gone, each when ch is an object and it is a number, else 0.
  - The parts, in this order, only those above 0: a + `' new'`; u + `' changed'`; g + `' gone (set to 0)'`.
  - No part: `'Takeoff is up to date with the model'`. Else `'Takeoff updated from the model: '` and the parts joined
    with `', '`.
  - n: cut when it is a number above 0, else 0. n above 0: add `'. '`, n, `' quantity'` when n is 1 else
    `' quantities'`, and `' did not fit (Takeoff takes 500 at a time)'`.
- **WO-06** `bimTakeoffProject(pinned, stem)`: the project name to send.
  - clean(v): for a string, every character from U+0000 to U+001F and U+007F replaced by a space, then trimmed, then cut
    to its first 200 characters, then trimmed again; for anything else `''`. This is TakeoffCraft's own rule
    (`fixedqty.js:28`, `:42`) made to leave its own result unchanged, so the name sent is the name it keeps, every time
    (a cut can end on a space, which TakeoffCraft would trim on the next send).
  - Returns clean(pinned) when not `''`; else clean(stem) when not `''`; else `'Project'`.
- **WO-07** `bimTakeoffCore(src)`: the folder of TakeoffCraft's main script, from its address.
  - src not a string: `''`.
  - u: src up to its first `?` or `#`, whichever comes first (all of it when it has neither).
  - u not ending in `.js`: `''`. u with no `/`: `''`.
  - Returns u up to and including its last `/`.
- **WO-08** `bimLinkDue(ev, self)`: whether a bus event means the model may have changed for the listener self.
  - ev not an object: true (`saveSoon`'s `{}` is an object; it gives true by the last rule).
  - self a non-empty string and `ev.block === self`: false (its own send).
  - ev.what a string ending in `' sent'`: false (a sister app was sent our model; ours did not change).
  - Otherwise true.

**WO-09**, in `src/js/engine/takeoff/takeoffcraft-app.js`: `takeoffCraftAppQty` skips an object whose `bim.building` is
true. Those are the BIM mode's building, drawn for display without sizes (`bim/bim-model.js:145`); its rows come from its
IFC (C-10). Nothing else in the function changes.

## 6. Claude's tasks

- **C-00** Make `src/js/engine/takeoff/takeoff-link.js` with its header comment only; its `<!-- @include -->` line in
  `src/index.html` right after `takeoff/takeoffcraft-app.js`; `npm run modules`; the build. Before WO-01.
- **C-10** `bimTakeoffBuilding()` in `src/js/engine/takeoff/takeoff-model.js` (new): a Promise of the building's items;
  `[]` when there is no building; `null` when it could not be read.
  - The IFC: `A3D.bimModel.ifc` (`bim/bim-model.js:165` `bimBldBytes` for its bytes). Kept with its items: the same text
    again gives the same items without reading; a read in flight for the same text is shared. Never keyed on `rev`
    (research 7).
  - In TakeoffCraft's frame, in its own realm: the main module script's `src` through `bimTakeoffCore`; a function made
    by the frame's `Function`, `return import(u);` (as `bim/bimcraft-core.js:28`), imports `ifc/api.js`,
    `ifc/open-async.js`, `modeltakeoff/read.js`, `modeltakeoff/rows.js` and `i18n.js` from that folder, so they are
    TakeoffCraft's own module instances and its language catalog.
  - `readModel(WebIFC, bytes, {openAsync: openIfcAsync, transfer: true})` as TakeoffCraft's dialog does
    (`modeltakeoff-takeoff.js:70-73`); `groupRows(model, {by: 'type'})` (D1); `quantityItems(rows, {t, units:
    'metric'})` (D3).
  - A failure: `console.warn('[Takeoff] the building could not be read', e)`, one toast per building text, and `null`.
- **C-11** The send, `takeoffCraftAppSend` (`takeoffcraft-app.js:158-169`), and `takeoffCraftAppSyncIn` (`:171-177`):
  - project: `bimTakeoffProject(A3D_TCA.project, bimFileStem())`, kept in `A3D_TCA.project` (`''` at first, `:25`).
  - own: `takeoffCraftAppQty(A3D.objs, project).items` (WO-09 leaves the building out).
  - Then `bimCraftAppPending()` (C-12) and `bimTakeoffBuilding()` (C-10). held:
    `bimTakeoffHeld(window.takeoffcraft.model.state.items, TAKEOFF_CRAFT_APP.app, project)`. zeros:
    `bimTakeoffGone(held, own and the building's items, 'mt:' when the building's read failed, else '')`. The file:
    `bimTakeoffMerge([own, building or []], zeros, 500)`.
  - Skipped, as today, when the real items' signature (`takeoffCraftAppSig`) is the last one sent and there are no
    zeros: the estimator's own edits in Takeoff are never fought.
  - One `importQuantities` (one undo step there); `A3D_TCA.sent`; the status line from
    `bimTakeoffStatus(bimTakeoffChanges(held, items), cut)`, or "Takeoff is full" when the import is refused at 2000
    rows; `hubEmit('model.changed', {block: 'takeoffcraft', what: 'quantities sent', n})` as now.
  - It now returns a Promise of the number sent. Its callers: `takeoffCraftAppSyncIn`, the act `send` (`:242`) and the
    test hook `window.__a3dTakeoffCraft.send` (`testing/hooks-drawing.js:475`).
- **C-12** `bimCraftAppPending()` in `bim/bimcraft-app.js`: `bimCraftAppBring` keeps its promise in `A3D_BCA.applying`
  until it settles; `bimCraftAppPending()` returns it, or `null` when nothing is in flight (as built; this said a resolved
  promise first). While it waits, Takeoff's status says
  "Waiting for BIM's changes to reach the model".
- **C-13** `bimLinkLive()` in `src/js/engine/hub/hub-live.js` (new), run once at start: `hubOn('model.changed')` and
  `hubOn('building.changed')`. For Takeoff (`A3D_TCA.ready && A3D_TCA.auto`, `bimLinkDue(ev, 'takeoffcraft')`) and Detail
  (`A3D_DTC.ready && A3D_DTC.auto`, `bimLinkDue(ev, 'detailcraft')`), each its own timer: its sync
  (`takeoffCraftAppSyncIn`, `detailCraftAppSyncIn`) runs 600 ms after the last such event (D4, D5).
- **C-14** The pinned name saved with the project: `io/craft-docs.js:31` links `['sent', 'project']`. A project saved
  before V351 has none, so its name is the file's, as before, and no row is made twice.
- **C-15** The browser check, `tests/e2e/bim_phase351_sync_check.mjs`, once (Rule #1: a phase's new interface):
  - two walls drawn in the app with Takeoff in split view: its rows change without its tab being shown; the walls made
    250 mm: the 200 mm rows go to 0; a door deleted: its row goes to 0;
  - the project renamed and a wall changed: no row made twice;
  - BimCraft's sample building applied in the BIM mode, then Takeoff: rows by type with sizes ("Exterior 2×6"), no
    "Walls, 0 mm", the doors and windows by type; measured: the time from the apply to the rows;
  - a steel W column drawn: it reaches Detail without its tab being shown;
  - the status line's text; no console errors.
- **C-16** The close: the V351 tests to `tests/unit/takeoff-link.test.mjs`; `npm run modules`; the build; `npm test`;
  `npm run check`; the engineering log, the guide's Takeoff page, `QUEUE.md`, `PIPELINE.md`, Notion.

## 7. Order of the work

C-00 first. Then WO-01 to WO-09 in order (WO-09 can go at any point: alone, it stops the wrong "0 mm" rows). Then C-10,
C-11, C-12, C-13, C-14, then C-15 and C-16.

## 8. Not in this phase

- BIM-mode steel into Detail: each member's profile read from the IFC (D5; research 4.11).
- The app's own schedule panel showing the building's sizes (it is live already; the building's display solids carry no
  sizes, research 4.1).
- Removing rows from Takeoff (D2), and units other than metric for the building's rows (D3).
- The other sister apps' links (CAD, Civil, Parts, Model, Markup): unchanged (V337 to V343).
