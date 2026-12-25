# Reader note: radial and hand-attached menus in practice (V372, the tool ring; V368 while it was written)

> Second reader, 2026-12-25: its corrections to this note (among them Unity XRI's closing margin, the Bailly quote and
> Jang et al.'s ratio) are in `second-reader.md`; the main note, `../research-tool-ring.md`, carries them.

One of the reader notes of `docs/research/research-tool-ring.md`. Researched 2026-12-24 by a research agent,
following `docs/research/research-protocol.md`. Scope: what research and shipping practice say about radial menus,
menus in 3D and VR, hand-attached menus, mid-air menus on 2D screens seen by a camera, how such menus are opened and
how an item is chosen, arm fatigue, the counter-evidence, and prior art in professional 3D tools.

Levels: **P** primary (the paper's own text, the framework's code or official page read here); **S** secondary (a
dependable work citing the source, the gap said); **U** unverified (a search summary or a single unchecked copy;
planning only). "P, digest" means a primary page that came back through the fetch tool's summariser rather than as
its own text; its confidence is one step lower. Downloaded papers were kept in the session scratchpad, read as text
(`pdftotext`, `grep`), never run. Every source was read on 2026-12-24 unless its row says otherwise.

It extends V276's research, `docs/research/research-xr-interaction.md` and its topic note
`research-xr-interaction/gestures.md`, and does not repeat what they settled; it cites them by section.

Status: complete for this reader, 2026-12-24. The sizes in part 3 are geometry computed here on the cited numbers (a
one-line calculation, marked "derived"); no noise simulation was run, because the camera's noise for this use has not
been measured (the brief also allowed one file and no running of the app).

## 1. Summary of findings

1. **Eight items per ring is the practical breadth; twelve is the ceiling.** Time and errors rise with the number of
   slices (Kurtenbach, Sellen, Buxton 1993); marking stays under 10 % errors at breadth 8 only to depth 2 (Kurtenbach,
   Buxton 1993); "even numbers of items, up to twelve" (CHI 1994); "hardly more than eight ... (12 at the price of
   degraded performance)" (Bailly et al. 2016); 3D ring and spin menus hold "at most 9-11" (Dachselt, Hübner 2007,
   relaying Gerber and Bechmann: S). Shipped radial menus cap at eight: Blender (`PIE_MAX_ITEMS 8`), Mudbox, Fusion's
   eight slots. **P, high** (the 9 to 11 is S). (2.1, 2.2, 2.8)
2. **Even counts, frequent items on the four axes.** 4, 8 and 12 beat 5, 7 and 11; on-axis items are faster and less
   error-prone; Blender fills W, E, S, N before the diagonals. **P, high.** (2.1, 2.8)
3. **One level, with an overflow.** Breadth 8 beyond depth 2 is error-prone even for experts; products put the rest in
   a linear overflow list (Mudbox, Inventor) or a "More" level (Blender). **P, high.** (2.1, 2.8)
4. **The same movement for novice and expert.** The menu appears after a short wait (about 1/3 s in the 1990s
   studies) and practised users flick without it; marks fade after lay-offs, so the menu must stay a press away. **P,
   medium-high** (the field study had two users). (2.1)
5. **Hand-attached menus are for brief, occasional choices.** Every platform says so in its own words (Microsoft
   "short interaction", three buttons; Meta "Do not anchor menus to the user's wrist" and keep wrist-spawned menus
   "simple"; Apple "If possible, don't anchor content to a person's hands or wrists"; Ultraleap "a handful of controls";
   Android XR "not require ... frequent arm lifting"), and the studies agree (TULIP: holding hands in front of the face
   fatigues; Lediaeva and LaViola 2020: hand menus were "hard and tricky" to hold up, faster than arm menus but with
   more errors, and 14 of 24 preferred a radial hand menu). **P, high.** (2.2, 2.3)
6. **Follow the palm's position, face the viewer.** MRTK3's hand solver faces the user and offsets "independent of
   hand / controller rotation" by default; PalmGazer turned its above-hand menu away from the hand's rotation because of
   jitter and because a turned menu shrinks its targets; Microsoft billboards its menu toward the opposite shoulder;
   Hovercast fades by palm angle rather than turning. This supports H3 for headsets. **P, high.** (2.2, 2.3, 2.8)
7. **Palm up alone opens by accident; shipped systems add a second condition and hysteresis, and none publishes a
   false-opening rate.** Microsoft: palm-up alone gives false positives, add open fingers or gaze; Unity XRI closes 15
   degrees wider than it opens and waits 0.25 s after tracking loss; Hovercast fades over 30 to 55 degrees; Kinect's
   "high barrier" adds keeping still for a short time (under 500 ms) and lists everyday false triggers (a drink,
   touching the face, talking with others). H2's threshold has no external benchmark. **P, high** for the practice;
   the rate is **U**. (2.3, 2.4, 2.5)
8. **Choosing by the direction of a pinched hand is shipped practice, fast but not error-free with a camera.** Android
   XR's own navigation is pinch, hold, move up, down, left or right, release; Maya: "It doesn't matter how far you drag";
   Blender's Confirm Threshold fires on crossing a distance. With cameras: touchless circular menus chosen by direction
   were more than twice as fast as grab-based linear menus but made more errors (Chattopadhyay, Bolchini 2014, N=15);
   with a Kinect, marking and linear menus were 93 to 95 % accurate but about 5.8 s per two-level choice, against 2.4 s
   on touch, and users moved their hands "in a hemi-spherical area", sometimes leaving the recogniser's zone (Bailly et
   al. 2011). H4 is supported as practice, untested against other-hand pointing under webcam noise. **P / P abstract,
   medium.** (2.3, 2.4, 2.8)
9. **Pointing at a hand menu with the other hand is the headset default, and overlap is its weak point.** MRTK3 freezes
   its menu while the other hand is near ("one hand occludes the other"); Microsoft rejects placements where hands
   overlap; Meta: "The more one hand covers the other, the lower the accuracy", though a fingertip on a palm menu is
   "minimal overlap"; PalmGazer: two hands block each other in inside-out tracking. A webcam in front sees both hands in
   one image, where they overlap whenever one reaches the other (inference, not measured). **P, high** for headsets.
   (2.2, 2.3, 2.7)
10. **Dwell suits novices and poor tracking; a pinch or a crossing suits practice.** Kinect dropped hover for press
    because hovering "is not something users can get better or faster at" and makes people anxious; Bailly et al.
    chose a grab over a delay ("too fast by novice users and too slow by expert users"); untaught passers-by managed
    Point+Dwell (Cuenesics 2014); dwell was the most accurate and slowest confirm (Mutasim 2021, via V276); Hovercast
    selects after 400 ms because "at least one reliable point per hand" is all trackers give. **P, high.** (2.4, 2.5,
    2.8)
11. **Wrist roll can carry up to about twelve levels with a held sensor, but not with a webcam.** Rahman et al. 2009:
    pronation and supination up to 12 levels, flexion and extension up to 8, targets of 9 degrees or more (Crossan, S);
    Gravity Sketch uses the roll only to pick one of two menus; Apple reserves the hand's rolling motion for its system
    overlays; the app's own V362 measurements make palm roll its worst-tracked input. **P, medium.** (2.2, 2.3, 2.8)
12. **Camera targets must be large.** Kinect's smallest reliable button was 220 x 220 px on 1920 x 1080 ("close to 100
    percent accuracy for most users"), about 11 % of the width and 20 % of the height of the zone the hand sweeps;
    headset guides ask 2.5 to 3 degrees and 22 mm with 12 mm gaps (Meta) or 2 cm buttons (Ultraleap). **P, high.**
    (2.3, 2.4)
13. **Fatigue sets in within minutes and height doubles it.** Kinect: hands raised "for more than a few seconds" to be
    avoided; Jang et al. 2017: after about five minutes of intermittent pointing, the mean Borg CR10 peak was 6.1 to 6.5
    at shoulder height against 3.5 to 3.8 midway to the waist, and Consumed Endurance missed most of it (its 15 % floor);
    the centre plane and a bent arm are cheapest (Hincapié-Ramos 2014, via V276). Supports H6. **P, high.** (2.4, 2.6)
14. **Prior art keeps hand and radial tool sets small and lets them grow by pages, faces or choice, not by size.**
    Hovercast: an arc of items on the left palm, one row at a time, picked by the other fingertip; Open Brush: three
    palette faces turned around the non-dominant hand; Gravity Sketch: six or seven items per wrist menu; ShapesXR: six
    tools by press, choose, release; SketchUp for iPad: a user-arranged radial toolbar; Inventor: contents by
    environment. No product found puts a large tool set in one ring orbiting the hand. **P, high.** (2.8)
15. **The science-fiction critique and the gesture critique point the same way: a visible GUI layer, not a gesture per
    command.** Shedroff and Noessel: "A Great Demo Can Hide Many Flaws" (filmed gestures hide the rests), "A Gestural
    Interface Should Understand Intent", "Use Gesture For Simple, Physical Manipulations, And Use Language For
    Abstractions"; Norman: gestures leave no trace and hide their options, menus make actions "visible and, therefore,
    easily discoverable", and fewer false responses means more misses. **P** (excerpt and essay), **high** as principle.
    (2.7)

## 2. Findings by question

### 2.1 Radial menus as such: pie and marking menus

**Pie against linear (Callahan, Hopkins, Weiser and Shneiderman, CHI 1988).** The paper's own text could not be
read: dl.acm.org answers a script and the fetch tool with a Cloudflare challenge (403). What is known comes from the
co-author Don Hopkins's own summary, posted to Usenet in March 1988 and kept on nic.funet.fi: subjects "with little or
no mouse experience" chose from **eight-item** menus in three task groupings (compass-like items, ordinal items and
unrelated items), in pie and linear layouts, and were "15% faster, with fewer errors, for all three task groupings,
using Pie Menus." The same post gives the design reasons: the choice is set by direction alone, so the wedge widens
with distance from the centre ("the more precise the control of the selection is, as the Pie slice widens with
distance"), the wedges may run on to the screen's edge, experienced users can "mouse ahead" without the menu being
drawn, and the menu should pop up centred on the pointer (moved, with the pointer warped by the same amount, only at
a screen edge). **S** (an author's own summary, not the paper); confidence medium for "faster and fewer errors at
eight items", low for the exact 15 %, which needs the paper.

**How many items, shown or hidden (Kurtenbach, Sellen and Buxton, Human-Computer Interaction 8(1), 1993).** 36
right-handed subjects in three groups of 12 (menu shown, menu hidden, hidden with an ink trail), menus of 4, 5, 7, 8,
11 and 12 slices, 40 timed trials a size, with a mouse, a trackball and a stylus. Mean response time and errors were
0.98 s and 1.6 % with the menu shown, 1.10 s and 8.2 % hidden, 1.10 s and 9.4 % hidden with the ink trail; both time
and errors rose significantly with the number of slices. **Even sizes (4, 8, 12) were easier** than 5, 7 and 11,
because the target slice is easy to find on a compass or clock layout; up to 5 slices there was "little or no
performance difference" between shown and hidden; the trackball was slower and made more errors than mouse or
stylus. **P, digest** (the paper's own text on billbuxton.com, read through the fetch tool; the per-size means are only
in its figures, not read); high confidence for the even-size effect and the table means.

**How deep, and where errors rise (Kurtenbach and Buxton, INTERCHI 1993, "The limits of expert performance using
hierarchic marking menus").** Twelve subjects, pen and mouse, simulated experts (compass and clock labels, studied 8 s
before each block), breadths 4, 8 and 12 crossed with depths 1 to 4, 24 trials a configuration. Response time grew
linearly with depth; "the limiting factor appears to be error rate": error rates stayed **below 10 % for breadth 4 up
to depth 4 and for breadth 8 up to depth 2**; "when using markings for menus with eight items or more, at depths
greater than two, selection becomes error-prone, even for the expert." The errors came mostly from **off-axis**
items: on-axis targets (up, down, left, right) were significantly faster and less error-prone, so frequent items belong
on the axes. Breadth and depth traded evenly within the acceptable range (64 items as 4 x 4 x 4 or 8 x 8 were about
as fast and as accurate). Pen 1.69 s against mouse 2.07 s on average; the devices differed in errors once breadth
reached eight. The paper adds that a mark was about 3.5 times faster than the menu in a real application, that drawing
the menu took about 0.15 s, and that its press-and-wait delay was about 1/3 s. **P** (full text, `pdftotext`); high
confidence (a pen and mouse, not a hand in the air; the shape carries, the numbers are a best case).

**Novice to expert (Kurtenbach and Buxton, CHI 1994, "User learning and performance with marking menus").** A field
case study of two users of a real editor, 5,237 selections over about 18 hours: marks came to dominate (user A used the
menu for 6.6 % of 3,013 selections), a mark was 7 and 4 times faster than the menu (4.2 and 3.0 times with the 0.33 s
press-and-wait delay subtracted), and use of marks **dropped after lay-offs**: mark-to-command links fade without
practice, less so with experience. Experts still pop the menu up "to refresh their memory of menu layout". The
paper's design rules: "Restrict menus to even numbers of items, up to twelve"; put frequently used commands in
marking menus; use the mark's end point to combine choosing an object with choosing the command. **P** (full text);
medium-high confidence (two users only, which the authors say).

**The survey view, and Fitts' law (Bailly, Lecolinet and Nigay, "Visual menu techniques", ACM Computing Surveys
49(4), article 60, 2016).** A radial layout puts every item at the same distance from the point where the menu opened,
so access time is the same for every item, unlike a linear menu where the top items are quickest (section 4.3.2).
Under Fitts' law, time falls as distance shrinks and width grows; a marking menu's choice does not depend on the
stroke's length, "which means that the target width can be seen as infinite" (section 4.2.1), the same trick as the
screen-edge menu bar. On breadth: "Marking menus can hardly contain more than eight items in expert mode (12 at the
price of degraded performance)" (section 4.4.3, citing Kurtenbach's 1993 thesis), and pie or marking menus "rarely
contain more than 8-12 items" (section 3.2). The one model fitted to circular layouts (Ahlström et al. 2010) found
pointing time rising linearly with the number of items, but with more than 36 items and a diameter that grew with
them, which the survey says is unrepresentative. Wider menus are built by adding a second dimension (the stroke's
position in zone and polygon menus, its curvature in flower menus) or a linear part, at a cost in learning. The field
study of 1994 had only four commands and two users (section 3.3.1), a limit the survey names. Opposite commands
(Open, Close) on opposite sides help memory (section 4.3.1). **P** (the survey's own text, author copy, `pdftotext`);
high confidence that 8 is the practical breadth for expert marking and 12 the limit.

### 2.2 Menus in 3D and VR

**The first ring in a 3D CAD tool: JDCAD (Liang and Green).** The journal paper that presents the ring menu (Computers
and Graphics 18(4), 1994, pp. 499-506) is on Elsevier and was not read. The authors' 1993 open-access paper on the
same system (WIT Transactions on Information and Communications Technologies vol. 5) was read in full: a hand-held
six-degree-of-freedom tracker (the "bat") drives a 3D cursor; a primitive is chosen "using a 'daisy' menu" and then
drawn by 3D rubber-banding; the authors found that "controlling all six degrees of freedom simultaneously tends to
overload the hand" and that "orientation appears intrinsically more difficult to control than position", and they
added an optional snap grid "to defeat the measurement noise of the bat and the unsteadiness of the hand". **P** (full
text). The ring menu itself is described by Dachselt and Hübner (below): a one-degree-of-freedom menu whose items sit
on a ring that turns with "movements of hand and wrist", the item in focus being the one chosen. **S** (a survey
describing the 1994 paper); confidence medium on the mechanism, the paper's own wording and any numbers unread.

**The 3D menu survey and taxonomy (Dachselt and Hübner, Computers and Graphics 31(1), 2007).** Read in full (author
copy, TU Dresden). What it says that bears on a ring around the hand:
- **Hand-held menus** let one hand hold the menu while the other selects (Mine's tear-off palette, the pen-and-tablet
  props); the JDCAD ring menu is "hand-operated" and turned by the wrist.
- **The spin menu** (Gerber and Bechmann, IEEE VR 2005) puts items on part of a circle "controlled by rotating the
  wrist in the horizontal plane. Since at most 9-11 items can be displayed on a ring, hierarchical spin menus are
  suggested" (crossed, concentric or stacked rings).
- The extended ring menu's evaluation (Gerber and Bechmann, IPT 2004) found "the selection task is becoming harder with
  more than 9 items".
- **TULIP** (Bowman and Wingrave 2001) assigns up to 16 items to the fingers of Pinch Gloves; a thumb-to-finger pinch
  chooses.
- **Placement** classes, after Bowman et al.'s book: world-, object-, head-, body- and device-referenced menus; menus
  attached to the body move with the user and stay "within reach", and the question whether a menu can be moved by
  the user "to avoid occlusion" is listed as part of the design.
- **Dimensional congruence:** a floating menu chosen with a 3D cursor turns a one-dimensional choice into a 3D task and
  "increases the possibility of making errors"; an input that only rotates "can be directly mapped to a circular menu,
  such as a ring or cylinder".
- "Most of the surveyed menus have not yet been evaluated formally"; circular arrangements are frequent, "probably
  attributed to the simplicity of rotation as an input dimension".
**P** (full text, `pdftotext`); high confidence for what the survey reports, medium for the numbers it relays from
papers not read here (9 to 11 items on a ring).

**Menus on the hand: TULIP (Bowman and Wingrave, IEEE VR 2001; read as Virginia Tech report TR-01-20).** Menus were
drawn on the virtual hands of Pinch Gloves: the menu titles on the non-dominant hand's fingers, the items on the
dominant hand's, three at a time plus "more options" on the little finger, the rest shown in groups of three on the
palm. Findings that bear on a hand ring:
- In the formative study (4 users) **both hand-label designs "could cause fatigue quite quickly, due to holding the
  hands in front of the face in order to read the labels"**; palm-up "was more natural to all the users", but the
  labels' orientation was poor. Only one user ever chose by feel with the hand out of view, and only because reading
  was uncomfortable.
- The fixes: the drawn hands were raised **0.25 m above the real hands**, so the real hands could rest lower (no subject
  noticed); finger labels were turned 30 degrees to be read at a comfortable angle; colour feedback on a pinch.
- In the experiment (24 subjects, 30 object-matching trials a menu): mean trial time 14.96 s with TULIP, 12.87 s with
  floating menus, 11.36 s with the pen and tablet (significant, F(2,23) = 4.23, p < 0.05); TULIP was hardest at first
  but "at reasonable levels for all three types within five trials", and was still improving at trial 30; with VE
  experience, TULIP's last ten trials beat the floating menus.
- Comfort (1 = normal, 10 = extreme): the floating menus gave the most **arm strain (5.65)** "due to the fact that the
  hand must be held high in the air", even though each menu was used for no more than ten minutes; the tablet gave hand
  strain (3.67); "no significant discomfort" with the gloves. 15 of 24 preferred TULIP.
**P** (full text, `pdftotext`); high confidence (gloves with contact sensing, so a pinch never misfired; a camera's pinch
is less certain).

**Extended pie menus in an immersive environment (Gebhardt, Pick, Leithold, Hentschel and Kuhlen, IEEE TVCG 19(4),
2013, IEEE VR 2013).** Only the abstract on RWTH's own page could be read (RWTH's publication server and its file
links reset the connection; IEEE Xplore not tried as it needs a subscription): a hierarchical pie menu for a CAVE-like
environment worked with a six-degree-of-freedom device, a pilot study of item selection with 24 participants, then
checkboxes, sliders and colour-map editors added inside the pie, and an expert review (5 experts) inside an existing
VR application; "overall results indicated high performance and efficient design". **P for the abstract only**; the
item counts, times and errors are unread, so nothing here rests on them.

**Hand, arm, waist or world: where a menu is attached (Lediaeva and LaViola, Graphics Interface 2020).** 24 seated
participants, HTC Vive Pro with controllers, menus of **6 items**, linear or radial, attached to the hand, the arm,
the waist or placed in the world, chosen by controller ray, head pointing or eye gaze plus the trigger; 10 tasks for
each of 24 conditions.
- The **arm** menu was significantly slower than the world, waist and hand menus; the **hand menu was faster than the
  arm menu but had more errors** than it.
- **Shape** (linear or radial) had no significant main effect on time, errors or re-entries; but for the hand menu,
  **14 of 24 preferred the radial shape** (significant), and the authors recommend a radial hand menu chosen by ray.
- The world-fixed menu was the favourite overall and the arm menu the least liked; some found the hand menu "hard and
  tricky to use", which the authors put down to having "to hold up their hands and adjust its position in order to
  choose the menu items". Eye gaze gave the most errors and re-entries.
- Their related work relays that Monteiro et al. (IEEE Access 7, 2019) found radial and panel menus both performed well
  but users preferred the linear panel fixed in the world (S, not read).
**P** (full text, `pdftotext`); medium-high confidence for a hand menu (controllers and a ray, not bare hands; six items
only).

**A menu on the bare hand, opened by the open palm (Pfeuffer, Obernolte, Dietz, Mäkelä et al., "PalmGazer:
unimanual eye-hand menus in augmented reality", arXiv 2306.12402, SUI 2023).** A Varjo XR-3 with Ultraleap hand
tracking and eye tracking; an open palm summons a home menu (a gradual scale-up animation), gaze points, a pinch
selects, a pinch-and-drag scrolls; an informal study with 18 participants. What it adds:
- **Activation models.** It sorts what ships into *Persists* (a button opens a UI that stays), *Once* (Quest's Quick
  Action menu opens while a pinch is held, after a dwell, at the centre of view, so it cannot clash with ordinary
  pinches) and *Quasimode*, where the UI lives only while a posture is held: "UI activation when the hand's palm is
  facing forward and the fingers are spread out"; "while palm-up works well for UI display, the same hand can still be
  used for object interaction when not held palm-up". HoloLens 1 used a "bloom" gesture; HoloLens 2 a button on the
  forearm.
- **Two hands block each other.** "With inside-out hand tracking, two hands can block each other in the camera's
  vision"; hence SDKs put panels next to the hand, not on it, and on-hand UIs "are typically not recommended".
- **On-hand against above-hand, and which way the menu faces.** On-hand: the UI sits 4.5 cm above the palm's centre and
  turns with the palm; position smoothing "of 100 ms at a frame rate of 90Hz provided a good balance between UI
  stability and the delay in UI movement". Above-hand (raised 30 cm, pushed 15 cm outward; the paper says it is
  "inspired by science fiction movies ... (e.g., Iron Man, Loki, or Star Wars)") lets the hand rest near the waist, but
  "little hand jitter translates to large UI motion effects", so that UI "ignores the hand rotation and always faces
  the user". The discussion: turning the UI with the hand "appears natural at first glance. However, because rotating
  the UI targets reduces visual target size, it has a negative influence on ocular input quality. Auto rotation towards
  the user is a practical solution."
- **What users met.** Activation and selection were called intuitive by all; but "small hand movements such as
  executing a pinch can shift the UI"; the eyes follow a moving hand and lose a menu that is not on the hand; the
  on-hand frame "necessitates the user either moving the UI into view or moving the FoV to the hand, resulting in
  physical weariness". GazeDock (relayed): 4 to 8 items gave the highest throughput for a gaze menu (S).
**P** (full text, `pdftotext`); medium confidence (an informal study without performance measures, which the authors
say; a headset with good tracking, not a webcam).

**Choosing on a ring by turning the wrist.** Three sources, of three kinds:
- **The ring menu and the spin menu** (above) turn a ring with the wrist; the spin menu caps a ring at 9 to 11 items and
  the ring menu's evaluation found selection harder past 9 (S, through Dachselt and Hübner).
- **rapMenu** (Ni, McMahan and Bowman, IEEE 3DUI 2008, tech-note), from the authors' group's own page: a radial menu for
  distant displays where "the user rolls her hand to alter the wrist orientation, which makes a group of menu items
  selectable; then she touches her thumb to a particular finger (forming a pinch gesture) to select a specific item in
  that group", "as if the user's hand were rotating around the outside of the radial menu"; Pinch Gloves give the pinch.
  The journal follow-up (Ni, Bowman, North and McMahan, IJHCS 69, 2011) is listed but was not read. **P, abstract level**
  (the group's page); medium confidence.
- **How finely a wrist can choose (Rahman, Gustafson, Irani and Subramanian, "Tilt techniques: investigating the
  dexterity of wrist-based input", CHI 2009).** 9 participants held a tilt sensor and chose among 4, 8, 12 or 16 levels
  by click-tilt-and-release, with full visual feedback (3,888 trials). The wrist's range (from their anatomy source):
  pronation 65 and supination 60 degrees (125 together), flexion 60, extension 45, ulnar 15, radial 30. Users were
  fastest at 4 levels and slowest at 16. Their design rule: "For position control tilting, flexion/extension is limited
  to 8 levels of tilt and pronation/supination to 12 levels ... based on our observation ... of a sharp increase in
  performance time and error rate after level 8 (flexion/extension) and 12 (pronation/supination)"; the abstract's
  "at least 16 levels" is the comfortable limit, the 12 the recommended one. A quadratic mapping of angle to level beat a
  linear one; ulnar and radial deviation should be used little. They relay Crossan et al.: wrist-rotation errors
  dropped significantly once targets were **9 degrees or wider** (S). **P** (full text, `pdftotext`); high confidence for
  a held sensor, which reads the wrist's angle exactly. A camera's estimate of the palm's roll is far noisier: V362
  measured that the app's camera hand is thrown in depth as the hand turns side-on (`../research-hand-calibration.md`,
  part 1, E1 to E3), so wrist roll is the input this app tracks worst.
- **Look & Turn** (Reiter, Pfeuffer, Esteves, Mittermeier and Alt, ETRA 2022: gaze picks a group or item on a
  hand-held menu, an arm turn and a pinch navigate and set values, one hand only) could not be read: the Bundeswehr
  University hosts reset the connection and the fetch tool got 503. A search summary says a direct grab was fastest,
  easiest and preferred but most tiring; **U**, nothing rests on it.

### 2.3 Shipping frameworks and platform guidance

V276 read these frameworks for its gesture vocabulary (`../research-xr-interaction/gestures.md` 3.1, 3.2 and 3.5:
MRTK3's palm-up defaults, Microsoft's three buttons 13 cm above the palm, Apple's reserved hand area, Quest's and
Android XR's palm-facing system gestures). This section re-reads the parts a ring needs: how a hand menu follows and
faces, how it is opened, and what each platform says about UI attached to the hand.

**Microsoft MRTK3, the code (MixedRealityToolkit-Unity, BSD-3-Clause, `main` at 83c8c1d, unchanged since V276 read it;
`org.mixedrealitytoolkit.spatialmanipulation/Solvers/`).**
- `HandConstraint.cs`: the base hand solver places content in a **safe zone around, not on, the hand**: ulnar side
  (the default, "recommended for most situations"), radial side, above the fingertips, below the wrist, or atop the
  palm (left out of the zones the solver cycles through: "The zones of interest reside around, not above the hand").
  It keeps a buffer of 0.15 from the hand's bounds (`safeZoneBuffer`), **faces the user by default**
  (`rotationBehavior = LookAtMainCamera`) and computes its offset from the head-to-hand direction, "independent of hand
  / controller rotation" (`offsetBehavior = LookAtCameraRotation`); the alternative, `TrackedObjectRotation`, follows
  the hand's turn. By default it **stops moving while the other hand is near** (`updateWhenOppositeHandNear = false`),
  "This can improve stability when one hand occludes the other."
- `HandConstraintPalmUp.cs`: opens when the palm is within 80 degrees of facing the camera
  (`facingCameraTrackingThreshold`); a flat hand (palm normal within 45 degrees of the plane through palm, index tip
  and ring tip) and gaze at the hand (squared distances 0.01 eye, 0.04 head) are **options, off in the code's
  defaults** (`requireFlatHand = false`, `useGazeActivation = false`), turned on in MRTK's hand menu examples. There is
  **no dwell timer and no hysteresis** in the solver: it opens the frame the conditions hold and closes the frame they
  fail. A hybrid option (`followHandUntilFacingCamera`) follows the hand's rotation while the palm is more than 60
  degrees from facing the camera and snaps to face the camera inside 60 degrees.
- `Solver.cs`: every solver smooths toward its goal, `moveLerpTime = 0.1` and `rotateLerpTime = 0.1` seconds by default.
- `Orbital.cs` and `RadialView.cs` are **not ring menus**, despite their names: Orbital keeps one object at a fixed
  offset from a tracked object (default local offset (0, -1, 1)), optionally snapped to 2 to 24 angle steps around it
  (default 6) to stop small turns moving it; RadialView is a tag-along that keeps an element 1 to 2 m away and within
  30 degrees of the view's centre. A ring of tools would be one object driven by a hand solver, not several orbiting
  objects.
**P** (code read as text); high confidence.

**Microsoft's hand menu design page (learn.microsoft.com, "Hand menu", last updated 2021-05-27; read verbatim here,
and by V276).** The rules a ring must meet or answer:
- "the attentional cone of vision is roughly 10 degrees ... one column with three buttons works well"; **use it for
  quick actions**: "Raising an arm and maintaining the position could easily cause arm fatigue ... If your menu is
  complex and requires extended interaction times, consider using world-locked or body-locked instead."
- Large menus: let the user **world-lock** the menu when the hand drops or flips, or by grabbing it with the other
  hand; reattach it when the palm faces the user again.
- **False activation:** "If you use just palm-up as an event to trigger the hand menu, it may accidentally appear when
  you don't need it ... because people move their hands both intentionally (for communication and object manipulation)
  and unintentionally. To reduce false activations, add an extra step besides the palm-up event ... (such as fully
  opened fingers, or the user intentionally gazing at their hand)."
- **Placement:** ulnar inside the palm (reliable "because the hands don't overlap"), or ulnar above the hand, 13 cm
  above the palm, with the menu frozen once the other hand comes close, "to avoid jitteriness from overlapping hands".
  Billboard toward the opposite shoulder. Do not put buttons near the wrist's system button.
- **Placements its user research rejected:** above the arm, above the fingers, above the centre of the palm, the top
  fingertip and the back of the arm, for tracking trouble (overlapping hands, fingers), fatigue "because of holding out
  hand for a long time", accidental presses and the home button.
- "Consider supporting one-handed or hands-free operation": move the menu from hand-locked to world-locked when the hand
  turns palm-down.
**P** (verbatim); high confidence (HoloLens 2 studies; the reasons, overlap and fatigue, apply to a webcam as much).

**Microsoft's comfort page (learn.microsoft.com, "Comfort", last updated 2021-10-19).** "Muscle fatigue can accumulate
when users are expected to keep a hand raised throughout the duration of an experience. It can also be fatiguing to
require the user to repeatedly make air tap gestures over long durations"; avoid "constant, repeated gesture input",
with short breaks or a mix with speech. Content is best 0 to 35 degrees below the horizon; avoid gaze more than 10
degrees above it. **P** (verbatim); high confidence.

**Meta, "Hands UI best practices" (developers.meta.com, read as the page's own Markdown from Meta's `llmstxt`
index; V276 read Meta's pages only as fetch-tool digests).** Three rules bear directly on a ring:
- **"Do not anchor menus to the user's wrist.** Avoid anchoring menus to the user's hand or wrist. A menu that follows
  the wrist is hard to use because it shifts position while the other hand tries to poke it. The wrist also moves
  naturally during gameplay, which causes accidental triggers or missed inputs." And: "Spawning a menu *from* the
  wrist, for example when the user looks at their palm, is fine, as long as the menu is static once it appears and is
  positioned in world space rather than following the wrist. Keep wrist-spawned menus simple, and use spatial placement
  in front of the user for any primary or complex action."
- **The options gesture:** "Support the Meta-recommended in-game options gesture: a palm-up index pinch with the
  non-dominant hand. This is the hand-input equivalent of pressing the hamburger button on the left controller". This
  refines V276's rule (`../research-xr-interaction.md` part 4, "never acted on: a pinch with the palm toward the user"):
  on Quest the left (non-dominant) palm pinch reaches the app as its menu button, which Meta now recommends for opening
  an options menu; the right-hand one stays the system's.
- **Sizes and density:** a minimum hit target of 48 dp at panel scale, "roughly 22mm" at touch distance; a minimum
  angular collider of "roughly 2.5° to 3° for both direct touch and ray casting"; at least 12 mm between targets;
  touch panels at 42 to 46 cm; avoid 0.5 to 0.8 m; dense UI "compounds with hand tremor, tracking variance, and brief
  occlusion, when one hand blocks the device's view of the other, to produce the Midas Touch effect"; put frequent
  items in the lower half, because "Sustained reaching, pinching, or holding arms elevated produces shoulder and arm
  fatigue over a session".
**P** (the page's Markdown, verbatim); high confidence.

**Meta, "Wrist buttons" (last updated 2026-03-02, marked "Archived ... This input method is no longer recommended.
Wrist buttons have been deprecated").** What Quest shipped and then withdrew: two virtual buttons, 1.3 x 1.3 cm, where
the wrist meets the palm (the Meta button on the dominant wrist, App Settings on the other), shown only while the hand
is in view and "The majority of the user's palm must be facing the user", whatever the fingers do; they fade out after
a timeout if unused; a tap is under 500 ms, a long press over 500 ms, pressed only by the other hand's index finger,
with a one-hand alternative (a quick or long pinch). Its position never shifts: "If the button was to shift,
previously created proprioception would be unhelpful to the user." It replaced the earlier Quick Action Menu (a
sequence of hand gestures), which users can still turn on. The page does not say why the buttons were withdrawn.
**P** (verbatim); high confidence for what shipped; the reason for the withdrawal is unknown.

**Apple, visionOS Human Interface Guidelines, "Gestures" (developer.apple.com, the page's Markdown; latest change
2026-10-28, the same text V276 read).** "Reserve the area around a person's hand for system overlays and their related
gestures. If possible, don't anchor content to a person's hands or wrists. If you're designing a game that involves
hand-anchored content, place it outside of the immediate area of someone's hand to avoid colliding with the Home
indicator." Looking at the palm brings up Home (palm up) and Control Center (palm turned down) in visionOS 2 and later;
a Full Space app may defer the overlay so that a tap is needed first. "Use caution when designing custom gestures that
involve a rolling motion of the hand, wrist, and forearm. This specific motion is reserved for revealing system
overlays." Custom gestures: "A custom interaction that requires people to keep their arms raised for even a little
while can be physically tiring"; "Avoid custom gestures that require using a specific hand." **P** (verbatim); high
confidence. For a ring this means: on Vision Pro, a palm-up opening gesture and a wrist-roll choice both collide with
the system unless the overlay is deferred, which V276 left open for WebXR in Safari (`../research-xr-interaction.md`
part 10).

**Ultraleap, XR design guidelines, "Hand Controls" and "UI Panels" (docs.ultraleap.com, read as the pages' HTML).**
- Anchoring "a small set of controls to the palm, side of the hand or wrist" helps because users "have a better sense
  of where it is in space relative to their own hand", and the controls hide while the hand works on objects.
- "Ultraleap recommend hand panels are activated by simply turning the palm to face upwards ... Turning the wrist works
  well for occasional use, but developers should be careful not to use this for features which are required
  constantly, or risk discomfort for some users." The turn "needs to be taught": a hint or a small arrow at the wrist.
- "Use only a handful of controls and a small panel area. Hand panels begin to feel cumbersome and difficult to use
  when they get too big"; "It's best not to include too many buttons in a hand menu as when it gets crowded users can
  find it difficult to select them accurately"; buttons "2cm across or more"; a larger set belongs on a panel in the
  environment.
- **Against a curved layout:** "any arrangment of UI components in the hand panel should be arranged in a grid for most
  applications, rather than say, following the curve of the hand. This ensures the controls remain easy to quickly read
  and understand."
- Let the user choose the hand, or show the panel on whichever hand is turned; an example set for a drawing app is
  "Undo, Clear and Brush Size". A palm button pressed by the other hand gives touch feedback, since the fingers meet the
  palm. Menu panels open from a palm button, a hand panel or a dedicated hand pose. The "Hand Attachments" plugin page:
  the palm "is the best place to anchor hand attached UI".
**P** (verbatim); medium-high confidence (the pages carry no dates; Ultraleap marks its UI Input Module deprecated).

**Unity XR Interaction Toolkit 3.4.0, `HandMenu` and `FollowPresetDatum` (package tarball from Unity's registry, read
as text only: the package is under the Unity Companion License, not an open-source licence, so nothing of it can be
reused; manual page "Hand Menu" for 3.4).** A second shipping implementation, with what MRTK3's solver lacks:
**hysteresis and a hide delay.** The palm-facing tests take an angle to open and a wider one to close
(`PalmFacingUserHideMenuAngleThresholdDelta = 15f`, `PalmFacingUpHideMenuAngleThresholdDelta = 15f`), the menu hides
only after tracking has been lost for `hideDelaySeconds = 0.25f`, and it shows only while the user looks within 35
degrees of it, hiding beyond 35 + 20 degrees (`m_MenuVisibleGazeAngleDivergenceThreshold = 35f`,
`m_MenuHideGazeAngleDivergenceThresholdBuffer = 20f`). It follows the palm lazily: no movement under 5 mm
(`m_MinFollowDistance = 0.005f`), a dead zone that grows to 3 cm over 1 s (`m_MaxFollowDistance = 0.03f`,
`m_MinToMaxDelaySeconds = 1f`), smoothed (`followLowerSmoothingValue = 10f`, `followUpperSmoothingValue = 16f`); it
animates in and out in 0.15 s and hides after a selection made with the hand it is anchored to
(`m_HideMenuOnSelect = true`). Handedness can be left, right or "Either ... choosing the first hand that satisfies
requirements". **P** (code read as text); high confidence for the values, which are defaults, not measured optima.

**Android XR design pages ("Foundations", last updated 2026-01-16; "Spatial UI", last updated 2026-10-28;
developer.android.com, text extracted).** V276 recorded Android XR's system gestures from Google's help page (digest);
the design page states the mechanism in Google's own words, and it is a **marking menu on the hand**: "Users navigate
by facing their primary hand's palm inward, pinch and holding their index finger and thumb. Their hand moves up, down,
left, or right, and releases to select an option." Its options are Back, Launcher (Home) and Recents. So a shipping
headset already chooses among a few commands by the direction a pinched hand moves, which is the selection method of
the coordinator's H4, and on Android XR the palm-inward pinch is the system's. Custom gestures "should be comfortable
to perform repeatedly, and not require large hand movements or frequent arm lifting, which can be fatiguing", and
"similarity to system gestures can lead to conflicts". **"Orbiters" are not hand menus:** they are floating controls
anchored to a spatial panel, 20 dp from it and raised 15 dp, to be "used sparingly" ("A large number of spatialized UI
elements can lead to content fatigue"). The name matches the owner's "orbiting" but the thing does not. **P**
(verbatim); high confidence (Android XR is marked developer preview on the Spatial UI page).

### 2.4 Mid-air gesture menus on 2D screens seen by a camera

**Microsoft, Kinect for Windows Human Interface Guidelines v1.8.0 (2013, 142 pages; the official PDF, reached through
Microsoft's own link `go.microsoft.com/fwlink/?LinkID=247735`).** The largest body of shipped guidance for driving a
flat screen with a hand seen by a camera, written from Microsoft's user research. Kinect is a depth camera on a body
skeleton, better than one RGB webcam, so its numbers are a floor for what a webcam needs, not a ceiling.
- **Target size:** "The smallest button we've designed is 220 by 220px in 1920x1080 resolution. We've tested to ensure
  that this button size and resolution combination makes it possible to have close to 100 percent accuracy for most
  users"; the table keeps the ratio (184 px at 1600 x 900, 880 px at 7680 x 4320). That is about 11 % of the screen's
  width and 20 % of its height for one target, with the hand mapped to the screen through the interaction zone below.
- **The interaction zone (PHIZ):** one per hand, "from approximately the user's head to the navel and is centered
  slightly to the side corresponding to the hand", a curved surface following the arm's reach; depth is measured "by
  arm extension". The cursor moves only while the hand is in it; a hand dropped below it disengages.
- **Fatigue:** "Avoid long interactions that require the user to keep his-or-her hands raised for more than a few
  seconds, such as a vertical scroll"; "Fined-grained targeting along the vertical axis will cause fatigue"; "Your user
  shouldn't get tired because of gesturing. Fatigue increases messiness"; let users switch hands "to reduce fatigue";
  one-handed gestures "for all critical-path tasks".
- **Dwell lost to press:** version 1.6 selected by hovering; 1.7 replaced it with a press because "hovering over
  controls is not something users can get better or faster at, and as a result, selection interactions can seem
  tedious and slow. People also tend to feel anxious about the hover progress timer starting, so they keep moving their
  hand, or feel they have to hold their hand in a blank area so as not to inadvertently select something." The press
  cursor fills as the arm extends, which "was heavily user-tested and has shown to improve pressing accuracy and
  learnability" and lets the user cancel or retarget before the press completes. Progress timers: be careful "in case
  users might be required to hold a position".
- **Engagement (opening):** "Users who want to engage, can. Users who aren't trying to engage, don't." A low barrier
  is a hand entering the zone; a high barrier adds factors such as facing the screen, raising a hand, or standing still
  "for a short time (less than 500 milliseconds)". Common false triggers: holding a drink or phone, moving a hand to or
  resting it on the body, touching the face or hair, an arm on a chair back, yawning and stretching, "Talking and
  gesturing with other people". A first-use screen with one large "Push Here" button was enough to teach pressing.
**P** (verbatim); high confidence for what Microsoft found with Kinect; medium for transfer to an RGB webcam, which has
no depth sensor and sees hands, not a skeleton.

**Bailly, Walter, Müller, Ning, Lecolinet, "Comparing free hand menu techniques for distant displays using linear,
marking and finger-count menus", INTERACT 2011 (LNCS 6947, pp. 248-262; the authors' copy from Telecom ParisTech).**
The closest controlled study to a camera-driven marking menu on a flat screen. A Kinect under a 46-inch display, the
user seated 1.6 m away (a television setting), a 5 x 5 hierarchy (two levels of five).
- **The marking menu:** opened "when the user opens the hand with the palm in direction of the TV set"; the cursor
  starts at the menu's centre; a stroke toward an item, then a "grab" (closing the hand) selects it; the submenu opens
  in the same place; in expert mode no menu is drawn, only two strokes. They chose the grab over a delay "to let the
  user control the system. Besides, delays are often perceived as too fast by novice users and too slow by expert
  users" (citing Cockburn, Gutwin and Greenberg, CHI 2007).
- **Results:** accuracy 94.2 % linear, 95.3 % marking, 93.4 % finger-count, no significant differences. Times: novice
  6.6 s linear, 7.2 s marking, 8.5 s finger-count; expert 5.4 s, 5.8 s and 5.7 s; "All techniques are much slower than
  their interactive surface pendants" (5.3 s against 2.0 s for linear, 5.8 s against 2.4 s for marking). Finger-count
  had the highest mental demand (NASA TLX 44.6 against 24.4 linear, 28.1 marking); 7 of 12 preferred the linear menu,
  2 the marking menu.
- **An observation that matters for a camera:** "most of the users had difficulties to move their hand in a 2D-plane
  when interacting with Linear and Marking menu: they generally moved their hand in a hemi-spherical area and sometimes
  accidently left the threshold area of the recognizer." Some users could hardly separate fingers on demand.
- The paper is inconsistent on its sample: "12 European participants" in the procedure, "14 participants x 3 menus x 2
  behaviors x 2 blocks x 25 items = 4200 selections" in the sum (12 would give 3,600).
**P** (full text); medium-high confidence (one lab study, seated, two levels of five, a depth camera; the marking
menu's advantage did not appear, which the authors put down to their linear menu's design and the slow grab).

**Chattopadhyay and Bolchini, "Touchless circular menus: toward an intuitive UI for touchless interactions with large
displays", AVI 2014, pp. 33-40, doi 10.1145/2598153.2598181 (abstract only, from OpenAlex's copy of the publisher's
abstract; the ACM PDF is behind the Cloudflare check, and the authors' repository refused with a bot check).** Circular
menus chosen by "simple directional movements" instead of postures, arguing that posture menus (grab, finger-count,
pinch) are like command lines: "users need to remember an interaction vocabulary". "In a controlled study (N=15), when
compared with contextual linear menus using grab gestures, participants using TCM were more than two times faster in
selecting commands and perceived lower workload. However, users made more command-selection errors with TCM than with
linear menus. The menu's triggering location on the visual interface significantly affected the effectiveness and
efficiency of TCM." **P, abstract only**; medium confidence (the numbers behind "more errors", the item count and the
sensor are not read). It is the counterweight to Bailly 2011: directional strokes were much faster than grab-based
linear menus here, but at a cost in errors, and where the menu opens matters.

**Walter, Bailly, Valkanova, Müller, "Cuenesics: using mid-air gestures to select items on interactive public
displays", MobileHCI 2014, pp. 299-308, doi 10.1145/2628363.2628368 (abstract only, OpenAlex's copy; no open copy
exists).** Four mid-air selection techniques tested in the field at three sites (a Kinect-style public display):
"1) if no hint is provided, people successfully use Point+Dwell for selecting items ... 3) people tend to explore items
before confirming one, 4) in a public context, people frequently interact inadvertently (without looking at the
screen)." **P, abstract only**; medium confidence. Where nobody is taught, dwell is what people manage on their own;
it agrees with Kinect's note that dwell is "easy to learn, and dependable" while disagreeing on nothing, since Kinect's
objection is speed for practised users.

**Ren and O'Neill, "3D marking menu selection with freehand gestures", IEEE 3DUI 2012, pp. 61-68, doi
10.1109/3DUI.2012.6184185.** A controlled experiment on freehand target selection with different 3D marking menu
layouts and target directions, with an improved design proposed from it. **U** (search summaries only: the Bath
research portal and core.ac.uk both answered 403); not used for any finding.

### 2.5 Activation and selection

V276 already holds the general evidence (`../research-xr-interaction/gestures.md` 3.3): the Midas touch (Jacob 1991),
gating as every platform's answer, and Mutasim et al. (ETRA 2021): gaze pointing confirmed by pinch was slower and less
accurate than by a button, not significantly; dwell made the fewest errors but was significantly slower. What follows
adds what a ring needs: how a menu is opened without false openings, and how one of a few items is chosen.

**Opening: what the shipped systems do (from 2.3 and 2.4).**

| System | Opens on | Extra gate | Closes / hysteresis | Source |
|---|---|---|---|---|
| MRTK3 `HandConstraintPalmUp` | palm within 80 degrees of facing the camera | flat hand (45 degrees) and gaze on the hand, both optional, off in code | the frame the test fails; no timer | code, P |
| Microsoft hand menu guidance | palm up | "add an extra step": open fingers or gaze | world-lock when the hand drops or flips | design page, P |
| Unity XRI `HandMenu` | palm facing the user and/or up, per preset | gaze within 35 degrees | 15 degrees wider to close; gaze 35 + 20 degrees; hidden 0.25 s after tracking loss | code, P |
| Hovercast | palm facing the eyes | none | fades between 30 and 55 degrees | code, P |
| Quest wrist buttons (archived) | hand in view, palm mostly toward the user, any finger pose | none | fade after a timeout | Meta, P |
| Quest options menu | palm-up index pinch, non-dominant hand | the pinch itself is the gate | pinch again | Meta, P |
| Android XR navigation | palm inward, pinch and hold | the hold | release selects | Google, P |
| Kinect engagement | a hand raised into the interaction zone | facing the screen, standing still under 500 ms (the "high barrier") | hand dropped below the zone | Microsoft, P |

No source among these gives a measured false-opening rate for any rule; the coordinator's H2 threshold (under about one
false opening a minute) has no published benchmark to compare with and needs the app's own measurement (U to test).

**Meta, "Microgestures" (last updated 2026-09-14, the page's Markdown).** Thumb-to-finger input as shipped on Quest's
cameras: a thumb tap and double tap on the side of the index finger, and thumb swipes along it left, right, up and down,
"non-targeted discrete interactions that enable navigation through directional signals, similar to D-pads". The index
finger guides the thumb, "creating a pseudo-haptic interaction experience". Selection stays the index pinch: "Do NOT use
Thumb-tap for selection." The input is discrete ("on tap, not release"), so paging, not continuous scrolling; swipe
direction should be invertible because users differ on which way is "forward". Gating: off near grabbable objects, or
only with the hand curled, thumb up, "as if holding a remote control", which also keeps the thumb visible to the
cameras. Fatigue: "fast and repetitive swiping over longer periods of time may lead to users feeling some fatigue";
holding the hand up to aim a ray while microgesturing "is fatiguing"; pairing with gaze lets the hand rest low. Meta's
"Gesture Design" page (same date): gestures should face the cameras "to avoid self-occlusion"; pinches with the index
finger are the most precise, "accuracy diminishes when using the middle, ring, or pinkie fingers"; "aiming with hand or
gesture-based input is inherently challenging". **P** (verbatim); high confidence for Quest. Whether a webcam and
MediaPipe can see a thumb sliding along the index finger is not known (U to test): the movement is a few millimetres
and the thumb often hides behind the fingers from a camera in front.

### 2.6 Ergonomics: arm fatigue and how long a hand can stay up

V276 holds the base (`../research-xr-interaction/gestures.md` 3.3, read in full there): Consumed Endurance
(Hincapié-Ramos et al., CHI 2014; Kinect and a wall screen, 12 people): lowest with the hand on the "center" plane
halfway between shoulder and waist (27.23 %) and with the arm bent, hand within 35 cm of the body (23.44 %); a click in
the other hand cost least (8.18 %); a 25 x 25 cm interaction area. Song et al. (CHI 2012): complaints of arm fatigue
"after 20-30 minutes of continuous usage". The vendors agree in their own words (2.3): Microsoft ("Raising an arm and
maintaining the position could easily cause arm fatigue"; use a hand menu for "a short interaction"), Apple ("even a
little while can be physically tiring"), Meta ("Sustained reaching, pinching, or holding arms elevated produces shoulder
and arm fatigue over a session"), Android XR ("not require large hand movements or frequent arm lifting"), Ultraleap
(wrist turning "for occasional use"), and Kinect (hands raised "for more than a few seconds" to be avoided, 2.4).

**Jang, Stuerzlinger, Ambike, Ramani, "Modeling cumulative arm fatigue in mid-air interaction based on perceived
exertion and kinetics of arm motion", CHI 2017, doi 10.1145/3025453.3025523 (the authors' PDF from Purdue).** The
counter-check on Consumed Endurance. 24 people stood 3 m from a wall screen with a Kinect and pointed at 10 cm targets
30 cm apart for about 5 minutes, with rests of 5 to 20 s between blocks, the targets at shoulder height or midway
between shoulder and waist. Findings:
- **Height dominates.** The highest mean Borg CR10 rating was 6.54 and 6.13 at shoulder height (the two rest orders)
  against 3.79 and 3.50 at the lower height, after about five minutes of intermittent pointing; individuals varied by
  about 3 points.
- **Consumed Endurance underestimates light work.** The mean exertion was 11.79 % of maximum shoulder torque (8.11 to
  17.43), under CE's 15 % floor, below which CE counts no fatigue at all; so CE "fails to properly quantify the fatigue
  level", RMSE 3.45 Borg points against 1.46 for their three-compartment model, which also lets fatigue carry over rest
  periods ("CE estimates drop suddenly close to zero during rest periods, failing to capture the continuity of
  fatigue").
- Shorter rests early raised fatigue for the rest of the session; "the shoulder fatigues much faster than the elbow or
  wrist".
**P** (full text); high confidence for the direction (height, rests, CE's floor); the Borg numbers belong to a
standing, extended-arm pointing task, harsher than a brief menu choice. For the ring this means: brief does not mean
free. A hand raised to shoulder height for a few seconds at a time, many times a session, still adds up; the ring
should be usable with the hand low (the "center" plane or below) and should never need to stay open while the user
works.

### 2.7 Counter-evidence and the science-fiction critique

**Camera tracking limits, as a vendor states them: Meta, "Limitations & Mitigations" (last updated 2026-12-10, the
page's Markdown).** Hands are lost outside the cameras' volume; when much of a hand is hidden the model's confidence
drops and "the virtual representation of the hand will disappear"; self-occlusion comes from "fingers ... covered by
other fingers, fingers point outward obscuring them from the device cameras, or when hands overlap"; "The more one hand
covers the other, the lower the accuracy", while "having the index finger interact with a wrist button or palm menu on
the other hand is a minimal overlap". It asks designers to decide what an interaction does when tracking drops in the
middle ("Should it pause, release, cancel, or resume?") and to test "tracked, lost, returned, reacquired, and back in
control", without "duplicate actions". Lighting, speed, rings, sleeves, nail polish, tattoos and hand size all change
accuracy; offer other input as a fallback. **P** (verbatim); high confidence for a headset's cameras. The same causes
apply more strongly to one RGB webcam in front of the user (the app's own measurements: `../research-hand-calibration.md`
part 1, E1 to E3, depth and palm roll the worst).

**The science-fiction critique: Shedroff and Noessel, "Make It So: Interaction Design Lessons from Science Fiction"
(Rosenfeld Media, 2012), chapter 5 on gesture, as excerpted by the authors in Smashing Magazine, "What Sci-Fi Tells
Interaction Designers About Gestural Interfaces" (March 2013).** The book itself was not read; the excerpt is the
authors' own text. Its lessons, each a caution for an "Iron Man" ring:
- **"A Great Demo Can Hide Many Flaws."** The authors pass on a "Hollywood rumor" that the actor in Minority Report
  "needed continual breaks while shooting the scenes with the interface because it was exhausting", and state the rule
  behind it: "Few people can hold their hands above the level of their heart and move them around for any extended
  period. But these rests don't appear in the film". The rumour is S at best; the rule agrees with the fatigue sources
  in 2.6.
- **"A Gestural Interface Should Understand Intent."** In the same film a handshake is read as a command and the
  user's work slides off the screen: the Midas touch, filmed.
- **"Deviate Cautiously From The Gestural Vocabulary"**: seven gestures recur across films (wave to activate, push to
  move, swipe to dismiss, point to shoot, pinch and spread to scale, and others); a designer should depart from them
  "only with good reason".
- **"Use Gesture For Simple, Physical Manipulations, And Use Language For Abstractions."** Films couple gesture with
  direct manipulation; abstract commands need another layer, a GUI worked by gesture (the films' own example drags a
  part to a "volumetric trash can") or speech ("gestures are complicated, inefficient and difficult to remember"
  outside a core set). Choosing a command from a set is exactly such an abstraction, which is why a visible ring (a GUI
  layer) rather than a gesture per command is the films' own answer as well as the research's.
**P** for the excerpt (the authors' words), S for the book as a whole; high confidence for the lessons as design
cautions, low for the anecdote. The owner's Iron Man reference is a mood, not a specification: none of these films
shows a ring opened by a palm and worked for minutes, and this note copies nothing from their visuals.

**Norman, "Natural user interfaces are not natural", ACM Interactions 17(3), May-June 2010 (the author's own copy on
jnd.org).** "Most gestures are neither natural nor easy to learn or remember"; "gestures are ephemeral, they do not
leave behind any record of their path ... The requisite feedback is lacking. Moreover, a pure gestural system makes it
difficult to discover the set of possibilities"; the fix is "adding conventional interface elements, such as menus,
help systems, traces, tutorials, undo operations". "The important design rule of a GUI is visibility: Through the
menus, all possible actions can be made visible and, therefore, easily discoverable." And on false triggers: "the system
has to be tuned to avoid false responses to movements that were not intended to be system inputs. Solving this problem
might accidentally cause more misses". **P** (verbatim); high confidence as a principle (an essay, not a study). It is
the strongest argument for making the ring visible and labelled, with its marks and its result shown, and for undo
after any command it fires; it also names the trade-off the opening gesture must be tuned on: fewer false openings
means more missed ones. (Norman and Nielsen's "Gestural interfaces: a step backward in usability", Interactions,
September-October 2010, is on jnd.org too; downloaded, not used here beyond its title, as it is about touch screens.)

### 2.8 Prior art in professional and comparable apps

**Hover UI Kit's Hovercast (Zach Kinstner, Aesthetic Interactive; GitHub `aestheticinteractive/Hover-UI-Kit`, last
commit 39ecdef, 2018-07-05; code under GPL-3.0, the wiki under its author's copyright, so this is read as prior art
and nothing of it can enter the app).** The nearest thing to the owner's idea that shipped as a toolkit for Leap Motion
hands. Per its wiki (paraphrased): an **arc-shaped, hierarchical menu attached to the left palm** that fades in only
while the palm faces the user's eyes, shows one arc of items at a time with a title, an open/close button and a
"back" button and gesture, and animates between rows; it is worked by **one cursor on the other hand's index
fingertip** (or a gaze cursor). Selection is a hover: the fingertip moves within an item's threshold and stays for the
length of a timer. Its stated reason is tracking quality: most devices give "at least one reliable point per hand",
so "no specific pose, gesture, physical collision, or high-precision motion is required". Code defaults: fully shown
when the palm is within 30 degrees of facing the camera, hidden beyond 55 (`HovercastActiveDirection`), so it fades
over 25 degrees instead of flickering at one threshold; a 500 ms open transition; selection after **400 ms** within
3 cm (highlight begins at 7 cm; sticky release at 5 cm; `HoverInteractionSettings`). **P** (code and wiki read as
text); high confidence for the design; no user study of it was found.

**Blender pie menus (Blender 5.3 manual, "Menus" and "Preferences: Interface"; source at commit fd54482 of 2026-12-23,
GPL-2.0-or-later, read as text from the GitHub mirror because projects.blender.org answered with a Cloudflare check).**
The most used open-source radial command menu in 3D software.
- **Eight at most.** `interface_intern.hh`: `#define PIE_MAX_ITEMS 8`; the eight directions are N, NE, E, SE, S, SW, W,
  NW; a ninth item prints "Warning: Pie menus with more than 8 items are currently unsupported". For enumerations with
  more items a "More" button opens another pie, "a new 'level'", written because "the object mode pie now has more than
  8 items" (comment in `interface_region_menu_pie.cc`, 2016).
- **Cardinal directions first.** Items fill W, E, S, N, then NW, NE, SW, SE (`radial_dir_order`, `interface.cc`), so a
  pie of four uses only the axes and the diagonals come last, as Kurtenbach and Buxton advise for frequent items (2.1).
- **Press, flick, release.** The manual: press the menu's key, "move the mouse slightly towards a selection, and release
  the key(s) to activate the selection"; releasing without moving keeps the menu open for a click; "A pie menu will only
  have a valid direction for item selection if the mouse is touching or extending beyond the disc widget at the center".
  Items also take an underlined key or a number.
- **Tunable, in pixels and hundredths of a second** (Preferences, Interface, Pie Menus): Animation Timeout, Tap Key
  Timeout (a key held longer than this dismisses the menu on release), Recenter Timeout, Radius ("the distance (in
  pixels) of the menu items from the center"), Threshold ("Distance from center before a selection can be made") and
  Confirm Threshold ("Distance threshold after which selection is made (zero disables)"). The values Blender introduced
  (set by `versioning_userdef.cc` for older preference files): radius 100 px, threshold 12 px, animation 6 (60 ms),
  tap timeout 20 (200 ms); current factory defaults were not read separately.
**P** (manual and code verbatim); high confidence. The Confirm Threshold is the marking-menu idea in a setting: cross a
distance in a direction and the item fires without a release, which is how a pinched hand could choose without a
second gesture.

**Autodesk's marking menus (the company of Kurtenbach and Buxton's work; help pages on help.autodesk.com).**
- **Maya** ("Marking Menus", Maya 2022 Basics): right-click and release, and the menu stays for a pointed choice; or
  hold and "drag in the direction of the item you want to select. It doesn't matter how far you drag or if you hit the
  item exactly. This allows you to make the drag very quickly"; experts select "so fast the entire menu won't even
  display". Users build their own in the Marking Menu Editor (label, icon, command per item) and put them on a hotkey
  or one of the hotbox's five zones (North, South, East, West, Centre; Maya 2013 help). **P**.
- **Mudbox** ("Rearrange marking menu items"): "You can display a maximum of 8 commands in the main positions of a
  marking menu (North, Northeast, East, Southeast, South, Southwest, West, Northwest). Add additional commands to a flat
  menu below" (an overflow list). **P**.
- **Inventor** ("About Marking Menus", 2020): a radial menu "centered on the current cursor position"; each item
  "displays the command name and its icon"; a mark made toward an item and a quick release selects it; "A shortened
  context menu (sometimes called an overflow menu) appears either above or below"; the contents change with the
  environment (sketch: Center Point Circle, Line, Two Point Rectangle, Finish Sketch; part: Hole, Extrude, Fillet, Work
  Plane; assembly: Constrain, Place Component, Move, Rotate). **P**.
- **Fusion** (API reference, "RadialMarkingMenu Object"): "the round menu that's displayed when the user right-clicks";
  eight slots, `northCommand` to `northwestCommand`, each a command or a sub-menu; customisable through the API. Its
  default contents and whether users can rearrange them in the interface were seen only in search summaries and forum
  posts (U); the Fusion blog that would say answered 403.
High confidence for the pattern: **eight positions, icon and name on each, a linear overflow list for the rest,
contents chosen by context, direction alone selects.** That is the shape the 1990s experiments predicted (2.1) and
the shape every Autodesk product converged on.

**Open Brush (formerly Google's Tilt Brush; Apache-2.0, `icosa-foundation/open-brush` HEAD bab2f72; user guide
"Painting with Open Brush", modified 2026-12-12).** The best-known "tools around the hand" in VR. The palette is held
by the non-dominant controller; "use your thumb to swipe left or right across the thumbpad ... This will allow you to
rotate between the three faces of the palette", and the other controller points at the palette to choose. So the
panels turn around the hand, a few faces at a time, rather than all tools floating in a ring. With hand tracking
(Quest and other Android OpenXR headsets): "The palette hand holds the panels and the painting hand aims the brush or
pointer"; a control is chosen by aiming, then pinching, and "Open Brush chooses the action when the pinch begins".
The guide describes no hand gesture for turning the palette's faces, which is the part that needed a thumbstick.
**P** (verbatim); high confidence for what the guide says; whether the source has a hand gesture for it was not read.

**Gravity Sketch (help centre, "Quick Access Menu" and "Controller Layout").** A professional VR design tool; its
quick menu opens "with a simple twist of your non-drawing hand": wrist turned in (palm down) shows seven navigation
items (Find My Sketch, Vertical Lock, Mirror, Home Orientation, Grid, Layers, and the time); wrist turned out (palm up)
shows six end-of-session actions (Export, Share, Save, Take Screenshot, Exit to Lobby, Help). The full tool sets live
behind buttons on the non-dominant controller (General Menu, Creation Tools). So the wrist's roll picks one of two
small menus of six or seven, it does not pick the item. The pages describe controllers; neither mentions hand
tracking. **P** (verbatim); high confidence for what is documented.

**ShapesXR (Learn ShapesXR, "Tools and Toolbar" and "Settings", read as the pages' Markdown).** A VR design and
prototyping tool with six creation tools (Text, Shape, Draw, Select, Paint, Measure). "To switch between them, press
the A/X button on your dominant controller, choose one from the Toolbar, and release the button to activate the tool":
press, choose, release, the marking-menu quasimode on a controller. Settings offer "UI size - adjust the hand menu size"
and an input mode that switches "between controllers and hands" in Play mode. The pages do not describe the toolbar's
shape or how it is worked with hands. **P** (verbatim); medium confidence (thin pages, undated beyond "Last updated 1
year ago").

**SketchUp for iPad (SketchUp Help, "Customizing SketchUp for iPad").** "The customizable Radial Toolbar is a great
way to organize and access all the tools available in SketchUp for iPad", opened by a double tap of the Apple Pencil
while hovering (M2 iPad), a two-finger tap on a trackpad, or a right click; the user rearranges it by long-pressing a
tool and dragging it, as with the other toolbars. The page gives no item count. This is the closest product to the
owner's case (an architecture modeller on an iPad), and it chose a user-arranged radial set of tools. **P**
(verbatim); high confidence for the feature, nothing on its layout limits. SketchUp's headset viewers were not found
to have a radial or hand menu (U: not searched in depth). Fusion's default marking-menu contents stay U (above).

## 3. What this means for the tool ring

Each constraint names the findings (part 1) it rests on. "Derived" marks arithmetic done here on cited numbers, not a
measurement; the camera's real noise has not been measured for this purpose (V362 used assumed noise, 1.5 px and 4 mm,
in a simulation), so every size below is a starting point for the app's own test, not a result.

**C1. Item count: eight per ring, even, the four most used on the axes; never more than twelve (1, 2, 3, 14).** A ring
of eight is the size research and products converge on; twelve is a ceiling with known costs, and both studies of
camera-driven menus report more errors than the mouse studies (Bailly 2011: 5 to 7 % with two levels of five, against
1.6 % for Kurtenbach's shown menus with a mouse, a cross-study comparison and indicative only; Chattopadhyay 2014: more
errors than grab menus, numbers unread), so a webcam ring should sit at or under the mouse's comfortable breadth, not
above it. Up/down/left/right hold the four most frequent tools.
More tools go to one more level or to an overflow list, never a second ring of eight inside the first. The set
changes with context (Inventor's sets per environment; the coordinator's H1 "current workspace or ribbon tab") and the
user can rearrange it (SketchUp for iPad, Maya's editor, Ultraleap's "change which hand"). Six is the fallback if the
app's test shows eight too error-prone; Gravity Sketch and ShapesXR ship six or seven.

**C2. Opening: two conditions, a short stable hold, and hysteresis (7, 15).** Not palm-up alone. An open, flat hand
(all fingers extended, MRTK3's flat-hand test is one model: palm normal within 45 degrees of the palm-index-ring plane)
facing the camera, stable for a short time, opens the ring; it closes only when the pose is clearly gone (open angle
plus about 15 degrees, as Unity XRI does) or tracking has been lost for about 0.25 s. The hold sits between the marking
menus' 1/3 s press-and-wait and Kinect's "high barrier" (keeping still "for a short time (less than 500
milliseconds)"); the coordinator's "about half a second" (H2) is at the top of what shipped systems use. The
false-opening rate must be measured on recordings of ordinary hand use (talking, reaching for a mouse, touching the
face, Kinect's list), because no source publishes one.

**C3. Placement: at the palm, facing the viewer, steady (6, 9, 11).** In a 2D overlay (H7) facing the viewer is free:
the ring is drawn flat on the screen, centred on the palm's image position, and is never rotated or foreshortened by
the palm's roll, which the camera tracks worst (V362) and which shrinks targets (PalmGazer). Once a choice begins, the
ring's centre stops following the hand (MRTK3 freezes while the other hand is near; Unity XRI ignores movement under 5
mm and widens its dead zone to 3 cm over a second), otherwise the hand chases its own menu. Near a screen edge the ring
moves inward, as pie menus have since Callahan et al. On a headset later: spawn at the hand, then hold still in the
world (Meta), facing the user (MRTK3, Microsoft).

**C4. Choosing: by the direction the pinched hand moves, released to fire; dwell as the beginner's and the fallback
path; no other-hand pointing on a webcam (4, 8, 9, 10, 11).**
- Primary: pinch (index and thumb, the most precise pinch in Meta's gesture design page) anywhere while the ring is
  open; the pinch point becomes the centre; moving past a small dead zone highlights the sector in that direction
  (Blender's Threshold); releasing fires it, releasing inside the dead zone cancels (Blender's press-flick-release;
  Android XR's pinch, move, release). Distance does not matter beyond the dead zone (Maya). A Confirm Threshold (fire
  on crossing a larger distance) can come later for practised users.
- Secondary: hovering the hand's pointer over an item for a dwell (Hovercast 400 ms) for beginners and for hands whose
  pinch the camera misreads; Kinect's warning (dwell does not get faster) is why it is not the primary.
- Not on a webcam: pointing with the other hand at a ring on the first hand (the hands overlap in one camera image;
  every headset vendor needed overlap rules for it). It is the natural primary later on Quest, where Meta calls a
  fingertip on a palm menu "minimal overlap".
- Not as the selector: wrist roll (V362's worst input; Apple reserves the rolling motion). At most a two-way switch
  between pages, if the app's test shows the roll is read reliably at that coarse level (Gravity Sketch's use).
- Thumb microgestures (Meta) as paging are attractive but untested on a webcam (U).
- Tracking lost mid-choice cancels, never fires (Meta's "pause, release, cancel, or resume", without "duplicate
  actions").

**C5. Sizes (12; derived).**
- Pointing (the dwell path): at Kinect's ratio, one target spans about 11.5 % of the width and 20 % of the height of
  the view, assuming (as Kinect did) that the zone the hand sweeps maps to the whole view. With items as wide as
  Kinect's smallest button, a ring of eight on a 1080-pixel view needs a radius of about 280 px (diameter 560 px, 52 %
  of 1080), a ring of twelve about 420 px (840 px, 78 %); six need 210 px. On a phone held upright (about 1080 px
  wide), twelve pointable items would fill most of the width; eight take about half.
- Direction (the primary path): an eight-item sector is 45 degrees (plus or minus 22.5), a twelve-item one 30 degrees
  (plus or minus 15). After the hand travels 40 mm from the pinch point, eight items tolerate 16.6 mm of sideways error
  and twelve only 10.7 mm; twelve need 62 mm of travel to match eight at 40 mm. This is the quantitative form of H5: it
  holds by geometry, by about 1.5 times, whatever the noise turns out to be; whether eight is already too many depends
  on the measured noise (H4 and H5's own tests).
- Labels: an icon and a short name on each item (Inventor), the app's existing icons (H1); the highlighted item also
  named in the status bar, since a camera user's eyes are on the screen, not the hand.

**C6. Fatigue limits (5, 13).** The ring is a transient: open, one choice, closed (Unity XRI hides on selection;
Microsoft "short interaction"). It must work with the hand low, at the "centre" plane between shoulder and waist or
below (Consumed Endurance; Jang et al.'s shoulder-height condition nearly doubled perceived exertion) and with a bent
arm. Either hand can open it (Kinect, Ultraleap, Apple's "Avoid custom gestures that require using a specific hand").
Work after the choice happens with the hand wherever the tool needs it, not held at the ring. The same ring opens by
mouse (right-button press, flick, release) and by touch, so the hand is never the only route (Norman; Meta's
limitations page: offer other input as a fallback).

**C7. What the ring is not (15).** It is a GUI layer worked by the hand, visible and labelled, with feedback on the
highlighted item and undo after any command it fires (Norman; Make It So). The Iron Man reference sets the mood only:
nothing is copied from the films' visuals, and no gesture per command is added.

**C8. Headsets later (7, 8, 11).** On Quest, open by the non-dominant hand's palm-up index pinch (Meta's recommended
options gesture), not by the dominant palm pinch, which is the system's; on Android XR the palm-inward pinch and its
directional moves are the system's navigation, so the ring must open differently there; on Vision Pro the palm area
and the rolling motion are reserved unless the overlay is deferred, which V276 left open for WebXR in Safari.

**The coordinator's hypotheses, as practice bears on them (the decisive tests remain the app's own).**

| H | What practice says | Level |
|---|---|---|
| H1 | Supported in shape: products fill radial menus with existing commands and icons, by context (Inventor, Fusion, Maya, SketchUp); the app's icon coverage is for the code reader to check | P |
| H2 | Partly supported: shipped systems open on palm pose plus a second condition plus hysteresis; half a second is within their timings; the false-opening rate has no benchmark and must be measured | P for the practice, U for the rate |
| H3 | Supported for headsets (MRTK3 defaults, PalmGazer's reasons, Microsoft's billboarding); in a 2D overlay the viewer-facing ring is the natural form | P |
| H4 | Supported as practice (Android XR, Blender, Maya; TCM faster than grab menus) with a caveat (TCM's higher errors; Bailly's hemispheric hand paths); never compared with other-hand pointing under webcam noise | P, medium |
| H5 | Supported by research and products for mouse and pen, and by geometry (C5); camera numbers need the app's test | P, high (shape) |
| H6 | Supported by every vendor and by Jang, TULIP and Lediaeva; no study found shows hand menus used for long periods without fatigue | P, high |
| H7 | Not tested by this reader; MRTK3 and Kinect both draw one object that follows the hand, which an overlay can do; frame-rate cost is for the code reader | n/a |

## 4. Counter-evidence and open questions

### 4.1 Evidence against the ring as first pictured

The owner's picture is a ring of the app's tools orbiting the hand. Practice argues against three parts of it; the
constraints in part 3 already answer each, and the answers are recorded here so they can be checked.

1. **UI that keeps following the hand.** Meta: "Do not anchor menus to the user's wrist", spawn from the wrist and stay
   static; Apple: "If possible, don't anchor content to a person's hands or wrists"; Microsoft: large or long menus
   world-locked; PalmGazer: on-hand UIs "are typically not recommended"; Meta has archived its wrist buttons ("no
   longer recommended"; page last updated 2026-03-02) without giving a reason. All are about headsets, where a menu
   riding the hand swims through a 3D view. The answer (C3): the ring opens at the hand and stops moving once a choice
   begins. P, high.
2. **A large ring.** Every study and product caps a ring at eight to twelve, most at eight (findings 1 to 3); no
   product found puts a large tool set in one ring (finding 14). The answer (C1): eight per ring, the rest a level or
   an overflow away, the set chosen by context. P, high.
3. **A curved layout following the hand.** Ultraleap: controls "should be arranged in a grid for most applications,
   rather than say, following the curve of the hand", to stay easy to read. Lediaeva and LaViola: radial and linear
   did not differ in time or errors, though 14 of 24 preferred radial on the hand. Bailly et al. 2011: with a Kinect,
   7 of 12 preferred the linear menu and 2 the marking menu, and the marking menu was no faster. The answer: a ring is
   kept for its direction-only choice (C4), which a grid cannot offer; if direction choice fails the app's test, a
   short grid beside the hand (Ultraleap, Microsoft's three buttons) is the fallback. P, medium-high.

Further counter-evidence, weaker or narrower:

4. **Mid-air menus are slow and tiring compared with touch or a mouse.** Bailly 2011: 5.8 s against 2.4 s on a
   surface; TCM: faster than grab menus, more errors; Lediaeva: the hand menu had more errors than the arm menu; Jang:
   exertion builds within five minutes. The ring is an extra route for when the hand is already up, not a faster one
   than the ribbon or Ctrl+K. P, high.
5. **The expert flick may never arrive.** Marks fade after lay-offs (Kurtenbach and Buxton 1994); a tool ring used
   occasionally will be used mostly as a menu, so the drawn menu, its labels and its dwell path matter more than flick
   speed. P, medium.
6. **The research numbers are a best case.** Kurtenbach's limits come from pens and mice, Rahman's from a held tilt
   sensor, TULIP's from contact gloves, Bailly's from a depth camera, the platforms' from headset tracking; none from an
   RGB webcam with MediaPipe. Every number in part 3 is a starting value. P, high (as a limit of the evidence).
7. **Dwell is criticised by the one vendor that shipped it to millions of camera users.** Kinect replaced hover with
   press. C4 keeps dwell as the beginner's and fallback path only. P, high.

### 4.2 Open questions (for the app's own experiments, or for owner decisions)

1. **False openings.** The rate of the chosen opening rule over ordinary hand use (talking, reaching, touching the
   face, holding a cup, typing) with MediaPipe on a webcam: no source publishes one for any rule (H2). Needs recorded
   sessions. U.
2. **Direction against pointing under measured noise.** H4 and H5 need the camera's real jitter at the hand's size in
   the image; V362's 1.5 px and 4 mm were assumed for a simulation, not measured for this purpose. U.
3. **Where the hand can rest and still be seen.** A laptop or tablet camera at arm's length sees the head and upper
   body, so a hand low enough to rest (Jang's lower condition, the Consumed Endurance centre plane) may be out of view.
   The cited studies used a Kinect at 1.6 to 3 m, which sees the whole body. Inference, U to test; it may make a webcam
   ring more tiring than a headset's.
4. **Which way is "right".** On a mirrored (selfie) preview, a movement to the user's right appears on the screen's
   right; on an unmirrored image it appears on the left. Directions must be read in the frame the ring is drawn in, or
   choices will be mirrored. Inference from geometry; no source read covers it.
5. **Paging between rings without the selector hand.** Thumb microgestures (Meta) or a coarse wrist turn (Gravity
   Sketch's two menus) could switch rings; whether MediaPipe reads either reliably from a webcam is unknown. U.
6. **Headsets.** Quest's options gesture (non-dominant palm-up index pinch) is the natural opener there; Android XR's
   palm pinch-and-move is the system's navigation; Vision Pro reserves the palm and the rolling motion unless the
   overlay is deferred, and whether WebXR in Safari can defer it stayed open in V276. Owner decision when Quest is
   reached.
7. **Unread sources that could change a number.** Callahan et al. 1988 (the exact speed gain: Cloudflare); Gebhardt
   et al. 2013 (item counts and errors in an immersive pie menu: RWTH server reset); Ren and O'Neill 2012 (mid-air
   marking menus: Bath and CORE refused); Look and Turn 2022 (wrist turn on a hand menu: UniBw reset); Fusion's default
   marking-menu contents (Autodesk blog refused). None is load-bearing for part 3; each could refine it.

### 4.3 Hosts that refused or failed

Recorded as met, never bypassed (TLS was not disabled and the proxy was not unset; policy refusals were not retried):

| Host | What happened | What was used instead |
|---|---|---|
| dl.acm.org | 403, Cloudflare challenge, to `curl` and the fetch tool | authors' copies, OpenAlex abstracts, Hopkins's Usenet summary |
| billbuxton.com | a JavaScript bot check to `curl` | the fetch tool (digest) |
| witpress.com | connection reset twice | typeset.io copy of the same PDF |
| publications.rwth-aachen.de, itc.rwth-aachen.de | connection reset; empty page to the fetch tool | the abstract on vr.rwth-aachen.de |
| eecs.ucf.edu | reset; 503 to the fetch tool | graphicsinterface.org PDF |
| graphicsinterface.org | 403 to `curl` for the proceedings page | the fetch tool for the page; the PDF itself downloaded |
| rz.unibw-muenchen.de, athene-forschung.rz.unibw-muenchen.de | reset; 503 | none (Look and Turn kept U) |
| ivlab.cs.umn.edu | TLS chain not verifiable by `curl` (not bypassed); 503 | the research group's page on wordpress.cs.vt.edu |
| github.com MicrosoftDocs/mixed-reality | 404, the repository asks for credentials | learn.microsoft.com pages |
| developer.microsoft.com (Kinect) | 503 | learn.microsoft.com previous versions; the HIG PDF |
| researchportal.bath.ac.uk, core.ac.uk | 403 | none (Ren and O'Neill kept U) |
| scholarworks.indianapolis.iu.edu | bot protection | Crossref and OpenAlex abstracts |
| projects.blender.org (raw files) | 403, Cloudflare | the GitHub mirror at the same commit |
| autodesk.com (Fusion blog, `wp-json`) | 403 | the Fusion API reference |
| api.github.com | 403, rate limit | anonymous `git` and raw.githubusercontent.com |
| docs.shapesxr.com, help.shapesxr.com | no answer | learn.shapesxr.com |
| jnd.org (an old address), shapesxr.com/help, a Fusion help page, MicrosoftDocs raw pages | 404 | the current addresses |

## 5. Search log

| # | Where | Query or request | What came back | Kept / set aside |
|---|---|---|---|---|
| 1 | web search | Callahan Hopkins Weiser Shneiderman 1988 "empirical comparison of pie vs. linear menus" pdf | catalogue records, a Usenet copy, Wikipedia | pointers |
| 2 | dl.acm.org | `/doi/pdf/10.1145/57167.57182` by `curl` and by the fetch tool | 403, Cloudflare challenge ("Just a moment...") | refused; recorded |
| 3 | nic.funet.fi | `/pub/graphics/misc/news+mails/Comp.graphics/piemenues.txt` | Hopkins's 1988 Usenet summary, verbatim | kept (S) |
| 4 | web search | pie menus Callahan 1988 seek time linear menus 15% | billbuxton.com/PieMenus.html, HCI museum page | pointers |
| 5 | billbuxton.com | `/PieMenus.html` by `curl` | JavaScript bot-check page | refused to a script |
| 6 | billbuxton.com via the fetch tool | `/PieMenus.html` | the text of Kurtenbach, Sellen and Buxton 1993 (HCI journal) | kept (P, digest) |
| 7 | web search | Kurtenbach Buxton 1993 limits of expert performance hierarchic marking menus pdf | Autodesk Research PDFs of the 1993 and 1994 papers | used for 8 |
| 8 | research.autodesk.com | the two PDFs (`the-limits-of-expert.pdf...`, `user-learning-and-performance.pdf...`) | full text, `pdftotext` | kept (P) |
| 9 | web search | Bailly Lecolinet Nigay "Visual Menu Techniques" ACM Computing Surveys pdf hal | HAL record, IIHM page, Telecom Paris author copy | used for 10 |
| 10 | biblio.telecom-paristech.fr | `download.cgi?id=16664` | the survey's author copy, 41 pages, `pdftotext` | kept (P) |
| 11 | web search | Liang Green JDCAD "ring menu" 1994 highly interactive 3D modeling system pdf | Elsevier record; the 1993 WIT Press paper; typeset.io copy | used for 12 |
| 12 | witpress.com, typeset.io | the 1993 paper's PDF (`/Secure/elibrary/papers/VID93/VID93019FU.pdf`; typeset.io copy) | WIT Press: connection reset twice; typeset.io: the PDF, 11 pages | kept (P, from the typeset.io copy, which carries WIT Press's own header) |
| 13 | web search | Dachselt Hübner 2007 "Three-dimensional menus: A survey and taxonomy" pdf | TU Dresden author copy | used for 14 |
| 14 | mt.inf.tu-dresden.de | `/cnt/uploads/Dachselt_2007_3D_Menus_Survey_Taxonomy.pdf` | full text, 16 pages | kept (P) |
| 15 | web search | Bowman Wingrave 2001 "Design and evaluation of menu systems for immersive virtual environments" TULIP pdf | VT eprints record of TR-01-20, VTechWorks | used for 16 |
| 16 | eprints.cs.vt.edu | `/archive/00000544/01/menu_paper.pdf` | full text, 8 pages | kept (P) |
| 17 | web search | Gebhardt Pick Leithold Hentschel Kuhlen "Extended pie menus for immersive virtual environments" 2013 pdf | RWTH pages, dblp | used for 18 |
| 18 | vr.rwth-aachen.de; publications.rwth-aachen.de; itc.rwth-aachen.de | `/publication/0273/`; `/record/214692`; `/go/id/fddh/file/214692` | the abstract; the other two reset the connection (and the fetch tool got an empty page) | abstract kept (P); full text refused |
| 19 | web search | Lediaeva LaViola "Evaluation of Body-Referenced Graphical Menus in Virtual Environments" pdf | UCF copy, GI proceedings page | used for 20 |
| 20 | eecs.ucf.edu; graphicsinterface.org | `/~jjl/pubs/GI2020-1.pdf` (reset; fetch tool 503); proceedings page (403 to `curl`, read by the fetch tool), then `/wp-content/uploads/gi2020-31.pdf` | full text, 9 pages | kept (P) |
| 21 | web search | arxiv hand-attached menu study virtual reality hand tracking palm menu selection time fatigue radial | PalmGazer (arXiv), Look & Turn (ETRA 2022, UniBw copy), on-body menus (arXiv 2409.20238), Microsoft's hand menu page | used for 22, 23 |
| 22 | arxiv.org | `/pdf/2306.12402` (PalmGazer) | full text | kept (P) |
| 23 | rz.unibw-muenchen.de; athene-forschung.rz.unibw-muenchen.de | `reiter2022etra.pdf`; record 142488 | reset by `curl`; 503 to the fetch tool | refused; Look & Turn kept as U |
| 24 | web search | "Look & Turn" one-handed expressive menu gaze arm turns VR Reiter 2022 pdf | bibliographic records, a search summary of results; Look-and-Twist (arXiv 2410.09820) | summary U; Look-and-Twist set aside (head rotation, not the hand) |
| 25 | web search | rapMenu remote menu selection freehand gestural input Ni McMahan Bowman 2008 | VT 3DI group page, Rado and Keefe 2009 poster (IVLab) | used for 26 |
| 26 | wordpress.cs.vt.edu; ivlab.cs.umn.edu | `/3digroup/wp-json/wp/v2/posts/1081`; the rAir flow menus poster PDF | the group's description of rapMenu; IVLab: TLS chain not verifiable by `curl` (not bypassed), 503 to the fetch tool | rapMenu kept (P, abstract level); poster refused |
| 27 | web search | Rahman Gustafson Irani Subramanian "Tilt techniques" CHI 2009 pdf levels | Manitoba HCI page with the PDF | used for 28 |
| 28 | hci.cs.umanitoba.ca | `/assets/publication_files/2009-CHI-Rahman-TiltDexterity.pdf` | full text | kept (P) |
| 29 | git (anonymous read) | `git ls-remote` MixedRealityToolkit/MixedRealityToolkit-Unity | `main` = 83c8c1d5dd26cb80dd2dd6eaa910ddc326ea070f, as in V276 | revision pinned |
| 30 | raw.githubusercontent.com | `.../83c8c1d.../org.mixedrealitytoolkit.spatialmanipulation/Solvers/{HandConstraint,HandConstraintPalmUp,Orbital,RadialView,SolverHandler,Solver}.cs` | the six files | kept (P, code) |
| 31 | raw.githubusercontent.com; git | MicrosoftDocs/mixed-reality `main` design pages | 404; the repository asks for credentials | set aside; pages read on learn.microsoft.com instead |
| 32 | learn.microsoft.com | `/en-us/windows/mixed-reality/design/hand-menu`, `/design/comfort` | both pages, text extracted | kept (P) |
| 33 | web search | developers.meta.com horizon design hand menu wrist attached UI hands menu palm guidelines Interaction SDK | Meta's hands UI best practices, wrist buttons, llms.txt index | used for 34, 35 |
| 34 | developers.meta.com | `/vr/llmstxt/design/llms.txt/` | Meta's design index for agents, with Markdown links | used for 35 |
| 35 | developers.meta.com | `/vr/llmstxt/design/hands-ui-best-practices.md`, `/vr/llmstxt/design/wrist-buttons.md` | the pages' own Markdown | kept (P) |
| 36 | developer.apple.com | `/design/human-interface-guidelines/gestures.md` | the page's Markdown; change log to 2026-10-28 | kept (P) |
| 37 | web search | docs.ultraleap.com xr-guidelines hand menu attached UI palm guidelines | Ultraleap's Hand Controls, UI Panels, Hand Attachments; Unity XRI's hand menu | used for 38 |
| 38 | docs.ultraleap.com | `/xr-guidelines/Components/ui-panels.html`, `/xr-guidelines/Components/handcontrols.html`, `/xr-and-tabletop/xr/unity/plugin/features/hand-attachments.html` | the three pages, text extracted | kept (P) |
| 39 | docs.unity3d.com | `/Packages/com.unity.xr.interaction.toolkit@3.4/manual/hand-menu.html` | the manual page | kept (P), led to 40 |
| 40 | packages.unity.com; download.packages.unity.com | registry entry for com.unity.xr.interaction.toolkit (latest 7.0.0-pre.2); tarball 3.4.0 | `Runtime/UI/BodyUI/HandMenu.cs`, `FollowPresetDatum.cs`, `LICENSE.md` (Unity Companion License) | kept (P, code, read only) |
| 41 | developer.android.com | `/design/ui/xr/guides/foundations`, `/design/ui/xr/guides/spatial-ui` | both pages, text extracted | kept (P) |
| 42 | web search (two) | Kinect for Windows Human Interface Guidelines v2.0 PDF download.microsoft.com; "KinectHIG.2.0.pdf" OR "Human_Interface_Guidelines_v1.8" | no 2.0 PDF found; a Microsoft blog linking the v1.8 PDF; KinectInteraction pages | used for 43, 44 |
| 43 | learn.microsoft.com; developer.microsoft.com | Kinect for Windows page; `/previous-versions/windows/kinect-1.8/dn188673` (KinectInteraction Concepts, 2013-09-12); archived Kinect blog | the concepts page; the blog's links; developer.microsoft.com/kinect answered 503 | kept (P); its link led to 44 |
| 44 | go.microsoft.com; download.microsoft.com | `fwlink/?LinkID=247735` redirects to `.../B070724E-.../Human_Interface_Guidelines_v1.8.0.pdf` | the whole PDF, text extracted; fatigue, targets, selecting, engagement read in full | kept (P) |
| 45 | web search | Bailly Walter Müller Ning Lecolinet "Comparing free hand menu techniques for distant displays using linear, marking and finger-count menus" pdf | Springer, Telecom ParisTech copy, HAL record | used for 46 |
| 46 | biblio.telecom-paristech.fr | `download.cgi?id=11589` | full text | kept (P) |
| 47 | web search | Ren O'Neill "3D marking menu selection with freehand gestures" 3DUI 2012 pdf | Bath research portal, core.ac.uk thesis, dblp | tried 48 |
| 48 | researchportal.bath.ac.uk; core.ac.uk | the portal page; `/download/161919755.pdf`, `/download/357495138.pdf` | 403 to curl and to the fetch tool, on both hosts | refused; Ren and O'Neill kept U |
| 49 | web search (two) | Chattopadhyay Bolchini "Touchless circular menus" large displays AVI 2014 pdf; ... scholarworks OR iupui pdf "N=15" | Crossref record, Vimeo video, IU ScholarWorks dissertation | tried 50, 51 |
| 50 | scholarworks.indianapolis.iu.edu | the dissertation's record | a JavaScript shell to curl; the fetch tool met a bot-protection page | refused |
| 51 | api.crossref.org; api.openalex.org | `works/10.1145/2598153.2598181`; `works/doi:10.1145/2598153.2598181` | metadata; OpenAlex's copy of the abstract | kept (P, abstract only) |
| 52 | web search | Walter Bailly Valkanova Müller "Cuenesics" mid-air gestures select items interactive public displays MobileHCI 2014 dwell grab swipe pdf | HIIG and Bayreuth records; no PDF | used for 53 |
| 53 | api.openalex.org; hiig.de | `works/doi:10.1145/2628363.2628368`; the HIIG record | abstract (closed access; no PDF on HIIG) | kept (P, abstract only) |
| 54 | git (anonymous read); raw.githubusercontent.com; api.github.com | `aestheticinteractive/Hover-UI-Kit` (HEAD 39ecdef) and its `.wiki.git`; README; the API answered 403 (rate limit) | `LICENSE.md` (GPL-3.0), `InterfaceModules/Cast/Scripts/*.cs`, `Core/Scripts/Cursors/HoverInteractionSettings.cs`; wiki pages Interface-Modules: Cast, Interaction-Philosophy, Licensing | kept (P) |
| 55 | web search | hand menu activation methods comparison VR study palm up gesture false activation arXiv | PalmGazer, Microsoft, Meta (already read); HoloBar CHI 2021 | used for 56 |
| 56 | irit.fr | `/~Marcos.Serrano/pubs/2021-CHI-HoloBar.pdf` | abstract, study 1 activation (a phone lifted into view, 340 to 743 ms by threshold) | set aside: phone activation, not a hand pose |
| 57 | developers.meta.com | `/vr/llmstxt/design/design-microgestures.md`, `/hands-gesture-design.md`, `/hands-limitations-mitigations.md` | all three read | kept (P) |
| 58 | web search | Jang Stuerzlinger Ambike Ramani "Modeling cumulative arm fatigue in mid-air interaction" CHI 2017 pdf | Purdue PDF, SFU listing, 2023 IJHCS follow-up | used for 59 |
| 59 | engineering.purdue.edu | `/cdesign/wp/wp-content/uploads/2017/05/CumulativeFatigue_CHI17_Jang-et-al..pdf` | full text: method, participants, Borg results, comparison with CE | kept (P) |
| 60 | web search | Noessel "Make It So" gestural interfaces lessons scifiinterfaces.com Iron Man hologram critique | Smashing Magazine author page; O'Reilly's Designing Gestural Interfaces | used for 61 |
| 61 | smashingmagazine.com | `/author/chris-noessel/`; `/2013/03/sci-fi-interaction-designers-gestural-interfaces/` | the whole excerpt, text extracted | kept (P for the excerpt) |
| 62 | jnd.org | `/natural_user_interfaces_are_not_natural/` (404, an old address); search for the title; `/natural-user-interfaces-are-not-natural/`, `/gestural-interfaces-a-step-backwards-in-usability/` | the first essay read in full; the second downloaded | kept (P) |
| 63 | projects.blender.org | `git ls-remote` (main = fd54482); `/raw/...` for `userdef_default.cc`, `versioning_userdef.cc` | raw files answered 403 with a Cloudflare "Just a moment" page | refused; the GitHub mirror used |
| 64 | github.com/blender/blender (mirror); raw.githubusercontent.com | blobless clone for the file list (a `git grep` that began fetching every blob was stopped); `rna_userdef.cc`, `versioning_userdef.cc`, `interface_intern.hh`, `interface_layout.cc`, `interface.cc`, `regions/interface_region_menu_pie.cc` at fd54482 | pie settings, item limit, direction order, More levels | kept (P, code) |
| 65 | docs.blender.org | `/manual/en/latest/interface/controls/buttons/menus.html`, `/manual/en/latest/editors/preferences/interface.html` (Blender 5.3 Manual); `/api/current/bpy.types.UILayout.html` | the Pie Menus sections; `menu_pie()` | kept (P) |
| 66 | web search (two) | help.autodesk.com Maya marking menus "marking menu" zones eight items create custom hotbox; Maya help "marking menus" radial positions overflow menu "eight" north south east west items below | Maya, Maya LT, Mudbox, Inventor help pages | used for 67 |
| 67 | help.autodesk.com; download.autodesk.com | Maya 2017 "Customize marking menus" (a contents page); Maya 2013 "Marking Menu Editor"; Maya 2022 Basics "Marking Menus"; Inventor 2020 "About Marking Menus"; Mudbox "Rearrange marking menu items" | the pages, text extracted | kept (P) |
| 68 | web search | Fusion help autodesk "marking menu" right-click canvas radial overflow menu customize Fusion 360 | API reference and sample, forum threads, blog | used for 69 |
| 69 | help.autodesk.com; autodesk.com | Fusion API "RadialMarkingMenu Object" (read); Fusion "Customize your experience" (404); Fusion blog `wp-json/wp/v2/posts/277` (403) | the API page | kept (P); the blog refused |
| 70 | web search | Open Brush documentation panels attached to wand controller rotate panels swipe hand tracking docs.openbrush.app | the painting guide; Tilt Brush help; Substance Modeler and VRED VR pages | used for 71 |
| 71 | docs.openbrush.app; git; raw.githubusercontent.com | `/user-guide/painting-with-open-brush`; `icosa-foundation/open-brush` HEAD bab2f72 and its `LICENSE` | the guide (palette, hand tracking); Apache-2.0 confirmed | kept (P) |
| 72 | web search | Gravity Sketch documentation hand tracking menu non-dominant hand tool menu palm "hand tracking" | Gravity Sketch help: Quick Access Menu, Controllers Layout, glossary | used for 73 |
| 73 | help.gravitysketch.com | `/hc/en-us/articles/22600460586141-quick-access-menu`, `/hc/en-us/articles/9380640515485-Controllers-Layout` | both pages, text extracted | kept (P) |
| 74 | web search | ShapesXR documentation hand tracking menu toolbar left hand "hand menu" OR "wrist menu" docs | no ShapesXR page; other platforms' hand menus; a designer's blog | led to 75 |
| 75 | docs.shapesxr.com, help.shapesxr.com (no answer); shapesxr.com (`/help` 404; home page); learn.shapesxr.com | `/getting-started`, `/basics`, `/basics/settings(.md)`, `/objects-creation`, `/objects-creation/tools-and-toolbar(.md)` | the pages; Markdown copies | kept (P) |
| 76 | web search | SketchUp help.sketchup.com radial menu OR "pie menu" OR "hand menu" SketchUp for iPad OR SketchUp Viewer Quest | SketchUp for iPad help (many languages), forum threads, a third-party pie menu | used for 77 |
| 77 | help.sketchup.com | `/en/sketchup-ipad/customizing-sketchup-ipad` | the page, text extracted | kept (P) |

## 6. References

| Source | URL | What was read | Level |
|---|---|---|---|
| Callahan, Hopkins, Weiser, Shneiderman, An empirical comparison of pie vs. linear menus, CHI 1988, pp. 95-100, doi 10.1145/57167.57182 | https://dl.acm.org/doi/pdf/10.1145/57167.57182 | refused (403, Cloudflare challenge) | not read |
| Hopkins, D., Usenet summary of the pie menu work and the CHI 88 experiment (reposted 1988-03-30) | https://nic.funet.fi/pub/graphics/misc/news+mails/Comp.graphics/piemenues.txt | whole text | S (an author's summary) |
| Kurtenbach, Sellen, Buxton, An empirical evaluation of some articulatory and cognitive aspects of marking menus, Human-Computer Interaction 8(1), 1993, pp. 1-23 | https://billbuxton.com/PieMenus.html | method, Table 1, results and discussion (figures not read) | P, digest |
| Kurtenbach, Buxton, The limits of expert performance using hierarchic marking menus, INTERCHI 1993, pp. 482-487 | https://research.autodesk.com/app/uploads/2023/03/the-limits-of-expert.pdf_recyw5wL6ekPqcE4Q.pdf | full text | P |
| Kurtenbach, Buxton, User learning and performance with marking menus, CHI 1994 | https://research.autodesk.com/app/uploads/2023/03/user-learning-and-performance.pdf_recFBbPwmG7SW9uDe.pdf | full text | P |
| Bailly, Lecolinet, Nigay, Visual menu techniques, ACM Computing Surveys 49(4), article 60, 2016, doi 10.1145/3002171 | https://biblio.telecom-paristech.fr/cgi-bin/download.cgi?id=16664 | sections 2, 3.2, 3.3, 4.2 to 4.4 | P |
| Liang, Green, JDCAD: a highly interactive 3D modeling system, Computers and Graphics 18(4), 1994, pp. 499-506, doi 10.1016/0097-8493(94)90062-0 | (Elsevier) | not read | S, through Dachselt and Hübner |
| Liang, Green, Highly interactive 3D geometric modeling, WIT Transactions on Information and Communications Technologies vol. 5, 1993, doi 10.2495/VID930191 | https://typeset.io/pdf/highly-interactive-3d-geometric-modeling-1hw9lwha3z.pdf (WIT Press's page refused the PDF) | full text | P |
| Dachselt, Hübner, Three-dimensional menus: a survey and taxonomy, Computers and Graphics 31(1), 2007, pp. 53-65, doi 10.1016/j.cag.2006.09.006 | https://mt.inf.tu-dresden.de/cnt/uploads/Dachselt_2007_3D_Menus_Survey_Taxonomy.pdf | full text | P |
| Bowman, Wingrave, Design and evaluation of menu systems for immersive virtual environments, IEEE VR 2001, pp. 149-156, doi 10.1109/VR.2001.913781 (Virginia Tech TR-01-20) | https://eprints.cs.vt.edu/archive/00000544/01/menu_paper.pdf | full text | P |
| Gebhardt, Pick, Leithold, Hentschel, Kuhlen, Extended pie menus for immersive virtual environments, IEEE TVCG 19(4), 2013, pp. 644-651, doi 10.1109/TVCG.2013.31 | https://vr.rwth-aachen.de/publication/0273/ | abstract only (full text refused) | P (abstract) |
| Lediaeva, LaViola, Evaluation of body-referenced graphical menus in virtual environments, Graphics Interface 2020, pp. 308-316, doi 10.20380/GI2020.31 | https://graphicsinterface.org/wp-content/uploads/gi2020-31.pdf | full text | P |
| Monteiro, Coelho, Gonçalves, Melo, Bessa, Comparison of radial and panel menus in virtual reality, IEEE Access 7, 2019, pp. 116370-116379 | (not opened) | relayed by Lediaeva and LaViola | S |
| Pfeuffer, Obernolte, Dietz, Mäkelä, Sidenmark, Manakhov, Pakanen, Alt, PalmGazer: unimanual eye-hand menus in augmented reality, arXiv 2306.12402 (SUI 2023) | https://arxiv.org/pdf/2306.12402 | full text | P |
| Reiter, Pfeuffer, Esteves, Mittermeier, Alt, Look & Turn: one-handed and expressive menu interaction by gaze and arm turns in VR, ETRA 2022, doi 10.1145/3517031.3529233 | https://www.rz.unibw-muenchen.de/usable-security-and-privacy/publikationen/pdf/reiter2022etra.pdf | refused (reset, 503) | U (search summary) |
| Ni, McMahan, Bowman, rapMenu: remote menu selection using freehand gestural input, IEEE 3DUI 2008 (tech-note); Ni, Bowman, North, McMahan, Design and evaluation of freehand menu selection interfaces using tilt and pinch gestures, IJHCS 69, 2011 | https://wordpress.cs.vt.edu/3digroup/?p=1081 | the group's description (abstract level); the journal paper not read | P (abstract level) |
| Rado, Keefe, rAir flow menus: toward reliable 3D gestural input for radial marking menus, 2009 poster | https://ivlab.cs.umn.edu/static/data/pubs/downloads/Rado-2009-rAir-Flow-Menus-Poster.pdf | refused (TLS chain, 503) | not read |
| Rahman, Gustafson, Irani, Subramanian, Tilt techniques: investigating the dexterity of wrist-based input, CHI 2009, pp. 1943-1952, doi 10.1145/1518701.1518997 | https://hci.cs.umanitoba.ca/assets/publication_files/2009-CHI-Rahman-TiltDexterity.pdf | full text (experiment 1, design recommendations) | P |
| MRTK3 source, BSD-3-Clause, commit 83c8c1d | https://github.com/MixedRealityToolkit/MixedRealityToolkit-Unity (`org.mixedrealitytoolkit.spatialmanipulation/Solvers/`) | `HandConstraint.cs`, `HandConstraintPalmUp.cs`, `Orbital.cs`, `RadialView.cs`, `Solver.cs`, `SolverHandler.cs` | P, code |
| Microsoft, Hand menu (mixed reality design), last updated 2021-05-27 | https://learn.microsoft.com/en-us/windows/mixed-reality/design/hand-menu | whole page | P |
| Microsoft, Comfort (mixed reality design), last updated 2021-10-19 | https://learn.microsoft.com/en-us/windows/mixed-reality/design/comfort | posture, gaze direction, arm positions | P |
| Meta, Hands UI best practices | https://developers.meta.com/vr/llmstxt/design/hands-ui-best-practices.md (page: https://developers.meta.com/horizon/design/hands-ui-best-practices/) | whole page | P |
| Meta, Wrist buttons (archived), last updated 2026-03-02 | https://developers.meta.com/vr/llmstxt/design/wrist-buttons.md | whole page | P |
| Apple, Human Interface Guidelines, Gestures (latest change 2026-10-28) | https://developer.apple.com/design/human-interface-guidelines/gestures.md | visionOS sections, system overlays, change log | P |
| Ultraleap, XR guidelines, Hand Controls | https://docs.ultraleap.com/xr-guidelines/Components/handcontrols.html | whole page | P |
| Ultraleap, XR guidelines, UI Panels | https://docs.ultraleap.com/xr-guidelines/Components/ui-panels.html | whole page | P |
| Ultraleap, Unity plugin, Hand Attachments | https://docs.ultraleap.com/xr-and-tabletop/xr/unity/plugin/features/hand-attachments.html | whole page | P |
| Unity, XR Interaction Toolkit 3.4.0, `HandMenu.cs` and `FollowPresetDatum.cs` (Unity Companion License; read only) | https://download.packages.unity.com/com.unity.xr.interaction.toolkit/-/com.unity.xr.interaction.toolkit-3.4.0.tgz | the two files' fields and defaults | P, code |
| Unity, XR Interaction Toolkit 3.4 manual, Hand Menu | https://docs.unity3d.com/Packages/com.unity.xr.interaction.toolkit@3.4/manual/hand-menu.html | whole page | P |
| Android XR, Foundations (design), last updated 2026-01-16 | https://developer.android.com/design/ui/xr/guides/foundations | system gestures, multimodal input, custom gestures | P |
| Android XR, Spatial UI (design), last updated 2026-10-28 | https://developer.android.com/design/ui/xr/guides/spatial-ui | orbiters, spatial elevation | P |
| Microsoft, Kinect for Windows Human Interface Guidelines v1.8.0 (2013) | https://download.microsoft.com/download/B/0/7/B070724E-52B4-4B1A-BD1B-05CC28D07899/Human_Interface_Guidelines_v1.8.0.pdf | gesture design, feedback, PHIZ and cursor, selecting, engagement | P |
| Microsoft, KinectInteraction Concepts (Kinect for Windows 1.7, 1.8), 2013-09-12 | https://learn.microsoft.com/en-us/previous-versions/windows/kinect-1.8/dn188673(v=ieb.10) | whole page | P |
| Bailly, Walter, Müller, Ning, Lecolinet, Comparing free hand menu techniques for distant displays using linear, marking and finger-count menus, INTERACT 2011, LNCS 6947, pp. 248-262, doi 10.1007/978-3-642-23771-3_19 | https://biblio.telecom-paristech.fr/cgi-bin/download.cgi?id=11589 | full text | P |
| Chattopadhyay, Bolchini, Touchless circular menus: toward an intuitive UI for touchless interactions with large displays, AVI 2014, pp. 33-40, doi 10.1145/2598153.2598181 | https://api.openalex.org/works/doi:10.1145/2598153.2598181 | abstract | P, abstract only |
| Ren, O'Neill, 3D marking menu selection with freehand gestures, IEEE 3DUI 2012, pp. 61-68, doi 10.1109/3DUI.2012.6184185 | https://researchportal.bath.ac.uk/en/publications/3d-marking-menu-selection-with-freehand-gestures/ (403) | not read | U |
| Walter, Bailly, Valkanova, Müller, Cuenesics: using mid-air gestures to select items on interactive public displays, MobileHCI 2014, pp. 299-308, doi 10.1145/2628363.2628368 | https://api.openalex.org/works/doi:10.1145/2628363.2628368 | abstract | P, abstract only |
| Kinstner, Hover UI Kit (Hovercast), GPL-3.0, commit 39ecdef (2018-07-05) | https://github.com/aestheticinteractive/Hover-UI-Kit | Cast interface scripts, interaction settings, wiki (Cast, Interaction Philosophy, Licensing) | P |
| Meta, Microgestures (design), last updated 2026-09-14 | https://developers.meta.com/vr/llmstxt/design/design-microgestures.md | whole page | P |
| Meta, Gesture Design, last updated 2026-09-14 | https://developers.meta.com/vr/llmstxt/design/hands-gesture-design.md | whole page | P |
| Meta, Limitations & Mitigations (hands), last updated 2026-12-10 | https://developers.meta.com/vr/llmstxt/design/hands-limitations-mitigations.md | whole page | P |
| Jang, Stuerzlinger, Ambike, Ramani, Modeling cumulative arm fatigue in mid-air interaction based on perceived exertion and kinetics of arm motion, CHI 2017, doi 10.1145/3025453.3025523 | https://engineering.purdue.edu/cdesign/wp/wp-content/uploads/2017/05/CumulativeFatigue_CHI17_Jang-et-al..pdf | full text | P |
| Hincapié-Ramos, Guo, Moghadasian, Irani, Consumed Endurance, CHI 2014 (read by V276) | see `../research-xr-interaction/gestures.md` references | cited from V276 | P (V276) |
| Mutasim, Batmaz, Stuerzlinger, Pinch, click, or dwell, ETRA 2021 (read by V276) | https://vvise.iat.sfu.ca/user/data/papers/pinchclickdwell.pdf | cited from V276 (`gestures.md` 3.3) | P (V276) |
| Jacob, The use of eye movements in human-computer interaction techniques, ACM TOIS 9(3), 1991 (read by V276) | see `../research-xr-interaction/gestures.md` references | cited from V276 (the Midas touch) | P (V276) |
| Song, Goh, Hutama, Fu, Liu, A handle bar metaphor, CHI 2012 (read by V276) | https://sutd-cgl.github.io/supp/Publication/papers/2012-CHI-HandleBar.pdf | cited from V276 | P (V276) |
| Gerber, Bechmann, the spin menu (IEEE VR 2005) and the extended ring menu (IPT 2004) | (not opened) | relayed by Dachselt and Hübner | S |
| Crossan et al., wrist rotation targets | (not opened) | relayed by Rahman et al. | S |
| GazeDock (gaze menu throughput, 4 to 8 items) | (not opened) | relayed by PalmGazer | S |
| Cockburn, Gutwin, Greenberg, CHI 2007 (delays too fast for novices, too slow for experts) | (not opened) | relayed by Bailly et al. 2011 | S |
| Shedroff, Noessel, Make It So: Interaction Design Lessons from Science Fiction, Rosenfeld Media 2012, chapter 5, excerpted as "What Sci-Fi Tells Interaction Designers About Gestural Interfaces", Smashing Magazine, March 2013 | https://www.smashingmagazine.com/2013/03/sci-fi-interaction-designers-gestural-interfaces/ | the excerpt (the book not read) | P (excerpt), S (book) |
| Norman, Natural user interfaces are not natural, ACM Interactions 17(3), 2010 | https://jnd.org/natural-user-interfaces-are-not-natural/ | whole essay | P |
| Blender Foundation, Blender 5.3 Manual: Menus (Pie Menus); Preferences: Interface (Pie Menus) | https://docs.blender.org/manual/en/latest/interface/controls/buttons/menus.html ; https://docs.blender.org/manual/en/latest/editors/preferences/interface.html | the pie sections | P |
| Autodesk, Maya 2022 Basics: Marking Menus | https://help.autodesk.com/cloudhelp/2022/ENU/Maya-Basics/files/GUID-8BA1A3AA-4C44-4779-8B22-0AAE3627E8EB.htm | whole page (selection behaviour) | P |
| Autodesk, Maya 2013 User Guide: Marking Menu Editor | https://download.autodesk.com/global/docs/maya2013/en_us/files/GUID-B31BB0AC-E43F-47CC-872E-7BDF1DCDD77E.htm | whole page | P |
| Autodesk, Mudbox help: Rearrange marking menu items | https://help.autodesk.com/cloudhelp/ENU/Mudbox/files/GUID-E7785A2F-87F6-4EA4-9D18-4552C1097EE7.htm | whole page | P |
| Autodesk, Inventor 2020 help: About Marking Menus | https://help.autodesk.com/cloudhelp/2020/ENU/Inventor-Help/files/GUID-4B081B74-45EA-451E-84BE-9FFE0E2ACAE3.htm | whole page | P |
| Autodesk, Fusion API reference: RadialMarkingMenu Object | https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/core_RadialMarkingMenu.htm | whole page | P |
| Icosa Foundation, Open Brush user guide: Painting with Open Brush (modified 2026-12-12); repository Apache-2.0, HEAD bab2f72 | https://docs.openbrush.app/user-guide/painting-with-open-brush ; https://github.com/icosa-foundation/open-brush | the guide; LICENSE | P |
| Gravity Sketch help centre: Quick Access Menu; Controller Layout | https://help.gravitysketch.com/hc/en-us/articles/22600460586141-quick-access-menu ; https://help.gravitysketch.com/hc/en-us/articles/9380640515485-Controllers-Layout | both pages | P |
| ShapesXR, Learn ShapesXR: Tools and Toolbar; Settings | https://learn.shapesxr.com/objects-creation/tools-and-toolbar.md ; https://learn.shapesxr.com/basics/settings.md | both pages | P |
| Trimble, SketchUp Help: Customizing SketchUp for iPad | https://help.sketchup.com/en/sketchup-ipad/customizing-sketchup-ipad | whole page | P |
| Blender source (GPL-2.0-or-later), commit fd544825489ae00bc60451a5adcd85de71648eef (2026-12-23) | https://github.com/blender/blender (mirror of projects.blender.org) | `interface_intern.hh`, `interface.cc`, `interface_layout.cc`, `regions/interface_region_menu_pie.cc`, `rna_userdef.cc`, `blenloader/intern/versioning_userdef.cc` | P, code |
| Saidi, Dubois, Serrano, HoloBar: rapid command execution for head-worn AR exploiting around the field-of-view interaction, CHI 2021 | https://www.irit.fr/~Marcos.Serrano/pubs/2021-CHI-HoloBar.pdf | abstract and study 1 | P (set aside) |
