# V379 tasks: lining up sides, and equal gaps

All Claude's. `SPEC.md` says what each must do. Unit tests: `tests/unit/line-up.test.mjs`, 20. Browser check: `tests/e2e/bim_phase379_lineup_check.mjs`, by parts, 39 checks.

- [x] A, the geometry: sides, middles, gaps, which pull wins, what is said (`src/js/engine/gizmo/line-up.js`, pure).
- [x] B, the model read and the lines drawn (`src/js/engine/gizmo/line-up-run.js`), called from V378's `drag-snaps.js` when no corner is near. Check: `row-3d`, `turned-plan`, `arrow`.
- [x] C, a real lot's corners, midpoints, sides and setback line. Check: `lot`.
- [x] D, letting go of it: Shift held, OSNAP's two new boxes, Snap; the copy. Check: `off-and-copy`, `row-3d`.
- [x] E, a finger. Check: `phone`.
- [x] F, speed. Check: `speed`.

## Measured, 2026-12-26

- 100 masses: every frame of a drag under 33 ms, the slowest 22 ms. The first move takes about 50 ms.
- Among 3,000 map buildings and 100 of the project's (in Node): the start of a drag 65 ms, a move 2 ms.
- Does it make a drag sticky? `docs/research/experiments/giraffe-snaptrude/e07-drag-feel.mjs` slides a building about a made-up Philadelphia lot between row houses. V378, then now:

| Zoom | Held by something | Jumps over 9 px, in 100 px of drag | Movement against the pointer |
|---|---|---|---|
| 6 px a metre (a view 190 m wide) | 93 %, 90 % | 5.4, 3.6 | 169 %, 156 % |
| 10 px a metre (116 m) | 58 %, 70 % | 5.1, 1.4 | 116 %, 104 % |
| 18 px a metre (64 m) | 24 %, 47 % | 2.4, 0.3 | 49 %, 61 % |

  It is held more often close up, by lines it can slide along, and it jumps less at every zoom. The first version, before like went only with like and nothing was pulled into
  another building, held a building 88 % of the time among ten others.
- V376's check 99 of 99, V378's 30 of 30, phases 110 and 112 all pass. Phase 123 has its one failure from before, the copied column's type. No full regression (Rule 1).
- V377's check 179 of 179. It had failed at times on "Pan holds", on the build before this phase too: Pan was on, but its button was lit only at the next redraw, up to half a second later. It is lit
  at once now: missed 4 times in 27 before, 0 in 24 after.
