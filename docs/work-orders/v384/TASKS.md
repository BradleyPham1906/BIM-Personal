# V384 tasks: a clearer drawing

All Claude's. `SPEC.md` says what each must do.

- [x] A, floor lines and edges drawn once (`src/js/engine/site-tools/floor-lines.js`, `render/gpu-batches.js`, `render/webgpu.js`, `render/webgl.js`, `map/terrain-3d.js`). Test: `tests/unit/clear-drawing.test.mjs`.
- [x] B, colour by use, the building's paler tone, the key (`src/js/engine/map/clear-drawing.js`, `map/colour-lens.js`, `properties/usages.js`). Test: `tests/unit/clear-drawing.test.mjs`.
- [x] C, quiet streets over a map. Test: `tests/unit/clear-drawing.test.mjs`.
- [x] D, the new building brought into view. Test: `tests/unit/clear-drawing.test.mjs`.
- [x] E, one card at a time (`map/site-lots-run.js`, `ui/path-bar.js`, `ui/clean-screen.js`, `ui/touch-input.js`).
- [x] F, the browser check, the records and the guide.

Unit tests: 11 new. Browser check: `tests/e2e/bim_phase384_clear_drawing_check.mjs`, by parts, 48 checks.

## Checked, 2026-12-26

- 1,514 unit tests pass. V384's own 48 pass; its speed part must run alone (100 masses, the view turning: middle frame 20.5 ms, slowest 27.3 ms).
- The browser found four faults, all fixed: About this lot folded away again at once while a building was selected; Escape left the step's card open; the key was under the numbers; the plain drawing path had no floor lines.
- V376 (99), V377 (179), V370 (25), V371 (22), and suites 136, 153, 154 and 156 pass. V368 (17) and V375 pass on the full screen, as they were written for.
- Suite 136's last colour check now reads the mass's own colour: a mass given a use has that use's colour.
- Failing before this phase too, measured on main: five parts of V373 (they look for ribbon tools), and suite 152's comparisons of a see-through column and of colours by type (not the same ones every run).
- No full regression.

## Seen, not done

Buildings that stand on the lot today still show through the new one.
