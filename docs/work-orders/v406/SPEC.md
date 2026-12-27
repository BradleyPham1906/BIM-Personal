# V406 spec: the left panel: five names and one list

Research: `docs/research/research-interface-order.md` (D3, answered as recommended). Mock-up: `docs/research/experiments/v402-interface/mockup.html`.
Implementation target: local `main`. Written by Claude, 2026-12-27. Cline reads this with TASKS.md; keep it exact and plain.
## 1. What it does for the user

The rail's icons get their names: **Project, Layers, Library, Analyze, Present**, and **Settings** at the foot. The Project panel is one list with five heads: Storeys, Views, Sheets, Schedules, Families, each with how many there are and one **Add** for what can be added. *Project model* stands in it once. A search over the list keeps each find under its head. The five panels have the same head, the same rows and the same spaces. The panel stays open, as V389 made it.

On a phone the rail is the row at the foot, names kept.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/ui/left-list.js` | new | the list as rows, and its search | Cline WO-01, WO-02; Claude C-00 |
| `src/js/engine/ui/project-browser.js`, `view-tabs.js`, `src/js/engine/bim/storeys-run.js` | changed | draw from it | Claude |
| `src/js/engine/ui/left-shell.js` (`A3D_SHELL_CLAIMS`), `revit-dock.js`, `src/css/shell/left-shell.css` | changed | the rail with names; new controls claimed | Claude |

(C-00 confirms the browser's file by `grep -rn 'function bimBrowserGroup' src/`.)

## 3. Data

`d = {storeys, views, sheets, schedules, families}`, each a list of `{id, name}`; a missing one is an empty one. `open = {storeys: 1, views: 1, ...}`.
A head: `{id, name, depth: 0, count, add, open}`; `add` is what its Add makes, `'storey'`, `'view'`, `'sheet'`, `'family'`, or `''` when it has none. A row: `{id, name, depth: 1, kind}`; `kind` is the head's id.

## 4. Functions

### `bimLlTree(d, open)` - `src/js/engine/ui/left-list.js` - WO-01
- **Returns:** rows. The five heads always, in the order Storeys, Views, Sheets, Schedules, Families; under an open head its things in their order.
- **Rules:** a thing whose id was already met under the same head is left out, and not counted. An empty head shows a count of 0. `open` is a true or false.

### `bimLlSeek(rows, q)` - `src/js/engine/ui/left-list.js` - WO-02
- **Takes:** rows as above, every head open; what was typed (may be null).
- **Returns:** the rows at depth 1 whose name holds `q`, spaces at its ends and capitals not counting, each group after its head. A head with no find is left out; a head's own name is not searched. An empty `q`: `rows` itself, the same list.

### Claude's
A storey's row keeps its area, its height and its menu (V391). A press on a view opens it; the one open is marked. Rename, remove and drag work as before. Two levels, never three.

## 5. Order of the work

C-00, WO-01, WO-02, C-03, C-04, C-05. After V404.

## 6. Not in this phase

Folders people make. The inside of Layers, Library, Analyze and Present, beyond the same head and rows.
