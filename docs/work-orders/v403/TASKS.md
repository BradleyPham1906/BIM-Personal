# V403 work orders: one look

Spec: `SPEC.md` in this folder. Research: `docs/research/research-interface-order.md`. D6 answered as recommended (the owner, 2026-12-27). V402 first.
Implementation target: local `main`. One task at a time, top to bottom. `[ ]` open, `[x]` done, `[skipped]` left for Claude.

All `[Claude]`: they touch every stylesheet at once and the build tools, and each is a judgment of the eye.

---

## [x] C-01 [Claude] The names

- `src/css/shell/tokens.css` as SPEC 3, dark and light. Its line first in `src/index.html`. Each pair of text and ground measured, the ratios in this file.

---

## [x] C-02 [Claude] The check that it only gets better

- `tools/check_style.py` and its budget from today's counts; added to `npm run check`. A test of it in `tests/unit/` with a small stylesheet that breaks each rule once.

---

## [x] C-03 [Claude] The numbers replaced

- One commit for each of: text sizes and weights, corners, spaces and heights, layers, shadows. `docs/research/experiments/v402-interface/e02-style.py` run before and after; the numbers here.
- Target: 5 text sizes, 3 corners, 8 layers, 2 shadows in the shell; written-out colours from 1,889 to under 300.

---

## [x] C-04 [Claude] The colours replaced

- Every panel in the one blue grey family. The light look's own overrides (`src/css/workspace/light-look.css`) shrink to what a name cannot say.

---

## [x] C-05 [Claude] The seven parts, and sentence case

- `src/css/shell/kit.css`. The clean screen, the left panel and Properties drawn from them. SNAP, ORTHO and GRID become Snap, Ortho and Grid.

---

## [x] C-06 [Claude] The check, once, before the phase closes

- Pictures of the thirteen states of V394's check, dark and light, before and after, side by side for the owner. Contrast measured in each. A phone and a tablet.
- The guide's pictures, PIPELINE, Notion.

---

## What was done (2026-12-27)

| | Before | After |
|---|---|---|
| Text sizes in the shell | 26 | 6: the five, and 16 px for a field a phone types in (its browser zooms on less) |
| Corners | 27 | 3, and round |
| Layers from 90 up | 41 | 7 names, in the same order as before |
| Floating shadows | 60 | 2 |
| Colours written out | 1,889 places | 276 places, most of them a use's own colour |
| Words too faint to read (4.5 to 1), over 58 pictures | 236 | 0 |

- Left out: the boards and the sheets, which are printed. The space between things keeps its 31 values: moving everything by 2 px would cut words in narrow panels; new parts use `--s-1` to `--s-6`, and V404 to V407 redraw the panels with them.
- `kit.css` holds the seven parts; the zones take them as they are redrawn, V404 to V407.
- `docs/research/experiments/v403-one-look/names.py` is the script that did it. `tests/e2e/bim_phase403_one_look_check.mjs`: 239 checks.
