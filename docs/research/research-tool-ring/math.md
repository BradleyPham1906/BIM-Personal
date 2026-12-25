# V370 tool ring (V368 while it was written): the math, the sources and the measurements (a reader's note)

> Second reader, 2026-12-25: its corrections to this note (among them the fingertip scatter, which has no source, and
> the filter's 12.4 px) are in `second-reader.md`; the main note, `../research-tool-ring.md`, carries them.

Written by Claude (a research reader for V368, now V370), 2026-12-24, for `docs/research/research-tool-ring.md`. It answers the
five questions of the math brief (placement, stability, selection geometry, activation, depth and size) with
derivations, primary sources and experiments run here. Scripts and raw results: `docs/research/experiments/tool-ring/`.
Evidence levels: P (read in the source itself, or measured here), S (a dependable secondary source, the gap said),
U (a search summary only; planning, never code). Status: complete, 2026-12-24.

## 1. Summary of findings

Each finding gives its evidence level and a confidence (high, medium, low). Section 4 turns them into the design.

1. **The app's palm-facing flag is inverted.** `bimHtFeed` passes MediaPipe's label, which names the user's right hand
   'left' in the mirrored picture (171 of 171 frames, E1), to `bimHdPalmFacing`, whose convention is the user's own
   hand. Against the truth it agreed in 19 % of 886 held frames as called and in 89 % with the user's hand (Table
   E1-4). P (code read and measured); high.
2. **The inverted flag also gates the pinch** (`pinch: !palm && ...`), so today a pinch is blocked with the palm to
   the camera and allowed with the palm to the user, the reverse of the intent. P (code read); high.
3. **The steadiest anchor is MediaPipe's own palm centre in the picture**: it moved a median of 1.6 px against the hand
   through turns up to 60 degrees (90th percentile 5.8, largest 12.9), about 3 times less than the app's 3D fit and up
   to 10 times less than a point beside the hand (Table E1-1). P (rendered hands); high for the ranking, medium for the
   pixels.
4. **The palm's normal and depth measure poorly from one webcam; its roll in the picture measures well**: normal
   residuals 9.8 / 42.6 / 72.6 degrees, depth 16.5 / 105.6 / 168.5 mm, roll 1.2 / 5.0 / 8.6 degrees (median / 90th
   percentile / largest, Table E1-1). A ring tilted by the normal or sized by the live depth would swing and pulse.
   P; high.
5. **The tracker's One Euro beta (0.5 per m/s) is about 17 times below Casiez's tuning**, so the filter acts as a fixed
   1 Hz low-pass: 35 px of lag at 320 px/s against 13 (Table E1-3), 20 degrees behind a hand turning 180 degrees a
   second against 6. Filtering each axis alone bends a fast move's direction by up to 3.19 degrees; a vector filter
   does not (E2). P (measured and derived); medium-high.
6. **Choosing by direction from a frozen centre beats a wrist dial by a wide margin**: 1.3 to 3.4 % wrong at 8 items
   against 13.6 to 26.2 % (E2). Pointing with the other hand was the most accurate (0.0 to 0.5 %) but needs two hands
   close in the picture and a dwell. P (simulation, closed form, pen marking-menu data); high for the ranking, medium for
   the rates.
7. **Errors climb steeply past 8 items, and the human's aim, not the tracker, sets them**: at the middle aim, 0.1 to 0.4
   % at 6, 1.3 to 3.4 % at 8, 9.9 to 15.1 % at 12; E1's tracker adds 0.1 point at 8. The closed form P = 2 [1 - Phi((180
   / N) / sigma)] matches the simulation within 0.3 points (0.7 for the noisiest tracker). Pen marking menus agree
   (breadth 8 at most for over 90 % at depth 2, Zhao et al.). P; high for the shape, medium for the absolute rates (the
   aim of a hand in the air is assumed).
8. **Hysteresis of 5 degrees on the sector edges and 0.1 of the radius on the rings removes the highlight's flicker**
   (0.62 to 0.009 changes a trial at worst) without changing the errors (within 0.4 points) (E2). P; high.
9. **Per frame, "the palm within 45 degrees of the camera, the hand open" is right**: no wrong openings in 754 frames
   and no misses of the 56 that truly faced and were truly open (E3); the measured angle reads tilt low, so 45 measured is
   about 60 true, and 30 degrees made 30 wrong openings. The palm toward the camera is the best-measured pose (median
   error 9.4 degrees within 30, E1); palm up is edge-on, and tipped back the hand is lost (all 36 frames at -90) or
   mislabelled (-45 to -75). P (rendered hands); medium-high.
10. **Finger straightness tells open hands from closed ones, but not a relaxed hand from a flat one**: the open test
    passed 0 % of fists and pointing hands, 10 % of half-closed hands, 26 % of grips, 88 % of flat and 84 % of relaxed
    hands; MRTK's flat-hand test separates less well (E3). P; high.
11. **No static palm gate meets one false opening a minute in modelled ordinary use**: 4.6 to 22 a minute, 9.2 to 9.6
    at a 0.5 s hold, mostly from a relaxed hand resting with its palm to the camera; even without those, 3.6 to 4.1
    (E3). Microsoft's guidance says the same of palm-up alone, and Kohlsdorf and Starner of gestures without a
    push-to-gesture trigger. P for the frames and quotes; the rates are a model; high that a static gate opens too often,
    medium-low for the numbers.
12. **A fist opening into the palm (a bloom), held 0.8 s, came to about the bar**: 0.73 to 0.80 false openings a minute,
    90 to 99 % of deliberate openings caught (E3, a model). A turn of the hand (a flip) did worse in the model, which
    exaggerates turns; DoubleFlip reached under one false positive in eight hours on phones (Ruiz and Li). Model; medium-
    low.
13. **On screen the ring is R x 1.2 H / Z pixels** (k cancels in the app's projection; the flat view draws it as if at
    0.45 m). A 12 cm ring on an 800 px view is 384 to 144 px in radius from 0.3 to 0.8 m; the model hand's fingertips
    reach 11 cm from the palm centre, so about 12 to 13 cm clears them; WCAG 2.2's targets are 44 px (AAA) and 24 px
    (AA). P (code read, arithmetic, one model hand); medium.

## 2. The five questions

### 2.1 Placement: anchor and plane

**The palm frame from the landmarks (derivation, P).** Name MediaPipe's points w (wrist, 0), i (index knuckle, 5), m
(middle knuckle, 9), r (ring knuckle, 13), l (little finger's knuckle, 17). Origin c = (w + i + m + r + l) / 5. Across
the hand a = unit(l - i); along it u = unit(m - w) made orthogonal to a; raw normal n_raw = (i - w) x (l - w) (the
same as `bimHdPalmFacing`'s (j6 - j0) x (j21 - j0) on the 25 joints, since `bimHdFrom21` puts joint 6 at point 5 and
joint 21 at point 17). In a right-handed frame, for a right hand held palm toward +z with the fingers up, the thumb and
so the index knuckle are on the +x side: i - w = (+p, q, 0), l - w = (-p, q, 0), and the z component of the cross
product is p q + q p > 0, out of the palm. For a left hand, the mirror image, the same formula points out of the back.
So the sign needs the hand's chirality in the frame where the cross product is taken:

- MediaPipe's world frame (x right, y down, z away, of the mirrored picture) is right-handed, and the picture is
  mirrored once, so the user's right hand appears there as a left hand, which is the label MediaPipe gives it ('left';
  V362 E3, and E1 here: 171 of 171 yaw frames of the right model hand). With MediaPipe's own label, the right-hand rule
  gives the out-of-palm normal in that frame.
- The app's camera frame (x right, y up of the mirrored picture, z forward) flips y once more: two reflections are a
  rotation, so a user's right hand is a right hand there, and the out-of-palm normal is n_out = s n_raw with s = +1
  for the user's right hand (MediaPipe's 'left') and -1 for the left. `bimHdPalmFacing` reverses n for its argument
  'left', the user's-own-hand convention its unit tests use (WO-05: a right hand in a right-handed frame), but
  `hand-track.js` passes `side`, MediaPipe's label, so the flag is inverted for both hands. Passing `bimHfUser(side)`
  corrects it. E1 measured it: 19 % agreement with the truth as called, 89 % with the user's hand (Table E1-4; the
  remaining 11 % are poses near the 60 degree threshold). The V276 browser check builds a right hand palm to the
  camera with the thumb on the picture's left and labels it 'right'; MediaPipe labels that picture 'left', so the check
  passes on a pairing the tracker does not produce. `bimHdFrames` (hand-view) works in the world frame with MediaPipe's
  label and is consistent. A plane fitted to the five palm points instead of three gives the same error (E1: median
  18.9 against 19.1 degrees, the same 1.0 degree jitter), so the three-point cross product is enough.

**Anchors compared** (E1, Table E1-1; camera pixels, the error that changes as the hand turns up to 60 degrees, median
/ 90th percentile):

| Anchor | E1 | Practice and guidance |
|---|---|---|
| palm centre c from the picture points | 1.6 / 5.8 px; 0.3 to 1.0 px frame to frame in fast turns | MRTK's AtopPalm zone exists but is not its default; Microsoft lists "above the centre of the palm" as not recommended for a head-worn menu, where the selecting finger would cover the palm (P) |
| wrist (picture point 0) | 2.5 / 10.3 px, worst in pitch | Meta: "Do not anchor menus to the user's wrist"; the wrist "moves naturally during gameplay, which causes accidental triggers" (P) |
| back of the hand (c minus d n_out) | rides on the normal, like the next-but-one row | Microsoft: not on the back of the arm (P) |
| fingertips (centroid) | 2.3 / 5.3 px held, but moves with every pinch (not measured: E1's fingers did not move) | Microsoft: not at the fingertip (P) |
| beside the hand, 8 cm toward the little finger (3D) | 8.9 / 42.9 px; jumps up to 72 px a frame in a fast turn | MRTK HandConstraint's default safe zone UlnarSide, buffer 0.15 (P); XRI's hand menu sample 0.17 m to the side, 0.1 m forward (P); Microsoft "ulnar inside palm" or "ulnar above hand", 13 cm above the palm (P) |
| in front of the palm, 5 cm along n_out (3D) | 12.2 / 44.8 px | none found |

**Planes compared.** A ring locked to the palm's plane takes the normal's error: a median of 10 and a 90th percentile
of 43 degrees within 60 degree turns, frame-to-frame swings up to 35 degrees in a fast turn, and flips near edge-on
(E1-1, E1-2). Worse for a flat screen, a circle in a plane at angle theta to the view projects to an ellipse with minor
axis R cos(theta): at 60 degrees the items are squeezed to half their spacing, and edge-on the ring collapses into a
line. A ring facing the viewer (a billboard) is a circle at every hand orientation and does not use the normal at all.
Practice agrees: MRTK's HandConstraint defaults are rotation `LookAtMainCamera` and offset `LookAtCameraRotation`, which
follow the hand's position and face the viewer (P); HandConstraintPalmUp's `followHandUntilFacingCamera` (default off)
locks to the hand only until the palm is within 60 degrees of facing the camera, then faces the camera (P); Microsoft
billboards the hand menu toward the opposite shoulder (P); Unity XRI's HandMenu follows lazily and faces the user (P).
The in-picture roll (wrist to middle knuckle) is the one orientation that is measured well (median 1.2 degrees, 0.2 to
0.4 degrees frame to frame): it can turn a ring in the screen plane, but a menu chosen by direction should keep north up
so a direction means the same item every time (2.3).

**Follow or freeze.** Meta: spawning from the wrist "is fine, as long as the menu is static once it appears and is
positioned in world space rather than following the wrist", because a menu that follows the hand "shifts position while
the other hand tries to poke it" (P). Microsoft: world-lock the menu when the hand drops or flips, and freeze it when the
other hand comes near (P). MRTK smooths solvers with `Lerp(source, goal, dt / 0.1 s)` (move and rotate lerp times
0.1 s), a first-order lag with a time constant of about 0.1 s (P). XRI's HandMenu follows with a dead zone that widens
from 5 mm to 30 mm over 1 s, so a still hand leaves the menu still and a deliberate move pulls it (P). A ring frozen
where it opened needs no anchor filter at all during selection, and turns the hand into the pointer (2.3).

**Counter-evidence.** Ultraleap's hand controls are "arranged in a grid ... rather than say, following the curve of the
hand", so they "remain easy to quickly read" (P): their designers chose against a curved layout around the hand. Apple:
"If possible, don't anchor content to a person's hands or wrists" (P in V276's `research-xr-interaction/gestures.md`).
Microsoft limits a hand menu to a few buttons because the "attentional cone of vision is roughly 10 degrees" (P).
These argue for a few items, a short life on screen, and a ring that stops following once open.

**Finding.** Anchor at the palm centre from the picture points, draw the ring facing the viewer (north up), and freeze
it when it opens. Level P (measured; MRTK, XRI, Meta, Microsoft read in source); confidence high for the ranking (it
held for both hands in every set) and medium for the absolute pixels (synthetic images).

### 2.2 Stability: the One Euro filter, lazy follow, jitter in pixels

**The filter (P, Casiez, Roussel and Vogel, CHI 2012, Equations 4 to 7 and the appendix).** Each sample is smoothed
as x_hat_i = x_hat_(i-1) + alpha (x_i - x_hat_(i-1)) with alpha = 1 / (1 + tau / T_e), tau = 1 / (2 pi f_c), and the
cutoff rises with speed, f_c = f_cmin + beta |dx/dt|; the speed is taken from the previous filtered value and itself
smoothed at d_cutoff = 1 Hz. The app's `bimHdEuro` follows the reference code (casiez/OneEuroFilter at
`3e2b68b`, P). The paper's tuning: set beta = 0 and lower f_cmin until a still hand is calm, then raise beta until fast
moves do not lag; its example, a mouse cursor on a 109 PPI display, settled at f_cmin = 1 Hz and beta = 0.007 (per
px/s). The paper gives the targets it tuned for: "Jitter should be less than 1mm mean-to-peak, but lag should be below
60 ms", and since a system has "40-50 ms of inherent system lag" that "leaves less than 10-20 ms for the filter" (P).

**Its two costs, derived and checked** (`e2_filter.mjs`, which runs `bimHdEuro` itself; `e2-filter.json`):

- Jitter on a still point. For white noise and a fixed alpha, the output's standard deviation is sqrt(alpha / (2 -
  alpha)) of the input's. At 30 frames a second: 0.308 at 1 Hz, 0.223 at 0.5 Hz, 0.17 at 0.3 Hz. The simulation gives
  0.309 and 0.222 with beta = 0. With beta > 0 the noise raises its own cutoff: Casiez's beta on 1.5 px of noise leaves
  0.324 instead of 0.308, and a calm anchor (0.5 Hz, beta 0.007 per px/s) 0.255 instead of 0.223.
- Lag. Behind a point moving at a steady speed v, a first-order filter lags v tau, so a fixed 1 Hz filter lags 0.159 s
  at any speed (159 mm at 1 m/s; simulated 159.2). With beta, tau falls as v rises, and the lag distance is at most
  v / (2 pi (f_cmin + beta v)) < 1 / (2 pi beta); the reference implementation's speed estimate (from the lagging
  filtered value) overshoots, so the simulated lag is smaller still: the app's values give 13 mm at 0.1 m/s and 42 mm at
  0.5 m/s, Casiez's beta in metres (8.6 per m/s) 5 mm and 10 mm.

**What the app's values do.** `hand-track.js` filters each world coordinate with minCutoff 1 Hz and beta 0.5 per m/s
("Casiez's starting values with beta set for metres, to retune on the phone"). In camera pixels at 0.45 m that beta is
0.5 / 1232 = 0.0004 per px/s, about 17 times smaller than the paper's cursor value, so at hand speeds the cutoff stays
near 1 Hz and the filter behaves as a fixed 1 Hz low-pass. Two measurements agree: E1-3, the picture palm centre lags
35 camera px at 320 px/s with the app's values against 12 px with Casiez's beta; and `e2_filter.mjs`, a point 10 cm
from the hand's centre turning at 180 degrees a second, each coordinate filtered apart as the app filters MediaPipe's
world points, trails by 20.1 degrees (112 ms) with the app's values, 5.6 degrees (31 ms) with Casiez's beta, and 25.9
degrees with a fixed 1 Hz filter; at 360 degrees a second, 34.6 against 11.7. A drawn hand that trails a turning hand
by 20 degrees is one plausible part of the owner's "when we rotate the hand, it kind of confuses a little bit"
(a hypothesis: no person has been measured). The jitter price of the larger beta is small on a still hand (0.32 to
0.37 of the noise left instead of 0.31, for 1 to 5 mm of noise).

**Per axis or as a vector.** Filtering x and y apart gives each its own cutoff from its own speed, so a diagonal move
is smoothed more on its slower axis and the filtered direction leans toward the faster one. `e2_select.mjs` measured it
on a noise-free move from the centre: the largest bias of the direction read at R/2 was 1.26 degrees with the app's
values, 3.19 degrees with Casiez's beta per axis, and 0 for a vector filter (one cutoff from the speed's magnitude,
applied to both axes). Three degrees is a fifth of a 12-item sector's half-width; a vector filter removes it.

**Lazy follow and dead zones (P).** MRTK's solvers move with `Lerp(source, goal, dt / 0.1 s)`, a first-order lag
with a 0.1 s time constant, the same family as the One Euro filter at f_c = 1.6 Hz. Unity XRI's HandMenu follows with
a dead zone that grows from 5 mm to 30 mm over 1 s (`SmartFollowVector3TweenableVariable`: the threshold is
lerp(min, max, t / delay)), so the menu stays still while the hand is roughly still and is pulled along by a deliberate
move; its LazyFollow defaults (0.01 to 0.3 m, 0.1 to 5 degrees, over 3 s) are wider. A dead zone removes jitter
completely while the hand is inside it, at the price of a jump when it is crossed. For the tool ring, which is frozen
while open (2.1), only the short phase before it opens needs either.

**Jitter in pixels and in sectors.** A camera pixel at 0.45 m is 0.81 mm (554.26 px focal). The app's view draws a
camera-frame point at (X / Z) 1.2 H from the centre (`toScreen`, f = 1.2 H), and the camera sees it at (X / Z) 554.26
px, so one camera pixel is 1.2 H / 554.26 view pixels: 1.30 at H = 600, 1.73 at 800, 2.34 at 1080. In a ring the
choice is read as an angle at some radius r from the centre, so positional noise sigma becomes angular noise sigma / r
radians: 1.5 camera px at r = 49 px (4 cm, half a ring of 8 cm) is 1.75 degrees. Section 2.3 turns angular noise into a
wrong-item rate. The jitter that hurts people is small: Batmaz and Stuerzlinger measured error rates rising above
+-0.5 degrees of rotational jitter on a VR controller and throughput falling above +-1 degree (CHI 2019 LBW, 8
participants), and target position jitter of 0.375 cm at 0.75 to 2.25 m hurting performance (2020) (P, abstracts and
method read in the PDFs); Casiez et al. cite Pavlovych and Stuerzlinger: jitter of 4 to 8 px doubled the error rate on
small targets (S).

**Finding.** For the ring's anchor (the picture palm centre, in camera pixels) a calm setting, f_cmin = 0.5 Hz and beta
= 0.007 per px/s, as a vector filter, leaves about a quarter of the jitter on a still hand and lags about 13 px at a
fast 320 px/s (E1-3); it only runs until the ring opens. For the drawn hand, the app's beta is the main source of lag
in turns; raising it toward Casiez's value in metres (about 8.6 per m/s) cuts the trail at 180 degrees a second from
20 to 6 degrees. Level P (derived and simulated with the app's code); confidence high for the arithmetic, medium for
the best values on a real webcam (the paper's tuning procedure, done on the device, decides them).

### 2.3 Selection geometry: sectors, noise, hysteresis, Fitts' law

**Sectors and the error model (derivation, P).** N items on a ring, north up, give sectors of 360 / N degrees; item k
owns the directions within 180 / N of k 360 / N. If the angle that decides the item carries Gaussian noise of standard
deviation sigma_theta (degrees) about the aimed direction, the wrong-item rate for an aim at the sector's middle is

    P_wrong(N) = 2 [1 - Phi((180 / N) / sigma_theta)],   sigma_theta^2 = sigma_human^2 + (sigma_track / r)^2 + (sigma_centre / r)^2

with the tracker's and the centre's positional noise turned into angle at the radius r where the choice is read
(radians, then degrees). For sigma_theta = 9 degrees: 0.09 % at N = 6, 1.24 % at 8, 4.55 % at 10, 9.56 % at 12; for 12
degrees: 1.24, 6.08, 13.4 and 21.1 %; for 6 degrees: 0.00, 0.02, 0.27 and 1.24 %. Each step from 8 to 12 shrinks the
half-width by a third and multiplies the errors several times over: the rate is set by the ratio of half-width to
noise, so N has to come down when the noise goes up. E2's simulation agrees with the formula within 0.3 points at the
E1 and 'webcam' tracker levels and 0.7 at 'poor' (E2, `e2-closedform.txt`).
The tracker's share is small once r is not tiny: E1's 0.5 px jitter and 2.5 px offset at r = 49 px add about 1.6
degrees, which raises 9 degrees to 9.1.

**How precise people are.** Pen marking menus: Kurtenbach and Buxton (1993) kept errors under 10 % for breadth 8 up to
depth 2 and found the errors on off-axis items (P); Zhao, Agrawala and Hinckley (CHI 2006) measured breadth-12
orientation menus at 87.1 % accuracy (depth 1 and 2 together) and dropped breadth 16 after pilots because "both the
speed and accuracy of orientation-based menus decrease to the point that these techniques are not worth testing", and
note that "for users to maintain a reasonable accuracy rate of greater than 90%, a breadth-8 menu can have a depth of
at most 2 levels" and "Beyond breadth-8, off-axis strokes are particularly difficult to draw" (P). Through the formula,
breadth 8 with a few per cent of errors and breadth 12 with about 10 % both point to sigma_human of about 8 to 10 degrees
for a pen. A hand in the air, seen by a webcam, has no surface to steady it; E2 uses 6, 9 and 12 degrees. Freehand
studies exist (Ren and O'Neill, 3DUI 2012, 3D marking menus with freehand gestures) but the full text was not reachable
from here (U: its abstract only). Wrist turning: Rahman, Gustafson, Irani and Subramanian (CHI 2009) found that users
"can control comfortably at least 16 levels on the pronation/supination axis" with a handheld device, about 12 on
flexion and extension, and only 4 on ulnar and radial deviation ("users could not complete trials for levels 8 and
above"; 13 % errors at 4 levels), with ranges of motion of 65 and 60 degrees for pronation and supination and 15 and 30
degrees for the deviations (as that paper gives them) (P). A hand raised with the palm to the camera turns in the
picture's plane by deviation and by the forearm; pronation and supination turn the palm away from the camera, which
the webcam measures poorly (E1, the normal).

**Methods compared** (E2; N = 8, the human's middle noise, the E1 and 'webcam' tracker levels):

| Method | Wrong item | What it needs | Notes |
|---|---|---|---|
| direction from a frozen centre (a marking menu), read when the hand passes R / 2 | 1.3 to 2.1 % | the ring frozen at opening; one hand | open loop; with the highlight shown, people can correct before confirming, so this is an upper bound |
| the same hand rests at R with the sector highlighted, a pinch confirms | 1.3 to 2.0 % | as above, plus a pinch | flicker 0.016 to 0.07 highlight changes a trial without hysteresis, none with 5 degrees |
| the other hand's fingertip on the item (0.5 R to 1.5 R), dwell 0.5 s | 0.0 to 0.1 % | two hands; the hands near each other in the picture | slower (a 0.5 s dwell); 12 items 1.3 to 2.6 % |
| wrist dial in the picture's plane over +-60 degrees, pinch to confirm | 13.5 to 17.9 % | one hand; the roll measures well (E1) | over the wrist's own +-22.5 degrees, 21 % even at 4 items for the middle noise |

The pointing method looks best here because its human noise was set at 0.8 cm at an 8 cm radius, which is 5.7 degrees,
against 9 degrees for a mark; the comparison between methods rests on those assumptions, while the growth with N and
the small share of the tracker hold for any of them. Pointing has costs the simulation does not model: the second hand
must come close to the first, where MediaPipe can merge or lose two hands that overlap in the picture (Microsoft freezes
its hand menu when the other hand approaches, P), and a dwell or a pinch with the pointing hand.

**Hysteresis.** Reading the highlight every frame, jitter near a sector's edge makes it flicker. A margin h (keep the
current item until the angle is h past its edge) removed it in E2: at N = 12 with the 'poor' tracker, from 0.62 to
0.009 changes a trial in the 0.4 s rest; at N = 8 with the 'webcam' level, from 0.072 to 0. It barely changed the
error rates. Rule: h at least 3 times the frame-to-frame angular jitter at the reading radius (1.5 px at 98 px is 0.9
degrees, so 3 degrees) and small against the half-sector (5 degrees is 22 % of 22.5); radial hysteresis of 0.1 R on
the ring's inner and outer edges did the same for the pointing method, turning 0.5 to 4.6 % time-outs into selections.

**Fitts' law (P).** Soukoreff and MacKenzie (2004): MT = a + b ID with ID = log2(D / W + 1) (their Equation 1), and
the effective width W_e = 4.133 sigma of the end points, which makes the rate of misses about 4 % (Equation 2). A ring
item whose wedge runs outward without an outer edge has width 2 D sin(pi / N) at distance D, so ID = log2(1 / (2
sin(pi / N)) + 1), independent of D: 1.00 bit for 6 items, 1.21 for 8, 1.39 for 10, 1.55 for 12. With b in the usual
0.1 to 0.2 s per bit, 12 items cost only 0.05 to 0.1 s more than 6: the choice of N is about errors, not time. That is
the pie menu's advantage, and Callahan, Hopkins, Weiser and Shneiderman (CHI 1988) found 8-item pie menus about 15 %
faster than linear menus with fewer errors (S: co-author Hopkins' account; the ACM page was blocked). A ring of discs
of diameter w at radius R has ID = log2(R / w + 1) instead. For pointing at a distance, Kopper et al. (2010) proposed
an angular form, ID_DP = [log2(alpha / omega^k + 1)]^2 with k = 3; Lane, Lu, Davari and Teather (IEEE TVCG 2025) found
the plain angular ID_ANG = log2(alpha / omega + 1) the best fit for VR pointing (S for Kopper through Lane et al.; P
for Lane et al.'s own result). Goal crossing obeys a Fitts-like law and is no slower than pointing for the same index
(Accot and Zhai, CHI 2002; S through Wikipedia's article and U from the abstract: the PDF host failed its TLS check).

**Counter-evidence.** Ultraleap's guidelines arrange hand controls in a grid "rather than ... following the curve of the
hand" so they read quickly (P); Microsoft keeps hand menus to a few buttons (P); Rahman et al.'s 4 deviation levels
(P) rule out a fine wrist dial. None of these contradicts a ring of 6 to 8 items chosen by direction; they argue
against more items and against reading the hand's turn as the choice.

**Finding.** Choose by direction from the frozen centre, reading at least R / 2 out, with 6 to 8 items; show the
highlight with 5 degrees of hysteresis and confirm with a pinch, which also lets the user correct a wrong highlight.
Level P (the formula and E2; marking menu data from the papers); confidence high that errors climb steeply from 8 to
12 for any method, medium for the absolute rates (the human noise of a hand in the air before a webcam is assumed, not
measured).

### 2.4 Activation: the opening gesture and false openings

**Practice (P).** Head-mounted systems open hand menus with the palm turned toward the user, plus a second condition:
- MRTK's `HandConstraintPalmUp` (2.1) activates when the palm faces the camera within 80 degrees, optionally only for
  a flat hand (the palm normal within 45 degrees of the palm, index tip, ring tip triangle's normal).
- Unity's XR Interaction Toolkit 3.1.2 `HandMenu` sample needs the palm facing up (`palmFacingUpDegreeAngleThreshold`
  95.74, the angle whose cosine is -0.1) and the user's gaze on it (snap-to-gaze 49.46 degrees; hidden when the gaze
  strays past 35), shows and hides in 0.15 s, and hides 0.05 s after the conditions fail.
- Microsoft's hand-menu guidance, under "How to prevent false activation": "If you use just palm-up as an event to
  trigger the hand menu, it may accidentally appear when you don't need it (false-positive), because people move their
  hands both intentionally (for communication and object manipulation) and unintentionally. To reduce false
  activations, add an extra step besides the palm-up event to invoke the hand menu (such as fully opened fingers, or
  the user intentionally gazing at their hand)."
- Ultraleap offers a palm button that the other hand presses to open a panel; Meta warns that a menu following the
  wrist "shifts position while the other hand tries to poke it" and that the wrist's natural movement "causes
  accidental triggers or missed inputs".

**How false activations are measured (P).** Kohlsdorf and Starner (JMLR 2013) count false positives per hour of
everyday movement and test candidate gestures against a recorded library of everyday gestures (their EGL) before
building a recogniser: "Without a push-to-gesture trigger, such gestures are highly susceptible to false positives."
Ruiz and Li (CHI 2011) designed DoubleFlip, a flip of the phone away and back, as a delimiter for motion gestures; over
2,100 hours of motion data from 99 participants it gave less than one false positive per eight hours of use with a
high recognition rate (P for the paper's figures as its archive copy gives them). Both make the same point: a gate is
judged by its false rate over ordinary use, in time, and distinct motions beat static poses.

**What a desk webcam changes (measured).** The second condition head-mounted systems use, gaze, is not available. The
camera sits in front of the user, not behind the eyes: a palm turned up is edge-on to it, where the measured facing is
least sure (E1: median errors of 16 to 21 degrees for true angles from 60 to 120), and tipped back the hand is lost at
-90 degrees and changes its handedness label from -45 to -75 (E1). The palm turned toward the camera is the pose it
measures best (median 9.4 degrees in the first 30), so that is the pose to test; and the app's own palm-facing flag
is inverted today (2.1, E1). E3 then measured the gates on six hand shapes and modelled ordinary use:
- per frame the tests are sound: the palm within 45 degrees of the camera with an open-hand test agreed with the
  truth in every frame (Table E3-2), and the open test rejects fists and pointing hands entirely;
- but no static gate came near one false opening a minute: 4.6 to 22 a minute, 9.2 to 9.6 at a 0.5 s hold, because a
  relaxed hand resting with its palm to the camera is the gesture as far as any of these tests can tell (Table E3-4);
- a fist opening into the palm (a bloom) with a 0.8 s hold gave 0.73 to 0.80 a minute and caught 90 to 99 % of
  deliberate openings: at the bar, not clearly below it.

**Counter-evidence.** Palm-up hand menus ship on headsets (MRTK, XRI, Microsoft and Meta guidance): there the camera
looks down at the palm from the user's eyes, and gaze is the extra step. They are evidence for palm-up with gaze on a
headset, not for a desk webcam without it; Microsoft's own advice is that palm-up alone opens by accident. DoubleFlip
shows that a distinct motion can reach about one false positive in eight hours; E3's flip did badly, but its model
turns hands over far more often than real hands do, so that result is weak either way.

**Finding.** On a desk webcam the opening needs a trigger that ordinary hand use does not make: an explicit arm (a
key, a button) in the first phase, or a bloom with a hold of about 0.8 s if it must be a gesture alone; the palm test
within 45 degrees of the camera and the open-hand test as E3 defines them; never palm-up or a static pose alone.
Measure false openings per minute (per hour, for shipping) on recorded ordinary use before the thresholds are final.
Level P for the per-frame measurements and the quoted practice; the rates are a model (E3's limits); confidence high
that a static pose gate opens too often, medium-low for the bloom's absolute rate.

### 2.5 Depth and size on the screen

**The projection (P, read in the code).** `bimHtFeed` sets k = max(0.05, cam.dist / 0.45) (`hand-track.js`) and
`bimHdToWorld` puts each camera-frame point p at eye + k (p_x r + p_y u - p_z d) (`hand-pose.js`): the hand is scaled by
k about the view's eye, so a hand 0.45 m from the webcam lands at the view's orbit distance. `toScreen`
(`io/import-entry.js`) projects with a focal of 1.2 H pixels, H the view's height. In perspective k cancels, and a
length R (metres, at the hand) at webcam depth Z is drawn

    r_px = R * 1.2 H / Z          (perspective; the depth floor of 0.5 applies only to views closer than that)
    r_px = R * 1.2 H / 0.45       (the flat view, for cam.dist of 0.5 or more: as if always at 0.45 m)

against R * 554.26 / Z pixels in the webcam's picture (`bimHdFocal(640, 60)`): one camera pixel is 1.2 H / 554.26
screen pixels, 1.30, 1.73 and 2.34 at H = 600, 800 and 1080 (`sizes.mjs`, `sizes.txt`).

**Table 2.5-1. The ring on screen** (radius / spacing between neighbouring items along the ring for 8 items / for 12,
pixels, perspective view):

| View height, ring radius at the hand | Z 0.3 m | Z 0.45 m | Z 0.6 m | Z 0.8 m |
|---|---|---|---|---|
| 800 px, 8 cm | 256 / 201 / 134 | 171 / 134 / 89 | 128 / 101 / 67 | 96 / 75 / 50 |
| 800 px, 10 cm | 320 / 251 / 168 | 213 / 168 / 112 | 160 / 126 / 84 | 120 / 94 / 63 |
| 800 px, 12 cm | 384 / 302 / 201 | 256 / 201 / 134 | 192 / 151 / 101 | 144 / 113 / 75 |
| 1080 px, 8 cm | 346 / 271 / 181 | 230 / 181 / 121 | 173 / 136 / 90 | 130 / 102 / 68 |
| 1080 px, 10 cm | 432 / 339 / 226 | 288 / 226 / 151 | 216 / 170 / 113 | 162 / 127 / 85 |
| 1080 px, 12 cm | 518 / 407 / 271 | 346 / 271 / 181 | 259 / 204 / 136 | 194 / 153 / 102 |

A 12 cm ring is 222, 148, 111 and 83 px in the webcam's picture at the same depths (E2's 8 cm at 0.45 m was 98.5).

**The hand's own size (P, measured on the model hand).** The palm centre (the mean of landmarks 0, 5, 9, 13, 17) is
6.8 cm from the wrist and 10.5, 11.0, 10.1 and 8.6 cm from the index, middle, ring and little fingertips, 9.7 from the
thumb tip; the hand is 17.8 cm long, 380 px on an 800 px view at 0.45 m. A ring of 8 cm about the palm centre runs
through the fingers; 12 cm clears the fingertips by 1 cm, 13 cm leaves room for icons 2 cm across. Real hands vary (the
app's calibration takes 14 to 24 cm), so the radius is better a multiple of the calibrated hand length (about 0.7 of
it) than a fixed number.

**Depth changes during use.** From 0.3 to 0.8 m the drawn ring changes 2.7 times in size. Sized in hand-space metres,
the motor task stays the same (the hand always travels the same few centimetres to choose) while the look changes;
sized in screen pixels, the look stays and the travel changes. While the ring is open the depth should not drive it at
all: the fitted depth moves a median of 16.5 mm and up to 168.5 mm as the hand turns (E1), 4 to 37 % of 0.45 m, so a
ring sized by the live depth would pulse. Fix its screen radius and its reading radius when it opens.

**Minimum sizes (P).** WCAG 2.2: Target Size (Minimum), 2.5.8, level AA, "at least 24 by 24 CSS pixels"; Target Size
(Enhanced), 2.5.5, level AAA, "at least 44 by 44 CSS pixels". These are for pointer targets. In a ring chosen by
direction the motor target is the sector (45 degrees at 8 items) whatever the icon's size, so the icon's size is for
reading it, and for the pointing alternative if it comes. At 8 items, 44 px icons fit along every ring in the table;
at 12 items the 8 cm ring at 0.8 m (50 px apart) is the tightest.

**Clamp.** The view's smaller side limits the ring: a radius of at most 0.4 of it keeps a centred ring and its icons
inside the view (320 px at H = 800, which a 12 cm ring reaches closer than 0.36 m); near an edge the ring has to shift
inward or open as an arc. A floor of about 120 px keeps 8 items 94 px apart.

**Finding.** Size the ring in hand space, about 12 to 13 cm (0.7 of the calibrated hand length) about the palm centre,
fix its screen size and reading radius when it opens, clamp it to 0.4 of the view's smaller side and at least 120 px,
and draw icons of 44 px or more. Level P for the projection (read in the code) and the sizes (arithmetic, `sizes.txt`);
the hand proportions are one model hand's (P for that hand, medium for hands in general); confidence medium.

## 3. Experiments

### E1 Stability through rotation (MediaPipe on a rendered hand)

**Question.** As the hand turns, which anchor point and which plane, computed from MediaPipe's landmarks the way the app
computes them, stay put relative to the hand, and how much do they move? Hypotheses, written before the run:
(E1a) the palm centre taken from the picture points moves least, and anchors pushed off the hand (beside it, in front
of the palm) move more, because they multiply the error of a direction by a lever arm; (E1b) the palm normal is too
noisy to lock the ring's plane to the palm; (E1c) the app's palm-facing flag (`bimHdPalmFacing` as `hand-track.js`
calls it) is inverted, as the reading of the code in 2.1 predicts. Each would be refuted by the opposite ranking, by a
normal error under about 5 degrees through the turns, or by the flag agreeing with the truth.

**Method.** `e1_render.html` (adapted from `docs/research/experiments/hand-calibration/render_mp.html`, which is left
as it was) draws the pinned generic WebXR hands (`runtime/webxr-hands/1.0.20/right.glb`, `left.glb`, three.js 0.187.0)
at 0.45 m in a 640 by 480 picture with the app's assumed camera (focal 554.26 px, a 60 degree horizontal field), the
fingers in the models' rest pose, the palm to the camera at angle 0. (The harness asked for a slight curl, 0.15, but
turned each joint node about its own axis; the models' 25 joint nodes are not chained, so that moved nothing, as E3
found. E1's hands were straight-fingered; E3 bends them by forward kinematics.) It turns each hand through four sets of held poses,
each angle held for 1 + 8 frames: yaw (about the vertical axis through the palm centre, which is how a forearm turns
the palm over when the hand is held up, 0 to 180 degrees in 10 degree steps), pitch about the wrist from the palm side
and from the back (fingers toward or away from the camera, -90 to 90 in 15 degree steps), and roll in the picture's plane
about the wrist (-90 to 90). Three sweeps turn it 6 degrees a frame (180 degrees a second at 30 frames a second): yaw
there and back, roll, pitch from the back. Each frame is mirrored as the app mirrors it, given seeded Gaussian noise
(sigma 4 of 255 levels per channel, mulberry32 seed 368) and passed to the vendored MediaPipe Hand Landmarker 1.2.3
(float16, VIDEO mode, a new landmarker per hand and set). `e1_analyse.mjs` then runs the app's own functions, loaded
by `tests/unit/helpers/engine.mjs`: `bimHfCalibrate` (the bones from the yaw holds, the true hand length typed),
`bimHfShape`, `bimHfPlace`, `bimHdFrom21`, `bimHdPalmFacing` (eye `[0, 0, 0.6]`, as `BIM_HT_EYE`), `bimHdEuro`. The
truth is the model's joints, mirrored into the app's camera frame. MediaPipe's landmarks are not placed where the
generic model puts its joints (its wrist landmark sits about 2 cm nearer the fingers than the model's wrist joint), so
a fixed offset in the hand's own frame was fitted on the yaw and roll holds (least squares for picture points, the
median for the fitted 3D points) and taken away: such an offset moves with the hand and would not make a ring slide.
What is left, the error that changes as the hand turns, is what the tables give. Pixels are the camera picture's; on
the app's 3D view they scale by 1.2 H / 554.3, which is 1.73 on an 800 px high view (section 2.5).

**Rerun.** `cd /home/user/BIM-Personal && node docs/research/experiments/tool-ring/e1_run.cjs` (about 4.5 minutes,
writes `e1-raw.json`), then `node docs/research/experiments/tool-ring/e1_analyse.mjs` (writes `e1-results.json` and
prints the summary). `node docs/research/experiments/tool-ring/e1_run.cjs <out.json> repro` reruns the first set and
compares it with `e1-raw.json`. Both were run here on 2026-12-24 (Node 22.23.5, Chromium 158.0.8127.88): the rerun of
the right hand's 171 yaw frames matched the first run exactly (largest difference 0 in picture and world points), and
the analysis rerun wrote a byte-identical `e1-results.json` (`e1-repro.txt`).

**Detection.** 1241 of 1290 frames found a hand. The 49 misses: all 36 frames at pitch -90 (fingers straight away from
the camera, both hands, both pitch sets), 9 at pitch -75, 1 at +75, 3 sweep frames at -84 and -90. MediaPipe's label
was the usual one ('left' for the right hand in the mirrored picture, as V362 E3 found) in every yaw, roll and
pitch-from-the-back hold; it flipped in the pitch-from-the-palm set at -75 to -45 degrees (right hand 22 of 103 frames,
left 30 of 106, also at -30 and +90) and in 4 sweep frames near pitch 78 to 84.

**Table E1-1. The error that changes as the hand turns, held poses** (median / 90th percentile / largest, over the
noisy frames of every pose in the set; camera pixels unless marked):

| Anchor or quantity | yaw 0 to 180 | roll -90 to 90 | pitch, palm side | pitch, back side | every turn up to 60 degrees |
|---|---|---|---|---|---|
| palm centre from the picture points 0, 5, 9, 13, 17 | 2.1 / 3.3 / 4.9 | 1.0 / 1.7 / 2.5 | 3.0 / 15.3 / 24.3 | 4.0 / 14.8 / 21.3 | **1.6 / 5.8 / 12.9** |
| wrist, picture point 0 | 2.6 / 5.0 / 8.4 | 1.5 / 2.7 / 3.4 | 7.0 / 20.7 / 36.2 | 8.1 / 22.6 / 34.3 | 2.5 / 10.3 / 18.7 |
| fingertip centroid, picture points 4, 8, 12, 16, 20 | 2.2 / 6.4 / 12.1 | 2.4 / 3.9 / 4.7 | 2.4 / 7.4 / 12.0 | 4.5 / 8.4 / 32.0 | 2.3 / 5.3 / 7.9 |
| palm centre of the app's 3D fit, projected | 3.6 / 15.2 / 17.2 | 4.3 / 7.0 / 7.6 | 7.4 / 17.3 / 42.3 | 10.5 / 26.6 / 38.8 | 4.5 / 13.2 / 34.7 |
| wrist of the 3D fit, projected | 14.9 / 23.3 / 26.4 | 3.5 / 7.0 / 7.8 | 9.4 / 36.5 / 71.1 | 20.4 / 46.0 / 100 | 6.3 / 22.7 / 47.2 |
| beside the hand: 8 cm past the little finger's knuckle line | 22.1 / 57.5 / 87.6 | 3.7 / 8.6 / 11.9 | 14.9 / 72.8 / 325 | 34.1 / 72.6 / 310 | 8.9 / 42.9 / 96.9 |
| in front of the palm: 5 cm along the normal | 12.7 / 31.5 / 85.2 | 9.9 / 12.4 / 18.3 | 15.0 / 58.1 / 248 | 29.0 / 58.6 / 177 | 12.2 / 44.8 / 66.1 |
| palm normal, degrees | 14.4 / 56.9 / 98.6 | 6.6 / 10.8 / 13.5 | 14.8 / 62.3 / 171.6 | 23.4 / 81.0 / 170.2 | 9.8 / 42.6 / 72.6 |
| hand's roll in the picture (wrist to middle knuckle), degrees | 2.3 / 4.7 / 6.0 | 0.7 / 1.4 / 1.7 | 1.6 / 8.7 / 16.9 | 4.1 / 16.4 / 137.8 | 1.2 / 5.0 / 8.6 |
| depth of the fitted palm centre, mm | 16.8 / 74.4 / 86.4 | 9.4 / 22.7 / 25.3 | 31.4 / 154.5 / 214.5 | 82.7 / 143.1 / 268.1 | 16.5 / 105.6 / 168.5 |

The fixed offsets taken away (hand frame: x across the knuckles, y toward the middle finger, z out of the plane): the
picture palm centre (-1.3, 13.2, -4.3) mm on the right hand and (-0.4, 13.3, 3.9) on the left; the picture wrist
(-0.6, 20.0, -3.8) and (0.4, 22.4, 4.8); the fingertips under 5 mm; the normal tilted 13.7 and 9.6 degrees; the roll
2.2 and -2.3 degrees. The fingertips agreeing within a few millimetres while the wrist is 2 cm off is what a landmark
definition difference, not a tracking error, looks like.

**Table E1-2. Sweeps at 180 degrees a second: how far the same error moves from one frame to the next** (median / 90th
percentile / largest; right hand, left hand):

| | yaw R | yaw L | roll R | roll L | pitch back R | pitch back L |
|---|---|---|---|---|---|---|
| palm centre from the picture, px | 0.7 / 2.0 / 3.7 | 1.0 / 2.2 / 4.1 | 0.3 / 0.5 / 2.3 | 0.4 / 0.7 / 5.3 | 1.4 / 6.9 / 16.6 | 1.2 / 9.1 / 29.1 |
| beside the hand (3D fit), px | 5.7 / 11.6 / 31.9 | 7.7 / 21.8 / 71.5 | 1.0 / 1.9 / 7.6 | 0.7 / 1.5 / 34.6 | 13.3 / 39.2 / 231 | 16.9 / 212 / 226 |
| in front of the palm (3D fit), px | 3.3 / 7.0 / 13.1 | 7.3 / 24.5 / 96.0 | 1.7 / 3.1 / 5.2 | 1.8 / 3.4 / 15.5 | 8.3 / 66.4 / 131 | 12.2 / 139 / 289 |
| palm normal, degrees | 2.1 / 5.0 / 7.8 | 6.9 / 34.6 / 115.2 | 0.6 / 1.5 / 2.6 | 0.8 / 1.9 / 7.2 | 8.6 / 38.0 / 103.3 | 8.8 / 98.7 / 123.1 |
| roll in the picture, degrees | 0.3 / 0.9 / 2.8 | 0.4 / 1.4 / 1.9 | 0.2 / 0.4 / 1.5 | 0.2 / 0.4 / 2.7 | 0.7 / 19.3 / 144.2 | 0.6 / 8.3 / 17.6 |

Held-pose jitter from the image noise alone (spread over 8 frames of one pose; median / largest over the poses): the
picture palm centre 0.31 / 4.4 px, the fitted palm centre 0.34 / 12.2 px, the normal 1.0 / 33 degrees, the roll 0.18 /
82 degrees (a flip at pitch 75), the depth 1.3 / 73 mm.

**Table E1-3. A One Euro filter on the picture palm centre, sweeps** (lag behind the unfiltered point over the second
half of each sweep, median / largest, camera px; the palm centre moved about 320 px/s in the roll sweeps, 215 px/s in
the pitch sweeps and 30 px/s in the yaw sweeps, where it lies on the turning axis):

| Filter | yaw | roll | pitch back |
|---|---|---|---|
| the app's values (minCutoff 1 Hz, beta 0.5 per m/s, as 0.0004 per px/s at 0.45 m) | 1.7 to 1.8 / 4.2 | 34.7 to 34.9 / 36.7 | 15.9 to 18.1 / 40.4 |
| Casiez's cursor values (1 Hz, 0.007 per px/s) | 1.4 to 1.7 / 3.8 | 12.4 / 15.5 | 9.6 to 11.3 / 17.4 |
| a calmer anchor (0.5 Hz, 0.007 per px/s) | 1.6 to 2.1 / 4.7 | 13.4 / 17.7 | 10.4 to 12.1 / 18.9 |

**Table E1-4. The app's palm-facing flag against the truth** (886 held frames found; "true" means the true palm normal
is within 60 degrees of the direction to the eye point `[0, 0, 0.6]`, the test's own definition):

| Flag computed | true and flagged | true, not flagged | not true, flagged | not true, not flagged | agreement |
|---|---|---|---|---|---|
| as `hand-track.js` calls it (MediaPipe's label as the side) | 1 | 230 | 486 | 169 | 19 % |
| with the side the tracker holds (`bimHfAssign`) | 1 | 230 | 475 | 180 | 20 % |
| with the user's own hand as the side (`bimHfUser(side)`) | 191 | 40 | 59 | 596 | 89 % |

**Table E1-5. The measured palm normal as a pointer to where the palm faces** (measured minus true angle, by the true
angle; median of the absolute error / 90th percentile / largest, degrees):

| True angle | toward the camera | toward the eye point |
|---|---|---|
| 0 to 30 | 9.4 / 20.6 / 26.8 (328 frames) | 13.2 / 31.3 / 42.2 (120) |
| 30 to 60 | 17.9 / 39.7 / 42.7 (112) | 12.1 / 32.4 / 64.0 (111) |
| 60 to 90 | 16.2 / 41.8 / 65.0 (105) | 14.7 / 45.0 / 58.9 (105) |
| 90 to 120 | 21.0 / 44.0 / 57.7 (109) | 19.9 / 82.3 / 95.3 (110) |
| 120 to 150 | 11.7 / 25.3 / 47.1 (112) | 15.3 / 33.8 / 79.7 (176) |
| 150 to 180 | 10.9 / 29.9 / 44.3 (120) | 6.1 / 14.8 / 25.6 (264) |

A cone test on the measured angle, scored with a 15 degree margin each side: "palm toward the camera within 45 degrees"
opened in 27 of 446 frames whose true angle was beyond 60 (6.1 %) and missed none of 328 within 30; within 60 degrees,
5 of 397 beyond 75 (1.3 %) and none of 384 within 45; within 30 degrees, 47 of 502 (9.4 %) and 19 of 272 within 15
(7.0 %). "Palm toward the eye within 45 degrees" opened in 46 of 655 beyond 60 (7.0 %) and missed 16 of 120 within 30
(13 %); within 60, 44 of 599 (7.3 %) and 16 of 176 (9.1 %).

The palm's side without the label (the fingers curl toward the palm, so the fingertips lie on its side of the palm
plane): right in 685 of 886 frames from MediaPipe's world points (77 %: roll 100 %, pitch from the back 82 %, yaw
72 %, pitch from the palm 56 %); the thumb tip alone 90 %; the median fingertip offset from the plane 23.5 mm in the
rest pose. Not dependable enough to replace the tracked side.

**What it shows.** (E1a) holds: the palm centre from the picture points is the steadiest anchor through turns, a median
of 1.6 px and at most 12.9 px of movement relative to the hand for turns up to 60 degrees (2.8 and 22 px on an 800 px
view), and 0.3 to 1.0 px from frame to frame in fast yaw and roll. The 3D-fit anchors are 3 times worse (the depth
error of the place solve, median 17 mm and up to 169 mm, leaks into them), and anchors pushed off the hand are 5 to 8
times worse at the 90th percentile and jump tens to hundreds of pixels in fast turns, because they ride on the normal
or the knuckle direction. Pitch with the fingers toward or away from the camera is the worst case for everything:
MediaPipe loses the hand at -90 and the normal flips (errors to 172 degrees) at +-75 to 90. (E1b) holds: the palm normal
is off by a median of 10 degrees and up to 43 degrees at the 90th percentile within 60 degree turns, and swings up to
35 degrees from frame to frame in a fast turn; a ring locked to the palm's plane would wobble with it. The in-picture
roll is the opposite: a median of 1.2 degrees, frame-to-frame 0.2 to 0.4 degrees. (E1c) holds: the app's flag is
inverted for both hands (19 % agreement, 230 of 231 palm-to-the-user frames missed, 486 palm-to-the-camera frames
flagged); passing the user's own hand gives 89 %. With the flag inverted, `hand-track.js` blocks pinches while the
palm faces the camera and allows them while it faces the user, the opposite of its comment. The V276 browser check
could not catch this because its synthetic hands carry the label 'right' for a right hand, which MediaPipe does not
give in a mirrored picture (2.1). Table E1-3 shows a second finding: the app's beta, 0.5 per m/s, is about 17 times
smaller than Casiez's cursor value in the same units, so the filter acts as a nearly fixed 1 Hz low-pass (a 0.14 to
0.16 s time constant) and trails a turning hand by 35 camera px at 320 px/s, three times the lag with Casiez's beta.

**Limits.** One synthetic hand model and one distance (0.45 m); mild white noise and no motion blur, compression,
low light, clutter or skin variety, so a real webcam's jitter will be larger (the absolute pixels are a lower bound;
the ranking is what carries over). The fingers did not move (the rest pose throughout), so finger movement (a pinch)
was not part of the anchors' error; the fingertip centroid would move with it and the palm centre would not. The hand-fixed offset was
fitted on this model; on a real hand MediaPipe's own palm centre is the anchor and the offset does not arise. One
MediaPipe version (1.2.3, float16) on a software GPU. The facing scores count frames of held poses, not time in
ordinary use (E3 turns them into rates).

### E2 Selection error against the number of items (simulation)

**Question.** With the tracker noise E1 measured, and with more of it as a real webcam may give, how often does a ring
of N items pick the wrong item, for three ways of choosing, with and without hysteresis; and does the anchor's filter
change the answer?

**Hypotheses (each could fail).**
- E2a: at R = 8 cm the tracker at E1's level adds under 1 point of error to a direction choice at N <= 8; the human's
  aim sets the rate.
- E2b: errors grow more than 4 times from 8 to 12 items, for any method.
- E2c: 5 degrees of hysteresis removes the highlight's flicker without raising the errors.
- E2d: a wrist dial (the hand turned in the picture's plane) picks wrong more often than a direction at the same N.
- E2e: the app's per-axis filter bends the direction of a fast move; a filter that smooths the point as a vector does
  not.

**Method.** A seeded Monte Carlo (`e2_select.mjs`, mulberry32, seed 368, 20,000 trials a cell, 30 frames a second), in
camera pixels at 0.45 m (12.3 px a cm), ring radius R = 8 cm = 98.5 px. Where a One Euro filter is named it is the
app's own `bimHdEuro`, loaded as the unit tests load the engine. The noise has three parts: the tracker's white jitter
per axis and frame; a per-trial offset standing for E1's pose-dependent error; and the human's own aim. The tracker
levels are E1 (jitter 0.5 px, offset 2.5 px, roll 0.3 and 1.5 degrees, from Table E1-1 and the hold jitter), 'webcam'
(three times the jitter, twice the offset) and 'poor' (six and three times). The human levels are low, mid and high:
6, 9 and 12 degrees of aim for a direction, 0.4, 0.8 and 1.2 cm of end-point scatter for a fingertip, 3, 5 and 8
degrees for a dial (section 2.3 gives the sources). The methods:
- dir: the ring opens where a still hand is, its centre through the calm filter for 1 s, then frozen. The same hand
  moves out along a minimum-jerk path (0.4 s) toward the aimed direction. 'cross' takes the sector the measured point
  is in when it first passes R / 2; 'confirm' lets the hand rest at R for 0.4 s with the sector read every frame, and
  takes the last one, as a pinch would.
- point: the ring follows the menu hand through the calm filter; the other hand's fingertip lands on the item's
  annular sector (0.5 R to 1.5 R) with the human's scatter and holds; 0.5 s of dwell on one item selects it (time-out
  3 s); with hysteresis, also 0.1 R on the ring's inner and outer edges.
- roll: the menu hand turns like a dial over +-60 degrees (and, separately, over +-22.5 degrees, the wrist's sideways
  range in Rahman et al.'s source); after 0.4 s at the target the last item read is taken.

A closed-form check (`e2_closed_form.mjs`) puts section 2.3's formula beside each 'dir' crossing cell: the offset
turns into off / R of angle whatever the radius (it grows with the move), the jitter is read at R / 2, and the frozen
centre keeps the calm filter's residual (0.223 of the jitter).

**Rerun.**

    node docs/research/experiments/tool-ring/e2_select.mjs          # e2-results.json, prints e2-console.txt (2 min)
    node docs/research/experiments/tool-ring/e2_closed_form.mjs     # e2-closedform.txt
    node docs/research/experiments/tool-ring/e2_filter.mjs          # e2-filter.json (section 2.2's filter costs)

**Table E2-1. Direction from a frozen centre, the human's middle aim** (wrong item, per cent; flicker: highlight
changes per trial during the 0.4 s rest; the closed form from `e2-closedform.txt`):

| N | Tracker | Closed form | Cross at R / 2 | Rest, no hysteresis | Rest, 5 degrees | Flicker, none / 5 degrees |
|---|---|---|---|---|---|---|
| 6 | E1 | 0.10 | 0.1 | 0.1 | 0.1 | 0.001 / 0 |
| 6 | webcam | 0.18 | 0.2 | 0.2 | 0.2 | 0.008 / 0 |
| 6 | poor | 0.47 | 0.4 | 0.3 | 0.3 | 0.027 / 0 |
| 8 | E1 | 1.38 | 1.3 | 1.3 | 1.4 | 0.016 / 0 |
| 8 | webcam | 1.94 | 2.1 | 2.0 | 1.8 | 0.072 / 0 |
| 8 | poor | 3.41 | 3.4 | 2.9 | 2.5 | 0.161 / 0.002 |
| 10 | E1 | 4.88 | 4.8 | 4.8 | 4.7 | 0.047 / 0 |
| 10 | webcam | 6.15 | 6.0 | 5.6 | 5.9 | 0.162 / 0 |
| 10 | poor | 9.01 | 8.7 | 7.5 | 7.6 | 0.386 / 0.005 |
| 12 | E1 | 10.06 | 9.9 | 9.9 | 9.9 | 0.083 / 0 |
| 12 | webcam | 11.91 | 11.7 | 11.5 | 11.1 | 0.276 / 0 |
| 12 | poor | 15.78 | 15.1 | 14.2 | 14.0 | 0.622 / 0.009 |

The aim alone (9 degrees, no tracker) gives 0.09, 1.24, 4.55 and 9.56 % (section 2.3), so at N = 8 the E1 tracker
adds 0.1 point, 'webcam' 0.9 and 'poor' 2.2.

**Table E2-2. How much the human's aim matters** (wrong item, per cent, low / mid / high aim; direction: crossing at
R / 2 with 5 degrees of hysteresis; pointing: dwell, 5 degrees and 0.1 R of hysteresis):

| N | Direction, E1 | Direction, webcam | Direction, poor | Pointing, E1 | Pointing, webcam | Pointing, poor |
|---|---|---|---|---|---|---|
| 6 | 0.0 / 0.1 / 1.4 | 0.0 / 0.2 / 1.6 | 0.0 / 0.4 / 2.4 | 0.0 / 0.0 / 0.1 | 0.0 / 0.0 / 0.2 | 0.0 / 0.0 / 0.4 |
| 8 | 0.0 / 1.4 / 6.1 | 0.1 / 2.0 / 7.2 | 0.6 / 3.3 / 8.9 | 0.0 / 0.0 / 1.4 | 0.0 / 0.1 / 1.7 | 0.0 / 0.5 / 2.5 |
| 10 | 0.3 / 4.6 / 13.5 | 0.9 / 6.1 / 15.1 | 2.6 / 8.6 / 16.9 | 0.0 / 0.3 / 4.4 | 0.0 / 0.9 / 5.9 | 0.2 / 2.1 / 7.4 |
| 12 | 1.5 / 9.9 / 21.3 | 2.7 / 11.6 / 22.6 | 6.5 / 15.4 / 25.4 | 0.0 / 1.3 / 8.5 | 0.1 / 2.6 / 11.0 | 1.1 / 5.3 / 13.2 |

**Table E2-3. The other hand's fingertip on the item, dwell 0.5 s, the human's middle aim** (per cent; time: from
the fingertip landing to the selection, mean seconds):

| N | Tracker | Wrong, none / with hysteresis | Timed out, none / with hysteresis | Time, none / with |
|---|---|---|---|---|
| 8 | E1 | 0.0 / 0.0 | 0.0 / 0.0 | 0.50 / 0.50 |
| 8 | webcam | 0.1 / 0.1 | 0.1 / 0.0 | 0.50 / 0.50 |
| 8 | poor | 0.2 / 0.5 | 0.5 / 0.0 | 0.51 / 0.50 |
| 10 | E1 | 0.3 / 0.3 | 0.1 / 0.0 | 0.50 / 0.50 |
| 10 | webcam | 0.5 / 0.9 | 0.5 / 0.0 | 0.50 / 0.50 |
| 10 | poor | 1.1 / 2.1 | 2.0 / 0.0 | 0.52 / 0.50 |
| 12 | E1 | 1.3 / 1.3 | 0.3 / 0.0 | 0.50 / 0.50 |
| 12 | webcam | 2.0 / 2.6 | 1.5 / 0.0 | 0.51 / 0.50 |
| 12 | poor | 2.9 / 5.3 | 4.6 / 0.0 | 0.55 / 0.50 |

(N = 6: 0.0 wrong in every cell, 0.1 % timed out at 'poor' without hysteresis.) Hysteresis turns time-outs into
selections, a few of them wrong: at N = 12 'poor', failures of either kind fall from 7.5 to 5.3 %.

**Table E2-4. The wrist dial** (wrong item, per cent, no hysteresis; flicker per trial in the 0.4 s rest):

| N | Degrees an item | +-60, mid aim: E1 / webcam / poor | Flicker, E1 / webcam / poor |
|---|---|---|---|
| 6 | 20 | 4.7 / 8.0 / 13.9 | 0.076 / 0.312 / 0.765 |
| 8 | 15 | 13.6 / 18.1 / 26.2 | 0.189 / 0.599 / 1.282 |
| 10 | 12 | 22.7 / 28.2 / 36.8 | 0.262 / 0.827 / 1.664 |
| 12 | 10 | 31.8 / 36.8 / 45.0 | 0.341 / 1.007 / 1.999 |

| N | Degrees an item | +-22.5 (wrist deviation), low aim: E1 / webcam / poor | mid aim: E1 / webcam / poor |
|---|---|---|---|
| 4 | 11.25 | 7.5 / 14.9 / 26.0 | 20.6 / 25.7 / 32.5 |
| 6 | 7.5 | 22.5 / 32.9 / 44.3 | 40.1 / 44.1 / 49.9 |
| 8 | 5.6 | 35.8 / 47.3 / 56.2 | 51.3 / 55.6 / 61.0 |

Hysteresis of 5 degrees over +-60 removed the flicker (0.029 a trial or less) and changed the errors by 1.6 points or
less; 2 degrees over +-22.5, as much as the narrow items allow, only cut it (from up to 3.25 to at most 0.67 a trial)
and changed the errors by up to 2.0 points.

**Table E2-5. A filter on the moving point, direction choice, the human's middle aim, 5 degrees of hysteresis**
(wrong item, per cent, crossing at R / 2 / at rest):

| N | Tracker | None | App's values, per axis | Casiez's, per axis | Casiez's, as a vector |
|---|---|---|---|---|---|
| 8 | E1 | 1.3 / 1.3 | 1.6 / 1.6 | 1.9 / 1.4 | 1.4 / 1.4 |
| 8 | webcam | 2.0 / 1.9 | 1.8 / 1.7 | 2.4 / 1.8 | 1.7 / 1.7 |
| 8 | poor | 3.3 / 2.6 | 2.6 / 2.5 | 3.2 / 2.5 | 2.6 / 2.6 |
| 10 | E1 | 5.0 / 4.9 | 4.9 / 4.8 | 5.6 / 4.9 | 5.0 / 5.0 |
| 10 | webcam | 6.0 / 5.8 | 5.8 / 5.8 | 6.8 / 6.0 | 5.8 / 5.7 |
| 10 | poor | 9.0 / 7.8 | 7.7 / 7.5 | 8.2 / 7.0 | 7.7 / 7.5 |
| 12 | E1 | 9.9 / 9.9 | 10.3 / 10.2 | 11.3 / 9.8 | 10.0 / 9.9 |
| 12 | webcam | 11.8 / 11.1 | 12.1 / 11.8 | 12.8 / 11.4 | 11.1 / 11.1 |
| 12 | poor | 15.6 / 14.1 | 14.4 / 14.1 | 15.7 / 13.9 | 14.0 / 13.6 |

(N = 6: 0.1 to 0.4 % for every filter.) Without noise, the direction read at R / 2 leans by up to 1.26 degrees with the
app's values per axis (at 67.5 degrees), 3.19 degrees with Casiez's per axis (at 75 degrees), and 0 with the vector
filter (`axisBias`).

**What it shows.**
1. E2a holds for the E1 and 'webcam' levels and fails for 'poor'. At N = 8 and the middle aim, the tracker adds 0.1,
   0.9 and 2.2 points. Most of E1's share is the pose-dependent offset, whose angle is off / R (1.5 degrees at R =
   98.5 px), not the jitter: a bigger ring helps, a stronger filter on a still hand does not.
2. E2b holds for direction and pointing: from 8 to 12 items the errors grow 4.4 to 7.6 times for direction (1.3 to
   9.9 %, 2.1 to 11.7 %, 3.4 to 15.1 %) and from near 0 to 1.3 to 2.9 % for pointing. The dial grows 2.3 times, from a
   rate that is already high. The human's aim moves the rates more than the tracker does (Table E2-2): at N = 8 the
   direction choice goes from 0.0 % (low aim) to 6 to 9 % (high aim).
3. Reading at rest with a pinch gives the same errors as reading at the crossing, or a little fewer (up to 1.2 points
   fewer at 'poor', where the jitter is half the angle at R that it is at R / 2); the aim is the same. The rest's real
   value is the chance to correct a wrong highlight, which the simulation does not model.
4. E2c holds for the direction choice and the dial: 5 degrees of hysteresis took the flicker from 0.62 to 0.009 a trial
   at the worst cell, with errors within 0.4 points. For pointing it also ended the time-outs, at the cost of a few
   wrong selections (up to 2.4 points at N = 12 'poor'), fewer failures in all.
5. E2d holds: the dial over +-60 degrees picks wrong 13.6 to 26.2 % of the time at N = 8 against 1.3 to 3.4 % for a
   direction; over the wrist's own sideways range even 4 items give 7.5 to 32.5 %, in line with Rahman et al.'s 13 %
   at 4 levels.
6. E2e holds: per axis, the direction of a fast move bends by up to 3.19 degrees with Casiez's beta, and the crossing
   errors rise by 0.5 to 1.7 points against the vector filter at N = 8 to 12, the same sign in all nine cells (1 in
   512 by chance). At rest the bias is gone (the filter has caught up). The app's per-axis values bend less (1.26
   degrees) because, with its small beta, both axes are filtered at nearly the same cutoff.
7. The closed form matches the simulation within 0.31 points for the E1 and 'webcam' levels and within 0.71 for 'poor'
   (`e2-closedform.txt`), where it overestimates a little: the crossing is taken at the first frame past R / 2, often
   further out, where the jitter is a smaller angle. It can stand in for the simulation in design work.

**Limits.**
- The human's aim is assumed (from pen marking menus and Rahman et al.'s wrist data, section 2.3), not measured for a
  hand in the air before a webcam. The absolute rates rest on it; the growth with N, the tracker's small share and the
  effect of hysteresis do not.
- The tracker's noise is white jitter plus one offset a trial; MediaPipe's real errors are correlated in time and have
  outliers (label flips, lost frames, E1) that are not modelled. The 'webcam' and 'poor' levels are multiples chosen
  to bracket a real camera, not measured on one (an open question, section 5).
- The paths are straight minimum-jerk moves; the rest reading has no correction by the user and no disturbance from
  the pinch itself (a closing pinch can move the hand). Pointing's move to the item is not modelled; its time is the
  dwell alone.
- 20,000 trials a cell: one standard error is 0.1 to 0.25 points for rates of 2 to 15 %, so differences under about
  0.6 points between two cells are within the noise; the 'none' column of Table E2-5 and Table E2-1 differ by up to
  0.4 points for that reason (separate random streams).

**Reproducibility.** `e2-repro.txt`: `e2_select.mjs` run twice gave the same JSON apart from the elapsed-time field;
`e2_filter.mjs` run twice gave a byte-identical `e2-filter.json` (sha256 ffcde089...). Node 22.23.5.

### E3 False activation over ordinary hand poses

**Question.** How often would an opening gesture fire when the user did not mean it, in ordinary hand use before a
webcam, and how reliably and quickly does it fire when meant? The draft's H2 sets the bar: it fails with more than about
one false opening a minute at a hold short enough to open within about half a second, or if detection fails as the hand
turns.

**Hypotheses (each could fail).**
- E3a: per frame, "the palm within 45 degrees of the camera, the hand open" agrees with the truth: under 2 % wrong
  openings among frames whose palm is truly more than 60 degrees away or whose fingers are truly bent, under 5 % misses
  among truly facing, truly open frames.
- E3b: an open-hand test from finger straightness passes under 10 % of fists, pointing and half-closed hands and over
  80 % of flat hands.
- E3c: a static gate (palm to the camera, open hand, held 0.5 s) opens less than once a minute in modelled ordinary use
  and catches over 95 % of deliberate gestures.
- E3d: a gate that needs a change first (a fist opening, 'bloom'; the hand turned over from its back, 'flip') opens
  less than once a minute.

**Method, part A (measured).** `e3_run.cjs` renders the generic hands, with `e1_render.html`, in six shapes: flat;
relaxed (0.3 rad at each finger joint); half closed (0.7); fist (1.4, thumb 0.9); pointing (index straight, the others
1.4); and a grip (index 0.75, the others 0.3 to 0.35, thumb 0.9), a hand on its way into a pinch: its thumb bends
toward the palm but does not swing across, so the tips stay 71 to 74 mm apart. Each shape turns through yaw 0 to 180
degrees and pitch from the palm and from the back, -60 to 60, in 30 degree steps; each pose 1 + 4 frames (the first
dropped while the tracker settles); both hands; noise sigma 4, seed 3683; MediaPipe 1.2.3, VIDEO mode. The fingers bend
by forward kinematics (`setPose2`): at each joint the joints beyond it turn about it, about the knuckle line. (The first
E3 render had identical truth for every shape: the models' 25 joint nodes are siblings under the Armature, so the
harness's turn of one node moved no other. That render was discarded; it also showed that E1's hands were straight,
which E1's text now says.) `e3_analyse.mjs` fits each frame with the app's functions (`bimHfCalibrate` on the flat
hand's yaw holds, `bimHfShape`, `bimHfPlace`) and computes three tests:
- palm to the camera: the fitted palm normal, with the user's-hand sign (the fix in 2.1), against the direction from
  the palm to the camera, within 30, 45 or 60 degrees;
- palm to the eye: the app's `bimHdPalmFacing` with the user's-hand sign (60 degrees, the eye 0.6 m in front of the
  camera), which is MRTK's palm-up idea seen from a desk webcam: the back of the hand toward the camera;
- open hand: each of the four fingers' straightness from MediaPipe's world points (knuckle-to-tip distance over the
  sum of its three segments, 1 when straight), mean at least 0.9 and the least at least 0.85 (a loose version: 0.8);
  and MRTK's flat-hand test, the palm normal against the normal of the palm, index tip and ring tip triangle, within 45
  degrees (`HandConstraintPalmUp`'s flatHandThreshold, 2.1).

**Method, part B (a model on the measured frames).** A seeded stream (mulberry32, seed 3684) of ordinary activities,
600 minutes a cell, 30 frames a second. Each bout is one activity, one hand and a run of held poses drawn from the
activity's measured poses; each frame's test result is one of that pose's measured frames, drawn anew every frame
('iid': noise that changes from frame to frame) or once for the whole hold ('held': noise that stays). The mix is an
assumption, not a measurement:

| Activity | Share of bouts | Share of time | A bout, s | One pose held, s | Poses drawn from |
|---|---|---|---|---|---|
| pinch and drag (the grip shape) | 35 % | 35.5 % | 1 to 4 | 0.4 to 1.2 | grip, all 17 orientations |
| point with the index | 15 % | 12.2 % | 1 to 3 | 0.4 to 1.2 | pointing, all |
| rest in view, relaxed | 20 % | 32.5 % | 2 to 6 | 1 to 3 | relaxed, all |
| release toward the camera | 10 % | 1.6 % | 0.2 to 0.6 | 0.2 to 0.6 | flat or relaxed, palm within 30 degrees of the camera |
| gesture while talking | 5 % | 4.1 % | 1 to 3 | 0.3 to 0.8 | flat or relaxed, all |
| closed hand | 10 % | 10.1 % | 1 to 4 | 0.5 to 2 | fist or half closed, all |
| out of view | 5 % | 4.1 % | 1 to 3 | | none |

That is 24.3 bouts a minute, about 2.4 releases a minute. A gate opens when its test holds for the hold time, then
cannot open again for 1 s. Deliberate trials (4,000 a cell): 0.33 s of a starting pose (relaxed, half closed or a fist,
any orientation), then the meant pose (flat, the palm within 30 degrees of the camera: yaw 0 and 30, pitch from the palm
-30 to 30; for the eye gate the back of the hand to the camera) held up to 1.5 s; caught if the gate opens in that time,
the latency counted from the meant pose's arrival. The transition gates: 'bloom', the test's run must begin within
0.6 s of a closed hand (measured straightness under 0.75), its deliberate start a fist toward the camera; 'flip', within
0.6 s of the back of the hand toward the camera (measured normal over 120 degrees from it), its start the flat hand's
back to the camera.

**Rerun.**

    node docs/research/experiments/tool-ring/e3_run.cjs        # e3-raw.json (about 2 min)
    node docs/research/experiments/tool-ring/e3_analyse.mjs    # e3-results.json, prints e3-console.txt (6 s)

**Table E3-1. What the tests see, by shape** (measured; 136 frames a shape over all orientations and both hands;
straightness and the MRTK angle as medians of the fitted frames; the open and flat tests as shares of the fitted frames;
the gates as shares of all 136 frames, a hand not found passing none):

| Shape | Found | True straightness | Measured: mean / least | MRTK angle | Open test | MRTK flat | Camera 45 | Camera 45 + open | Camera 45 + MRTK flat | Eye 60 + open |
|---|---|---|---|---|---|---|---|---|---|---|
| flat | 136 | 0.999 | 0.955 / 0.922 | 27.0 | 88 % | 85 % | 41 % | 35 % | 41 % | 38 % |
| relaxed | 136 | 0.982 | 0.947 / 0.915 | 24.4 | 84 % | 85 % | 38 % | 38 % | 38 % | 37 % |
| half closed | 128 | 0.895 | 0.853 / 0.795 | 51.6 | 10 % | 30 % | 35 % | 7 % | 13 % | 3 % |
| fist | 106 | 0.604 | 0.632 / 0.514 | 93.2 | 0 % | 7 % | 21 % | 0 % | 0 % | 0 % |
| pointing | 124 | 0.697 | 0.713 / 0.543 | 82.2 | 0 % | 10 % | 25 % | 0 % | 4 % | 0 % |
| grip | 124 | 0.956 | 0.912 / 0.815 | 48.8 | 26 % | 40 % | 32 % | 10 % | 24 % | 5 % |

**Table E3-2. The flat hand by orientation** (measured; 8 frames a pose, both hands; angles to the camera in degrees,
the measured one a median):

| Set, angle | True | Measured | Camera 45 + open | Eye 60 + open |
|---|---|---|---|---|
| yaw 0 | 5.2 | 13.4 | 100 % | 0 % |
| yaw 30 | 30.2 | 15.3 | 100 % | 0 % |
| yaw 60 | 60.0 | 36.1 | 50 % | 0 % |
| yaw 90 | 89.9 | 111.9 | 0 % | 50 % |
| yaw 120 | 119.8 | 134.2 | 0 % | 100 % |
| yaw 150 | 149.5 | 153.9 | 0 % | 100 % |
| yaw 180 | 174.8 | 156.5 | 0 % | 100 % |
| pitch from the palm -60 | 51.6 | 16.6 | 50 % | 38 % |
| pitch from the palm -30 | 24.2 | 26.0 | 100 % | 0 % |
| pitch from the palm 0 | 5.2 | 13.8 | 100 % | 0 % |
| pitch from the palm 30 | 36.5 | 25.8 | 100 % | 0 % |
| pitch from the palm 60 | 70.3 | 40.1 | 0 % | 0 % |
| pitch from the back -60 | 119.2 | 133.0 | 0 % | 0 % |
| pitch from the back -30 | 146.3 | 124.7 | 0 % | 63 % |
| pitch from the back 0 | 174.8 | 155.0 | 0 % | 100 % |
| pitch from the back 30 | 153.9 | 135.5 | 0 % | 100 % |
| pitch from the back 60 | 120.4 | 105.4 | 0 % | 0 % |

Against the truth, over the 754 frames found: "camera 45 + open" opened wrongly in 0 frames (truly over 60 degrees
away, or a finger truly bent under 0.85) and missed 0 of 56 truly within 30 degrees with every finger truly straight;
"camera 60 + open", 0 wrong (truly over 75) and 0 missed of 80; "camera 30 + open", 30 wrong (truly over 45) and 0
missed of 32.

**Table E3-3. False openings a minute of modelled ordinary use** ('iid' / 'held'), and deliberate gestures caught:

| Gate | Hold 0.2 s | 0.3 s | 0.5 s | 0.8 s | Caught |
|---|---|---|---|---|---|
| camera 45, no open test | 21.8 / 22.1 | 19.8 / 20.1 | 16.1 / 16.1 | 11.2 / 11.2 | 100 % |
| camera 30 + open | 10.6 / 11.2 | 9.5 / 9.8 | 7.4 / 7.7 | 4.6 / 5.1 | 89 to 91 % |
| camera 45 + open | 13.2 / 13.5 | 11.7 / 11.9 | 9.2 / 9.6 | 6.2 / 6.4 | 100 % |
| camera 45 + loose open | 16.4 / 16.6 | 14.8 / 15.2 | 12.0 / 12.2 | 8.2 / 8.3 | 100 % |
| camera 60 + open | 13.8 / 14.9 | 12.4 / 13.7 | 10.0 / 10.4 | 6.7 / 7.1 | 100 % |
| camera 45 + MRTK flat | 16.7 / 16.9 | 15.1 / 15.6 | 11.7 / 12.3 | 8.1 / 8.5 | 100 % |
| eye 60 + open (the back to the camera) | 9.8 / 9.9 | 8.4 / 9.0 | 6.7 / 7.4 | 4.7 / 5.2 | 90 to 93 % |
| bloom: a fist, then camera 45 + open | 1.71 / 1.42 | 1.37 / 1.35 | 1.20 / 1.05 | 0.80 / 0.73 | 99 % / 90 % |
| flip: the back, then camera 45 + open | 4.7 / 4.6 | 4.2 / 4.2 | 3.7 / 3.5 | 2.6 / 2.5 | 99 % / 92 to 93 % |

The median latency equals the hold time in every cell that caught.

**Table E3-4. Where the false openings come from** (a minute, hold 0.5 s, 'iid'):

| Gate | Pinch and drag | Point | Rest | Release | Gesture | Closed | Total |
|---|---|---|---|---|---|---|---|
| camera 45 + open | 1.82 | 0 | 5.64 | 0.80 | 0.80 | 0.16 | 9.21 |
| bloom | 0.22 | 0 | 0.57 | 0.22 | 0.15 | 0.05 | 1.20 |
| flip | 0.86 | 0 | 1.89 | 0.36 | 0.48 | 0.06 | 3.66 |

**What it shows.**
1. E3a holds for the 45 and 60 degree cones (no wrong openings and no misses against the truth) and fails for 30
   degrees, whose 30 wrong openings show why: the measured normal reads a tilt out of the picture's plane low (true 60
   and 70 degrees read as 36 and 40; pitch -60 from the palm, truly 52 degrees, as 17). A measured 45 degrees is about a
   true 60.
2. E3b holds: the open test passes no fist and no pointing hand, 10 % of half-closed hands and 26 % of grips, against
   88 % of flat hands and 84 % of relaxed ones. MRTK's flat test separates less well (30 % of half-closed hands, 40 % of
   grips). Neither tells a relaxed hand from a flat one: their measured straightness is 0.947 and 0.955.
3. E3c fails in this model: every static gate opens 4.6 to 22 times a minute; with the 45 degree cone, the open test
   and a 0.5 s hold, 9.2 to 9.6. A longer hold helps little (13.2 at 0.2 s, 6.2 at 0.8 s), because the poses that pass
   are held for seconds: most of the openings (5.6 a minute) come from a relaxed hand resting in view with the palm to
   the camera, 1.8 from grips that read as open. With no resting hand ever facing the camera, 3.6 to 4.1 a minute would
   remain at 0.5 s and 1.8 to 2.0 at 0.8 s. The palm toward the eye (the back of the hand to the camera) does no better, 6.7 to 7.4.
4. E3d holds for the bloom only with a 0.8 s hold (0.73 to 0.80 a minute; 1.0 to 1.2 at 0.5 s), catching 90 to 99 % of
   deliberate fist openings. The flip does worse here (2.5 to 4.7), but this model turns hands over by jumping between
   poses at random, far more often than real hands do; it is the least trustworthy number in the table.
5. Detection does not fail as the hand turns within about 30 degrees of the camera: every meant pose passed in every
   measured frame (Table E3-2); at 60 degrees, half the frames.

H2, as written, is falsified for a static palm gesture with a hold of 0.5 s or less, in this model. A closed hand that
opens toward the camera, held about 0.8 s, comes to the bar; anything well below it needs a trigger that ordinary hand
use does not make. That is Kohlsdorf and Starner's point, "Without a push-to-gesture trigger, such gestures are highly
susceptible to false positives" (P), and section 4 draws the design from it.

**Limits.**
- The activity mix, the bout lengths and above all the orientations (most activities draw uniformly from the 17
  measured ones) are assumptions; they set the absolute rates. The gates' ranking, the small effect of the hold on
  long-held poses and the relaxed hand looking like a flat one carry over. Real resting hands may face the camera less
  often (lower rates) or, held up for tracking, more often.
- Orientations change by jumps between poses 30 degrees apart, at the end of each hold; real hands turn smoothly, so
  the transition gates, the flip above all, are modelled roughly.
- The grip is not a closed pinch (tips 71 to 74 mm apart); a real pinch, thumb on the index, probably fails the open
  test more often, so the grips' 1.8 a minute is likely too high. A pinch-confirm gate (an open palm, then a pinch while
  still facing the camera) could not be measured: no closed pinch was rendered.
- One model hand at one distance, rendered and lightly noised: a real webcam brings more noise, blur and lost frames.
- 'held' draws one frame per hold (noise that stays), 'iid' one per frame; they differ by 1.3 a minute at most, so the
  conclusions do not hang on that choice.

**Reproducibility.** `e3-repro.txt`: `e3_run.cjs` run a second time gave identical MediaPipe answers in all 1020 frames;
`e3_analyse.mjs` run twice gave a byte-identical `e3-results.json` (sha256 6fa72e29...).

## 4. Recommendations for the design

Each recommendation names the findings it rests on (section 1 numbers them; sections 2 and 3 hold the evidence).

1. **Fix the palm-facing sign before building on it** (findings 1 and 2; 2.1, E1). `bimHtFeed` passes MediaPipe's
   label to `bimHdPalmFacing`, whose convention is the user's own hand; pass `bimHfUser(side)`. Measured: 19 % agreement
   with the truth as called, 89 % after the fix (Table E1-4). The flag also gates the pinch (`pinch: !palm && ...`):
   today a pinch is blocked when the palm faces the camera, the very pose this ring opens with, and allowed when it
   faces the user; after the fix that is the other way round, as the header comment intends. The V276 browser check's
   synthetic hand pairs a palm-to-camera right hand with the label 'right', which MediaPipe does not produce, so the
   check passed; a unit test with MediaPipe's real pairing should come with the fix. (P, high.)
2. **Anchor: MediaPipe's own palm centre in the picture** (the mean of landmarks 0, 5, 9, 13 and 17), on its ray at
   the fitted palm's depth (finding 3; E1, Tables E1-1 and E1-2). It moved a median of 1.6 px against the hand through
   turns up to 60 degrees (90th percentile 5.8, largest 12.9), against 4.5 / 13.2 / 34.7 for the fitted 3D palm, worse
   for the wrist, and 8.9 / 42.9 / 96.9 for a point beside the hand. Not the fingertips: they move with every pinch. If
   the drawn hand (the 3D fit) then sits a few pixels off the ring, shifting the fit's translation so its palm projects
   onto MediaPipe's palm centre removes the offset (an engine change outside the ring; optional). (P, high for the
   ranking, medium for the pixels: one rendered hand.)
3. **Plane: a flat ring facing the screen, north up, never rolled or tilted with the hand; its centre frozen when it
   opens** (findings 3, 4 and 8; 2.1, E1, E2). The measured palm normal is poor (residuals 9.8 / 42.6 / 72.6 degrees,
   up to 35 degrees between frames in a fast turn) and so is the depth (16.5 / 105.6 / 168.5 mm); a ring tilted or
   placed with them would swing. The roll measures well (1.2 / 5.0 / 8.6 degrees), but a ring that turns with the wrist
   moves the items under the user's aim, which is what the owner found confusing ("when we rotate the hand, it kind of
   confuses"). MRTK's hand constraint faces the camera (LookAtMainCamera, P). Freezing the centre makes the hand's
   movement the choice (a marking menu) and stops the ring chasing the hand. (P for the measurements, S for the owner's
   report; high.)
4. **Filter: the anchor through a vector One Euro filter in camera pixels, minimum cutoff 0.5 Hz, beta 0.007 per
   px/s, derivative cutoff 1 Hz, until the ring opens** (finding 5; 2.2, E1-3, `e2-filter.json`, E2's axis bias). At
   320 px/s it trails by 13 px where the app's settings trail by 35; it leaves 0.24 to 0.28 of the still jitter against
   0.31; a turning hand is followed within 6 degrees at 180 degrees a second against 20; and as a vector it bends no
   direction (per axis: up to 3.19 degrees, 0.5 to 1.7 points more errors at 8 to 12 items). Separately, the tracker's
   own filter (`BIM_HT_EURO`, beta 0.5 per m/s) is about 17 times less responsive than Casiez's tuning; raising beta
   toward 8.6 per m/s (0.007 px per px/s at 0.45 m) would cut the drawn hand's lag about threefold. That is a change to
   the existing tracker and needs its own check. (P, medium-high: rendered motion, white noise.)
5. **Choose by direction: the hand moves from the frozen centre toward an item; the item under that direction is
   highlighted once the palm is at least half the ring's radius out; a pinch confirms; coming back inside a quarter of
   the radius clears the highlight** (findings 6 and 7; 2.3, E2). Direction errors were 1.3 to 3.4 % at 8 items for the
   middle aim and 0.1 to 0.4 % at 6; a wrist dial was 13.6 to 26.2 % at 8 (and 7.5 to 32.5 % at only 4 over the wrist's
   sideways range): no dial. Pointing with the other hand's fingertip was the most accurate (0.0 to 0.5 % at 8) but needs
   both hands close together in the picture, where MediaPipe can merge or lose them, and a dwell; keep it as a later
   option. (P for the simulation and the pen data; high for the ranking, medium for the rates: the aim of a hand in the
   air is assumed.)
6. **At most 8 items a ring; 6 when the camera or the user's aim is poor; more tools by a second ring or pages, not by
   more sectors** (finding 7; 2.3, E2). From 8 to 12 items the errors grew 4.4 to 7.6 times (1.3 to 9.9 % at E1's
   noise); with a less steady aim, 8 items gave 6.1 to 8.9 % and 6 items 1.4 to 2.4 %. Zhao et al. found breadth 8 the
   most that keeps accuracy over 90 % at depth 2 with a pen. Fitts' law costs only 0.05 to 0.1 s more for 12 items: N
   is about errors, not time. (P; high that errors climb steeply past 8, medium for the absolute rates.)
7. **Hysteresis: 5 degrees on the sector edges and 0.1 of the radius on the inner and outer thresholds** (finding 8;
   E2). The highlight's flicker fell from 0.62 to 0.009 changes a trial in the worst case, with errors within 0.4
   points; the radial margin ended the pointing method's time-outs. Rule: at least 3 times the frame-to-frame angular
   jitter at the reading radius, and under a quarter of the half-sector. (P, high.)
8. **Opening: not a static palm pose on its own. In the first phase, arm the ring with an explicit trigger (a key held
   on a desktop, an on-screen button on an iPad), then the hand opens it; if a gesture alone is wanted, a fist opening
   into a flat palm toward the camera, held about 0.8 s** (findings 9 to 12; 2.4, E1, E3). In the model, every static
   gate opened 4.6 to 22 times a minute (9.2 to 9.6 at a 0.5 s hold with the palm within 45 degrees and an open hand),
   far over the bar of one a minute, because a relaxed hand resting with the palm to the camera looks like the gesture;
   the bloom with a 0.8 s hold opened 0.73 to 0.80 times a minute and caught 90 to 99 % of deliberate openings, 0.8 s
   after the hand opened. Thresholds for the palm test: within 45 degrees of the camera as measured (about 60 true; no
   wrong openings and no misses against the truth, where 30 degrees made 30 wrong openings), and the open-hand test of
   E3 (straightness mean at least 0.9, the least finger at least 0.85), not MRTK's flat test (weaker). Not palm up and
   not the palm toward the user's eye: palm up is edge-on to a desk webcam, where the measured facing is least sure (E1:
   median errors of 16 to 21 degrees, 90th percentiles over 40, for true angles from 60 to 120); tipped back toward the
   user, the hand was lost in all 36 frames at pitch -90 and its handedness label flipped from -45 to -75 (E1); and the
   back of the hand to the camera tracks worse and gated no better (E3). Close the ring when the palm turns away past 60 degrees (hysteresis against the 45 that opens it), when
   the hand is lost for the tracker's 300 ms, or after a choice. Keep a false opening cheap: nothing is chosen without
   the move and the pinch. The bloom's numbers are a model's; measure them on real webcams with real users before they
   are final. (P for the measured frames and the quoted sources; the rates are a model, medium-low.)
9. **Size: the ring's radius 12 to 13 cm at the hand (about 0.7 of the calibrated hand length), so the items clear the
   fingers (the middle fingertip is 11 cm from the palm centre on the model hand), read at half of it (6 cm of travel);
   fixed in screen pixels when it opens; on screen at least 120 px and at most 0.4 of the view's smaller side; icons at
   least 44 px** (finding 13; 2.5). On an 800 px view the
   12 cm ring is 384, 256, 192 and 144 px in radius at 0.3, 0.45, 0.6 and 0.8 m, so the clamp (320 px) matters only
   closer than about 0.36 m; 8 items are then 113 to 251 px apart along the ring, room for 44 px icons (WCAG 2.2's enhanced target,
   AAA; 24 px is its AA minimum). E2's error rates at 8 cm are an upper bound at 12 cm: the tracker's share falls as the
   radius grows. In the flat (orthographic) view the hand, and so the ring, is drawn as if at 0.45 m whatever its depth.
   (P for the projection, read in the code; the 12 cm from the model hand's proportions; medium.)

## 5. Open questions

1. **A real webcam's noise.** E1 and E3 used rendered hands with mild white noise; MediaPipe's jitter, pose-dependent
   offsets, lost frames and label flips on real desktop and iPad cameras, in real light, are not measured. E2's
   'webcam' and 'poor' levels are brackets, not measurements. A recorded session per device would replace them.
2. **The iPad's camera.** `bimHdFocal(640, 60)` assumes a 60 degree field; front cameras are often wider, and Center
   Stage crops while it runs. The fitted depth, and with it the drawn hand's and the ring's size, scales with the focal
   error. Read or measure each device's field of view.
3. **How precisely a hand in the air aims a direction before a webcam** (sigma_human). E2 assumed 6, 9 and 12 degrees
   from pen marking menus; Ren and O'Neill's freehand marking-menu study (3DUI 2012) was not reachable here. A short
   test with users would fix the absolute error rates and so the final N.
4. **False openings in real ordinary use.** E3's activity mix and orientations are assumptions. Recording ordinary
   hand use once (Kohlsdorf and Starner's EGL method) and replaying it against each gate would give the real rate per
   minute and, for shipping, per hour.
5. **A closed pinch.** E3's grip did not close (the thumb does not swing across); rendering a pinch with the thumb on
   the index would test the open test's rejection of pinches and a pinch-confirm gate.
6. **MediaPipe's own smoothing in VIDEO mode.** Whether the vendored Hand Landmarker 1.2.3 tracks and smooths landmarks
   between frames, and so adds lag of its own before the app's filter, was not verified.
7. **Two hands close together** (the pointing alternative): how MediaPipe behaves when the hands overlap in the
   picture, and whether the ring should freeze when the other hand approaches, as Microsoft's menus do.
8. **Fatigue.** Holding the hand up to open and use the ring tires the arm; the cost was not researched here.
9. **The drawn hand's offset from MediaPipe's palm centre**, and the tracker's own filter (beta toward 8.6 per m/s):
   both are changes to the existing engine and need their own check (section 4, recommendations 2 and 4).
10. **E1's hands were straight-fingered** (the harness's curl moved nothing, found in E3). E1's anchors and normals
    were measured on that pose only; a bent hand moves the fingertip centroid and may change the fitted normal.

## 6. Search log and references

**Search log** (all 2026-12-24; web searches are pointers, U, until the source itself was read):

| # | Query | What it led to |
|---|---|---|
| 1 | Ultraleap XR design guidelines hand menu attached UI palm | Ultraleap's hand-controls page, read (P) |
| 2 | Kurtenbach Buxton 1993 "The limits of expert performance using hierarchic marking menus" pdf | the paper's PDF, read (P) |
| 3 | Callahan Hopkins Weiser Shneiderman 1988 "empirical comparison of pie vs. linear menus" pdf | ACM page behind a bot check; Hopkins' Usenet account read (S) |
| 4 | Accot Zhai 2002 "More than dotting the i's" crossing-based interfaces pdf | the PDF host failed its TLS check, IBM's page unreachable; Wikipedia (S), abstract (U) |
| 5 | Ren O'Neill "3D marking menu selection with freehand gestures" 3DUI 2012 pdf | full text refused (403) at CORE and Bath; abstract only (U) |
| 6 | Zhao Agrawala Hinckley "Zone and polygon menus" marking menu breadth 8 12 16 error rate pdf | Microsoft Research PDF, read (P; it needed a browser user agent) |
| 7 | Kopper Bowman Silva McMahan "A human motor behavior model for distal pointing tasks" angular Fitts pdf | not read itself; through Lane et al. 2025 (S) |
| 8 | Batmaz Stuerzlinger "The Effect of Rotational Jitter on 3D Pointing Tasks" 0.5 1 degree throughput results | the 2019 and 2020 PDFs, read (P) |
| 9 | Ashbrook Starner MAGIC "everyday gesture library" false positives per hour CHI 2010 pdf | the CHI PDF's host reset the connection; Kohlsdorf and Starner, JMLR 2013, read instead (P) |
| 10 | Ruiz Li "DoubleFlip" motion gesture delimiter false positive rate everyday motion data CHI 2011 | Google Research archive PDF, read (P) |
| 11 | "More than dotting the i's" Accot Zhai crossing-based interfaces pdf goal crossing Fitts law | as 4 |
| 12 | Rahman Gustafson Irani Subramanian "Tilt techniques: investigating the dexterity of wrist-based input" CHI 2009 | the PDF, read (P) |

Fetched directly, without a search: the Microsoft, Unity, Meta and W3C pages, Casiez's page, PDF and code, the MRTK
sources at pinned commits and the XRI package from Unity's registry (below). Counter-evidence was sought on purpose
for each topic: Ultraleap's grid layout and Microsoft's small menus (2.1, 2.3), Rahman et al.'s 4 deviation levels
against a dial (2.3), palm-up menus shipping on headsets and DoubleFlip's low rate (2.4), Batmaz and Stuerzlinger on
how much jitter matters (2.2).

**References** (read 2026-12-24 unless noted; level as used here):

Practice, code and standards
- MRTK2: microsoft/MixedRealityToolkit-Unity at 7b3b118410acc57ce65d374361cf8d811d955e6a,
  `Assets/MRTK/SDK/Features/Utilities/Solvers/` (HandConstraint.cs, HandConstraintPalmUp.cs, Solver.cs,
  SolverHandler.cs, RadialView.cs, Follow.cs, Orbital.cs), from raw.githubusercontent.com. Read: the activation,
  flat-hand, safe-zone, rotation and smoothing code and defaults. P.
- MRTK3: MixedRealityToolkit/MixedRealityToolkit-Unity at 83c8c1d5dd26cb80dd2dd6eaa910ddc326ea070f,
  `org.mixedrealitytoolkit.spatialmanipulation/Solvers/` (the same seven files). Read: as MRTK2, to confirm the
  values carried over. P.
- Unity XR Interaction Toolkit 3.1.2:
  https://download.packages.unity.com/com.unity.xr.interaction.toolkit/-/com.unity.xr.interaction.toolkit-3.1.2.tgz
  (HandMenu.cs, FollowPresetDatum.cs, the Hands Interaction Demo's follow presets) and
  https://docs.unity3d.com/Packages/com.unity.xr.interaction.toolkit@3.1/manual/hand-menu.html. P.
- Microsoft, "Hand menu", https://learn.microsoft.com/en-us/windows/mixed-reality/design/hand-menu (updated
  2025-01-08). Read: activation, false activation, world-locking, two hands. P.
- Meta, "Hands UI best practices", https://developers.meta.com/horizon/design/hands-ui-best-practices/ (updated
  2026-12-15). Read: wrist-attached menus, spacing. P.
- Ultraleap, "Hand controls", https://docs.ultraleap.com/xr-guidelines/Components/handcontrols.html. Read: palm
  button, layout. P.
- W3C, Understanding WCAG 2.2: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html (2.5.8, AA,
  24 by 24 CSS px) and https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html (2.5.5, AAA, 44 by 44).
  P.
- This repository (P, read): `src/js/engine/xr/hand-track.js` (bimHtFeed, BIM_HT_EURO, BIM_HT_EYE, BIM_HT_LOST),
  `hand-model.js` (bimHdPalmFacing, bimHdPinch, bimHdFrom21), `hand-pose.js` (bimHdToWorld, bimHdFocal), `hand-fit.js`
  (bimHfCalibrate, bimHfShape, bimHfPlace, bimHfUser), `hand-view.js`, `hand-input.js`, `src/js/engine/io/import-entry.js`
  (toScreen); `tests/unit/hand-model.test.mjs`, `tests/e2e/bim_phase276_hands_check.mjs`; the pinned runtimes
  `runtime/mediapipe/1.2.3` and `runtime/webxr-hands/1.0.20`.

Papers
- Casiez, Roussel, Vogel, "1 Euro filter: a simple speed-based low-pass filter for noisy input in interactive systems",
  CHI 2012: https://gery.casiez.net/publications/CHI2012-casiez.pdf, and the reference code,
  https://github.com/casiez/OneEuroFilter at 3e2b68b692be3465444057698819ac258ddcdc71 (javascript, python). Read: the
  equations, the tuning procedure and its values, the code's derivative step. P.
- Soukoreff, MacKenzie, "Towards a standard for pointing device evaluation, perspectives on 27 years of Fitts' law
  research in HCI", IJHCS 61 (2004): https://www.yorku.ca/mack/ijhcs2004.pdf. Read: Equations 1 and 2. P.
- Kurtenbach, Buxton, "The limits of expert performance using hierarchic marking menus", CHI 1993 (a PDF copy; the
  authors' page https://www.billbuxton.com/MMExpert.html). Read: breadth and depth results, off-axis errors. P.
- Zhao, Agrawala, Hinckley, "Zone and polygon menus: using relative position to increase the breadth of multi-stroke
  marking menus", CHI 2006:
  https://www.microsoft.com/en-us/research/wp-content/uploads/2016/11/Zone-Polygon-Menus-CHI-2006.pdf. Read: the
  orientation-menu accuracies and the quoted limits. P.
- Rahman, Gustafson, Irani, Subramanian, "Tilt techniques: investigating the dexterity of wrist-based input", CHI 2009:
  http://hci.cs.umanitoba.ca/assets/publication_files/2009-CHI-Rahman-TiltDexterity.pdf. Read: levels per axis, ranges
  of motion, error rates. P.
- Batmaz, Stuerzlinger, "The effect of rotational jitter on 3D pointing tasks", CHI 2019 late-breaking work:
  https://vvise.iat.sfu.ca/user/data/papers/rotjitterpointing.pdf; and "No jitter please: effects of rotational and
  positional jitter on 3D mid-air interaction" (2020): https://vvise.iat.sfu.ca/user/data/papers/nojitter.pdf. Read:
  the jitter levels and their effects on throughput and errors. P.
- Lane, Lu, Davari, Teather, angular Fitts models for VR pointing (IEEE TVCG 2025): https://arxiv.org/pdf/2505.03027.
  Read: the models compared and the best fit. P for their result; S for Kopper et al.'s model as they give it.
- Kohlsdorf, Starner, "MAGIC summoning: towards automatic suggesting and testing of gestures with low probability of
  false positives during use", JMLR 14 (2013): https://jmlr.org/papers/volume14/kohlsdorf13a/kohlsdorf13a.pdf. Read:
  the metric (false positives per hour), the everyday gesture library, the push-to-gesture quote. P.
- Ruiz, Li, "DoubleFlip: a motion gesture delimiter for mobile interaction", CHI 2011:
  https://research.google.com/pubs/archive/37155.pdf. Read: the data set and the false-positive result. P.
- Callahan, Hopkins, Weiser, Shneiderman, "An empirical comparison of pie vs. linear menus", CHI 1988. S: co-author
  Hopkins' Usenet account, https://nic.funet.fi/pub/graphics/misc/news+mails/Comp.graphics/piemenues.txt (the ACM page
  was blocked).
- Accot, Zhai, "More than dotting the i's: foundations for crossing-based interfaces", CHI 2002. S through
  https://en.wikipedia.org/wiki/Crossing-based_interface; U from the abstract.
- Ren, O'Neill, "3D marking menu selection with freehand gestures", 3DUI 2012. U: the abstract at
  https://researchportal.bath.ac.uk/en/publications/3d-marking-menu-selection-with-freehand-gestures/ (full text 403).
- Kopper, Bowman, Silva, McMahan, "A human motor behavior model for distal pointing tasks", IJHCS 2010. S through
  Lane et al. 2025.

Experiments (this note's, P): `docs/research/experiments/tool-ring/` holds every script with its rerun command in its
header, the raw outputs (`e1-raw.json`, `e3-raw.json`), the results (`e1-results.json`, `e2-results.json`,
`e2-filter.json`, `e2-closedform.txt`, `e3-results.json`, `sizes.txt`), the console outputs and the reproduction
records (`e1-repro.txt`, `e2-repro.txt`, `e3-repro.txt`). Node 22.23.5, Chromium 158.0.8127.88 (SwiftShader),
MediaPipe Hand Landmarker 1.2.3, three.js 0.187.0.
