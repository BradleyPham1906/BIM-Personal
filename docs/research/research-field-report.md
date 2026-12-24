# Research: field reports with a live model (V363)

The owner, 2026-12-10: field reports, used on an iPad, with a live and interactive model and FEM view, pins, and
communication with teammates. Second of three phases chosen then (after V362, the hand; before the hand tool ring).
The owner, 2026-12-14: "go ahead". Research started 2026-12-14 by Claude, per `research-protocol.md`.

Readers' notes, in `research-field-report/`: `practice.md` (field reporting practice, BCF, the bridge inspector's
needs), `inventory.md` (what the app and its sister apps already have), `teammates.md` (exchange between teammates
without a server of our own), `live-model.md` (the model and FEM results on an iPad). The independent check:
`second-reader.md`. Experiments: `docs/research/experiments/field-report/`.

## 1. Abstract

A field report for this app is best built as the app's own record, kept in the project, with items pinned to model
elements and exchanged with teammates as a BCF 2.1 file sent through the iPad's share sheet. Nothing in the app does
this today: BimCraft's BCF issues exist but live in memory and are lost each time the host reloads its frame, and they
hold no pin; MarkupCraft's daily log is pinned to 2D sheets. BCF has no pin element (2.1 and 3.0), but its own
documentation says a line whose start and end are the same is a point, so a pin is that line with the element as the
viewpoint's selection. The app must write that BCF itself: BimCraft's writer carries no lines, assignee, due date,
labels or documents, and it writes three.js's vertical camera angle where BCF 2.1 wants the horizontal one. Teammates
can exchange files with no server and no account (Web Share with files is in WebKit for iPadOS); every live option
needs a server, a key or both people present. BimCraft's frame solve is fast enough to re-run on site for first-order
analysis (8 to 20 ms for a three-span girder or a five-storey frame, in two runs here) but not for second order (2.6
to 4.2 s, and on the main thread); the limit for a re-solve on site must come from a measurement on the owner's iPad.
No practice source shows FEM results used in field inspection; the defensible uses are which members are in tension,
utilisation hot spots and the structural review that a condition state 4 finding calls for. The daily report's core
(about ten sections) is stable across five sources; on DOT work the official report is a pay record in the agency's
own system, which the app should feed, not replace. Eleven decisions for the owner are in part 11.

## 2. The question and the hypotheses, written before the findings

**Question.** What is the smallest field-report feature that lets a person on site, with an iPad, record what they see
against the live model (pins on elements, photos, notes, the structure's results beside them) and get it to their
teammates, within the owner's standing choices (free and keyless, offline first, vetted libraries only, the app's
code in ES5)?

- **H1** BimCraft's vendored edition already has most of the issue record and BCF; the field report should reuse it
  through the host, not add a second issue store. Falsified if its issues cannot be reached from the host or cannot hold
  photos and a pin.
- **H2** BCF (buildingSMART) can carry a field report's items, pins included, so teammates' other tools can read them.
  Falsified if BCF has no way to hold a 3D pin point that common tools read.
- **H3** Teammates can exchange reports with no server of ours: a file through the iPad's share sheet. Falsified if
  iPadOS Safari cannot share a file from a web page.
- **H4** A live re-solve of a frame on site is fast enough on an iPad (under 1 s for a bridge span or a small
  building's frame). Falsified if BimCraft's solve, measured here and scaled, takes longer.
- **H5** A pin tied to an element id and a local offset survives a model change; a pin stored only as a world point
  does not. Falsified if the element ids are not stable across a re-send of the model.
- **H6** A field team needs fewer fields than the issue trackers offer: a short daily report (weather, crew, work,
  delays, safety, photos) and items on elements. Falsified if practice sources show a required set much larger.

Outcomes (each from the readers' notes; the second reader's check is in 3.1):

- **H1 partly holds.** BimCraft's issues and BCF are reachable from the host (same-origin frame; `bcf.js` writes BCF
  2.1 with a camera, GlobalId selection and a snapshot), but its issue list is in memory only (`ST.issues = []`) and the
  host reloads the frame on every re-send, so open issues are lost; there is no pin point. Its writer is no fit either
  (second reader, 3.1): it carries no lines, assignee, due date, labels or documents, and it writes three.js's vertical
  camera angle as 2.1's horizontal `FieldOfView` and reads it back unconverted (`bcf.js:175,232`,
  `bcf-issues-ui.js:43,72`). So: the host writes and reads BCF itself, beside its own zip writer; BimCraft's store and
  writer are not used (`inventory.md` 1.1, 1.8, 1.9).
- **H2 partly holds.** BCF 2.1 and 3.0 carry the field item's core (title, type, status, priority, labels, one
  assignee, due date, stage, comments, viewpoints, documents) but no pin element. The standard's own documentation
  (2.1 and 3.0) says a line with the same start and end points is a point and may be shown as one (P; the second
  reader corrected the readers' U); whether other tools draw it as a pin is still unknown. The next BCF-API version
  (its `master` branch) adds `markers`. CivilCraft already writes its pin that way (`navis/bcf.js:92`).
- **H3 holds on the evidence, not yet on a device.** WebKit has shared files from a web page on iOS and iPadOS since
  2021, with no file-type list; the share sheet gets the name and bytes (so the extension matters) and must open within
  5 s of the tap (`teammates.md` 4.1). Untested on the owner's iPad.
- **H4 holds for first order, fails for second order.** First order, in two runs on this container (the second 1.4 to
  2.5 times slower): 7.4 to 11.2 ms (three-span girder), 7.7 to 19.5 ms (five-storey 3x3 frame), 127 to 213 ms (ten
  storeys), 593 to 1096 ms (twenty storeys); second order on the five-storey frame 2.58 to 4.19 s, on the main thread
  (`live-model.md` 6.1; `second-reader.md` X1). An older iPad may be slower again (U), so the limit for a re-solve on
  site is set from a measurement on the owner's iPad.
- **H5 holds, measured in the build (2026-12-24), with one limit.** Practice stores a pin as point, element, camera
  and model version (Autodesk, Procore, BIMcollab; `practice.md` 3.2), and the host's elements carry their IFC
  GlobalId. The fixture frame (`tests/fixtures/ifc/v363_frame.ifc`, 13 members) sent to BIM and brought back with no
  edit kept 13 of 13 GlobalIds and the host's 13 object ids (`h5-globalids.mjs`); edited in BimCraft's own IFC editor
  (a rename, a delete, the analysis settings written again), saved and reopened, it kept 12 of 12 GlobalIds (all but
  the deleted member) and every express id (`h5-editor.mjs`). The limit: BimCraft's Move takes only its own walls,
  floors, columns, stairs and items ("Pick what to move first." on the fixture's I-section members), so a moved member
  was not tried. In the browser check, a pin on Beam B1 came back on the same point of B1 in a teammate's copy.
- **H6 holds, with counter-evidence for public works.** About ten sections, the same across AIA, Procore and three
  DOTs (date, timed weather, crews, equipment, work and where, delays, safety, visitors and inspections, photos,
  signature). A DOT inspector's report is also a pay record (pay item, quantity, location by station) kept in the
  agency's own system (`practice.md` 4).

## 3. Method

Four readers in parallel, each on one topic, each following the protocol (P/S/U levels, three or more sources per
topic, a search for counter-evidence, a confidence per finding): practice and the standard (`practice.md`), what the
app has (`inventory.md`, from the code), teammates without a server (`teammates.md`), the live model on an iPad
(`live-model.md`). Experiments, run here (`docs/research/experiments/field-report/`): the frame solve timed on BimCraft
0.13's own solver in Node; the result colours under simulated deuteranopia; two copies of a report merged offline with
Yjs, Automerge and a plain merge; the size of a BCF zip; a WebRTC offer's size. Then an independent second reader
re-checked every fact the code will use (3.1). One source was reduced to a pointer: PennDOT's daily-report app guide is
served publicly but marked "Confidential", so the notes record nothing of its content.

### 3.1 The second reader's result

`research-field-report/second-reader.md`: every fact the code will rely on, re-read in its primary source on
2026-12-24 (the session was paused from 2026-12-14), and all five experiments re-run. Confirmed: BCF's topic fields,
one assignee, the 2.1 and 3.0 camera angles (2.1 horizontal, 45 to 60 degrees by its schema; 3.0 vertical), no pin
element; BCF-API `markers` on `master`; the app's code facts; Web Share with files in WebKit with no file-type list and
the 5-second window; the 7-day deletion and the Home Screen exemption; no WebXR, WebGL2 since 15, WebGPU since 26;
RFC 6068; the SNBI's condition states and NSTM; OpenProject's CORS. The merge, colour and BCF-size experiments gave the
same output. Corrections, all carried below:

1. A BCF point is a line whose start and end are the same, as the standard itself says (P, not U); no short stub.
2. BimCraft's BCF writer mislabels the camera angle (vertical written as 2.1's horizontal) and reads it back
   unconverted; the host converts: horizontal = 2 atan(tan(vertical / 2) x aspect).
3. BimCraft's writer carries no lines, assignee, due date, labels or documents: the host writes its own BCF.
4. BCF 2.1 snapshots are PNG only, one named `snapshot.png`; a JPEG site photo goes in as a document.
5. The BCF-API's `markers` are on its `master` branch; that this is "4.0" is an inference (S).
6. V224's photo limit is a check on reading back a stored record (a data URL under 400,000 characters, about 293 kB of
   JPEG); capture only scales to 640 px, JPEG 0.7; a larger photo is dropped on reload without a word.
7. The frame timings are one machine's: the re-run was 1.4 to 2.5 times slower (numbers in H4 and part 6).
8. A Home Screen web app's storage is kept apart from Safari's: reports saved in a Safari tab do not appear in the Home
   Screen app; the 7-day count is days of Safari use, not calendar days.
9. The iOS canvas limit of 8192 x 8192 is in device pixels, about 4096 x 4096 CSS pixels on a 2x iPad.
10. SNBI Table 20 (N, 9 to 0) covers B.C.01 to B.C.07; B.C.08 to B.C.11 (joints, channel, channel protection, scour)
    have their own lists on the same scale; the NSTM inspection condition is B.C.14.
11. Pins are keyed by `bim.guid` (the host object's id changes on each load, `bim-model.js:143`); the workflow already
    uses the kind name `issues` (issued sets, `wf-store.js:26`), so field-report items need another name.

## 4. Findings, by topic

### 4.1 What exists (inventory.md)

- BimCraft 0.13 (vendored): BCF 2.1 read and write with camera, GlobalId selection and a PNG snapshot (but the camera
  angle mislabelled, and no lines, assignee, due date, labels or documents); issues in memory only; frame results
  drawn in its own viewer (deflected shape, My, Mz, N, Vz, Vy, T, utilisation), touch already handled there; the host
  reaches it only by same-origin calls and test hooks, no `postMessage`.
- MarkupCraft: RFIs, submittals and daily logs (weather, crew, replies), pinned on 2D sheets, attachments by name only.
- CivilCraft: writes its pin into BCF as a viewpoint line whose start and end are the same point.
- The app: GlobalId on every IFC element in its own view (`bim.guid`; the object's own id changes on each load); the
  annotation overlay's world-anchored markers; V224's field panel (camera input, photos scaled to 640 px, JPEG 0.7; a
  stored photo over 400,000 characters of data URL is dropped on reload without a word); V350's workflow (local only,
  `mailto:` and `tel:`); V216's GitHub sync (opt-in, token per session); its own zip writer and download helper. A
  `.bcf` opened in the app goes to Markup only.
- A bug that matters here: workflow ids come from a per-project counter (`w1`, `w2`), so two iPads would make the same
  ids for different items; field-report records need random ids, and a kind name other than `issues`, which the
  workflow already uses for issued sets.

### 4.2 Practice and the standard (practice.md)

- BCF fields above; 2.1's camera field of view is horizontal (45 to 60 degrees by its schema) and 3.0's vertical, so
  a reader converts; write 2.1, read both. 2.1 snapshots are PNG only, one named `snapshot.png`; a JPEG photo goes in as
  a document. BCF's server API needs a server with OAuth 2.0; BCF files need none.
- Every tool shares one status cycle: raised, answered by the assignee, closed or sent back by the person who raised it;
  pins coloured by status.
- Bridges: the FHWA SNBI (2022) records element number, parent, total quantity and quantity in condition states 1 to 4,
  component ratings 0 to 9 (Table 20 for deck, superstructure, substructure, culvert, railings, transitions and
  bearings; joints, channel, channel protection and scour on their own lists of the same scale), inspection types and
  load rating factors; "nonredundant steel tension member" has its own inspection type and its own condition item
  (B.C.14). AASHTO's element manual (read through Caltrans's copy, S) gives a defect table per element; condition
  state 4 usually calls for a structural review.
- Where field apps fail: unsent offline work lost, no merge of two offline edits, pins that do not follow model
  versions, too many required fields, weak signal on site, and the cost of building a bridge model (30 to 40 hours each,
  Iowa).

### 4.3 Teammates (teammates.md)

- A file through the share sheet reaches AirDrop, Mail, Messages, Files and chat apps; download is the fallback.
  `mailto:` cannot attach a file (RFC 6068).
- WebRTC needs signalling; there is no dependable free, keyless public signalling, and without a relay about 10 to 22
  percent of connections fail (S). QR signalling fits in size (an offer is 587 bytes) but needs both people present.
- Offline merge, measured: Yjs (MIT, 29 KB gzip), Automerge (MIT, 1.1 MB gzip) and a plain merge by random ids all
  converged; on the same field Yjs silently picked one value, Automerge kept both, the plain merge kept the later edit
  and listed the conflict.
- A team's own BCF server (OpenProject) cannot be called from GitHub Pages: its CORS covers `/api/v3` and `/oauth`, not
  the BCF path. Safari has no File System Access pickers; GitHub as a store needs a token.
- Size: 20 items with 1024 x 768 snapshots, 0.80 MiB; with a site photo each, 4.41 MiB; full-size photos would make
  40 to 100 MB (estimate), so photos are scaled to 2048 px.
- Safari deletes a site's stored data after 7 days of Safari use (not calendar days) without a visit; Home Screen web
  apps are exempt, but their storage is kept apart from Safari's, so a report saved in a Safari tab does not appear in
  the Home Screen app.

### 4.4 The live model on an iPad (live-model.md)

- iPadOS Safari: WebGL2 since 15, WebGPU since 26, no WebXR (no `immersive-ar`), pointer events since 13 with Apple
  Pencil as `pointerType 'pen'`; device orientation needs a permission call. Canvas limit: 8192 x 8192 device pixels
  in current WebKit for iOS, about 4096 x 4096 CSS pixels on a 2x iPad (the older 4096 x 4096 device-pixel limit is iOS
  17 and older; its iOS 18 change is S); at most 16 WebGL contexts.
- Memory: keep a field session under about 1 GB (U).
- Gestures, the same in every viewer read: one finger orbits, two pan, pinch zooms; the Pencil is free to place pins.
- Colour: under simulated deuteranopia the difference between a member at 0.5 and one at 1.05 utilisation falls from
  121.8 to 30.7 (CIEDE-type units); so results show numbers and a separate mark above 1.0, not colour alone.
- No tool read stores a pin relative to an element; xeokit and That Open store world points.
- No published triangle or draw-call budget for an iPad at 60 fps; it must be measured on the owner's iPad.

## 5. The alternatives compared

Criteria, stated first: works offline on an iPad; survives BimCraft's reloads; pins follow the element; a teammate
with another tool can read it; within the owner's standing choices (free, keyless, no server of ours, ES5, vetted
libraries); reuses what exists.

| Option | Offline | Survives reloads | Pin on element | Others can read | Standing choices | Reuse | Verdict |
|---|---|---|---|---|---|---|---|
| A. BimCraft's issues as the store | yes | **no** (memory only) | no | BCF 2.1 (camera angle mislabelled) | yes | high | Rejected, store and writer |
| B. MarkupCraft's daily log | yes | yes (in the PDF) | **no** (2D sheet) | its BCF in sheet space | yes | high | Rejected for the model; linked from the report |
| C. The app's own field report, saved with the project, items as BCF 2.1 topics with a JSON sidecar, sent as a file | yes | yes | yes (GlobalId, offset, world point, camera, model version) | BCF 2.1 | yes | medium (zip writer, overlay markers, V224's camera input) | **Recommended** |
| D. A team server (OpenProject BCF, or a hosted tracker) | no | yes | its own | yes | **no** (server, account, CORS blocked) | low | Later and opt-in, if ever |
| E. Live peer-to-peer (WebRTC) | no | yes | ours | no | **no** dependable keyless signalling | low | Rejected |

What would change it: a team that must see each other's pins live (D, with a server the owner accepts); BimCraft
adding a persistent, pinned issue store upstream (then A, through the upstream watch).

## 6. The experiments

All in `docs/research/experiments/field-report/`, each with its output beside it:

- `frame-solve-timing.mjs`: BimCraft 0.13's `solveFrame` loaded unchanged in Node, median of runs, all cases and
  combinations: 7.4 ms, 7.7 ms, 127 ms, 593 ms (first order); 2.58 s (second order, five storeys); a re-solve of one
  edited case 5.4 ms; drawing the results another 20 to 260 ms. The second reader's re-run of the same models (same
  degrees of freedom): 11.2, 19.5, 213 and 1096 ms; second order 4.19 s (best 3.60 s); one case 8.4 ms.
- `ramp-cvd.mjs`: BimCraft's utilisation and diagram colours under simulated deuteranopia (numbers in 4.4); the
  re-run was identical, and its matrix is Machado et al. 2009 at full severity, as in colorspacious's source.
- `teammates-merge.mjs`: two copies edited offline, one file each way, merged with Yjs, Automerge and a plain merge;
  the re-run was identical line for line.
- `teammates-bcf-size.cjs`: BCF 2.1 zip of 20 topics with and without a photo each; the re-run matched to a few bytes
  (random GUIDs). Its images come from Chromium's encoders, standing in for Safari's.
- `teammates-browser.cjs`: a WebRTC offer's size, and what headless Chromium reports for `navigator.share` (not Safari).
- Run in the build (2026-12-24): `frame-ifc.mjs` writes `tests/fixtures/ifc/v363_frame.ifc` (a 2 by 1 bay steel frame,
  W12X35 columns, W16X31 beams, with analysis settings: dead and live cases, a strength and a service combination,
  AISC 360-16); `frame-chain.mjs` runs BimCraft's own chain on it headless (IFC engine, frame reader, solver, member
  checks): 13 members solved in 8.8 ms and checked in 31.6 ms, Beam B1's largest moment 54.4 kNm and utilisation
  0.608, a site load re-solved in 3.8 ms. The build's worker runs the same chain: 0.2 to 0.3 s in the browser,
  loading included. `h5-globalids.mjs` (the browser) and `h5-editor.mjs` (Node, BimCraft's editor): H5, part 2.

## 7. Edges

- A pin on an element that is later deleted: kept at its world point, marked "element gone".
- A pin placed before a model change: kept on the element by GlobalId and offset; the model version it was placed on is
  shown, as Autodesk does.
- Two teammates change the same field offline: the later edit wins and the other value is listed for the person.
- A report too large for the share sheet's channel: photos are already scaled; download stays available.
- An iPad with Safari's 7-day deletion pending: the app suggests the Home Screen and asks for persistent storage, and
  shows unsent reports plainly.
- Second order on site: run only on request, in a worker, with a progress bar and the warning that it is a site edit,
  not a checked design.
- A camera whose horizontal angle falls outside BCF 2.1's 45 to 60 degrees: a wide iPad view can exceed 60 (vertical
  45 degrees at an aspect of 1.44 gives about 61.6); the 2.1 file gets the angle kept within the range, and the exact
  camera goes in the sidecar for this app to restore.
- A BCF 2.1 file from BimCraft opened here: its angle is vertical, mislabelled; read by the standard it opens a little
  narrower than it was saved. The snapshot still shows the view as it was.
- An inspector who starts in a Safari tab and later adds the app to the Home Screen: the tab's reports do not move with
  it (the two stores are kept apart); the app says so and offers to send or export them first.
- A photo larger than V224's limit: V224 drops it on reload without a word; the report keeps its photos itself, scaled,
  and says when one cannot be kept.

## 8. What the app already has

See 4.1. The pieces the build joins: the app's zip writer and download helper; its own 3D view's camera, for each
viewpoint; the annotation overlay's world-anchored markers; the GlobalId on each element (`bim.guid`); V224's camera
input; V350's workflow panel and `mailto:` summary; the project file's envelope. BimCraft's BCF writer is not used
(3.1); CivilCraft's pin encoding is the model for ours.

## 9. Risks and threats to validity

- Nothing was run on an iPad. The timings, the share sheet and the storage rules are from this container, WebKit's
  source and its blog; the owner's iPad must confirm them.
- BimCraft is vendored and not edited: the host relies on its functions and test hooks (`window.bimcraftAnalysis`
  for the structural view), which an upstream update can change; the upstream watch must cover them. BimCraft's BCF
  camera angle is a fault in BimCraft itself, to be reported upstream, not patched here.
- H5 was measured on one fixture: a member moved in BimCraft was not tried (its Move does not take I-section members),
  nor a model edited in another tool and brought in again.
- Practice sources for field apps are vendors' help pages; several refused (Fieldwire, Dalux's 3D task fields).
- Whether other BCF tools draw a line whose start and end are the same as a pin is unknown; the standard says it
  "may" be shown as a point, not that it must.
- The frame timings varied 1.4 to 2.5 times between two runs on the same container, so a single machine's numbers are
  only a guide.

## 10. What is still open (U), and why

- The iPad's own numbers: solve speed, drawing budget, memory.
- Whether BIMcollab, Solibri or Trimble draw a BCF line whose start and end are the same as a point.
- WebKit's older limit on the total memory of all canvases was not looked for in its current source.
- PennDOT Publication 2's daily report chapter and its bridge inspection publications (not read; the owner may have
  copies). The current edition of AASHTO's element manual (sold).
- Whether the owner needs structural results on site, and for what (practice shows none).

## 11. The owner's decisions

1. **D1 Teammates:** may a field report leave the iPad as a file the person sends through the share sheet (AirDrop,
   Mail, Messages, Files, a chat app), with download as the fallback? Nothing is sent by itself and there is no server
   of ours. This narrows V350's D5 ("local only") for field reports. *Recommended: yes.*
2. **D2 The file:** BCF 2.1 zip with our JSON sidecar (the pins, the daily report's fields, the exact camera),
   readable by other BIM tools, or the whole project file? The app writes the BCF itself, since BimCraft's writer cannot
   carry a pin or an assignee and mislabels the camera angle: the angle converted to 2.1's horizontal one, snapshots as
   PNG, site photos as documents; it reads 2.1 and 3.0. *Recommended: BCF 2.1 with the sidecar.*
3. **D3 Merging a teammate's report:** a plain merge by random ids, the later edit winning and the conflict listed for
   the person (no library), or Yjs (MIT, 29 KB, conflicts resolved silently)? *Recommended: the plain merge.*
4. **D4 A team server:** rule it out, or keep it as a later, opt-in phase (it needs a server, accounts and CORS on the
   team's side)? *Recommended: a later, opt-in phase, not V363.*
5. **D5 Where the report lives:** the app's own record, saved in the project and in this browser, not BimCraft's issue
   list (lost on each reload). *Recommended.*
6. **D6 Pins:** tied to the element by its IFC GlobalId (`bim.guid`, which survives a reload where the object's own id
   does not), with the offset, the world point as a fallback, the camera and the model version; written into BCF as
   the selected element plus a line whose start and end are the pin, which the standard defines as a point.
   *Recommended.*
7. **D7 The structural view on site:** the stored results, plus a first-order re-solve in a worker when a load or
   support is changed on site (marked "site edit, not checked"); second order only on request, with a progress bar.
   The member's results open from its pin or from a condition state 4 entry. How large a frame may re-solve at once is
   set from a measurement on your iPad. *Recommended.*
8. **D8 Results colours:** keep BimCraft's colours in its own view and add the numbers and a separate mark above 1.0
   (cheap), or recolour with a lightness-ordered scale in the host (more work)? *Recommended: the numbers and the mark.*
9. **D9 The daily report:** the short core everyone uses (date, author, weather with timed temperatures, crews,
   equipment, work and where, delays, safety, visitors and inspections, photos, signature), location by pin and by
   station and offset; for bridges, pick lists of SNBI element numbers and condition states 1 to 4; exported for the
   agency's own system (PennDOT's), not replacing it. *Recommended.*
10. **D10 Photos:** scaled to 2048 px on the longest side (20 items with a photo each then stay a few megabytes), or
    the originals (an estimated 40 to 100 MB a report)? *Recommended: 2048 px.*
11. **D11 The iPad itself:** the app suggests adding it to the Home Screen before the first report and asks for
    persistent storage, so unsent reports survive Safari's 7-day rule (a Safari tab's reports do not move to the Home
    Screen app, so it offers to send or export them first); no camera overlay (augmented reality) in V363, since iPad
    Safari has no WebXR. *Recommended.*

Answers: the owner, 2026-12-24, "As recommended": D1 to D11 all as recommended, and the phase built by Claude
(`docs/work-orders/v363/`).

## 12. References

Each reader's note lists its sources in full: what each is, its URL or file:line, what was read, the date and the
level. The ones the build relies on: buildingSMART BCF-XML 2.1 and 3.0 schemas (GitHub, P); RFC 6068 (P); WebKit's
source for Web Share and storage, and the WebKit blog (P); MDN browser compatibility data (P); FHWA SNBI,
FHWA-HIF-22-017 (P); OpenProject's source (P); BimCraft 0.13, MarkupCraft and CivilCraft as vendored here (P,
file:line in `inventory.md`). The second reader's own reading, with line numbers, is in `second-reader.md`: BCF-XML's
2.1 and 3.0 READMEs ("Lines", the camera angle, snapshots) and `visinfo.xsd`; BCF-API `master` and `release_3_0`;
WebKit's `Navigator.cpp`, `ShareDataReader.cpp`, `LocalDOMWindow.cpp`, `CanvasBase.cpp` and
`UnifiedWebPreferences.yaml`; the WebKit tracking-prevention page and blog posts 10218 and 16993; MDN's
browser-compat-data JSON; colorspacious's `cvd.py`; OpenProject's `rack-cors.rb` and BIM module routes (all read
2026-12-24, P).
