# V370 research (V368 while it was written): the tool ring, what the app already has (inventory)

> Second reader, 2026-12-25: this note's lines are at `2be8b4ff`; six files moved when main was merged (`039203d4`).
> The corrections are in `second-reader.md`; the main note, `../research-tool-ring.md`, carries them.

The owner (2026-12-10): a hand gesture opens a ring of tools that orbits the user's tracked hand in the app's 3D view,
"based on our tool set, so we don't need to build anything new. It's just the UI within this VR environment." This
note is the exact inventory of what the ring would build on. Read 2026-12-24 at commit `2be8b4ff`, in `src/` (never
`canvas_v10.html`). Every fact is level P (read in the app's own code), with `file:line`; the few facts taken from a
research note or a spec say so. Paths are from the repository's root.

## 1. Summary

1. **The hands exist and are in the model.** MediaPipe 1.2.3 on the front camera (640 by 480 ideal) finds two hands
   (`hand-track.js:19`, `55-56`, `193`); each frame gives each hand WebXR's 25 joints in model coordinates, fixed to the
   view, plus `pinch`, `palm`, `d` and the rest (`hand-track.js:139-180`; `hand-pose.js:42-54`). A ring that orbits the
   hand can be placed in the same coordinates.
2. **Two gestures only.** A pinch (thumb and index tips under 2.5 cm, released over 4 cm) and the palm toward the user,
   which turns the pinch off (`hand-track.js:21`, `170-175`). No other gesture, hold or dwell is recognised, and no
   menu of any kind is opened by a hand (part 2.5).
3. **The hand is a left mouse button on the canvas, nothing more.** One pointer state machine turns a pinch into
   synthetic `mousedown`, `mousemove`, `mouseup` and `click`, always `button:0`, no modifiers, no `dblclick`, dispatched
   only on the view's canvas `el.cv` at the index knuckle's screen point (`hand-input.js:53-78`; `hand-model.js:156-182`).
   So a hand selects, orbits, drags the gizmo and places a tool's points (`presentation-panel.js:543-590`), but cannot
   press any HTML: the ribbon, the panels, dialogs, the gizmo menu, the tool palette, the Hands panel itself. Listeners
   that hit-test on `pointerdown` alone, such as the field pins', never see it (`fr-pins.js:80`). Two hands pinching
   move, turn and scale the view, never the model (`hand-input.js:105-123`).
4. **The way to take the hand first exists.** `bimHtListen(fn, first)` (`hand-track.js:186`); the physics hand uses it
   "so a grab is never also a click" and the pointer skips a hand that holds an element (`hand-physics.js:145`;
   `hand-input.js:92`).
5. **The overlay that could draw a ring exists.** The hands are drawn by their own three.js renderer on a canvas above
   the model with `pointer-events:none`, every animation frame, with the view's own camera, flat or 3D
   (`hand-view.js:48-80`, `94-134`; `engine-chrome.css:274`). It draws no text or pictures today.
6. **The tool set:** 266 typed commands (257 runnable through `BIM_CMD_MAP`) (`shell.js:58-254`;
   `command-map.js:150-418`); a ribbon of 9 tabs, 35 panels and 150 actions, 8 not implemented
   (`discipline-tabs.js:20-101`); one catalogue of 1,318 entries for Ctrl+K: 257 commands, 75 ribbon-only actions and
   986 sister-app tools (`command-catalogue.js:147-167`). The sister-app tools run only inside their app's frame, and
   none from `file://` (`craft-search.js:40`, `56-61`); the building tools (wall, door, window, column, floor, roof,
   stair, room and more) hand off to BimCraft's frame (`hub.js:160-180`; `manifests.js:20-44`, `237-241`): 27 typed
   commands and 25 ribbon actions go to a sister app when run (part 2.6).
7. **What a tool needs after it is chosen.** Statically, 41 commands start a point tool directly (64 within three
   calls) and 30 open a dialog directly (part 2.6). Point tools take a point on each press, which a pinch gives
   (`presentation-panel.js:569`). Finishing, closing, arcs, undoing a point, typed lengths and every dialog are keyboard
   or HTML only (`touch-input.js:207-251`; `drawing-input.js:254-271`). Every drawing tool turns the 3D view into the
   flat plan when it starts (`plan-mode-sketch.js:470-475`).
8. **Icons:** `A3DR_ICONS`, 149 inline SVG outlines, 24 by 24, `currentColor` (`touch-input.js:374-528`); 148 of the
   150 ribbon actions have one (`v:walk` lost to a key mismatch, `m:exportdwg` none); 190 typed commands and all 986
   sister-app tools have none (part 2.4).
9. **Menus:** no radial, pie, ring or marking menu anywhere. The nearest thing is V150's tool palette on phones and
   tablets: 10 tools and All tools in a draggable capsule, its own icons, tracking the tool in use
   (`tool-palette.js:30-197`). Recent tools (`bimCmdRecent`, use counts in `acad3dCmdUsage`) and favourites (the dock's
   pins, at most 12 a discipline) exist (`command-catalogue.js:137`, `261-267`; `discipline-tabs.js:275-301`).
10. **Screens:** the ribbon is refused on portrait phones and the dock hidden on phones and tablets, where the tool
    palette takes over (`ribbon.js:116-120`; `left-shell.css:86-87`); the hand files ignore the tier; the headset mode
    stops the hand's events and draws in stereo, the hands' overlay in mono (`headset-view.js:110-112`, `171-172`).
11. **Test hooks:** `window.__a3dHands` starts hands without a camera, feeds synthetic MediaPipe answers through the
    real pipeline, and reads the pointer's point and log (`hooks-boards.js:521-556`); V276's and V362's Node Playwright
    checks build synthetic hands and aim by iteration (`bim_phase276_hands_check.mjs:23-39`, `74-86`). No hook exposes a
    menu.
12. **Undo and settings:** an edit pushes a snapshot of the model (`plan-mode-sketch.js:327-339`); choosing a tool
    pushes nothing; Enter repeats the last command (`drawing-input.js:340-347`). Settings live in this browser's
    `localStorage`, one key per feature (`acad3dHandsV1` for the hands); only the fitted hand goes into a project, and
    only by choice (`project-file.js:30-31`).

## 2. The inventory

### 2.1 The hand pipeline (`src/js/engine/xr/`)

**Order and files.** The eight files are joined in this order, after `render/headset.js` and before
`render/headset-view.js`: `hand-model.js`, `hand-pose.js`, `hand-fit.js`, `hand-track.js`, `hand-physics.js`,
`hand-input.js`, `hand-calib.js`, `hand-view.js` (`src/index.html:248-259`). `hand-model.js`, `hand-pose.js` and
`hand-fit.js` are pure (no other file's names: `hand-model.js:1-5`, `hand-pose.js:1-4`, `hand-fit.js:9`).

**The tracker.** MediaPipe Tasks Vision 1.2.3 (`BIM_HT_VER`, `hand-track.js:19`), its script pinned by SRI
(`hand-track.js:20`), `numHands:2`, `runningMode:'VIDEO'` (`hand-track.js:55-56`, `91-92`). It runs in a worker made
from the file's own text, GPU first then CPU (`hand-track.js:50-78`, `210-226`); where a worker will not load, on the
page itself (`hand-track.js:80-98`). The camera: `getUserMedia({video:{facingMode:'user',width:{ideal:640},
height:{ideal:480}},audio:false})` (`hand-track.js:193`), always the front camera. Each frame is drawn mirrored to a
canvas (`hand-track.js:107`) and sent one at a time: `H.busy` holds the next frame until the answer is back
(`hand-track.js:100-120`, `221`). The loop is `requestAnimationFrame` (`hand-track.js:121-127`).

**What each hand carries, every tracker frame** (`bimHtFeed`, `hand-track.js:139-180`; the record at
`hand-track.js:173-175`), in `A3D_HT.hands.left` / `.right` (`hand-track.js:22-23`):

| Field | What it is | Where made |
|---|---|---|
| `side` | `'left'` or `'right'` in the mirrored frame; a tracked hand keeps its side (`bimHfAssign`) | `hand-track.js:150-152`, `hand-fit.js:152-179` |
| `user` | the user's own hand: the mirrored label flipped | `hand-fit.js:182` |
| `mp` | MediaPipe's own label this frame | `hand-track.js:71`, `173` |
| `t` | the frame's time, ms (`performance.now()` at send) | `hand-track.js:108` |
| `c` | the image centre `[x, y]`, 0 to 1, mean of the 21 points | `hand-track.js:146-148` |
| `img` | the 21 image points `[x, y]`, 0 to 1, mirrored | `hand-track.js:72` |
| `wld` | the 21 world points `[x, y, z]`, metres, MediaPipe's (y down, about the hand's middle), unsmoothed | `hand-track.js:72` |
| `cam` | the 25-joint skeleton (WebXR order) in the camera frame `[right, up, forward]`, metres | `hand-track.js:166`, `hand-model.js:7-46` |
| `j` | the same 25 joints in model coordinates | `hand-track.js:173`, `hand-pose.js:44-54` |
| `k` | the hand's scale in the model: `Math.max(0.05,(A3D.cam.dist\|\|5)/0.45)` | `hand-track.js:142` |
| `z` | the palm's depth from the camera, metres, smoothed | `hand-track.js:174` |
| `span`, `spanPx` | the knuckle span (5 to 17) in metres and in pixels | `hand-track.js:172-174` |
| `d` | thumb tip (joint 4) to index tip (joint 9), metres, camera frame | `hand-track.js:170` |
| `palm` | `bimHdPalmFacing(jc, side, BIM_HT_EYE)`: the palm faces the user | `hand-track.js:171` |
| `fitted` | a calibrated profile shaped this hand | `hand-track.js:175` |
| `pinch` | `!palm && bimHdPinch(prev.pinch, d, 0.025, 0.04)` | `hand-track.js:175` |

**The per-frame chain** (`hand-track.js:151-176`): the 63 world coordinates through the One Euro filter
(`hand-track.js:156-159`); `bimHfShape` gives them the calibrated bone lengths and each joint's range
(`hand-fit.js:99-123`); `bimHfPlace` places the shape on all 21 image points at once by least squares
(`hand-fit.js:129-146`); the placement's three numbers through the One Euro filter again (`hand-track.js:164`); then
`bimHdFrom21` (21 to 25 joints, metacarpals at 0.37, 0.32, 0.33, 0.5 of wrist to knuckle, `hand-model.js:7-46`) and
`bimHdToWorld` (`hand-pose.js:44-54`). Two hands of one side in a frame: the first is kept (`hand-track.js:153`).

**The One Euro filter.** `BIM_HT_EURO={minCutoff:1,beta:0.5,dCutoff:1}` (`hand-track.js:21`), time in seconds
(`t/1000`, `hand-track.js:158`); the filter itself `bimHdEuro` (`hand-model.js:48-64`). One filter state per side,
`H.filt[side]={w:[],t:[]}` (`hand-track.js:155`), dropped when the hand is lost (`hand-track.js:131`, `177`).

**Pinch.** `BIM_HT_PIN={enter:0.025,exit:0.04}` (`hand-track.js:21`): in under 2.5 cm, out over 4 cm, with
hysteresis (`bimHdPinch`, `hand-model.js:66-72`; its own defaults 0.015 and 0.025 are not used by the tracker). A
non-finite distance is never a pinch (`hand-model.js:69-70`).

**Palm facing.** `bimHdPalmFacing(j, hand, eye, cosMin)` (`hand-model.js:80-111`): the normal
`(j[6]-j[0]) x (j[21]-j[0])`, reversed for the left hand, against the direction from the palm's centre (mean of joints
0, 6, 21) to the eye; true when the cosine is above `cosMin`, default 0.5, 60 degrees (`hand-model.js:82`). The
tracker passes `BIM_HT_EYE=[0,0,0.6]`, an eye 0.6 m in front of the camera in the camera frame (`hand-track.js:21`,
`171`) and no `cosMin`, so 0.5. A hand whose palm faces the user never pinches (`hand-track.js:175`).

**Lost hands.** `BIM_HT_LOST=300` ms (`hand-track.js:21`): a hand not seen for 0.3 s is dropped, on the page's clock
every animation frame (`bimHtExpire`, `hand-track.js:129-133`) and on the tracker's clock (`hand-track.js:177`).

**Frame rate and latency.** `A3D_HT.fps`, counted once a second in `bimHtFeed` (`hand-track.js:144`), is shown in
the Hands panel's status line with the mode and delegate (`hand-view.js:175-178`). No latency is measured or kept in
the code (no field for it in `A3D_HT`, `hand-track.js:22-23`). Recorded outside the code: 35 to 39 hand frames a
second on the owner's iPhone 13 (`docs/work-orders/v276/SPEC.md:5`; `docs/research/research-xr-interaction.md:91`);
V362's fit was not timed on a phone (`docs/research/research-hand-calibration.md:51`).

**Where the hand is in the model.** `bimHdToWorld(pts, V, k)` (`hand-pose.js:42-54`): each camera-frame point
`p` goes to `V.eye + k*(p[0]*V.r + p[1]*V.u - p[2]*V.d)`, with `V=camVecs(A3D.cam)` (`hand-track.js:142`) and
`k = view distance / 0.45`, so a hand 0.45 m from the camera sits at the view's focus (`hand-pose.js:42-43`). The hand
is therefore fixed to the view (it moves with the camera), scaled with the zoom. `bimHdPinchPoint(j)` is the midpoint
of the thumb and index tips (`hand-pose.js:94-97`); `bimHdFrames(j, hand)` gives the 25 joints' orientations
`[x, y, z, w]` for the skinned mesh (`hand-pose.js:64-92`).

**The focal length.** `bimHtFocal()`: the calibrated one scaled to the image width, else a 60 degree field of view
(`hand-track.js:43-46`, `hand-pose.js:17-20`).

**V362's fitted hand.** The profile is the 20 bone lengths (MediaPipe's order, `hand-fit.js:13-14`), one size
factor `k`, the hand's length and when (`hand-calib.js:83`). The calibration: consent once (`hand-calib.js:22-38`),
an open hand at `BIM_HC_DIST=0.4` m held `BIM_HC_HOLD=1500` ms, then turned for up to `BIM_HC_TURN=6000` ms or until
`BIM_HC_DONE=150` degrees (`hand-calib.js:15`, `52-70`); `bimHfCalibrate` refuses under 20 frames or under a 90 degree
turn (`hand-fit.js:74-95`). Joint limits `BIM_HF_LIMIT` (`hand-fit.js:17`); hand length refused outside 0.14 to
0.24 m (`hand-fit.js:19`, `42-46`). A typed length resizes the hand at once (`hand-calib.js:91-101`).

**How the hand is drawn** (`hand-view.js`). A second canvas, `a3d-hvcanvas`, inserted just after the view's canvas
`el.cv` (`hand-view.js:53-54`), `position:absolute; inset:0; z-index:2; pointer-events:none`
(`src/css/workspace/engine-chrome.css:274`). Its own three.js `WebGLRenderer` with a clear background
(`hand-view.js:55-56`), a `Scene` with a hemisphere and a directional light (`hand-view.js:57-59`), and a camera set
every frame from the view's own camera by `bimRvCamera(camVecs(A3D.cam), w, h, A3D.flat, A3D.cam.dist)`
(`hand-view.js:100-102`), so anything in that scene is drawn in model coordinates exactly over the model. The hands:
`XRHandMeshModel` with the generic hands of `@webxr-input-profiles/assets` 1.0.20 from `runtime/webxr-hands/1.0.20/`
(`hand-view.js:29`, `61-72`); each bone set from `hd.j` and `bimHdFrames` at scale `hd.k` (`hand-view.js:114-125`).
The skin colour `0xd8a888`, transparent (`hand-view.js:67`).

**The looks (V362).** `'clear'` (see-through at 0.35 opacity with an outline), `'solid'`, `'tips'` (five spheres of
radius 0.009 at joints 4, 9, 14, 19, 24) or `'hidden'` (`hand-view.js:41-46`, `73-77`, `82-92`). The outline is the
skinned mesh again, back faces pushed out 2.5 mm (`hand-view.js:34-40`); on a pinch it turns `0x8fd3ff` and 0.95
opacity (`hand-view.js:85`); the tips turn blue on a pinch for the thumb and index (`hand-view.js:89`). A hand with
no new frame for `BIM_HV_STILL=120` ms fades out over `BIM_HV_FADE=300` ms (`hand-view.js:30`, `109-112`).

**The loop and the panel.** `bimHvLoop` draws and refreshes the panel every animation frame while hands are on
(`hand-view.js:129-134`). The panel `.a3d-hands` (`hand-view.js:136-187`) sits in `#acad3d .a3d-vp`, bottom right
(`engine-chrome.css:275`): the camera's picture, the status line, Calibrate, Move by hand, Off, the consent's
Continue and Cancel, Look, Length (cm), Save my hand with this project, Forget my hand (`hand-view.js:143-153`).

**HANDS.** `bimHvCommand(on)` (`hand-view.js:189-216`): refuses outside the 3D view (`if(!A3D.on)`,
`hand-view.js:200`); installs the pointer (`bimHiInstall`), starts the camera and tracker (`bimHtStart`), loads
three.js (`bimRvLoad`), makes the drawing (`bimHvEnsure`), starts the physics (`bimHpStart`), toasts "Hands on: pinch
to click and drag, two hands to move, turn and scale the view" (`hand-view.js:201-207`). Off stops all and toasts
"Hands off" (`hand-view.js:191-198`). The command map's `hands` calls it with no argument, a toggle
(`src/js/engine/commands/command-map.js:189`).

**Listeners.** `bimHtListen(fn, first)` (`hand-track.js:186`); every update calls them in order (`bimHtTell`,
`hand-track.js:181-184`). Two listen today: the physics, first, "so a grab is never also a click"
(`hand-physics.js:145`), then the pointer (`hand-input.js:50`). The drawing does not listen: it reads
`A3D_HT.hands` in its own loop (`hand-view.js:105`).

**The physics hand** (`hand-physics.js`): 24 Jolt capsules a hand (`bimHdCapsules`, `hand-model.js:113-123`;
`hand-physics.js:49-63`), driven by velocity (`hand-physics.js:66-86`). With Move by hand on, a pinch that begins on a
selected element picks it up (`hand-physics.js:176`, `193-207`); `bimHpHolding(side)` says a hand holds one
(`hand-physics.js:123`).

**The settings store.** `localStorage` key `acad3dHandsV1` (`hand-track.js:27`, `37-39`). `bimHtSettings()` answers
`{f, fw, movable, hand, look, consent, len, withProjects}`, with `look` one of `'clear'`, `'solid'`, `'tips'`,
`'hidden'` (default `'clear'`) (`hand-track.js:25-34`). `bimHtSetting(k, v)` writes one key; `null` forgets it
(`hand-track.js:35-41`).

### 2.2 The pointer (`src/js/engine/xr/hand-input.js`)

**One pointer state machine.** `bimInPointerNext(state, ev, threshold)` (`hand-model.js:156-182`): states `idle`,
`down`, `drag`; events `down`, `move`, `up`, `cancel`; emits `press`; `dragstart`+`drag` past the threshold; `drag`;
`release`+`click` from `down`; `release`+`dragend` from `drag`; `cancel`. The threshold for screen points is
`BIM_HI_PX=6` px (`hand-input.js:21`). State is kept per source: `A3D_HI.mouse` and `A3D_HI.hand.left/right`
(`hand-input.js:22`).

**Mouse and touch are read, not replaced.** `bimHiInstall()` (`hand-input.js:33-51`) adds capture listeners on the
view's canvas `el.cv` (`mousedown`, `touchstart`, `touchmove`, `touchend`, `touchcancel`) and on `window`
(`mousemove`, `mouseup`) and feeds them to the pointer; a second finger cancels (`hand-input.js:46`).

**How a hand becomes a click or a drag.** `bimHiHands(hands)` (`hand-input.js:80-103`), a tracker listener:

- The cursor is the index knuckle, joint 6 of the 25 (MediaPipe 5), projected to the canvas:
  `toScreen(hd.j[6], camVecs(A3D.cam), cvW(), cvH())` (`bimHiScreen`, `hand-input.js:75-78`). The pinch point was
  tried and moved too much as the pinch formed (`hand-input.js:72-74`).
- Pinch starts: `down`; pinch ends: `up`; otherwise `move` (`hand-input.js:96`). Not pressed, the hand only hovers:
  a `mousemove` with no button (`hand-input.js:98`).
- The pointer's answers become synthetic `MouseEvent`s (`bimHiHandEmit`, `hand-input.js:62-71`): press to
  `mousedown`, drag to `mousemove` (buttons 1), release to `mouseup`, click to `click`, cancel to `mouseup`.
- `bimHiSend(type, p, down)` dispatches each one **on the view's canvas only**: `cv.dispatchEvent(ev)` with
  `clientX/Y` at the canvas point, `bubbles:true` (`hand-input.js:53-60`). `A3D_HI.sending` stops the mouse reader
  from reading them twice (`hand-input.js:39`, `58-59`).

**Can a hand press HTML buttons?** No. Every hand event targets `el.cv` (`hand-input.js:54`, `59`); nothing in
`src/js/engine/xr/` looks up the element under the hand (the only `elementFromPoint` in `src/js` is the library's
drag-in, `src/js/engine/assets/library-drag.js:38`). The events bubble from the canvas to `document` and `window`, so
window-level `mousemove`/`mouseup` handlers see them, but the ribbon, the panels, the Hands panel itself and the
command search never receive a hand's click. The hand drawing's canvas has `pointer-events:none`
(`engine-chrome.css:274`), so it does not block the mouse either.

**The two-hand handle bar.** Both hands pinching and neither holding an element (`hand-input.js:82-83`) runs
`bimHiTwo` (`hand-input.js:105-123`): any single-hand press is cancelled first (`hand-input.js:107-110`); the camera
at the start is kept; `bimInTwoHand(a0, b0, a, b)` on the two pinch points in the camera frame
(`hand-model.js:125-154`) gives scale, turn and move; the view's `yaw`, `dist` (scale clamped 0.1 to 10,
`hand-input.js:114`) and target `tx, ty, tz` are set and `paint()` runs (`hand-input.js:116-122`). Nothing in the model
changes. Events `dragstart`, `drag`, `dragend` with `src:'hands'` go to the log (`hand-input.js:84`, `111`, `121`).

**When a hand sends nothing.**

- Palm toward the user: `pinch` is forced false (`hand-track.js:175`), so no press. The hover `mousemove` is still
  sent (`hand-input.js:93-98`). Turning the palm toward the user during a pinch ends the pinch as an `up`: a
  `release` and, if the hand moved under 6 px, a `click` (`hand-input.js:96`, `hand-model.js:174`).
- An element held by the physics hand: the side sends nothing (`hand-input.js:92`); the physics listener runs first
  (`hand-physics.js:145`).
- A lost hand: a `cancel`, sent as a `mouseup` at the last point (`hand-input.js:88-89`, `69`).
- Two hands pinching: no single-hand events while the handle bar runs (`hand-input.js:83`).

**The pointer's own listeners.** `bimHiListen(fn)` exists (`hand-input.js:23`) but is not exported
(`hand-input.js:124`) and nothing subscribes; the emitted events reach only `A3D_HI.log`, the last 40
(`hand-input.js:22`, `28`), read by the test hook (`src/js/engine/testing/hooks-boards.js:528-529`).

### 2.3 The tool set

Counts below were taken two ways: by evaluating the arrays as written, and by loading the engine in Node with the
unit tests' loader (`tests/unit/helpers/engine.mjs`) and calling `bimCmdCatalog()`, `a3drAllCommands()` and
`a3drIcon()` with the shell's registry stood in (scripts in the session's scratch folder, not committed; nothing in the
repository was changed or run as a test).

**The typed commands** (`CADCMDS`, `src/js/shell/shell.js:58-254`): **266 rows**, every one
`[NAME, [aliases], key, description]` (4 items: string, array, string, string), e.g.
`['WALL',['WA'],'wall','Draw a wall (A for arc segments)']` (`shell.js:60`) and
`['HANDS',['HANDTRACK','HANDTRACKING','CAMERAHANDS'],'hands','Your hands from the camera as an input: ...']`
(`shell.js:92`). 264 distinct keys (`text` is shared by MTEXT and TEXT, `shell.js:64`; `DONUT` is listed twice,
`shell.js:134` and `shell.js:157`). They become `REGISTRY` entries `{name, aliases, desc, cad}` (`shell.js:265-266`),
published as `window.__wsRegistry` (`shell.js:270`). A palette row runs through `runCadAct(act)`, which calls
`window.__a3dRunCmd(act)` (`shell.js:257-264`).

**The command map** (`BIM_CMD_MAP`, `src/js/engine/commands/command-map.js:150-418`): **257 keys**, key to function,
e.g. `line:function(){startSketch('line');}` (`command-map.js:151`), `hands:function(){bimHvCommand();}`
(`command-map.js:189`). 257 of the 266 rows have a key in the map; 9 rows' keys are not in it and are never offered:
`draw`, `spline`, `mline`, `rotCCW`, `rot0`, `scaleDown`, `zoomIn`, `zoomOut`, `view100`. Two map keys have no row:
`measure`, `duplicate`. "A command with no BIM implementation is NOT in this table and therefore is not offered by
the palette" (`command-map.js:136-137`). `window.__a3dRunCmd(act)` (`src/js/engine/testing/hooks-commands-site.js:746-760`)
runs one: refused on the Start page unless `BIM_START_CMDS` (`command-map.js:146`), handed off to BimCraft for a
building tool (`bimCmdHandOff`), refused on a sheet unless `BIM_SHEET_CMDS` (`command-map.js:147-148`), then `f()` and
`bimRecordCmd(f, act)` so Enter repeats it.

**The ribbon's tools** (`A3DR_TABS`, `src/js/engine/ui/discipline-tabs.js:20-94`): 9 tabs, 35 panels; a panel is
`{t, big:[{act, label, menu:[[act, label]]}], small:[act]}`. **150 distinct actions** over all tabs; 8 are marked not
implemented (`A3DR_UNIMPL`, `discipline-tabs.js:97-101`: truss, brace, rebar, tag by category, link CAD, project
units, project info, purge).

| Tab (id) | Discipline | Panels | Big | Small | Menu items | Distinct actions | Not implemented |
|---|---|---|---|---|---|---|---|
| Architecture (`arch`) | arch | Build, Room & Area, Datum, Work Plane | 4 | 15 | 8 | 24 | 0 |
| Structure (`struct`) | struct | Structure, Datum, Foundation, Reinforcement | 0 | 14 | 0 | 14 | 3 |
| Drafting (`a3ddraft`) | shared | Draw, Modify, Constraints, Dimension, View | 4 | 43 | 4 | 50 | 0 |
| Annotate (`a3dannotate`) | shared | Dimension, Text, Tag | 1 | 8 | 4 | 9 | 1 |
| Insert (`a3dinsert`) | shared | Link, Import, Load from Library | 0 | 5 | 0 | 5 | 1 |
| View (`a3dview`) | shared | Create, Section, Sheet Composition, Windows | 2 | 10 | 3 | 14 | 0 |
| Modify (`a3dmodify`) | shared | Modify, Geometry, Sketch, Constraints | 3 | 42 | 0 | 45 | 0 |
| Massing & Site (`a3dmassing`) | shared | Conceptual Mass, Program, Model by Face, Site | 0 | 30 | 0 | 30 | 0 |
| Manage (`a3dmanage`) | shared | Settings, Project, Automate, Export | 0 | 22 | 0 | 22 | 3 |

Labels: `a3drLabel(act)` (`discipline-tabs.js:164-184`); icons: `a3drIcon(act)` (`discipline-tabs.js:156-163`, part
2.4). Every action of every tab, with its tab and panel: `a3drAllCommands()`
(`src/js/engine/ui/dock-tooltips.js:152-173`); grouped by panel: `a3drTabGroups(tab)` (`discipline-tabs.js:196-215`).
A tab, a command (label, icon, runner) and a discipline can be registered at run time (`a3drRegisterTab`,
`a3drRegisterCommand`, `a3drRegisterDiscipline`, `discipline-tabs.js:136-155`). The ribbon itself is drawn from the
same tabs as a pure model `{id, name, panels:[{title, big:[{id, label, icon, off}], small:[...]}]}` (`bimRibModel`,
`src/js/engine/ui/ribbon.js:55-63`), plus each sister app's tab (`hubRibbonModel`, `ribbon.js:204`), on desktop only
(`bimRibEnsure` returns nothing on `a3d-tier-phone`, `ribbon.js:116-120`; "Phones keep the dock", `ribbon.js:37`).

**How a ribbon action runs.** `bimRunAct(act)` (`dock-tooltips.js:210-311`): first `hubHandOff(act)`, then the sheet
check, then registered commands, then a chain by prefix (`s:` sketch, `con:` constraint, `v:` view, `b:` boolean,
`m:` model actions) and by name; `false` when refused. A document-level click handler runs any element with
`data-a3dr` while the 3D workspace is on (`dock-tooltips.js:200-207`); the ribbon's own handler runs `data-ribact`
(`ribbon.js:124-135`).

**Building tools are BimCraft's.** The app's building actions (`bim:wall`, `bim:door`, `bim:window`, `bim:column`,
`bim:floor`, `bim:roof`, `bim:ceiling`, `bim:stair`, `bim:room`, `bim:tagroom`, `bim:level`, `bim:beam`, the three
foundations, `bim:analyze`, `bim:component`, `bim:famimport`, `bim:grid`, `bim:joinwalls`, `bim:mergewalls`,
`bim:tagallrooms`, `bim:classification`) name capabilities in the `building` domain
(`src/js/engine/hub/manifests.js:20-44`) whose winner is BimCraft (`manifests.js:237-241`). `hubHandOff` opens the BIM
mode (`bimShellSetTab('bimcraft')`) and presses BimCraft's own button in its page when it is ready
(`src/js/engine/hub/hub.js:160-180`); e.g. Wall presses `[data-ws-command="wall"]` on its `architecture` tab
(`manifests.js:64`). The civil ones (alignment, grading, breakline and others) go to CivilCraft the same way
(`manifests.js:48-56`, `243-244`).

**Workspaces by stage** (`src/js/engine/ui/workspaces.js`, V347b): 7, `{id, name, start, tabs, ui}`
(`workspaces.js:13-22`): All tools (every tab), Site, Design and build, Model and make, Report and price, Issue,
Finalize and export (`out:true`: only what writes something out). "With the seven sister apps' tabs the ribbon has
sixteen" (`workspaces.js:4-5`). Kept in this browser under `a3d-workspace-v1` (`workspaces.js:11`, `74-78`); a person
may add or take away tabs per workspace (`bimWsToggle`, `workspaces.js:56-64`); the current one: `bimWsCur()`
(`workspaces.js:79`).

**Workspaces as ribbon tabs** (`src/js/engine/ui/ws-ribbon.js`, V349c): in a workspace, one ribbon tab per workspace,
the chosen one holding the panels of all its tabs in the ribbon's order (`bimWsrModel`, `ws-ribbon.js:43-55`): the
app's own panels as `data-ribact` (`ws-ribbon.js:36-41`), a sister app's toolbar groups as `data-ribcraft`
`"<tab>|<id>"` titled `"<view>: <group>"`, its File and Edit groups left out (`ws-ribbon.js:14`, `21-34`). A sister
app's tool that cannot run now is marked off with the reason (`bimWsrBuild`, `ws-ribbon.js:60-69`); pressing one runs
`hubCraftToolRun` (`ws-ribbon.js:71-75`); an own tool pressed while a sister app's view is up brings the model back
first, 250 ms later (`ws-ribbon.js:77-81`). Whether a workspace is on: `bimWsrOn()` (`ws-ribbon.js:58`).

**The one catalogue and Ctrl+K** (`src/js/engine/commands/command-catalogue.js`, V128 and V346): `bimCmdCatalog()`
(`command-catalogue.js:147-167`) joins the typed commands that run (`command-catalogue.js:151`), the ribbon actions no
typed command covers (`command-catalogue.js:156-165`, with `BIM_ACT_CMD`, `BIM_ACT_NAMES` and `BIM_ACT_DESC`,
`command-catalogue.js:14-64`) and every sister app's tool (`hubCraftToolItems()`, `command-catalogue.js:166`).
Measured: **1,318 entries: 257 typed commands, 75 ribbon-only actions, 986 sister-app tools**; 67 of the typed commands
also carry their ribbon place. An entry: `{id ('cmd:NAME', 'act:<act>' or 'craft:<tab>:<id>'), name, aliases, desc,
cad, act, where, keys, terms}` (`command-catalogue.js:152-153`, `163`; `hub/craft-search.js:30-31`). Search:
`bimCmdSearch(q, limit)`, every word must match, tiers then use (`command-catalogue.js:191-260`). Why an entry cannot
run here: `bimCmdOff(it)` (`command-catalogue.js:227-232`). Run one by id, as its button would, and count the use:
`bimCmdRun(id)` (`command-catalogue.js:269-281`). The page's hooks: `window.__a3dCommandSearch`, `__a3dCommandRecent`,
`__a3dCommandRun` (`hooks-commands-site.js:171-179`); the palette itself is the shell's (`buildPalette`, `shell.js:271`;
`window.openPalette`, `shell.js:408`).

**The sister apps' tools** (`HUB_CRAFT_TOOLS`, `src/js/engine/hub/craft-tools.js:3-993`, written by
`tools/craft_tools.py` from each vendored app's own page, never by hand, `craft_tools.py:2-10`): **990 rows**
`[tab, group, id, label, title]`, 986 distinct; civil 96, cad 309, parts 303, takeoff 47, markup 61, model 128,
detail 46; ids by kind `cmd:` 708, `act:` 191, `tool:` 71, `export:` 20; 246 rows are in File or Edit groups. **None
runs in the host without its app's frame**: `hubCraftToolRun` (`craft-search.js:56-61`) calls `hubCraftPress`, which
opens the sister app's mode if it is not open and presses the button in its page once it is ready
(`hub.js:140-151`); from a file (`file://`) every one is off, "opens only when the app is served over the web"
(`craft-search.js:40`). The index has no icons.

**Recent and favourite tools.** Recent: every run from the search, the dock or the tools panel counts a use in
`localStorage` `acad3dCmdUsage`, `{<id>: {n, t}}` (`command-catalogue.js:137`, `215-225`; `discipline-tabs.js:326-329`;
`dock-tooltips.js:206`); `bimCmdRecent(k)` gives the last k, default 5 (`command-catalogue.js:261-267`), shown as
"Recently used" in the empty palette (`shell.js:327-333`); search ties are broken by use count
(`command-catalogue.js:257`). Favourites: the dock's pinned tools, per discipline, at most 12 (`A3D_DOCK_PIN_MAX`,
`discipline-tabs.js:279`), defaults `arch: wall, door, window, floor, column, room, polyline, dimension, duplicate` and
`struct: column, beam, floor, brace, footing, grid, level, analyze, dimension` (`discipline-tabs.js:275-278`), kept in
the UI panel preferences `dockPins[disc]` (`discipline-tabs.js:280-301`). No other recent, favourite or MRU list of
tools exists in `src/js` (the Home page's "recent" is projects, `src/js/engine/ui/home.js:43`, `138`).

**The prompt line** (`src/js/engine/ui/studio-bar.js`, V349f): text only, refreshed every 600 ms
(`studio-bar.js:53-57`): in the model, the tool's own prompt read from the status bar's `#a3d-sthint`, else "Pick
something in a view, or choose a tool from the ribbon" (`studio-bar.js:25-29`, `44-49`); it sits in the ribbon's views
row (`.a3d-vt-prompt`, `studio-bar.js:44`), so not on phones. The tool prompt itself: `bimPromptFor(A3D.sk)`
(`src/js/engine/drawing/drawing-input.js:288`; read by `window.__a3dPrompt`, `hooks-commands-site.js:763`).

### 2.4 Icons

**The tool icons** (`A3DR_ICONS`, `src/js/engine/ui/touch-input.js:377-528`, exported at `touch-input.js:529-531`):
**149 icons**, each an inline SVG string made by `ric(inner)`:
`'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4">'+inner+'</svg>'`
(`touch-input.js:374-376`), so every one is a 24 by 24 outline in the current text colour, 110 to 318 characters, about
25 KB in all. Keys are an action's name or a short form (`box`, `vtop`, `dup`, `'s:rect'`, `'bim:mirror'`).

**Coverage** (measured with `a3drIcon`, `discipline-tabs.js:156-163`, which tries a registered command's icon, then
maps `b:x` to `x`, `v:x` to `vx`, `m:x` to `x`, else the action itself):

- Ribbon actions: **148 of 150** have an icon. Without: `v:walk` (an icon exists under the key `'v:walk'`,
  `touch-input.js:486`, but `a3drIcon` looks up `vwalk`, `discipline-tabs.js:160`) and `m:exportdwg` (no key
  `exportdwg`).
- Catalogue entries: the 75 ribbon-only actions all have one; of the 67 typed commands that carry a ribbon action, 65
  do (WALK and EXPORTDWG do not); the other 190 typed commands have none (their keys are not icon keys: only ERASE's
  `del` is, and it is among the 67); the 986 sister-app tools have none in the index.

**Other icon sets.** `A3DR_MORE_ICON`, `A3DR_ALL_ICON`, `A3DR_PIN_ICON`, `A3DR_SEARCH_ICON` by `ric`
(`dock-tooltips.js:78`, `146-148`); the left rail's utility icons, 6, 24 by 24, stroke 1.8
(`A3D_RAIL_ICONS`, `src/js/engine/ui/rail-utility-stack.js:9-25`); the rail's mode and panel icons on an 18 by 18 box
(`A3D_SHELL_ICONS`, `src/js/engine/assets/library-drag.js:201-283`, drawn by `bimRailIcon`, `library-drag.js:226`). In
the BIM mode the ribbon shows BimCraft's own icons, read from its page: Bootstrap Icons 1.13.2 (MIT) as `<i class="bi
...">` or its inline SVG (`ribbon.js:294-312`, `343-353`); a sister app's ribbon shows its toolbar's own markup once
its mode is open (`ribbon.js:205-249`). The one other per-tool table is the phone and tablet tool palette's: 11
buttons, each its own 24 by 24 SVG path set, drawn by `bimTPalIc` (`BIM_TPAL_TOOLS`,
`src/js/engine/ui/tool-palette.js:34-50`; part 2.5), stroked by its CSS (`stroke:currentColor; fill:none;
stroke-width:1.7`, `src/css/shell/left-shell.css:97`) rather than by `ric`'s attributes.

### 2.5 Radial, pie, ring or marking menus

**None exists.** A search of `src/js` and `src/css` for radial, pie, marking, ring or orbit menus, a hand menu, palm-up
or a gesture recogniser finds none: "radial" is only the radial dimension (`src/js/engine/annotation/dimensions.js:41-104`),
"orbit" only the view's navigation. The only hand gestures the code recognises are the pinch and the palm test (part
2.1). The V276 research lists a palm-up hand menu in its gesture vocabulary
(`docs/research/research-xr-interaction.md:100-111`; a research note, not code); it was not built.

**The menus that exist** are all HTML, placed at a screen point or docked:

| Menu | Opened by | Code | What it holds |
|---|---|---|---|
| The gizmo's menu, `#a3d-gizmenu` | A right-button press and release on a gizmo handle: armed only when `ev.button===2&&!A3D.sk&&bimPickGizmo(...)` (`src/js/engine/sheets/presentation-panel.js:583`), opened on release (`presentation-panel.js:784`); or the GIZMO command (`src/js/engine/gizmo/gizmo-handles.js:1300-1308`) | `bimOpenGizmoMenu(cx, cy)`, `gizmo-handles.js:1239-1268` | Align to World, Local or View; Reset Pivot; Hide or Show Gizmo. Clamped inside the window; a click on `[data-a3dgiz]` runs `bimGizmoMenuAct`; closes on any press outside it (`src/js/engine/ui/build-ui.js:1078-1083`) |
| Sheet, layout-tab, page and board menus | `contextmenu` on the sheet's canvas (`build-ui.js:461`, `bimSheetContextMenu`), a layout tab (`build-ui.js:1027-1032`), a Presentation panel item (`presentation-panel.js:268-275`), a board (`src/js/engine/sheets/board-edit.js:486`) | `bimLtMenuOpen(x, y, items, handler)`, `src/js/engine/sheets/layout-tabs.js:99` | Page and board actions |
| BimCraft's mirrored panel | `contextmenu` on it (`src/js/engine/bim/bimcraft-app.js:314`, `bimCraftAppCtx`) | `bimcraft-app.js` | BimCraft's own items |
| The workspace list | Its button | `bimWsMenu(anchor, model, after)`, `src/js/engine/ui/workspaces.js:116-138` | The seven workspaces, tabs on and off |
| The tools and shortcuts panel | `bimOpenToolsPanel()`, which clicks the rail's `[data-a3drumenu="help"]` (`src/js/engine/ui/discipline-tabs.js:317-324`) | `#a3d-rupop` | Every tool and shortcut |
| The tool palette (phone and tablet, V150) | Always shown in the model on the overlay tiers | `src/js/engine/ui/tool-palette.js:30-197` | Below |

**The model's canvas has no menu of its own.** The browser's context menu is suppressed on it (`build-ui.js:1077`);
only the gizmo's menu opens there. On touch, a 480 ms long press starts a box-select marquee, not a menu
(`A3D_TOUCH_LONGPRESS_MS`, `src/js/engine/ui/touch-input.js:40`, `59-67`: a vibration and the toast "Box-select: drag,
lift to apply").

**The nearest thing to a ring: the tool palette** (`tool-palette.js`, V150), "the essential tools in a capsule over the
drawing" (`tool-palette.js:30-32`). `BIM_TPAL_TOOLS` (`tool-palette.js:35-50`) holds 10 tools and an eleventh button:
Select, Pan, Line (`s:line`), Rectangle (`s:rect`), Circle (`s:circle`), Wall (`bim:wall`), Door (`bim:door`), Window
(`bim:window`), Dimension (`bim:dim`), Delete (`m:del`), and All tools (`more`), each with its own 24 by 24 icon
(`bimTPalIc`, `tool-palette.js:34`; a set apart from `A3DR_ICONS`, part 2.4). It shows the tool in use, read from
`A3D.sk.tool` through `BIM_TPAL_SKTOOL` (`tool-palette.js:51`, `70-85`), refreshed after any pointer up, key up or
click (`tool-palette.js:186-191`). A press runs `bimRunAct(id)`; Select ends the tool with a synthetic Escape and
then `cancelSketch()`; All tools opens the tools panel (`bimTPalAct`, `tool-palette.js:131-145`). Dragged to any
spot or docked upright at a side, folded to one button, its place kept per tier in `localStorage` `acad3dToolPal`
(`tool-palette.js:33`, `54-55`, `92-130`). Shown only on the phone and tablet tiers in the model
(`body.a3d-tier-overlay.a3d-mode .a3d-tpal{display:flex}`, `src/css/shell/left-shell.css:86`), hidden while a sister
app's mode or the Analyze workspace is up (`src/css/workspace/design.css:8`, `30`, `45`, `58`;
`src/css/site-analysis/workspace.css:4`).

**A hand can open or press none of these.** Its events go only to `el.cv` (part 2.2) and are always `button:0` with no
modifier keys (`src/js/engine/xr/hand-input.js:57`), so: no right-click, hence no gizmo menu from a hand; no Ctrl
marquee (`presentation-panel.js:570-577`); no double click, since the hand emits no `dblclick`
(`hand-input.js:62-71`), so face mode's double click (`build-ui.js:1073`) is out of reach.

### 2.6 After a tool is chosen

**Most drawing tools leave the 3D view.** `startSketch(tool)` (`src/js/engine/drawing/command-ending.js:40-52`) and
the other starters call `bimEnterDraftingMode()`, which ends the tool in use (keeping a line or polyline of two points
or more), leaves a section, and turns the 3D view into the flat plan: `if(!A3D.flat)toggleFlat(); else
if(!bimCameraIsPlan())bimActivateView('plan',...)` (`src/js/engine/drawing/plan-mode-sketch.js:470-475`).
`startSectionTool` does the same itself (`src/js/engine/views/section-tool.js:150-163`). So a ring opened over the 3D
view will, for any drawing tool, find the view flat once the tool starts.

**How a tool takes its points.** On the canvas press, `onDown` (`src/js/engine/sheets/presentation-panel.js:469-595`)
gives a running tool the point first: `if(A3D.sk&&ev.button===0&&!ev.shiftKey&&!ev.ctrlKey&&!ev.metaKey){...
skClick(xy);...}` (`presentation-panel.js:569`), on the press, not the click. `skClick(xy)`
(`src/js/engine/drawing/drawing-input.js:348-354`) meets the screen ray with the tool's horizontal plane at `sk.y`
(`groundPoint`, `src/js/engine/bim/csg-booleans.js:199`), snaps it (`bimSnapPoint`, `plan-mode-sketch.js:264`) and
hands it to `skPlacePoint(gx, gz, xy)`, the one point handler for clicks and typed coordinates alike, which routes it
by tool (`drawing-input.js:355-378`). The rubber band follows the hover: `onHover` sets `sk.hover`, `sk.liveLen`,
`sk.liveDir` (`drawing-input.js:585-600`), drawn by `drawSkLivePreview` (`drawing-input.js:817`).

**So a hand can supply points.** A pinch is a `mousedown` with `button:0` and no modifiers on `el.cv`
(`src/js/engine/xr/hand-input.js:57`), which is exactly what line 569 takes; an open hand's hover `mousemove`
(`hand-input.js:98`) drives the rubber band. The point is the index knuckle's screen position (part 2.2); touch, by
contrast, aims 46 px above the finger while a tool runs (`A3D_TOUCH_AIM_OFFSET`, `src/js/engine/ui/touch-input.js:38`,
`53-57`, `120-123`).

**The typical tools, traced:**

| Tool (typed key) | What starts | Points | Ends |
|---|---|---|---|
| Line (`line`) | `startSketch('line')` (`src/js/engine/commands/command-map.js:151`); toast "Sketch ...: click points on the plan" | Each press adds one, on the level's plane, or on the top of the selected object (`command-ending.js:45-49`) | Enter or Space: `bimFinishCurrent()` (`touch-input.js:237-238`; `drawing-input.js:166-176`); Escape or another command keeps two or more points (`bimEndSketch`, `command-ending.js:26-39`); a click near the start closes a path |
| Dimension (ribbon `bim:dim`, typed `bimDims`) | `startDimTool()` (`src/js/engine/annotation/dimensions.js:218-225`) | Three: first point, second point, a third for the offset side (its toast, `dimensions.js:223`) | Made at the third point (`bimCreateDim`, `dimensions.js:226-239`, one undo step) |
| Move (`moveTool`) | `startMoveTool()` (`src/js/engine/editing/drafting-modify.js:43-47`), refused with "Move: select the objects first" when nothing is selected | Base point, then second point; a typed length along the rubber band also works (`drafting-modify.js:22-25`, `33-41`) | Done at the second point |
| Section (`sectionTool`) | `startSectionTool()` (`section-tool.js:150-163`) | Start point, then end of the cut line (toast, `section-tool.js:161`) | The section view opens, flat (`bimAimSectionCamera`, `section-tool.js:164+`) |
| Wall (`wall`, ribbon `bim:wall`) | `bimBuildingCmd('wall')` (`command-map.js:236`, `422-424`), i.e. a hand-off to BimCraft (`hub.js:160-180`) | Taken by BimCraft's own tool, inside its frame | Not on the app's canvas at all: the hand cannot reach it (part 2.2) |

**Moving without a command.** With an element selected, a press on a gizmo handle starts a gizmo drag
(`presentation-panel.js:543-562`), and a press on the selected element arms a body drag that moves it
(`presentation-panel.js:584-590`); both are plain button-0 presses, so a pinch does them. A press and release on a
gizmo handle without moving "opens the handle's value box" (`presentation-panel.js:555-558`), which needs typing. A
pinch on an element selects it, and a pinch-drag on empty space orbits the view (V276's check proved the selection:
`tests/e2e/bim_phase276_hands_check.mjs:95`). With "Move by hand" on, a pinch on the selected element instead grabs
it in the physics hand (part 2.1).

**What a hand cannot give a tool** (all keyboard or HTML today):

- Finish, close, arc, undo a point: Enter or Space (`bimFinishCurrent`), and the option letters of `BIM_SKETCH_KEYS`
  (`drawing-input.js:254-271`: U undo the last point, A arcs, L lines, C close), the same predicates the prompt's
  `[Close/Arc/Line/Undo]` list is built from (`bimPromptOpts`, `drawing-input.js:280-287`); Escape ends the tool
  (`touch-input.js:281`). The functions exist: `bimFinishCurrent`, `bimUndoLastPoint` (`drawing-input.js:177-185`),
  `bimEndSketch`.
- Typed coordinates and lengths: digits and `, @ < #` while a point tool of `BIM_COORD_TOOLS` runs
  (`drawing-input.js:95`; `touch-input.js:207-226`), committed by `bimCommitTypedPoint` (`drawing-input.js:188`) or,
  for a length, `bimCommitTypedLength` (`plan-mode-sketch.js:311`). On touch devices only the polyline shows an
  on-screen length box (`bimSyncTouchLenInput`, `touch-input.js:142-157`; `#a3d-touchlen`,
  `src/js/engine/ui/build-ui.js:232-235`).
- Dialogs: any tool that asks first or after, in an HTML dialog held in `el.dlg` (54 places set `el.dlg=d` in
  `src/js`). Text, for one, takes its point by a press and then its words in a dialog (`startTextTool`,
  `dimensions.js:240-247`; `openTextLabelDlg`, `dimensions.js:248-262`).
- Repeat the last command: Enter or Space with no tool running (`bimRepeatLastCommand`, `touch-input.js:307-308`).

**How many commands take points, measured statically.** A trace of each of the 257 command-map functions through the
engine's own joined source (the unit tests' `engineSource()`), marking what it can reach (script not committed):
directly or one call deep, **41 start a point tool** (`A3D.sk={tool...}`), **30 open a dialog** (`el.dlg=d`), **26
hand off** to another app in their own code (`bimCmdHandOff`/`hubHandOff`), and 165 do none of these (an action at
once, a panel, a view). A command can be in two groups: `attdef`, `donut` and `joint` both open a dialog and take
points; `profileview` and `stationoffset` hand off, or take points with the app's own tool where CivilCraft cannot
run (`src/js/engine/hub/hub.js:169`). Counted from the hub's own tables instead, **27 typed commands are handed off**
when run: 20 by the ribbon action they answer to (`bimCmdHandOff`, through `BIM_ACT_CMD`,
`src/js/engine/commands/command-catalogue.js:14-24`, `284-292`; `__a3dRunCmd` tries it first for every command), the
building tools to BimCraft and alignment and GIS import to CivilCraft, plus the seven other civil commands the
manifests list (`src/js/engine/hub/manifests.js:48-56`); and 25 ribbon actions (`bimRunAct`, `dock-tooltips.js:211`). Three calls deep the counts rise to 64 point
tools and 46 dialogs, an over-approximation: some reach a point tool only after a dialog (polygon, hatch, divide,
offset, rectangular array, align), and Move and Copy reach theirs through `bimDmStart` (`drafting-modify.js:33-41`).
Running the commands in the unit tests' Node stand-in was tried and abandoned: a drawing command never returned there
(it ran out of memory), so these are static counts, not runs.

### 2.7 Drawing over the 3D view

**The view is a stack of canvases** in `.a3d-vp` (`src/js/engine/ui/build-ui.js:201`): `#a3d-gpucanvas` and
`#a3d-glcanvas` (the model on the GPU) and the rendered view's `#a3d-rvcanvas`, all `z-index:0`
(`src/css/workspace/engine-chrome.css:183`); `#a3d-canvas`, the 2D canvas `el.cv` that takes the mouse, `z-index:1`
(`engine-chrome.css:185`); and, while hands are on, the hands' `a3d-hvcanvas`, `z-index:2`, `pointer-events:none`,
inserted right after `el.cv` (`engine-chrome.css:274`; `src/js/engine/xr/hand-view.js:53-54`).

**The 2D overlay: `paint()`** (`src/js/engine/map/terrain-3d.js:358-568`). It scales the context to the device pixel
ratio and draws in CSS pixels (`terrain-3d.js:367-369`), with `V=camVecs(A3D.cam)` (`terrain-3d.js:369`). The model
goes to the GPU first (`bimRender3D(V, W, H)`, except on a sheet capture or in presentation graphics,
`terrain-3d.js:379`) and the 2D canvas is cleared over it (`terrain-3d.js:381`); then the overlays, in order: terrain,
shadows, simulation, ... sketches, rooms, dimensions, text, room tags, traffic, site diagrams, legends
(`terrain-3d.js:416-550`), the annotation notes `drawNotes(ctx, V, W, H)` (`terrain-3d.js:551`;
`src/js/engine/annotation/annotation-overlay.js:92`), V363's field pins `frDraw(ctx, V, W, H)` (`terrain-3d.js:552`),
a tool's rubber band `drawSkLivePreview` (`terrain-3d.js:553`), and last the grips, the gizmo, the face mode, the north
arrow, the marquee, the zoom window and, in 3D only, the view cube (`terrain-3d.js:554-563`). Not drawn on a sheet
capture: everything under `if(!capMode)` (`terrain-3d.js:370`, `552-566`). `paint()` is called on demand, not in a loop
(it ends with `A3D.frames++`, `terrain-3d.js:567`); the hover repaints only when what is under the cursor changes
(`src/js/engine/drawing/drawing-input.js:563-568`), but every hover while a tool runs (`drawing-input.js:600`).

**Projection.** `camVecs(c)` (`src/js/engine/core/mesh-primitives.js:199-205`): `d` from the target toward the eye,
`r` and `u` the screen's right and up, `eye = target + d*dist`. `toScreen(p, V, W, H)`
(`src/js/engine/io/import-entry.js:103-115`): the point in the camera frame; flat, `k = H*1.2/max(dist, 0.5)` and
`[W/2 + xc*k, H/2 - yc*k, depth]`; in 3D, `f = H*1.2` over the depth (at least 0.5): `[W/2 + xc*f/w, H/2 - yc*f/w, w]`.
It never says a point is behind the camera (the depth is clamped). The field pins have their own copy, `frProj`, which
returns `null` behind the camera (`-zc<0.2`) (`src/js/engine/field/fr-pins.js:116-122`). The hand pointer uses
`toScreen` (`hand-input.js:75-78`). The GPU and three.js views use `bimRvCamera(V, W, H, flat, dist)`: a world matrix
from `r, u, d, eye` and `bimGlProjMatrix(W, H, flat, dist)` (`src/js/engine/render/rendered-scene.js:170-174`).

**The precedent for markers over the model: V363's pins** (`fr-pins.js`). `frDraw` projects each pinned item, skips
it off screen, draws a pin with a numbered disc on the 2D canvas, and records `{id, x, y}` in `A3D_FRPIN.hits`
(`fr-pins.js:123-145`). Taps are its own: a capture `pointerdown` listener on the canvas's parent hit-tests the
discs within 16 px and opens the item, then eats the rest of that gesture's mouse, touch and click events for 1.5 s
(`frPinWire`, `fr-pins.js:76-104`). The hit test listens to `pointerdown` only (`fr-pins.js:80`); the hand dispatches
only `mousedown`, `mousemove`, `mouseup` and `click` (`hand-input.js:62-71`), and a dispatched `MouseEvent` does not
produce a `pointerdown` (DOM behaviour, not the app's code), so a pinch does not open a pin today.

**The 3D overlay: the hands' three.js scene** (`hand-view.js:48-80`, `94-128`; part 2.1). Its own `WebGLRenderer`
with a clear background (`alpha:true`, clear colour alpha 0, `hand-view.js:55-56`), a `Scene` with a hemisphere and a
directional light (`hand-view.js:57-59`), a camera copied every frame from the view's (`hand-view.js:100-102`), and
the scene rendered every animation frame while hands are on (`V.R.render(V.scene, V.cam)`, `hand-view.js:127`;
`bimHvLoop`, `hand-view.js:129-134`). Anything added to `A3D_HV.scene` is drawn in model coordinates over the model,
follows the camera into the flat plan (the projection is `bimRvCamera`'s, flat or not), and, being on its own canvas,
is never hidden by the model (the two canvases share no depth). The hands are in that scene as two `Group`s (`V.roots`)
and the fingertip dots as two more (`V.tips`) (`hand-view.js:61-63`, `73-77`). three.js comes from `runtime/` only when
hands start (`bimRvLoad`, `hand-view.js:203`); its bundle exports `XRHandMeshModel` and the glTF loaders besides
three's own classes (`tools/three/build_three.mjs:29-37`).

**The headset mode is apart.** V274's cardboard headset mode (`src/js/engine/render/headset-view.js:14-20`) draws the
rendered view in stereo with lens correction, uses the back camera (`facingMode:'environment'`, `headset-view.js:147`),
and, while on, stops every mouse and touch event aimed at `el.cv` at the window (`bimHsBlock`, `headset-view.js:110-112`,
`171-172`), the hand's synthetic ones included. The hands' overlay is drawn once, not per eye; nothing in the hand files
refers to the headset (no use of `A3D_HT` or `A3D_HV` outside `src/js/engine/xr/`, the test hooks and the command map).

### 2.8 Phone, tablet and desktop

**The tiers.** `bimShellTier()` (`src/js/engine/assets/library-drag.js:230-236`): `'phone'` when at most 720 px wide
and portrait; `'overlay'` (a tablet, or a phone on its side) when at most 720 px wide, or at most 500 px high, or 721 to
1024 px wide and portrait; else `'desktop'`. `bimShellApplyTier()` sets `body.a3d-tier-phone` and
`body.a3d-tier-overlay` (the latter on phones too) (`library-drag.js:240-254`).

**What carries the tools on each.**

| | Desktop | Tablet or landscape phone (`overlay`) | Portrait phone (`phone`) |
|---|---|---|---|
| Ribbon | Yes | Yes (only the phone tier is refused, `src/js/engine/ui/ribbon.js:116-120`) | No ("Phones keep the dock", `ribbon.js:37`) |
| The dock (`#a3d-dock`, pinned tools) | Yes | Hidden (`src/css/shell/left-shell.css:87`) | Hidden |
| The tool palette (part 2.5) | No | Yes (`left-shell.css:86`) | Yes |
| The prompt line | In the ribbon's views row (`src/js/engine/ui/studio-bar.js:44`) | Same | No ribbon, so no prompt line |
| The command search | Ctrl+K, or the shell's Find button (`data-acad-ui="find"`, `src/js/shell/shell.js:43`) | The Find button; typing needs the on-screen keyboard | Same |

**Touch** (`src/js/engine/ui/touch-input.js`, V8): `BIM_IS_TOUCH` (`touch-input.js:37`); while a tool runs, one finger
aims 46 px above itself and places on lift (`touch-input.js:38`, `53-57`, `120-123`); a 480 ms long press is a box
select (`touch-input.js:40`, `59-67`); two fingers pinch and pan the view (`touch-input.js:69-78`, `80-116`); taps
within 8 px are clicks (`A3D_TOUCH_TAP_THRESH`, `touch-input.js:39`). Some bars raise their buttons to 36 px under
`@media(pointer:coarse)` (`src/css/workspace/engine-chrome.css:217`, `223`, `237`). The hand pointer reads touch on the
canvas as a source of its own, a second finger cancelling (`src/js/engine/xr/hand-input.js:43-49`).

**Hands on each.** The camera is always the front one at an ideal 640 by 480 (`src/js/engine/xr/hand-track.js:193`),
so the hands must be in front of the screen that shows them. The Hands panel `.a3d-hands` sits bottom right, at most
240 px wide (`engine-chrome.css:275`); V276's check measured it inside the window at 390x844, 820x1180 and 1600x900
(`tests/e2e/bim_phase276_hands_check.mjs:145-149`) and V362's at a phone width
(`tests/e2e/bim_phase362_hand_calib_check.mjs:131`). The pointer maps to the canvas's own size (`cvW()`, `cvH()`,
`hand-input.js:75-78`), whatever the screen. Recorded outside the code: 35 to 39 hand frames a second on the owner's
iPhone 13 (`docs/work-orders/v276/SPEC.md:5`), and the V276 research's device ladder from a laptop's camera to a
headset (`docs/research/research-xr-interaction.md:89-96`). Nothing in `src/js/engine/xr/` reads the tier: the hand
files behave the same on every screen.

### 2.9 Test hooks and browser suites for hands

**The hook: `window.__a3dHands`** ("the hands, fed without a camera", `src/js/engine/testing/hooks-boards.js:521-556`;
its imports at `hooks-boards.js:55-59`):

| Member | Does | Line |
|---|---|---|
| `start()` | `bimHvTestStart()`: hands on with no camera (`A3D_HT.mode='test'`), the pointer installed, three.js and the drawing, the physics, the draw loop (`src/js/engine/xr/hand-view.js:217-227`) | `hooks-boards.js:523` |
| `stop()` | HANDS off; answers `A3D_HT.on` | `:524` |
| `feed(hands, t, w, h)` | One tracker answer through the real pipeline, `bimHtFeed(hands, t, w or 640, h or 480)`; the hands' records back without `j` and `cam` | `:525` |
| `joints(side)`, `screen(side)` | The 25 joints in the model; the pointer's canvas point (`bimHiScreen`) | `:526-527` |
| `log()`, `clear()` | The pointer's last 40 events `{src, type, ...}` (`A3D_HI.log`) | `:528-529` |
| `bones(side)`, `visible(side)`, `look(side)`, `drawn()` | The drawn hand: bones loaded, shown, its look and opacities, the overlay's size | `:530-531`, `538-540`, `543` |
| `physics()`, `tip(side, i)`, `movable(on)` | The Jolt hand: world, capsules, held, falling; a capsule's place; Move by hand | `:532-535` |
| `calib()`, `calibState()`, `focal()` | `bimHtSettings()`, the calibration's state, the focal length | `:536`, `541-542` |
| `sel()`, `camera()` | The selection; the view's camera | `:544-545` |
| `tracker()`, `blank()` | MediaPipe itself from `runtime/`, started as HANDS starts it; one blank grey frame through it | `:547-554` |

**What a fed hand is.** `bimHtFeed(hands, t, w, h)` takes MediaPipe's answer, `[{hand, img: 21 [x, y] in 0 to 1, wld:
21 [x, y, z] in metres, score}]`, `t` in ms, "also the browser check's door (w, h given)"
(`src/js/engine/xr/hand-track.js:134-139`).

**The two browser checks** (Node Playwright scripts, run one by one as `node tests/e2e/<name>.mjs`; the suite runner
`tests/e2e/run_all.py` collects only `bim_phase*.py`, `run_all.py:35`):

- `tests/e2e/bim_phase276_hands_check.mjs` (155 lines): a right hand's 21 world points, fingers up, palm to the camera
  (`:25-26`); `__mk(side, cx, cy, z, pinch, flip)` makes image points from them with `focal()` (`:28-37`); `__feed(hands,
  n)` feeds n frames 33 ms apart (`:38`). To press something it aims the knuckle by iterating the hand's image centre
  until `screen('right')` lands on the target's screen point (`__aim`, `:74-86`), then pinches and opens. It checks a
  pinch gives `press, release, click` in the log and `mousedown, mouseup, click` on `#a3d-canvas` (`:88-93`), that it
  selected the wall it aimed at (`:95`), the mouse through the same pointer (`:97-101`), the physics grab, carry, fall and
  one undo step (`:103-123`), two hands scaling the view (`:125-134`), Calibrate (`:136-143`), the panel inside the
  window at three sizes (`:145-149`), Off (`:150-151`) and no page errors (`:152`).
- `tests/e2e/bim_phase362_hand_calib_check.mjs` (136 lines): a hand with curled fingers turned about its long axis
  (`__mk(deg, z, pinch, side)`, `:24-41`), 19 checks per its spec (`docs/work-orders/v362/SPEC.md:43-44`): depth and bone
  length while turning (`:51-59`), the side kept (`:63`), the four looks (`:69-78`), the fade (`:88`), consent,
  calibration, typed length, the project file, Forget (`:91-127`), a phone width (`:131`).

**Unit tests** of the pure parts: `tests/unit/hand-model.test.mjs`, 12 tests (WO-01 to WO-08: the 25 joints, One Euro,
the pinch's two thresholds, depth, the palm, capsules, the two-hand handle bar, the pointer; and four audits),
`tests/unit/hand-pose.test.mjs` 5, `tests/unit/hand-fit.test.mjs` 11, `tests/unit/hand-physics.test.mjs` 4.
Nothing tests a menu or any HTML element reached by a hand: the only event targets checked are the canvas's.

### 2.10 Undo and settings conventions

**Undo is a snapshot of the model, taken by the edit.** `UNDO_STACK`, `REDO_STACK`, `UNDO_MAX=50`
(`src/js/engine/drawing/plan-mode-sketch.js:327`). `pushUndo()` pushes `bimSnapshotState()`, the whole model as JSON
(objects, levels, grids, layers, views, sheets, site and more), and clears redo; it does nothing while `undoSuspend` or
`bimUndoHold` is set (`plan-mode-sketch.js:328-339`). `doUndo` and `doRedo` (`plan-mode-sketch.js:389`, `396`), on
Ctrl+Z and Ctrl+Y or Ctrl+Shift+Z (`src/js/engine/ui/touch-input.js:246-251`). The code that changes the model calls
`pushUndo()` just before: a dimension when it is made (`src/js/engine/annotation/dimensions.js:229`), a move
(`bimMoveSelection`, `src/js/engine/editing/drafting-modify.js:53-55`), a gizmo drag at its first movement, never on the press
(`src/js/engine/sheets/presentation-panel.js:555-560`), the physics hand's grab once for the whole carry
(`src/js/engine/xr/hand-physics.js:201`; proved by `tests/e2e/bim_phase276_hands_check.mjs:123`). Choosing a tool, a
view change and the two-hand handle bar push nothing (the handle bar moves only the camera,
`src/js/engine/xr/hand-input.js:116-122`).

**The last command repeats.** `bimRecordCmd(fn, label)` keeps `A3D.lastCmd` (`src/js/engine/drawing/drawing-input.js:340`);
every run through `__a3dRunCmd` records it (`src/js/engine/testing/hooks-commands-site.js:746-760`), as `startSketch`
does (`src/js/engine/drawing/command-ending.js:44`); Enter or Space with no tool running repeats it
(`bimRepeatLastCommand`, `drawing-input.js:341-347`; `touch-input.js:307-308`).

**Settings are per browser** (`localStorage`), each under its own key:

| Key | Holds | Where |
|---|---|---|
| `acad3dHandsV1` | The hands: focal length, Move by hand, the fitted hand, look, consent, length, projects that carry the hand | `src/js/engine/xr/hand-track.js:25-41` |
| `acad3dCmdUsage` | Each tool's use count and last use (recent, ranking) | `src/js/engine/commands/command-catalogue.js:137`, `215-225` |
| `acad3dUIPrefs` | UI panel preferences, the dock's pins per discipline among them (`dockPins`) | `src/js/engine/ui/build-ui.js:110-120`; `src/js/engine/ui/discipline-tabs.js:280-301` |
| `a3d-workspace-v1` | The workspace and each one's tabs: "Kept in this browser (not the project): a workspace is how a person works" | `src/js/engine/ui/workspaces.js:8`, `11` |
| `acad3dToolPal` | The tool palette's place per tier, folded or not | `src/js/engine/ui/tool-palette.js:33` |
| `a3dHubWinners` | Which app runs a capability, when the person chose (`hubChoose`; nothing in the UI calls it today) | `src/js/engine/hub/hub.js:24`, `90-102` |
| `acad3dHeadsetV1` | The cardboard viewer's settings | `src/js/engine/render/headset-view.js:21` |

**Per project, one exception.** The project file carries the model (`bimProjectRecord()`), the boards' and field
photos, the sister apps' documents (`src/js/engine/io/project-file.js:22-33`) and, only when the person ticked "Save my
hand with this project", the fitted hand (`env.hand`, `project-file.js:30-31`; `bimHcForFile`, `bimHcProject`,
`src/js/engine/xr/hand-calib.js:110-135`). Opened on a browser with no hand of its own, the project's hand is used
(`project-file.js:82`; `tests/e2e/bim_phase362_hand_calib_check.mjs:127`). No tool, menu or ring preference is kept in
the project.

## 3. Gaps: what the ring needs that does not exist

Each gap is stated against what part 2 found; none is a design choice.

1. **No gesture opens anything.** The code recognises a pinch and a palm toward the user, nothing else
   (`hand-track.js:170-175`; `hand-model.js:66-111`). There is no gesture state, dwell or hold timer. The palm toward
   the user, the V276 research's hand-menu pose, today only turns the pinch off for that hand (`hand-track.js:175`), so
   a ring opened by it cannot be chosen from by that hand's own pinch.
2. **No hand path to anything but the canvas.** The pointer dispatches only to `el.cv`, as a left button with no
   modifiers (`hand-input.js:53-60`); no code finds what is under the hand. A ring drawn anywhere (HTML, the 2D canvas
   or the three.js overlay) has to read the hand itself, not wait for a mouse event. The way in exists:
   `bimHtListen(fn, first)` (`hand-track.js:186`), as the physics does to keep a grab from also being a click
   (`hand-physics.js:145`). Nothing yet tells the pointer to leave a hand alone while a ring has it, as it does for a
   held element (`hand-input.js:92`). `bimHiListen` exists but is not exported and has no subscriber
   (`hand-input.js:23`, `124`).
3. **Nothing is drawn where the pointer is.** The cursor is the index knuckle (`hand-input.js:72-78`), but no mark is
   drawn there; the `'tips'` look marks the fingertips (`hand-view.js:73-77`). The hover only lights gizmo handles and
   faces (`drawing-input.js:569-584`).
4. **No icon reaches three.js.** The overlay scene is ready to hold a ring (`hand-view.js:48-80`, `127`), but nothing
   in it draws text or a picture. The icons are SVG strings in `currentColor` made for HTML (`touch-input.js:374-376`);
   no code turns one into a texture. three.js's `CanvasTexture` is used once, for the rendered view's map atlas
   (`src/js/engine/render/rendered-core.js:199`).
5. **Icons cover the ribbon only.** 148 of 150 ribbon actions have one (`v:walk` is lost to a key mismatch,
   `discipline-tabs.js:160` against `touch-input.js:486`; `m:exportdwg` has none); 190 typed commands and all 986
   sister-app tools have none (part 2.4).
6. **No list of tools a hand can finish.** Of the catalogue's 1,318 entries, 986 run only inside a sister app's frame
   (`craft-search.js:56-61`), 27 typed commands and 25 ribbon actions hand off to another app, the building ones to BimCraft's frame
   (`hub.js:160-180`), where the hand cannot act; about 30 open a dialog (part 2.6). The nearest curated sets are
   the tool palette's 10 (`tool-palette.js:35-50`, phone and tablet only), the dock's pins, at most 12 a discipline
   (`discipline-tabs.js:275-301`), and the recent list (`bimCmdRecent`, `command-catalogue.js:261-267`). Three of the
   palette's own tools, Wall, Door and Window, are BimCraft hand-offs (`manifests.js:20-44`, `237-241`).
7. **No hand way to end or steer a tool.** Finish, close, arc, line, undo a point, cancel and repeat are keys
   (`touch-input.js:207-251`, `281`, `307-308`; `BIM_SKETCH_KEYS`, `drawing-input.js:254-271`). The functions behind
   them exist: `bimFinishCurrent` (exported), `bimCloseCurrent`, `bimUndoLastPoint`, `bimSetArcMode`, `bimEndSketch`,
   and the prompt's own option list `bimPromptOpts` (`drawing-input.js:159`, `166-185`, `236`, `280-287`;
   `command-ending.js:26-39`). Typed lengths, coordinates and every dialog stay keyboard or touch.
8. **The 3D view does not stay 3D.** `bimEnterDraftingMode()` turns the view to the flat plan
   (`plan-mode-sketch.js:470-475`) and is called in 33 places in 17 files: the sketch, dimension, text and modify tools
   among them (`command-ending.js:43`, `dimensions.js:220`, `dimensions.js:242`, `drafting-modify.js:35`); the section
   tool does the same itself (`section-tool.js:157-158`). The hands follow (`hand-view.js:100-102`; `toScreen`'s flat
   branch, `import-entry.js:108-111`), so a ring anchored to the hand still has a place, but "in the 3D view" lasts
   only until a drawing tool is chosen.
9. **No test hook for a menu.** `window.__a3dHands` can start hands without a camera, feed frames and read the
   pointer's point and log (`hooks-boards.js:521-556`); nothing exposes a menu's state, its items or where they are on
   the screen, and the browser checks aim only at model elements (`bim_phase276_hands_check.mjs:74-86`).
10. **No setting for it.** The hand settings are one `localStorage` object with a writer per key (`bimHtSetting`,
    `hand-track.js:35-41`); nothing about a ring is in it. Per-project storage is the hand profile alone, by choice
    (`project-file.js:30-31`).
11. **Two places the hand does not reach at all.** The headset mode stops the hand's events at the window and draws in
    stereo while the hands' overlay is mono (`headset-view.js:110-112`, `171-172`); listeners that hit-test on
    `pointerdown` only, such as the field pins (`fr-pins.js:80`), never see a hand.

## 4. Files the build would touch

Where each gap would be closed, by what the files hold today; no code here, and the owner's decisions come first.

| File | Why it would change |
|---|---|
| `src/js/engine/xr/hand-ring.js` (new) | The ring itself: its items, their places around the hand in model coordinates, which item the hand is on, the choice. Pure parts (layout, hit, the opening gesture's test) kept free of the page for unit tests, as `hand-model.js` is |
| `src/index.html` | The new file's `<!-- @include -->` line, after `hand-input.js` and before `hand-view.js` (today's order, `src/index.html:248-259`); then `npm run modules` |
| `src/js/engine/xr/hand-model.js` | A pure test for the opening pose if it is built from the joints like `bimHdPalmFacing` (`hand-model.js:80-111`) |
| `src/js/engine/xr/hand-track.js` | Nothing required: the ring listens with `bimHtListen(fn, true)` (`hand-track.js:186`) and keeps its settings through `bimHtSetting` (`hand-track.js:35-41`); only new setting keys' defaults if `bimHtSettings` is to answer them (`hand-track.js:25-34`) |
| `src/js/engine/xr/hand-input.js` | Leave a hand alone while the ring has it, beside the held-element check (`hand-input.js:92`) |
| `src/js/engine/xr/hand-view.js` | Draw the ring and the pointed item in `A3D_HV.scene` (`hand-view.js:57`, `127`); a control for it in the Hands panel (`hand-view.js:136-187`) |
| `src/js/engine/xr/hand-physics.js` | Only if the ring's gesture must not start a grab: the physics listens first (`hand-physics.js:145`) |
| `src/js/engine/commands/command-catalogue.js` | The items' source and runner: `bimCmdCatalog`, `bimCmdOff`, `bimCmdRun`, `bimCmdRecent` (`command-catalogue.js:147-167`, `227-232`, `261-281`) |
| `src/js/engine/ui/discipline-tabs.js` | `a3drIcon`'s `v:` lookup, which misses `'v:walk'` (`discipline-tabs.js:160`); the dock's pins as favourites (`discipline-tabs.js:275-301`) |
| `src/js/engine/ui/touch-input.js` | `A3DR_ICONS` (`touch-input.js:377-528`), for any icon the chosen items lack (`exportdwg` has none) |
| `src/js/engine/ui/tool-palette.js` | Only if the palette's ten become the ring's default set: `BIM_TPAL_TOOLS` is file-private today (`tool-palette.js:35-50`) |
| `src/js/engine/drawing/drawing-input.js` | Read, not changed: `bimFinishCurrent`, `bimCloseCurrent`, `bimUndoLastPoint`, `bimPromptOpts` for finish, close and undo items (`drawing-input.js:159-185`, `280-287`); a file that uses them gets their exports from `npm run modules` |
| `src/js/engine/testing/hooks-boards.js` | New `window.__a3dHands` members: the ring's state, its items and their screen points, so a check can aim at one (`hooks-boards.js:521-556`) |
| `src/css/workspace/engine-chrome.css` | The Hands panel's new control, beside `.a3d-hands` (`engine-chrome.css:275-279`) |
| `tests/unit/hand-ring.test.mjs` (new) | The pure parts, through `tests/unit/helpers/engine.mjs`, as `tests/unit/hand-model.test.mjs` does |
| `tests/e2e/bim_phase370_tool_ring_check.mjs` (new) | A Node Playwright check fed by `__a3dHands.feed`, built on V276's synthetic hand and aiming (`bim_phase276_hands_check.mjs:23-39`, `74-86`); run with `node`, since `run_all.py` collects only `*.py` |
| `canvas_v10.html` | Rebuilt by `python3 tools/build_app.py`, never edited |

Sizes against the 400-line guideline (counted today): `hand-input.js` 124, `hand-model.js` 183, `hand-view.js` 228,
`hand-physics.js` 232, `hand-track.js` 241, `command-catalogue.js` 305, `discipline-tabs.js` 336; already over it:
`tool-palette.js` 502, `touch-input.js` 531 (its icon table alone would change), `hooks-boards.js` 556 and
`drawing-input.js` 922 (read only). A new `hand-ring.js` keeps the ring's weight out of the files already over.
