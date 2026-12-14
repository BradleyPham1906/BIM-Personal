# V362 work orders: the user's own hand, calibrated and fitted

Spec: `SPEC.md` in this folder. Research: `docs/research/research-hand-calibration.md`.
The owner, 2026-12-14: "as recommended do it". So Claude built every task below on its branch, in order; the gate was
not used. Closed 2026-12-14, every task `[x]`.

## [x] C-01 [Claude] The pure fit (`xr/hand-fit.js`)

- Bones, hand length and its check, the turn, calibration, the fixed-bone shape with joint clamps, the 21-point place
  solve, side assignment, the user's own side. Test: `tests/unit/hand-fit.test.mjs` (11 cases).

## [x] C-02 [Claude] The tracked hand uses the fit (`xr/hand-track.js`)

- The feed: image centres to `bimHfAssign`, One Euro on the world points, `bimHfShape`, `bimHfPlace`, One Euro on the
  place, then `bimHdFrom21`. The span rule (`bimHdToCamera`, `bimHdCalib`) is no longer used or exported.
- Built beyond the spec: the settings return the typed length, which calibration needs (found by the browser check).

## [x] C-03 [Claude] Calibration and the stored hand (`xr/hand-calib.js`)

- Consent first; the hold (40 cm, 1.5 s) and the turn (6 s); the profile stored as setting `hand`; Length, Forget,
  Save my hand with this project; the project file's hand adopted only by a browser with none.

## [x] C-04 [Claude] The look (`xr/hand-view.js`, `engine-chrome.css`)

- See-through with an outline (a back-face copy of the skinned mesh pushed out along its normals), Solid, Fingertips,
  Hidden; the pinch; the fade; the panel's new rows.
- Built beyond the spec: the panel redraws at once after a button (the consent question), but not after a checkbox,
  whose redraw would undo the click (found by the browser check).

## [x] C-05 [Claude] The project file (`io/project-file.js`)

- `env.hand` when chosen; read back on import.

## [x] C-06 [Claude] The browser check

- `tests/e2e/bim_phase362_hand_calib_check.mjs`: 19 of 19, 2026-12-14. Depth within 1 mm at 0 to 85 degrees; bone
  spread 0.02 percent; the label kept through a flip; the four looks; the pinch; the fade; consent first; calibration
  184.1 mm against 184.1 mm (69 frames, a 152 degree turn); depth 0.399 m at 0.4; the typed length; the project file
  only when chosen; Forget; a project's hand on a new browser; a phone-width panel; no page errors.

Still to try on a real device: a real hand in front of the owner's iPhone or iPad camera, the left/right label on it,
and the calibration's turn by a person.
