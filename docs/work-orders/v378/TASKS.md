# V378 tasks: corner and midpoint snapping

All Claude's. `SPEC.md` says what each must do. Unit tests: `tests/unit/drag-snaps.test.mjs`, 12. Browser check: `tests/e2e/bim_phase378_snap_check.mjs`, by parts, 30 checks.

- [x] A, a building's corners and side midpoints, base and roof (`src/js/engine/gizmo/drag-snaps.js`; V112's three snap functions moved there from `gizmo-handles.js`).
- [x] B, the catch: 3D, plan, on top of another, a copy, Snap off. Check: `corner-3d`, `midpoint-plan`, `on-top`, `off-and-copy`.
- [x] C, the mark and its name.
- [x] D, a finger. Check: `phone`.
- [x] E, speed. Check: `speed`.

## Measured, 2026-12-26

- 100 masses: every frame of a drag under 33 ms, the slowest 20 ms.
- The start of a drag, the points read: about 15 ms among 100, 1,500 or 3,000 buildings of twelve corners (in Node). Before the nearest were read first: 130 ms at 1,500, 260 ms at 3,000.
- V376's check 99 of 99, phases 110 and 112 all pass. Phase 123 has its one failure from before, the copied column's type. No full regression (Rule 1).
- Suite 110 failed at times on "the tilted solid survives a reload", on the build before this phase too (2 runs in 3). The app was not at fault: the script that sets the full
  screen, and V376's line that sets the full handles in 12 suites, wrote to the browser's storage before the page had started. Opened from a file, the page could then read an older
  copy after a reload and open an empty project (25 reloads in 48); over http, as published, never (0 in 24). Both now answer the app when it asks. Suite 110: 4 runs in 4 pass.
- V376's check is for the full screen: `node --import ./tests/e2e/full_screen/full_screen.mjs`. Without it two of its points are under Properties and it fails.
