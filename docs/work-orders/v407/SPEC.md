# V407 spec: the right side: one panel, four tabs

Research: `docs/research/research-interface-order.md` (the owner's decision D2: as recommended). Mock-up: `docs/research/experiments/v402-interface/mockup.html`.
Implementation target: local `main`. Written by Claude, 2026-12-27, and built by Claude the same day.
## 1. What it does for the user

The selected thing always answers in the same place. Properties, Areas, Results and the Assistant become tabs of one panel, fixed to the right edge beside the drawing and not over it. Its edge is dragged to size it. Press a thing: Properties. Ask the Assistant and press another thing: the Assistant stays, and knows what is selected. Shut, it leaves the whole width to the drawing; the button at the right of the top bar brings it back.

In Properties what a person changes most is first: use, storeys, size; how it is filed is last.

On a phone it is a sheet from the foot, as Properties is now.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/ui/right-tabs.js` | new | which tab, how wide, the order of the groups | Cline WO-01 to WO-03; Claude C-00 |
| `src/js/engine/ui/clean-screen.js` (`bimCsRight`), `src/js/engine/properties/palette.js`, `src/js/engine/bim/area-panel-run.js`, `src/js/engine/ai/` (its panel) | changed | drawn in the one place | Claude |
| `src/css/shell/clean-screen.css`, `assist.css` | changed | one width, `--right-w`, in place of `--cs-props` and `--a3d-as-w` | Claude |

## 3. Data

State: `{sel, shut, asked, building, results}`: the id selected; the id Properties was shut for; the tab pressed last (`'props' 'areas' 'results' 'assistant'`, or missing); whether there is a building; whether an analysis has an answer.
A group of Properties: `{title, rows, ...}`, `rows` a count.
The order, `BIM_RP_FIRST`: Usage, Program, Dimensions, Constraints, Materials and Finishes, Graphics; then the rest as they come; Identity Data, IFC, History and Draw order last (Claude's wiring moves those).

## 4. Functions

### `bimRpTabs(s)` - `src/js/engine/ui/right-tabs.js` - WO-01
- **Returns:** `{open, tabs}`; `tabs`, a list of `{id, name, on}`, one of them on.
- **Rules:** the tabs, in order: `props` Properties, always; `areas` Areas, when `building`; `results` Results, when `results`; `assistant` Assistant, always. The one on is the one asked for if it is there, else `props`.
  `open`: true when the tab on is not `props`, or when `props` itself was asked for; otherwise only when something is selected and `shut` is not that same id.
- **Edge:** Areas asked for with no building: Properties is on, and its own rule says whether it is open.

### `bimRpWide(want, page, left)` - `src/js/engine/ui/right-tabs.js` - WO-02
- **Takes:** the width kept (0 or missing: 320); the page's width; the left panel's right edge.
- **Returns:** the width in px. The most is the smaller of 560 and `page - left - 480`. If the page is under 720, or the most is under 280: 0, which means a sheet from the foot. Else the kept width, held between 280 and the most.
- **Example:** `bimRpWide(560, 1280, 294)` returns 506.

### `bimRpOrder(groups, first)` - `src/js/engine/ui/right-tabs.js` - WO-03
- **Returns:** a new list of the same objects: those with `rows` over 0 whose title is in `first`, in `first`'s order; then the others with rows, as they came. Groups with no rows are left out. The list given is not changed.

### Claude's
The drawing gets narrower, it is not covered: the camera keeps its middle. No button of the app stands over it. BIM's own Properties (V349d) come into the same tab while Building is open.

## 5. Order of the work

C-00, WO-01 to WO-03, C-04, C-05, C-06. After V402 and V404.

## 6. Not in this phase

Panels people pull out into windows. A second panel on the right. New analyses.

## 7. As built (2026-12-27)

- The names are `bimRp*`: `bimRtTabs` and `bimRtWide` were the room table's (V392).
- The wiring is its own file, `src/js/engine/ui/right-tabs-run.js`, with `src/css/shell/right-panel.css`.
- **What is drawn stays where it is on the screen** when the panel opens, shuts or is sized; the camera does not keep its middle. A mass pressed would
  otherwise go from under the pointer, and the second press of a double click would miss. It is exact at the depth of what is selected; in a
  perspective view what is nearer or farther moves a little. Since V411 it is exact at every depth.
- A window of 1025 to 1066 px has the panel at 280 and the drawing under 480; 1024 and under has the drawer and the sheet, as before.
- Results is a tab while Analyze is open or has run. Shut there, it stays shut until something else is picked.
- A step's card has the panel's place while it is open, except when the Assistant is on.
- The groups by their real names, first: Use, Building, Asset, Dimensions, Setbacks, Constraints, Materials and Finishes, Finishes, Clearance, Graphics;
  last: Graphics, Technical and Presentation, Identity Data, LOD, SketchUp, Dependencies, History.
- The program's areas and distances are in the project's unit, and kept in metres.
- The full screen keeps its dock, its two tabs, its order and the Assistant beside it.
- One press on the edge is the next width, in place of the arrows button there (WCAG 2.2, 2.5.7: a way without a drag).
