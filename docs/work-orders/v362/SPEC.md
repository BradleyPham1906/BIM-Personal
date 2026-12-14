# V362 spec: the user's own hand, calibrated and fitted

Research: `docs/research/research-hand-calibration.md` (parts 4 to 9; its experiments E1 to E4 in
`docs/research/experiments/hand-calibration/`; its second reader in 3.1). The owner's decisions D1 to D6 (research part
11) were answered on 2026-12-14: all as recommended ("as recommended do it"), and the phase built at once by Claude, as
V351 was; the gate was not used. Written by Claude, 2026-12-14, after the build: `TASKS.md` says what was built.

## 1. The decisions (the owner, 2026-12-14: all as recommended)

- **D1** The hand is placed by all 21 points (a least-squares solve over the image), not by the knuckle span.
- **D2** Calibration: hold the open hand at 40 cm for 1.5 s, then turn it a half turn for up to 6 s; the median bone
  lengths and one size factor are kept. A typed hand length (cm) may set the size instead, and corrects the focal length.
- **D3** The tracked hand keeps the calibrated bone lengths along the measured directions, each joint clamped to its range
  (Lee and Jung 2015, Table 3, plus 10 degrees).
- **D4** The hand is kept in this browser only, after a yes to a first question; "Forget my hand" removes it; a project
  file carries it only while "Save my hand with this project" is on for that project.
- **D5** The look: see-through with an outline (default), Solid, Fingertips, Hidden; a pinch brightens the outline; the
  hand fades out within 300 ms when tracking is lost.
- **D6** Left and right name the user's own hands (the mirrored frame flips MediaPipe's label), and a tracked hand keeps
  its side for as long as it is tracked.

## 2. What it does for the user

- A turned hand no longer jumps in depth: the place solve stays within 1 mm at 0 to 85 degrees, where the span rule was
  0.3 to 1 m off.
- Calibrate once: the app asks first, then measures; afterwards the hand's bones keep their lengths, so fingers no
  longer stretch or shrink as the hand turns, and the depth matches the real distance (0.399 m at 0.4 m).
- The Hands panel: Look (See-through, Solid, Fingertips, Hidden), Length (cm), Save my hand with this project, Forget my
  hand. The same on phone, tablet and desktop.

## 3. Files

- `src/js/engine/xr/hand-fit.js` (new): pure functions: bones, hand length and its bounds (0.14 to 0.24 m refused, a
  note outside 0.16 to 0.22 m), the turn, `bimHfCalibrate`, `bimHfShape`, `bimHfPlace`, `bimHfAssign`, `bimHfUser`.
- `src/js/engine/xr/hand-calib.js` (new): the consent, the hold and turn, the stored profile, length, forget, the project.
- `src/js/engine/xr/hand-track.js`: the settings and the new feed (assign, smooth, shape, place, smooth, skeleton).
- `src/js/engine/xr/hand-view.js`: the looks, the outline, the tips, the fade, the panel rows.
- `src/js/engine/io/project-file.js`: the hand in the envelope when chosen.
- `src/js/engine/testing/hooks-boards.js`, `src/css/workspace/engine-chrome.css`, `src/index.html`.

## 4. Tests

- `tests/unit/hand-fit.test.mjs`: 11 cases of the pure functions on a synthetic hand.
- `tests/e2e/bim_phase362_hand_calib_check.mjs`: the browser check, 19 cases.
