# V372 work orders: the tool ring, the app's tools around the hand

Spec: `SPEC.md` in this folder. Research: `docs/research/research-tool-ring.md`.
The owner, 2026-12-25: "As recommended". So Claude builds every task below on its branch, in order; the gate is not
used.

## [x] C-01 [Claude] D1: the palm check gets the user's own hand

- `src/js/engine/xr/hand-track.js`: `bimHdPalmFacing(jc, bimHfUser(side), BIM_HT_EYE)`.
- `tests/e2e/bim_phase276_hands_check.mjs` and `tests/e2e/bim_phase362_hand_calib_check.mjs`: hands whose labels match
  their geometry as MediaPipe gives them.
- Test: `tests/unit/hand-ring.test.mjs` (MediaPipe's pairing through `bimHtFeed`: a palm toward the camera pinches, a
  palm toward the user does not, for both hands).
- Done 2026-12-25: the unit test failed before the change ("right hand, palm to the camera: palm toward the user") and
  passes after. V276's synthetic hand now mirrors for the label `'right'`; V362's is turned to face the camera.

## [x] C-02 [Claude] D2: the quicker filter, the depth kept

- `src/js/engine/xr/hand-track.js`: beta 8.6 per m/s for the world points and the place across the image; 0.5 for the
  depth (E6).
- Test: `tests/unit/hand-ring.test.mjs` (a hand moving at 0.3 m/s trails by under 10 mm; the depth's filter unchanged).
- Done 2026-12-25: 29.9 mm of lag before (E2's figure, measured again by the test), under 10 mm after.

## [x] C-03 [Claude] The ring's pure core (`xr/hand-ring.js`)

- Straightness, `camDeg`, the bloom, the 2D One Euro filter, the layout and the edge shift, the pick with hysteresis,
  dwell, the pinch gate.
- Test: `tests/unit/hand-ring.test.mjs`.
- Done 2026-12-25: 10 tests of the core; the file is 161 lines.

## [x] C-04 [Claude] The pointer and the physics leave the ring's hand; the gate

- `src/js/engine/xr/hand-input.js`, `src/js/engine/xr/hand-physics.js`, `src/js/engine/xr/hand-track.js` (each hand's
  `closed`, `open`, `camDeg`).
- Test: `tests/unit/hand-ring.test.mjs` (the gate's cases).
- Done 2026-12-25: a hand still pinching when the ring or the two-hand bar lets it go only hovers until it lets go.

## [x] C-05 [Claude] The ring itself (`xr/hand-ring-ui.js`)

- The layer, the items, opening and closing, the listener, the key, running an item; the palette's entry
  (`ui/tool-palette.js`), the Hands panel (`xr/hand-view.js`), the shortcut row (`ui/shortcuts.js`), the styles
  (`css/workspace/engine-chrome.css`), the hooks (`testing/hooks-ring.js`), the includes (`src/index.html`).
- Test: `tests/e2e/bim_phase372_tool_ring_check.mjs`.
- Done 2026-12-25: `hand-ring-ui.js` (243 lines) is joined after `ui/discipline-tabs.js`, so it can add the palette's
  action to the command registry at load; its key listener is still installed before the engine's own chain.

## [x] C-06 [Claude] The browser checks

- `tests/e2e/bim_phase372_tool_ring_check.mjs`, once; then V276's and V362's checks (D2).
- Done 2026-12-25: 38 of 38 on the first run; V362's 19 of 19; V276's 24 of 24 once its calibration check (stale since
  V362, failing at the committed build too) was brought up to date. See SPEC.md part 8.

## [x] C-09 [Claude] The hands panel, cleaner (the owner, 2026-12-25)

- The owner: "it block certain stuff and i cant hide it ... how can we design it so it is more intuitive?", then
  "Build the panel". `src/js/engine/xr/hand-view.js` and `src/css/workspace/engine-chrome.css`: a header (a dot for
  the state, Hands, shrink, X turns the hands off), the state in plain words, Move by hand and Tool ring, then Camera
  and Settings, closed until opened. Shrunk, one line (the dot, "Left hand, 45 cm", Ring). It shrinks itself after a
  hand is tracked for 2 s unless it has been used; calibrating keeps it open with the camera; shrunk or open and
  Settings are kept in this browser (`hand-track.js`: panelMin, panelSet). The closed camera stays drawn 2 px wide,
  never display:none. On a phone it opens across the bottom. It keeps clear of the tool palette, which floats over
  everything and covered the one line in the check.
- Tests: `tests/unit/hand-panel.test.mjs`; `tests/e2e/bim_phase372_tool_ring_check.mjs` part 10.
- Done 2026-12-25: 3 of 3 unit tests, 1143/1143 in all; the ring's check 48 of 48 (10 new), V362's 19 of 19 (it now
  opens Settings as a user would), V276's 25 of 25.

## [x] C-08 [Claude] Drop on release (the owner, 2026-12-25)

- `src/js/engine/xr/hand-physics.js`: a let-go element loses its speed; the hands pass through what they hold and let
  go (collision subgroups). `tests/e2e/bim_phase276_hands_check.mjs`: the wall lands where it was let go.
- Test: `tests/unit/hand-physics.test.mjs`.
- Done 2026-12-25: 5 of 5 there (the two new cases failed before the change), V276's check 25 of 25.

## [x] C-07 [Claude] The records

- `docs/dev/PIPELINE.md`, `docs/work-orders/QUEUE.md`, the module map in `CLAUDE.md`, the research note (E5, E6),
  Notion, the pull request.
