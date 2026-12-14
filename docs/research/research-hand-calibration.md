# Research: the user's own hand, calibrated and fitted (V362)

Written by Claude, 2026-12-12 to 2026-12-14, for the owner's request of 2026-12-10: "improve the math behind it so
that it can recognize the hand better ... when we rotate the hand, it kind of confuses a little bit ... first we
calibrate the hand ... study that one particular user hand, restructure it, and keep the memory". The owner chose
this phase first ("As recommended, start with the hand calibration", 2026-12-10). It follows V276 (hands from the
camera, `docs/work-orders/v276/SPEC.md`) and comes before the hand tool ring and the field report, which get their
own research.

Beside this note, its readers' notes, each with its own search log and references:
`research-hand-calibration/meta.md` (Meta's published trackers), `fitting.md` (MediaPipe's outputs, fitting
methods, joint ranges, hand sizes, filtering), `practice.md` (Quest, Vision Pro, Ultraleap, WebXR, hand display,
privacy), `second-reader.md` (the independent check). Experiments: `docs/research/experiments/hand-calibration/`.

## 1. Abstract

**Question.** Why does the hand from the camera go wrong when it turns, and what would make it steady and true to
the user's own hand?

**Answer.** Two causes, both measured here.
- The hand's depth comes from the width across its knuckles in the picture (`hand-pose.js`, `bimHdToCamera`). That
  width shrinks as the hand turns side-on, so the hand is thrown away from the camera: 0.3 m at 60 degrees, about 1 m
  at 85 degrees (E1, synthetic), and up to 3 to 8 m with MediaPipe itself on a rendered hand (E3).
- Every joint coordinate is smoothed on its own (`hand-track.js`, `bimHtFeed`), so while the hand turns the bones
  stretch: up to 8 percent at 180 degrees a second and 25 percent at 360 (E2).

**Recommendation.** Learn the user's hand once and fit it every frame, as Meta's published trackers do:
- **Calibrate:** a 2-second step (an open hand, palm to the camera, turned slowly through half a turn). It learns
  the length of every bone, and the hand's real size from the calibration's known distance or from a typed hand
  length. Kept on this device only, with a "Forget my hand" button.
- **Fit every frame:**
  - the palm's turn from the calibrated palm (a closed-form rigid fit);
  - the hand's place from all 21 points at once (a 3 by 3 linear solve);
  - each finger's bend from its bones, kept within the hand's real joint ranges.
- **Smooth the fitted pose, not the points,** so bones keep their length.

On MediaPipe's own output this cuts the typical depth error from 0.2 m to 13 mm, and the worst from metres to under
0.1 m (E3).

## 2. The question and the hypotheses, with their outcomes

| # | Hypothesis (falsifiable) | Outcome | Evidence |
|---|---|---|---|
| H1 | The depth error while the hand turns comes from the knuckle-span rule, not from MediaPipe's points | **Held.** With the same MediaPipe points, the span rule gives a median 191 mm error and up to 3.3 m; a fit of all 21 points gives 37 mm (E3) | E1, E3 |
| H2 | Smoothing each coordinate on its own changes bone lengths while the hand turns | **Held.** 1.6 percent mean, 8.3 p95 at 180 deg/s; 4.6 mean, 24.8 p95 at 360 deg/s (E2) | E2 |
| H3 | MediaPipe's world points have the user's real hand size | **Failed.** Their size is a prior of the model (Google's paper: hands assumed to vary little in size) and drifts with the turn: 0.68 to 1.18 times the true size on one rendered hand (E3) | E3; fitting.md F1 |
| H4 | One camera can learn the hand's true size by itself | **Failed.** Size and distance cannot be separated from one view (UmeTrack calls it "ill-posed"; Google's paper says the same). A known distance or a typed length is needed | meta.md; fitting.md |
| H5 | A short calibration learns the hand's proportions | **Held, with a condition:** the bones' share of the hand varies 3 to 18 percent between frames as the hand turns; the median over a half-turn (about 30 frames) is within 4 percent of the whole sweep's; 5 frames facing the camera are not enough (16 percent) | E4 |
| H6 | MediaPipe's handedness is steady while a hand turns | **Held for an open hand** (61 frames, 0 to 180 degrees and back, no flip); **failed for a fist**, which drops to a wrong label at 0.52 to 0.55 and is lost from 75 to 135 degrees | E3 |
| H7 | The app's mirrored frame gives MediaPipe the user's own handedness | **Failed.** MediaPipe Tasks labels the subject's own hand in an unmirrored image; the app mirrors first, so the user's right hand is "left" | E3 (unmirrored "right", mirrored "left", every angle); fitting.md F1.4; to confirm on a phone |
| H8 | The fit is cheap enough for ES5 on a phone at 30 frames a second | **Held on operation counts:** the linear solve is about 400 multiply-adds; the rigid fit a 4 by 4 eigenvector; angles about 20 dot and cross products a bone. Not timed on a phone | fitting.md comparison |

## 3. Method

- **The app's code read:** `src/js/engine/xr/hand-model.js`, `hand-pose.js`, `hand-track.js` whole; `hand-view.js`
  (the calibration, lines 115 to 135); `hand-physics.js` (the setting it reads).
- **Three parallel readers** (the protocol's "several researchers for a broad question"), each with a search log:
  Meta's published trackers (MEgATrack, UmeTrack, the Hands 2.x posts); MediaPipe's own code and model card, fitting
  methods (Minimal-Hand, Minimal-IK, FABRIK, PnP), joint ranges, ANSUR II hand sizes, filtering; practice (Quest,
  Vision Pro, Ultraleap, WebXR Hand Input, Android XR, Snap Spectacles; hand display studies; Illinois' BIPA).
- **Four experiments run here** (part 6), scripts and raw numbers in `docs/research/experiments/hand-calibration/`.
- **The independent check:** `research-hand-calibration/second-reader.md`, a separate agent re-reading the primary
  source of every fact the code will use. Its result is in part 3.1.

### 3.1 The second reader's result

See `research-hand-calibration/second-reader.md` (2026-12-14). Every primary source was re-read.

**Confirmed:**
- MediaPipe's world points are in metres about the hand's middle.
- Tasks' handedness names the subject's own hand in an unmirrored image; release 0.10.5 swapped the labels.
- Every joint-range number (Lee and Jung Table 3).
- ANSUR II p1 to p99, recomputed from the same file.
- MEgATrack's Table 1 and its one global scale.
- The One Euro paper's line on rotation.
- WebXR's consent and joint radius.
- Apple's fade-out rule.

**Corrected, and carried into this note:**
- **MediaPipe's world-point size:** no source says it is a model prior. The model card says only that the points come
  from synthetic data fitted with GHUM. That claim is now an inference, backed by E3's measured drift (0.68 to 1.18).
- **The axes of the world points:** no source states they follow the camera; only the wording "z toward the camera"
  implies it.
- **UmeTrack:** its 0.8 to 1.2 is a comment, not a clamp. Its "first 30 frames" is the mean of the first 30 samples
  per hand, both hands pooled, set in its evaluation script, not the tracker.
- **Bullock's passage:** it is in section III.C.1.
- **WebXR:** it recommends mapping each hand to a static model as "the correct way to round".
- **Apple:** it says "use caution" with oversized hands, not a ban.

**Not checked:** MediaPipe issue 4724 and its commit history, because the GitHub API refused this session for that
repository. The 0.10.5 change was confirmed from the tagged files and the release note instead.

Nothing the code will use is left U.

## 4. Findings, by topic

### 4.1 What MediaPipe gives (fitting.md section 1)

| Finding | Level | Confidence |
|---|---|---|
| World landmarks are metres about the hand's middle, turned with the camera's view; they carry the hand's shape, not its place | P (MediaPipe's graph code, lines cited in fitting.md) | High |
| Their size is not the user's: it drifts 0.68 to 1.18 of the true size as the hand turns (E3). That it is a model prior is an inference (the model card says only GHUM-fitted synthetic data; second reader) | measured; S for the cause | High for the drift, medium for the cause |
| Handedness is a two-way classifier; in Tasks it names the subject's own hand, and a mirrored image swaps it; the convention changed in 0.10.5; flips near the frame's edge and when hands overlap (issue 3047) | P | High; the swap measured in E3 |
| The model card's accuracy is in the image only (Lite 12.02, Full 10.09 percent of palm size; people annotating 6.0); the world points were never scored | P | High |

### 4.2 What Meta publishes (meta.md)

| Finding | Level | Confidence |
|---|---|---|
| Both trackers calibrate **one scale** of a template skeleton, kept per user; no per-bone lengths | P (MEgATrack 3.6; UmeTrack 3.3, 5.3 and its code) | High |
| One scale recovers nearly all of a hand scan's benefit: mean keypoint error 38.8 mm (generic) to 15.6 (calibrated) with one camera, 15.7 with a scan (MEgATrack Table 1) | P | High; their cameras, not ours |
| UmeTrack's evaluation averages the scale over the first 30 samples per hand, both hands pooled; 0.8 to 1.2 is a comment, not a clamp; one view alone is "ill-posed" | P (paper and code lines; corrected by the second reader) | High |
| The fit holds each frame near the last (a constant-position prior); constant velocity overshoots | P (MEgATrack) | High |
| Identity is kept by tracking each hand in its own slot, not read anew each frame; a lost hand restarts | P | High |
| UmeTrack is CC BY-NC 4.0: the method may be learned, the code and weights may not be used | P (licence, issue 4) | High |

### 4.3 Fitting a fixed skeleton (fitting.md section 2)

| Finding | Level | Confidence |
|---|---|---|
| The hand's place from all visible points is a linear least-squares solve with three unknowns: for each point, f(X + Tx) - u(Z + Tz) = 0 and f(Y + Ty) - v(Z + Tz) = 0. It does not depend on the hand's turn | P (derived and measured, E1, E3; Minimal-Hand eq. 5 is a special case) | High |
| The palm's turn: a rigid 3D-to-3D fit of the calibrated palm points to the world landmarks' (Horn's closed form) | S (method standard; not yet read in Horn's paper here) | Medium |
| Finger bends from the bone directions, clamped to joint ranges, are about 20 dot and cross products a bone; a full Gauss-Newton fit of 26 angles is feasible later with an analytic Jacobian | P (operation counts from the code read) | Medium |
| Minimal-Hand's network depends on MANO's licence chain; Minimal-IK fails on real data without priors (its author); OpenCV's DLS and UPNP solvers are marked broken | P | High |

### 4.4 Joint ranges (fitting.md section 3)

Active flexion, degrees, from Lee and Jung 2015, Table 3 (pooling seven studies) and Bullock 2012 (section III.C.1):
- **Finger MCP:** 80 to 87; extension up to 30 to 40; abduction about 30 in total.
- **PIP:** 104 to 107.
- **DIP:** 66 to 70.
- **Thumb:** CMC 49, MCP 61, IP 81.

DIP about 2/3 of PIP is a soft prior only (it breaks when a fingertip presses).
Level: the table P, its studies S. Confidence medium: these are averages of healthy adults, so the clamp gets a
margin (part 7).

### 4.5 Hand sizes (fitting.md section 4)

ANSUR II, 6068 adults, computed here from the public files:
- **Hand length:** men 172 to 218 mm (p1 to p99), women 160 to 207; all 145 to 239.
- **Breadth over length:** 0.34 to 0.55.

A civilian sample (Rogers 2008, 100 people) agrees: 160 to 195 mm, p10 to p90. Level P. Bounds for the
calibration: refuse outside 0.14 to 0.24 m; warn outside 0.16 to 0.22 m. Children fall outside, so the warning says
so; it does not clamp.

### 4.6 Smoothing (fitting.md section 5)

- The One Euro filter's paper says rotation is filtered as axis and angle separately (Casiez 2012, "Tuning and
  Applications", P).
- UmeTrack's learned smoothing beat a One Euro filter tuned to the same jitter: 9.4 against 10.1 mm (P). That is a
  small margin, and the learned smoothing cannot be reused (licence).

So the plan is to smooth three things, and bones keep their length by construction:
- the place, per axis;
- the turn, as a quaternion;
- each joint angle.

### 4.7 Practice: calibration, storage, display (practice.md)

| Finding | Level | Confidence |
|---|---|---|
| Quest: one hand scale, estimated live, no setup step; kept on Meta's servers up to 90 days and on the device up to 3 years | P (Meta's docs and privacy notice) | High |
| Vision Pro: an explicit hand setup that can be redone; measurements on the device (and iCloud from visionOS 26) | P | High; what it measures is not published |
| Ultraleap: no step; the hand model is scaled to the data over time; styles Ghost, Outline, Capsule, Skeleton, Low Poly | P | High |
| WebXR Hand Input: consent required; joints have radii; hand data must not identify a user, for instance by mapping to a static hand model. So a headset may report a standard hand, not the user's real one | P (index.bs) | High |
| Display: Meta's default is a translucent grey hand with an outline that brightens near objects and on a pinch; Apple: fade virtual hands out on tracking loss, never freeze them; "use caution" with hands larger than the user's | P | High |
| Studies: in Voisard 2023 (ISMAR), opaque hands were slower; 10 users preferred transparent, 7 opaque, 7 invisible. In Canales 2019, a hand that disappears while grasping was least preferred | P (abstracts and results read) | Medium: small samples |
| Illinois' BIPA names "hand geometry". A profile computed and kept only in the user's browser is arguably not collected or held by us; once it travels in a project file, a sync or a report, it is. Not legal advice | S (FindLaw's copy of 740 ILCS 14/10) | Medium |

## 5. The alternatives compared

Criteria, set before the comparison:
- **Steady:** steady when the hand turns.
- **True size:** true to the user's hand.
- **Phone:** cheap on a phone in ES5.
- **Occlusion:** holds up when fingers hide each other.
- **No libraries:** needs no new library.
- **Privacy.**

**Where the hand is and how it is turned**

| Option | Steady | True size | Phone | Occlusion | No libraries | Privacy |
|---|---|---|---|---|---|---|
| A. As now: span depth, every coordinate smoothed | no (metres off side-on) | no | yes | weak | yes | nothing kept |
| B. A fit of all 21 points for the place; template size | yes (37 mm median, E3) | no (MediaPipe's size drifts) | yes | yes | yes | nothing kept |
| **C. B plus a calibrated skeleton, joint limits, pose smoothing (recommended)** | yes (13 mm median, E3) | yes, with a known distance or typed length | yes | yes: hidden points drop out, last pose holds | yes | a few numbers, local, with consent |
| D. C plus Gauss-Newton on all 26 angles each frame | best | yes | probably (0.2 to 0.5 M multiply-adds) | best | yes | as C |
| E. A learned fitter (Minimal-Hand's IK network) | good | yes | 5.6 M multiply-adds, a new runtime | learned | no; MANO's licence chain | as C |

**How the hand looks**

| Option | Seeing the model behind the hand | Knowing where you touch | What practice says |
|---|---|---|---|
| Solid | worst | good, but the tip is hidden | slower in Voisard 2023; Apple warns against hiding content |
| **See-through with an outline that brightens on touch (recommended default)** | good | good | what Meta and Ultraleap ship; the most preferred in Voisard 2023 |
| Fingertips only | best | best, at the tip | cheapest; Snap's glow on pinch |
| Hidden | best | none | disliked (Canales 2019) |

C is recommended: it fixes both measured causes with methods Meta publishes, needs no library, and keeps the profile
to a few numbers on the device. D is its natural next step if C's fingers still jitter on the phone, and the code is
laid out so the per-frame fit can grow into it. What would change this: if the phone test shows MediaPipe's world
points getting the hand's turn wrong by 20 degrees or more, the turn would come from a reprojection fit (D) instead
of the rigid fit.

## 6. The experiments

All in `docs/research/experiments/hand-calibration/`, Node 22.23.5 and Chromium 1243 (Playwright), 2026-12-12 to 14.

- **E1, the depth while the hand turns** (`depth_and_lag.mjs`, results `depth_and_lag-results.json`).
  - **Setup:** a synthetic right hand at 0.45 m, a 640 by 480 camera with a 60-degree view, 300 trials per angle.
    Noise was 1.5 px in the image and 4 mm in the world points; the hand was 10 percent larger than the tracker
    assumes.
  - **Mean (p95) depth error, mm:**

    | | Facing the camera | 45 degrees | 85 degrees |
    |---|---|---|---|
    | Span rule | 48 (108) | 111 (212) | 1031 (1615) |
    | Fit of 21 points | 41 (52) | 42 (54) | 42 (54) |
    | Fit with the calibrated size | 5.6 (15.6) | 6.9 (17.7) | 7.0 (16.7) |

- **E2, bones while the hand turns** (same script). This used the app's own One Euro settings (1 Hz, 0.5, 1 Hz) on
  every coordinate, at 30 frames a second with no noise.

  | Turning speed | Bone length error, mean (p95) | Index tip behind |
  |---|---|---|
  | 90 deg/s | 0.5 (2.2) percent | 7 mm |
  | 180 deg/s | 1.6 (8.3) percent | 13 mm |
  | 360 deg/s | 4.6 (24.8) percent | 21 mm |

- **E3, MediaPipe itself on a rendered hand** (`render_mp.html`, `run_render_mp.cjs`, `analyse_render_mp.mjs`,
  results `render_mp-results.json`, `render_mp-handedness.json`).
  - **Setup:** the generic right hand (`runtime/webxr-hands/1.0.20/right.glb`) was skin-coloured and rendered by
    three.js at 0.45 m. Each frame was mirrored as the app does and given to the app's own MediaPipe 1.2.3 (CPU).
    Poses: open, half-closed and fist, turned 0 to 180 degrees in 15-degree steps, plus a video sweep of 61 frames
    (0 to 180 and back, 6 degrees a frame).
  - **Hands found:** every frame of the open hand and the sweep. The half-closed hand was lost at 120 degrees; the
    fist at 75 and from 105 to 135 degrees.
  - **Depth error, mm:**

    | | Median | p90 | Worst |
    |---|---|---|---|
    | Span rule, stills | 199 | 1071 | 7877 |
    | Span rule, sweep | 191 | 1077 | 3269 |
    | Fit of 21 points, stills | 36 | 96 | 195 |
    | Fit of 21 points, sweep | 37 | 70 | 143 |
    | Fit with the calibrated size, stills | 16 | 77 | 99 |
    | Fit with the calibrated size, sweep | 13 | 56 | 80 |

  - **MediaPipe's hand size over the true size:** 0.68 to 1.18.
  - **Handedness:** the sweep never flipped. Mirrored, every frame was "left" at 0.68 to 1.0. Unmirrored, every frame
    was "right", except the fist at 15 to 60 degrees: "left" at 0.52 to 0.55.
  - **Limits:** one hand model, untextured, under even light. The truth is the model's joints, whose places differ
    slightly from MediaPipe's definitions, so a few millimetres of the errors are definitional.
- **E4, proportions from a short calibration** (`proportions.mjs`, `proportions-results.json`). This used E3's
  sweep frames.
  - **The spread:** each bone's share of the hand's total varies from frame to frame (coefficient of variation):
    - the palm's long bones, 3.3 to 4.5 percent;
    - the fingers' middle and tip bones, 7 to 15 percent;
    - the thumb's tip, 17.9 percent.
  - **The median of the first n frames against the median of all 61:**

    | Frames | Turn covered | Mean difference | Worst bone |
    |---|---|---|---|
    | 5 | 24 degrees | 5.9 percent | 16.3 percent |
    | 20 | 114 degrees | 2.5 percent | 8.6 percent |
    | 30 | 174 degrees | 0.8 percent | 4.0 percent |

  - **What it means:** the calibration should turn the hand through about half a turn, not only hold it still.
  - **Limit:** a first run against the model's joints gave 130 to 160 percent on the tip bones: a difference of
    definition (the model's tip joints sit short of the visible tip). So the measure here is the spread, not the
    truth.

**What could not be measured here:**
- a real hand;
- a phone's camera and its noise;
- the fit's time on a phone;
- MediaPipe's GPU path.

These need the owner's iPhone or iPad. The phase's browser check records them (part 10).

## 7. Edges

- **A hand turned edge-on (85 to 95 degrees):** the palm's points line up. The rigid fit of the turn gets weak and
  the linear place solve stays good (E1, E3). Hold the last turn when the palm's fit is poor (its residual above a
  bound).
- **A fist side-on:** MediaPipe loses it from 75 to 135 degrees (E3). Hold the last fitted pose for up to 0.3 s (the
  existing `BIM_HT_LOST`), then fade the hand out (Apple), never freeze it.
- **Joint ranges:** they are healthy adults' averages. The clamp gets a margin (for example 10 degrees beyond each
  mean) so a flexible user is not held back; hyperextension of the MCP is allowed to 40 degrees.
- **Hand length:**
  - below 0.14 m or above 0.24 m, refused (outside every ANSUR II adult);
  - from 0.14 to 0.16 or 0.22 to 0.24 m, accepted with a note;
  - a child's hand gets a note, not a clamp.
- **Handedness:**
  - a label that disagrees with the track for a few frames is ignored;
  - two hands of one label in a frame: the nearer to each track's last place wins (the app now takes the first).
- **The size from the calibration's distance:** wrong if the hand is not at the marked 40 cm. A typed hand length
  overrides it. Both are said in the panel.
- **A headset:** WebXR may report a standard hand, not the user's. There the calibration is not used; its hand comes
  from the headset.
- **A second user on the same device:** the profile belongs to the browser. Recalibrate, or "Forget my hand".

## 8. What the app already has

- **`hand-model.js`:**
  - `bimHdFrom21` (line 7), the 25 joints from MediaPipe's 21;
  - `bimHdEuro` (48), the One Euro filter on one number;
  - `bimHdPinch` (66);
  - `bimHdDepth` (74);
  - `bimHdPalmFacing` (80);
  - `bimHdCapsules` (113).

  All are pure. The new fit goes beside them as new pure functions.
- **`hand-pose.js`:**
  - `bimHdToCamera` (lines 26 to 35 of the block), the span rule to replace;
  - `bimHdCalib`, the focal length from a span at a known distance;
  - `bimHdFrames`, the joints' orientations for the skinned hand;
  - `bimHdToWorld`.
- **`hand-track.js`:**
  - `bimHtSettings` and `bimHtSetting` keep `{f, fw, movable}` under `acad3dHandsV1` in localStorage: this browser
    only, no project file. The profile goes there.
  - `bimHtFeed` smooths each of the 63 coordinates (`H.filt[side]`) and takes MediaPipe's label each frame. These are
    the two things to change.
- **`hand-view.js`:**
  - `bimHvCalibrate` (line 116), the 2-second open-hand hold at `BIM_HV_CAL` = 0.4 m. It gives only the focal
    length; the new calibration extends it.
  - The panel's buttons (line 93) get the display choice and "Forget my hand".
- **Tests:** `tests/unit/hand-model.test.mjs` covers V276's functions; the new functions get their own test file.

## 9. Risks and threats to validity

- **E3 used one rendered hand under ideal light.** Real skin, motion blur and a phone's noise will be worse. The
  numbers are a lower bound on error. The comparison between methods should hold, since all of them saw the same
  points.
- **MediaPipe's world landmarks may get the hand's turn wrong.** If they are off by 10 to 20 degrees, the place solve
  degrades to 0.4 to 3 cm (fitting.md E1). The phone test checks this.
- **The handedness swap (H7) was measured on a rendered hand only.** It agrees with MediaPipe's documentation and
  issue history, but one look on a phone confirms it.
- **Joint ranges and hand sizes come from adults, mostly military (ANSUR II).** The bounds are wide for that reason.
- **The privacy reading of BIPA is not legal advice.** The design keeps the profile local and asks first either way.
- **The rigid fit and its edge-on weakness:** Horn's paper itself was not read here (part 10).

## 10. What is still open (U), and why

- **Horn's closed-form rigid fit** (1987): the method is standard; the paper was not read here. The code's test will
  check it against a known rotation, so no number from it reaches the code untested.
- **Buchholz 1992's bone-to-hand-length ratios:** the table was not reached. Not used: proportions come from the
  user's own calibration.
- **What Vision Pro's hand setup measures:** Apple does not publish it.
- **Whether the Quest and Vision Pro browsers round hands to a standard model today:** two users' joint distances on
  a headset would settle it.
- **The thumb CMC's abduction range and AAOS's 1965 norms:** not online here. The thumb CMC is clamped on flexion
  only, with a wide margin.
- **MediaPipe on a real hand on the owner's phone:** depth, handedness, the fit's time. These are the phase's browser
  check.
- **Whether MediaPipe's world-point size is a model prior:** an inference (second reader). The design does not
  depend on its cause, only on the drift measured in E3.

## 11. The owner's decisions

Asked together, 2026-12-14, each with its evidence above.

1. **D1 The fit (part 5):** C, the calibrated skeleton fitted every frame, with D (the full fit) kept as a later
   step. *Recommended.*
2. **D2 The calibration step:**
   - What you do: about 3 seconds. Hold an open hand at the marked 40 cm, palm to the camera, then turn it slowly
     until the back of the hand faces the camera (E4: half a turn is what makes the proportions steady).
   - What is kept: every bone's length, and one size for the whole hand.
   - *Recommended.*
3. **D3 The hand's true size:**
   - from the 40 cm distance, as now;
   - or a hand length the user may type in (wrist crease to the tip of the middle finger, with a ruler). It
     overrides the distance.
   - *Recommended:* both, the typed length optional.
4. **D4 Where the profile is kept:**
   - The owner asked for "that project". The privacy research (part 4.7) points instead to this device only: asked
     before the first calibration, a few numbers, never in a project file unless the user chooses, and a "Forget my
     hand" button.
   - *Recommended:* this device by default, with an explicit "Save my hand with this project" choice.
5. **D5 How the hand looks:**
   - See-through with an outline that brightens on a touch or a pinch (default);
   - Solid, Fingertips only, or Hidden, as choices;
   - the hand fades out when tracking is lost.
   - *Recommended.*
6. **D6 Left and right:** fix the mirror swap so labels name the user's own hands, and keep each hand's label for as
   long as it is tracked. *Recommended.*

Answers: the owner, 2026-12-14, "as recommended do it": D1 to D6 all as recommended, and the phase built at once by
Claude (`docs/work-orders/v362/`).

## 12. References

Each reader's note lists its sources in full: what each is, its URL, what was read, the date, and the level. The
ones the code relies on:

| Source | What was read | Date | Level |
|---|---|---|---|
| The app's `src/js/engine/xr/*.js` | whole, at 22150d82 | 2026-12-12 | P |
| MediaPipe (google-ai-edge/mediapipe): `hand_landmarks_detector_graph.cc`, `world_landmark_projection_calculator.cc`, the Hand Landmarker model card, issue 3047, release 0.10.5 | lines in fitting.md section 1 | 2026-12-14 | P |
| Bazarevsky et al., arXiv 2111.00038 | section 2.1 | 2026-12-14 | P |
| Han et al., MEgATrack, SIGGRAPH 2020 | sections 3.6, Table 1 | 2026-12-12 | P |
| Han et al., UmeTrack, SIGGRAPH Asia 2022, and github.com/facebookresearch/UmeTrack | sections 3.3, 5.3; `run_eval_unknown_skeleton.py` 55-78, 151; `regressor.py` 107-114; LICENSE, issues 4, 5, 7 | 2026-12-12 | P |
| Casiez, Roussel, Vogel, the One Euro filter, CHI 2012 | equations 1-7, "Tuning and Applications" | 2026-12-14 | P |
| Lee and Jung 2015, Safety and Health at Work 6:9-17 | Table 3 | 2026-12-14 | P (its studies S) |
| Bullock, Borras, Dollar 2012, IEEE BioRob | section II | 2026-12-14 | P |
| ANSUR II public data, openlab.psu.edu/ansur2 | `handlength`, `handbreadth`, both files, computed | 2026-12-14 | P |
| Rogers et al. 2008, Ergonomics 51:511-526 | Table 3 | 2026-12-14 | P |
| W3C WebXR Hand Input, immersive-web/webxr-hand-input `index.bs` | privacy and joint radius sections | 2026-12-14 | P |
| Meta: Interaction SDK hand visuals, hand scale, privacy notice (effective 2025-02-24) | in practice.md | 2026-12-14 | P |
| Apple: Human Interface Guidelines (hands), visionOS hand setup support page | in practice.md | 2026-12-14 | P |
| Voisard et al. 2023 (ISMAR); Canales et al. 2019 | results | 2026-12-14 | P |
| 740 ILCS 14/10 (BIPA), FindLaw's copy | definitions | 2026-12-14 | S |
| This note's experiments E1 to E4 | `docs/research/experiments/hand-calibration/` | 2026-12-12 to 14 | P (measured) |
