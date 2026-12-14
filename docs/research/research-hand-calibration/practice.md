# How shipping products calibrate, store and show the user's hand

Part of the hand-calibration research (`docs/research/research-hand-calibration/`). Scope: what
platforms and products that ship hand tracking publish about (1) fitting the hand's size and bone
lengths to the user, (2) storing that profile and treating it as personal data, and (3) drawing the
hand in the scene. Plus the privacy law angle: Illinois BIPA and a hand profile kept in the browser.

Levels, per `docs/research/research-protocol.md`: **P** primary text read (vendor documentation,
statute text, specification source, paper PDF); **S** dependable secondary (a mirror of a statute, a
news report of a paper, a forum post read in full); **U** search-engine summary only (planning only,
never reaches the code). Sources read 2026-12-12 to 2026-12-14 (fetching stopped on 12-12 at a usage
limit and resumed 12-14; every date below is the read date).

## 1. Question and hypotheses

Question: how do shipping hand-tracking platforms personalise, store and display the user's hand, and
what does that mean for a browser app that would keep a hand profile locally?

- H1: platforms calibrate per-bone lengths with an explicit user step. **Mostly falsified.** Meta and
  Ultraleap expose one uniform scale estimated continuously, with no user step (sections 2.1, 2.3).
  Apple has an explicit setup step ("hand setup") but does not document what it measures; it tells
  apps only "approximate size and shape" (2.2). No vendor read documents a per-bone calibration
  exposed to apps.
- H2: the hand profile is stored per device, not per app. **Supported** for Meta (on device, up to
  three years, user can turn storage off; also on Meta servers up to 90 days) and Apple (on device;
  in iCloud from visionOS 26; Guest User does their own setup). Apps do not store it; they read it
  each session through the platform API.
- H3: vendors treat hand size as sensitive. **Supported**: Apple, Android XR and WebXR all gate hand
  data behind an explicit permission; WebXR additionally requires the user agent to anonymise hand
  data "so specific that one can detect individual users". Meta argues the opposite for one value:
  its hand size is "not unique to you" (an estimated scale like "1").
- H4: the default shipped hand is a translucent, not an opaque, hand. **Supported** for Meta (fresnel
  fill with "constant slight transparency" and a translucent outline) and Ultraleap (Ghost and
  Outline prefabs). Apple shows the real hands (passthrough) by default; Snap draws no hand mesh in
  its documented visuals, only a fingertip glow and a palm occluder.
- H5 (counter-evidence sought): hiding or ghosting the hand always helps. **Partly falsified**:
  one study found invisible hands fastest but split preference; another found the disappearing hand
  consistently among the least preferred (section 5).

## 2. Findings by platform

### 2.1 Meta Quest (Horizon OS, Interaction SDK)

Calibration
- Hand size is one uniform scale against a reference hand: "The `HandScale` field is the scale of the
  user's hand, relative to the default hand model scale of 1.0", and apps should "use the value to
  scale the hand for rendering and interaction simulation at runtime". Enabling hand tracking "grants
  your app access to certain user data, such as the user's estimated hand size and hand pose data";
  that data "is only permitted to be used for enabling hand tracking within your app". Meta, Native
  "mobile hand tracking", https://developers.meta.com/horizon/documentation/native/android/mobile-hand-tracking/
  (no date on page). **P**
- Unity: "Update Root Scale ... gets an estimation of the user's hand size via uniform scale against
  the reference hand model"; "By default, the reference hand model is scaled to 100% (1.0)"; clear the
  box to keep the default size. Meta, "Set up hands", updated 2026-10-14,
  https://developers.meta.com/horizon/documentation/unity/unity-handtracking-hands-setup/ **P**
- OpenXR (`XR_FB_hand_tracking_mesh`): `XrHandTrackingScaleFB` reports `sensorOutput` ("the
  currently measured scale") and lets an app force a scale with `overrideHandScale` /
  `overrideValueInput`; 1.0 with override gives joints "in mesh binding scale". Khronos registry,
  https://registry.khronos.org/OpenXR/specs/1.1/man/html/XrHandTrackingScaleFB.html (read through a
  search summary only) **U**
- No user-facing "hand size" setting was found in Horizon OS (searched; none documented). **U**
  (absence of evidence).
- The companion note `meta.md` records that Meta's papers calibrate one global scale of a template
  skeleton (MEgATrack, UmeTrack), consistent with the single `HandScale`.

Storage and privacy
- Meta "Hand and Body Tracking Privacy Notice", effective 2025-02-24,
  https://www.meta.com/legal/quest/hand-tracking-privacy-notice/ **P**:
  "Estimated hand size data is also processed on device or on Meta servers." "We store estimated
  hand size data on our servers to ensure hand and body tracking works properly; ... this data will
  be deleted within 90 days". "Estimated hand size data may also be stored on your device ... to
  provide you with a more consistent experience across play sessions"; "the device will be
  programmed to delete the data within three years ... or if you choose to turn off storage";
  "Unless storage is on, estimated hand size data will be deleted from your device at the end of
  each play session." The data "is based on generic models and standardized numerical values" so "it
  is not unique to you" (example: "your estimated hand size might be '1'"). Apps that support hand
  tracking "will collect your abstracted hand and body data".
- Reading: the profile is per device (and per Meta account on servers), not per app; the user has a
  switch for on-device storage. Meta's legal position is that a scale ratio is not a unique
  identifier.

Display
- Meta "Hand representation" design page, updated 2025-11-03,
  https://developers.meta.com/horizon/design/hand-representation/ **P**. Three types: avatar hands
  (user-defined; "not recommended in passthrough due to potential uncanny valley experiences"),
  custom hands (developer-defined, the common case), and hands in passthrough (no virtual hand drawn).
  The default custom hand: fill uses "a fresnel blending two dark grey tones ... and a constant slight
  transparency", outline "a translucent light grey"; "Both the fill and outline fade out at the wrist,
  since the wrist's angle isn't tracked." The transparent fill keeps hands visible "without obscuring
  what's behind it".
- Feedback lives on the hand: "The outline is light grey when your hand is open"; it brightens as
  fingers curl or approach an object; "The pinching fingers turn light blue as you start to pinch."
- Passthrough occlusion: physical hands "will be occluded by the virtual objects" even when in front.
  Three remedies: overlay virtual hands (blend them "only when the user is near virtual objects");
  mask with the hand mesh (makes "the area transparent where the hands overlap the virtual content";
  "only for small virtual objects" and "only when there's no need for precise interactions"; pressing
  a small button is hard); blended mask plus outline ("dynamically increasing the opacity and
  strength of the virtual hand visualization" near the target). Warning: direct-touch users "might
  become confused if both the virtual and passthrough hands are visualized."
- Do/don't: in immersive scenes blend the virtual hand in only when it approaches an interactable;
  avoid showing it "when it is not near" one.
- Interaction SDK `HandVisual` can draw raw and "synthetic" (modified, e.g. snapped-to-object) hands
  at once. https://developers.meta.com/horizon/documentation/unity/unity-isdk-hand-visual/ ,
  updated 2025-11-06. **P**

### 2.2 Apple Vision Pro (visionOS)

Calibration
- An explicit hand setup step at first use; redo it from "Settings > Eyes & Hands > Redo Hand
  Setup", "Siri, set up hands", or quadruple-press the top button (redoes hand and eye setup).
  Guest users "complete eye and hand setup when they put on the device, and your settings return when
  they stop using it." Apple Vision Pro User Guide,
  https://support.apple.com/guide/apple-vision-pro/tanf67b02683/visionos **P**. The page does not
  say what the hand setup measures.
- ARKit gives apps `HandAnchor` (world transform, `handSkeleton`, `chirality`, `isTracked`) and
  `HandSkeleton` joints with `isTracked` per joint.
  https://developer.apple.com/documentation/arkit/handanchor ,
  https://developer.apple.com/documentation/arkit/handskeleton **P**. No scale or bone-length field is
  documented; the skeleton's joint transforms carry the user's proportions.
- Apple's own sample "Animating hand models in visionOS" drives a 27-joint glove by copying only joint
  rotations and the wrist transform: "the `updateJointRotations` method iterates through each joint,
  extracts its rotation ... and applies that rotation to the corresponding joint in the glove model."
  The glove keeps its modelled bone lengths; it hides when `isTracked` is false.
  https://developer.apple.com/documentation/visionos/animating-hand-models-in-visionos **P**

Storage and privacy
- "Eyes, Hands & Privacy", dated 2026-09-14, https://www.apple.com/legal/privacy/data/en/eyes-hands/
  **P**: Vision Pro "takes measurements of your eyes and hands"; "These measurements do not leave the
  device"; but on visionOS 26 or later "your setup data will automatically be saved in iCloud" (the
  page does not reconcile the two). "An app must request your permission to access your hand
  structure and movements"; with permission an app gets "the approximate size and shape of your hands
  and your hand movements." A Guest User may save setup data on a paired iPhone/iPad (also iCloud).
- HIG, Gestures: custom gestures need a Full Space "and you must request people's permission to
  access information about their hands." https://developer.apple.com/design/human-interface-guidelines/gestures
  (read as the HIG's JSON data file) **P**

Display
- `upperLimbVisibility(_:)`: "Sets the preferred visibility of the user's upper limbs, while an
  ImmersiveSpace scene is presented." `.automatic`, `.visible`, `.hidden`; "you can also hide them,
  for example, in order to display virtual hands instead"; it "only sets a preference and ultimately
  the system will decide". https://developer.apple.com/documentation/swiftui/view/upperlimbvisibility(_:) **P**
- Default: the real hands show through (passthrough, and in full immersion the system can still show
  the upper limbs). A forum answer says a single limb cannot be hidden alone
  (https://developer.apple.com/forums/thread/743664). **U**
- HIG, Immersive experiences, "Displaying virtual hands" **P**
  (https://developer.apple.com/design/human-interface-guidelines/immersive-experiences):
  "Prefer virtual hands that match familiar characteristics"; "Use caution if you create virtual
  hands that are larger than the viewer's hands. Virtual hands that are significantly bigger than
  human hands can prevent people from seeing the content they're interested in and can make
  interactions feel clumsy ... appearing to be too close to the viewer's face." "If there's an
  interruption in hand-tracking data, fade out virtual hands and reveal the viewer's own hands. Don't
  let the virtual hands become unresponsive and appear frozen."
- HIG, Gestures: "If possible, don't anchor content to a person's hands or wrists"; direct gestures
  "are best for infrequent use" because raised arms tire; "Avoid custom gestures that require using a
  specific hand" (hand dominance, limb differences). **P**

### 2.3 Ultraleap (Leap Motion; Gemini, Hyperion)

Calibration
- No user calibration step documented. The Unity plugin's Hand Binder scales a rigged model to the
  tracking data: "Scale Model to Tracking Data ... When set, the model is scaled according to the
  tracking data", with a `ScalingSpeedMultiplier` for "how quickly hand scaling will happen" and a
  manual fine-tune scale and fingertip offsets.
  https://docs.ultraleap.com/xr-and-tabletop/xr/unity/further-guidance/hand-prefab.html **P**
- Release notes (via search summary): plugin 5.5.0 added the scale "based on the ratio between the
  leap data and the 3D model"; 6.13.0 fixed hands that "begin at large/small scale and slowly scale to
  normal size". https://github.com/ultraleap/UnityPlugin/releases **U**
- Hyperion (May 2024) documentation and press read through summaries mention hand-size robustness
  only generally (Gemini "tracks diverse hand sizes"). **U**. No profile storage is documented: the
  scale is re-estimated live, so nothing persists.

Display
- "Virtual hands" guideline (c) 2025,
  https://docs.ultraleap.com/xr-guidelines/Getting%20started/virtual-hands.html **P**: "Ghost and
  Outline hands offer two realistic appearances which are designed to contrast and stay clearly
  visible" against most environments; "Capsule hands are great for showing clearly how many points
  are being tracked"; "we recommend realistic hands only for special experiences where they are
  appropriate for immersion"; "When artwork is distorted to match tracked data, the virtual hands will
  appear the same size and proportion"; "Ultraleap recommend giving users options to customise their
  hands to fit their hand type." On tracking loss: hands "freeze in place until tracking is
  restored"; near the edge of the zone "they fade out, rather than drop out immediately".
- Hand prefabs: Ghost, Outline, Skeleton, Capsule, Attachment, Low Poly; "Use the Capsule Hands
  prefab if you need the positions of the joints to very closely match the tracking data" (built
  procedurally from the joints, no mesh). hand-prefab page above. **P**
- Design principles: signal tracking loss "by changing the visual representation of the hands", e.g.
  "fading as hands approach the limits of the interaction zone"; objects should react to "proximity
  of the hand ... with clear colour changes and sounds".
  https://docs.ultraleap.com/xr-guidelines/Getting%20started/design-principles.html **P**
- Note the conflict with Apple: Ultraleap freezes hands on loss to reassure; Apple says never let
  them "appear frozen" and fade to the real hands instead.

### 2.4 WebXR Hand Input (what the browser exposes)

Source: `index.bs` of https://github.com/immersive-web/webxr-hand-input (branch `main`, fetched
2026-12-12, file sha256 77b09fcf...89418). **P**

- Hands are opt-in: the session must request the `"hand-tracking"` feature descriptor; otherwise
  `XRInputSource.hand` "MUST be null".
- Joint radius: each joint has a radius, "the radius of a sphere placed at its center so that it
  roughly touches the skin on both sides of the hand"; tip joints "SHOULD have an appropriate nonzero
  radius so that collisions with the fingertip may work." If the device cannot measure it, the UA
  "MUST set radius to an emulated value". `fillJointRadii` / `fillPoses` give all joints at once.
- All or nothing: "When a hand is partially obscured the user agent MUST either emulate the obscured
  joints, or report null poses for all of the joints." 25 joints; polydactyl/oligodactyl hands are
  not exposed, partly "for fingerprinting concerns" (issue 11).
- Privacy section: "The WebXR Hand Input API is a powerful feature that carries significant privacy
  risks." "the User Agent MUST ask for explicit consent from the user at session creation time." "Data
  returned from this API, MUST NOT be so specific that one can detect individual users. If the
  underlying hardware returns data that is too precise, the User Agent MUST anonymize this data before
  revealing it". Not available in `inline` sessions. The note on anonymising: rounding preferred to
  noise, and "the correct way to round is to map each hand to a static hand-model"; noise must be
  stable per browsing context and different across contexts. `frequencyHint: "high"` "MUST NOT relax
  any privacy protections".
- Consequence for us: a browser may legitimately give every user the same bone lengths (a static
  model), so an app cannot assume WebXR joint distances are the user's true proportions. There is no
  hand-scale field in WebXR; the joint positions and radii are all there is.
- The app already ships the WebXR Input Profiles generic hand meshes (`runtime/webxr-hands/1.0.20`,
  MIT), the same family three.js skins to the joints.

### 2.5 Android XR, Snap Spectacles, ManoMotion

- Android XR: `android.permission.HAND_TRACKING` is a dangerous (runtime) permission covering
  "Tracking hand joint poses and angular and linear velocities; using a mesh representation of the
  user's hands"; "This permission is not required for detecting basic gestures such as pinching,
  poking, aiming, and gripping." Extensions include `XR_ANDROID_hand_mesh` and
  `XR_FB_hand_tracking_mesh`. https://developer.android.com/develop/xr/permissions **P**. No
  calibration or hand-scale setting found. **U** (absence).
- Snap Spectacles Interaction Kit: "HandVisual processes information from HandInputData to overlay
  visuals on the hand"; "Its main functions are to provide a glow on the fingertips when pinching"
  and "the Hand Occluder hides AR objects behind the center of the hand's palm." The page does not
  describe a full visible hand mesh. https://developers.snap.com/spectacles/spectacles-frameworks/spectacles-interaction-kit/features/hand-visualization
  **P**. Release notes (summary): all effects hide when the hand is lost. **U**
- ManoMotion (phone camera hand tracking): only press coverage found (SDK 2.0 added skeleton
  tracking over earlier fingertip and palm points). No calibration or display guidance in a primary
  document. **U**. Set aside.

## 3. Privacy and law: Illinois BIPA

- Text read through FindLaw's copy of 740 ILCS 14/10 and 14/15, "Current as of January 01, 2025"
  (the official ilga.gov pages refused this client with HTTP 403 and timeouts). **S**
  https://codes.findlaw.com/il/chapter-740-civil-liabilities/il-st-sect-740-14-10/ ,
  https://codes.findlaw.com/il/chapter-740-civil-liabilities/il-st-sect-740-14-15/
  - "'Biometric identifier' means a retina or iris scan, fingerprint, voiceprint, or scan of hand or
    face geometry." (exclusions follow: photographs, physical descriptions, some medical images).
  - "'Biometric information' means any information, regardless of how it is captured, converted,
    stored, or shared, based on an individual's biometric identifier used to identify an individual."
  - "'Private entity' means any individual, partnership, corporation, limited liability company,
    association, or other group, however organized."
  - 15(a), (c), (d), (e) bind a private entity "in possession of" biometric data (retention policy and
    destruction schedule; no sale; no disclosure without consent; protect it with "the reasonable
    standard of care within the private entity's industry"). 15(b) binds one that "collect[s],
    capture[s] ... or otherwise obtain[s]" it: written notice, purpose and term, and "a written
    release" before collection.
- Search summary (not read in text): Public Act 103-0769 (effective 2024-08-02) changed damages to one
  recovery per person and allowed electronic signatures for the release; bills in 2025-26 (HB2838,
  SB3122) would amend section 10. **U**
- Reading for this app (not legal advice; owner should take counsel if it matters):
  1. A per-user hand profile that stores bone lengths measured from the user's hand is plausibly a
     "scan of hand geometry" or information "based on" one. Meta's notice takes the opposite line for
     a single generic scale value ("not unique to you"); a full set of per-finger lengths is closer to
     an identifier than one ratio.
  2. Duties attach to the private entity that collects or possesses the data. If the profile is
     computed and kept only in the user's own browser (IndexedDB/localStorage) and never sent to the
     project's server, the publisher arguably neither collects nor possesses it. No court decision on
     purely client-side storage was found or read (open question).
  3. It stops being local the moment it rides along in something that leaves the device: the project
     file (`.a3d` save, shared or uploaded), a sister app's frame, sync, analytics or a bug report.
  4. Low-cost safeguards that also match the platforms: ask before measuring; store only the derived
     numbers (no images, no raw joint streams); keep it out of the project file by default; one clear
     "forget my hand" control; a short notice saying what is kept, where and for how long; prefer one
     scale value to per-bone lengths unless per-bone measurably helps.
- WebXR itself requires consent and anonymisation of over-precise hand data (2.4), so in WebXR the
  browser may already hand us generic proportions; with MediaPipe on the phone camera there is no such
  browser-side protection, the app computes the geometry itself.

## 4. Comparison: hand display options

| Option | Seeing the model behind the hand | Knowing where you touch | Comfort / sense of ownership | Cost to draw on a phone | What the sources say |
|---|---|---|---|---|---|
| Solid opaque mesh | Worst: hides what is behind (Apple: large hands "prevent people from seeing the content") | Good for gross position; fingertip contact hidden behind the finger | Opaque users said movement "easier to track and control" (Voisard 2023); Meta: avatar hands uncanny in passthrough | One skinned mesh, ~95 KB glb per hand here; opaque, so cheapest per pixel | Voisard et al. ISMAR 2023: opaque slower and fewer repetitions than invisible; Meta: avoid avatar hand overlays |
| Translucent / ghost (fresnel + slight alpha) | Good: "without obscuring what's behind it" (Meta) | Good, especially with outline brightening near a target (Meta, Ultraleap) | Meta's and Ultraleap's default; 10 of 24 preferred transparent (Voisard) | Skinned mesh plus blending: needs sorting/depth care; overdraw on fill-rate-limited phones | Meta default custom hand; Ultraleap Ghost; Kadir Has IEEE VR 2024 (summary, U): transparent hand with opaque object preferred |
| Outline only | Best of the visible options: interior fully clear | Fair; outline brightens/colours on approach and pinch (Meta) | Ultraleap: designed to "stay clearly visible" against most scenes | Extra pass (inverted hull or edge shader); cheap geometry, one more draw | Meta outline layer; Ultraleap Outline prefab; Voisard's "transparent" condition was outline-only |
| Fingertips / joints only (spheres, capsules, pinch glow) | Very good | Best for the contact point itself: WebXR tip radius exists "so that collisions with the fingertip may work" | Lower ownership; reads as a tool, not a hand | Cheapest: a few instanced spheres; no skinning | Snap: fingertip glow on pinch plus palm occluder, no mesh; Ultraleap Capsule hands match joints "very closely" |
| Hidden (real hand in passthrough, or nothing in VR) | Perfect in VR; in passthrough virtual objects wrongly cover the real hand (Meta) | Poor without another cue in VR; in passthrough the real hand is there but depth order is wrong | Invisible fastest in pegboard (Voisard); but "disappearing hand" consistently among least preferred (Canales 2019) | Zero; hand-mesh masking in passthrough costs a depth-only pass | Apple default (real hands); Meta "hands in passthrough"; Apple: fade to real hands on tracking loss |

Hybrid patterns the vendors actually ship: show the virtual hand only near interactables (Meta);
raise its opacity as the target nears (Meta blended mask); fade at the wrist (Meta); fade to the real
hand on tracking loss (Apple) or freeze (Ultraleap); occlude content with the palm only (Snap).

## 5. Counter-evidence and complaints

- Meta scale too small: "I can't get over how small the handmesh is compared to my hands ... the
  fingers are always 1-2cm shorter than my real hands" (Quest Pro, passthrough, 2023-02-16, no
  replies). https://communityforums.atmeta.com/discussions/dev-quest/handtracking---small-hands/1029754 **S**
- "Why are outlined hands tracked in the Quest 3 sometimes smaller than they should be?" (OS v71,
  also in system menus, 2024-12-06, no replies).
  https://communityforums.atmeta.com/discussions/dev-quest/hand-outlines-in-quest-3-sometimes-smaller-than-they-should-be/1268053 **S**
- Search summaries of other threads: hand scale staying at 1.0 for a much smaller hand; a Meta
  employee saying scale changed in a later SDK. **U**. Lesson: a single live-estimated scale can be
  wrong for a long time, and in passthrough a 1-2 cm error is visible against the real hand.
- Ultraleap's own fix list includes hands that start too large or small and "slowly scale" (6.13.0,
  **U**), so continuous estimation has a visible settling period.
- Vision Pro: users and guides recommend "Redo Hand Setup" when pinches misread; forum posts report
  ring/little-finger pinches unreliable and joints dropping to not-tracked more readily than Quest.
  Nothing shows recalibration fixes persistent misreads. (search summaries) **U**
- Translucent is not always best: Voisard et al. (ISMAR 2023, via TechXplore, **S**,
  https://techxplore.com/news/2024-01-virtual-reality-pegboard-user.amp): preference split 10
  transparent / 7 opaque / 7 invisible, "no significant difference" in preference; invisible gave the
  most repetitions. Canales et al., "Virtual Grasping Feedback and Virtual Hand Ownership", SAP 2019,
  doi 10.1145/3343036.3343132 (PDF read, **P**): tracked-hand visualisations performed better, but
  non-penetrating "outer hand" ones were preferred and gave indications of higher ownership; the
  disappearing hand was "consistently among the least preferred".
- Apple vs Ultraleap disagree on tracking loss (fade vs freeze), above.

## 6. Search log

| Where | Query / URL | Result | Kept? |
|---|---|---|---|
| GitHub raw | immersive-web/webxr-hand-input `index.bs` | Spec source, privacy section, radius text | Kept (P) |
| ilga.gov | ilcs3.asp ActID=3004; lig.ilga.gov 074000140K10/K15 | 403 / connection refused | Set aside (blocked) |
| justia | 740 ILCS 14/10, 14/15 | 403 | Set aside |
| WebSearch | 740 ILCS 14/10 biometric identifier ... hand or face geometry | Pointers to ilga, FindLaw, P.A. 103-0769 | Pointers |
| FindLaw | 740 ILCS 14/10 and 14/15 | Statute text, current to 2025-01-01 | Kept (S) |
| WebSearch | Meta Interaction SDK hand visual synthetic hands | ISDK HandVisual, hand representation | Pointers |
| WebSearch | Meta Quest hand tracking design guidelines hand representation | design pages | Pointers |
| developers.meta.com | design/hand-representation | Full guidance | Kept (P) |
| developers.meta.com | unity-isdk-hand-visual | HandVisual, synthetic hands; no scale | Kept (P) |
| WebSearch | OpenXR XrHandTrackingScaleFB ... | Khronos man page summary | Kept as U |
| WebSearch | Quest "hand size" OR "hand scale" OVRHand | native and Unity pages | Pointers |
| developers.meta.com | native mobile-hand-tracking; unity-handtracking-hands-setup | HandScale text, data-use limit | Kept (P) |
| WebSearch | Meta hand tracking privacy hand size stored | privacy notice versions | Pointers |
| meta.com | legal/quest/hand-tracking-privacy-notice | Hand size storage and deletion | Kept (P) |
| WebSearch | visionOS HandAnchor HandSkeleton upperLimbVisibility | doc pages, forums | Pointers |
| developer.apple.com (.md) | upperLimbVisibility, HandAnchor, HandSkeleton, animating-hand-models, tracking-and-visualizing | API text, glove sample | Kept (P) |
| developer.apple.com (HIG JSON) | immersive-experiences, gestures, spatial-layout | Virtual hands guidance | Kept (P) |
| WebSearch | "Redo Hand Setup" support.apple.com | user guide | Pointer |
| support.apple.com | guide tanf67b02683 | Redo hand setup, guest users | Kept (P) |
| apple.com | legal/privacy/data/en/eyes-hands | Storage, app access | Kept (P) |
| WebSearch | Ultraleap design guidelines ghost hands | virtual-hands page | Pointer |
| WebSearch | Ultraleap Hand Binder scale | prefab page, release notes | Pointer / U |
| docs.ultraleap.com | virtual-hands; hand-prefab; design-principles | Styles, scaling, loss | Kept (P) |
| WebSearch | Ultraleap Hyperion hand size estimation | Press only | Set aside (U) |
| WebSearch | transparent vs opaque virtual hand study | Voisard 2023, Canales 2019, Kadir Has 2024 | Pointers |
| techxplore.com | pegboard article | Voisard results | Kept (S) |
| uni-bamberg.de | Canales19_paper.pdf | Abstract and results read | Kept (P) |
| vvise.iat.sfu.ca | handvis.pdf | Fetch failed | Set aside |
| WebSearch | Vision Pro hand setup complaint | forums, guides | Kept as U |
| WebSearch | Android XR HAND_TRACKING permission | permissions page | Pointer |
| developer.android.com | develop/xr/permissions | Permission text | Kept (P) |
| WebSearch | Snap Spectacles HandVisual occlusion | SIK pages | Pointer |
| developers.snap.com | hand-visualization | Glow, palm occluder | Kept (P) |
| WebSearch | ManoMotion SDK calibration | Press only | Set aside (U) |
| WebSearch | Quest wrong hand size small hands | Forum threads | Pointers |
| communityforums.atmeta.com | two threads | Complaints read | Kept (S) |

## 7. Confidence and what is still open

- High: platforms expose one uniform scale (Meta, Ultraleap) or proportions in the skeleton
  (Apple), not a user-editable per-bone calibration; hand data is permission-gated everywhere read;
  translucent/outline is the shipped default on Meta and Ultraleap; Apple and Meta advise hiding or
  fading virtual hands away from interaction or on tracking loss.
- Medium: what Apple's hand setup actually measures (undocumented); whether browsers on Quest and
  Vision Pro actually round hands to a static model today (spec allows it; not measured here; an
  experiment on a headset would settle it by comparing joint distances across two users).
- Open: BIPA's reach to data that never leaves the user's browser (no case read); the official ilga
  text (blocked; FindLaw copy used); Kadir Has 2024 study (summary only); Hyperion's hand-size
  estimation (no primary document found); ManoMotion (no primary document).
