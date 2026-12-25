# V363 reader's note: the live model and FEM results on an iPad in the field

Part of `docs/research/research-field-report.md` (V363). Written 2026-12-14 by a research reader, per
`docs/research/research-protocol.md`. Levels: P primary, S secondary, U unverified (planning only, "to confirm").
Experiments: `docs/research/experiments/field-report/` (scripts and their raw output, kept as data, never a suite).
Nothing in `src/` was edited.

## 1. Abstract

**Question.** What can "a live, interactive model and FEM view" honestly mean on an iPad on site, with the app's
vendored BimCraft 0.13 frame analysis and three.js, and what must the view do so that a non-analyst reads it right
and a pin put on it survives the next model?
**Answer.** BimCraft's frame solver is DOM-free and loads standalone in Node; measured here it solves a three-span
girder line or a five-storey 3x3-bay frame, all cases and combinations, in 7 to 8 ms (median), and a 10-storey 5x5
frame in about 125 ms; drawing the results' geometry costs about as much again. So **re-solving on an edit is
realistic for bridge-girder and small-building frames**, but not for every option: the second-order run of the
five-storey frame took 2.6 s here, and solves run on the main thread (`analysis-bim.js:523`), so a large model
would freeze the view. iPadOS Safari has WebGL2 (Safari 15) and WebGPU (Safari 26), pointer events with
`pointerType 'pen'`, a canvas area cap of 8192 x 8192 on iOS-family builds of WebKit (raised from 4096 x 4096 in
2024: the much-quoted "16.7 megapixel" limit is out of date), no WebXR at all (so no `immersive-ar`), but
`getUserMedia` and device orientation behind a permission. BimCraft's two result ramps are not colour-blind-safe at
the point that matters (the green "fine" and the red "over 1.0" utilisation lose three quarters of their colour
difference under simulated deuteranopia), so results on site need a second channel (the number, a mark) beside
colour. Neither BCF nor xeokit nor That Open stores a pin relative to an element: they store a world point (BCF has
no pin at all, only a camera, components, lines and bitmaps). **Recommendation:** "live" = stored results by default,
re-solve on an edit for frames under a size threshold, in a worker; pins as `{ IfcGuid, local offset in the
element's placement, world point as fallback }`, exported to BCF as the component plus a short line or bitmap at the
point; a results legend that always shows the case, the units, the deflection factor and the utilisation numbers.

## 2. The question and the hypotheses (written before the findings), and their outcome

- **H4 (from the phase note)** A live re-solve on site is fast enough on an iPad (under 1 s for a bridge span or a
  small building's frame). *Held* for first-order analysis (8 ms here; even at a 2x slower iPad, under 20 ms).
  *Failed* for the five-storey frame's second-order run (2.6 s here). Section 4.1.
- **H5 (from the phase note)** A pin tied to an element id and a local offset survives a model change; a world point
  does not. *Partly tested*: the app's frame link keys by IFC GlobalId (`analysis-bim.js:12,269`), which is stable
  across re-export by IFC's own rule, while BimCraft's view keys elements by express id, which is not
  (`analysis-bim-ui.js:83`). No prior art found that does element-relative pins; this is our design, not practice.
  Section 4.4.
- **L1** iPadOS Safari can run the app's WebGL2 view and could use WebGPU. *Held* (BCD: WebGL2 Safari 15, WebGPU
  Safari 26; WebKit blog). Section 4.2.
- **L2** The "16.7 megapixel canvas" cap applies to current iPadOS. *Failed*: WebKit's source today caps iOS-family
  canvases at 8192 x 8192 = 67.1 MP; the change landed March 2024 (WebKit bug 271002), shipping in iOS 18 per one
  third-party test (S). Section 4.2.
- **L3** iPad Safari offers WebXR `immersive-ar`. *Failed, as expected*: BCD has `XRSystem` and `XRSession`
  `version_added: false` for Safari and Safari on iOS. Section 4.2.
- **L4** BimCraft's result colours can be read by a colour-blind site engineer. *Failed* at the key threshold
  (measured, section 6.2).
- **L5** A published, measured triangle and draw-call budget for an iPad at 60 fps exists. *Failed*: none found
  (search log); only anecdotes and vendor claims. Section 4.5.

## 3. Method

### 3.1 Sources by kind

- **Code read as text (P):** BimCraft 0.13 frame folder and viewer (`runtime/bimcraft-app/0.13.0/assets/apps/
  bimcraft/0.13/`), xeokit-sdk master (touch handler, annotations), That Open `engine_components` main (Marker),
  WebKit main (`CanvasBase.cpp`, `WebGLRenderingContextBase.cpp`, HEAD 5411430db060 on 2026-12-14),
  colorspacious `cvd.py` (Machado 2009 matrices), buildingSMART BCF-XML `release_3_0` and `release_2_1` schemas.
- **Data (P):** MDN browser-compat-data main (JSON for WebGL2RenderingContext, GPU, XRSystem, XRSession,
  MediaDevices, DeviceOrientationEvent, PointerEvent, Worker, OffscreenCanvas, WebAssembly.Memory).
- **Vendor documents (P for what they say):** WebKit blog (Safari 26 beta; AR Quick Look), Autodesk BIM 360 mobile
  help, Procore Model Manager help, xeokit blog (performance tips, trade-offs), matplotlib colormap guide, MDN
  WebGL best practices.
- **Bug trackers (P for the statement, S for the fact):** WebKit bugs 268816, 269777, 269937, 271002, 296943.
- **Papers:** Nuñez, Anderton and Renslow 2018 (cividis), read at PLOS ONE (P). Crameri et al. 2020 (Nature
  Communications) refused here (nature.com redirect to a login, api.crossref.org refused): not used.
- **Benchmarks:** Geekbench Browser (403 to the fetch tool; values only from a search digest: U).

### 3.2 Search log (2026-12-14)

| # | Where | Query or address | Came back | Kept / set aside |
|---|---|---|---|---|
| 1 | GitHub raw | mdn/browser-compat-data main, 10 API files | JSON | Kept: versions in 4.2 |
| 2 | GitHub raw | WebKit `Source/WebCore/html/CanvasBase.cpp`, `HTMLCanvasElement.cpp`, `WebGLRenderingContextBase.cpp` | source | Kept: 8192x8192, 16 contexts; no total-canvas-memory constant found in today's files |
| 3 | api.github.com | WebKit commit history of CanvasBase.cpp | refused (session bound to its repositories) | Set aside; date taken from bug 271002 instead |
| 4 | web search | "WebKit iOS canvas maximum area 8192 * 8192 increased from 4096 * 4096" | bug 271002, mailing lists, lionpuro blog | Kept (S for the shipping version) |
| 5 | WebKit blog | Safari 26 beta post (16993) | WebGPU on iOS, iPadOS, macOS, visionOS | Kept (P) |
| 6 | web search | "Total canvas memory use exceeds the maximum limit" | Apple forums, pqina, WebKit 187279, 195325 | Kept as history (S); current source has no such limit in the files read (to confirm) |
| 7 | web search + bugs.webkit.org | Pencil hover; bug 296943 | engineer: "we already dispatch hover events for Apple Pencil hover" | Kept (P for the statement) |
| 8 | GitHub raw | xeokit TouchPanRotateAndDollyHandler.js, CameraControl.js, Annotation.js, AnnotationsPlugin.js | source | Kept (P) |
| 9 | GitHub raw | ThatOpen engine_components `packages/front/src/core/Marker/index.ts` | source | Kept (P) |
| 10 | GitHub raw | BCF-XML release_3_0, release_2_1 `visinfo.xsd`, `markup.xsd` | schemas | Kept (P) |
| 11 | web search + help.autodesk.com, support.procore.com | mobile 3D viewer gestures | gesture tables | Kept (P for those apps); Dalux iPad gestures not found; Trimble Connect not searched (open) |
| 12 | web search | Geekbench 6 iPad single-core | Geekbench Browser user uploads (digest only; 403 to fetch) | U |
| 13 | web search | iPad WebGL triangles draw calls 60 fps | WebKit bugs 218949, 230749, three.js forum | Anecdotes only (S/U) |
| 14 | web search + xeokit.io | xeokit performance iPad | two xeokit posts, no device numbers | Kept for practice (resolution scaling) |
| 15 | web search + bugs.webkit.org | iPad Safari memory, jetsam; Wasm memory | bugs 268816, 269777, 269937 | Kept (engineer statements P) |
| 16 | web search | WebXR visionOS immersive-ar iPadOS | Apple forums, WWDC24 session, WebKit blog 15162 | Kept as S (engineer answer quoted on the forum) |
| 17 | web search + webkit.org | AR Quick Look rel="ar" | WebKit blog 8421 | Kept (P, iOS 12-era post) |
| 18 | PLOS ONE; nature.com; matplotlib.org | cividis; Crameri; colormap guide | PLOS and matplotlib read; nature refused | Kept / set aside |
| 19 | GitHub raw | mdn/content WebGL best practices | text | Kept (P) |
| 20 | web search | ETABS/SAP2000 P-M ratio colour bands | Scribd copies of CSI manuals only | Set aside (not read at the source; U) |

### 3.3 Experiments

- `frame-solve-timing.mjs` (+ `.out.txt`): BimCraft 0.13's `solveFrame`, `resultGeometry` and `memberExtremes`
  imported unchanged from the vendored folder into Node v22.23.5, x64, one core of an Intel Xeon @ 2.30 GHz (cpu
  family 6, model 173), timed with `performance.now()`, 7 runs (3 for the largest, 5 for second order).
- `ramp-cvd.mjs` (+ `.out.txt`): BimCraft's `RAMP` (diagrams) and `utilRamp` (utilisation) evaluated; CIELAB L* and
  CIE76 dE*ab for normal vision and simulated deuteranopia (Machado et al. 2009, severity 100).
- Not run: anything on an iPad (none here). Every iPad number below is either a source's or a scaled estimate.

### 3.4 Independent check

Left to the phase's `second-reader.md`. The facts this note puts forward for code are listed in section 10 with the
source each must be re-read in.

## 4. Findings, by topic

### 4.1 What "live FEM" can mean here, and what BimCraft's frame code does

**The solver (P, high).** `frame/frame-solve.js` is linear static analysis of a 3D frame by the direct stiffness
method, "DOM-free; imports only frame-model.js" (`frame-solve.js:3`; it also imports `plate-solve.js`, line 41,
for plates and rigid floors). 12-dof Euler-Bernoulli members, end releases by static condensation, loads along a
member by 4-point Gauss quadrature, nodes renumbered by reverse Cuthill-McKee and K factorised once by banded
Cholesky for every load set (`frame-solve.js:9-19`). A vanishing pivot names the mechanism (line 20). Second order
(K + K_G(N), members subdivided) is in `solveFrame(model, { secondOrder })` (lines 535-563). Units mm, N, MPa
(`frame-model.js:11`). The analysis model is one plain-data shape (`frame-model.js:13-34`), cleaned from untrusted
input by `cleanFrame` (line 72).

**Where it runs (P, high).** The BIM side builds the frame from IFC elements and solves synchronously:
`return { frame, sol: solveFrame(frame.model) }` (`analysis-bim.js:523`, and `analysis-bim-ui.js:104`); the panel
re-solves second order the same way (`frame/frame-panel.js:196`). No worker. So a slow solve freezes the page.

**How results are drawn (P, high).** `frame/frame-draw.js` returns plain geometry (`resultGeometry`, line 28):
- deflected shape: displacements times a scale; automatic scale = the largest displacement drawn as 1.5 % of the
  model's size (`frame-draw.js:9,44`); one colour (`DEFL`, line 26);
- N, Vy, Vz, T, My, Mz diagrams: drawn square to the member, the largest as 8 % of the model's size (line 59), on the
  tension side for moments (line 63), filled at 45 % opacity and outlined (`analysis-bim-ui.js:62-70`), coloured by
  |value|/max through `RAMP` (blue, green, ochre, red; lines 20-24), each member's largest value labelled in kN or
  kNm (lines 76-80);
- the panel offers deflection scales auto, 1, 10, 50, 100, 500 and says the scale used (`frame-panel.js:682,686`);
- utilisation: `utilRamp(u)` (`frame-design.js:371-379`): blue at 0, green at 0.5, ochre at 0.85, orange at 1.0, a
  distinct red above 1.0001, grey when unknown; the panel colours members by it (`frame-panel.js:605`).
- results are drawn with `depthTest: false` over the model (`analysis-bim-ui.js:63,71`), so diagrams show through
  walls: good for reading, but labels can pile up.

**Element picking (P, high).** BimCraft's viewer (`viewer3d.js`) uses three.js's `Raycaster` (`hitAt`, line 976) and
OrbitControls; touch: one finger orbits, two pinch and pan, a tap picks with 10 px of slack for a finger and 4 px
for a mouse, a gesture that ever had two fingers never picks, and a 500 ms long press toggles the element in the
selection (`viewer3d.js:887-915`). The analysis members map back to IFC elements by GlobalId
(`analysis-bim.js:12,269`).

**Two meanings of "live".**
1. *Stored results viewed live*: the solution already computed (at the office or on site) is drawn; the person
   orbits, picks a member and reads its extremes (`memberExtremes`, `frame-solve.js:663`). Always possible.
2. *Re-solve on an edit*: a support or a load changed on site (a temporary prop, a stockpile, a crane outrigger),
   the frame solved again and redrawn. Measured below; feasible for first order on frames of the size a field check
   meets, if moved off the main thread.

**Measured (P for this machine, high; section 6.1 has the raw numbers).** Median, all cases and combinations:
three-span girder (30-40-30 m, 100 members) 7.4 ms; the same at 0.25 m elements (400 members) 10.4 ms; five-storey
3x3 bays (200 members, 480 dofs) 7.7 ms; ten-storey 5x5 (960 members) 127 ms; twenty-storey 6x6 (2660 members,
5880 dofs) 593 ms. One case only (the "I changed one load" path): five-storey 5.4 ms, ten-storey 99 ms. Building
the results' geometry (diagram or deflected shape) took 20 to 30 ms for the small frames and 100 to 260 ms for the
large ones. Second order: girder 38 ms, five-storey **2.58 s**.

**Scale to an iPad (U, medium for the direction, low for the factor).** No iPad here. A search digest of user
uploads to Geekbench Browser gives Geekbench 6 single-core about 2550-2600 for the iPad (A16) and 2068 for an iPad
10th generation (A14), HTML5 Browser subtest 2655-2667 and 1767 (U: the pages refused the fetch tool). This
container's processor has no score read at a source (U). The engineering assumption for planning: a current iPad's
single-thread JavaScript is no slower than this container, and an older iPad (A12/A13 class) may be up to 2x slower.
At 2x, the first-order cases above stay under 260 ms for the ten-storey frame and under 20 ms for the girder and
the five-storey frame; second order of the five-storey frame would be about 5 s. To confirm on a real iPad with the
same script (it runs in a page as well: it imports only ES modules).

### 4.2 iPad Safari: what the platform allows

| Feature | Safari on iOS/iPadOS | Level, source |
|---|---|---|
| WebGL2 | 15 | P, BCD `api/WebGL2RenderingContext.json` (`safari_ios: mirror` of Safari 15) |
| WebGPU | 26, "shipping ... for macOS, iOS, iPadOS, and visionOS" | P, BCD `api/GPU.json`; WebKit blog 16993 |
| WebXR (`XRSystem`, `XRSession`) | not supported (`version_added: false`) | P, BCD; S, Apple engineer's answer quoted on developer forum 743655 ("immersive-ar" not supported on visionOS or iOS) |
| getUserMedia | 11 | P, BCD `api/MediaDevices.json` |
| DeviceOrientationEvent / `requestPermission()` | 4.2 / 14.5 per BCD | P, BCD `api/DeviceOrientationEvent.json` (the permission call is iOS-only) |
| Pointer events, `pressure`, `pointerType` | 13 | P, BCD `api/PointerEvent.json` |
| `altitudeAngle`, `getCoalescedEvents` | 18.2 | P, BCD |
| Apple Pencil as `pen`; hover | `pen` pointer events (WebKit bug 193945 fixed); "we already dispatch hover events for Apple Pencil hover" (WebKit engineer, 2025-09-02, bug 296943) | P for the statements; hover hardware is the M2 iPad Pro and later Pencil-hover iPads (S, press coverage of iPadOS 16.4) |
| Workers | 5 | P, BCD |
| OffscreenCanvas / WebGL2 in it | 16.4 / 17 | P, BCD |
| WebAssembly.Memory | 11 | P, BCD |

**Canvas size (P, high).** WebKit's `CanvasBase::maxCanvasArea()` returns `8192 * 8192` for `PLATFORM(IOS_FAMILY)`
and `16384 * 16384` otherwise; an over-size canvas fails `validateArea()` with the console warning "Canvas area
exceeds the maximum limit" (WebKit main, `Source/WebCore/html/CanvasBase.cpp`, read 2026-12-14). The 4096 x 4096
(16.7 MP) cap was raised by bug 271002 "[iOS] Increase the limit on the canvas size to 8192x8192" (March 2024);
a third-party test saw 4096 x 4096 on iOS 17.7.2 and 8192 x 8192 on iOS 18.0 (S). **Counter-evidence to the brief:**
the 16.7 MP figure applies only to iPadOS 17 and earlier. A full-screen iPad view at devicePixelRatio 2 is about
4 to 6 MP (an 11-inch 2388 x 1668 = 4.0 MP; U for the newest panels), far under either cap; the caps matter for
high-resolution snapshots and sheet exports.

**WebGL contexts (P, high).** WebKit keeps at most 16 active WebGL contexts on the main thread and 4 in workers; the
oldest is recycled (lost) when a 17th is made (`WebGLRenderingContextBase.cpp:200-201,344-350`). Relevant because
the app, BimCraft's frame and a results view each may own a canvas.

**Total canvas memory (S, medium).** Older Safari (iOS 12 to 15) warned "Total canvas memory use exceeds the maximum
limit" at 224 to 448 MB, by developer reports (Apple forum 112218, pqina, WebKit 187279). No such limit was found in
the current WebKit files read (U that it is gone; to confirm).

**Tab memory (P for the statement, medium).** A WebKit engineer, 2024-03-13: "On iPhones, for most devices, the limit
is 1.5GB"; "On iPad, the WebContent process has a higher memory limit, which differs by device"; "Currently the
Gigacage supports 2GB of allocations on iOS" (bug 268816, comment 10); the Gigacage was later increased for Wasm
(bug 268816 comment 15; bug 269937 comment 8, 2024-05-15). Earlier, only about 300 MB was reliably available to
Wasm pages on 4 GB devices (bug 269777, iOS 17). A killed page reloads, and repeated kills show Safari's "A problem
repeatedly occurred" (S, forum and bug reports). WebGL memory may be charged to the GPU process instead (S).
**Planning rule (U):** keep a field session under about 1 GB in total; the app's Pyodide, OpenCASCADE and BimCraft
runtimes must not all load at once on an iPad.

**Camera overlay without WebXR (P/S, medium).** What remains: `getUserMedia` video behind a transparent WebGL canvas,
the camera pose from `deviceorientation` after `DeviceOrientationEvent.requestPermission()` (iOS needs a user gesture
for it; P for the method's existence from BCD, S for the gesture rule). No world tracking: the overlay drifts and
must be aligned by hand to two or three known points. Apple's own path is AR Quick Look: a link with `rel="ar"` to a
USDZ file opens the system's AR viewer and returns to the page on exit (WebKit blog 8421, P, iOS 12-era: to confirm
on iPadOS 26); it shows a static model, not live results, and the app has no USDZ writer of its own in `src/`
(BimCraft has a `usd/` folder: not read here).

### 4.3 Gestures: how professional viewers map them

| Viewer | One finger | Two fingers | Pinch | Tap / double tap / long press | Level |
|---|---|---|---|---|---|
| Autodesk BIM 360 (mobile) | orbit | pan | zoom | tap: action menu; double tap: select and zoom to; three-finger swipe: undo/redo | P, help page read |
| Autodesk Build (new viewer) | "zoom, pan, look around and rotate gestures", listed in the app's Settings | | | | S, search digest of help page; table not read |
| Procore Model Manager | orbit | pan (horizontal and vertical) | zoom | joysticks for walk | P, help page read (says it follows the Android steps) |
| Fieldwire | orbit | pan | | | S, search digest |
| xeokit | orbit (`rotateDeltaY` from x drag, `rotateDeltaX` at 1.5x from y drag; pans in plan view) | pan from the midpoint, only when the pinch change is under 1 | dolly from finger distance, `touchDollyRate` 0.2 | long tap 600 ms within 5 px; double pick flies to | P, `TouchPanRotateAndDollyHandler.js:153-241`, `CameraControl.js:720-762` |
| BimCraft (vendored) | orbit (OrbitControls) | pinch and pan | zoom | tap picks (10 px slack); long press 500 ms toggles selection | P, `viewer3d.js:887-915` |

**Finding (high):** one finger orbits, two fingers pan, pinch zooms is the common mapping, and BimCraft already does
it. Nothing found that orbits with two fingers. The Pencil (`pointerType 'pen'`) is free for placing pins and
marking up without fighting the orbit finger: a pen tap = place a pin, a finger = navigate (design, U).

### 4.4 Pins in 3D

**Picking a point (P, high).** BimCraft's `hitAt(clientX, clientY)` returns the hit element (`viewer3d.js:976`);
three.js's `Raycaster` returns the point, the face and its normal. xeokit's `Annotation.setFromPickResult` needs the
pick's `worldPos` and `worldNormal` and offsets the marker along the normal by `surfaceOffset` (default 0.3) so it
does not sink into the surface at a distance (`Annotation.js:300-315`; `AnnotationsPlugin.js:350-362`).

**What prior art stores (P, high).**
- xeokit: an annotation has an optional `entity` and a **world** `worldPos` (`AnnotationsPlugin.js:93-98`); the
  entity is a reference, the position is not relative to it.
- That Open: `Marker.create(world, element, point, isStatic)` copies a world `THREE.Vector3`; markers are clustered
  by screen distance (`Marker/index.ts:168-195`; its own TODO says the clustering is O(n^2), line 5). The vendored
  `bim-thatopen.min.js` 3.6.1 carries `CSS2DObject`, the label class markers use (P, grep).
- BCF 3.0 and 2.1 (`visinfo.xsd`): a viewpoint holds a perspective or orthogonal camera (`CameraViewPoint`,
  direction, up, `FieldOfView` or `ViewToWorldScale`, `AspectRatio`), `Components` (`Selection`, `Visibility`,
  `Coloring`, each by 22-character `IfcGuid`, optional `OriginatingSystem` and `AuthoringToolId`),
  `ClippingPlanes`, `Lines` (start, end points) and `Bitmaps` (an image placed at a `Location` with normal, up and
  height). **There is no pin point** (P, schema read). BimCraft's `bcf.js` already reads and writes the camera,
  selection and visibility (`bcf.js:4-15,163-236`).
**Counter-evidence to H5's premise:** no tool read stores a pin relative to an element; they store world points and
rely on the model not moving. The element-relative pin is our own design (U until built and tested).
**Recommendation (medium):** store `{ ifcGuid, local: [x,y,z] in the element's placement frame, world: [x,y,z]
fallback, normal, modelRevision }`; when the element is gone, fall back to the world point and flag the pin
"element missing"; when it moved, recompute from `local`. Export to BCF as the `Selection` component plus a short
`Line` (pin point to pin point plus normal times a small length) or a small `Bitmap` at the point, so other BCF
tools at least show where; say in the note that this is a convention, not a BCF field. Key by GlobalId, never by
express id (BimCraft's view keys are express ids, `analysis-bim-ui.js:83`).

### 4.5 Performance budget on an iPad

**No measured, published budget was found** (search log 13, 14): only anecdotes (an instanced three.js demo at
18 fps on an iPad Air 2020, WebKit bug 218949; point sprites slow on an iPad Pro in Safari 15, bug 230749; S) and
vendor claims without numbers (xeokit). Practice that is documented (P for the advice, medium): batch draw calls
(MDN WebGL best practices, "Batch draw calls"); request a stencil buffer only if used, since on Apple GPUs a
depth-stencil format can cost more memory (same page); render at a lower resolution while the camera moves (xeokit:
a 0.5 factor renders 75 % fewer pixels; default 0.6; restore after 0.5 s). BimCraft already merges each batch into
one mesh (`viewer3d.js:4`), caps the pixel ratio at 2 (line 78), and asks for `antialias`,
`preserveDrawingBuffer` and `stencil` (line 69); the last two have a cost on tile-based mobile GPUs (MDN, on
invalidating attachments; S for the size of the cost). **Planning numbers (U, to measure on a real iPad):** keep the
results overlay small beside the model: the measured results geometry is 3,200 to 6,400 triangles for the girder and
five-storey frame, 30,700 for ten storeys and 85,100 for twenty (section 6.1), drawn as 2 draw calls (one mesh, one
line set). The model itself is the budget question; measure `renderer.info` (calls, triangles) and frame time on
the owner's iPad with a real bridge model before setting a limit.

## 5. The alternatives compared

Criteria (stated first): works offline on an iPad; honest about what was analysed; responsive (a touch never waits
over about 100 ms for the view); fits the app's contract (ES5 host code, vendored libraries, no server).

| Option | Offline | Honest | Responsive | Contract | Verdict |
|---|---|---|---|---|---|
| A. Stored results only (the office solves, the iPad views) | yes | yes, says when and with what | yes | yes | Baseline; always available |
| B. Re-solve on the main thread, as BimCraft does now | yes | yes | no for large frames (ten storeys 127 ms + 120 ms drawing; second order seconds) | yes | Not for the field as is |
| C. Re-solve in a Web Worker, first order by default, second order on request with progress | yes | yes, flags "site edit, not checked" | yes (the view keeps orbiting) | needs the solver loadable in a worker; it is DOM-free ES modules (P), so likely; BimCraft is vendored and not edited, so the host would import it from the runtime folder (to confirm) | **Recommended** |
| D. Remote solve on a server | no | yes | depends on the network | breaks "no server" | Rejected |

What would change it: if the field use is only bridge girders and small frames, B is already fast enough and C can
wait; if second order is expected on site, C with a progress bar is required.

## 6. The experiments

### 6.1 Frame solve timing (`frame-solve-timing.mjs`, output `frame-solve-timing.out.txt`)

Environment: Node v22.23.5, x64, Intel Xeon @ 2.30 GHz (one thread), 2026-12-14. Models: steel S355 (E 200 GPa);
building: 6 m bays, 3.5 m storeys, W460-class beams with 20 N/mm dead and 10 N/mm live UDL, W310-class columns,
fixed bases, 15 kN per node lateral at one face, two combinations; girder: 30-40-30 m, one pinned and three roller
supports, 30 N/mm, a 325 kN point load, one combination. Times in ms.

| Model | Members | DOFs | Band | Sets | Solve median (first run) | Deflected geom | Moment geom | Extremes, all members | Moment tris |
|---|---|---|---|---|---|---|---|---|---|
| Girder, 1 m elements | 100 | 593 | 11 | 3 | 7.4 (22.7) | 29.5 | 21.8 | 20.8 | 3,200 |
| Girder, 0.25 m elements | 400 | 2,393 | 11 | 3 | 10.4 (55.3) | 50.0 | 45.8 | 69.1 | 12,800 |
| 5 storeys, 3x3 bays | 200 | 480 | 101 | 5 | 7.7 (21.8) | 19.0 | 23.1 | 37.7 | 6,400 |
| 10 storeys, 5x5 bays | 960 | 2,160 | 245 | 5 | 127.3 (115.1) | 100.0 | 123.2 | 173.0 | 30,720 |
| 20 storeys, 6x6 bays | 2,660 | 5,880 | 341 | 5 | 592.7 (583.3) | 192.8 | 263.5 | 445.0 | 85,120 |

One case re-solved after one load edit: 5 storeys 5.4 ms, 10 storeys 98.9 ms. Second order: girder 38 ms,
5 storeys 2,584 ms. Sanity: the girder's largest combined deflection 58 mm against about 117 mm for a simply
supported 40 m span under the same load (the continuity roughly halves it: plausible); BimCraft's own test suite
checks the solver against textbook cases (`frame-solve.js:4-5`, not run here). The first run includes JIT warm-up:
on site, the first solve after opening is the slow one. Run-to-run spread about 20 % (two full runs).

### 6.2 Result colours under deuteranopia (`ramp-cvd.mjs`, output `ramp-cvd.out.txt`)

| Pair | dE*ab normal | dE*ab deuteranopia |
|---|---|---|
| utilisation 0.5 (green) vs 1.05 (red, failing) | 121.8 | **30.7** |
| utilisation 0.85 vs 1.0 | 54.9 | 16.2 |
| utilisation 1.0 vs 1.05 | 23.2 | 15.6 |
| utilisation 0 vs 1.05 | 116.4 | 113.4 |
| diagram RAMP 0.67 vs 1.0 | 55.0 | 15.1 |

L* along `RAMP`: 35.9, 38.7, 40.9, 40.6, 38.1 (flat: size is shown by hue alone, against the monotone-lightness
advice of the matplotlib guide). L* along `utilRamp`: 49.8 (0), 64.7 (0.5), 74.1 (0.85), 56.1 (1.0), 43.0 (over),
not monotone. **Reading:** "fine" and "failing" stay distinguishable for a deuteranope (dE 30.7 is well above a
just-noticeable difference) but lose three quarters of their difference, and 0.85 against 1.0 becomes faint; a
diagram's middle and top become hard to tell apart. Limits: CIE76, not CIEDE2000; one CVD type at full severity;
on an iPad screen outdoors, glare lowers contrast further (U).

## 7. Edges

- A support removed on site can make the frame a mechanism: the solver stops and names the node and direction
  (`frame-solve.js:20`); the view must say so in words, not draw nothing.
- Automatic deflection scale changes with every solve (1.5 % of model size over the largest displacement): two
  solves side by side drawn at different factors mislead; fix the factor when comparing, and always print it.
- `utilRamp` draws exactly 1.0 orange and 1.0001 red (`frame-design.js:372-374`): rounding in the label ("1.00")
  can show a red member labelled 1.00; show two decimals and the rule (">1.00 fails").
- Results drawn with `depthTest: false` show through the model; with many members the labels overlap.
- iPadOS 17 and earlier: canvas cap 4096 x 4096; older Safari: total canvas memory warnings.
- WebGPU only from Safari 26: keep WebGL2 as the path for iPads on older iPadOS.
- A 17th WebGL context recycles the oldest: an extra results canvas can blank the model.
- Camera overlay: `requestPermission()` must come from a tap; a page in a frame (BimCraft's edition is hosted in a
  frame) may need the permission granted by the top page (U, to confirm).

## 8. What the app already has

- BimCraft 0.13 frame analysis, DOM-free: `frame/frame-model.js`, `frame/frame-solve.js`, `frame/frame-draw.js`,
  `frame/frame-design.js:371` (`utilRamp`), `frame/frame-panel.js:40,173-216,605,682-686`.
- Results on the BIM view: `analysis-bim-ui.js:20,54-80`; the frame from IFC elements by GlobalId:
  `analysis-bim.js:8-35,269,523`.
- Viewer: `viewer3d.js:45,69,78,81,887-915,976` (OrbitControls, WebGL2 renderer, pixel ratio cap, touch, hit test).
- BCF 2.1 in and out with the camera: `bcf.js:4-15,163-236`.
- `pin-core.js` and `pin.js` are about *locking* an element against edits (`PIN_PSET = 'CadCraft_Pin'`), not markers:
  the field-report pin needs a different word in the interface to avoid the clash.
- The host's own render path has WebGPU code (`src/js/engine/render/webgpu.js`) and GPU compute
  (`src/js/engine/analysis/gpu-compute.js`): not read here.
- The app's colour practice: land-use hues "stepped so that any two pass the colour-blindness checks"
  (`docs/src/site.md:286`, `src/js/engine/site-analysis/land-use.js:53`); the same standard should apply to results.

## 9. Risks and threats to validity

- No iPad was available: every iPad figure is a source's, scaled, or U. One container CPU, one Node version.
- Synthetic frames: real bridge models carry more load cases (moving loads as many cases) which multiply solve time
  linearly in sets after one factorisation.
- BCD's `safari_ios: mirror` means "the same as desktop Safari's version"; WebKit's iOS builds can differ in detail.
- The WebKit source read is today's main, ahead of any shipped Safari; the shipping iOS version of the canvas change
  rests on one third-party test (S).
- Bug-tracker statements are engineers' comments, not documentation; memory limits differ by device and pressure.
- Gesture practice: two vendors read at the source, two by digest; Dalux and Trimble Connect not confirmed.

## 10. What is still open (U), and the facts for the second reader

Open: an iPad measurement of the solve and of frame rate with a real model; the iPad WebContent memory limit by
model; whether a total canvas memory limit still exists; Pencil hover on iPadOS 26 with `pointerType 'pen'` and
`pointermove` without buttons (to test on a device); `requestPermission` from inside a frame; Geekbench scores at
the source; Dalux and Trimble Connect gestures; Crameri et al. 2020 (refused here); CSI's utilisation colour bands
(only Scribd copies found).

For the second reader (each fact the code would use, and where to re-read it): WebKit `CanvasBase.cpp`
`maxCanvasArea` (8192 x 8192 iOS); `WebGLRenderingContextBase.cpp:200-201` (16 / 4 contexts); BCD versions in 4.2;
BCF `visinfo.xsd` (no pin point; Lines and Bitmaps); xeokit `Annotation.js:300-315`; BimCraft line references in
4.1 and 8; the two experiments, re-run.

## 11. The owner's decisions (to ask with the phase's other questions)

1. "Live": stored results plus a first-order re-solve on an edit in a worker (recommended), or stored results only?
2. Second order on site: allowed with a progress bar and a warning, or office only?
3. Results colours: keep BimCraft's ramps and add the numbers and a mark for over 1.0 (cheap), or a lightness-
   monotone ramp (cividis-like) for 0 to 1 plus a distinct mark above 1 (needs the host to recolour, since BimCraft
   is vendored and not edited)?
4. Pins: element-relative with a world fallback (recommended), exported to BCF as a component plus a line or bitmap?
5. Camera overlay: hand-aligned video overlay, AR Quick Look of a static USDZ, or neither in V363?

## 12. References

| # | What | Where | Read | Date | Level |
|---|---|---|---|---|---|
| R1 | BimCraft 0.13 frame solver, model, drawing, design, panel | `runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/frame/` (lines cited) | header contracts, functions cited | 2026-12-14 | P |
| R2 | BimCraft viewer, analysis link, BCF | same folder: `viewer3d.js`, `analysis-bim.js`, `analysis-bim-ui.js`, `bcf.js`, `pin-core.js` | lines cited | 2026-12-14 | P |
| R3 | MDN browser-compat-data | https://github.com/mdn/browser-compat-data (main, `api/*.json`, `webassembly/api/Memory.json`) | support blocks for safari and safari_ios | 2026-12-14 | P |
| R4 | WebKit source | https://github.com/WebKit/WebKit (main, HEAD 5411430db060): `Source/WebCore/html/CanvasBase.cpp`, `Source/WebCore/html/canvas/WebGLRenderingContextBase.cpp` | `maxCanvasArea`, `validateArea`, active contexts | 2026-12-14 | P |
| R5 | WebKit bug 271002, "[iOS] Increase the limit on the canvas size to 8192x8192" | https://bugs.webkit.org/show_bug.cgi?id=271002 | title and date via search digest and mailing-list copies | 2026-12-14 | S |
| R6 | lionpuro, "Canvas is finally usable on Safari" (BrowserStack test, iOS 17.7.2 vs 18.0) | https://lionpuro-com.pages.dev/posts/canvas-is-finally-usable-on-safari | via search digest | 2026-12-14 | S |
| R7 | WebKit blog, News from WWDC25: Safari 26 beta | https://webkit.org/blog/16993/news-from-wwdc25-web-technology-coming-this-fall-in-safari-26-beta/ | WebGPU paragraphs | 2026-12-14 | P |
| R8 | WebKit bug 268816 (iPad 8 GB offers 1.88 GB), comments 10, 15 | https://bugs.webkit.org/show_bug.cgi?id=268816 | engineer comments | 2026-12-14 | P (statement) |
| R9 | WebKit bugs 269777, 269937 (Wasm memory) | https://bugs.webkit.org/show_bug.cgi?id=269777 , =269937 | comments | 2026-12-14 | P (statement) |
| R10 | WebKit bug 296943 (Pencil Pro barrel roll), comment on hover | https://bugs.webkit.org/show_bug.cgi?id=296943 | comment 2025-09-02 | 2026-12-14 | P (statement) |
| R11 | Canvas memory reports | https://developer.apple.com/forums/thread/112218 ; https://www.pqina.nl/blog/total-canvas-memory-use-exceeds-the-maximum-limit/ ; https://bugs.webkit.org/show_bug.cgi?id=187279 | via search digest | 2026-12-14 | S |
| R12 | Apple developer forum 743655, immersive-ar in visionOS Safari | https://developer.apple.com/forums/thread/743655 | via search digest | 2026-12-14 | S |
| R13 | WebKit blog, Viewing AR assets in Safari for iOS | https://webkit.org/blog/8421/viewing-augmented-reality-assets-in-safari-for-ios/ | rel="ar", MIME type (via fetch digest) | 2026-12-14 | P (2018 post) |
| R14 | xeokit-sdk touch handler and camera control | https://github.com/xeokit/xeokit-sdk (master) `src/viewer/scene/CameraControl/lib/handlers/TouchPanRotateAndDollyHandler.js`, `CameraControl.js` | lines cited | 2026-12-14 | P |
| R15 | xeokit-sdk annotations | same repo, `src/plugins/AnnotationsPlugin/Annotation.js`, `AnnotationsPlugin.js` | lines cited | 2026-12-14 | P |
| R16 | That Open engine_components Marker | https://github.com/ThatOpen/engine_components (main) `packages/front/src/core/Marker/index.ts` | lines 1-200 | 2026-12-14 | P |
| R17 | BCF-XML schemas 3.0 and 2.1 | https://github.com/buildingSMART/BCF-XML (release_3_0, release_2_1) `Schemas/visinfo.xsd`, `markup.xsd` | whole | 2026-12-14 | P |
| R18 | Autodesk BIM 360, To Explore Models (Mobile) | https://help.autodesk.com/cloudhelp/ENU/BIM-360/files/GUID-EFF6FBF6-DDD5-45C3-910A-51E4D659CE5A.htm | gesture list | 2026-12-14 | P |
| R19 | Autodesk Docs, View Files Mobile | https://help.autodesk.com/cloudhelp/ENU/Docs-Files/files/files-on-mobile/View_Files_Mobile.html | via search digest | 2026-12-14 | S |
| R20 | Procore Model Manager iOS, joystick and touch gestures | https://v2.support.procore.com/product-manuals/model-manager-ios/joystick-and-touch-gestures-ios | gesture list | 2026-12-14 | P |
| R21 | Fieldwire BIM viewer help | https://help.fieldwire.com/hc/en-us/articles/360039590391 | via search digest | 2026-12-14 | S |
| R22 | xeokit blog, viewer performance tips (2024-06-05); performance and memory trade-offs (2026-07-30) | https://xeokit.io/blog/viewer-performance-tips ; https://xeokit.io/blog/xeokit-performance-and-memory-trade-offs | text | 2026-12-14 | P (advice) |
| R23 | MDN, WebGL best practices | https://github.com/mdn/content `files/en-us/web/api/webgl_api/webgl_best_practices/index.md` | memory, batching, depth-stencil, invalidate | 2026-12-14 | P |
| R24 | WebKit bugs 218949, 230749 (iPad WebGL performance anecdotes) | https://bugs.webkit.org/show_bug.cgi?id=218949 , =230749 | via search digest | 2026-12-14 | S |
| R25 | Nuñez, Anderton, Renslow (2018), Optimizing colormaps with consideration for color vision deficiency, PLOS ONE | https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0199239 | abstract, design method | 2026-12-14 | P |
| R26 | matplotlib, Choosing colormaps | https://matplotlib.org/stable/users/explain/colors/colormaps.html | lightness, jet, CVD | 2026-12-14 | P |
| R27 | colorspacious `cvd.py` (Machado, Oliveira, Fernandes 2009 matrices) | https://github.com/njsmith/colorspacious `colorspacious/cvd.py` | deuteranomaly, severity 100 | 2026-12-14 | P (code) / S (the paper through it) |
| R28 | Geekbench Browser iPad (A16), iPad 10th gen | https://browser.geekbench.com/v6/cpu/11564519 and others | refused (403); values from search digest | 2026-12-14 | U |
| R29 | Crameri, Shephard, Heron (2020), The misuse of colour in science communication, Nat. Commun. | https://www.nature.com/articles/s41467-019-13002-7 | refused (login redirect) | 2026-12-14 | not used |
| R30 | CSI SAP2000/ETABS steel design manuals (P-M ratio colours) | Scribd copies only | not read at the source | 2026-12-14 | U |
