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
hold no pin; MarkupCraft's daily log is pinned to 2D sheets. BCF has no pin element (2.1 and 3.0); the native point is
a zero-length line, with the element as the viewpoint's selection. Teammates can exchange files with no server and no
account (Web Share with files is in WebKit for iPadOS); every live option needs a server, a key or both people present.
BimCraft's frame solve is fast enough to re-run on site for first-order analysis (8 ms for a three-span girder or a
five-storey frame, measured here) but not for second order (2.6 s, and on the main thread). No practice source shows
FEM results used in field inspection; the defensible uses are which members are in tension, utilisation hot spots and
the structural review that a condition state 4 finding calls for. The daily report's core (about ten sections) is
stable across five sources; on DOT work the official report is a pay record in the agency's own system, which the app
should feed, not replace. Eleven decisions for the owner are in part 11.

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
  host reloads the frame on every re-send, so open issues are lost; there is no pin point. So: reuse its BCF writing
  and viewpoint capture, not its store (`inventory.md` 1.1, 1.8, 1.9).
- **H2 partly holds.** BCF 2.1 and 3.0 carry the field item's core (title, type, status, priority, labels, one
  assignee, due date, stage, comments, viewpoints, documents) but no pin; a zero-length line is the only native point
  and no source says other tools draw it as a pin; BCF 4.0's API adds `markers` (unreleased). CivilCraft already writes
  its pin as a line (`practice.md` 2.4; `inventory.md`).
- **H3 holds on the evidence, not yet on a device.** WebKit has shared files from a web page on iOS and iPadOS since
  2021, with no file-type list; the share sheet gets the name and bytes (so the extension matters) and must open within
  5 s of the tap (`teammates.md` 4.1). Untested on the owner's iPad.
- **H4 holds for first order, fails for second order.** First order: 7.4 ms (three-span girder), 7.7 ms (five-storey
  3x3 frame), 127 ms (ten storeys), 593 ms (twenty storeys) on one 2.3 GHz Xeon thread; second order on the five-storey
  frame 2.58 s, on the main thread (`live-model.md` 6.1). An older iPad may be up to about 2x slower (U).
- **H5 not yet tested.** Practice stores a pin as point, element, camera and model version (Autodesk, Procore,
  BIMcollab; `practice.md` 3.2), and the host's elements carry their IFC GlobalId; whether BimCraft keeps GlobalIds
  through its own edits and Save as IFC was not traced (`inventory.md` 6). To be measured in the build's first task.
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

(To be recorded when the check is complete.)

## 4. Findings, by topic

### 4.1 What exists (inventory.md)

- BimCraft 0.13 (vendored): BCF 2.1 read and write with camera, GlobalId selection and a PNG snapshot; issues in
  memory only; frame results drawn in its own viewer (deflected shape, My, Mz, N, Vz, Vy, T, utilisation), touch
  already handled there; the host reaches it only by same-origin calls and test hooks, no `postMessage`.
- MarkupCraft: RFIs, submittals and daily logs (weather, crew, replies), pinned on 2D sheets, attachments by name only.
- CivilCraft: writes its pin into BCF as a viewpoint line.
- The app: GlobalId on every IFC element in its own view; the annotation overlay's world-anchored markers; V224's field
  panel (camera input, photos scaled to 640 px JPEG under 400 kB); V350's workflow (local only, `mailto:` and `tel:`);
  V216's GitHub sync (opt-in, token per session); its own zip writer and download helper. A `.bcf` opened in the app goes
  to Markup only.
- A bug that matters here: workflow ids come from a per-project counter (`w1`, `w2`), so two iPads would make the same
  ids for different items; field-report records need random ids.

### 4.2 Practice and the standard (practice.md)

- BCF fields above; 2.1's camera field of view is horizontal and 3.0's vertical, so a reader converts; write 2.1, read
  both. BCF's server API needs a server with OAuth 2.0; BCF files need none.
- Every tool shares one status cycle: raised, answered by the assignee, closed or sent back by the person who raised it;
  pins coloured by status.
- Bridges: the FHWA SNBI (2022) records element number, parent, total quantity and quantity in condition states 1 to 4,
  component ratings 0 to 9, inspection types and load rating factors; "nonredundant steel tension member" has its own
  inspection type. AASHTO's element manual (read through Caltrans's copy, S) gives a defect table per element; condition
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
- Safari deletes a site's stored data after 7 days of Safari use without a visit; Home Screen web apps are exempt.

### 4.4 The live model on an iPad (live-model.md)

- iPadOS Safari: WebGL2 since 15, WebGPU since 26, no WebXR (no `immersive-ar`), pointer events since 13 with Apple
  Pencil as `pointerType 'pen'`; device orientation needs a permission call. Canvas limit: 8192 x 8192 in current WebKit
  for iOS (the 4096 x 4096 limit is iOS 17 and older); at most 16 WebGL contexts.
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
| A. BimCraft's issues as the store | yes | **no** (memory only) | no | BCF 2.1 | yes | high | Rejected as the store; its BCF writer and viewpoint capture reused |
| B. MarkupCraft's daily log | yes | yes (in the PDF) | **no** (2D sheet) | its BCF in sheet space | yes | high | Rejected for the model; linked from the report |
| C. The app's own field report, saved with the project, items as BCF 2.1 topics with a JSON sidecar, sent as a file | yes | yes | yes (GlobalId, offset, world point, camera, model version) | BCF 2.1 | yes | medium (zip writer, BimCraft's BCF, overlay markers, V224's photos) | **Recommended** |
| D. A team server (OpenProject BCF, or a hosted tracker) | no | yes | its own | yes | **no** (server, account, CORS blocked) | low | Later and opt-in, if ever |
| E. Live peer-to-peer (WebRTC) | no | yes | ours | no | **no** dependable keyless signalling | low | Rejected |

What would change it: a team that must see each other's pins live (D, with a server the owner accepts); BimCraft
adding a persistent, pinned issue store upstream (then A, through the upstream watch).

## 6. The experiments

All in `docs/research/experiments/field-report/`, each with its output beside it:

- `frame-solve-timing.mjs`: BimCraft 0.13's `solveFrame` loaded unchanged in Node, median of runs, all cases and
  combinations: 7.4 ms, 7.7 ms, 127 ms, 593 ms (first order); 2.58 s (second order, five storeys); a re-solve of one
  edited case 5.4 ms; drawing the results another 20 to 260 ms.
- `ramp-cvd.mjs`: BimCraft's utilisation and diagram colours under simulated deuteranopia (numbers in 4.4).
- `teammates-merge.mjs`: two copies edited offline, one file each way, merged with Yjs, Automerge and a plain merge.
- `teammates-bcf-size.cjs`: BCF 2.1 zip of 20 topics with and without a photo each.
- `teammates-browser.cjs`: a WebRTC offer's size, and what headless Chromium reports for `navigator.share` (not Safari).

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

## 8. What the app already has

See 4.1. The pieces the build joins: the app's zip writer and download helper; BimCraft's `writeBcf` and
`captureViewpoint`; the annotation overlay's world-anchored markers; the GlobalId on each element; V224's camera input
and photo scaling; V350's workflow panel and `mailto:` summary; the project file's envelope.

## 9. Risks and threats to validity

- Nothing was run on an iPad. The timings, the share sheet and the storage rules are from this container, WebKit's
  source and its blog; the owner's iPad must confirm them.
- BimCraft is vendored and not edited: the host relies on its functions and test hooks (`window.bimcraftIssues`,
  `window.bimcraftAnalysis`), which an upstream update can change; the upstream watch must cover them.
- Whether GlobalIds survive BimCraft's edits (H5) is untested.
- Practice sources for field apps are vendors' help pages; several refused (Fieldwire, Dalux's 3D task fields).
- Whether other BCF tools draw a zero-length line as a pin is unknown.

## 10. What is still open (U), and why

- The iPad's own numbers: solve speed, drawing budget, memory.
- Whether BIMcollab, Solibri or Trimble draw a zero-length BCF line as a point.
- PennDOT Publication 2's daily report chapter and its bridge inspection publications (not read; the owner may have
  copies). The current edition of AASHTO's element manual (sold).
- Whether the owner needs structural results on site, and for what (practice shows none).

## 11. The owner's decisions

1. **D1 Teammates:** may a field report leave the iPad as a file the person sends through the share sheet (AirDrop,
   Mail, Messages, Files, a chat app), with download as the fallback? Nothing is sent by itself and there is no server of
   ours. This narrows V350's D5 ("local only") for field reports. *Recommended: yes.*
2. **D2 The file:** BCF 2.1 zip with our JSON sidecar (the pins, the daily report's fields, the photos), readable by
   other BIM tools, or the whole project file? *Recommended: BCF 2.1 with the sidecar.*
3. **D3 Merging a teammate's report:** a plain merge by random ids, the later edit winning and the conflict listed for
   the person (no library), or Yjs (MIT, 29 KB, conflicts resolved silently)? *Recommended: the plain merge.*
4. **D4 A team server:** rule it out, or keep it as a later, opt-in phase (it needs a server, accounts and CORS on the
   team's side)? *Recommended: a later, opt-in phase, not V363.*
5. **D5 Where the report lives:** the app's own record, saved in the project and in this browser, not BimCraft's issue
   list (lost on each reload). *Recommended.*
6. **D6 Pins:** tied to the element (IFC GlobalId), with the offset, the world point as a fallback, the camera and the
   model version; written into BCF as the selected element plus a zero-length line at the point. *Recommended.*
7. **D7 The structural view on site:** the stored results, plus a first-order re-solve in a worker when a load or
   support is changed on site (marked "site edit, not checked"); second order only on request, with a progress bar.
   The member's results open from its pin or from a condition state 4 entry. *Recommended.*
8. **D8 Results colours:** keep BimCraft's colours in its own view and add the numbers and a separate mark above 1.0
   (cheap), or recolour with a lightness-ordered scale in the host (more work)? *Recommended: the numbers and the mark.*
9. **D9 The daily report:** the short core everyone uses (date, author, weather with timed temperatures, crews,
   equipment, work and where, delays, safety, visitors and inspections, photos, signature), location by pin and by
   station and offset; for bridges, pick lists of SNBI element numbers and condition states 1 to 4; exported for the
   agency's own system (PennDOT's), not replacing it. *Recommended.*
10. **D10 Photos:** scaled to 2048 px in the report, the original kept on the iPad? *Recommended: yes.*
11. **D11 The iPad itself:** the app suggests adding it to the Home Screen and asks for persistent storage, so unsent
    reports survive Safari's 7-day rule; no camera overlay (augmented reality) in V363, since iPad Safari has no WebXR.
    *Recommended.*

Answers: (to be recorded here when given)

## 12. References

Each reader's note lists its sources in full: what each is, its URL or file:line, what was read, the date and the
level. The ones the build relies on: buildingSMART BCF-XML 2.1 and 3.0 schemas (GitHub, P); RFC 6068 (P); WebKit's
source for Web Share and storage, and the WebKit blog (P); MDN browser compatibility data (P); FHWA SNBI, FHWA-HIF-22-017
(P); OpenProject's source (P); BimCraft 0.13, MarkupCraft and CivilCraft as vendored here (P, file:line in
`inventory.md`).
