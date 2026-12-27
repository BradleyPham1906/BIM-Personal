# V402 spec: seven faults on the screen

Research: `docs/research/research-interface-order.md` (the owner, 2026-12-27: "as recommended, start V402 with the extra fixes"). Mock-up: `docs/research/experiments/v402-interface/mockup.html`.
Implementation target: local `main`. Written by Claude, 2026-12-27. Cline reads this with TASKS.md; keep it exact and plain.
## 1. What it does for the user

Nothing moves. What is there stops getting in its own way, at any window size:

1. The toolbar never runs under the zoom buttons, and never is cut in the middle of a word: what has no room goes into All tools' small list, **More**.
2. **Ctrl+A** selects everything in the model that can be selected. In a text field it still selects the text.
3. A step's card opens under the numbers, not over them.
4. Volume and mass follow the project's unit: ft³ and lb in a feet project, m³ and kg in a metric one.
5. Opening Analyze or Presentation from the left brings that step's tools; shutting it brings back the tools of before.
6. The left panel has the same blue grey as the rest.
7. The extra fixes, from the tests run again on 2026-12-27 (`research-giraffe-snaptrude.md` 4.11): in a feet project a wall's type is said in
   feet and inches (Generic - 7 7/8"), and a new storey is a round number of feet (10'-0", not 10'-2 1/16"); a first visit is told that its work is
   kept in this browser, not about a database.

Measured before (e01, e03): 28 px of overlap at 1280 px with Analyze open, 9 px at 1440; Ctrl+A took 2,621 letters of the page and nothing of the model.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/ui/fit-bar.js` | new | the room at the foot, how many tools fit | Cline WO-01, WO-02; Claude C-00 |
| `src/js/engine/ui/clean-tools.js` | changed | whose tools an open panel brings | Cline WO-03 |
| `src/js/engine/properties/units-text.js` | changed | volume and mass in the project's unit | Cline WO-04 |
| `src/js/engine/ui/clean-screen.js`, `src/css/shell/clean-screen.css`, `src/css/shell/path-bar.css` | changed | the wiring | Claude |
| `src/js/engine/site-analysis/panel.js` (the two rows after `bimObjVolume`), `src/js/engine/bim/type-instance-params.js` | changed | the two rows read WO-04 | Claude |
| `src/js/engine/editing/quick-picks.js`, `src/js/engine/ui/touch-input.js` | changed | select everything, its key | Claude |

## 3. Data

Room, `{x, w}`: where the toolbar's space starts, and how wide it is, in CSS pixels. Fit, `{n, more}`: the first `n` tools are shown; `more` says whether the More button is.

## 4. Functions

### `bimFbRoom(o)` - `src/js/engine/ui/fit-bar.js` - WO-01
- **Takes:** `o = {w, left, right, nav, gap}`: the page's width; the right edge of the left panel (0 when none); the width taken at the right by a panel (0 when none); the width of the zoom buttons (0 when hidden); the space kept between things.
- **Returns:** `{x, w}`. `x = left + gap`. The end is `w - right - gap`, and when `nav` is over 0 also less `nav + gap`. `w` is the end less `x`, never under 0.
- **Example:** `bimFbRoom({w:1280, left:294, right:290, nav:36, gap:12})` returns `{x:306, w:624}`.
- **Uses:** nothing.

### `bimFbFit(sizes, room, gap, more)` - `src/js/engine/ui/fit-bar.js` - WO-02
- **Takes:** the tools' widths in the order they are shown, the room, the space between two, the width of the More button.
- **Returns:** `{n, more}`.
- **Rules:** if all of them with the gaps between fit in the room (equal counts as fitting), `{n: all, more: false}`. Otherwise start from `more` and add `size + gap` for each in turn while the sum is at most the room; stop at the first that does not fit, even if a later one would.
- **Example:** `bimFbFit([60,60,60], 187, 4, 50)` returns `{n:2, more:true}`: 188 is one too many for all three, and 50 + 64 + 64 = 178 fits.
- **Uses:** nothing.

### `bimCsFor(step, panel)` - `src/js/engine/ui/clean-tools.js` - WO-03
- **Takes:** the step in use; the left panel that was opened by a press (`'analyze'`, `'presentation'`, `'layers'`, ...; may be empty, null or undefined).
- **Returns:** `'analyze'` for `'analyze'`, `'present'` for `'presentation'`, else `step`.
- **Edge:** a name that every object has, such as `'toString'`, is not a panel: use `hasOwnProperty`.
- **Uses:** nothing. Put it after `bimCsStep`.

### `bimUnMatter(kind, v, feet)` - `src/js/engine/properties/units-text.js` - WO-04
- **Takes:** `'volume'` (v in cubic metres) or `'mass'` (v in kilograms); `feet`, true in a feet project.
- **Returns:** `[label, text]`: the label `Volume (ft³)`, `Volume (m³)`, `Mass (lb)` or `Mass (kg)`.
- **Rules:** 1 ft³ is 0.028316846592 m³, 1 lb is 0.45359237 kg. Two decimals under 10, one under 100, none from 100. A comma every three figures before the point. Anything that is not a finite number: the text is an em dash (`\u2014`).
- **Example:** `bimUnMatter('volume', 1, true)` returns `['Volume (ft³)', '35.3']`.
- **Uses:** nothing. Put it after `bimUnText`.

### Claude's
- The toolbar: on every resize, and when a panel or the Assistant opens, `bimFbRoom` then `bimFbFit`; the lit tool is always among the shown (it takes the last place). `More` opens a small list of the rest. The `max-width` and `overflow-x` rules for it in `clean-screen.css` go. On an edge other than the foot (V394) the same two run on heights.
- Select everything, `bimSmEvery` (built): objects drawn, not on a hidden, frozen or locked layer; nothing while a tool is running; not in `input`, `textarea` or an editable text; not while a page or a sister app is in front, though the key is still taken there, so the page's text is not chosen. The typed command SELECTALL stays as it was: AutoCAD's ALL, which also takes layers that are off.
- Sizes in a type's name, `bimUnNamed` (built): only a figure that is one of the type's own sizes; the name kept in the project does not change.
- Storeys, `bimUsageFirst`, `bimUsageUnits` (built): the starting uses, a new level and the storeys form take the nearest half foot in a feet project. When the unit is changed, the starting uses follow it only while nothing is drawn. A project saved before keeps its heights.

## 5. Order of the work

C-00 first; WO-01 to WO-04 in any order; then C-05 to C-08. After C-06 the owner can see faults 1, 3 and 5 gone by making the window narrow.

## 6. Not in this phase

Icons, groups and moved buttons: V404 and V405.
