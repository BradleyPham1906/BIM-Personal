# V405 spec: the toolbar: an icon, a name, and groups

Research: `docs/research/research-interface-order.md` (the owner's decisions: D1, open). Mock-up: `docs/research/experiments/v402-interface/mockup.html`.
Implementation target: local `main`. Written by Claude, 2026-12-27. Cline reads this with TASKS.md; keep it exact and plain.
## 1. What it does for the user

The bar at the foot reads at a glance. Each tool is an icon with its name under it. Thin lines part the groups: pick, make, change, know. A tool with a small arrow holds its variants, and the one used last is on top. Resting on a tool says what it does and its key. At most nine tools and All tools.

On a phone the first ones that fit are there, the rest under All tools. At the left or right edge (V394) the same bar stands in a column.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/ui/tool-groups.js` | new | the groups of each step, and three functions | Claude C-00 (the data), Cline WO-01 to WO-03 |
| `src/js/engine/ui/tool-icons.js` | new | an icon for the tools `a3drIcon()` has none for, drawn here on the same 24 grid | Claude |
| `src/js/engine/ui/clean-tools.js`, `clean-screen.js`, `tool-place.js` | changed | read the groups | Claude |

## 3. Data

A tool: `{name, id, icon, lit, more}`; `lit`, the drawing tools it lights for, and `more`, its variants (each `{name, id, icon}`), may be missing. A step: a list of groups, a group a list of tools.

| Step | Pick | Make | Change | Know |
|---|---|---|---|---|
| Program | | Rooms; Relations (the bubbles) | | Areas |
| Site | Address | Lots (draw the lot; split the lot; merge two lots) | Zoning | Map (around it; data layers), Survey, Measure |
| Mass | Select | Mass (draw; box; the ready templates) | Push, Copy (array; to the storey above) | Use, Cost, Measure |
| Building | Select | Wall, Door, Window (openings on a facade; facade generator), Room, Stair | Make (make building; make it again) | Measure |
| Analyze | Check all | Sun (sun hours; solar), Shadow, Wind, Rain, Traffic | | Options |
| Present | Present | Rendered, Walk, Section | Sheets | Export, Print |

Measure holds distance and area (`inqdist`, `inqarea`). A role's own tools (V377, `BIM_CS_ROLES`) go first in *Make*. C-00 looks up each id in the command catalogue; a tool that has none there is not invented, it is left out and named in TASKS.
Kept in the browser: `used`, `{slot id: variant id}`.

## 4. Functions

### `bimTgPick(tool, used)` - `src/js/engine/ui/tool-groups.js` - WO-01
- **Takes:** a tool; `used`.
- **Returns:** `{slot, name, id, icon, more}`: `slot` is the tool's own id; `name`, `id` and `icon` are those of the variant whose id is `used[tool.id]`, or the tool's own when there is none; `more` is how many variants it has, 0 with none.

### `bimTgRow(groups, has, n)` - `src/js/engine/ui/tool-groups.js` - WO-02
- **Takes:** the groups; `has(id)`, whether the tool is there now; `n`, how many tools fit.
- **Returns:** `{row, more}`. `row`: the first `n` tools that are there, the same objects, with `{line: true}` between two groups that both show something; never at an end, never two together. `more`: the other tools that are there, in order, with no lines.
- **Rules:** a line does not count toward `n`. A tool that is not there is in neither.

### `bimTgTip(name, key, hint)` - `src/js/engine/ui/tool-groups.js` - WO-03
- **Returns:** `Name (KEY): hint`. No key: no brackets. No hint: no colon.
- **Example:** `bimTgTip('Wall', 'WA', 'draw a wall by its ends')` returns `'Wall (WA): draw a wall by its ends'`.

### Claude's
A press runs what is on the button; the arrow, a held press, or the down key opens the variants. Arrow keys move along the bar, one Tab stop for all of it (`role="toolbar"`). Tools are 48 px high, 44 at least under a finger. `bimFbFit` (V402) gives `n`.

## 5. Order of the work

C-00, WO-01 to WO-03, C-04, C-05, C-06. V402 and V404 first.

## 6. Not in this phase

A bar people arrange themselves. New tools. A sister app's own toolbar.
