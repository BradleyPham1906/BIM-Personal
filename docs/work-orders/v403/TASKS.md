# V403 work orders: one look

Spec: `SPEC.md` in this folder. Research: `docs/research/research-interface-order.md`. **No task starts before the owner has answered D6.** V402 first.
Implementation target: local `main`. One task at a time, top to bottom. `[ ]` open, `[x]` done, `[skipped]` left for Claude.

All `[Claude]`: they touch every stylesheet at once and the build tools, and each is a judgment of the eye.

---

## [ ] C-01 [Claude] The names

- `src/css/shell/tokens.css` as SPEC 3, dark and light. Its line first in `src/index.html`. Each pair of text and ground measured, the ratios in this file.

---

## [ ] C-02 [Claude] The check that it only gets better

- `tools/check_style.py` and its budget from today's counts; added to `npm run check`. A test of it in `tests/unit/` with a small stylesheet that breaks each rule once.

---

## [ ] C-03 [Claude] The numbers replaced

- One commit for each of: text sizes and weights, corners, spaces and heights, layers, shadows. `docs/research/experiments/v402-interface/e02-style.py` run before and after; the numbers here.
- Target: 5 text sizes, 3 corners, 8 layers, 2 shadows in the shell; written-out colours from 1,889 to under 300.

---

## [ ] C-04 [Claude] The colours replaced

- Every panel in the one blue grey family. The light look's own overrides (`src/css/workspace/light-look.css`) shrink to what a name cannot say.

---

## [ ] C-05 [Claude] The seven parts, and sentence case

- `src/css/shell/kit.css`. The clean screen, the left panel and Properties drawn from them. SNAP, ORTHO and GRID become Snap, Ortho and Grid.

---

## [ ] C-06 [Claude] The check, once, before the phase closes

- Pictures of the thirteen states of V394's check, dark and light, before and after, side by side for the owner. Contrast measured in each. A phone and a tablet.
- The guide's pictures, PIPELINE, Notion.
