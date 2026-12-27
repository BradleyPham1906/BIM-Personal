# V408 spec: All tools: seven tabs

Research: `docs/research/research-interface-order.md` (the owner's decisions: D5, open). Mock-up: `docs/research/experiments/v402-interface/mockup.html`.
Implementation target: local `main`. Written by Claude, 2026-12-27. Cline reads this with TASKS.md; keep it exact and plain.
## 1. What it does for the user

All tools opens seven tabs, not sixteen: **Build, Draw, Modify, Annotate, Site, View, Project**. Each tool is drawn once on a tab. While a sister app's view is open its own tab stands last, marked, and goes when the view does. Pinned (V377), the ribbon has the same seven.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/ui/all-tools.js` | new | the map of tabs, and two functions | Claude C-00 (the map), Cline WO-01, WO-02 |
| `src/js/engine/ui/ribbon.js`, `ws-ribbon.js`, `workspaces.js` | changed | read it | Claude |

## 3. Data

`BIM_AT_MAP`, a list of `[id, name, [source tab ids]]`:

| Tab | From `A3DR_TABS` |
|---|---|
| Build | `arch`, `struct` |
| Draw | `a3ddraft` |
| Modify | `a3dmodify` |
| Annotate | `a3dannotate` |
| Site | `a3dmassing` |
| View | `a3dview` |
| Project | `a3dinsert`, `a3dmanage` |

A source tab: `{id, name, panels, craft}`. `craft` is missing on our own tabs; on a sister app's it is the id of the view it belongs to (C-00 sets it from the ribbon's model). A panel: `{t, big, small}`; `big`, a list of `{act, label, menu}`, and `small`, a list of acts, may be missing.

## 4. Functions

### `bimAtPanels(panels)` - `src/js/engine/ui/all-tools.js` - WO-01
- **Returns:** a new list of `{t, big, small}`, both lists always there. Panels of the same title become one, at the place of the first. An act met before, in any panel, big or small, is not drawn again. A panel left with nothing is not there.
- **Rules:** within a panel its big ones are met before its small ones. What was given is not changed.

### `bimAtTabs(tabs, map, view)` - `src/js/engine/ui/all-tools.js` - WO-02
- **Returns:** a list of `{id, name, panels}`: one for each row of the map, in its order, with the panels of its source tabs together, through `bimAtPanels`. A row with no panels is not there. Then each tab not named in the map whose `craft` is `view`, as `{id, name, panels, now: true}`, its panels untouched.
- **Rules:** a source id that is not in `tabs` is passed over. A tab with no `craft` that the map does not name is not shown; Claude's test makes sure there is none.
- **Uses:** `bimAtPanels`.

### Claude's
The workspaces (V347b) stop choosing tabs, since seven fit everywhere; what else they set (panels, bars) stays. A disabled tool that has never worked (`A3DR_UNIMPL`) is not drawn; Find says it is not built yet.

## 5. Order of the work

C-00, WO-01, WO-02, C-03, C-04. After V404.

## 6. Not in this phase

New tools. The sister apps' own ribbons.
