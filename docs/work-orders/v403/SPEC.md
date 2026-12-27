# V403 spec: one look: sizes, colours and layers under names

Research: `docs/research/research-interface-order.md` (the owner's decisions: D6, open). Mock-up: `docs/research/experiments/v402-interface/mockup.html`.
Implementation target: local `main`. Written by Claude, 2026-12-27. Cline reads this with TASKS.md; keep it exact and plain.
## 1. What it does for the user

Every panel looks like part of the same app: the same few text sizes, corners, spaces and greys, in the dark and in the light look. Nothing moves and nothing is renamed. Later phases can then be built from parts, not from numbers.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/css/shell/tokens.css` | new, joined first | every size, space, corner, colour and layer, under a name; the light look's values beside the dark's | Claude |
| `src/css/shell/kit.css` | new, joined second | the seven parts: button, icon button, tool, field, tab, list row, panel head | Claude |
| the 41 stylesheets | changed | numbers and colours replaced by names | Claude, by a script |
| `tools/check_style.py`, `tools/style_budget.json` | new | the count of written-out values, which may only go down | Claude |

## 3. Data

| Kind | Now (e02) | After | Names |
|---|---|---|---|
| Text size | 26 | **5**: 11, 12, 13, 15, 20 px | `--t-note --t-small --t-body --t-head --t-title` |
| Weight | 11 written | **3**: 400, 500, 600 | `--w-body --w-name --w-head` |
| Corner | 27 | **3** and round: 4, 8, 12 px | `--r-field --r-button --r-panel --r-round` |
| Space | 31 | **6**: 2, 4, 8, 12, 16, 24 px | `--s-1` to `--s-6` |
| Control height | 8 on one screen | **3**: 24 in a line, 32, 48 with an icon and a name; 44 at least under a finger | `--h-line --h-control --h-tool` |
| Layer | 51 | **8**, in this order: drawing marks, zones, card, sheet, menu, window, toast, tooltip | `--z-mark` to `--z-tip` |
| Shadow | 73 | **2**: a menu, a window | `--e-menu --e-window` |
| Grey | 437 colours of all kinds | **4 grounds, 1 line, 2 inks**, one blue grey family | `--n-0` to `--n-3 --line --ink --ink-dim` |
| Meaning | | on, good, take care, wrong; and the uses' own colours, which stay as data | `--on --good --care --wrong` |

The dark values start from `--cs-*` (V377): `#1d2125`, `#252a2f`, `#33383f`, `#2563c9`. Text on every ground is 4.5 to 1 or more; a control's edge or its state 3 to 1. Letters are in sentence case: capitals only where a word is a name (GFA, IFC).

## 4. Functions

None in the engine. `tools/check_style.py`, Claude's, standard library only:
- counts, in declaration bodies only, the text sizes, corners, layers, shadows and hex colours written out in `src/css/` outside `tokens.css`, and in `style="` strings in `src/js/engine/`;
- compares each count with `tools/style_budget.json` and fails when one is higher, saying the file and the line; when one is lower it asks for the budget to be lowered (`--write`);
- left out: `tokens.css` itself, the vendored reader, what a sheet prints (a drawing's own lines are not the interface).

## 5. Order of the work

1. The names, with nothing using them. 2. The check, with today's counts as the budget, so it can only get better from that day. 3. The script: each written value to the nearest name, the text sizes first, then corners, spaces, layers, last the colours; one commit a kind. Values more than 2 px or a visible shade from any name are listed and settled by hand. 4. The seven parts. 5. The capitals.

## 6. Not in this phase

A new accent, a new typeface, moved things. The sister apps' own screens keep their looks; only our frame round them changes.
