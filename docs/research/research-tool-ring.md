# Research: the tool ring, the app's tools around the hand (V372)

Started and written 2026-12-24 by Claude, at the owner's request ("Research the tool ring"), following
`docs/research/research-protocol.md`. Third of the three phases planned from the owner's feedback of 2026-12-10, after
V362 (the user's own hand) and V363 (field reports). Numbered V372 because V364 to V371 were taken by another line of
work (PRs #262, #263, #265, #266 and #268, all merged by 2026-12-25). It was V368 while the readers and the second
reader worked, as their notes call it, then briefly V370.

Three readers worked in parallel, and their notes sit beside this one, in `docs/research/research-tool-ring/`:

- `practice.md`: radial and hand-attached menus in practice (papers, platform guidance, shipped code, products): 15
  findings, constraints C1 to C8, a 77-row search log, 64 references.
- `inventory.md`: what the app's code already gives a ring, by file and line; 11 gaps; the files a build would touch.
- `math.md`: placement, stability, selection, opening and size, with experiments E1 to E3 and their tables.

The experiments' scripts, raw data and reproduction records are in `docs/research/experiments/tool-ring/`. This note
draws the three together, adds what was checked here, and ends with the owner's decisions. An independent second
reader then re-checked all of it (`second-reader.md`, beside the readers' notes); its corrections are applied here and
listed in part 9.

## 1. Abstract

The owner asked for a gesture that opens the app's own tools in a ring orbiting the hand, as in Iron Man, built from
the existing tool set. The three readers agree on most of the design. It is a ring of at most eight existing tools,
drawn flat on the screen around the palm. It holds still once it opens. A tool is chosen by the direction the hand
moves and run by a pinch. Each piece rests on practice (every pie menu, marking menu and headset hand menu found keeps
to eight items or close to it, and keeps hand menus brief) and on measurement (E2: 1.3 to 3.4 % wrong choices at eight
items, 9.9 to 15.1 % at twelve). The design departs from headset practice on one point, the opening pose. A desk
webcam sees a palm-up hand edge-on and loses a palm tipped toward the user, so the ring opens with the palm toward the
screen. In a model of ordinary hand use, a still open palm opened the ring by accident about 9 times a minute (E3).
The ring therefore opens only when the hand first makes a fist, then opens it (a "bloom") and holds about 0.8 s: about
0.8 accidental openings a minute in the model. A key on a desktop and a button on an iPad open it with no gesture.
The research also found a fault in the shipped hand code. The palm check is given MediaPipe's label instead of the
user's own hand, so it is inverted. Since V276 it has blocked the pinch whenever the palm faces the screen, which is
the ring's own pose, and allowed it in the one pose V276 meant to block. That was measured on rendered hands (E1, 19 %
agreement with the truth as called, 89 % fixed), confirmed from first principles (E4, and the second reader's check
through the whole feed path), and follows from the vendored MediaPipe's own documentation. Two browser checks pass
only on the inverted flag, so their synthetic hands are corrected with it. The recommendation is to fix that fault
first and quicken the tracker's filter, then build the ring as decisions D1 to D9 set out. The owner chose all nine
as recommended on 2026-12-25, and Claude built V372 the same day. Two checks made while building it (E5 and E6, part 6)
added a gate for a fist's pinch and kept the depth's filter as it was.

## 2. The question and the hypotheses

**The owner's words (2026-12-10):** "we need to study or expand a VR experience on the hand gesture so that we can not
just interact with the object, but also being able to use a command. You know, in Iron Man, like when you do a certain
hand gesture, you open a tool panel which is circulated or orbiting around the hand. We can try to implement that. So we
have like a tools that revolving around our hand figure. That will be based on our tool set, so we don't need to build
anything new. It's just the UI within this VR environment." Earlier in the same message: "when we rotate the hand, it
kind of confuses a little bit."

**The question.** How should a gesture open a ring of the app's existing tools around the user's tracked hand, and how
should a tool be chosen from it? The ring should open only when meant and stay steady and readable as the hand turns.
It should choose the intended tool and not tire the arm. It has to work first on a 2D screen (a desktop webcam, or an
iPad's front camera, where Safari has no WebXR) and later in a headset.

**A good answer** names, with evidence: the opening gesture and its thresholds; where the ring sits and how it turns;
how an item is chosen; how many items a ring holds and which tools fill it; its sizes on screen; how it is drawn; and
what the app's code already provides for each.

**Hypotheses** (written before the readers reported, 2026-12-24):

| | Hypothesis | What would falsify it |
|---|---|---|
| H1 | The existing tool set fills the ring with nothing new: a context set of about eight tools (the current workspace or ribbon tab) with the icons the app already draws. | Fewer than about four in five of the chosen tools have an icon, or the chosen tools need keyboard input the hand cannot give. |
| H2 | An open hand turned palm up (or palm to the camera), held for a short dwell, opens the ring reliably and rarely by accident. | Measured false openings above about one a minute of ordinary hand use at a dwell short enough to open within about half a second, or detection failing as the hand turns. |
| H3 | A ring that follows the palm's position but faces the viewer stays readable and steady through hand turns; one locked to the palm's plane does not. | The palm-locked ring's error and jitter through turns are no worse than the viewer-facing ring's. |
| H4 | Choosing by the direction a pinched hand moves (as marking menus do) tolerates camera tracking noise better than pointing at an item with the other hand. | Simulated errors for direction choice exceed those for pointing at eight items under the measured noise. |
| H5 | About eight items per ring keep choice errors low under the measured noise; twelve raise them markedly. | Errors at twelve no higher than at eight, or errors at eight already high. |
| H6 | A hand-held ring suits brief command choice (seconds), not sustained work: arm fatigue sets the limit. | Studies showing hand-attached menus used for long periods without measured fatigue. |
| H7 | The ring can be drawn in the 2D overlay the app already paints over the 3D view, so it works the same on desktop, iPad and phone. | The overlay cannot follow the hand at the view's frame rate, or the hand pointer cannot reach it. |

**Outcomes:**

| | Outcome | Evidence |
|---|---|---|
| H1 | **Supported, with two exceptions.** Every tool in the proposed default eight has an icon in the app, though in three places: the shared table (`touch-input.js:377-528`), the phone palette's own (`tool-palette.js:35-50`) and the top bar's Undo (`shell.js:11`). The first exception is that multi-point tools need Finish (leaving the line open), Undo point, Arc or Line and Cancel, which are keys only today, and Close, which is otherwise a pinch within 9 px of the first point, a small target for a webcam hand. The ring must carry them: their functions exist, but their icons do not. The second is that Wall, Door and Window hand off to BimCraft's frame, where the hand cannot act. | `inventory.md` 2.4, 2.6, gaps 5 to 7; checked here |
| H2 | **Falsified as written** (E3, a model). Per frame, "palm within 45 degrees of the camera, hand open" was right: 0 wrong of 754 frames, 0 missed of 56. Over modelled ordinary use, though, every static gate opened 4.6 to 22 times a minute over the holds tried (6.7 to 16.1 at a 0.5 s hold; this gate 9.2 to 9.6). Palm up is edge-on to a desk webcam. A fist opening into the palm came under the bar's rate only with a longer hold than the bar's half second: 1.05 to 1.20 a minute at 0.5 s, 0.73 to 0.80 at 0.8 s, with 90 to 99 % of deliberate gestures caught. | E1, E3; `practice.md` finding 7; `second-reader.md` 4.2, 4.6 |
| H3 | **Supported, and refined.** The palm centre in the picture moved 1.6 / 5.8 / 12.9 px (median / 90th percentile / largest) through turns. The measured palm normal is off by 9.8 / 42.6 / 72.6 degrees, so a ring locked to the palm's plane would swing. The refinement is that the ring also stops following once it opens. | E1; `practice.md` finding 6 |
| H4 | **Not decided by E2.** With the fingertip's scatter set at 0.8 cm (5.7 degrees at the ring), the other hand's fingertip with a 0.5 s dwell was more accurate (0.0 to 0.5 % wrong at eight) than direction (1.3 to 3.4 %). That scatter has no source (U). At a scatter matched to direction's aim (1.2 cm, 8.5 degrees), pointing gave 1.1 to 1.8 % wrong plus 0.4 to 2.7 % time-outs: neither method wins. The simulation also leaves out the two hands overlapping in one camera picture. Every headset vendor needed rules for that overlap, and a webcam in front makes it worse. Direction stays the primary on a webcam for that reason, and also for one-handed use and for speed, since it needs no dwell. Pointing is left for a recorded test and for the headset. | E2; `practice.md` finding 9; `second-reader.md` 4.1 |
| H5 | **Supported.** Wrong choices were 1.3 to 3.4 % at eight and 9.9 to 15.1 % at twelve (the middle aim), a rise of 4.4 to 7.6 times. The user's own aim sets most of it, not the tracker. | E2; `practice.md` findings 1 to 3 |
| H6 | **Supported by practice, not measured here.** Every platform keeps hand menus brief. Jang et al. 2017: after about five minutes of intermittent pointing, exertion at shoulder height was about 1.7 times that midway to the waist (Borg CR10 6.1 to 6.5 against 3.5 to 3.8). | `practice.md` findings 5, 13 |
| H7 | **Supported in a changed form, frame rate not measured.** The hand's pointer reaches only the canvas (`hand-input.js:53-60`), so no HTML is reachable by it. A ring must read the hand itself, through `bimHtListen(fn, true)` (`hand-track.js:186`), as the physics does. With that, an HTML layer moved each frame serves every device. The hands' own three.js overlay could also hold the ring, but it draws no text or pictures today. | `inventory.md` 1.3 to 1.5, gaps 2 and 4 |

## 3. Method

- **Readers.** Three research agents worked in parallel on 2026-12-24, each on one side of the question, saving their
  notes as they went (two were stopped by usage limits and resumed).
  - Practice: radial and marking menus, 3D and VR menus, shipping frameworks and platform guidance, camera-driven
    mid-air menus, activation and selection, fatigue, counter-evidence, prior art.
  - The app's code: tracking, gestures, the pointer, drawing, the tool set, icons, menus, screens, test hooks,
    settings.
  - The math: placement, stability, selection geometry, activation, size; experiments E1 to E3.
- **Search logs.** `practice.md` part 5 (77 rows) and `math.md` part 6. Web searches were pointers only (U); a fact
  used here was read in its source.
- **Sources by kind.**
  - Peer-reviewed papers: the marking-menu studies, the 3D menu surveys, camera-menu studies, fatigue, the One Euro
    filter, gesture false positives.
  - Platform design guidance: Microsoft, Meta, Apple, Android XR, Ultraleap, Unity, Kinect.
  - Open code read as text at pinned commits: MRTK2 and MRTK3, Unity's XR Interaction Toolkit, Blender, Hovercast, the
    One Euro reference code.
  - Product documentation: Autodesk Maya, Mudbox, Inventor and Fusion; Gravity Sketch; ShapesXR; Open Brush; SketchUp
    for iPad.
  - One standard: WCAG 2.2's target sizes.
  - The app's own code.
- **Experiments.** E1 to E3 by the math reader (rendered hands through the app's MediaPipe 1.2.3 and its own fitting
  functions; seeded simulations), and E4 here. Part 6.
- **Checks made here** on the readers' claims before relying on them:
  - The pointer's events go to the canvas only (`hand-input.js:53-78`).
  - `bimHtListen(fn, first)` puts a first listener at the front (`hand-track.js:186`).
  - The icon table (`touch-input.js:377`) and the palette's tools (`tool-palette.js:35-50`).
  - The palm call and its inputs (`hand-track.js:171-175`, `hand-fit.js:182`, `hand-model.js:80-111` and its unit test
    `tests/unit/hand-model.test.mjs:86-96`), and the sign from first principles (E4).
  - The right mouse button's existing uses on the view (`presentation-panel.js:587-590`, `build-ui.js:1077`).
  - The functions behind the drawing keys (`drawing-input.js:150-287`, `command-ending.js:26`).
- **Counter-evidence** was sought on purpose (part 4 of `practice.md`; 2.1 to 2.4 of `math.md`):
  - guidance against hand-anchored UI, against large rings and against curved layouts;
  - studies where mid-air menus were slow or error-prone;
  - palm-up menus shipping on headsets;
  - low false-positive results for transition gestures (DoubleFlip).
- **Second reader.** An independent agent re-checked every fact the code will use and reran every experiment, on
  2026-12-24 and 25 (`second-reader.md`); its corrections are applied in this note and listed in part 9.
- **Which tree.** Lines are cited at `039203d4`, the branch once main's V366 to V369 were merged into it. `inventory.md`
  cites `2be8b4ff`, where six of the files cited here had other line numbers; the second reader checked both.

## 4. Findings, by topic

Levels: P read in the primary source or measured here; S a dependable secondary source, the gap said; U a pointer only,
never used for the design. Confidence: high, medium, low, with the reason.

### 4.1 A fault in the shipped hand code: the palm check is inverted (P, high)

- `bimHtFeed` calls `bimHdPalmFacing(jc, side, BIM_HT_EYE)` (`hand-track.js:171`), and `side` is MediaPipe's label
  (from the track's first frame, held through flips by `bimHfAssign`).
  The same record stores the user's own hand as `user: bimHfUser(side)` (`hand-track.js:173`), and `bimHfUser` swaps
  the two labels (`hand-fit.js:182`).
- MediaPipe Tasks names the subject's own hand in an unmirrored picture. The app mirrors the picture first
  (`hand-track.js:107`), so the user's right hand is labelled "left". The vendored version's own type file says so
  (`vision.d.ts` 946-950 in the npm tarball of `@mediapipe/tasks-vision` 1.2.3, whose SHA-512 is the one pinned in
  `runtime/MANIFEST.json`; read by the second reader): "Passing a horizontally mirrored image will invert these
  outputs." V362 had the same text from MediaPipe's main branch, and a rendered hand labelled "left" in every mirrored
  frame (`research-hand-calibration.md` H7). E1 found it in all 171 frames of its yaw set, and in 81 of 103 of its pitch
  set, where the label flips as the palm tips toward the user (4.4).
- `bimHdPalmFacing` takes the hand's true side. For a right hand, (index knuckle − wrist) × (pinky knuckle − wrist)
  points out of the palm, and the function reverses it for `'left'` (`hand-model.js:80-94`). Its own unit test uses a
  right hand with `'right'` (`tests/unit/hand-model.test.mjs:86-96`).
- So the flag is inverted for both hands. E1, on rendered hands, measured 19 % agreement with the truth as called and
  89 % with `bimHfUser(side)` (886 held frames; `math.md` Table E1-4). E4, here, built a right hand from anatomy and
  found the same: as called, the flag is false with the palm to the user and true with the palm to the camera.
- E4 starts in the app's camera frame, so it skips the fitting's own reflection and MediaPipe's world points. The second
  reader closed that gap: a physical right hand before a pinhole camera, the picture mirrored as the app mirrors it,
  MediaPipe's answer built as its documentation says, fed through `bimHtFeed` itself. With the palm to the camera the
  pinch was blocked; with the palm to the user it was acted on; the same at 45 and 135 degrees. It also showed why the
  finding is robust: for a palm facing the camera or the user, the normal's depth part uses only the picture's own
  coordinates, so the flag's sign depends on the mirrored picture's layout and the label, not on MediaPipe's depth
  convention.
- **What it does today.** The pinch is gated by the flag, `pinch: !palm && ...` (`hand-track.js:175`). So since V276
  (its commit da1612dd already had the call) a pinch has been blocked whenever the palm faces the screen within about
  60 degrees (exactly, of the line from the eye through the palm), and allowed while the user looks at their own palm.
  That is the reverse of V276's intent: "Never acted on: a pinch with the palm toward the user"
  (`research-xr-interaction.md:113`).
  - Air clicks made with the palm down or sideways were unaffected, which may be why it went unnoticed.
  - It may be part of what the owner felt as confusion when turning the hand.
- **Why the checks passed.** Two browser checks hold hands that pass only on the inverted flag (`second-reader.md` 1.8
  and 1.9: computed through `bimHtFeed`, the suites not run).
  - V276's (`tests/e2e/bim_phase276_hands_check.mjs:24-36`) pairs a palm-to-camera right hand with the label
    `'right'`, which MediaPipe does not produce (`math.md` section 4, recommendation 1). With the fix it fails at l.59,
    l.71, l.92-95, l.115-123 and l.134. Labelled `'left'`, the real pairing, the fixed code pinches; the hand then sits
    in the `'left'` slot, so the check's side keys change with it, or its geometry is mirrored to keep `'right'`.
  - V362's (`tests/e2e/bim_phase362_hand_calib_check.mjs:33-41`) is commented "a right hand, its palm to the camera",
    but its fingertips lie farther from the camera than its knuckles, so its palm faces away. With the fix, its "a pinch
    brightens the outline" (l.80-82) fails; its hand needs its palm turned to the camera.
- **Why it matters to the ring.** The ring opens with the palm toward the screen (4.4) and confirms with a pinch (4.5):
  with the flag as it is, the confirming pinch would be blocked in the ring's own pose.

### 4.2 How big a ring (P, high for the shape; medium for the absolute rates)

- Practice converges on eight (`practice.md` findings 1 to 3):
  - Kurtenbach and Buxton: marking stays under 10 % errors at breadth eight only to depth two.
  - Bailly et al. 2016, relaying Kurtenbach and Buxton 1993: marking menus "can hardly contain more than eight items in
    expert mode (12 at the price of degraded performance)".
  - Shipped radial menus cap at eight: Blender's `PIE_MAX_ITEMS 8`, Mudbox, Fusion's eight slots.
  - Even counts beat odd, and the axes are faster than the diagonals.
- E2 simulated it under E1's measured tracker noise and two larger levels ('webcam', 'poor'), with the user's aim from
  pen data:
  - Wrong choices were 0.1 to 0.4 % at six items, 1.3 to 3.4 % at eight, 4.8 to 8.7 % at ten and 9.9 to 15.1 % at
    twelve (the middle aim).
  - The closed form P = 2 [1 − Φ((180/N)/σ)] matches within 0.3 points.
  - At eight, E1's tracker adds only 0.1 point to the aim's own 1.2 %. The aim, not the camera, sets the rate.
- Geometry gives the same picture: after 40 mm of travel, eight sectors tolerate 16.6 mm of sideways error and twelve
  only 10.7 mm (`practice.md` C5).
- No product found puts a large tool set in one ring. Sets grow by pages, faces or context (`practice.md` finding 14).

### 4.3 Where it sits and how it moves (P, high)

- **Anchor.** MediaPipe's own palm centre in the picture (the mean of landmarks 0, 5, 9, 13 and 17) is the steadiest
  point through turns:
  - It moved 1.6 / 5.8 / 12.9 px against the hand: 2.3 to 2.8 times less than the app's fitted 3D palm (4.5 / 13.2 /
    34.7) and 5.6 to 7.5 times less than a point beside the hand (8.9 / 42.9 / 96.9) (E1, `math.md` Table E1-1).
  - The fingertips are not an anchor: they move with every pinch.
- **Plane.** A webcam measures the palm's normal and depth poorly (9.8 / 42.6 / 72.6 degrees; 16.5 / 105.6 / 168.5 mm),
  so a ring tilted with the palm or sized by the live depth would swing and pulse (E1).
  - The roll in the picture measures well (1.2 / 5.0 / 8.6 degrees). But a ring that turns with the wrist moves the
    items under the user's aim, which is what the owner found confusing.
  - Practice agrees. MRTK3's hand solver faces the user, independent of the hand's rotation. PalmGazer turned its menu
    away from the hand's rotation because of jitter and shrinking targets (`practice.md` finding 6).
- **Holding still.** Platform guidance is against UI that keeps riding the hand:
  - Meta: "Do not anchor menus to the user's wrist".
  - Apple: "If possible, don't anchor content to a person's hands or wrists".
  - MRTK3 freezes its menu while the other hand is near, and Unity XRI widens its dead zone over a second
    (`practice.md` 4.1).
  - A ring that keeps following the hand cannot be chosen from by moving the hand. Once it opens, it holds still where
    it opened.
- **The owner's "orbiting".** The ring can still swing out around the palm as it opens. What it does not do is keep
  following the hand after that, nor turn with it.

### 4.4 How it opens (P for the measured frames and the practice; the rates are a model, medium-low)

- **Practice** (`practice.md` finding 7, C2):
  - Palm up alone opens by accident (Microsoft).
  - Shipped systems add a second condition and hysteresis. Unity XRI documents closing 15 degrees wider than it opens,
    but applies it as a cosine margin of 0.034, which widens its 30 to 60 degree cones by 2 to 4 degrees
    (`HandMenu.cs:803-804`), and waits 0.25 s after tracking loss. Kinect adds keeping still for under 500 ms.
  - None publishes a false-opening rate.
- **The webcam's view of the pose** (E1, E3):
  - The palm toward the camera is the best-measured pose: median error 9.4 degrees within 30 degrees of facing it.
  - Palm up is edge-on, with median errors of 16 to 21 degrees and 90th percentiles over 40, for true angles from 60
    to 120 degrees.
  - Tipped back toward the user, the hand was lost in all 36 frames at −90 degrees, and its label flipped from −45 to
    −75 degrees.
  - Headset practice (palm up, palm toward the user) does not carry over to a desk webcam.
- **Per frame**, "palm within 45 degrees of the camera, hand open" matched the truth: 0 wrong openings in 754 frames,
  0 misses of 56 (E3).
  - A measured 45 degrees is about 60 true, because the measurement reads tilt low.
  - The open-hand test (finger straightness, mean at least 0.9, least finger at least 0.85) passed 0 % of fists and
    pointing hands, 10 % of half-closed hands and 26 % of grips, against 88 % of flat hands. MRTK's flat-hand test
    separated less well.
  - Neither test tells a relaxed hand from a flat one: measured straightness 0.947 against 0.955.
- **Over time**, every static gate opened too often in E3's model of ordinary use. With the 45 degree cone, the open
  test and a 0.5 s hold it was 9.2 to 9.6 times a minute.
  - Most openings came from a relaxed hand resting in view with its palm to the camera (5.6 a minute), and some from
    grips that read as open (1.8).
  - A longer hold helps little, because those poses are held for seconds.
  - This matches Kohlsdorf and Starner: "Without a push-to-gesture trigger, such gestures are highly susceptible to
    false positives".
- **The bloom.** A gate that needs a change first did better. A closed hand opening into the palm toward the camera,
  held 0.8 s, opened by accident 0.73 to 0.80 times a minute and caught 90 to 99 % of deliberate openings (E3). At a
  0.5 s hold it opened 1.05 to 1.20 times a minute, so it meets the bar of one a minute only with the longer hold.
  - Turning the hand over from its back (a "flip") did worse in the model (2.5 to 4.7), but the model exaggerates
    turns.
  - The rates rest on an assumed mix of activities and orientations, so they are a model's.
- **Closing.** When the palm turns away past 60 degrees measured (hysteresis against the 45 that opens it), when the
  hand is lost for the tracker's 300 ms (`BIM_HT_LOST`, `hand-track.js:21`), or after a choice. Tracking lost
  mid-choice cancels and never fires (Meta, `practice.md` C4).
- **Other routes in.** Practice says the hand should never be the only route (Norman; Meta's limitations page;
  `practice.md` C6).
  - The right mouse button is taken on the view: right-drag pans (`presentation-panel.js:587`), right-click on the
    gizmo opens its menu (`presentation-panel.js:590`).
  - So a key on a desktop and an on-screen button on an iPad are the free routes. Both open the ring at once, with no
    false openings.

### 4.5 How a tool is chosen (P; high for the growth with the number of items, medium for the rates; the methods' ranking rests on an unsourced scatter, U)

- **By direction from the frozen centre** (E2):
  - The item is highlighted once the palm is at least half the radius out, and cleared inside a quarter of it.
  - Hysteresis of 5 degrees on the sector edges cut the highlight's flicker from 0.62 to 0.009 changes a trial at
    worst (twelve items, 'poor'), without changing direction's errors (within 0.4 points). The 0.1 R margin on the
    ring's edges, also simulated, belongs to the pointing method, where it turned time-outs into choices and raised the
    wrong ones (twelve items, 'poor': 2.9 to 5.3 %).
  - A filter on the moving point must smooth it as a vector. Filtered axis by axis, a fast move's direction bends by
    up to 3.19 degrees (E2's axis bias).
- **Confirming.** Practice gives two orders:
  - Pinch, move, release (Android XR's own navigation; Blender's press, flick, release; Maya: "It doesn't matter how far
    you drag"; `practice.md` finding 8).
  - Move, then pinch (`math.md` recommendation 5), which keeps the pinch short and the highlight visible before it.
  - Both read the same direction, so one rule serves both: a pinch released over a highlighted item runs it, whenever
    the pinch began; released at the centre, nothing runs.
- **Dwell** (about 0.4 s, Hovercast) suits beginners and hands whose pinch the camera misreads. Kinect dropped hover
  for press because hovering does not get faster with practice (`practice.md` finding 10). So dwell is an option, not
  the default.
- **Not chosen:**
  - A wrist dial: 13.6 to 26.2 % wrong at eight items (E2). Wrist roll is the app's worst-tracked input (V362), and
    Apple reserves the rolling motion.
  - The other hand's pointing, for now: no better than direction once their aims are matched (H4 above), and the two
    hands overlap in one camera picture.

### 4.6 Sizes on the screen (P for the projection, read in the code; medium for the proportions)

- In the app's projection the ring's radius on screen is R × 1.2 H / Z pixels, for a radius R and a hand Z metres from
  the camera on a view H pixels high. The flat (orthographic) view draws the hand, and so the ring, as if at 0.45 m
  (`math.md` 2.5).
  - A 12 cm ring on an 800 px view is 384, 256, 192 and 144 px in radius at 0.3, 0.45, 0.6 and 0.8 m.
- The model hand's middle fingertip is 11 cm from the palm centre, so a radius of 12 to 13 cm at the hand (about 0.7 of
  the calibrated hand length) keeps the items clear of the fingers.
- Size the ring once, when it opens, then keep it in screen pixels: at least 120 px and at most 0.4 of the view's
  smaller side.
- Icons at least 44 px (WCAG 2.2's enhanced target, AAA; 24 px is its AA minimum). Eight items are then 113 to 251 px
  apart along the ring.
- Kinect's smallest reliable camera target was 220 by 220 px on 1080p (`practice.md` finding 12). That is for pointing
  at a target. Direction choice needs travel, not target size, so it is the dwell option's guide.

### 4.7 Which tools, and what the hand cannot do today (P, code read)

- **The tool set** (`inventory.md` part 1):
  - 270 typed commands (261 runnable), 150 ribbon actions (8 not implemented), and one catalogue of 1,322 entries.
    (`inventory.md` counted 266, 257 and 1,318 before main's V366, V367 and V369 added ANALYZEDESIGN, PRESENTDESIGN,
    NEWOPTION and OPTIONS.)
  - 986 of those entries are sister-app tools that run only in their app's frame.
  - 27 typed commands and 25 ribbon actions hand off to another app; the building tools (Wall, Door, Window, Column and
    more) go to BimCraft's frame (`hub.js:160-180`).
  - The hand's events reach only the canvas, so a hand cannot act in any frame.
- **What a tool needs after it is chosen.** 41 commands start a point tool directly. A pinch gives a point, so those
  work. 30 open a dialog, which the hand cannot press.
- **Ending a tool.** Finish (leaving the line open), arc or line, undo a point and cancel are keys only today
  (`touch-input.js:207-251`, Escape at `:281`; `BIM_SKETCH_KEYS`, `drawing-input.js:253-271`). Close is also a click
  within 9 px of the first point, for a line or polyline of three or more points (`drawing-input.js:548-556`). Their
  functions exist:
  - `bimFinishCurrent` (`drawing-input.js:166`), `bimCloseCurrent` (`:159`), `bimUndoLastPoint` (`:177`);
  - `bimSetArcMode` (`:236`), with `bimCanClose` (`:150`) and `bimCanArc` (`:231`);
  - `bimEndSketch` (`command-ending.js:26`);
  - the prompt's own list, `bimPromptOpts` (`drawing-input.js:280-287`), which offers Close, Arc or Line and Undo, for
    the line and polyline tools only (`:290-291`); Finish and Cancel are not in it.
  - A hand user today can close a polyline only by pinching within 9 px of its first point, and cannot leave it open,
    undo a point, switch arc and line, or cancel without a keyboard. Carrying these in the ring while a tool runs
    closes that gap.
- **The nearest curated set** is the phone and tablet palette (`tool-palette.js:35-50`): Select, Pan, Line, Rectangle,
  Circle, Wall, Door, Window, Dimension, Delete and All tools.
  - Wall, Door and Window are BimCraft hand-offs, and All tools is a list the hand cannot press.
  - The other seven plus Undo make eight that a hand can finish, each with an icon in the app (H1).
- **Every drawing tool turns the view to the flat plan when it starts** (`plan-mode-sketch.js:472-477`). The ring is
  drawn on the screen, so it is unaffected.

### 4.8 Fatigue, and the ring's place among the app's routes (P, high as principle)

- **Use.** Hand menus are for brief, occasional choices (Microsoft, Meta, Apple, Ultraleap, Android XR; TULIP; Lediaeva
  and LaViola; `practice.md` finding 5). The ring is a transient: open, one choice, closed.
- **Height.** Exertion builds within minutes and is about 1.7 times as high at shoulder height as midway to the waist
  (Jang et al. 2017), so the ring must work with the hand low and the arm bent.
  - A laptop or tablet camera may not see a hand held low enough to rest; this is an open question (part 10).
- **Speed.** Mid-air menus are slower than touch or a mouse (Bailly et al. 2011: 5.8 s against 2.4 s for a two-level
  choice). The ring is an extra route for when the hand is already up, not a faster one than the ribbon or Ctrl+K
  (`practice.md` 4.1).
- **What the ring is.** The science-fiction critique and Norman's essay point the same way: a visible, labelled menu
  worked by the hand, with feedback and undo, not a gesture per command (`practice.md` finding 15, C7).
  - The Iron Man reference sets the mood; nothing is copied from the films.

### 4.9 The tracker's own filter (P, medium-high)

- **The current setting.** The tracker's One Euro filter (`BIM_HT_EURO`, beta 0.5 per m/s, `hand-track.js:21`) has a
  beta about 17 times below Casiez's published 0.007, with that value, given for display pixels, read here as camera
  pixels at 0.45 m. It acts as a fixed 1 Hz low-pass.
  - The palm centre, filtered as the tracker filters, trails by 35 camera pixels at 320 px/s, against 12.4 with
    Casiez's tuning. A camera pixel is 1.73 screen pixels on an 800 px view, so about 60 against 21 on the screen.
  - It is 20 degrees behind a hand turning at 180 degrees a second, against 6.
  - Source: E1, `math.md` Table E1-3, 2.2.
- **The change.** Raising beta toward 8.6 per m/s (0.007 per px/s at 0.45 m) would cut that lag about threefold.
  - The minimum cutoff is unchanged, so jitter at rest is unchanged.
  - The noise's own effect on the cutoff is small: 0.324 instead of 0.308 of the jitter left.
  - It changes the existing tracker, so it needs its own check.
- **For the ring's anchor:** a vector One Euro filter in camera pixels, minimum cutoff 0.5 Hz, beta 0.007 per px/s,
  until the ring opens (`math.md` recommendation 4).

## 5. The alternatives compared

**Opening the ring**

| | Accidental openings (E3, a model) | Deliberate caught | For | Against |
|---|---|---|---|---|
| Fist, then open palm to the screen, held 0.8 s (bloom) | 0.73 to 0.80 a minute | 90 to 99 % | A gesture, as asked; under one a minute in the model with the 0.8 s hold (1.05 to 1.20 at 0.5 s) | A model's rate; the fist is MediaPipe's weakest pose (V362 H6) |
| A key (desktop) or an on-screen button (iPad) | none | every press | Certain; also a route without a hand | Not a gesture on its own |
| Still open palm to the screen, held 0.5 s | 9.2 to 9.6 a minute | 100 % | Simplest | Opens by accident about every 6 s of hand use (model) |
| Palm up or toward the user (headset practice) | 6.7 to 7.4 a minute (the back to the camera) | 90 to 93 % | Familiar from headsets | Edge-on or lost on a desk webcam (E1) |
| Turning the hand over (flip) | 2.5 to 4.7 a minute | 92 to 99 % | DoubleFlip worked on phones | Worse here; the model exaggerates turns |

Recommended: the bloom and the key or button together (D3).

**Choosing an item**

| | Wrong at 8 items (E2, middle aim) | For | Against |
|---|---|---|---|
| Direction from the frozen centre, pinch released to run | 1.3 to 3.4 % | One hand; no dwell; shipped practice (Android XR, Blender, Maya) | The user's aim sets the error; a pinch must be read |
| The other hand's fingertip, 0.5 s dwell | 0.0 to 0.5 % at an unsourced 0.8 cm scatter (U); 1.1 to 1.8 % plus 0.4 to 2.7 % time-outs at a scatter matched to direction's aim | Accurate if the fingertip's scatter is as small as assumed | Two hands overlap in one camera picture (not simulated); a dwell on every choice |
| Dwell on a direction, 0.4 s | as direction | No pinch needed | Never gets faster (Kinect) |
| Wrist dial | 13.6 to 26.2 % | One hand, no travel | Roll is the worst-tracked input; reserved by Apple |

Recommended: direction, with the pinch released to run; dwell as an option (D5).

**Where the ring sits**

| | For | Against |
|---|---|---|
| Forms at the palm, then holds still, flat and upright on the screen | Steadiest (E1); the hand's movement becomes the choice; platform guidance | Not "revolving around the hand" after it opens |
| Keeps following the palm while open | The literal picture | The hand chases its own menu; direction choice impossible; against Meta, Apple, MRTK |
| Tilted and turned with the palm (3D) | Looks attached to the hand | Normal off by up to 72.6 degrees (E1); turning moves items under the aim |

Recommended: forms at the palm, then holds still (D4).

**How it is drawn**

| | For | Against |
|---|---|---|
| An HTML layer over the view | The app's SVG icons and names as they are; crisp; the same on every device; testable by the browser check; a mouse or finger can use it too | Not visible in the headset mode |
| The hands' three.js scene (`hand-view.js`) | Drawn with the hand, in the view's depth; the way to a headset later | Every icon and name must become a texture; no text there today (`inventory.md` gap 4) |

Recommended: HTML now; the headset's ring later (D8, D9).

## 6. The experiments

All six reproduce; scripts and raw data are in `docs/research/experiments/tool-ring/`, each with its rerun command in
its header, and the full tables of E1 to E4 are in `math.md` section 3. The second reader reran E1 to E4 on
2026-12-25: E1's, E2's and E3's analyses came out byte for byte the same, E3's Chromium render frame for frame, and E4
identical. E5 and E6 were run while V372 was being specified, after the second reading, and have had no second reader.

- **E1, stability through turns (measured, rendered hands).**
  - Method: the generic hands (`runtime/webxr-hands/1.0.20`), rendered with three.js at 0.45 m. Each frame was
    mirrored as the app does and given to the app's MediaPipe 1.2.3, then fitted with the app's own functions.
  - Poses: held poses through yaw, pitch and roll up to 60 degrees, and sweeps at 180 degrees a second, both hands.
  - Results:
    - The anchors and normals of 4.3.
    - The lag of 4.9.
    - The palm flag's 19 % against 89 % (4.1).
    - The palm toward the camera as the best-measured pose (4.4).
  - Limit: the fingers were straight (the harness's curl moved no joint, found in E3).
- **E2, selection error against the number of items (simulation).**
  - Method: a seeded Monte Carlo (20,000 trials a cell) in camera pixels at 0.45 m, ring radius 8 cm. Tracker noise at
    E1's level and two larger ones; the user's aim for a direction from pen marking-menu data, and for a fingertip a
    scatter with no source (U).
  - Methods compared: direction from a frozen centre, the other hand's fingertip with a dwell, and a wrist dial; with
    and without hysteresis and filters.
  - Results: 4.2 and 4.5. A closed form agrees within 0.3 points.
  - Limit: the user's aim in the air is assumed, so E2 ranks the numbers of items (H5), not the methods (H4).
- **E3, false openings over ordinary hand poses (measured frames, then a model).**
  - Part A: six hand shapes rendered through 17 orientations each, both hands, with the fingers bent by forward
    kinematics, through MediaPipe, testing each gate per frame.
  - Part B: a seeded stream of ordinary activities (600 minutes a cell), drawing each frame from the measured frames.
  - Results: 4.4. The activity mix and the orientations are assumptions, so the absolute rates are a model's.
- **E4, the palm flag's sign from first principles (here).**
  - Method: a right hand built from anatomy, not rendered, in the app's right-handed camera frame. It was passed through
    the engine's own `bimHdFrom21` and `bimHdPalmFacing`, with the eye where `hand-track.js` puts it.
  - Result: as called (MediaPipe's label, `'left'`), the flag is false with the palm to the user and true with the palm
    to the camera. With the user's own hand (`'right'`) it is the reverse, as intended. Output: `e4-results.txt`.
  - This is independent of E1's renderer. The label convention it rests on is in the vendored MediaPipe's own
    documentation (4.1). E4 starts in the app's camera frame; the second reader's check through the whole feed path
    covers the rest (4.1).
- **E5, a fist reads as a pinch (measured frames, through the app's fit).** Added while specifying V372.
  - Method: E3's rendered frames, both hands, through `bimHfShape`, `bimHfPlace` and `bimHdFrom21`, uncalibrated and
    with a profile calibrated from the flat frames. A frame pinches when the thumb tip is within 2.5 cm of the index tip.
  - Result: with the palm within 60 degrees of the camera, 25.0 % of fist frames pinch uncalibrated and 11.1 %
    calibrated. The median thumb-to-index distance is 3.1 cm, inside the pinch's 2.5 to 4 cm hysteresis band. So the
    gesture's fist would click before the ring opens.
  - A hypothesis refuted: the index finger's straightness does not separate a fist from a pinch (fist 0.30 / 0.68 /
    0.85 at the 5th, 50th and 95th percentiles), so a rule on it removed no fist pinch. The mean of all four fingers
    does: closed in 100 % of fist frames, 0 % of grip frames.
  - Consequence: while the gesture is on, a pinch that begins in a closed hand waits (SPEC 4.2). Output: `e5-results.txt`.
- **E6, the tracker's noise at rest, and D2's cost (measured, then simulated).** Added while specifying V372.
  - Method: the noise of each coordinate over E1's 111 held poses, then the app's `bimHdEuro` run on the same Gaussian
    noise with beta 0.5 and 8.6 (10 runs of 60 s each).
  - Result: median noise 0.41 mm for the world points, 0.18 and 0.29 mm across and up, 2.44 mm in depth. Beta 8.6 adds
    1 to 2 % to the first three (3 to 6 % at the 90th percentile) and 11 % to the depth (38 % at the 90th percentile).
  - Consequence: D2 uses beta 8.6 for the world points and the place across the image; the depth keeps 0.5. Output:
    `e6-results.txt`.

## 7. Edges

- **Distance.** Closer than about 0.36 m on an 800 px view, the size clamp (0.4 of the smaller side) applies. At 0.8 m
  the ring is 144 px, still over the 120 px floor. The fitted depth scales with the camera's assumed field of view
  (part 10).
- **The palm's angle.** A measured 45 degrees opens the ring and is about 60 degrees true. At 60 degrees true, half the
  frames passed (E3). Past 60 degrees measured, it closes.
- **The flat view.** The hand and the ring are drawn as if at 0.45 m, whatever the hand's depth.
- **Drawing tools** turn the view to the flat plan. The ring, drawn on the screen, is unaffected, and the tool's own
  options take its place while the tool runs (D7).
- **Screen edges.** A ring opened near an edge moves inward, as pie menus have since Callahan et al. (S).
- **Either hand** opens it (Apple: avoid gestures that need a specific hand). The ring belongs to the hand that opened
  it. The other hand stays a pointer.
- **Directions.** The app mirrors the picture, so a movement to the user's right appears on the screen's right.
  Directions are read in the screen's frame, and the browser check should move a hand right and see the right-hand item
  lit (`practice.md` 4.2, question 4).
- **Two hands close together.** MediaPipe can merge or lose them, and labels flip when hands overlap (V362, issue
  3047). Two hands pinching already move the view (`hand-input.js:105-123`), so the ring must take its hand away from
  that while open.
- **The fist.** V362 found a fist's label drops to a wrong one at a score of 0.52 to 0.55, and E3 found fists in 106
  of 136 frames. The bloom's catch rate already includes those misses. The hand's continuity of side (`bimHfAssign`)
  rides over label flips.
- **The headset mode** stops the hand's events and draws in stereo (`headset-view.js:110-112`, `171-172`). No ring
  there in V372 (D9).
- **Screens.** On phones the palette replaces the ribbon (`ribbon.js:116-120`); on the overlay tier, phones and
  tablets, the palette shows and the dock is hidden (`left-shell.css:86-87`). The ring is drawn in screen pixels, so it
  fits any of them within the clamp.
- **Offline.** The single file from `file://` has no sister-app tools anyway. The ring's eight tools are the app's own.
- **Listeners that hit-test on `pointerdown` alone**, such as the field pins (`fr-pins.js:80`), never see the hand.
  That is unchanged by the ring.

## 8. What the app already has

From `inventory.md` (parts 1 to 4), with the key lines re-read here (part 3) and by the second reader, at `039203d4`.

| Need | What exists | Where |
|---|---|---|
| Hands in model coordinates | MediaPipe 1.2.3, two hands, 25 joints a hand each frame, with `pinch`, `palm`, `img` (the 21 picture points) | `hand-track.js:19`, `55-56`, `139-180`; `hand-pose.js:42-54` |
| A way to take the hand first | `bimHtListen(fn, true)`; the physics already does it | `hand-track.js:186`; `hand-physics.js:145` |
| A way to keep the pointer off a hand | The pointer skips a hand holding an element; a ring needs the same | `hand-input.js:92` |
| The pointer | Mouse events to the canvas only, left button, at the index knuckle | `hand-input.js:53-78` |
| The palm check and the pinch | Inverted as called (4.1) | `hand-track.js:171-175`; `hand-model.js:80-111`; `hand-fit.js:182` |
| A filter | `bimHdEuro` (One Euro, scalar) | `hand-model.js`; `BIM_HT_EURO`, `hand-track.js:21` |
| Settings | One `localStorage` object, a writer per key; a hand profile per project, by choice | `hand-track.js:25-41`; `project-file.js:30-31` |
| Icons | 149 SVG icons, 24 by 24, `currentColor`; the palette's own; Undo's in the top bar | `touch-input.js:377-528`; `tool-palette.js:35-50`; `shell.js:11` |
| Tools and their runner | The catalogue, `bimCmdRun`, `bimCmdRecent` and use counts | `command-catalogue.js:151-171`, `219-229`, `265-285` |
| A tool's own options | Finish, close, undo a point, arc or line, cancel; the prompt's list (Close, Arc or Line, Undo); a click near the first point closes | `drawing-input.js:150-291`, `548-556`; `command-ending.js:26`; `touch-input.js:281` |
| The right mouse button | Taken: pan, and the gizmo's menu; no browser menu on the canvas | `presentation-panel.js:587-590`; `build-ui.js:1077` |
| The hands' drawing | three.js overlay above the view, `pointer-events:none`, every frame; the Hands panel | `hand-view.js:48-80`, `94-187`; `engine-chrome.css:274` |
| Test hooks | `window.__a3dHands`: hands without a camera, synthetic MediaPipe answers, the pointer's log | `hooks-boards.js:521-556`; `tests/e2e/bim_phase276_hands_check.mjs:23-39`, `74-86` |
| Menus | No radial or ring menu anywhere; the nearest is the phone palette | `tool-palette.js:30-197` |

A build would add one file (`src/js/engine/xr/hand-ring.js`, its pure parts unit-tested like `hand-model.js`) and
touch `hand-track.js`, `hand-input.js`, `hand-view.js` (the Hands panel), `hooks-boards.js`, `src/index.html` and the
CSS; `inventory.md` part 4 lists each and why, and its browser check would be
`tests/e2e/bim_phase372_tool_ring_check.mjs`. The palette's icon table, `BIM_TPAL_TOOLS`, is private to its file and
would be exported; Undo's icon is in `shell.js`, outside the engine's modules, and would be copied. Files already over
400 lines (`tool-palette.js` 502, `touch-input.js` 531, `hooks-boards.js` 556, `drawing-input.js` 922) are read from,
not grown, where it can be helped.

## 9. Risks and threats to validity

- **No real camera, no real users.** Every hand measurement is one rendered model hand at one distance, lightly noised,
  in SwiftShader. A real webcam brings more noise, blur and lost frames.
  - E1's fingers were straight.
  - E2's direction aim comes from pen studies, and its fingertip scatter from no source.
  - E3's ordinary use is an assumed mix.
  - The absolute numbers (error rates, false openings a minute) are starting values for the device test, not results.
    The rankings carry over.
- **Common cause.** E1 and E3 use the app's own fitting functions. The palm finding stands on three independent legs:
  the vendored MediaPipe's documentation, read in the pinned tarball; first principles through the whole feed path (E4
  and the second reader); and E1's measurement through MediaPipe itself. None of them is a real camera.
  - Mitigation: the first device test should show the palm to the camera and pinch, and look at the user's own palm
    and pinch.
- **The fix changes learned behaviour.** After it, pinching with the palm toward the screen works and pinching while
  looking at the palm does not. Anyone who learned the old behaviour will notice. It also changes the hands of two
  browser checks (4.1).
- **Fatigue and framing.** The camera's field of view may force the hand up, against 4.8. Not measured.
- **The bloom's rate is a model's.** If the device test shows it opening too often, the key or button remains, and the
  gesture can be turned off.
- **Second reader** (`second-reader.md`; a separate agent that did not write this note, 2026-12-24 and 25). It marked
  each finding confirmed, corrected or unverifiable; none was unverifiable. Confirmed without correction: every
  experiment reproduces; the tables against the results files; the default eight's icons; the right mouse button's
  uses; the size formula and its table; eight of the ten external sources as quoted. Corrected, and applied here:
  1. The palm fix breaks two browser checks, V276's and V362's, not one (4.1, D1).
  2. E2 does not decide H4: the fingertip's scatter has no source (H4, 4.5, parts 5 and 6, D5).
  3. The phase number was taken while the note was written (now V372, after main took V370 as well).
  4. A pinch can close a polyline at its first point; what needs a keyboard is leaving it open, undoing a point, arc
     and line, and cancelling (H1, 4.7, D7).
  5. Unity XRI's documented 15 degree closing margin works out at 2 to 4 degrees (4.4).
  6. Line numbers and counts moved when main was merged (parts 3, 4, 7, 8).
  7. The bloom meets the bar's rate only with the 0.8 s hold (H2, 4.4, part 5).
  8. The filter's numbers: 12.4 px, not 13; camera pixels, not the drawn hand's; beta's unit (4.9, D2).
  9. Overstated ratios: 2.3 to 2.8 and 5.6 to 7.5 times (4.3); about 1.7 times, not nearly double (H6, 4.8).
  10. Smaller ones: the 0.1 R margin is the pointing method's (4.5); the Bailly quote in full (4.2); the prompt's list
      (4.7, D7); the catalogue's lines (part 8); the ribbon refused on phones only (part 7); `BIM_SKETCH_KEYS` from
      line 253 (4.7); V276's intent in its own words (4.1); the 171 frames are the yaw set (4.1); 9.2 to 9.6 is one
      gate's (H2).
  One slip of the second reader's own, found here: the picture is mirrored at `hand-track.js:107`, not `:104`.

## 10. What is still open

1. **A real webcam's and an iPad's noise.** Record a session per device and replay it against the gates and the
   selection (replaces E2's 'webcam' and 'poor' brackets).
2. **The iPad's field of view.** `bimHdFocal(640, 60)` assumes 60 degrees. Front cameras are often wider, and Center
   Stage crops while it runs. The fitted depth, and the ring's size, scale with it.
3. **The user's aim with a hand in the air.** Ren and O'Neill's freehand marking-menu study (3DUI 2012) was refused
   (403 at Bath and CORE). A short test with users would fix the absolute error rates.
4. **False openings in real use.** Record ordinary hand use once (Kohlsdorf and Starner's method) and replay it against
   each gate, for a rate per minute and per hour.
5. **A closed pinch.** No pinch with the thumb on the index was rendered, so the open test's rejection of pinches and
   a pinch-confirm gate are unmeasured. (E5 measured the reverse: a fist that reads as a pinch.)
6. **MediaPipe's own smoothing in VIDEO mode**, and so any lag before the app's filter. Not verified.
7. **Where a resting hand is still seen** by a laptop or tablet camera at arm's length.
8. **Unread sources that could refine a number:**
   - Callahan et al. 1988 (ACM behind a bot check).
   - Gebhardt et al. 2013 (RWTH reset).
   - Look and Turn 2022 (UniBw reset).
   - Fusion's default marking-menu contents (Autodesk blog refused).

   None is load-bearing (`practice.md` 4.3 lists every refused host).
9. **Move by hand threw what it let go** (closed). Found while rerunning V276's check for D2 (V372 SPEC part 8): a
   wall let go travelled 167.76 m before V372 and 306.52 m after D2, shoved mostly by the hand's own capsules, drawn
   67 times life size. The owner, 2026-12-25: "Drop on release"; done in V372.

## 11. The owner's decisions

Asked together on 2026-12-25, each with a recommendation. The owner, 2026-12-25: "As recommended". All nine as
recommended, so Claude builds V372 (`docs/work-orders/v372/`).

**D1. Fix the inverted palm check first?** Pass the user's own hand (`bimHfUser(side)`) to `bimHdPalmFacing` at
`hand-track.js:171`. Add a unit test with MediaPipe's real pairing, and correct the two browser checks whose hands
pass only on the inverted flag: V276's (labelled `'left'` with its side keys changed, or its geometry mirrored) and
V362's (its palm turned to the camera). As its own small change, before the ring.
- Recommended: yes. Today it blocks the pinch with the palm toward the screen, which is the ring's own pose, and
  allows it in the pose V276 meant to block (4.1, E1, E4).
- Otherwise: build the ring on an inverted flag, and its confirming pinch fails.

**D2. Quicken the tracker's filter?** Raise `BIM_HT_EURO`'s beta from 0.5 toward 8.6 per m/s, with the V276 and V362
browser checks rerun.
- Recommended: yes, with D1. The hand's lag falls about threefold (at 320 px/s, 35 to 12 camera pixels, about 60 to
  21 on an 800 px view; 20 degrees to 6 behind a hand turning at 180 degrees a second), and jitter at rest is
  unchanged (4.9).
- Otherwise: keep today's feel until the device test.

**D3. How does the ring open?**
- (a) A fist opening into a flat palm toward the screen, held about 0.8 s, plus a key on a desktop and a button on an
  iPad that open it at once. The gesture can be turned off in the Hands panel. With no hand in view, the key or button
  opens it at the mouse pointer or the screen's centre, for the mouse or a finger. **Recommended** (4.4; E3: 0.73 to
  0.80 accidental openings a minute in the model).
- (b) The key and button only: no accidental openings, but not the gesture asked for.
- (c) A still open palm toward the screen, held 0.5 s: about 9 accidental openings a minute in the model.
- (d) Palm up, as headsets do: edge-on to a desk webcam.

**D4. Where does it sit and how does it move?**
- (a) It forms around the palm while the gesture is held. Then it holds still where it opened, flat and upright on the
  screen, never turning with the wrist, moved inward near the screen's edges. **Recommended** (4.3).
- (b) It keeps following the palm while open: the literal picture, but the hand then chases its own menu and cannot
  choose by direction.
- (c) It tilts and turns with the palm: the palm's measured normal is off by up to 72.6 degrees.

**D5. How is a tool chosen?**
- (a) The item lights by the direction the palm has moved from the ring's centre (once half the radius out, with
  hysteresis). A pinch released over a lit item runs it, whether the pinch began before the move (pinch, move,
  release) or after it (move, then pinch). Released at the centre, nothing runs. "Hold still to choose" (0.4 s) is an
  option in the Hands panel. **Recommended** (4.5; E2).
- (b) Pointing with the other hand: no better than direction once their aims are matched (E2), and two hands overlap
  in one camera picture. Kept for the headset.
- (c) Turning the wrist like a dial: 13.6 to 26.2 % wrong at eight.

**D6. How many tools in a ring?**
- (a) At most eight, the four most used on the axes. Six if the device test shows eight too error-prone. More tools by
  a second ring later, not by more slices. **Recommended** (4.2; E2: 1.3 to 3.4 % wrong at eight, 9.9 to 15.1 % at
  twelve).
- (b) Twelve.

**D7. Which tools?**
- (a) **Recommended** (4.7):
  - When no tool runs: eight the hand can finish, from the phone palette the owner knows. Select (top), Line (right),
    Undo (left) and Delete (bottom) on the axes; Rectangle, Circle, Dimension and Pan between them.
  - While a tool runs: its own options: those the prompt offers at that moment (Close, Arc or Line, Undo point), plus
    Finish and Cancel, which the prompt leaves to the keyboard. All but Close are keyboard-only today, and Close needs
    a pinch within 9 px of the first point.
  - Wall, Door and Window stay out for now: they open BimCraft's frame, where the hand cannot act.
  - Choosing your own eight comes later (the dock's pins are the likely route).
- (b) Your pinned tools for the current discipline (the first eight).
- (c) The current ribbon tab's tools: usually more than eight, so it needs pages.

**D8. How is it drawn?**
- (a) As an HTML layer over the view, with the app's own icons and names: crisp, the same on desktop, iPad and phone,
  and usable by a mouse or finger too. **Recommended** (part 5).
- (b) In the hands' three.js scene, which needs every icon and name turned into a texture.

**D9. Headsets?**
- (a) Later, not in V372. The app's headset mode stops the hand's events and the ring is drawn on the screen. A headset
  ring needs its own opening, since Quest's system takes the palm pinch and Meta recommends the non-dominant hand's
  palm-up index pinch, and it needs a 3D drawing. **Recommended** (`practice.md` C8).
- (b) In V372 as well.

## 12. References

The load-bearing sources, with what was read and the level; every source, with its URL and what was read, is in
`practice.md` part 6 (64 entries) and `math.md` part 6. All read 2026-12-24 unless noted.

| Source | URL | What was read | Level |
|---|---|---|---|
| Kurtenbach, Buxton, The limits of expert performance using hierarchic marking menus, INTERCHI 1993 | https://research.autodesk.com/app/uploads/2023/03/the-limits-of-expert.pdf_recyw5wL6ekPqcE4Q.pdf | full text | P |
| Kurtenbach, Buxton, User learning and performance with marking menus, CHI 1994 | https://research.autodesk.com/app/uploads/2023/03/user-learning-and-performance.pdf_recFBbPwmG7SW9uDe.pdf | full text | P |
| Bailly, Lecolinet, Nigay, Visual menu techniques, ACM Computing Surveys 49(4), 2016 | https://biblio.telecom-paristech.fr/cgi-bin/download.cgi?id=16664 | sections 2, 3.2, 3.3, 4.2 to 4.4 | P |
| Zhao, Agrawala, Hinckley, Zone and polygon menus, CHI 2006 | https://www.microsoft.com/en-us/research/wp-content/uploads/2016/11/Zone-Polygon-Menus-CHI-2006.pdf | orientation-menu accuracies | P |
| Bailly, Walter, Müller, Ning, Lecolinet, Comparing free hand menu techniques for distant displays, INTERACT 2011 | https://biblio.telecom-paristech.fr/cgi-bin/download.cgi?id=11589 | full text | P |
| Lediaeva, LaViola, Evaluation of body-referenced graphical menus in virtual environments, GI 2020 | https://graphicsinterface.org/wp-content/uploads/gi2020-31.pdf | full text | P |
| Pfeuffer et al., PalmGazer, SUI 2023 | https://arxiv.org/pdf/2306.12402 | full text | P |
| Rahman, Gustafson, Irani, Subramanian, Tilt techniques, CHI 2009 | https://hci.cs.umanitoba.ca/assets/publication_files/2009-CHI-Rahman-TiltDexterity.pdf | experiment 1, recommendations | P |
| Jang, Stuerzlinger, Ambike, Ramani, Modeling cumulative arm fatigue in mid-air interaction, CHI 2017 | https://engineering.purdue.edu/cdesign/wp/wp-content/uploads/2017/05/CumulativeFatigue_CHI17_Jang-et-al..pdf | full text | P |
| Casiez, Roussel, Vogel, 1 Euro filter, CHI 2012; reference code at 3e2b68b | https://gery.casiez.net/publications/CHI2012-casiez.pdf ; https://github.com/casiez/OneEuroFilter | equations, tuning, code | P |
| Kohlsdorf, Starner, MAGIC summoning, JMLR 14, 2013 | https://jmlr.org/papers/volume14/kohlsdorf13a/kohlsdorf13a.pdf | the metric, the everyday gesture library, the push-to-gesture quote | P |
| Ruiz, Li, DoubleFlip, CHI 2011 | https://research.google.com/pubs/archive/37155.pdf | data set, false-positive result | P |
| Microsoft, Hand menu (mixed reality design) | https://learn.microsoft.com/en-us/windows/mixed-reality/design/hand-menu | whole page | P |
| Meta, Hands UI best practices | https://developers.meta.com/horizon/design/hands-ui-best-practices/ | whole page | P |
| Meta, Limitations and mitigations (hands), updated 2026-12-10 | https://developers.meta.com/vr/llmstxt/design/hands-limitations-mitigations.md | whole page | P |
| Apple, Human Interface Guidelines, Gestures (changed 2026-10-28) | https://developer.apple.com/design/human-interface-guidelines/gestures.md | visionOS sections, system overlays | P |
| Android XR, Foundations (design), updated 2026-01-16 | https://developer.android.com/design/ui/xr/guides/foundations | system gestures, input | P |
| Ultraleap, XR guidelines, Hand Controls | https://docs.ultraleap.com/xr-guidelines/Components/handcontrols.html | whole page | P |
| Unity, XR Interaction Toolkit, `HandMenu.cs` (3.1.2 and 3.4.0) and the manual's Hand Menu page | https://download.packages.unity.com/com.unity.xr.interaction.toolkit/-/com.unity.xr.interaction.toolkit-3.4.0.tgz ; https://docs.unity3d.com/Packages/com.unity.xr.interaction.toolkit@3.4/manual/hand-menu.html | fields and defaults (`HandMenu.cs:803-804`, `FollowPresetDatum.cs:133` and `:139`, re-read by the second reader); whole page | P, code |
| MRTK3, BSD-3-Clause, commit 83c8c1d | https://github.com/MixedRealityToolkit/MixedRealityToolkit-Unity | `HandConstraint.cs`, `HandConstraintPalmUp.cs` and the solvers | P, code |
| Microsoft, Kinect for Windows Human Interface Guidelines v1.8.0 | https://download.microsoft.com/download/B/0/7/B070724E-52B4-4B1A-BD1B-05CC28D07899/Human_Interface_Guidelines_v1.8.0.pdf | gestures, targets, engagement | P |
| Blender 5.3 Manual, Pie Menus; source at fd54482 | https://docs.blender.org/manual/en/latest/interface/controls/buttons/menus.html ; https://github.com/blender/blender | pie sections; `PIE_MAX_ITEMS` and the pie code | P, code |
| Autodesk, Maya 2022 Marking Menus; Inventor 2020 Marking Menus; Fusion API RadialMarkingMenu | https://help.autodesk.com/cloudhelp/2022/ENU/Maya-Basics/files/GUID-8BA1A3AA-4C44-4779-8B22-0AAE3627E8EB.htm ; https://help.autodesk.com/cloudhelp/2020/ENU/Inventor-Help/files/GUID-4B081B74-45EA-451E-84BE-9FFE0E2ACAE3.htm ; https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/core_RadialMarkingMenu.htm | whole pages | P |
| Kinstner, Hover UI Kit (Hovercast), GPL-3.0, commit 39ecdef (read as text, nothing taken) | https://github.com/aestheticinteractive/Hover-UI-Kit | Cast scripts, interaction settings | P, code |
| Trimble, SketchUp for iPad: customising | https://help.sketchup.com/en/sketchup-ipad/customizing-sketchup-ipad | whole page | P |
| Shedroff, Noessel, Make It So (excerpt, Smashing Magazine 2013); Norman, Natural user interfaces are not natural, 2010 | https://www.smashingmagazine.com/2013/03/sci-fi-interaction-designers-gestural-interfaces/ ; https://jnd.org/natural-user-interfaces-are-not-natural/ | the excerpt; the essay | P (excerpt), P |
| W3C, Understanding WCAG 2.2: target size, minimum (2.5.8) and enhanced (2.5.5) | https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html ; https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html | both pages | P |
| MediaPipe Tasks Vision 1.2.3, `vision.d.ts`, `HandLandmarkerResult.handedness` | npm `@mediapipe/tasks-vision@1.2.3`, the tarball pinned by SHA-512 in `runtime/MANIFEST.json`; V362's reading of the same text, `docs/research/research-hand-calibration.md` H7 | lines 946-950 and 1077-1088, read by the second reader (2026-12-25); V362's reading (2026-12-14) | P |
| The second reader | `docs/research/research-tool-ring/second-reader.md` | its whole check (2026-12-24 and 25) | P |
| This repository | the files named in parts 4, 7 and 8, at `039203d4` | read as cited | P |
| The experiments E1 to E4 | `docs/research/experiments/tool-ring/` | run and reproduced | P |
