# V276 work orders: the input layer and the simulated hand

Spec: `SPEC.md` in this folder (part 4 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function to `src/js/engine/xr/hand-model.js`, below the file's header comment, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html`. ES5 only: `var`,
`function`; no `let`, `const`, arrow functions, classes or template strings. Use only the names listed; never a name
from another file. Implement the whole function; never a placeholder. Never change the objects or arrays passed in.

The tests are in `docs/work-orders/v276/v276.test.mjs`, outside `npm test` while the orders are open, so main stays
green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v276/v276.test.mjs
    node --check src/js/engine/xr/hand-model.js
    npm test

Nothing calls these functions until Claude's tasks after them. Scores are from `../ROUTING.md`.

---

## [x] WO-01 [Cline] `bimHdFrom21(lm)`

Done outside the gate in one commit (5a04aaa8, 2026-12-01); the phase's tests pass 8 of 8 (2026-12-05). Audit pending.

- **It must:** SPEC 4 WO-01: null unless `lm` has 21 points; else a new array of 25 new `[x, y, z]`: `lm[0]`; `lm[1]`
  to `lm[4]`; then for the fingers `[[5, 0.37], [9, 0.32], [13, 0.33], [17, 0.5]]` (knuckle index, fraction): the
  metacarpal `wrist + (lm[k] - wrist) * f` for each coordinate, then `lm[k]`, `lm[k + 1]`, `lm[k + 2]`, `lm[k + 3]`.
- **Example:** with the wrist at the origin and the index knuckle at `[-0.025, 0, -0.09]`, joint 5 is
  `[-0.00925, 0, -0.0333]`.
- **User path:** internal only.
- **May use:** nothing.
- **Files:** `src/js/engine/xr/hand-model.js`, `docs/work-orders/v276/v276.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v276/v276.test.mjs`.
- **Distinguishing case:** one fraction for every finger fails the pinky (0.5); returning the input's own arrays fails
  "the joints are copies".
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Cline] `bimHdEuro(state, x, t, opts)`

Done outside the gate in one commit (5a04aaa8, 2026-12-01); the phase's tests pass 8 of 8 (2026-12-05). Audit pending.

- **It must:** SPEC 4 WO-02's formulas exactly, with an inner function `alpha(fc, dt)`; defaults when an option is
  null or missing; never change `state`.
- **Example:** from `{x: 1, dx: 0, t: 0}`, `x = 2` at `t = 0.1` with the defaults gives
  `1 + 1 / (1 + (1 / (2 * Math.PI)) / 0.1)`.
- **User path:** internal only (WO-09 filters each joint).
- **May use:** `Math`.
- **Files:** `src/js/engine/xr/hand-model.js`, `docs/work-orders/v276/v276.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-02 ...`.
- **Distinguishing case:** filtering the speed with `minCutoff` instead of `dCutoff`, or ignoring `beta`, fails "beta
  follows speed".
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-03 [Cline] `bimHdPinch(prev, d, enter, exit)`

Done outside the gate in one commit (5a04aaa8, 2026-12-01); the phase's tests pass 8 of 8 (2026-12-05). Audit pending.

- **It must:** SPEC 4 WO-03: false when `d` is not a finite number; else `prev ? d < exit : d < enter`, with `enter`
  0.015 and `exit` 0.025 when null or missing.
- **User path:** every pinch (WO-12).
- **May use:** nothing.
- **Files:** `src/js/engine/xr/hand-model.js`, `docs/work-orders/v276/v276.test.mjs`
- **Budget:** 8
- **Test:** the cases named `WO-03 ...`.
- **Distinguishing case:** one threshold for both fails "held until 2.5 cm".
- **Score:** 0.

---

## [x] WO-04 [Cline] `bimHdDepth(spanM, spanPx, fPx)`

Done outside the gate in one commit (5a04aaa8, 2026-12-01); the phase's tests pass 8 of 8 (2026-12-05). Audit pending.

- **It must:** SPEC 4 WO-04: null unless all three are above 0; else `spanM * fPx / spanPx`.
- **User path:** internal only.
- **May use:** nothing.
- **Files:** `src/js/engine/xr/hand-model.js`, `docs/work-orders/v276/v276.test.mjs`
- **Budget:** 6
- **Test:** the cases named `WO-04 ...`.
- **Score:** 0.

---

## [x] WO-05 [Cline] `bimHdPalmFacing(j, hand, eye, cosMin)`

Done outside the gate in one commit (5a04aaa8, 2026-12-01); the phase's tests pass 8 of 8 (2026-12-05). Audit pending.

- **It must:** SPEC 4 WO-05: `u = j[6] - j[0]`, `v = j[21] - j[0]`, `n = u x v` (`[uy vz - uz vy, uz vx - ux vz,
  ux vy - uy vx]`), reversed when `hand` is 'left'; the centre the mean of `j[0]`, `j[6]`, `j[21]`; `e = eye - centre`;
  false when `|n|` or `|e|` is under 1e-12; else `(n . e) / (|n| |e|) > cosMin` (0.5 when null or missing).
- **User path:** every pinch is gated by it (WO-12): a palm-toward-you pinch is the system menu on headsets.
- **May use:** `Math`.
- **Files:** `src/js/engine/xr/hand-model.js`, `docs/work-orders/v276/v276.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-05 ...`.
- **Distinguishing case:** not reversing for the left hand fails the left-hand cases; `>= 0` instead of the cosine fails
  the slant case.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-06 [Cline] `bimHdCapsules(j, radii)`

Done outside the gate in one commit (5a04aaa8, 2026-12-01); the phase's tests pass 8 of 8 (2026-12-05). Audit pending.

- **It must:** SPEC 4 WO-06: `[]` unless `j` has 25 joints; the parents
  `[-1, 0, 1, 2, 3, 0, 5, 6, 7, 8, 0, 10, 11, 12, 13, 0, 15, 16, 17, 18, 0, 20, 21, 22, 23]`; for each joint 1 to 24,
  `{from: parent, to: i, a: copy of j[parent], b: copy of j[i], r}` with `r = radii[i]` when `radii` is given and that
  is a number above 0, else 0.008.
- **User path:** internal only (WO-11 makes a body of each).
- **May use:** nothing.
- **Files:** `src/js/engine/xr/hand-model.js`, `docs/work-orders/v276/v276.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-06 ...`.
- **Distinguishing case:** leaving out the wrist-to-metacarpal bones gives 20 and fails.
- **Score:** 0.

---

## [x] WO-07 [Cline] `bimInTwoHand(a0, b0, a1, b1)`

Done outside the gate in one commit (5a04aaa8, 2026-12-01); the phase's tests pass 8 of 8 (2026-12-05). Audit pending.

- **It must:** SPEC 4 WO-07: `d0 = |b0 - a0|`, `d1 = |b1 - a1|` (`Math.hypot`); null when `d0 < 0.02` or `d1 < 1e-9`;
  `rot = atan2(b1z - a1z, b1x - a1x) - atan2(b0z - a0z, b0x - a0x)`, then add or take `2 pi` until it is in (-pi, pi];
  `t` each coordinate `((a1 + b1) - (a0 + b0)) / 2`; return `{s: d1 / d0, rot: rot, t: t}`.
- **User path:** two hands on the model (WO-12).
- **May use:** `Math`.
- **Files:** `src/js/engine/xr/hand-model.js`, `docs/work-orders/v276/v276.test.mjs`
- **Budget:** 14
- **Test:** the cases named `WO-07 ...`.
- **Distinguishing case:** no wrap into (-pi, pi] fails "the short way".
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-08 [Cline] `bimInPointerNext(state, ev, threshold)`

Done outside the gate in one commit (5a04aaa8, 2026-12-01); the phase's tests pass 8 of 8 (2026-12-05). Audit pending.

- **It must:** SPEC 4 WO-08's table exactly; `state` null is `{phase: 'idle', start: null}`; the distance is over all
  of `ev.p`'s coordinates; every returned state is a new object with `start` copied.
- **User path:** every pointer: mouse, touch, hand ray (WO-12).
- **May use:** `Math`.
- **Files:** `src/js/engine/xr/hand-model.js`, `docs/work-orders/v276/v276.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-08 ...`.
- **Distinguishing case:** emitting a click after a drag fails the drag release case.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-09 [Claude] MediaPipe vendored, in a worker, filtered

Done 2026-12-10: `tools/hands/build_hands.mjs` vendors `@mediapipe/tasks-vision` 1.2.3 (Apache-2.0) as one classic script (`bim-mediapipe.min.js`, global BIMMP) with its WebAssembly and the float16 `hand_landmarker.task` (SHA-256 `fbc2a300...07cde1`, checked) under `runtime/mediapipe/1.2.3/`, the licence from the upstream repository, all pinned in `MANIFEST.json`. `xr/hand-track.js`: loaded only by HANDS; a worker made from its own text (GPU, the CPU when the GPU fails), the page itself where a worker cannot load it; each camera frame mirrored and sent as an ImageBitmap, one at a time; the 25-joint skeleton (`bimHdFrom21`) placed by depth from the hand's span (`xr/hand-pose.js`), every coordinate through the One Euro filter (minCutoff 1 Hz, beta 0.5, dCutoff 1 Hz, to retune on the phone); pinch in under 2.5 cm, out over 4 cm (one camera's pair, devices.md), gated by the palm facing an eye 0.6 m in front of the camera; a hand unseen for 0.3 s is gone. The browser check ran MediaPipe from `runtime/` in a worker on a blank frame (GPU delegate).

## [x] WO-10 [Claude] The hand mesh: XRHandMeshModel in the bundle, the generic hands vendored

Done 2026-12-10: `XRHandMeshModel` added to `tools/three/build_three.mjs`'s bundle (three.js 0.187.0 rebuilt and re-pinned; the rendered view's SRI updated); the generic `left.glb` and `right.glb` of `@webxr-input-profiles/assets` 1.0.20 under `runtime/webxr-hands/1.0.20/` with their MIT licence (Copyright (c) 2019 Amazon, `packages/assets/LICENSE.md`; the repository's root licence is the W3C one, the package's is MIT), loaded from there, never the CDN. `xr/hand-view.js` draws them on a clear canvas over the view in every visual style. The bone axes were measured on the bind pose (`docs/research/experiments/xr-interaction/hand_bone_axes.mjs`): -Z along each bone, +Y out of the back of the hand on the fingers, the thumb's +X along the palm normal; `bimHdFrames` gives each joint that orientation. The left model's armature is turned and moved, so the bones are set in the armature's own frame and three's `updateMesh` (which copies a pose straight onto a bone) is not used.

## [x] WO-11 [Claude] The simulated hand in Jolt

Done 2026-12-10: `xr/hand-physics.js`: a Jolt world beside the walkthrough's (its layers, its model mesh, and a ground plane at the active level's floor); 24 capsules a hand driven by velocity toward their bones (5 m/s cap at the hand's scale, linear cast, put back when 10 cm behind; 20 kg bones so a held element does not drag the hand, found by the unit test). One camera's depth is too weak to grab on contact (devices.md: grab on pinch), so a pinch pointing at a selected element with Move by hand on picks it up: a box body (1 kg, upright) hung from the thumb tip's bone by a point constraint; released, it keeps the hand's speed and falls until at rest for 0.25 s; one undo step. Unit tests: `tests/unit/hand-physics.test.mjs` (a fingertip stops on a wall, the reset, the cap, a held box carried then dropped onto the floor).

## [x] WO-12 [Claude] The pointer wiring, the two-hand transform, the calibration

Done 2026-12-10: `xr/hand-input.js`: the mouse and touch read into WO-08's pointer (never replaced); a hand drives the app as a mouse does: its index knuckle on the screen is the cursor (the pinch point moved as the pinch formed and turned a click into a drag), a pinch the button, the pointer's answers sent as the canvas's own mouse events, so every command takes a hand. Both hands pinching move, turn about the vertical and scale the view by WO-07's handle bar (the camera does the opposite, nothing in the model changes). The calibration (`xr/hand-view.js`, the panel's Calibrate): an open hand at 40 cm for two seconds gives the focal length from the median span, kept in this browser.

## [x] WO-13 [Claude] Tests into tests/unit, modules, the browser check

Done 2026-12-10: `tests/unit/hand-model.test.mjs` (moved, with four audit cases), `tests/unit/hand-pose.test.mjs`, `tests/unit/hand-physics.test.mjs`; `npm run modules`; browser check `tests/e2e/bim_phase276_hands_check.mjs` 24/24, four runs in a row (MediaPipe in a worker; the skinned hand drawn with 25 bones; the palm gate; a pinch selecting the wall it points at through mousedown, mouseup and click; the mouse through the same pointer; a pinch carrying a movable wall that then falls back, one undo step; two hands scaling the view; Calibrate; the panel on phone, tablet and desktop; Off).

## [x] WO-14 [Claude] The records

Done 2026-12-10: this file, QUEUE, PIPELINE, the engineering log, the gate log and Notion.
