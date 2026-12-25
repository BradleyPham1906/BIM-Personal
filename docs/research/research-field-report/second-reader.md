# V363 second reader: the field-report research re-checked

The independent check of `docs/research/research-protocol.md` part 9, for the four readers' notes in this folder
(`practice.md`, `inventory.md`, `teammates.md`, `live-model.md`) and their experiments in
`docs/research/experiments/field-report/`. Every fact the code will rely on was re-read in its primary source by this
reader, not from the notes' wording. The brief dated the check 2026-12-14; the session was paused and the sources were
read and the experiments re-run on 2026-12-24, which is the date given below. No reader's note or source was edited.

Levels: P primary (the standard, the schema, the source code, the vendor's own page); S dependable secondary, the gap
said; U unconfirmed. Results: **confirmed**, **corrected** (the right value given), **not confirmed** (left at the
readers' level or lowered to U).

## 1. BCF (buildingSMART/BCF-XML `release_2_1` and `release_3_0`, BCF-API `master` and `release_3_0`)

| # | Fact | Readers' claim | Result | Source (level, date) |
|---|---|---|---|---|
| B1 | No pin or marker element in BCF-XML | 2.1 and 3.0 schemas have no pin | **Confirmed.** No `pin` or `marker` in `markup.xsd` or `visinfo.xsd` of either branch (grep). | BCF-XML `Schemas/*.xsd` raw, both branches (P, 2026-12-24) |
| B2 | A Line with start equal to end as a point | practice.md 2.4: the zero-length line is a workaround; "using a zero-length line as a pin was not found in any source (U)"; live-model.md 4.4 proposes a line from the pin to pin plus a small normal | **Corrected.** The standard's own text says it: "Lines that have the same start and end points are to be considered points and may be displayed accordingly." It is in both the 2.1 and the 3.0 documentation. So start = end is the specified way to carry a point, P, not U; draw no short normal stub. CivilCraft 0.13 already writes and reads exactly that (`navis/bcf.js:92` writes StartPoint = EndPoint, `:38` reads it back, under VersionId 2.1). | BCF-XML `release_2_1/Documentation/README.md` "Lines" (line 268); `release_3_0/Documentation/README.md` "Lines" (line 453) (P, 2026-12-24); `runtime/civilcraft-app/0.13.0/.../civilcraft/0.13/navis/bcf.js:38,92` (P) |
| B3 | Topic fields | practice.md 2.2 table | **Confirmed** for 3.0: `TopicType`, `TopicStatus` `use="required"` (`markup.xsd` 3.0 lines 118-119), optional (no `use`) in 2.1 (`markup.xsd` 2.1 lines 95-96); `AssignedTo`, `DueDate`, `Labels`, `Stage`, `DocumentReferences`, `RelatedTopics`, `Comments`, `Viewpoints` optional. | both `markup.xsd` (P, 2026-12-24) |
| B4 | One AssignedTo | one user only | **Confirmed.** `AssignedTo` `minOccurs="0"` with no `maxOccurs` (one at most) in 3.0 (line 78) and 2.1 (line 72); 2.1 docs: "Recommended to be in email format". | both `markup.xsd`; 2.1 README line 127 (P) |
| B5 | FieldOfView 2.1 horizontal, 3.0 vertical | 2.1 horizontal, 45-60; 3.0 vertical, assume aspect 1.0 for old files | **Confirmed.** 2.1 README line 265: "`FieldOfView` represents the horizontal field of view", restricted to 45-60, and the 2.1 schema enforces it (`visinfo.xsd` 2.1 lines 92-97, minInclusive 45, maxInclusive 60). 3.0 README line 390: "The entire vertical field of view angle", 0 to 180 exclusive (`visinfo.xsd` 3.0 lines 103-108); line 379/391: "Assume 1.0 when reading previous BCF versions". | both READMEs and `visinfo.xsd` (P) |
| B6 | Snapshot | PNG or JPEG, longest side not over 1500 px | **Confirmed for 3.0** (README lines 56-58). **Addition:** 2.1 allows PNG only ("Filename of the snapshot(.png)", README line 185) and one snapshot must be named `snapshot.png` (line 54). A 2.1 writer must not put a JPEG site photo as a snapshot; send it as a document. | both READMEs (P) |
| B7 | Documents | 3.0 `documents.xml` plus `Documents/` named by GUID | **Confirmed** (3.0 README lines 31-38). In 2.1 a `DocumentReference` points by relative path, "recommended" folder `Documents` (2.1 README lines 41, 145-156). | both READMEs (P) |
| B8 | BCF-API `markers` on master | master has `markers` (one required `location` Point), not in `release_3_0`; master links SwaggerHub BCF/4.0 | **Confirmed** for markers: master README section 3.5.2.17 "A marker is a way to pinpoint a location in the 3D model", `location` mandatory, colour by topic status advised; 0 matches for "marker" in `release_3_0`. **Corrected** on the version: the master README's top link still reads SwaggerHub `BCF/3.0` (line 19) while the per-endpoint links read `4.0` (line 239 on). "Markers belong to BCF 4.0" is an inference (S), not stated. | BCF-API `master/README.md`, `release_3_0/README.md` (P, 2026-12-24) |
| B9 | BCF-XML #86, BCF-API #284 histories | as told in practice.md 2.4 | **Not re-checked** (no fact the code uses depends on them). Left at the readers' level. | |

## 2. The app's code and the vendored sister apps

`BC` = `runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/`; `E` = `src/js/engine/`.

| # | Fact | Readers' claim | Result | Source (level) |
|---|---|---|---|---|
| C1 | BimCraft's issues in memory only | `ST.issues = []` (`bimcraft.js:1130`); saved only as a downloaded `.bcf` | **Confirmed.** `BC/bimcraft.js:1130`; no `localStorage`/IndexedDB write of issues in `bimcraft.js` or `bcf-issues-ui.js` (only settings, author, clipboard, search sets). | P |
| C2 | The host reloads the frame on each send | `bimCraftAppSend` reloads (`bimcraft-app.js:119,181`); auto sync re-sends (`:255-260`) | **Confirmed.** `E/bim/bimcraft-app.js:119` `D.frame.src=url` in `bimCraftAppLoad`; `:181` `bimCraftAppSend` calls it after the handoff put; `:254-260` `bimCraftAppSync` calls `bimCraftAppSend` when the building's rev changed and BIM is clean. Open issues and solved results are lost. | P |
| C3 | `bcf.js` writes and reads BCF 2.1 | `writeBcf` `:199`, `readBcf` `:239`, version 2.1 | **Confirmed.** `BC/bcf.js:200` writes `VersionId="2.1"`; `readBcf` (`:239-275`) also reads 3.0's `Topic/Viewpoints/ViewPoint` (`:259`). **Addition (a defect the main note must carry):** BimCraft writes the three.js camera's `fov`, which is the **vertical** angle (default 45, `BC/viewer3d.js:80`), straight into the 2.1 `FieldOfView`, which 2.1 defines as **horizontal** (`bcf-issues-ui.js:43`, `xr-paint-ui.js:121`, `bcf.js:175`), and reads any `FieldOfView` back as vertical with no conversion and no aspect ratio (`bcf.js:232`, `bcf-issues-ui.js:72`). Views exchanged with other BCF 2.1 tools open at the wrong zoom; a vertical angle above 60 also fails the 2.1 schema. **Addition:** `bcf.js` writes and reads no `Lines`, `AssignedTo`, `DueDate`, `Labels` or `DocumentReferences` (grep: 0 matches), so the pin and the assignee need our own writer (CivilCraft's `navis/bcf.js` shows the Lines form). | P |
| C4 | GlobalId on the host's building elements | `bim.guid` = GlobalId (`bim-model.js:145`), read by `bimBldAttrs` (`:105`) | **Confirmed.** `E/bim/bim-model.js:109` returns `guid` from `L.GlobalId`; `:145` stores it as `bim.guid`. The host object's own `id` (`'a3d-'+Date.now()...`, `:143`) changes on every load: key pins by `bim.guid` only. | P |
| C5 | Workflow ids are a per-project counter | `bimWfId`: `'w'+w.seq` (`wf-store.js:32`); two iPads both make `w12` | **Confirmed.** `E/workflow/wf-store.js:9` `seq:1` in each new workflow; `:32` `bimWfId(w)` returns `'w'+w.seq` and increments; `:16` `bimWfClean` accepts only `/^w[0-9]+$/`. Two copies of one project edited apart produce the same ids for different items. **Addition:** the workflow already has a kind named `issues` (issued sets, with a `point` text field, `:26`): a field-report item must not reuse that name. | P |
| C6 | An existing zip writer | `bimZipStore` in `io/export-set.js` | **Confirmed.** `E/io/export-set.js:46` `bimCrc32`, `:58` `bimZipStore(files,when)` (stored entries). | P |
| C7 | An existing download helper | `bimTriggerDownload` (`annotation-pick.js:195`) | **Confirmed.** `E/annotation/annotation-pick.js:195-202` (Blob, object URL, `<a download>`), exported at `:230` and already imported by four other files. No `navigator.share` anywhere in `src/js`. | P |
| C8 | V224 photo scaling | 640 px, JPEG 0.7, "kept as a data URL under 400 kB" | **Corrected (wording).** `E/site/field-panel.js:153` scales to 640 px on the long side and `:157` encodes JPEG 0.7; nothing caps the size at capture. The 400 000 is a **character** limit on the data URL (about 293 kB of JPEG), applied when a stored record is read back (`:36`); a larger photo is dropped silently on reload. | P |
| C9 | `.bcf` routed to Markup only | `file-route.js:22,28` | **Confirmed.** `E/io/file-route.js:22` `markup:['pdf','bcf','bcfzip']` (no other app lists `bcf`), `:28` `BIM_ROUTE_OWN` `bcf:'markup',bcfzip:'markup'`. | P |
| C10 | BimCraft's `solveFrame` on the main thread | `analysis-bim.js:523`, `analysis-bim-ui.js:104` | **Confirmed.** Both call `solveFrame(frame.model)` synchronously (imported at `analysis-bim.js:39`, `analysis-bim-ui.js:22`); no Worker in either file. | P |
| C11 | The result colour ramps | `RAMP` blue, green, ochre, red; `utilRamp` stops 0, 0.5, 0.85, 1.0, 1.0001 | **Confirmed.** `BC/frame/frame-draw.js:21-25` (`STOPS` four colours); `BC/frame/frame-design.js:371-373` (five stops, 1.0 orange, 1.0001 red). | P |
| C12 | The VR issue drops its point | `xr-paint-ui.js:119-122` keeps camera and snapshot, not `point` | **Confirmed** (`BC/xr-paint-ui.js:119-123`: `x.point` is never read). | P |

## 3. The experiments, re-run here

Node v22.23.5, 4 cores, Chromium 158 (Playwright, `/opt/pw-browsers` build 1243); Yjs 13.6.33 and Automerge 3.5.0
installed in the scratch area only. None of the scripts reaches the network.

| # | Experiment | Readers' numbers | This run | Result |
|---|---|---|---|---|
| X1 | `frame-solve-timing.mjs` | first-order medians: girder 7.4 ms, girder 0.25 m 10.4 ms, 5-storey 7.7 ms, 10-storey 127 ms, 20-storey 593 ms; one case 5.4 / 99 ms; second order girder 38 ms, 5-storey 2.58 s | 11.2, 22.8, 19.5, 213, 1096 ms; one case 8.4 / 184 ms; second order 48.8 ms and **4.19 s** (best 3.60 s). Same models (dofs 593, 2393, 480, 2160, 5880 identical). | **Confirmed in shape, corrected in size.** This machine was 1.4 to 2.5 times slower. The ranking and the conclusion stand (first order is fast for small frames; second order of the five-storey frame is seconds and freezes the page). live-model.md's "even at a 2x slower iPad, under 20 ms" is already 19.5 ms here: quote the numbers as one machine's, and set any re-solve threshold from a measurement on an iPad. |
| X2 | `ramp-cvd.mjs` | L* and dE*ab table | Byte-identical output (apart from Node's module-type warning). The deuteranopia matrix is Machado et al. 2009 severity 100 exactly as in colorspacious `cvd.py` lines 188-191. | **Confirmed** (P for the matrix: colorspacious source, 2026-12-24) |
| X3 | `teammates-merge.mjs` | all three converge; Yjs keeps B's "in progress", Automerge keeps both, no-library flags `i3.status`; deltas 265/212 B, 504/447 B, 836 B | Identical, line for line, to each of the three runs in the `.out.txt`. | **Confirmed** |
| X4 | `teammates-browser.cjs` then `teammates-bcf-size.cjs` | snapshots 40 206 / 49 544 / 1 625 909 / 188 736 B; zips 0.80, 0.97, 4.41 MiB | Snapshots byte-identical; zips 834 908, 1 021 680, 4 623 169 B (differences of a few bytes from random GUIDs); SDP 587 B. | **Confirmed.** Note the snapshots are Chromium's encoders standing in for Safari's; sizes on an iPad will differ somewhat. |

## 4. iPad Safari

| # | Fact | Readers' claim | Result | Source (level, date) |
|---|---|---|---|---|
| S1 | Web Share with files | `share` Safari 12.1, `files` member Safari 14, iOS mirrors | **Confirmed.** BCD `api/Navigator.json`: `share` safari 12.1, `share.data_files_parameter` 14, `canShare` 14, all `safari_ios: mirror`. The 2021 default-on date (bug 198606) stays S. | BCD main (P, 2026-12-24) |
| S2 | WebKit restricts no file types | `canShare` has no type list | **Confirmed.** `Navigator::canShare` (`Navigator.cpp:153-164`) checks only fully active, the web-share policy, and that files are present when `WebShareFileAPIEnabled`; `ShareDataReader.cpp:85-87` passes each file as `fileName` and bytes only. `WebShareFileAPIEnabled` defaults true for `PLATFORM(COCOA) && !PLATFORM(WATCHOS) && !PLATFORM(APPLETV)` (`UnifiedWebPreferences.yaml:8258-8268`). Which apps the share sheet offers is iOS's, not tested. | WebKit `main` raw (P, 2026-12-24) |
| S3 | 5-second activation window | `defaultTransientActivationDuration { 5_s }`; share consumes it | **Confirmed.** `LocalDOMWindow.cpp:207`; `Navigator.cpp:185` `consumeTransientActivation()` else NotAllowedError; `:180` InvalidStateError if a share is pending; `:175` third-party frames need `web-share`. The files are read after activation is consumed (`:202-210`), so only the call to `share()` must fall within 5 s of the tap. | WebKit `main` (P) |
| S4 | 7-day storage eviction | all script-writable storage deleted after 7 days of Safari use without interaction | **Confirmed.** WebKit blog 10218 (2020): "deleting all of a website's script-writable storage after seven days of Safari use without user interaction on the site" (IndexedDB, LocalStorage, media keys, SessionStorage, service worker registrations and cache). These are days of Safari use, not calendar days. | webkit.org/blog/10218 (P, 2026-12-24) |
| S5 | Home Screen exemption | a Home Screen web app is exempt | **Confirmed, with an addition the main note must carry.** The tracking-prevention page: the first-party domain of Home Screen web apps "is exempt from ITP's 7-day cap", and their website data "is kept isolated from Safari". So reports saved in a Safari tab are not visible in the Home Screen app and the reverse: adding to the Home Screen does not bring the tab's IndexedDB along; the app must say so, or export first. iPadOS 26 opens every Home Screen site as a web app by default ("Open as Web App" can be turned off): confirmed in the WWDC25 post. | webkit.org/tracking-prevention (P); webkit.org/?p=16993 (P, 2026-12-24) |
| S6 | `persist()` | Safari 15.2; `estimate()` 17 | **Confirmed.** BCD `api/StorageManager.json`. | BCD (P) |
| S7 | WebXR absent | `XRSystem` `version_added: false` | **Confirmed.** BCD `api/XRSystem.json`: safari false, safari_ios mirror. | BCD (P) |
| S8 | WebGL2 since Safari 15 | | **Confirmed.** BCD `api/WebGL2RenderingContext.json`: 15, iOS mirror. | BCD (P) |
| S9 | WebGPU in Safari 26 | | **Confirmed.** BCD `api/GPU.json`: 26, iOS mirror; WebKit's Safari 26 post: "now shipping in Safari 26 beta for macOS, iOS, iPadOS, and visionOS". | BCD; webkit.org/?p=16993 (P) |
| S10 | Canvas area limit | 8192 x 8192 on iOS-family WebKit, 16384 x 16384 elsewhere; raised from 4096 x 4096 in 2024 (shipping iOS 18, S) | **Confirmed** for the source: `CanvasBase::maxCanvasArea()` (`CanvasBase.cpp:119-131`) returns `8192 * 8192` under `PLATFORM(IOS_FAMILY)`, and the comment says "The maximum canvas size is in device pixels": on a 2x iPad a canvas of 4096 x 4096 CSS pixels at full device pixel ratio reaches it. Over-size fails with "Canvas area exceeds the maximum limit" (`:289-292`). The shipping version (iOS 18) is **not confirmed** here (stays S). The older total-canvas-memory limit was not looked for in the current source (open). | WebKit `main` (P, 2026-12-24) |

## 5. Mail, bridges, servers

| # | Fact | Readers' claim | Result | Source (level, date) |
|---|---|---|---|---|
| M1 | `mailto:` carries no attachment | RFC 6068 has no attachment field | **Confirmed.** RFC 6068 section 2: `hfname` are RFC 5322 header fields; "body" is "the content for the first text/plain body part of the message", "not for general MIME bodies", with no base64 or quoted-printable; section 4: the agent SHOULD NOT create a message with dangerous header fields and may use only a subset. | rfc-editor.org RFC 6068 text (P, 2026-12-24) |
| N1 | SNBI element condition states 1 to 4 | CS1 Good, CS2 Fair, CS3 Poor, CS4 Severe; quantities summing to the total | **Confirmed.** FHWA-HIF-22-017, items B.CS.01 to B.CS.04: "All elements have four defined condition states ... CS1 - Good, CS2 - Fair, CS3 - Poor, and CS4 - Severe", and the four quantities sum to the element's total. | SNBI, ROSAP copy (P, 2026-12-24) |
| N2 | Component ratings 0 to 9 | B.C.01 to B.C.07, N or 9 Excellent down to 0 Failed; "also joints, channel, channel protection, scour" | **Confirmed, clarified.** Table 20 (codes N, 9 Excellent to 0 Failed; 4 Poor "strength and/or performance of the component is affected") is for B.C.01 to B.C.07 (deck, superstructure, substructure, culvert, railings, railing transitions, bearings). B.C.08 joints, B.C.09 channel, B.C.10 channel protection and B.C.11 scour each have their own code list on the same 9 to 0 scale with their own wording. The NSTM inspection condition is a separate item, B.C.14. | SNBI Table 20 and items B.C.08 to B.C.14 (P) |
| N3 | NSTM a defined term | a primary steel member in tension, without redundancy, whose failure may collapse the bridge (23 CFR 650.305) | **Confirmed.** SNBI Definitions: "A primary steel member fully or partially in tension, and without load path redundancy, system redundancy, or internal redundancy, whose failure may cause a portion of or the entire bridge to collapse. (23 CFR 650.305)"; abbreviation list "NSTM Nonredundant steel tension member"; inspection type code 4 NSTM (B.IE.01 codes 1 Initial to 9 Scour Monitoring confirmed). | SNBI (P) |
| O1 | OpenProject CORS covers `/api/v3` and `/oauth`, not BCF | `rack-cors.rb`: `/api/v3*` and `/oauth/*` only | **Confirmed.** `config/initializers/rack-cors.rb` (branch `dev`): two resources, `/api/v3*` and `/oauth/*`, each `if: API::V3::CORS.enabled?`; the BCF API is mounted at `/api/bcf` (`modules/bim/config/routes.rb:32`), outside both. Origins are matched by exact list membership (`lib/api/v3/cors.rb`, `Setting.apiv3_cors_origins.include?(source)`), so a wildcard is not honoured. | opf/openproject `dev` raw (P, 2026-12-24) |

## 6. Corrections the main note must carry

1. **A BCF point is a Line with StartPoint equal to EndPoint, and the standard says so** (BCF-XML 2.1 README line 268,
   3.0 README line 453: "Lines that have the same start and end points are to be considered points and may be
   displayed accordingly"). practice.md's "not found in any source (U)" is wrong: it is P. Write the pin as that Line
   (no short normal stub, contrary to live-model.md 4.4), as CivilCraft's `navis/bcf.js:92` already does in 2.1.
2. **BimCraft's BCF writer mislabels the camera angle.** It writes three.js's vertical `fov` (45 by default) as the 2.1
   `FieldOfView`, which 2.1 defines as horizontal (45 to 60 enforced by the 2.1 schema), and reads every
   `FieldOfView` back as vertical, without conversion or aspect ratio (`bcf.js:175,232`; `bcf-issues-ui.js:43,72`;
   `xr-paint-ui.js:121`). Our writer converts: horizontal = 2 atan(tan(vertical / 2) x aspect) for 2.1, and keeps it
   within 45 to 60 or writes 3.0 with `AspectRatio`; our reader converts 2.1 back.
3. **`bcf.js` carries no Lines, AssignedTo, DueDate, Labels or DocumentReferences**, so it cannot carry the pin or the
   assignee as it is; the field report needs its own BCF writer (the host's, beside `bimZipStore`), not a call into
   the vendored one.
4. **BCF 2.1 snapshots are PNG only** (one named `snapshot.png`); JPEG snapshots are 3.0. A site photo in a 2.1 file
   goes as a document reference, not a snapshot.
5. **Markers in BCF-API `master` are not stated to be 4.0**: the README's top SwaggerHub link still reads 3.0, the
   endpoint links 4.0. Say "the next BCF-API version (master)", S.
6. **V224's 400 kB is a 400 000-character data-URL check on reading a stored record** (`field-panel.js:36`), about
   293 kB of JPEG; capture caps only the size in pixels (640, JPEG 0.7, `:153-157`). An over-size photo is dropped on
   reload without a word.
7. **Frame-solve timings are one machine's.** Re-run here 1.4 to 2.5 times slower (five-storey all sets 19.5 ms,
   second order 3.6 to 4.2 s against 2.58 s). The conclusion holds; the "under 20 ms on a 2x slower iPad" margin does
   not. Measure on an iPad before fixing a re-solve threshold.
8. **Home Screen storage is separate from Safari's** (WebKit tracking-prevention page). Moving an inspector to the Home
   Screen app does not bring reports saved in the tab; tell them to send or export first. The 7-day count is days of
   Safari use, not calendar days.
9. **The iOS canvas limit (8192 x 8192) is in device pixels**: about 4096 x 4096 CSS pixels at an iPad's 2x ratio. The
   iOS 18 shipping date stays S.
10. **SNBI component ratings:** Table 20 (N, 9 to 0) is for B.C.01 to B.C.07; joints, channel, channel protection and
    scour (B.C.08 to B.C.11) have their own lists on the same scale; NSTM inspection condition is B.C.14.
11. **Additions from the code:** key pins by `bim.guid` (the host object id changes on each load,
    `bim-model.js:143`); the workflow already uses the kind name `issues` for issued sets (`wf-store.js:26`), so
    field-report items need another name as well as random ids.

Everything else checked in sections 1 to 5 stands as the readers wrote it. Not re-checked (no code relies on them):
BCF-XML #86 and BCF-API #284 histories, Yjs and Automerge package sizes, WebRTC relay rates, AirDrop behaviour,
OffscreenCanvas versions, the vendors' field-app practice (Autodesk, Procore, Fieldwire, BIMcollab).
