# V372 spec: the tool ring, the app's tools around the hand

Research: `docs/research/research-tool-ring.md` (parts 4 to 9; its companions `practice.md`, `math.md` and
`inventory.md` in `docs/research/research-tool-ring/`; its experiments in `docs/research/experiments/tool-ring/`). The
owner's decisions D1 to D9 (research part 11) were answered on 2026-12-25: all as recommended ("As recommended"). Claude
builds the phase, as V362 and V363 were built; the gate is not used. Written by Claude, 2026-12-25, before the build.

## 1. The decisions (the owner, 2026-12-25: all as recommended)

- **D1** The palm check gets the user's own hand: `bimHdPalmFacing(jc, bimHfUser(side), ...)` in `hand-track.js`. MediaPipe
  runs on a mirrored picture, so its label is the other hand (E4), and the check was inverted: a palm toward the camera
  read as toward the user and refused the pinch. A unit test feeds MediaPipe's real pairing; the V276 and V362 browser
  checks get physically consistent hands.
- **D2** The tracker's One Euro filter is quickened: beta from 0.5 to 8.6 per m/s (Casiez's 0.007 per px/s at 554 px over
  0.45 m), with the V276 and V362 browser checks rerun. Part 2 says where it applies.
- **D3** The ring opens by a fist opening into a flat palm toward the screen, held 0.8 s; or at once by a key on a
  desktop and a button on an iPad. The gesture can be turned off in the Hands panel. With no hand in view, the key or
  button opens it at the mouse pointer or the view's centre.
- **D4** It forms around the palm while the gesture is held, then holds still where it opened: flat on the screen, never
  turning with the wrist, moved inward near the view's edges.
- **D5** An item lights by the direction the palm has moved from the ring's centre: lit once half the radius out, cleared
  inside a quarter, 5 degrees of hysteresis on the sector edges. A pinch released while an item is lit runs it, whether
  the pinch began before or after the move; released with nothing lit, nothing runs. "Hold still to choose" (0.4 s) is
  an option in the Hands panel.
- **D6** At most eight items, the four most used on the axes.
- **D7** With no tool running: Select (top), Line (right), Undo (left), Delete (bottom); Rectangle, Circle, Dimension and
  Pan between them. While a tool runs: its own options, those its prompt offers at that moment (Close, Arc or Line, Undo
  point), plus Finish and Cancel. Wall, Door and Window stay out (they open BimCraft's frame, where the hand cannot act).
- **D8** Drawn as an HTML layer over the view with the app's own icons and names; a mouse or a finger can use it too.
- **D9** No ring in the headset mode in V372.

## 2. Two findings made while writing this spec (build checks E5 and E6)

Both are in `docs/research/experiments/tool-ring/` with their scripts, and are added to the research note.

- **E5: a fist reads as a pinch.** E3's frames through the app's own fit: with the palm toward the camera, 25.0 % of
  fist frames (11.1 % once calibrated) have the thumb tip within 2.5 cm of the index tip; the median is 3.1 cm, inside
  the pinch's 2.5 to 4 cm hysteresis, so a pinch that starts holds. The bloom starts from a fist, so as recommended it
  would often click (select, clear the selection, or place a point) just before the ring opens. MediaPipe reads a fist's
  index finger as fairly straight (straightness median 0.68), so the index finger alone cannot tell a fist from a pinch;
  all four fingers together can: every fist frame reads closed (mean straightness under 0.75) and no grip frame does (the
  hand on its way into a pinch). Hence the gate in part 4.2: while the gesture is on, a pinch that begins in a closed hand
  waits.
- **E6: the depth is the noisy coordinate.** On E1's held poses the frame-to-frame noise is 0.41 mm for MediaPipe's world
  points and 0.18 and 0.29 mm for the fitted place across the image, but 2.44 mm for its depth (11.22 mm at the 90th
  percentile of holds). Through the app's own filter on the same noise, beta 8.6 leaves 1 to 2 % more jitter than 0.5 on
  the first three (3 to 6 % at the 90th percentile), and 11 % more on the depth (38 % at the 90th percentile). So D2's
  beta applies to the world points and to the place across the image; the depth keeps 0.5. The lag D2 removes is the
  hand's turning and its movement across the screen, which those carry; the depth only sizes the drawn hand.

## 3. What it does for the user

- **Opening.**
  - The gesture: make a fist, then open the hand flat with the palm toward the screen and hold it. A ring outline grows
    around the palm as it is held; at 0.8 s the ring opens there.
  - The key below Escape (`` ` ``, matched by its place on the keyboard, so it works on any layout). Pressed again, it
    closes the ring.
  - The palette's "Tool ring" button (phones and tablets, where the palette is) and the Hands panel's "Tool ring" button.
  - With a hand in view, the key or a button opens the ring around that hand's palm, for that hand. With none, it opens
    at the mouse pointer (the key) or the view's centre (a button), for the mouse or a finger.
- **Choosing.**
  - With the hand: move the palm toward a tool; it lights once the palm is half the ring's radius out. Pinch and let go
    to run it. Pinching first and then moving works the same. With "Hold still to choose" on, a tool lit for 0.4 s runs.
  - With the mouse or a finger: click or tap a tool. With the keyboard: Tab to a tool, Enter.
- **Closing.** A tool chosen; Escape; a click or tap outside the ring; the key again; for a ring opened by the gesture,
  the palm turned more than 60 degrees from the screen; the hand lost for 0.3 s (the tracker's own rule). Closing never
  runs anything.
- **The items.** No tool running: the eight of D7. A tool running: Finish (top), Close (top right, from three points),
  Arc or Line (right, the polyline from two points), Cancel (bottom), Undo point (left, once a point is down). Arc and
  Line only for the polyline (`bimCanArc`), Close for the line and the polyline (`bimCanClose`).
- **The Hands panel** gains "Tool ring" (opens it), "Fist opens the tool ring" (on by default) and "Hold still to
  choose" (off by default). The shortcut sheet lists the key.

## 4. The rules

### 4.1 The opening gesture (E3's gate, measured there)

- Per frame, from the tracker's hand record: **open** when MediaPipe's world points give every finger's straightness
  (knuckle to tip over the sum of its three segments; index 5-8, middle 9-12, ring 13-16, little 17-20) a mean of at
  least 0.9 and a least of at least 0.85; **closed** when the mean is under 0.75; **toward the screen** when the palm's
  angle to the camera, `camDeg`, is at most 45 degrees. `camDeg` is the angle between the palm's outward normal
  `(j6 - j0) x (j21 - j0)` (the fitted 25 joints, times -1 for the user's left hand) and the direction from the palm's
  centre (the mean of joints 0, 6, 11, 16, 21) to the camera.
- A run of frames that are open and toward the screen opens the ring at 0.8 s, if it began within 0.6 s of a closed
  frame. A frame that breaks the run ends it. The ring outline shows the run's progress.
- Either hand opens it, and the ring belongs to that hand; the other stays a pointer.

### 4.2 A pinch that begins in a closed hand waits (E5)

While the gesture is on, the pointer gives a hand's pinch a gate (`bimRgGate`, pure):
- A pinch that begins in an open or relaxed hand presses at once, exactly as before.
- A pinch that begins in a closed hand presses nothing yet. If the hand moves 32 px or more while it pinches, it was a
  drag: the press is sent where the pinch began, then the drag. If the pinch ends, the gate waits up to 250 ms: if the
  hand stops being closed (it opened, as in the gesture, or relaxed), nothing was pressed; if it stays closed, it was a
  click, sent where the pinch began.
- With the gesture off, the gate is not used and the pinch is as before.

### 4.3 Where the ring sits and its size (math part 2.5)

- **Anchor.** MediaPipe's picture point of the palm centre (the mean of points 0, 5, 9, 13, 17, in camera pixels), through
  a two-dimensional One Euro filter (minCutoff 0.5 Hz, beta 0.007 per px/s, dCutoff 1 Hz; the derivative's magnitude sets
  one cutoff for both axes), taken as the ray through that point at the palm's fitted depth (0.45 m in the flat view, so
  the depth's noise cannot move it there) into the model by `bimHdToWorld` with the hand's scale, then onto the screen
  by `toScreen`. While the gesture is held the outline follows it; the ring's centre is fixed when it opens.
- **Radius.** R = 0.7 of the calibrated hand length (`hand.len`), else of the model hand's 0.178 m: about 12.5 cm. Its
  screen radius is the screen distance from the centre to a point R to the side at the same depth, fixed when the ring
  opens; at least 120 px, at most 0.4 of the view's smaller side. Opened for the mouse or a finger, 140 px within the
  same limits (Claude's choice: the hand's size does not apply to a mouse).
- **Edges.** The centre is moved inward so the ring and its icons stay in the view: at least R + 34 px from each edge.
- **Items.** Eight places, item i at -90 + 45 i degrees (clockwise on the screen, 0 at the top); an empty place draws
  nothing. Icons 48 px across, the name under each.

### 4.4 Choosing (math findings 7 and 8; E2)

- d is the anchor's offset on the screen from where it was when the ring opened: the ring's centre, unless the ring was
  moved in from an edge, so a ring moved in lights nothing until the palm moves. |d| under 0.25 R clears the lit item; |d| at least 0.5 R
  lights the item nearest d's direction; in between, a lit item stays lit and still follows the direction.
- Hysteresis: the lit item stays lit while its angle from d is within its nearest rival's plus 10 degrees, which for
  equal sectors is 5 degrees past their edge.
- A pinch released (true, then false) while an item is lit runs it and closes the ring. With dwell on, an item lit for
  0.4 s without change runs it.

### 4.5 Who has the hand

While the ring is open for a hand, the pointer sends nothing for it (no hover, press or click; a press under way is
cancelled), both hands pinching do not move the view, and the physics hand does not grab with it. The other hand keeps
pointing.

### 4.6 Running an item

The palette's own path: `bimTPalAct` for Select, Pan, Line, Rectangle, Circle, Dimension and Delete (so pan mode is left
first, as the palette does); `doUndo` for Undo. A running tool's options: `bimFinishCurrent`, `bimCloseCurrent`,
`bimSetArcMode(sk, true or false)`, `bimUndoLastPoint`, and Cancel by `bimEndSketch`, Escape's own path. Each is checked
again when chosen (the tool may have changed while the ring was open); a refused one says why in a toast. A failure is
caught, warned in the console and toasted.

## 5. Files

| File | What |
|---|---|
| `src/js/engine/xr/hand-ring.js` (new) | The pure core: straightness, `camDeg`, the bloom, the 2D One Euro filter, the layout with the edge shift, the pick with hysteresis, dwell, the pinch gate |
| `src/js/engine/xr/hand-ring-ui.js` (new) | The layer, the items, opening and closing, the tracker listener, the key, running an item, the palette's action |
| `src/js/engine/xr/hand-track.js` | D1; D2 (the depth keeps 0.5); each hand's `closed`, `open`, `camDeg`; the two settings' defaults |
| `src/js/engine/xr/hand-input.js` | The gate; the ring's hand left alone; the two-hand bar not with it |
| `src/js/engine/xr/hand-physics.js` | No grab with the ring's hand |
| `src/js/engine/xr/hand-view.js` | The Hands panel's button and two options |
| `src/js/engine/ui/tool-palette.js` | One entry, "Tool ring" (its action is registered by `hand-ring-ui.js`) |
| `src/js/engine/ui/shortcuts.js` | One row for the key |
| `src/js/engine/testing/hooks-ring.js` (new) | `window.__a3dRing` for the browser check |
| `src/css/workspace/engine-chrome.css` | The ring's styles |
| `src/index.html` | The three new files' includes |
| `tests/unit/hand-ring.test.mjs` (new) | The pure core, D1's pairing through `bimHtFeed`, D2's lag and the depth's filter |
| `tests/e2e/bim_phase372_tool_ring_check.mjs` (new) | The phase's browser check |
| `tests/e2e/bim_phase276_hands_check.mjs`, `tests/e2e/bim_phase362_hand_calib_check.mjs` | Their hands made physically consistent for D1 |

`tool-palette.js` (502 lines) and `shortcuts.js` (449) are already over the 400-line guideline; each grows by one line.

## 6. Tests

- Unit (`npm test`): `tests/unit/hand-ring.test.mjs`.
- The phase's browser check, once, without asking (Rule #1): the bloom opens the ring and no click was sent; direction
  and a pinch run Line; the options ring while Line runs; the key with no hand, at the mouse; the palette's button on a
  tablet's screen; Escape, outside, the palm turned away; the gesture off; dwell; no console errors.
- D2 says to rerun the V276 and V362 browser checks; with D1 their hands change, so they run after both.

## 7. Not in V372

The headset (D9); choosing one's own eight (the dock's pins, later); a second ring for more tools; Wall, Door and Window.
A fist over a selected element with "Move by hand" on can still pick it up (the physics grabs as a pinch begins); the
ring's own hand never grabs. Device tests on an iPad and with a real camera are the owner's.

## 8. What the build found (2026-12-25)

- **The checks.** The phase's browser check passed 38 of 38 on its first run (`tests/e2e/bim_phase372_tool_ring_check.mjs`:
  the gesture, no click from the fist's pinch, direction and a pinch, the options ring, Escape, the palm turned away, the
  gesture off, dwell, the key at the mouse, the arrows, outside, Finish, a tablet's palette by touch, a phone). V362's
  check passed 19 of 19. Unit tests 1139 of 1139; `npm run check` passes.
- **V276's check had one stale part.** Its calibration expected a focal length from an open hand held still. Since
  V362 the first calibration asks first and needs a turn, so it failed at the committed build too (23 of 24 there). It
  now checks that Calibrate asks and that Cancel keeps nothing; V362's check calibrates a turning hand. 24 of 24.
- **Move by hand threw what it let go; now it drops (the owner, 2026-12-25: "Drop on release").** V276's design was
  "let go: the element keeps the hand's speed". In V276's check a wall let go travelled 167.76 m before V372 and
  306.52 m after D2. A trace of that check showed the cause was mostly not the hand's speed: the camera looked almost
  straight down from 30 m, so the hand was drawn 67 times life size, with capsules a metre thick around the wall, and
  after the pinch opened they kept shoving the 1 kg wall along the ground. Now `bimHpLetGo` takes the element's speed
  away, and the hands' capsules and the elements they move are in two collision subgroups that never meet (a fingertip
  still stops on the model). Tests: `tests/unit/hand-physics.test.mjs` (a let-go box lands straight below; a fingertip
  swept through a box leaves it where it is; both failed before the change), V276's check 25 of 25 (the wall lands
  0.000 m from where it was let go).
- **The hands panel, cleaner (C-09; the owner, 2026-12-25: "it block certain stuff and i cant hide it").** It now
  shrinks to one line (the dot, the hand and its distance, Ring), shrinks itself once a hand has been tracked for
  2 s unless it has been used, keeps Camera and Settings closed until opened, and is kept as it was left. Calibrating
  keeps it open with the camera. The closed camera stays drawn 2 px wide: Safari may pause a video it cannot see, which
  the iPad test should confirm. The check found the tool palette docked on the right covering the one line, so the
  panel now moves beside the palette, or above it when the palette lies flat under it.
- **On a phone the palette's column is now full.** One more button makes it 570 px tall at 390 by 844; on a shorter
  screen it scrolls, as it already did.

