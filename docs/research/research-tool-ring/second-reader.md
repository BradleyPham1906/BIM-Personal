# Second reader: the tool ring (V368 as the note numbers it; see correction 3)

The independent check that `docs/research/research-protocol.md` item 9 asks for, of
`docs/research/research-tool-ring.md` and its companions (`practice.md`, `inventory.md`, `math.md`) and experiments
(`docs/research/experiments/tool-ring/`). Done 2026-12-24 and 25 by a separate Claude agent that did not write the note.
Every finding is marked **confirmed**, **corrected** (what the note says, what is true, the evidence) or
**unverifiable** (why). Nothing in the note, its companions, `src/` or `tests/` was edited.

## Summary of corrections, most important first

1. **D1 breaks two browser checks, not one** (1.9). The palm finding itself is confirmed on three independent legs
   (the vendored MediaPipe 1.2.3 `vision.d.ts`, read directly: "Passing a horizontally mirrored image will invert these
   outputs"; first principles through the whole `bimHtFeed` path, which E4 alone skips; E1's data). With D1, V276's
   check fails at l.59, l.71, l.92-95, l.115-123 and l.134, and relabelling its hand `'left'` (MediaPipe's real pairing)
   also needs its side keys changed or its geometry mirrored. Not in the note: V362's check
   (`bim_phase362_hand_calib_check.mjs:33-41`) holds a hand whose palm faces away from the camera, despite its comment;
   with D1 its "a pinch brightens the outline" (l.80-82) fails. D1 should name both checks.
2. **H4 is not decided by E2** (4.1). "Falsified on accuracy" rests on the fingertip's end-point scatter (0.8 cm, 5.7
   degrees at the ring) against 9 degrees for a direction; that scatter has no source (`math.md:563` points to 2.3,
   which sources only the direction and the dial), and `math.md:246-248` says the comparison "rests on those
   assumptions". At a matched aim, pointing gives 1.1 to 1.8 % wrong plus 0.4 to 2.7 % time-outs, direction 1.3 to
   3.4 %. The fingertip scatter is U; "high for the ranking" holds for the growth with N only. The design choice stands.
3. **The phase number is taken** (2). PR #266 (merged 2026-12-24) took V368 ("the path always in view") and V369.
4. **"A hand user cannot finish a polyline without a keyboard" is too strong** (2). A click within 9 px of the first
   point closes a line or polyline of 3 or more points (`drawing-input.js:548-556`); the keyboard is needed to leave
   it open (Enter), undo a point, switch arc and line, and cancel (Escape, `touch-input.js:281`).
5. **Unity XRI does not close "15 degrees wider"** (5). Its 15 degree default is applied as a dot-product margin of
   1 - cos 15 = 0.034 (`HandMenu.cs:803-804`), 2 to 4 degrees at 30 to 60 degree cones. The 0.25 s delay is right.
6. **Line numbers and counts are right at `2be8b4ff`, stale at the current HEAD `039203d4`** (2): `presentation-panel.js`
   580/583 are now 587/590, `plan-mode-sketch.js:470-475` is 472-477, `command-catalogue.js` ranges moved by 4; 266 /
   257 / 1,318 are now 270 / 261 / 1,322. Every other count (150 and 8, 986, 41, 30, 27, 25, 149 icons) holds at both.
7. **The bloom meets H2's bar only by a longer hold** (4.2): at the bar's half second it opened 1.05 to 1.20 times a
   minute; 0.73 to 0.80 needs 0.8 s.
8. **Filter numbers** (4.3, 5): Casiez's tuning gives 12.4 px, not 13 (13.4 is the calmer anchor; `math.md:163` has
   12); the 35 and 12 px are camera pixels of the picture palm centre, not the drawn hand (about 60 screen px on an
   800 px view); "0.007 px per px/s" should be "0.007 per px/s"; "17 times" is against Casiez's display-pixel beta read
   as camera pixels, the note's own unit choice.
9. **Ratios overstated** (4.4, 5): "ten times less than a point beside the hand" is 5.6 to 7.5 by the numbers quoted
   ("three times" is 2.3 to 2.8); Jang et al.'s "nearly double" is 1.73 to 1.75 times.
10. **Smaller ones**: hysteresis left the errors within 0.4 points for direction only, not for the pointing method's
    ring margin (2.9 to 5.3 % at 12 items, 'poor') (4.5); the Bailly quote is spliced ("can hardly contain more than
    eight items in expert mode") and relays Kurtenbach 1993 (5); `bimPromptOpts` offers Close, Arc/Line and Undo, not
    Finish or Cancel; `command-catalogue.js:227-232` is `bimCmdOff` (the use counts are at :215-225); the ribbon is
    refused on the phone tier only; `BIM_SKETCH_KEYS` starts at :253; the quoted V276 intent paraphrases
    `research-xr-interaction.md:113`; "171 of 171" is the yaw set; "9.2 to 9.6 at a 0.5 s hold" is one gate's (2, 4.6).

Confirmed without correction: every experiment reproduces (E1, E2 and E3 analyses byte for byte, E3's Chromium render
frame for frame, E4), the tables against the results files, the default eight's icons, the right mouse button's uses,
the size formula and its table, and eight of the ten external sources as quoted (Meta, Apple, Kohlsdorf and Starner,
Blender, Jang's numbers, Casiez's values, Android XR, WCAG 2.2).

## 1. The palm-flag finding (note 4.1, E4)

**Verdict: confirmed, now on three independent legs** (the vendored version's own documentation, read here; first
principles through the whole feed path; E1's measurement). One addition the note lacks: the fix also breaks the V362
browser check (1.9).

1.1 **`bimHtFeed` passes MediaPipe's label: confirmed.** `hand-track.js:171` is `palm=bimHdPalmFacing(jc,side,BIM_HT_EYE);`
with `side=sides[i]` from `bimHfAssign` (`hand-fit.js:152-179`), whose labels are MediaPipe's own (`own(c)`, `:155`),
kept per track through flips. `a.hand` is MediaPipe's `categoryName` lowercased, unswapped (worker `hand-track.js:70`;
page path `:112`), and the frame is mirrored before MediaPipe sees it (`:104`, `g.setTransform(-1,0,0,1,c.width,0)`).
The same record stores `user:bimHfUser(side)` (`:173`); `bimHfUser` swaps the labels (`hand-fit.js:182`). Precision:
`side` is MediaPipe's label from a track's first frame, then held by `bimHfAssign`; the finding is unchanged.
"Since V276" is right: V276's commit da1612dd already had `side=a.hand==='left'?'left':'right'` and
`bimHdPalmFacing(jc,side,BIM_HT_EYE)`, with the same mirror and the same [right, up, forward] construction
(`bimHdToCamera`, `hand-pose.js:29-41`).

1.2 **`bimHdPalmFacing` expects the hand's true side: confirmed.** `hand-model.js:80-111`: n = (j6 - j0) x (j21 - j0)
(joint 6 is MediaPipe 5, joint 21 is MediaPipe 17, `:18-44`), negated for `'left'` (`:94`), true when the cosine to
the eye exceeds 0.5 (60 degrees). Worked here: a right hand, palm toward the viewer, fingers up, in a right-handed
frame (x right, y up, z toward the viewer) has the index knuckle at (+a, h, 0) and the little finger's at (-b, h, 0);
the cross product is (0, 0, h(a + b)), out of the palm. The unit test's hand (`tests/unit/hand-model.test.mjs:23-31`,
"a right hand, palm down ... thumb to the left (-X)") gives (0, -0.0054, 0), out of the palm, and the test
(`:86-97`) passes it with `'right'` and its mirror image with `'left'`.

1.3 **The app's camera frame is right-handed: confirmed.** MediaPipe 1.2.3 documents its world points as metres with
"the smaller the value the closer the world landmark is to the camera" (`vision.d.ts` 2176-2179, read here), x right
and y down of the picture it is given, the mirrored one. Physically that picture's frame is (-Xc, Yc, Zc) of the
camera's right-handed frame (Xc right, Yc down, Zc forward): one reflection. `bimHfPlace` (`hand-fit.js:136`) takes
X = s[0], Y = -s[1], Z = s[2], with u right and v up of the picture: a second reflection. So the app's frame is
(-Xc, -Yc, Zc) = (the user's right, up, toward the user), a rotation of the camera's frame, right-handed; right x up
points from the camera toward the user (+Z), as E4's header says. A further point, not in the note, that makes the
finding robust: the cross product's depth component, (i - w)x (l - w)y - (i - w)y (l - w)x, uses only the
picture-plane coordinates. For a palm facing the camera or the user (n along Z), the flag's sign therefore depends only
on the mirrored picture's 2D layout and the label, not on MediaPipe's depth convention.

1.4 **MediaPipe Tasks labels the user's right hand 'left' in the mirrored picture: confirmed in the primary source for
the exact vendored version.** The npm tarball `@mediapipe/tasks-vision@1.2.3`, fetched here (its SHA-512 equals the pin
in `runtime/MANIFEST.json`), `vision.d.ts` lines 946-950 (`HandLandmarkerResult.handedness`): "Note: Left and Right
handedness correspond to the subject's hands, not the viewer. Passing a horizontally mirrored image will invert these
outputs." (The same at 1077-1088.) This turns the note's "P (V362)" into a direct read. V362's H7
(`research-hand-calibration.md:50`, `fitting.md` F1.6) cites the same d.ts text from MediaPipe's master branch.
E1: `e1-results.json` labels `right|yaw|hold` n 171, usual 171, where usual is `'left'` for the right model hand
(`e1_analyse.mjs:349`). Precision: "171 of 171 frames" (note 4.1) is the yaw set; in the pitch-toward-the-user set the
right hand was `'left'` in 81 of 103 frames (the flips from -45 to -75 that note 4.4 reports). math.md says "yaw".

1.5 **E1's agreement: confirmed** from `e1-results.json`. As called: 1 + 169 of 886 = 19.2 %. With the stable side:
20.4 %. With `bimHfUser(side)`: 191 + 596 of 886 = 88.8 %. E1's renderer mirrors as the app does (a 2D canvas
transform of the WebGL canvas, `e1_render.html:88`, no `readPixels` row flip), so its labels are not an artefact of
the capture.

1.6 **E4: confirmed, rerun identical to `e4-results.txt`.** The hand is a right hand palm to the user in
[user's right, up, from the camera] (index knuckle at +x, little finger's at -x, thumb at +x, tips toward +z); the
second pose negates x and z (a 180 degree turn about up, determinant +1), still a right hand. Raw normal (0, 0, 0.0051),
toward the eye; cosine 0.89. **Limit not stated in the note:** E4 starts in the app's camera frame, so it does not
exercise `bimHfPlace` (the second reflection) or MediaPipe's world points; on its own it shows only that
`bimHdPalmFacing` needs the true side. A full-path check made here closes that gap
(scratch `/tmp/claude-0/s/919761893104/scratchpad/sr/physical_feed.mjs`, not committed): a physical right hand
before a pinhole camera, the picture mirrored as `bimHtSend` does, MediaPipe's answer built as its documentation says
(the mirrored scene's world points, label `'left'`), fed through `bimHtFeed` itself:

| Physical pose (right hand) | Now: palm, pinch | With D1: palm, pinch |
|---|---|---|
| palm to the camera, pinched | true, **false** (blocked) | false, true |
| palm to the user, pinched | false, **true** (acted on) | true, false |
| turned 45 degrees from the camera, pinched | true, false | false, true |
| turned 135 degrees (toward the user), pinched | false, true | true, false |

The fitted depth came back at 0.450 m, so the frame and the fit are consistent.

1.7 **"Blocked whenever the palm faces the screen within about 60 degrees": confirmed as an approximation.** Inverted,
the flag is true when the true palm normal is within 60 degrees of the line from the eye (0.6 m in front of the camera)
through the palm, pointing away from the eye: toward the screen for a hand near the camera's axis, less exactly off it.
The quoted intent "A pinch with the palm toward the user is never acted on" is a paraphrase in quotation marks; the
source's words are "Never acted on: a pinch with the palm toward the user" (`research-xr-interaction.md:113`).

1.8 **The V276 browser check's pairing: confirmed.** Its hand (`tests/e2e/bim_phase276_hands_check.mjs:24-36`) has the
thumb and index knuckle on the picture's left, the little finger's on the right and the fingertips toward the camera
(z -0.012), labelled `'right'`. In the picture's own frame that is a left hand with its palm to the camera, which
MediaPipe 1.2.3 labels `'left'`; unmirrored, it is the user's right hand palm to the camera. The check passes only on a
pairing the tracker does not produce.

1.9 **What D1 does to the checks: computed, not run** (the checks' own hands copied into a Node scratch,
`/tmp/claude-0/s/919761893104/scratchpad/sr/checks_feed.mjs`, fed through `bimHtFeed`; the suites were not run).
- **V276, with D1 and its labels unchanged, fails at:** l.59 (asserts `!palm` for the palm to the camera; palm becomes
  true), l.71 (palm to the user: the pinch becomes true, palm false), l.92-95 (the pinch as a click: blocked, so no
  press, release, click or selection), l.115-123 (grab, carry, fall, one undo step: all need the pinch), l.134 (two
  hands pinching: both blocked). Relabelling the same geometry `'left'` (MediaPipe's real pairing) makes the fixed code
  pinch (checked). The hand then sits in the `'left'` slot, so the check's side keys (`st.right`, `joints('right')`,
  `bones('right')`, `physics().right`, `holding`) must change with it, or the geometry must be mirrored to keep
  `'right'`.
- **Not in the note: the V362 check fails too.** Its hand (`tests/e2e/bim_phase362_hand_calib_check.mjs:33-41`) is
  commented "a right hand, its palm to the camera", but its fingertips and thumb lie farther from the camera than its
  knuckles (z decreases with the curl, then is negated), so its palm faces away from the camera. Read in MediaPipe's
  picture frame it is a right hand seen from the back, so its label `'right'` is MediaPipe-consistent; physically it is
  the user's left hand, palm toward the user. Today the inverted flag reads it as not facing the user and its pinch
  counts; with D1 the pinch is blocked, and "a pinch brightens the outline" (l.80-82, turned 20 degrees) fails
  (through `bimHtFeed`: now pinch true; with D1 false). D1 should name this check as well as V276's: its hand needs its
  palm turned to the camera.

## 2. Code facts in parts 4, 7, 8 and 11

**Which tree.** `inventory.md` says it read the code at `2be8b4ff`. During this check the working copy's HEAD moved
to `039203d4` ("Merge main into V363's branch: V368 and V369 beside the field reports"), which brought PR #263 and
PR #266 (V366, V367, V368 "the path always in view", V369 "design options") into `src/`. Each fact below was checked at
`2be8b4ff` (a copy extracted with `git archive` into the scratch folder) and at `039203d4`. Of the files the note cites,
the merge changed six: `src/index.html`, `command-catalogue.js`, `command-map.js`, `plan-mode-sketch.js`,
`presentation-panel.js`, `shell.js`.

**Corrected: the phase number.** The note says "Numbered V368 because V364 to V367 were taken". PR #266, merged
2026-12-24, took V368 ("the path always in view": `docs/work-orders/v368/SPEC.md`, `tests/e2e/bim_phase368_path_check.mjs`,
commit 2ae05931) and V369 (design options). The tool ring needs the next free number, and every "V368" in the note,
its companions and the experiments' headers needs to follow.

**Confirmed at both commits** (file:line as the note gives it, unless stated):
- `hand-track.js:19` (`BIM_HT_VER='1.2.3'`), `:55-56` (`numHands:2`), `:139-180` (`bimHtFeed`), `:21`
  (`BIM_HT_EURO={minCutoff:1,beta:0.5,dCutoff:1}`, `BIM_HT_PIN={enter:0.025,exit:0.04}`, `BIM_HT_EYE=[0,0,0.6]`,
  `BIM_HT_LOST=300`), `:25-41` (one `localStorage` object `acad3dHandsV1`, a writer `bimHtSetting(k,v)`), `:171-175`,
  `:186` (`bimHtListen(fn,first)` puts a first listener at the front with `unshift`).
- `hand-pose.js:42-54` (`bimHdToWorld`); `hand-physics.js:145` (`bimHtListen(bimHpTrack,true)`, "before the pointer,
  so a grab is never also a click"); `hand-input.js:53-60` (`bimHiSend` dispatches a `MouseEvent`, `button:0`, on the
  canvas only), `:53-78` (with `bimHiHandEmit` and `bimHiScreen` at joint 6, the index knuckle), `:92` (a holding hand
  is skipped), `:105-123` (`bimHiTwo`: two pinching hands move, turn and scale the view); the pointer itself is added
  with `bimHtListen(bimHiHands)` (`:50`), not first.
- `hand-model.js:80-111`, `hand-fit.js:182`, `project-file.js:30-31` (the hand goes into a project only by choice).
- `hand-view.js:48-80` (`bimHvEnsure`), `:94-187` (`bimHvDraw` to the panel); `engine-chrome.css:274`
  (`.a3d-hvcanvas{... pointer-events:none}`).
- `hooks-boards.js:521-556` (`window.__a3dHands`, with `feed` going through the real `bimHtFeed`);
  `bim_phase276_hands_check.mjs:23-39` (`__mk`), `:74-86` (`__aim`).
- `build-ui.js:1077` (`contextmenu` prevented on the canvas).
- `touch-input.js:377-528` (`A3DR_ICONS`; `ric` at `:374`), `:207-251` (the typed-coordinate and sketch keys; Enter or
  Space calls `bimFinishCurrent`, `:238`); `tool-palette.js:35-50` (Select, Pan, Line, Rectangle, Circle, Wall, Door,
  Window, Dimension, Delete, All tools, each with its own SVG), `:30-197`; `shell.js:11` (Undo's SVG in the top bar).
- `drawing-input.js:150` `bimCanClose`, `:159` `bimCloseCurrent`, `:166` `bimFinishCurrent`, `:177`
  `bimUndoLastPoint`, `:231` `bimCanArc`, `:236` `bimSetArcMode`, `:253-271` `BIM_SKETCH_KEYS` (the note says 254),
  `:280-287` `bimPromptOpts`; `command-ending.js:26` `bimEndSketch`.
- `hub.js:160-180` is `hubHandOff`; Wall, Door and Window go to BimCraft by default (`HUB_WINNERS`,
  `manifests.js:237`), typed commands through `bimCmdHandOff` (`command-catalogue.js:293-296` at HEAD).
- `headset-view.js:110-112` (`BIM_HS_BLOCK` stops mouse and touch events aimed at the canvas, so the hand's synthetic
  events), `:171-172`; `fr-pins.js:80` (a `pointerdown` listener, which a synthetic `MouseEvent` never reaches).
- File lengths: `tool-palette.js` 502, `touch-input.js` 531, `hooks-boards.js` 556, `drawing-input.js` 922.
- The size formula's projection: `toScreen` (`import-entry.js:103-115`) uses f = 1.2 H in perspective, and in the
  flat view k = 1.2 H / dist; with the hand placed at dist / 0.45 of its camera-frame size (`hand-track.js:142`,
  `bimHdToWorld`), a radius R at depth Z draws as R x 1.2 H / Z, and in the flat view as if Z = 0.45. The table in 4.6
  (384, 256, 192, 144 px), the 0.36 m clamp distance and the 113 to 251 px spacing reproduce from `sizes.txt`.

**Confirmed at `2be8b4ff`, moved by the merge** (the build will start from the new HEAD):
- `presentation-panel.js:580` (right-drag pans: `pan:(ev.button===1||ev.button===2||...)`) and `:583` (a right-press on
  a gizmo handle opens its menu on release) are now `:587` and `:590`. The finding stands: the right button is taken.
- `plan-mode-sketch.js:470-475` (`bimEnterDraftingMode`: `bimEndSketch`, then `toggleFlat`) is now `:472-477`.
  `startSketch` calls it (`command-ending.js:43`), as do 34 call sites.
- `command-catalogue.js:147-167` (`bimCmdCatalog`) and `:261-281` (`bimCmdRecent`, `bimCmdRun`) are now `+4`.
  `:227-232` is `bimCmdOff` (why an entry cannot run here), not the use counts, which are `bimCmdUsage` and
  `bimCmdUsed` at `:215-225` (at `2be8b4ff`).

**The counts** (computed here by evaluating `CADCMDS` and loading the engine with the unit tests' loader, the
registry stood in, as `inventory.md` describes):

| Count | Note | At `2be8b4ff` | At `039203d4` |
|---|---|---|---|
| typed commands (rows) | 266 | 266 | 270 |
| runnable (rows with a `BIM_CMD_MAP` key) | 257 | 257 | 261 |
| ribbon actions, not implemented | 150, 8 | 150, 8 | 150, 8 |
| catalogue entries (commands + ribbon-only + sister-app tools) | 1,318 | 1,318 (257 + 75 + 986) | 1,322 (261 + 75 + 986) |
| icons in `A3DR_ICONS` | 149 | 149 | 149 |

So the counts are right for the commit the note names; the four new typed commands (ANALYZEDESIGN, PRESENTDESIGN,
NEWOPTION, OPTIONS) change 266, 257 and 1,318 at the current HEAD.

**41 point tools and 30 dialogs: confirmed** by an independent re-run of the static trace (each `BIM_CMD_MAP`
function's text and the bodies of the functions it calls by name, one call deep, searched for `A3D.sk={tool` and
`el.dlg=d`): 41 and 30, 3 in both (inventory names attdef, donut, joint), at both commits.
**27 typed commands and 25 ribbon actions handed off: confirmed** from the hub's tables with the default winners
(`HUB_MANIFESTS`, `hubWinners`, `hubPick`, `bimCmdActOf`): 25 app actions, all on the ribbon, and 27 typed rows (WALL,
DOOR, WINDOW, COLUMN, FLOOR, ROOF, STAIR, ROOM and the rest, plus the civil ones), at both commits.
The note's "986 ... run only in their app's frame" and "30 open a dialog, which the hand cannot press" follow.

Two small range slips: Escape (cancel) is at `touch-input.js:281`, outside the cited `:207-251`; and the icons are
`A3DR_ICONS`, 24 by 24 with `currentColor` (`ric`, `touch-input.js:374-376`), as stated.

**The default eight's icons: confirmed.** `A3DR_ICONS` has `s:rect`, `s:circle`, `bim:dim` and `del` (Rectangle,
Circle, Dimension, Delete); it has no Select, Pan, Line or Undo. The palette's own table has Select, Pan, Line,
Rectangle, Circle, Dimension and Delete (`tool-palette.js:35-48`), and Undo's is in the top bar (`shell.js:11`). So
every one of the eight has an icon, in the three places H1 names. A build note: `BIM_TPAL_TOOLS` is file-private and
`shell.js` is the shell, outside the engine's modules, so the ring must export the first and copy the second.

**The right mouse button on the view: confirmed** (pan on any right-drag; the gizmo menu on a right-click on a handle;
no browser menu on the canvas).

**Corrected: "A hand user today cannot finish a polyline without a keyboard"** (note 4.7) is too strong. A click
within 9 px of the first point closes a line chain or a polyline of three or more points (`drawing-input.js:548-556`,
the "click-near-the-start close test" in `skPlacePoint`; the polyline's own toast says "C or click the first point to
close, Enter to leave it open", `command-ending.js:51`), and a hand's pinch is such a click. What needs a keyboard
today is leaving it open (Enter, `touch-input.js:238`), undoing a point (U), arc and line (A, L) and cancelling
(Escape, `touch-input.js:281`). The 9 px target is small for a webcam hand, so the conclusion (carry these in the
ring) holds.

**Corrected, minor: "its own options, as the prompt offers them"** (D7). `bimPromptOpts` (`drawing-input.js:280-287`)
offers only Close, Arc or Line, and Undo, and only for the line and polyline tools (`:290-291`). Finish (Enter) and
Cancel (Escape) are not in the prompt; the ring would add them.

**Corrected, minor: screens** (note 7). `ribbon.js:116-120` refuses the ribbon on the phone tier only
(`a3d-tier-phone`); inventory.md's own wording (the ribbon refused on phones, the dock hidden on phones and tablets,
`left-shell.css:86-87`) is the accurate one.

## 3. The experiments

All reruns wrote to the scratchpad, not over the committed files; Node 22.23.5, Chromium 158.0.8127.88 (preinstalled
Playwright, nothing installed), 2026-12-25.

| Script | Rerun | Result |
|---|---|---|
| `e2_select.mjs` (20,000 trials a cell) | 43 s | **confirmed**: the JSON equals `e2-results.json` in every field but `ms`; the console table equals `e2-console.txt` |
| `e2_closed_form.mjs` | instant | **confirmed**: byte-identical to `e2-closedform.txt` (largest difference -0.71 points, at 12 items, 'poor', middle aim) |
| `e2_filter.mjs` | instant | **confirmed**: `e2-filter.json` SHA-256 ffcde089... equal; console equal |
| `e1_analyse.mjs` on `e1-raw.json` | 0.4 s | **confirmed**: `e1-results.json` SHA-256 024bf2e8... equal |
| `e3_analyse.mjs` on `e3-raw.json` | 21 s | **confirmed**: `e3-results.json` SHA-256 6fa72e29... equal; console equal |
| `e3_run.cjs` (headless Chromium, MediaPipe 1.2.3) | 113 s | **confirmed, deterministic**: 1020 of 1020 frames with the same detections and a largest picture-point difference of 0; the file equals `e3-raw.json` apart from timing fields |
| `e4_palm_sign.mjs` | instant | **confirmed** (section 1.6) |

**Tables checked against the results files: confirmed.**
- E1 (`e1-results.json`, `handFixed.held.within60`, 608 frames): picture palm 1.6 / 5.8 / 12.9 px, fitted palm
  4.5 / 13.2 / 34.7, beside 8.9 / 42.9 / 96.9, in front 12.2 / 44.8 / 66.1, normal 9.8 / 42.6 / 72.6 degrees, roll
  1.2 / 5.0 / 8.6, depth 16.5 / 105.6 / 168.5 mm; palm to the camera within 30 degrees, median error 9.4 (`facing`);
  60 to 120 degrees, medians 16.2 and 21.0, 90th percentiles 41.8 and 44.0; pitch -90: 0 of 8 found for each hand and
  pitch set (36 misses with the sweeps' frames as `math.md` counts them); labels 'right'/'left' at -75 and +90 for the
  right hand (the flip).
- E2 (console): direction at eight 1.3 / 2.1 / 3.4 %, at twelve 9.9 / 11.7 / 15.1 % (middle aim); fingertip 0.0 to
  0.2 % (0.5 % with hysteresis); wrist dial 13.6 / 18.1 / 26.2 %; flicker 0.622 to 0.009 (12, 'poor') and 0.072 to 0
  (8, 'webcam'); axis bias 3.19 degrees (Casiez's tuning, axis by axis), 1.26 (the app's), 0 (as a vector); closed form
  within 0.3 points at E1 and 'webcam' and 0.71 at 'poor'.
- E3 (console and `e3-results.json`): 754 frames, 0 wrong and 0 missed of 56 (cam45_open); static gates 4.6 to 22.1 a
  minute, cam45_open at 0.5 s 9.21 / 9.55; relaxed 5.6 and grips 1.8 a minute (the iid noise; 5.5 and 2.2 held);
  bloom at 0.8 s 0.80 / 0.73 a minute, 99.3 / 89.5 % caught; flip 2.5 to 4.7; palm toward the eye (eye60_open, 0.5 s)
  6.7 / 7.4 a minute, 90 / 93 % caught; open test 0 % fist and pointing, 10.2 % half, 25.8 % grip, 88.2 % flat;
  straightness 0.947 / 0.955; fist found in 106 of 136 frames; 6 shapes x 17 orientations x 2 hands = 204 poses;
  600 minutes a cell.

## 4. Numbers against the companions and results files

**4.1 H4's outcome rests on an unsourced assumption: corrected (the most important item of this section).**
- The note (part 2, H4): "**Falsified on accuracy, in simulation.** The other hand's fingertip with a 0.5 s dwell was
  more accurate (0.0 to 0.5 % wrong at eight) than direction (1.3 to 3.4 %)." Part 4.5 rates the section "high for the
  ranking"; parts 6 and 9 say E2's aim comes "from pen marking-menu data" / "pen studies".
- What is true: the ranking between the two methods is set by the human noise E2 assumes, not by the tracker. The
  fingertip's end-point scatter (0.4 / 0.8 / 1.2 cm, `e2_select.mjs:32`) has no source: `math.md:563` says "section
  2.3 gives the sources", but 2.3 (`math.md:219-235`) sources only the direction aim (pen marking menus) and the dial
  (Rahman et al.). `math.md:246-248` itself says "The pointing method looks best here because its human noise was set
  at 0.8 cm at an 8 cm radius, which is 5.7 degrees, against 9 degrees for a mark; the comparison between methods rests
  on those assumptions". The note drops that caveat.
- Evidence (`e2-results.json`, eight items, no hysteresis): at a matched aim, the fingertip's 'high' scatter (1.2 cm,
  8.5 degrees at R) against direction's 'mid' (9 degrees), pointing gives 1.1 / 1.2 / 1.8 % wrong plus 0.4 / 0.9 /
  2.7 % time-outs (E1 / 'webcam' / 'poor'), direction 1.3 / 2.1 / 3.4 % wrong and no time-outs. Neither method wins.
- So H4 is not decided by E2 (neither supported nor falsified); "high for the ranking" holds for the growth with N
  (H5), not for the method ranking, whose fingertip input is U by the protocol's table. The design choice (direction
  first, for one hand, speed and the overlap) is unaffected; if anything it is stronger.

**4.2 The bloom "came to the bar": corrected (minor).** H2's bar is "about one a minute ... at a dwell short enough to
open within about half a second". At a 0.5 s hold the bloom opened 1.20 (iid) and 1.05 (held) times a minute
(`e3-console.txt`, cam45_open 0.5 bloom); 0.73 to 0.80 needs the 0.8 s hold (median latency 0.8 s), longer than the
bar's half second. The bloom meets the rate by relaxing the dwell; the note's own design (hold about 0.8 s) is
consistent with that, but "came to the bar" is not quite.

**4.3 The filter (note 4.9, D2; `math.md:27-29`): corrected (minor).**
- "35 px ... against 13 px with Casiez's tuning": Table E1-3 gives 12.4 px for Casiez's values (1 Hz, 0.007); 13.4 px
  is the calmer anchor's (0.5 Hz). `math.md`'s summary has the same "13". Threefold holds (34.8 / 12.4 = 2.8).
- "The drawn hand trails": Table E1-3 filters the picture palm centre, in camera pixels (the app filters MediaPipe's
  world points in metres). On an 800 px view a camera pixel is 1.73 screen pixels (`sizes.txt`), so the drawn hand's
  lag on screen would be about 60 px, not 35.
- "0.007 px per px/s" should read "0.007 per px/s" (beta's unit is a frequency per speed).
- Confirmed: 17 times (8.62 / 0.5); 20.1 against 5.6 degrees at 180 degrees a second (`e2-filter-console.txt:54,57`);
  0.324 against 0.308 of the jitter left (`e2-filter.json`).

**4.4 "Ten times less than a point beside the hand" (note 4.3, line 170): corrected (minor).** By the numbers quoted
there (1.6 / 5.8 / 12.9 against 8.9 / 42.9 / 96.9) it is 5.6 to 7.5 times; "about three times" against the fitted
palm is 2.3 to 2.8. `math.md`'s "up to 10 times" holds only in the yaw column (22.1 against 2.1).

**4.5 Hysteresis "without changing the errors (within 0.4 points)" (note 4.5): corrected (minor).** True for
direction (largest change 0.4 points). The 0.1 R ring hysteresis the same bullet names belongs to the pointing method,
where it turned time-outs into choices and raised wrong ones (12 items, 'poor': 2.9 to 5.3 %; eight: 0.2 to 0.5 %).

**4.6 "Every static gate opened 4.6 to 22 times a minute (9.2 to 9.6 at a 0.5 s hold)" (H2): clarify.** The range is
right over every gate and hold; the parenthesis is the cam45_open gate only. At 0.5 s the static gates run 6.7
(palm toward the eye, open) to 16.1 (palm to the camera, no open test).

**Confirmed (numbers in the note against the companions and results):** the summary's 1.3 to 3.4 % and 9.9 to 15.1 %,
about 9 a minute, about 0.8 a minute; H2's 0 of 754 and 0 of 56; H3's anchors, normals, depth, roll; H5's rise of 4.4
to 7.6 times (9.9 / 1.3, 15.1 / 3.4); 4.4's 9.4 degrees, 16 to 21 degrees and 90th percentiles over 40 (41.8, 44.0),
36 frames lost at -90 (18 + 18 held frames in `e1-raw.json`; the results file drops one warm-up frame a pose), the
label flip, 0 / 10 / 26 / 88 %, 0.947 against 0.955, 5.6 and 1.8 a minute, 0.73 to 0.80, 90 to 99 %, flip 2.5 to
4.7; 4.5's dial 13.6 to 26.2 % and 3.19 degrees (Casiez's tuning; 1.26 with the app's); 4.6's formula R x 1.2 H / Z
(the camera-frame scale k cancels in perspective; the flat view draws at 0.45 m), 384 / 256 / 192 / 144 px and 113 to
251 px (12 cm on 800 px, from 0.8 m to the 320 px clamp, `sizes.txt`).

**Levels and confidence.** 4.3 (P, high) and 4.4 (medium-low for the rates) are fair. 4.5's "P for the simulation"
needs the fingertip scatter marked U (4.1 above). 4.1's "high" for the palm finding is earned: three independent legs
agree (the vendored `vision.d.ts`, first principles through the whole feed path, and E1's data; section 1).

## 5. External sources

Fetched 2026-12-25, each source itself (PDFs as text with `pdftotext`, packages unpacked into new empty scratch
directories); no host refused.

| Claim in the note or `practice.md` | Source read | Verdict |
|---|---|---|
| Meta: "Do not anchor menus to the user's wrist" | https://developers.meta.com/vr/llmstxt/design/hands-ui-best-practices.md (last_updated 2026-12-15), line 154 | **confirmed**: it is that section's heading, followed by "Avoid anchoring menus to the user's hand or wrist." The same page allows "Spawning a menu *from* the wrist" if it then stays put, which supports the note's open-then-hold design |
| Apple: "If possible, don't anchor content to a person's hands or wrists"; Apple reserves the rolling motion | https://developer.apple.com/design/human-interface-guidelines/gestures.md (change log: October 28, 2026) | **confirmed** verbatim, under "Reserve the area around a person's hand for system overlays"; and "a rolling motion of the hand, wrist, and forearm. This specific motion is reserved for revealing system overlays" |
| Kohlsdorf and Starner (JMLR 2013): "Without a push-to-gesture trigger, such gestures are highly susceptible to false positives"; false positives per hour | https://jmlr.org/papers/volume14/kohlsdorf13a/kohlsdorf13a.pdf | **confirmed** verbatim (it goes on "(Ashbrook, 2009)"); the gestures are a phone's accelerometer motions, not camera-tracked hands; the metric is false positives per hour. The same paper warns that push-to-gesture "can slow interactions, confuse users" |
| Blender `PIE_MAX_ITEMS 8` | `source/blender/editors/interface/interface_intern.hh` at fd544825489ae00bc60451a5adcd85de71648eef (raw.githubusercontent.com) | **confirmed**: `#define PIE_MAX_ITEMS 8`, line 192 |
| Unity XRI HandMenu "closes 15 degrees wider than it opens and waits 0.25 s after tracking loss" (note 4.4) | XRI 3.4.0 package (cdn.packages.unity.com tarball, SHA-256 fd3d2980...), `Runtime/UI/BodyUI/FollowPresetDatum.cs`, `HandMenu.cs`; the 3.4 manual page | **0.25 s confirmed** (`hideDelaySeconds = 0.25f`, FollowPresetDatum.cs:133, used at HandMenu.cs:571). **"15 degrees wider" corrected**: the default `PalmFacingUserHideMenuAngleThresholdDelta = 15f` (:139, :145) is turned into cos 15 and applied as a dot-product margin, `threshold - (1 - cos 15)` = threshold - 0.034 (HandMenu.cs:803-804), which widens a 30, 45 or 60 degree cone by 3.7, 2.7 or 2.2 degrees, not 15 (15 only for a 0 degree cone). The documented intent is 15 degrees; the shipped code does 2 to 4. The lesson (hysteresis on closing) stands. Also confirmed: the follow dead zone grows from 0.005 to 0.03 m over 1 s (`HandMenu.cs:157,174,191`), the note's "widens its dead zone over a second" |
| Bailly, Lecolinet, Nigay 2016: "hardly more than eight ... (12 at the price of degraded performance)" | https://biblio.telecom-paristech.fr/cgi-bin/download.cgi?id=16664, section 4.4.3 | **confirmed in substance; the quote is spliced**: the source reads "Marking menus can hardly contain more than eight items in expert mode (12 at the price of degraded performance) [Kurtenbach 1993]". "hardly more than eight" drops "contain" without a mark; and the claim is the survey relaying Kurtenbach and Buxton 1993, about marking menus in expert mode |
| Jang et al. 2017: Borg CR10 6.1 to 6.5 at shoulder height against 3.5 to 3.8 midway to the waist, after about five minutes; "nearly double" | https://engineering.purdue.edu/cdesign/wp/wp-content/uploads/2017/05/CumulativeFatigue_CHI17_Jang-et-al..pdf | **numbers confirmed**: "the highest averaged Borg rating was 6.54 and 3.79 in G1-H and G1-L respectively, while G2-H and G2-L were 6.13 and 3.50"; heights "one at shoulder level and the other midway between the shoulder and waist"; "approximately 5 minutes of pointing tasks"; subject range 3.2. **"Nearly double" (note H6, 4.8) and "height doubles it" (`practice.md` finding 13) are generous**: 1.73 and 1.75 times |
| Casiez, Roussel, Vogel (CHI 2012): min cutoff 1 Hz, beta 0.007 | https://gery.casiez.net/publications/CHI2012-casiez.pdf | **confirmed**: "setting fcmin = 1 Hz and beta = 0 matched the reference jitter ... increasing beta to 0.007 made the lag almost imperceivable". The tuning was for a mouse cursor in the pixels of a 1440 x 900, 109 PPI display; the note reads 0.007 in camera pixels (8.6 per m/s). That unit transfer is the note's choice (`math.md` 2.2 says to retune), so "17 times less responsive than Casiez's published tuning" is relative to that choice, not to Casiez's own units |
| Android XR: pinch, move, release | https://developer.android.com/design/ui/xr/guides/foundations | **confirmed**: "Users navigate by facing their primary hand's palm inward, pinch and holding their index finger and thumb. Their hand moves up, down, left, or right, and releases to select an option." Its menu has three items (Back, Launcher, Recents), shown with the palm toward the user |
| WCAG 2.2: 24 px AA, 44 px AAA | https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html and .../target-size-enhanced.html | **confirmed**: 2.5.8 Target Size (Minimum), Level AA, "at least 24 by 24 CSS pixels"; 2.5.5 Target Size (Enhanced), Level AAA, "at least 44 by 44 CSS pixels" |
