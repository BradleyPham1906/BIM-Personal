# Hand calibration: what MediaPipe gives, how to fit a fixed skeleton, joint limits, hand sizes, filtering

Research part for the hand-calibration phase. All facts read 2026-12-12 to 2026-12-14 (dates of reading: the
work was interrupted by a usage limit and finished on 2026-12-14). Levels: P = read in the primary text;
S = read in a dependable secondary source, gap stated; U = search-engine summary or memory only, never to reach
the code.

## The question and the hypotheses

Question: why does the app's hand go wrong when the hand rotates, and what per-user calibration plus per-frame fit
of a fixed skeleton would fix it at 30 Hz in ES5 on a phone?

- H1. MediaPipe's world landmarks are metric but their absolute size is a model prior, not the user's hand.
  Falsified if a primary source says the scale is measured per image. Result: supported (F1.3, F1.4).
- H2. The depth error on rotation comes from the knuckle span foreshortening in the image, not from MediaPipe.
  Falsified if the span method stays accurate under yaw in a synthetic test. Result: supported (E1).
- H3. Solving the hand's translation from all 21 points, given the calibrated 3D shape, removes most of that error
  and costs almost nothing. Falsified if the error under yaw stays above the span method's or the solve needs an
  iterative optimiser. Result: supported, with a stated limit (E1, E2).
- H4. Handedness from MediaPipe is stable enough to use per frame. Falsified by documented flips. Result:
  falsified (F1.6, F1.7).

## 1. MediaPipe Hand Landmarker (Apache-2.0)

Licence: `LICENSE` at the repository root, Apache License 2.0 (P, raw.githubusercontent.com/google-ai-edge/mediapipe/master/LICENSE).

| # | Finding | Source | Where | Level |
|---|---|---|---|---|
| F1.1 | World landmarks are "real-world 3D coordinates in meters with the origin at the hand's approximate geometric center." Image landmarks: x, y normalised 0-1; z is depth relative to the wrist, "roughly the same scale as x". | MediaPipe legacy Hands guide, `docs/solutions/hands.md` at tag v0.10.9 | lines 200-214 | P |
| F1.2 | In the Tasks graph the world landmarks are decoded from their own output tensor without normalisation ("world coordinates in meters"), then `WorldLandmarkProjectionCalculator` rotates x and y only, by the hand rectangle's in-plane rotation; z and the scale are left unchanged, and no translation is added. So world landmarks carry no position and no camera distance. | `mediapipe/tasks/cc/vision/hand_landmarker/hand_landmarks_detector_graph.cc` (master) lines 298-306 and 356-366; `mediapipe/calculators/util/world_landmark_projection_calculator.cc` lines 41-50 | as given | P |
| F1.3 | The model card: world landmarks are "metric scale ... Predictions are based on the GHUM hand model"; their values come "using synthetic data, obtained via the GHUM model (articulated 3D human shape model) fitted to 2D point projections." | Model Card, Hand Tracking (Lite/Full) with Fairness, Oct 2021, storage.googleapis.com/mediapipe-assets/Model%20Card%20Hand%20Tracking%20(Lite_Full)%20with%20Fairness%20Oct%202021.pdf | p. 2 (Output(s)); p. 7 (Definitions, World keypoints) | P |
| F1.4 | How the scale is set: Google fitted GHUM to 2D annotations and states the assumption outright: perspective cannot tell a bigger hand far away from a smaller one near, "therefore we have to make the following assumptions ... human hands have minor variations in size, those variations are always reflected in hand shapes, and thus covered by the statistical GHUM hand model." Unknown intrinsics were assumed as focal = max(width, height), centre = image centre. World coordinates are normalised so the origin is at the middle-finger knuckle, "while the scale remains the same". Reported mean error 1.5 cm. | Sung et al., "On-device Real-time Hand Gesture Recognition", arXiv:2111.00038v1 (Google, 2021) | section 2.1, p. 2, right column | P |
| F1.5 | Accuracy (2D only): MNAE = mean absolute error normalised by palm size (wrist to middle MCP). Geographic set (700 images): Lite 12.02% +/- 1.6% (range 8.43-13.42%), Full 10.09% +/- 1.73% (6.10-13.00%); inter-annotator MNAE 6.0%. Skin-tone set (420 images): Lite 5.67%, Full 5.08%. Error is smallest at finger bases and grows towards the tips, larger for blurry or occluded joints. World coordinates were not evaluated: "only 2D screen coordinates are employed." Out of scope: hands holding objects, gloves, occlusion. | Model card, as F1.3 | pp. 3, 5-6 (Evaluation metrics, Evaluation results) | P |
| F1.6 | Handedness: a binary classifier, top-1, label map index 0 = "Right", 1 = "Left"; the score is the winning probability (at least 0.5). Tasks API: "Left and Right handedness correspond to the subject's hands, not the viewer. Passing a horizontally mirrored image will invert these outputs." The legacy guide said the opposite convention (input assumed mirrored); v0.10.5 swapped the labels ("Swap left and right hand labels", fix for issue #4724). | `hand_landmarks_detector_graph.cc` lines 131-145; `mediapipe/tasks/web/vision/hand_landmarker/hand_landmarker_result.d.ts` lines 33-44; legacy `hands.md` v0.10.9 lines 216-226; issue #6376 (closed 2026-11-01, docs-only change) and #4785 | as given | P (code, d.ts, guide); P for the issue text, read through a fetch summary |
| F1.7 | Counter-evidence, flips: issue #3047 shows a near-still hand labelled Right at 0.50-0.63, then Left at 0.64-0.74, "when the hand is partially out of frame or partially intersected with the other hand"; closed stale, no fix. #4785: wrong label with one hand in frame. | github.com/google-ai-edge/mediapipe/issues/3047, /4785 | issue body | P (read through a fetch summary of the page) |
| F1.8 | Depth is regressed directly by the network, supervised with synthetic rendered hands; a maintainer: "Depth z cannot be derived mathematically from 2D annotations alone"; for metres use world landmarks. No maintainer addresses absolute distance to the camera (#2199; a user there recovers it with OpenCV solvePnP). | issues #4867 (maintainer reply 2026-09-29) and #2199 | comments | P (fetch summary) |

Consequences for the app:
- The world landmarks give the hand's shape and its orientation in the image-aligned frame, but their size is the
  GHUM prior's, not the user's (F1.4). A calibration cannot learn absolute size from them; it can learn the
  user's proportions only to the extent the network reflects them, and absolute size needs an outside
  reference (a stated hand length, a known distance, or a known focal length plus a measured distance).
- Handedness should be decided once per track and held (hysteresis, or the chirality test in section 2), not
  read per frame. The app's front camera feeds an unmirrored image unless it mirrors it; check which (F1.6).

## 2. Fitting a fixed-bone-length hand

### What the app does now

`src/js/engine/xr/hand-pose.js` lines 26-35: depth z = spanM * f / spanPx, with spanM the 3D distance between
world landmarks 5 and 17 and spanPx their 2D distance in the image. When the hand turns about its long axis the
2D span shrinks while spanM does not, so z grows. Experiment E1 measures this.

### Experiment E1 (run here, synthetic, 2026-12-14)

Script (scratch, not committed): a flat 10-point hand, f = 800 px, true depth 0.45 m, 1 px Gaussian noise,
200 trials per yaw angle; compares the app's span depth with a linear least-squares solve of the translation
(tx, ty, tz) given the rotated 3D shape. Each point gives two linear equations, from u = f(X+tx)/(Z+tz):
f*tx - u*tz = u*Z - f*X and f*ty - v*tz = v*Z - f*Y (u, v in pixels from the image centre). Normal equations
are 3x3, solved directly.

| Yaw of hand (deg) | Span method, mean depth error (cm) | Linear translation solve (cm) |
|---|---|---|
| 0 | 0.45 | 0.10 |
| 20 | 1.91 | 0.11 |
| 40 | 11.04 | 0.11 |
| 60 | 36.23 | 0.13 |
| 75 | 94.43 | 0.12 |

E2, the limit: if the shape's orientation is wrong by 10 deg the linear solve errs 0.4-1.4 cm; by 20 deg,
1.2-3.0 cm. Still far better than the span method past 20 deg of yaw, but it shows the solve is only as good as
the orientation the world landmarks give. Confidence: high for the geometry (it is exact algebra), medium for the
size of the gain on real data (MediaPipe's world-landmark orientation error is not published, F1.5).

### Methods read

| # | Finding | Source | Where | Level |
|---|---|---|---|---|
| F2.1 | Minimal-Hand (MIT licence, Copyright 2020 Yuxiao Zhou). IKNet maps 3D joints to 21 global joint rotations (quaternions). Input 84 x 3 numbers (joints, bone vectors, rest-pose joints, rest-pose bones), 6 dense layers of 1024 with batch norm and sigmoid, then 21 x 4 outputs normalised. Reported 0.9 ms on a GTX 1080 Ti. | github.com/CalciferZh/minimal-hand: `LICENSE`; `network.py` lines 189-204 (`iknet`); `wrappers.py` lines 124-170 (`ModelPipeline`, `ModelIK(84, iknet, IK_MODEL_PATH, 6, 1024)`); `README.md` lines 3-14 | as given | P |
| F2.2 | Minimal-Hand needs the MANO model: the README requires downloading MANO from mano.is.tue.mpg.de and the IK net "is trained with the poses shipped with MANO". MANO's licence is non-commercial (from memory: U; to be read before any use). The author also notes the model "may fail on some simple poses" absent from training. | minimal-hand `README.md` lines 40-58, 72 | as given | P (README); U (MANO licence terms) |
| F2.3 | Global translation in Minimal-Hand's paper: with intrinsics K and a reference bone length l_ref, the root's absolute depth z_r is solved in closed form from the 2D root and wrist points and the wrist's relative depth (equation 5); x and y follow from the projection. Hand shape from joints is only relative ("ratio of fingers to palm") because predictions are scale-normalised (equation 8). IKNet: 7-layer fully connected, rest pose X_ref, D_ref "can be measured in advance for better accuracy". | Zhou et al., "Monocular Real-time Hand Shape and Motion Capture using Multi-modal Data", CVPR 2020, openaccess.thecvf.com | sections 3.1 (Global Translation), 3.2, 3.3 | P |
| F2.4 | Minimal-IK (MIT): Levenberg-Marquardt on the L2 joint distance, numerical Jacobian by central differences (2 model evaluations per parameter), up to 30 iterations, a full matrix inverse each step. Author's own limits: "no prior nor regularization terms ... does not work well on real data"; "cannot handle large global rotations ... a good initialization, at least for R0, is necessary"; sensitive to scale. MANO 2.15 mm mean joint error with known global rotation. | github.com/CalciferZh/Minimal-IK `solver.py` lines 6-117; `README.md` (Quantitative, Customization Notes) | as given | P |
| F2.5 | FABRIK: positions only, each step finds a point on a line; Table 1 (10-joint chain, MATLAB, reachable target): FABRIK 15.5 iterations, 0.86 ms per iteration; CCD 26.3 and 4.69 ms; Jacobian transpose 1311 and 9.90 ms; Jacobian DLS 999 and 10.49 ms. Joint constraints are added by re-projecting each joint into a cone; the paper shows a 26-joint hand with 5 end effectors. | Aristidou and Lasenby, "FABRIK: A fast, iterative solver for the Inverse Kinematics problem", Graphical Models 73 (2011) 243-260 (copy at perso.liris.cnrs.fr) | section 3, Table 1, Fig. 9 | P |
| F2.6 | OpenCV solvePnP: SOLVEPNP_ITERATIVE = LM refinement, non-planar start needs at least 6 points (DLT); minimum 4 points in general; EPnP (Lepetit 2009) available; DLS and UPNP flags are marked "Broken implementation ... fallback to EPnP"; IPPE needs coplanar points; SQPnP available. OpenCV's EPnP refines its betas with 5 Gauss-Newton iterations on a 6x4 system. | opencv/opencv 4.x `modules/calib3d/include/opencv2/calib3d.hpp` lines 583-605 and 1090-1097; `modules/calib3d/src/epnp.cpp` lines 504-519 | as given | P |
| F2.7 | EPnP itself (Lepetit, Moreno-Noguer, Fua, IJCV 81, 2009): O(n), 4 virtual control points. The paper's PDF was not reachable from here (EPFL link 404); read only through OpenCV's code. | as F2.6 | - | S (gap: paper not read) |
| F2.8 | Kalidokit (MIT, `package.json`): a JavaScript rig from MediaPipe landmarks; the wrist from a palm triangle (0, 5, 17) as roll-pitch-yaw; each finger joint from the 3D angle of three landmarks, then clamped to hand-tuned limits. No bone lengths, no fit. | github.com/yeemachine/kalidokit `src/HandSolver/index.ts` lines 14-69 | as given | P |

Note on the hand's palm points for PnP: the wrist and the four finger MCPs are close to a plane when the hand is
open (the app's own model treats them as one), so a planar-aware solver or the iterative one with a prior is
safer than DLT, which needs non-planar points (F2.6).

### Comparison

Cost per frame is for one hand, 21 points, estimated from the operation counts read above; no method was run here
except E1's linear solve.

| Method | Cost per frame | Needs | Occlusion | ES5 feasibility on a phone at 30 Hz |
|---|---|---|---|---|
| Span depth (now) | a few operations | world landmarks 5, 17; focal | fails if either knuckle is hidden | trivial, but wrong under yaw (E1) |
| Linear translation solve (E1) | 42 equations into a 3x3 system, about 400 multiply-adds | calibrated 3D shape, its rotation (world landmarks), focal | uses any subset of 3+ points; weight by visibility | trivial |
| Minimal-Hand eq. 5 closed form | constant | one reference bone, relative depth, intrinsics | needs root and wrist | trivial; a special case of the line above |
| PnP (EPnP + few LM steps) on the 6 palm points | EPnP O(n) with a 12x12 eigen step; LM 6 parameters | calibrated palm shape, focal | needs 4+ palm points; near-planar palm is a weak case | feasible; needs a small eigen or SVD routine in ES5 |
| Analytic per-finger IK (angles from bone directions, clamped) | about 20 dot and cross products | bone lengths, joint frames | a hidden joint gives no angle; hold last | trivial (what Kalidokit does, without lengths) |
| Gauss-Newton or LM on all joint angles + root (reprojection + 3D term + limit penalties) | about 26 parameters; analytic Jacobian 42 x 26, 3-5 iterations, a 26x26 solve each: roughly 0.2-0.5 M multiply-adds | calibrated skeleton, limits, a start from last frame | best: missing points simply drop out, priors fill in | feasible if the Jacobian is analytic; Minimal-IK's numerical Jacobian would cost 52 forward passes per iteration |
| FABRIK per finger with cone limits | 5 chains of 4, a few iterations | lengths, limits | needs the tip target | trivial; positions only, so twist and the palm need separate handling |
| IKNet (Minimal-Hand) | about 5.6 M multiply-adds (252x1024 + 5x1024x1024 + 1024x84) | trained weights tied to MANO | learned prior | weights' licence chain runs through MANO (F2.2); also a new runtime; not recommended |

## 3. Joint ranges of motion (degrees)

| Joint | Active flexion | Extension | Abduction | Source |
|---|---|---|---|---|
| Finger MCP | index 80 (13), middle 85 (15), ring 87 (16), little 86 (17): mean (SD) across up to 5 studies | active up to 30-40; passive to 90 in some people | about 30 total | Lee and Jung 2015, Table 3 (S: compiles Swanson, Becker and Thakor, Chao 1989, Hume 1990, Degeorges and Oberlin, Yoshida, Zheng and Li); Bullock, Borras, Dollar 2012, section II.B (S: review) |
| Finger PIP | index 104 (5), middle 107 (6), ring 107 (3), little 104 (6); "more than 90" | "almost negligible" | slight passive | Lee and Jung Table 3; Bullock section II.B.2 |
| Finger DIP | index 68 (11), middle 70 (12), ring 66 (9), little 69 (10); "slightly less than 90" | passive about 30 | slight passive | as above |
| Thumb CMC | 49 (6) (Chao 52.9, Zheng and Li 45) | open item | open item (two DOF, saddle) | Lee and Jung Table 3; Bullock section II.C |
| Thumb MCP | 61 (14) (Hume 56, Yoshida 77, Zheng and Li 50); Hume: bimodal | open item | - | Lee and Jung Table 3; Hume 1990 abstract |
| Thumb IP | 81 (1) | open item | - | Lee and Jung Table 3 |
| Functional use (activities of daily living) | MCP 61, PIP 60, DIP 39; thumb MCP 21, IP 18 (Hume, 11 tasks) / MCP 19-71, PIP 23-87, DIP 10-64 (Bain, 20 tasks, 90% of activities) | - | - | Hume et al. 1990 J Hand Surg Am 15:240-243 abstract (P, Europe PMC); Bain et al. 2015 J Hand Surg Eur 40:406-411 abstract (P, Europe PMC) |

- Lee and Jung, "Ergonomic Evaluation of Biomechanical Hand Function", Safety and Health at Work 6 (2015) 9-17,
  PMC4372184, Table 3, read in full text from Europe PMC (the table P, its underlying studies S).
- Bullock, Borras, Dollar, "Assessing Assumptions in Kinematic Hand Models: A Review", IEEE BioRob 2012,
  eng.yale.edu/grablab/pubs/Bullock_BIOROB2012.pdf, section II.B (P for the review's words).
- Coupling DIP = 2/3 PIP: Neff and Seidel, AMDO 2006 (cs.ucdavis.edu/~neff/papers/amdo_06_NeffSeidel.pdf, p. 2),
  "inter-joint constraints, such as the DIP angle being 2/3 the PIP angle", citing Rijpkema and Girard 1991 (S:
  Rijpkema not read). Counter-evidence: the rule is for free motion; the PIP and DIP axes are not fixed and turn
  up to 14 deg (Bullock section II.B.2), and a pressed fingertip breaks the coupling. Use it as a soft prior,
  not a hard constraint.
- Abduction of the thumb CMC, the thumb's extensions, and the AAOS (1965) norms were not reached in primary text:
  the AAOS booklet is not online here, and a burn-database table (PMC9218764) was behind a browser check (U).
  Open item.

## 4. Hand anthropometry (plausibility bounds)

Experiment E3 (run here 2026-12-14): ANSUR II public data, openlab.psu.edu/ansur2, files
`ANSUR_II_MALE_Public.csv` (4082 people, sha256 0547aea0...caac64) and `ANSUR_II_FEMALE_Public.csv` (1986,
sha256 ed7e800a...1757a), columns `handlength` and `handbreadth` (mm), percentiles by linear interpolation:

| | mean (SD) | min | p1 | p5 | p50 | p95 | p99 | max |
|---|---|---|---|---|---|---|---|---|
| Hand length, men | 193.3 (9.9) | 164 | 172 | 177 | 193 | 210 | 218 | 239 |
| Hand length, women | 181.1 (10.1) | 145 | 160 | 165 | 180 | 199 | 207 | 220 |
| Hand breadth, men | 88.3 (4.4) | 74 | 78 | 81 | 88 | 96 | 99 | 105 |
| Hand breadth, women | 78.2 (3.8) | 67 | 69.9 | 72 | 78 | 85 | 87 | 92 |
| Breadth / length, men | 0.457 (0.021) | 0.372 | 0.410 | 0.423 | 0.457 | 0.492 | 0.508 | 0.549 |
| Breadth / length, women | 0.432 (0.021) | 0.346 | 0.386 | 0.398 | 0.432 | 0.467 | 0.484 | 0.503 |

(P; a military population, so the elderly, children and some body types are under-represented.) An independent
civilian sample: Rogers et al., Ergonomics 51:4 (2008) 511-526, Table 3, 100 people both sexes: hand length
178.1 (13.5) mm, p10-p90 160-195; hand breadth 84.5 (7.5), p10-p90 74-94 (P, read at stacks.cdc.gov/view/cdc/188402).

Bounds proposed for calibration: hand length 0.14-0.24 m (outside every ANSUR II adult), breadth/length 0.34-0.55;
warn outside p1-p99 (0.16-0.22 m). Children are outside these bounds: say so in the interface rather than clamp.

Bone proportions: Buchholz, Armstrong and Goldstein, Ergonomics 35 (1992) 261-273, regress each kinematic segment
length on hand length (abstract read, P, Europe PMC: "between 49 and 99% of the variability in segment length").
The coefficient table itself was not reached (Deep Blue and DTIC returned pages, not the PDF); the commonly
quoted ratios (middle finger metacarpal 0.373, proximal 0.265, middle 0.170, distal 0.108 of hand length) are U
and must not reach the code until read. The calibration can instead learn proportions from the world landmarks
themselves (median over a calibration sequence) and check them only against wide bounds.

## 5. Filtering a pose, not coordinates

| # | Finding | Source | Where | Level |
|---|---|---|---|---|
| F5.1 | One Euro: a first-order low-pass whose cutoff rises with speed, fc = fcmin + beta*abs(dX); derivative filtered at a fixed 1 Hz; tuning: beta = 0, set fcmin with the part still, then raise beta while moving fast. Example: fcmin 1 Hz, beta 0.007. | Casiez, Roussel, Vogel, CHI 2012, hal-00670496 | equations 1-7; "Tuning and Applications"; Algorithms 1-3 | P |
| F5.2 | "Rotational input uses a similar tuning process, but rotation axis and angle are filtered separately." | as F5.1 | "Tuning and Applications" | P |
| F5.3 | Kalman needs process and measurement models and their covariances, often found empirically; mis-tuned it can lag or overshoot. In the paper's test the One Euro filter had the least lag at equal jitter (SEM 0.004 vs Kalman 0.015). | as F5.1 | "Kalman filters"; evaluation | P (authors' own comparison: counter-evidence would come from others) |
| F5.4 | Hand-specific Kalman: Chan, Lau, Li, IEEE TVCG 14(1) 2008, predict hand joint angles with a Kalman filter on an elliptic motion model per joint, with static and dynamic constraints (MCP abduction range depends on MCP flexion). | cs.cityu.edu.hk/~rynson/papers/tvcg08.pdf | sections 3-4, Fig. 5 | P |

Consequence: filtering each of the 63 coordinates separately lets bone lengths breathe and lets a joint pass
through another. Filter the fit's parameters instead: the root translation per axis (One Euro), the root rotation
as a quaternion (angular speed from the relative rotation; smooth with slerp by alpha; axis and angle per F5.2),
and each joint angle (One Euro, then clamp to section 3). Bones stay their calibrated length by construction.

## Recommendation (for the owner's decision)

1. Calibration (once, stored): an open-hand, palm-to-camera hold of 1-2 s; take the median of each bone length from
   the world landmarks; scale them by the user's hand length if given (or by a known distance), else keep
   MediaPipe's scale and say so; check against section 4's bounds; record handedness from the hold.
2. Per frame: rotation of the palm from the world landmarks' palm points fitted to the calibrated palm (a 3D-3D
   rigid fit, Kabsch/Horn, closed form); translation by E1's linear solve over all visible points; finger angles
   analytic per bone, clamped to section 3 with DIP about 2/3 PIP as a soft prior; optionally 2-3 Gauss-Newton
   steps on reprojection + 3D terms from the last frame.
3. Handedness: fixed per track; if a flip is reported, keep the old label unless the mirrored skeleton fits worse
   for several frames.
4. Filter the parameters, not the coordinates (section 5).

## Search log

| Date | Where | Query or path | Result |
|---|---|---|---|
| 12-12 | raw.githubusercontent.com | mediapipe master: hand_landmarks_detector_graph.cc, hand_landmarker_graph.cc, hand_landmarker.ts, hand_landmarker_result.d.ts, LICENSE | read |
| 12-12 | raw.githubusercontent.com | docs/solutions/hands.md at master (404), v0.10.9, v0.10.0, v0.8.11 | read v0.10.9 |
| 12-12 | storage.googleapis.com | model card PDF (Oct 2021) | read, 7 pages |
| 12-12 | GitHub search API | repo issues: "world landmarks scale hand", "handedness flip", "handedness wrong", "world landmarks metric hand size", "hand world landmarks depth distance camera" | issue lists; bodies by WebFetch (#3047, #2199, #4785, #6376, #4867) |
| 12-12 | WebSearch | "mediapipe hand world landmarks scale constant hand size" | pointed to arXiv:2111.00038, read |
| 12-12 | raw.githubusercontent.com | CalciferZh/minimal-hand, CalciferZh/Minimal-IK | read |
| 12-12 | openaccess.thecvf.com | Zhou et al. CVPR 2020 PDF | read sections 3.1-3.3 |
| 12-12 | opencv 4.x | calib3d.hpp, epnp.cpp; EPFL EPnP PDF | headers read; EPFL link 404 |
| 12-14 | inria.hal.science | hal-00670496 (One Euro) | read |
| 12-14 | WebSearch | FABRIK Aristidou Lasenby pdf | read liris copy |
| 12-14 | Europe PMC REST | Hume 1990, Bain 2015, Buchholz 1992 abstracts; PMC4372184 full text | read; PMC9218764 failed (500) |
| 12-14 | WebSearch | hand joint limit tables, Lin Wu Huang 2000, Cobos, Lee and Kunii | core.ac.uk copies 403; Neff and Seidel, Bullock read |
| 12-14 | WebSearch | Buchholz coefficients (two queries) | table not found; Rogers 2008 read instead |
| 12-14 | openlab.psu.edu | ANSUR II public CSVs | downloaded, E3 |
| 12-14 | raw.githubusercontent.com | yeemachine/kalidokit src/HandSolver/index.ts | read |

## Still open

- Measure in the app whether MediaPipe's world-landmark hand length changes between users (if it does not, H1 is
  confirmed on real data and calibration must take absolute size from outside).
- MediaPipe's world-landmark orientation error (drives E2's limit); no published number.
- Primary text for: EPnP paper; Buchholz 1992 coefficient table; AAOS norms; thumb CMC abduction and thumb
  extensions; Rijpkema and Girard 1991; MANO licence terms.
- A second reader to re-check every P fact above before code uses it (protocol).
