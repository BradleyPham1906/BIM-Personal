# V363 reader's note: inventory of what already exists

Reader: Claude (research reader, inventory), 2026-12-14. Scope: read from the code itself, no web. Every claim below is
from a file read on this date at the cited line (level P for "what the code does"; where a header comment describes
behaviour that was not traced into the code, it says so: "(header)"). Paths under BimCraft's edition are shortened:
`BC/` = `runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/`, `MC/` = `runtime/markupcraft-app/0.13.0/assets/apps/markupcraft/0.13/`,
`CC/` = `runtime/civilcraft-app/0.13.0/assets/apps/civilcraft/0.13/`, `E/` = `src/js/engine/`.

Feeds hypotheses H1 (reuse BimCraft's issues), H2 (BCF can carry a pin) and H5 (pins on element ids) of
`../research-field-report.md`.

## 1. BimCraft's browser edition (vendored, runtime/bimcraft-app/0.13.0)

### 1.1 Issues and BCF

| What | Where | What it does | Reuse |
|---|---|---|---|
| BCF 2.1 reader and writer | `BC/bcf.js:199` `writeBcf({topics,file})`, `:239` `readBcf(bytes)`, `:165` `viewpointXml`, `:182` `markupXml`; coordinate converters `:42-45` `toIfcPoint`, `toIfcDir`, `fromIfcPoint`, `fromIfcDir`; own zip `:53` `zip`, `:78` `unzip` | DOM-free, no library. Topic = `{guid,title,status,type,author,created,description,comments[{guid,date,author,text,viewpoint}],viewpoints[{guid,camera,selection:[ifcGuid],visibility,clipping,snapshot:Uint8Array}]}` (header `:12-15`). Camera perspective or orthogonal, IFC world metres, Z up. Untrusted input capped (`:22`). Validated upstream against buildingSMART schemas (header `:4-5`). | High. The one BCF codec with a real 3D camera and element selection by IFC GlobalId. An ES module; the host could reach it only through the frame (same origin) or by dynamic import of its URL, as `E/bim/bimcraft-core.js:28` does for Manifold. |
| BCF issues pane | `BC/bcf-issues-ui.js:13` `mountBcfIssues(ctx)`; `:28` `captureViewpoint()` (camera, visibility, clipping planes, selected elements as GlobalIds, a PNG snapshot from `ST.viewer.snapshot()`, `:42`); `:47` `showIssue(tp)` (puts camera, visibility, pick and section back); `:115` `renderIssues()`; `:164` `saveIssues()` (download `<model> issues.bcf`); `:170` BCF open by file input | New issue form: title, comment, status (Open, In progress, Closed, `:17`), author; the issue takes the current view as its viewpoint (`:136-139`). | High for the record and viewpoint; see gaps. |
| Test hook | `BC/bcf-issues-ui.js:185` `window.bimcraftIssues = {list, show(guid), capture}` | List issues, show one, capture a viewpoint. Marked "for tests"; no add. | Usable same-origin from the host (`contentWindow`), as V351 reads other frames; not a published interface. |
| Author name | `BC/bcf-issues-wire.js:9` `mountBcfIssuesWire(ctx)` | Settings: "Your name on issues", from account or typed. | Low. |
| Issue storage | `BC/bimcraft.js:1130` `ST.issues = []` | Issues live in page memory only; saved only as a downloaded `.bcf` (`saveIssues`). Not written into the IFC. | Gap (see 1.9). |
| Headset issues | `BC/xr/xr-session.js:2-20` (header) `startXR({..., addIssue({title,description,camera,point,snapshot})})`; wired at `BC/xr-paint-ui.js:119` | Issues placed where you point in VR, with a picture from your eyes. The wiring keeps camera and snapshot but drops `point` (`xr-paint-ui.js:120-122`: no field for it). | Shows the pattern; the pin point is lost today. |
| Other issue sources | `BC/draw-wire.js:198` `addIssue({title,description})` (no viewpoint); `BC/clashfix-bim.js:17` (clash results to issues, header) | | Low. |
| Issue history (drawing issues, not BCF) | `BC/issue-ui.js` `mountIssues(host)`; `BC/issue-set.js` (header: history kept in the IFC, pset `CadCraft_Issues` on IfcProject); shared panel `BC/issuelog/panel.js` `mountIssuePanel(root,host)`, `BC/issuelog/history.js:192` `addIssue`, `BC/issuelog/host.js` `fileHost(...)` | Issued sheet sets and revisions, "site instructions" records against an issue. Same panel in MarkupCraft, TakeoffCraft, DetailCraft. | Medium: a records log already shared by four apps; not a field report. |

### 1.2 Frame analysis and FEM results drawing

| What | Where | What it shows |
|---|---|---|
| Analysis tab | `BC/analysis-bim-ui.js` `mountAnalysisBim(host)` (header `:1-13`); `:54` `show(frame,sol,key,{mode,scale})` draws into `v.scene` in its own group; `:52` hide | Results on BimCraft's own 3D view (three.js). |
| Reading the IFC as a frame | `BC/analysis-bim.js` `readFrameElements`, `frameOfElements`, `analyseIfc(W,api,mid,analysis)`, `readAnalysis`/`writeAnalysis` (header `:3-12`) | IfcBeam/IfcColumn/IfcMember extrusions to members; settings kept in the IFC (`CadCraft_Analysis.Settings`), one undo each. |
| The panel | `BC/frame/frame-panel.js` `framePanel(host)` -> `{panel, run, modelChanged, clear, result, setMode, setSet}` (`:9`); `:55` `MODES = ['deflected','My','Mz','N','Vz','Vy','T','off']`; `:735` `setMode(m)` accepts MODES and plate modes; scale choices auto, 1, 10, 50, 100, 500 (`:682`); `showUtil(frame, Map(id->utilisation))` colours members by utilisation (`:24`) | Load cases and combinations, run, results table, report PDF/CSV, design checks. |
| Geometry of results | `BC/frame/frame-draw.js` `resultGeometry(sol,key,{mode,scale,n})` -> `{lines,lineColors,tris,triColors,labels}` in mm; `RAMP(t)` blue to green to ochre to red | Deflected shape (largest drawn as 1.5 % of model size), force and moment diagrams beside each member, each member's largest value labelled. DOM-free. |
| Plates | `BC/frame/plate-draw.js` `PLATE_MODES = ['plateMx','plateMy','plateMxy','plateW']`, `plateGeometry(...)`, `plateEdgesDeflected` | Slab and wall moment contours, deflection. |
| Solver | `BC/frame/frame-solve.js` (direct stiffness, banded Cholesky, second order, header); `BC/fem/` `frame-fem.js` `modalOfFrame`, `modeSolution`; `fem/shell.js` MITC4/DKQ shells; `fem/frame-dyn.js` spectrum, time history; `fem/frame-push.js` pushover | All DOM-free. |
| Test hook | `BC/bundles-wire.js:81` `window.bimcraftAnalysis = ST.analysisUi` (`{render, changed, picked, panel}`) | Same-origin handle: `panel.setMode('My')`, `panel.run()`, `panel.result`. "tests" in the comment. |

Touch: `BC/viewer3d.js:887-917`: one finger orbits, two pinch and pan, a tap picks with 10 px slack; grips get 16 px on touch
(`:868`). So BimCraft's own 3D view, results included, is already touch-driven.

### 1.3 XR and AR

`BC/xr/xr-session.js` (header `:2-30`): WebXR VR review (teleport, measure, section, issues with snapshot, table top,
Studio Live peers as heads and hands) and `startAR` / `arSupportNow` (AR on site over the phone camera, Android Chrome,
aligned by two points, alignment kept in the file, "look, don't set out"). Exposed as `window.bimcraftXr` while running
(`BC/xr-paint-ui.js:131`). Host manifest: `E/hub/manifests.js:91` cap `vr` presses `[data-xr-enter]`. iPadOS has no
WebXR immersive-ar (not checked here; for `live-model.md`).

### 1.4 Field and site features

| What | Where | Note |
|---|---|---|
| Field verification | `BC/verify-model.js` (header): pset `CadCraft_Verification` on any element: State, By, On, Method, Source, Note, LevelOfDevelopment ('LOD 500' when field-verified); `setVerificationOp(guids,state,fields)`; `BC/verify-ui.js` | Lives in the IFC, so it survives the host's Apply (the host keeps BimCraft's IFC, 1.8). A natural home for "verified on site". |
| As-built package | `BC/asbuilt.js` `asBuiltParts(...)`: verified-elements.csv, statement, drawings, issue history | Report output to reuse. |
| Pictures in the model | `BC/model-picture.js` (header): a picture is an IfcAnnotation with pset `CadCraft_Picture` on a level plane or a vertical plane; bytes in `BC/picture-store.js`, in a `.ccbundle`, or embedded as base64 in a plain .ifc up to 512 KB | Photos as model objects exist, but placed on planes as underlays, not as evidence on an element. |
| Pin (lock) | `BC/pin.js`, `BC/pin-core.js:6` `PIN_PSET='CadCraft_Pin'` | Name clash only: "pin" here means locked against edits. Not a marker. |
| Site link to CivilCraft | `BC/sitelink.js` (header) | Not field reporting. |

No camera capture in BimCraft's code (grep for `getUserMedia` and `capture=` finds none outside help).

### 1.5 Teammates inside BimCraft: Studio Live

`BC/live.js` `createLive`, `createLiveAdapter`, `:343` `joinFromPage`; `BC/live-client.js` (MessagePack, edit log, presence);
`BC/live-presence.js` `attachPresence` (cursors, selections); `BC/live-follow.js` `attachFollow` (follow someone's view);
`BC/live-crypto.js` (SPAKE2 handshake). Transport: Studio's desktop bridge, a LAN host `ws://<host>/live`
(`BC/host.js:2276-2347`), or a relay at `/live/relay/join/<room>` on the page's own host (`BC/live.js:353`).
GitHub Pages serves no WebSocket relay, so on the app's Pages site Studio Live has no server to join (inferred from the
transports listed; not run). Also `BC/team-models.js` (cloud team models through `window.ccVaultCloud`, a signed-in
transport) and `BC/vault/vault-cloud.js`: getcadcraft.com's cloud, an account service.

### 1.6 Add-on API

`BC/addons/bimcraft-api.js`: model read/write, selection, commands, `analysis.read()` / `analysis.provideLoads` (1.7,
`:49`). No issue or BCF API. A host-written add-on is a possible narrow adapter, but add-ons are signed by getcadcraft.com
(`BC/addons/trust.js:17`); not explored further.

### 1.7 Storage

`BC/app-autosave.js` (recovery copies), `BC/autosave-pictures.js`, `BC/host.js` `getHost` (files), `BC/handoff.js`
(IndexedDB `cadcraft-handoff`). The building's truth is the IFC.

### 1.8 How the host holds BimCraft

- `E/bim/bimcraft-app.js` (V309 to V351). Frame on the app's own origin, web only (`:32` `bimCraftAppUrl` returns null for
  file://). Model in: `:169` `bimCraftAppSend` puts the IFC in IndexedDB by BimCraft's handoff protocol (`:80`
  `bimCraftAppPut`) and reloads the frame at `?handoff=<id>` (`:101` `bimCraftAppLoad`, `:119`). Model out: `:184`
  `bimCraftAppBring` presses BimCraft's `[data-save]` and catches the `.ifc` download (`:154` `bimCraftAppWatch`), then
  `bimBldCommit`. Auto sync both ways: `:255` `bimCraftAppSync`, `:272`.
- Control is by same-origin DOM, not postMessage: `:130` `bimCraftAppPress(sel)` clicks BimCraft's own buttons;
  `:226` undo/redo; `:337` `bimCraftAppPalette(id)` opens a tab of BimCraft's right panel (Issues, Analysis, ...) as a
  palette over the drawing area. Panels are mirrored into the host's docks by `E/bim/bim-mirror.js:58` `bimMirStart`
  (V319: what is done in the copy is done to the original).
- No `message` listener exists for any sister-app frame. The only `postMessage` API in `src/` is the SDK apps'
  (`E/commands/flows-panel.js:215`).
- The hub: `E/hub/hub.js:184` `hubEmit`; events in use: `mode.changed`, `model.changed`, `building.changed`
  (`E/bim/bim-model.js:157`), `selection.changed`, `level.changed`. `E/hub/hub-live.js` makes Takeoff and Detail follow
  the model (V351). Manifest: `E/hub/manifests.js:83` cap `structure` -> BimCraft's analysis.
- The building in the host's own 3D view: `E/bim/bim-model.js:117` `bimBldShow` makes each IFC element one locked solid
  with `bim.guid` = its GlobalId (`:145`), `:105` `bimBldAttrs`. So the host can tie a pin to a GlobalId without the frame.

### 1.9 Gaps in BimCraft for this phase

- Issues are in memory only (`bimcraft.js:1130`); every `bimCraftAppSend` reloads the frame (`bimcraft-app.js:119`,
  `:181`), and auto sync sends whenever the building changed outside BIM (`:255-260`). So BimCraft's open issues are lost
  on the next re-send unless saved to `.bcf` first. Nothing in `CRAFT_DOCS` (`E/io/craft-docs.js:24-34`) holds BimCraft
  documents: only the IFC is kept (`A3D.bimModel`).
- No 3D marker: issues are a list with snapshots; `showIssue` restores the camera. No pin point in the topic (BCF 2.1 has
  none; the VR point is dropped, 1.1).
- One snapshot per viewpoint, from the viewer; no photo from the camera, no several photos per item.
- Results are drawn only inside BimCraft's viewer; `resultGeometry` is DOM-free and could feed the host's own view, but
  it is an ES module behind the frame.

## 2. MarkupCraft (runtime/markupcraft-app/0.13.0, E/markup/markupcraft-app.js)

| What | Where | Note |
|---|---|---|
| Host side | `E/markup/markupcraft-app.js:59` `markupCraftAppLoad`, `:102` `markupCraftAppSend` (our plan as a PDF sheet through `window.markupcraft.openFiles`), `:126` `markupCraftAppInfo`, `:133` `markupCraftAppModel` (its toolbar into the ribbon) | Same-origin page object `window.markupcraft` (`:48`). Its document is kept with the project (`E/io/craft-docs.js:32`, V345). |
| Field records on sheets | `MC/records.js` (header): RFIs, submittals, daily logs, each pinned at a point `at` on a sheet page, with status, assignee, due, weather and crew (logs), replies, and attachments by NAME only (`:10`, `:63-65`); `packRecords`/`unpackRecords`/`mergeRecords` (merge two copies by stable ids, deletions kept as marks); CSV rows | The nearest thing to a field report in the codebase: a daily log with weather and crew, pinned. Saved in the PDF (Info entry). 2D sheets only. |
| Field tab | `MC/field-ui.js` (header): make, list, filter, answer, export CSV and BCF, merge; pins drawn on the sheet overlay; works offline | |
| BCF | `MC/bcf.js` (export 2.1; orthogonal top view of the sheet place; snapshot of the markup's area; name-based GUIDs), `MC/bcf-read.js` (import 2.0, 2.1, 3.0; topics not its own become notes on a sheet) | Sheet coordinates, not model coordinates. |
| Photos, voice, tasks | `MC/imagestamp.js` (image markups, PNG/JPEG, 3 MB cap, `cleanImage`); `MC/voice.js` (voice notes on a `note` markup, 120 s, recording only); `MC/tasks.js` (a markup as a task, can link to a model element `{kind:'element', app, element, state}`); `MC/tasks-ui.js:197` the only `getUserMedia` (audio) | Photos as image stamps on the sheet, not as record attachments. |
| Issue history | `MC/issues-markup.js` (shared issuelog) | |
| Client review link | `MC/review-link.js` (header): needs getcadcraft's server `/api/v1/team/review`; "a browser tab needs a token from a connect page ... that page does not exist yet" | Not usable. |
| Live | `MC/live.js`, `MC/live-ui.js` | Same server need as 1.5. |
| Routing | `E/io/file-route.js:22,28`: `.bcf` and `.bcfzip` go to Markup only (`BIM_ROUTE_OWN`); `E/ui/build-ui.js:151` accepts them; `E/io/export-set.js:35` "BCF, the markups" | A model-anchored BCF opened in the app lands on a sheet, not on the model. |

CivilCraft also pins issues (for comparison of the encoding): `CC/issues.js` `pinAt`, `stationPin`, `toTopics` writes the
pin as the viewpoint's BCF `Line` and the element reference as labels `cc:pin=...` (`:91-119`). That is the precedent in
the family for carrying a pin point in BCF 2.1 (H2).

## 3. The app's own code

### 3.1 Workflow (V350), local only

- `E/workflow/wf-store.js:9` `bimWfNew()` -> `{notes, tasks, time, events, issues, contacts, calls, timer}`; `bimWfClean`
  validates a stored workflow. Header `:1-4`: "Nothing leaves the browser; the project file carries it".
- `E/workflow/wf-panel.js` tabs Notes, Tasks, Timer, Calendar, Contacts, Records, Apps (`BIM_WF_TABS`).
- `E/workflow/wf-people.js` `bimWfPeopleHtml`: contacts, call log; Email is a `mailto:` link (`bimWfMailto`), Call a `tel:`
  link; header `:2-5`: "nothing is sent from here and there is no team sync".
- `E/workflow/wf-records.js`: restore points, issue a set (zip), report binder.
- `E/workflow/wf-apps.js:13` `BIM_WF_APPS`: opens BimCraft's clash, TakeoffCraft's site instructions, MarkupCraft's BCF
  topics and review link in their apps (D5: each stays in the app that owns it).
- Why local: `docs/research/research-studio-ui.md:185-190`: teams sync, email and the review link need a server, and the
  owner's rule is free, keyless, no proxy.
- Saved in the project record (`E/core/objects-save.js:60`, `workflow:`) but not in the undo snapshot or the GitHub sync
  (`E/drawing/plan-mode-sketch.js:328` lists no `workflow`).

Reusable: a mail hand-off (`mailto:` builder) and a contact list for "send the report to". No attachments through
`mailto:`.

### 3.2 Field (V224)

- `E/site/field-guide.js`: `bimFeBearing`, `bimFeIntersect`, `bimFeResect` (position from bearings, with spread),
  `bimFeNext` (next step whose prerequisites are done).
- `E/site/field-panel.js` (V224 WO-05): `A3D.field = {decl, sights[], steps[{id,text,after,done,photo,when}]}`
  (`:22` `bimFldClean`); compass from `deviceorientation(absolute)` (`:71-76` `bimFldCompass`); `:146` `bimFldPhoto`
  takes a picked or camera file (`<input type="file" accept="image/*" capture="environment">`, `:197`), scales it to
  640 px, JPEG 0.7, kept as a data URL under 400 kB (`:36`), one undo; `:99` `bimFldSight`, `:55` `bimFldWhere`.
  Opened by `bim:field` (`E/ui/dock-tooltips.js:234`) and the `field` command (`E/commands/command-map.js:188`).
  Saved with the project and in undo and in GitHub sync (`plan-mode-sketch.js:328` includes `field`).

Reusable: the photo path (capture attribute, downscale, data URL with a size cap, undo), the compass and position,
the step list. Gaps: one photo per step; photos not tied to an element or a 3D point; no author; no report output.

### 3.3 Annotation

`E/annotation/annotation-overlay.js` (V82): notes, callouts and markers anchored to a world point at a level elevation,
drawn at constant pixel size over the 2D and 3D views, living in `A3D.objs` (selection, gizmo, layers, undo, saving for
free) (`:1-10`, `BIM_NOTE_KINDS :11`). `E/annotation/dimensions.js:85` `bimCreateLeader`. These are the host's ready
shape for a pin on its own 3D view; they carry no element id today.

### 3.4 Structure

`E/structure/analytical-model.js` (V333: what is left after BimCraft's analysis replaced the app's frame analysis:
`bimRectSection`, `bimMemberSection`), `tributary-loads.js` (`bimClipHalfPlane` only), `penndot-input.js` (parked),
`analysis-properties.js` (areas by usage). The app has no solver of its own; FEM results come only from BimCraft.

### 3.5 IO and the project file

- `E/io/project-file.js:21` `bimBuildProjectEnvelope`: `data` = `bimProjectRecord()`, plus `imgs`, `crafts` (sister apps'
  documents, V345, `bimCraftDocsForFile`), `hand` (V362). The record (`E/core/objects-save.js:60`) carries `bimModel`
  (BimCraft's IFC), `crafts`, `workflow`, `field`, `acl`, `accessLog`, `hub`.
- `E/io/craft-docs.js:24` `CRAFT_DOCS`: civil, cad, parts, takeoff, markup, model, detail; not bim.
- BCF import: only into MarkupCraft (`E/io/file-route.js:22,28`). No BCF reader in `src/`.

### 3.6 Rendered view, touch, camera, offline

- `E/render/rendered-core.js` (V194): three.js rendered view, BimCraft's render method rewritten in ES5.
- Touch: `E/ui/touch-input.js` (V8): one-finger navigate/select, long-press marquee, two-finger pinch and pan
  (`onTouchStart :49`, `onTouchMove :80`, `onTouchEnd :117`); `src/css/workspace/responsive.css:1` phone tier and `:47`
  tablet tier (721 to 1024 px), drawers for tree and inspector.
- Camera: `getUserMedia` in `E/render/headset-view.js:147` (rear camera, headset view) and `E/xr/hand-track.js:193`
  (front camera); file capture in `field-panel.js:197`.
- Offline: `E/core/offline.js` (V172h) service worker on the Pages site; BimCraft's folder is left to BimCraft's own
  "Save for offline" (`docs/research/research-bimcraft-gap.md:84-85`). Safari home-screen apps: `research-local-storage.md:230`.
- `E/core/tab-lock.js` BroadcastChannel between tabs of one browser only.

### 3.7 Sharing (V216, V217)

- `E/history/hub-sync.js` (V216): Share and Sync through GitHub: one JSON per element plus `project.json`, three-way merge
  with conflicts (`bimHubMerge3 :40`), push without force (`bimHubPush :139`), pull (`:171`); token in memory for the
  session only; owner's push and pull only. Syncs the undo snapshot: includes `bimModel` and `field`, not `workflow` or
  `crafts`.
- `E/history/hub-share.js` (V217): roles viewer, commenter, editor, owner per project and element; access log; "enforced
  only once a server runs them" (`:5-7`). `E/history/hub-access.js` `bimSrvRole`. V217 parked (QUEUE: server waits for the
  owner's choice of host and accounts).

This is the one existing teammate channel that needs no server of ours (a GitHub account and token instead).

## 4. Decisions already made that bind V363

- 2026-11-28, the owner on BimCraft: everything of BimCraft inside the app, web only (a file:// page cannot load its
  modules) (`E/bim/bimcraft-app.js:14-25`; `research-bimcraft-gap.md:78`).
- 2026-11-29 and 2026-12-05: the building is BimCraft's; its GlobalIds are BimCraft's (v305 dropped); no duplicate of a
  sister app's feature (QUEUE "Dropped and parked"). The app's own frame analysis was removed in V333 for BimCraft's
  (`E/structure/analytical-model.js:1-2`).
- 2026-11-30, the hub: blocks talk through the hub, nothing duplicated (`E/hub/hub.js:14-23`).
- 2026-12-06, D5 of `research-studio-ui.md` (`:203`, answers `:227-231`): the workflow layer local only; contacts and a
  call log with email through the person's own mail program and no team sync; teams sync, email sending and other firms
  stay out "until a free, keyless way exists". W13 (`:89`): the status bar's team sync state was noted as absent; F1
  (`:107`) communications built as V350d, local.
- 2026-12-06, D5 (same answer): each workflow item stays in the app that owns it; the panel only opens it there
  (`E/workflow/wf-apps.js:2-4`). So site instructions stay TakeoffCraft's, BCF topics MarkupCraft's, unless the owner
  changes it.
- 2026-12-09, D4 and D5 of `research-model-sync.md` (`:338-346`): Takeoff and Detail follow the model live while loaded.
- 2026-11-14, V224 (`docs/work-orders/v224/SPEC.md:1-12`, "all as recommended"): field results are aids, not survey;
  nothing leaves the device; photo localisation waits for a field test. The field record itself (E3 of
  `research-field-autonomy.md:275`: each check saved with its time, who and a photo; a report) was not built by V224, and
  its question 4 (`:291`, "kept in the project only, or also sent as xAPI") has no written recommendation or answer:
  still open; V224's "nothing leaves the device" is the nearest ruling.
- 2026-11-14, V216 (`docs/work-orders/v216/SPEC.md:5-12`): GitHub as transport only, no force push, opt-in per project,
  token for the session only. V217: access rules written, server parked until the owner chooses a host and accounts.
- Standing (CLAUDE.md): free, keyless data only; no proxy; vetted pinned libraries loaded on demand; ES5 behind an
  adapter; phone, tablet and desktop; no placeholders; project photos never committed (the repository is public).
- 2026-11-28 to 12-05, BimCraft's hardware report turned off by default in the app (`E/bim/bimcraft-app.js:104-107`):
  nothing sent to other sites unasked. Applies to any field-report sending.

## 5. Gaps against the owner's four asks

**(a) A field report record.** None in the app or BimCraft with the fields of a site report on the model. Closest:
MarkupCraft's daily log (`MC/records.js`: date, weather, crew, text, attachments by name, replies) on a sheet;
the app's field steps (`A3D.field`, one photo each); the workflow notes. Missing: a report (date, author, weather,
crew, work, delays, safety) holding several items, each with photos as data, tied to model elements; a store that
survives BimCraft's reloads; an output (PDF or BCF) a teammate opens.

**(b) A pin on the 3D model, tied to an element, with a viewpoint.** Parts exist, not joined: BimCraft's viewpoint
capture with GlobalId selection and snapshot (`bcf-issues-ui.js:28`) and restore (`:47`); the host's GlobalId per drawn
element (`bim-model.js:145`) and world-anchored markers (`annotation-overlay.js`); CivilCraft's pin-as-BCF-Line
encoding. Missing: a pin record `{guid of element, point, viewpoint, photos}`; a marker drawn at it in either 3D view;
picking a point on an element on touch to place it; keeping the VR `point` (dropped at `xr-paint-ui.js:119`); BCF
import into the model (today `.bcf` routes to Markup only).

**(c) BimCraft's FEM results live and interactive in the host view on a tablet.** Today they are live and touch-driven
inside BimCraft's frame (BIM mode, Analysis tab; `viewer3d.js:887` touch). The host reaches them only by same-origin
DOM and test hooks (`window.bimcraftAnalysis`, `bimCraftAppPress`, `bimCraftAppPalette`); no published interface, no
`postMessage`. Drawing them in the host's own 3D view would need `resultGeometry`'s output carried across the frame
(it is plain arrays, so it can be). Not measured: solve time on an iPad (H4), and whether the BIM mode's panels fit a
1024 px tablet (V349d mirrors them into docks, phones keep them in the left panel, `bimcraft-app.js:301-304`). Results
are lost on each frame reload too (`ST` resets), so a re-solve follows each re-send.

**(d) Teammates.** Local only by decision D5. Available without a server of ours: `mailto:` (no attachments), downloading
a file (BCF from BimCraft or MarkupCraft, the project file), and V216's GitHub sync (account and token needed; carries
`field` and the building, not `workflow` or the sister apps' documents). Studio Live, review links and team models all
need getcadcraft's servers or a LAN host. Missing: a share of a report file (Web Share API with files, for `teammates.md`),
and an import path that brings a teammate's report or BCF back onto the model.

## 6. Open, for the other readers

- Whether BimCraft keeps GlobalIds through its own edits and Save as IFC (H5): its code was not traced here.
- Whether `window.bimcraftIssues`/`bimcraftAnalysis` and `ui.bcfInput` may be relied on: they are test hooks of a vendored
  edition; the upstream watch (V337) would flag a change.
- iPad: WebXR, `capture` on file inputs, Web Share with files, storage eviction: not tested here.
