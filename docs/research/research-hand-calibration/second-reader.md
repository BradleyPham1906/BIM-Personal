# Second reader: hand calibration research (meta.md, fitting.md, practice.md)

Independent re-check of every fact the code will use, read in the primary source by the second reader on
2026-12-14. The first-reader notes were not trusted; each item below was fetched and read here. Downloads were
kept in a scratch folder outside the repository and not committed.

Verdicts: CONFIRMED, CORRECTED (with the right value or wording), NOT CONFIRMED (the source does not say it),
NOT CHECKED (could not be reached).

## 1. MediaPipe Hand Landmarker (google-ai-edge/mediapipe, Tasks)

| Claim | Verdict | Source read (2026-12-14) |
|---|---|---|
| World landmarks are in metres | CONFIRMED | `mediapipe/tasks/web/components/containers/landmark.d.ts` (master) lines 44-47: "The landmark coordinates are in meters. z represents the landmark depth, and the smaller the value the closer the world landmark is to the camera." Tasks guide, https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker : "21 3D keypoints per hand in real-world meters". |
| Origin at the hand's approximate geometric centre | CONFIRMED | Legacy guide `docs/solutions/hands.md` at tag v0.10.3, lines 210-214: "real-world 3D coordinates in meters with the origin at the hand's approximate geometric center." (The file is gone from master.) The Tasks guide says "with the origin at the hand's geometric center". |
| Rotation follows the camera's orientation | PARTLY CONFIRMED | No source states the axes outright. landmark.d.ts lines 46-47 say world z grows away from the camera, which implies camera-aligned axes. Treat the axis convention as something to measure, not as documented. |
| Their scale is a model prior, not the user's size | NOT CONFIRMED (inference, consistent with the source) | Model card "Hand Tracking (Lite/Full) with Fairness, Oct 2021" (PDF from https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full): "21 3-dimensional metric scale world landmarks. Predictions are based on the GHUM hand model"; "3D metric x, y, z coordinate values estimate is provided using synthetic data, obtained via the GHUM model (articulated 3D human shape model) fitted to 2D point projections." Nothing says the scale adapts to the user, nor that it does not. From one image hand size and distance cannot be separated, so a learned prior is the likely cause, but this is the reader's inference. fitting.md's planned in-app measurement is the right test. |
| Tasks API: Left/Right is the subject's own hand for an unmirrored image | CONFIRMED | `mediapipe/tasks/web/vision/hand_landmarker/hand_landmarker_result.d.ts` (master) lines 33-35 and 41-43; `mediapipe/tasks/python/vision/hand_landmarker.py` (master) lines 253-255: "Left and Right handedness correspond to the subject's hands, not the viewer. Passing a horizontally mirrored image will invert these outputs." Same wording on the Tasks guide. Note: this sentence is in none of the tags v0.10.1 to v0.10.30 that were checked; it was added on master later (consistent with fitting.md's issue #6376, a documentation-only change). |
| The convention changed in v0.10.5 | CONFIRMED | Release notes, https://github.com/google-ai-edge/mediapipe/releases/tag/v0.10.5 , "Framework and core calculator improvements": "Swap left and right hand labels." (no issue number on that line; the issue #4724 link in fitting.md was not re-checked). Code: `mediapipe/tasks/cc/vision/hand_landmarker/hand_landmarks_detector_graph.cc`, label map: at v0.10.3 lines 145-146 index 0 = Left, 1 = Right; at v0.10.5 lines 145-146 index 0 = Right, 1 = Left; master lines 142-143 the same as v0.10.5. (No v0.10.4 tag file was served.) The legacy Solutions guide (v0.10.3 hands.md lines 224-226) assumed a mirrored selfie image, the opposite convention. |

## 2. Finger joint ranges of motion (degrees)

Source: Lee and Jung, "Ergonomic Evaluation of Biomechanical Hand Function", Safety and Health at Work 6 (2015)
9-17, PMC4372184, Table 3 "Range of motion of finger flexion", read from the NCBI efetch full-text XML
(https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&id=4372184 ; Europe PMC returned 503).
Table 3 compiles Swanson, Becker and Thakor, Chao et al., Hume et al., Degeorges and Oberlin, Yoshida et al.,
Zheng and Li; the last column is mean (SD).

| Claim | Verdict | Table 3 value |
|---|---|---|
| MCP flexion 80-87 | CONFIRMED | index 80 (13), middle 85 (15), ring 87 (16), little 86 (17) |
| PIP flexion 104-107 | CONFIRMED | index 104 (5), middle 107 (6), ring 107 (3), little 104 (6) |
| DIP flexion 66-70 | CONFIRMED | index 68 (11), middle 70 (12), ring 66 (9), little 69 (10) |
| Thumb CMC flexion 49 | CONFIRMED | 49 (6), from Chao 52.9 and Zheng and Li 45 |
| Thumb MCP flexion 61 | CONFIRMED | 61 (14), from Hume 56, Yoshida 77, Zheng and Li 50 |
| Thumb IP flexion 81 | CONFIRMED | 81 (1), from Yoshida 81, Zheng and Li 80 |

Source: Bullock, Borras, Dollar, "Assessing Assumptions in Kinematic Hand Models: A Review", IEEE BioRob 2012,
https://www.eng.yale.edu/grablab/pubs/Bullock_BIOROB2012.pdf .

| Claim | Verdict | Text |
|---|---|---|
| MCP extension up to 30-40 | CONFIRMED | "The active flexion range is about 90° and extension can be up to 30-40°. Passive extension can reach 90° for some individuals." |
| MCP abduction about 30 | CONFIRMED | "The abduction-adduction range is about 30°." |
| Location | CORRECTED | The passage is in section III.C.1, "Finger Models and Assumptions, 1) Metacarpophalangeal (MCP) Joints", not section II.B as fitting.md says. Bullock's MCP flexion is "about 90", higher than Lee and Jung's means; use Lee and Jung for flexion and say so. |

## 3. ANSUR II hand length percentiles

Recomputed here from https://tools.openlab.psu.edu/publicData/ANSUR_II_MALE_Public.csv (4082 rows, sha256
0547aea0170e5293de519389981135e75803f02e6d40c77ace740decc0caac64, same file as fitting.md) and
`ANSUR_II_FEMALE_Public.csv` (1986 rows, sha256 ed7e800aa97a4d42f8286b988be2fe1883a2e789588169db959864b707d1757a),
linked from https://www.openlab.psu.edu/ansur2/ . Column `handlength`, millimetres; percentiles by linear
interpolation; unweighted sample.

| Claim | Verdict | Recomputed |
|---|---|---|
| Men p1-p99 172-218 mm | CONFIRMED | mean 193.3, SD 9.9, min 164, p1 172, p5 177, p50 193, p95 210, p99 218, max 239 |
| Women p1-p99 160-207 mm | CONFIRMED | mean 181.1, SD 10.1, min 145, p1 160, p5 165, p50 180, p95 199, p99 207, max 220 |

Also checked: `handbreadth`/`handlength` ranges 0.372-0.549 (men) and 0.346-0.503 (women), so fitting.md's bound
0.34-0.55 covers every person in the sample. The sample is military and unweighted; say so wherever the bounds
are quoted.

## 4. MEgATrack and UmeTrack

MEgATrack: Han et al., ACM TOG 39(4) 2020, DOI 10.1145/3386569.3392452, PDF linked from
https://ai.meta.com/research/publications/megatrack-monochrome-egocentric-articulated-hand-tracking-for-virtual-reality/ .

| Claim | Verdict | Source |
|---|---|---|
| Table 1 MKPE (mm), KeyNet + generic 19.7 stereo / 38.8 mono | CONFIRMED | Table 1, bottom section |
| KeyNet + calibrated 11.4 / 15.6 | CONFIRMED | Table 1, bottom section |
| KeyNet + scanned 11.0 / 15.7 | CONFIRMED | Table 1, middle and bottom sections |
| Calibration solves one global scale | CONFIRMED | Section 3.6 "Solving for hand scale": "We augment the pose with an additional global scale parameter phi (shared between left and right hands) and minimize a multi-frame version of E2D", pose and scale solved jointly with Levenberg-Marquardt over frames where the hand is in the stereo region. Section 5.1: calibration starts when the headset detects a new wearer and "takes ~5 seconds"; offline it uses "the first 100 frames". Conclusion: "Our hand scale calibration is limited to varying a single parameter of the hands (scale)". Note: the one scale is shared by both hands. |

UmeTrack: Han et al., SIGGRAPH Asia 2022, https://arxiv.org/pdf/2211.00099 ; code
https://github.com/facebookresearch/UmeTrack at commit e263ec0844abf73457468a050a75853444d33d69.

| Claim | Verdict | Source |
|---|---|---|
| Range 0.8-1.2 in regressor.py | CONFIRMED | `lib/models/regressor.py` lines 107-114, `decode_skel_scales`: comment "In general, The calibrated skeleton scale values are 0.8~1.2. The log scale values predicted by the network will be -0.22~0.18", then `torch.exp(log_scales)`. It is a comment describing the data, not a clamp in code. |
| Scale averaged over the first 30 frames | CORRECTED | `run_eval_unknown_skeleton.py` lines 55-77 and 151: the mean of the first 30 per-hand scale samples (`n_calibration_samples = 30`), one sample per tracked hand per frame, both hands pooled, so 30 samples can be as few as 15 frames. It is in the evaluation script, not the tracker. The paper (sec. 3.3, "Calibration for unknown hand skeleton") describes scale calibration "similar to [Han et al. 2020]" via Regressor-U and multi-view features, and does not give the 30. |

## 5. One Euro filter on orientation

Casiez, Roussel, Vogel, "1 Euro Filter", CHI 2012, https://inria.hal.science/hal-00670496/document , section
"Tuning and Applications": "Rotational input uses a similar tuning process, but rotation axis and angle are
filtered separately." That is the whole of what the paper says about rotation. CONFIRMED as the only statement;
it gives no quaternion method. fitting.md's choice to filter the fit's joint angles and the root rotation is
the app's design, not the paper's. Also confirmed in the same section: tuning sets beta = 0, adjusts fcmin with
the part steady, then raises beta while moving fast; the derivative cutoff is a fixed 1 Hz.

## 6. WebXR Hand Input (immersive-web/webxr-hand-input, index.bs, branch main)

Read from https://raw.githubusercontent.com/immersive-web/webxr-hand-input/main/index.bs (518 lines).

| Claim | Verdict | Line |
|---|---|---|
| Explicit consent required | CONFIRMED | Line 484: "the User Agent MUST ask for explicit consent from the user at session creation time." |
| Joint radius | CONFIRMED | Line 214: radius of "a sphere placed at its center so that it roughly touches the skin on both sides of the hand"; tips "SHOULD have an appropriate nonzero radius". Line 476: in metres. Line 478: "MUST set radius to an emulated value" if the device cannot measure it. |
| Data must not identify users | CONFIRMED | Lines 486-488: "Data returned from this API, MUST NOT be so specific that one can detect individual users. ... the User Agent MUST anonymize this data". |
| Advice against mapping to a static hand model | CORRECTED | The spec says the opposite. Note at line 498: "If the UA uses rounding, each joint must not be rounded independently. Instead the correct way to round is to map each hand to a static hand-model." Line 497: "Noising is discouraged in favour of rounding." So a browser may hand every user the same bone lengths; practice.md section 2.4 already reads it this way. Any wording in the plan that says the spec advises against a static model must be fixed. |

## 7. Apple Human Interface Guidelines, Immersive experiences, "Displaying virtual hands"

Read from the HIG's data file https://developer.apple.com/tutorials/data/design/human-interface-guidelines/immersive-experiences.json
(the page https://developer.apple.com/design/human-interface-guidelines/immersive-experiences).

| Claim | Verdict | Text |
|---|---|---|
| Fade out on tracking loss rather than freeze | CONFIRMED | "If there's an interruption in hand-tracking data, fade out virtual hands and reveal the viewer's own hands. Don't let the virtual hands become unresponsive and appear frozen. When hand-tracking data returns, fade the virtual hands back in." |
| Avoid virtual hands larger than the user's | CORRECTED (wording) | The HIG says "Use caution if you create virtual hands that are larger than the viewer's hands. Virtual hands that are significantly bigger than human hands can prevent people from seeing the content ... and can make interactions feel clumsy", and can seem "too close to the viewer's face". It is a caution, not a prohibition; quote it as such. |

## Not checked

- MediaPipe issue #4724 (named in fitting.md as the cause of the v0.10.5 swap) and the commit history of the
  handedness files: the GitHub API refused this session for that repository, so the change was confirmed by
  comparing the tagged files and the release note instead.
- Hume 1990 and the other studies behind Lee and Jung's Table 3 were not reopened; the table itself is the
  source the code uses.
