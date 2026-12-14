# What Meta has published about headset hand tracking: calibration, stability, handedness

Part of the hand-calibration research (`docs/research/research-hand-calibration/`). Scope: only what
Meta (Facebook Reality Labs, Oculus, Reality Labs) has published openly: papers, official developer
blog posts, an open repository read as text. No reverse-engineering of the product. No patents were
read for this note (none needed; see "Still open").

Levels, per `docs/research/research-protocol.md`: **P** read in the primary source; **S** dependable
secondary; **U** search-engine summary only, planning only, never reaches the code.
Papers and code read 2026-12-12; the four blog posts read 2026-12-14 (fetch blocked by a usage limit
on 12-12, read after it reset).

## 1. Question and hypotheses

Question: how does Meta's published headset hand tracker (1) personalise the hand skeleton to the
user, (2) stay stable through rotation, occlusion and fast motion, and (3) keep left/right identity?

- H1: Meta calibrates per-finger bone lengths. **Falsified** for every published system: both papers
  calibrate one global scale of a template skeleton (MEgATrack 3.6; UmeTrack 3.3).
- H2: personalisation measurably cuts error. **Supported**: generic 19.7 mm vs calibrated 11.4 mm
  (stereo), 38.8 vs 15.6 mm (monocular), MEgATrack Table 1.
- H3: occluded joints are filled by a kinematic model plus temporal prior, not left empty.
  **Supported**: MEgATrack fits a 26-DOF skeleton with a previous-pose term and feeds the
  extrapolated pose back to the keypoint network; UmeTrack uses a recurrent memory.
- H4: handedness is decided per frame by a classifier. **Partly falsified**: detection outputs
  fixed left and right slots; after that, identity is carried by tracking (detection-by-tracking),
  and the right hand is mirrored into a left-hand-only network.

## 2. Sources

| # | Source | URL | What was read | Level |
|---|---|---|---|---|
| A | Han et al., "MEgATrack: Monochrome Egocentric Articulated Hand-Tracking for Virtual Reality", ACM TOG 39(4), SIGGRAPH 2020, DOI 10.1145/3386569.3392452 | https://ai.meta.com/research/publications/megatrack-monochrome-egocentric-articulated-hand-tracking-for-virtual-reality/ (PDF linked from it) | Full text: sec. 3.1-3.6, 4, 5.1-5.7, 6, Tables 1-3, Figs. 2, 7-9, 13 | P |
| B | Han et al., "UmeTrack: Unified multi-view end-to-end hand tracking for VR", SIGGRAPH Asia 2022, arXiv:2211.00099 | https://arxiv.org/pdf/2211.00099 | Full text: sec. 3.1-3.4, eqs. 4-10, 5.1-5.4, Tables 2-4, Figs. 2, 4, 6, 7, Limitations | P |
| C | UmeTrack repository, commit e263ec0844abf73457468a050a75853444d33d69 (2023-05-03) | https://github.com/facebookresearch/UmeTrack | LICENSE, README, `run_eval_unknown_skeleton.py`, `lib/tracker/tracker.py`, `lib/tracker/perspective_crop.py`, `lib/common/hand.py`, `lib/models/regressor.py`, `lib/models/temporal.py`, `lib/models/umetrack_model.py`, `dataset/generic_hand_model.json`. Read as text; nothing run. | P |
| D | UmeTrack issues #3-#16 | https://github.com/facebookresearch/UmeTrack/issues | Issue list; #4, #5, #7, #8, #10 opened (via a page-to-text fetch) | P (thread text) |
| E | "Presence Platform's Hand Tracking API Gets an Upgrade" (Hand Tracking 2.0), Meta developer blog, 2022-04-19 | https://developers.meta.com/horizon/blog/presence-platforms-hand-tracking-api-gets-an-upgrade/ | Whole post (page-to-text fetch) | P |
| F | "Dive into the Latest Hand Tracking Improvements with v2.1 Update", 2023-01-19 | https://developers.meta.com/horizon/blog/hand-tracking-improvements-v2-1/ | Whole post | P |
| G | "All Hands on Deck: ... Hands 2.2", 2023-08-21 | https://developers.meta.com/horizon/blog/hand-tracking-22-response-time-meta-quest-developers/ | Whole post | P |
| H | "Give Your App the Upper Hand: What's New with Hand Tracking in v83" (Hands 2.4), 2025-12-16 | https://developers.meta.com/horizon/blog/whats-new-hand-tracking-v83/ | Whole post | P |
| I | Romero, Tzionas, Black, "Embodied Hands" (MANO), SIGGRAPH Asia 2017, arXiv:2201.02610 | https://arxiv.org/pdf/2201.02610 | Abstract, sec. 3 (eqs. 2-4), data section (scan counts). Not a Meta paper (MPI / Body Labs); included for shape parameters. | P (parts read) |
| J | Smith et al., "Constraining dense hand surface tracking with elasticity", ACM TOG 39(6), 2020 | https://ri.cmu.edu/publications/constraining-dense-hand-surface-tracking-with-elasticity | Abstract only; full text not found openly | P (abstract only) |
| K | Kaifosh, Reardon et al., "A generic non-invasive neuromotor interface for human-computer interaction", Nature 645, 2025 | https://www.nature.com/articles/s41586-025-09255-w | Search summary of the abstract only | U |

## 3. Findings

### 3.1 Per-user calibration: what is estimated, from how much data

**MEgATrack (A), sec. 3.6 and 5.1. Level P.**
- The hand model is a kinematic skeleton with **26 DOF: 6 global (R, t) and 4 rotational DOF per
  finger**, 21 keypoints (MCP, PIP, DIP, tip per finger, thumb has 3, plus wrist and palm centre),
  each keypoint fixed in the local frame of one bone; mesh rigged with linear blend skinning (sec. 3.1).
- Calibration estimates **one global scale parameter phi, shared between left and right hands**.
  Not per finger, not per bone (sec. 3.6).
- Method: sample frames where either hand is seen in **stereo**; jointly minimise a multi-frame
  2D keypoint reprojection error, min over (theta_1..theta_n, phi) of sum_t E_2D(theta_t, phi).
  "Solving for pose and scale jointly is key here so the optimizer can adjust the distance to
  compensate for scale." Levenberg-Marquardt; the Jacobian is block-diagonal (one block per frame
  plus the shared phi), so each step is O(n) in frames.
- Trigger and duration: the headset's on-head sensor tells them a new user may be present; calibration
  "takes ~5 seconds". Offline evaluation uses the **first 100 frames** then re-tracks with the scaled model (sec. 5.1).
- Why: "In a single image, there is an inherent ambiguity between the size of a user's hand and its
  distance from the camera." Monocular error depends far more on scale than stereo (sec. 5.2).
- Numbers, Table 1 (MKPE, mm; KeyNet):

  | hand model | stereo | monocular |
  |---|---|---|
  | generic (default) | 19.7 | 38.8 |
  | calibrated (scale solved in stereo) | 11.4 | 15.6 |
  | scanned (3D scan of the user) | 11.0 | 15.7 |

  So one scalar recovers almost all of the gap to a full scan. Self-declared limit (sec. 6): "Our
  hand scale calibration is limited to varying a single parameter of the hands (scale), which may
  not deliver sufficient accuracy for some scenarios."

**UmeTrack (B), sec. 3.1, 3.3, 5.3; repo (C). Level P.**
- Skeleton H: 20 joints, each a rest position and a rotation axis (one hinge angle each), plus a
  6-DOF root; skeleton is encoded as a 120-number vector (20 joints x (3 position + 3 axis)) fed to
  the network (sec. 3.1-3.2). The repo's model has 22 joint entries (20 finger + 2 wrist), 21
  landmarks, 788-vertex mesh (`dataset/generic_hand_model.json`, keys and shapes).
- Calibration is again **one hand scale applied to a reference skeleton**: "We pose the hand skeleton
  calibration problem as a hand scale calibration task similar to [Han et al. 2020]... Calibration of
  more parameters for a hand similar to [Romero et al. 2017] will be a future extension" (sec. 3.3).
- The scale is **regressed by the network** (Regressor-U), not optimised, and **needs multi-view
  input**: "single-view data inherently carries scale ambiguity, making scale calibration an
  ill-posed problem" (sec. 3.3).
- Frames used: "we calibrate the hand scale by averaging scale predictions of the **first 30
  frames**" (sec. 5.3). Code agrees: `run_eval_unknown_skeleton.py` line 151 `n_calibration_samples = 30`;
  lines 55-78 collect one scale per tracked hand per frame, only from frames with **at least 2
  views** (`min_num_crops=2`, line 63), take `np.mean`, and build the model with
  `scaled_hand_model(generic, mean_scale)`; line 104-105 then resets tracking history and re-tracks.
- `scaled_hand_model` (`lib/common/hand.py` lines 59-90) multiplies joint rest positions, landmark
  rest positions and mesh vertices by the one scalar; rotation axes and joint limits are unchanged.
- Expected range: `lib/models/regressor.py` lines 107-114, comment: "The calibrated skeleton scale
  values are 0.8~1.2"; the network predicts log scale (-0.22 to 0.18) and exponentiates.
- Numbers (MPJPE mm, separate-hand / hand-hand), paper Table 3: known skeleton 9.4 / 10.5;
  unknown skeleton (scale calibrated) 11.2 / 12.0; MEgATrack baseline unknown 12.9 / 13.6.
  The README (C) revises these: "The skeleton calibration has been improved compared to when we
  published the paper": unknown skeleton 10.0 / 10.9 MPJPE, known 9.4 / 10.6. So calibration costs
  about 0.6 mm over the scanned skeleton in the revised code.
- Ground-truth skeletons in the dataset come "from a scanning system" for each of 53 users (sec. 4).

**MANO (I), for comparison. Level P (parts read).** A richer shape model than Meta uses: shape blend
shapes B_S(beta) = sum beta_n S_n, the S_n principal components of registered hand shapes; joint
locations J(beta) regressed linearly from the mesh (sec. 3, eq. 4). Learned from about 1000 scans of
31 subjects (abstract), 2018 scans in total, left hands mirrored to right (data section). The number
of shape components used in the released model was not confirmed in the text read (stays U: 10 is
the commonly quoted figure). UmeTrack names MANO-style multi-parameter calibration as future work.

### 3.2 Staying stable: occlusion, rotation, fast motion, filtering, joint limits

**MEgATrack pipeline (A), Fig. 2, sec. 3.3-3.5. Level P.**
1. Detection-by-tracking: extrapolate the pose from the last two frames,
   theta_hat_t = 2 theta_(t-1) - theta_(t-2), project the 21 keypoints into each camera, use the
   minimum enclosing circle as the crop. DetNet (regresses centre, radius and confidence for each of
   two hand slots; boxes only when confidence > 0.5) runs only when a hand is not tracked, on one
   camera per frame, round robin. Re-acquisition "within two timesteps". Benefit: temporally smooth
   boxes (Table 2: per-camera precision/recall 0.93-0.94 without tracking vs 0.98-1.0 with).
2. KeyNet: 96 x 96 crop (box enlarged 20%) **plus the 21 extrapolated keypoints (63 numbers) as an
   extra input**; outputs 21 2D heatmaps (18 x 18) and 21 1D relative-distance heatmaps. Zeroes when
   not tracked. Trained with Gaussian noise on the keypoint input, and 10% of samples using the pose
   from 20 frames ago, so the network does not just copy the prior (sec. 5.1). Without the noise
   (KeyNet-N) error rises to 17.6 / 29.7 mm from 11.0 / 15.7 mm.
   Training augmentation also wipes rectangles at the image border to simulate out-of-frame hands.
3. Model fit per frame: theta = argmin E_2D + w1 E_dist + w2 E_temporal, with
   E_2D = sum ||Proj_j(p_i(theta)) - p_hat_ij||^2 over keypoints and views,
   E_dist on relative distances, and **E_temporal = ||theta - theta_(t-1)||^2**, w1 = 0.04,
   **w2 = 20**. "This term assumes a constant position motion model, as we found that a constant
   velocity model tends to overshoot during fast hand motion." Levenberg-Marquardt, initialised from
   the previous valid pose or a neutral pose (sec. 3.5).
- Occluded fingers: KeyNet "tend[s] to jitter, particularly for occluded fingers, because temporal
  consistency is not enforced" without the history input; the history input fixes this
  (Fig. 7 out-of-frame thumb; Fig. 8 two-mode predictions resolved across views). The paper does not
  describe per-joint confidence weights in the fit (not stated; not assumed).
- Joint limits: not stated in A's text.
- Accuracy and smoothness by motion type (Table 3, MKPE mm / MKA): finger motion 9.4 / 2.1;
  hand-hand 11.4 / 2.2; slow 11.8 / 3.8; fast 14.7 / 5.9.
- Failure cases (sec. 5.6-5.7, Fig. 13): complicated hand-hand interactions, uncommon egocentric
  viewpoints, hand-object occlusion ("fails catastrophically when an object severely occludes a hand").
- Runtime: 60 Hz on a GTX 1080 PC, ~60 ms system latency; 30 Hz on Snapdragon 835 with DSP models.

**UmeTrack (B, C). Level P.**
- End-to-end: crops (perspective "virtual cameras" per hand, 96 x 96) -> per-view features ->
  FTL multi-view fusion -> **recurrent temporal module** (conv RNN, hidden memory per hand) ->
  regressor outputs 20 joint angles + wrist transform (+ scale in Regressor-U); mesh by LBS.
- Occlusion: "The temporal module ... serves as the key to handling hands under severe occlusions"
  (sec. 3.2); Fig. 6, hand behind paper: without it the model "completely fails" at frame t.
- Temporal loss (eq. 6): L1 of the second difference x_(t+1) + x_(t-1) - 2 x_t of joint angles and
  root, weight 0.05. Table 2: full model without/with it: MPJPE 9.3 / 9.4 mm, MPJPA (jitter)
  3.52 / 2.61. A **One-Euro filter** tuned to the same jitter gave 10.1 mm MPJPE, so the learned
  smoothness beat post-filtering by 0.7 mm at equal jitter.
- Memory is carried across camera motion: previous memory features are warped by the relative
  camera transform (`lib/models/temporal.py` lines 51-78); memory is zeroed for a hand that was not
  valid last frame (`use_memory` from `_valid_tracking_history`, `lib/tracker/tracker.py` 225-236),
  and history is reset entirely when a frame has no hands (lines 147-150, 175-178).
- Wrist pose is solved from predicted rigid points by Procrustes alignment (`regressor.py`
  `decode_wrist_xfs_svd`, lines ~88-104).
- Pinch: hinge loss on thumb-index tip distance, eps1 = 0.01 m, eps2 = 0.02 m (eq. 7-8);
  precision/recall 97.3 / 97.3% vs 96.5 / 95.0% for MEgATrack (Table 4).
- Joint limits: present as data, `joint_limits` (22 x 2, radians) in `generic_hand_model.json`.
  Examples read: finger distal-chain hinges 0 to 1.88 and 0 to 1.43 rad; finger spread joints
  about -0.29 to 0.29 up to -0.69 to 0.49; wrist entries +-0.785. In the released code they are used
  only to build a neutral pose (`perspective_crop.py` lines 19-24: midpoint of the limits); the
  network is not shown clamping to them. These numbers are under CC BY-NC (see 3.4): treat them as a
  plausibility reference, not something to copy.
- Self-declared limits: hand-hand interactions remain a challenge; "less capable of precise
  localizations" than the multi-stage method (crossing at 9.5 mm on the PCK curve); suggests adding
  heatmaps and numerical optimisation back in (Limitations).

**Official product posts (E-H). Level P for what they say; they give no method detail.**
- Hands 2.0 (2022-04-19): "re-architected with a new computer vision and machine learning
  approach"; deep learning to "better understand hand poses when the device's cameras can't see the
  full hand or when the hand is moving quickly"; thumbs-up with fingers hidden by the palm; crossing
  hands, clapping; "step-function improvement in tracking continuity". Nothing on calibration or filtering.
- Hands 2.1 (2023-01-19): "reduce tracking loss and predict future positions better"; faster
  recovery after hands leave the field of view; reduced jitter in fast movement; new ML pinch.
- Hands 2.2 (2023-08-21): latency down "up to 40% in typical usage and up to 75% during fast
  movement"; Fast Motion Mode, "an evolution of high-frequency tracking".
- v83 / Hands 2.4 (2025-12-16): faster re-acquisition, "Advanced Motion Upsampling",
  "Optimized Fast Motion Filters", "Wide Motion Mode" that shows "plausible hand poses even when the
  hands are outside the headset's field of view".
- Reading: the product posts confirm the direction (learned priors for occlusion, prediction,
  filtering tuned for latency) but publish no numbers on calibration or filter design.

**Smith et al. 2020 (J). Level P, abstract only.** Couples a vision-based tracker with a
physically based deformable (elastic) hand model to track through self-contact and self-occlusion,
one or two hands. Multi-camera capture-quality work, not a real-time headset method; not useful for
a single-camera browser tracker beyond the idea that a physical prior can carry hidden surfaces.

### 3.3 Handedness and identity over time

- MEgATrack (A, sec. 3.3): DetNet has **two fixed output slots, left and right**, each with its own
  confidence; the loss sums over i in {left, right}. Once detected, the hand is kept by
  detection-by-tracking (the extrapolated pose of that hand gives the next crop), so identity
  persists through tracking, not a per-frame classifier. KeyNet only predicts a **left** hand; the
  right hand is mirrored on input and output (sec. 3.4). Ground-truth tooling notes left/right
  disambiguation as a case the semi-automatic labelling had to handle (sec. 4, around Fig. 6).
- UmeTrack (C): hands are indexed LEFT_HAND_INDEX = 0, RIGHT_HAND_INDEX = 1 (`hand.py` lines 16-17);
  right-hand crops are mirrored (`perspective_crop.py` line 155, `mirror_right_hand`), the network
  predicts left hands only and the x axis of the right wrist transform is flipped back
  (`umetrack_model.py` lines 76-89). Temporal memory is kept per hand index.
- Counter-evidence and limit: the released UmeTrack code **assumes the hand ROI and identity are
  given**. Evaluation builds crops from ground-truth poses (`run_eval_unknown_skeleton.py` lines 56-64,
  `gen_crop_cameras(..., gt_tracking, ...)`). Maintainer, issue #7 (2023-05-17): "we do rely on a
  detection network which can predict the hand ROI... The detection network is separate from this
  paper and we didn't include its evaluations/code"; issue #5 (2023-05-20): "We did use the same
  detection model as the MegaTrack paper... We currently don't have any plan to release the
  detection model." So nothing open from Meta shows how handedness is re-established after loss
  beyond MEgATrack's two-slot DetNet.

### 3.4 Licence and limits of the repository

- UmeTrack is **CC BY-NC 4.0**; maintainer, issue #4 (2023-05-11): "it covers the entire project
  including both the code and the model weights." Incompatible with this repository's rules
  (CLAUDE.md "Third-party libraries": never non-commercial terms). Method only; no code, weights,
  data or numeric tables (such as `joint_limits`) copied.
- Issue #5: the pretrained model was "strictly trained on the dataset available in this repo" and
  not validated on other camera layouts.
- Issue #10 (asking for the inverse-kinematics code from 3D points): closed with no maintainer answer.
- Open issues #9, #11-#16 are questions about training, the pinch loss and data generation; none
  reports a calibration failure (nobody outside Meta can run the full tracker without the detector).

### 3.5 sEMG wristband (K). Level U.

Search summary of the Nature 2025 abstract: generic decoders work across people without per-user
calibration; personalising the handwriting decoder improves it by 16% (the 2024 preprint said up
to 30%). It is about EMG, not camera hand shape; it only supports the general pattern "generic model
first, optional personalisation later". Not read in full; stays U.

## 4. Alternatives compared (what "calibration" can mean)

| Approach | Who | Parameters | Data | Needs | Gain reported |
|---|---|---|---|---|---|
| One global scale, joint LM fit over frames | MEgATrack | 1 (shared by both hands) | ~5 s, 100 frames offline | stereo views, 2D keypoints | 19.7 -> 11.4 mm stereo; 38.8 -> 15.6 mm mono |
| One global scale, network-regressed, averaged | UmeTrack | 1 per hand sample, averaged | 30 frames with >= 2 views | multi-view, trained regressor | 12.9 -> 11.2 mm (paper), 10.0 (README) vs 9.4 known |
| Full shape space (PCA betas) | MANO (not Meta) | ~10 (U) | fitting to scans or images | a shape model; licence | not measured by Meta; named future work |
| Scanned skeleton | both, as ground truth | all bone lengths | 3D scanner | hardware | 11.0 mm stereo (A) |

## 5. What a single-RGB-camera browser app can reuse (method only)

1. **Calibrate one global scale first, not per-bone lengths.** Meta's own shipped research uses one
   scalar and recovers almost all of the error of a full scan. Bound it to about 0.8-1.2 of a
   reference hand (UmeTrack's stated range).
2. **Scale is unobservable from one view by itself** (both papers say so explicitly). A single
   webcam needs a second cue: a known-size object or gesture, the face or screen as a reference,
   a depth/size prior from a learned model (MediaPipe's world landmarks are metric-ish but
   model-guessed), or user entry of hand length. Plan for this; do not claim per-user metric scale
   from a monocular fit alone.
3. **Collect over many frames, fit pose per frame and the shared scale jointly** (MEgATrack's
   multi-frame LM with block-diagonal Jacobian), or average per-frame estimates (UmeTrack, 30 frames).
   Use only good frames (both papers gate on view count; for one camera, gate on landmark confidence
   and an open, frontal hand). Re-calibrate on a "new user" event; store per profile.
4. **Kinematic fit with a constant-position temporal prior**: minimise reprojection error plus
   w * ||theta - theta_prev||^2, warm-started from the previous pose; Meta found constant velocity
   overshoots on fast motion. Occluded joints are then filled by the skeleton plus the prior.
5. **Feed the predicted pose back into the next frame's detection crop** (detection-by-tracking:
   extrapolate 2 theta_(t-1) - theta_(t-2), crop around the projection; re-detect only when lost).
6. **Smoothing**: UmeTrack shows a learned temporal model beats a One-Euro filter at equal jitter,
   but we cannot train one; a One-Euro filter on joint angles (not raw 2D points), tuned on MPJPA-like
   jitter, is the reusable fallback. Measure jitter as mean second difference of keypoints
   (MKA / MPJPA formulas, A sec. 5.2, B eq. 10).
7. **Handedness**: keep a per-slot identity carried by tracking; mirror to one canonical hand for
   fitting; reset history when a hand is lost for a frame (UmeTrack) rather than guessing.
8. **Joint limits** as box constraints in the fit are plausible (UmeTrack's model carries them);
   values must come from an open anatomical source, not the CC BY-NC file.

## 6. Search log

| Where | Query / action | What came back | Kept / set aside |
|---|---|---|---|
| WebSearch | UmeTrack arxiv 2211 | arXiv 2211.00099, Meta PDF, repo | kept |
| git clone | facebookresearch/UmeTrack | commit e263ec0, CC BY-NC 4.0 | kept, text only |
| arXiv PDF | 2211.00099 -> pdftotext | full paper | kept |
| arXiv API | MEgATrack; "Constraining Dense Hand Surface" | nothing | set aside |
| WebSearch | MEgATrack pdf | ai.meta.com page, typeset.io copy | ai.meta.com kept, PDF fetched from its link |
| GitHub API | UmeTrack issues | blocked for this session | used HTML issue pages instead |
| GitHub web | issues list, #4 #5 #7 #8 #10 | maintainer answers quoted above | kept |
| WebSearch | Smith 2020 elasticity pdf | CMU RI page, aggregators | abstract only kept; aggregator PDFs not used |
| WebSearch | Hand Tracking 2.0 / 2.2 | Meta developer blog posts, press | blog posts kept; press (UploadVR, RoadtoVR, Android Central) set aside |
| WebFetch | four Meta blog posts | read 2026-12-14 | kept |
| arXiv PDF | 2201.02610 (MANO) | full text, parts read | kept |
| WebSearch | Nature 2025 sEMG personalisation | abstract summaries, CSHL repository PDF | U only, not read |

Counter-evidence searched: repository issues (failures, limits), each paper's limitations and failure
sections, and whether the released code really tracks end to end (it does not: needs a detector).

## 7. Confidence

- One global scale, its data budget (A: ~5 s / 100 frames; B: 30 frames, >= 2 views): high (P, text and code agree).
- Error before/after calibration: high for Meta's hardware; transfer to one RGB webcam unknown.
- Constant-position prior with w2 = 20, w1 = 0.04: high as published; weights depend on their units
  and keypoint scales, so not directly reusable as numbers.
- What ships today on Quest (Hands 2.x): low on method; posts give outcomes, not design.

## 8. Still open (U or unread)

- MANO's released number of shape components (10) and its licence terms: U here.
- Smith et al. 2020 full text: unread.
- sEMG Nature 2025: abstract via search only (U).
- Any Meta patents on hand scale calibration or handedness: not searched in this pass.
- How Hands 2.x calibrates (if at all) per user, and its filters ("Optimized Fast Motion Filters"):
  unpublished; nothing beyond the blog wording.
- UmeTrack supplementary document (layer details): not read.
- Whether MEgATrack's fit applies joint limits or confidence weights per keypoint: not stated in the text read.
