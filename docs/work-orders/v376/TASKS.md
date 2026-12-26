# V376 tasks: safe dragging, and answers at the pointer

All Claude's (the owner, 2026-12-25). `SPEC.md` says what each must do. Paths are under `src/js/engine/`. Unit tests: `tests/unit/pointer-answers.test.mjs`, 16.
Browser check: `tests/e2e/bim_phase376_pointer_check.mjs`, by parts.

- [x] A, the simple set (`gizmo/simple-handles.js`, `gizmo/pointer-answers.js`, `gizmo/gizmo-handles.js`). One knob, off the building. Check: `grid-3d`, `grid-plan`,
  `grid-close`, `knob`, `sets`.
- [x] B1, the light (`gizmo/pointer-answers.js`). Check: `light`, `hover-speed`.
- [x] B2, side lengths and floor area (`gizmo/side-labels.js`), a switch in View (`v:lengths`). Check: `lengths`.
- [x] B3, one typed number; a snap says what it caught. Check: `typed`.
- [x] B4, Ctrl and drag copies. Check: `copy`.
- [x] B5, the menu (`editing/object-menu.js`, `editing/object-menu-run.js`). Check: `menu`, `phone`.
- [x] The older suites of the handles start with the full set (phases 76 to 80, 82, 99, 104, 110 to 112, 123).

## What differs from the design

- **Hide is new.** The app could only switch a whole layer off. Hide is for the visit and for the screen: areas, studies, sheets, prints and exports still have the building.
- **A building grabbed near the height of the eye** was refused ("you are looking along the ground"). It now slides by the point of its base below the grab.
- **A snap says Endpoint, Node or Intersection.** A drag has never caught a midpoint, and does not catch another mass's corners; neither is added here. (Both added by V378.)

## Measured, 2026-12-25

- On the building, no point is answered by a handle and no drag tilts or lifts it, in 3D, close up and in plan (V376's design: 65 of 148 points and 43 tilts before).
- 100 masses, the pointer going over them: every frame under 33 ms, on a computer without a graphics card.
- The full set: phase 112 passes 29 of 29, phase 110 57 of 57 (its two lists of the menu's rows now name the two sets), phase 123 107 of 108, the one failing on the build before this
  too (a copied column's type).
- The other older suites were changed and not run. No full regression (Rule 1).
