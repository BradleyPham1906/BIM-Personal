# V363 reader's note: practice and the standard

Reader: Claude (research reader, practice and standard), 2026-12-14. Method per `../research-protocol.md`: every
fact carries a level (P read in the primary source, S a dependable secondary source with the gap said, U a search
summary only, a pointer, never used by code). Sources and what was read are in section 9. Copyrighted text is in our
own words; nothing was copied but field and element names, which are the standards' identifiers. No images or
screenshots were saved.

Feeds hypotheses H2 (BCF can carry a pin), H5 (pins on element ids) and H6 (a short report is enough) of
`../research-field-report.md`, and the bridge inspector's needs for the structural view (the owner's PennDOT work).

## 1. The questions this reader answered

1. What does BCF (2.1 and 3.0, XML and API) hold for a field item, and does it have a pin?
2. How do the field tools people use (Autodesk Build, Procore, Fieldwire, Dalux, Trimble Connect, BIMcollab) model
   an issue, place a pin in 3D, work offline and notify teammates?
3. What does a daily field report contain in practice and in agency rules (AIA, state DOTs, PennDOT)?
4. What does a bridge inspector need from a structural model on site (SNBI, AASHTO MBEI), and do field tools show FEM
   results?
5. Where do these apps fail (counter-evidence)?

## 2. BCF, the standard

Source: buildingSMART/BCF-XML on GitHub, branches `release_3_0` (equal to `master` on 2026-12-14: same byte counts for
the documentation and the three schemas) and `release_2_1`; buildingSMART/BCF-API `release_3_0` and `master`;
buildingSMART/foundation-API `master`. All read as text from raw.githubusercontent.com (P). The GitHub API was refused
to this session for those repositories; raw files and the github.com issue pages answered.

### 2.1 The container (P, BCF-XML 3.0 Documentation/README.md)

- A BCF file is a zip. Extension `.bcfzip` for 1.0 and 2.0; `.bcf` since 2.1. Root: `bcf.version` (required),
  `extensions.xml` (3.0), optional `project.bcfp`, optional `documents.xml` with a `Documents/` folder whose files are
  named by document GUID.
- One folder per topic, named by the topic GUID in lowercase. It holds `markup.bcf`, any number of viewpoint files
  (`.bcfv`), snapshots (PNG or JPEG, longest side should not exceed 1500 px) and bitmaps.
- Elements must appear in schema order. Dates are `xs:dateTime`; a date with no zone is UTC (BCF departs from ISO 8601
  here). Lengths in metres, angles in degrees.
- Readers must ignore unknown elements and attributes without error, and need not keep them. This is the only
  "extension" mechanism for new data: there is no extension schema for new fields.
- Encoding agreements: forward slash in paths; directory entries in the zip's central directory.

### 2.2 The topic (P, markup.xsd 3.0 and the documentation)

| Field | Required | Note |
|---|---|---|
| `Guid` (attr) | yes | lowercase |
| `ServerAssignedId` (attr) | no | server-owned readable number; clients display and search it but never set it |
| `TopicType`, `TopicStatus` (attr) | yes in 3.0 (optional in 2.1) | values from `extensions.xml` |
| `ReferenceLinks/ReferenceLink` | no | URIs |
| `Title` | yes | |
| `Priority` | no | from extensions |
| `Index` | no | deprecated |
| `Labels/Label` | no | from extensions |
| `CreationDate`, `CreationAuthor` | yes | |
| `ModifiedDate`, `ModifiedAuthor` | no | only after a change |
| `DueDate` | no | |
| `AssignedTo` | no | one user, email recommended, from extensions |
| `Stage` | no | from extensions |
| `Description` | no | |
| `BimSnippet` | no | e.g. an IFC fragment |
| `DocumentReferences` | no | `DocumentGuid` (inside the BCF) or `Url`, exclusive |
| `RelatedTopics` | no | GUIDs |
| `Comments/Comment` | no | `Date`, `Author` required; text and/or one `Viewpoint` reference; modified date and author |
| `Viewpoints/ViewPoint` | no | `Guid`, file names of the `.bcfv` and snapshot, index |

- `extensions.xml` (3.0) lists the allowed TopicTypes, TopicStatuses, Priorities, TopicLabels, Users, SnippetTypes and
  Stages, all plain strings. In 2.1 these lists lived in an XSD (`extension.xsd`) referenced from the project file (P,
  2.1 documentation).
- A viewpoint can have many comments; a comment refers to at most one viewpoint. Viewpoints are immutable: a new view
  is a new viewpoint.
- One assignee only. Several assignees or a group cannot be expressed; Trimble Connect drops them on export (U,
  search summary of Trimble's help; consistent with the schema, which has one `AssignedTo`, P).

### 2.3 The viewpoint, `.bcfv` (P, visinfo.xsd 3.0 and the documentation)

- `Components`: `Selection` (highlighted), `Visibility` (`DefaultVisibility` plus `Exceptions`, and `ViewSetupHints`
  for spaces, space boundaries and openings), `Coloring` (ARGB hex per list of components). A `Component` is
  identified by `IfcGuid` (preferred) or `AuthoringToolId`, with optional `OriginatingSystem`. Clients should warn
  above 1000 listed components.
- Exactly one camera: `OrthogonalCamera` (`CameraViewPoint`, `CameraDirection`, `CameraUpVector`,
  `ViewToWorldScale`, `AspectRatio`) or `PerspectiveCamera` (same, with `FieldOfView`, vertical, in degrees, open
  range 0 to 180, and `AspectRatio`).
- `Lines/Line` (`StartPoint`, `EndPoint`): 3D markup. **A line whose start equals its end is a point and may be shown
  as one.** This is the only native way to place a free point in 3D in BCF-XML 3.0.
- `ClippingPlanes/ClippingPlane` (`Location`, `Direction`; the direction points to the clipped half-space).
- `Bitmaps/Bitmap` (`Format` png or jpg, `Reference`, `Location`, `Normal`, `Up`, `Height` in metres): an image
  placed in the model.
- Edge between versions: in 2.1 `FieldOfView` was documented as the horizontal angle, restricted to 45 to 60 degrees,
  and there was no `AspectRatio`; 3.0 makes it vertical and says to assume an aspect ratio of 1.0 when reading older
  files (P, both documentation files). A reader must convert, or 2.1 views open at the wrong zoom.

### 2.4 Is there a pin? (P for the specification texts and the issue pages)

- **BCF-XML 3.0 has no pin element.** Searched for `marker` and `pin` in all three 3.0 schemas: no match. The 3.0
  branches named `dev`, `develop`, `release_3_1`, `release_4_0` do not exist (404).
- The pin was proposed in BCF-XML issue #86 (July 2016: an optional world-coordinate point per viewpoint, because
  Tekla BIMsight put every topic icon at the centroid of its component and icons overlapped). The proposer then
  suggested a zero-length `Line` instead; others called that a hack and asked for a real point, a list of pins with a
  direction, or a link to the element so the pin goes when the element goes. Milestone moved from 3.0 to "Future
  Release"; closed in March 2023 with the work moved to BCF-API #284.
- BCF-API #284 "Proposal: Markers" (Trimble/Bimsync, September 2021): a marker is a line with one point; closed as
  completed in February 2024 with PR #285.
- **BCF-API `master` now has `markers`** in a viewpoint: an array of objects with one required `location` Point, to
  "pinpoint a location", rendered as the vendor chooses, with the advice to colour by the topic's status. The
  `release_3_0` branch does not have it. The `master` README links SwaggerHub "BCF/4.0", so markers belong to the next
  version, not yet released (S: our reading of the branch state; no release tag or release note found).
- Practice: BIMcollab places a pin automatically for topics linked to one or two components, and asks for a manual
  location otherwise; it stores the pin as its own "issue location", and its help page does not say whether the pin
  travels in BCF (P for the behaviour, BIMcollab help 709648; U for the export).
- **So H2 holds only partly:** a BCF 3.0 file can carry a pin as a zero-length line in the viewpoint plus the selected
  component's IfcGuid, and any reader will at least show the camera and the selection; whether a given tool draws a
  zero-length line as a pin was not found in any source (U). BCF 4.0 will carry it as a marker.

### 2.5 BCF-API (P, BCF-API release_3_0 and foundation-API master)

- REST and JSON over HTTPS, under `/bcf/{version}/projects/{id}/topics/...` with comments, viewpoints (and their
  snapshot, bitmaps, selection, coloring, visibility), related topics, document references, documents and project
  extensions. Every BCF-API server must first implement the OpenCDE Foundation API.
- Authentication (Foundation API 2.2): OAuth 2.0, flows authorization code, implicit, or resource owner password;
  PKCE with S256 when the server requires it; optional HTTP Basic; client credentials grant not supported (it has no
  user). A discovery endpoint `GET /foundation/{version}/auth` returns the URLs.
- CORS: the Foundation API describes the headers a server sets for browser clients; it is the server's choice.
- Per-entity authorisation: the project extensions give default allowed actions and statuses; a topic can narrow
  them (`includeAuthorization=true`).
- Consequence for us: BCF-API needs a server with accounts and OAuth. It does not fit the owner's "free, keyless, no
  server of ours" choice; BCF-XML files do.

### 2.6 Version support in tools

| Tool | What its own documents say | Level |
|---|---|---|
| Trimble Connect, BCF Topics API | supports BCF 2.1 and 3.0 | P (developer.trimble.com/docs/connect/topics) |
| Trimble Connect, older ToDos | import 2.0, export 1.0, no 2.1 | U (search summary of Trimble docs) |
| That Open Engine `@thatopen/components` 3.6.1, `BCFTopics` | reads and writes "2.1" and "3"; default 2.1; default statuses Active, In Progress, Done, In Review, Closed | P (source read, MIT) |
| BimCraft 0.13 (vendored) | 2.1 reader and writer | P, see `inventory.md` |
| BIMcollab, Solibri, Navisworks, Revit, Tekla, Archicad | BCF through BCF managers or built in; versions not stated in what was read | U |
| An older interop test (about 2015) | Solibri, Navisworks and Tekla BIMsight each dropped some fields (priority among them) | U |

Conclusion: write 2.1 by default (widest reading), offer 3.0, read both; the buildingSMART product list
(buildingsmart.org) is refused to this environment, so the vendor list stays U.

## 3. Field reporting apps in practice

### 3.1 The item (issue, observation, task)

| | Autodesk Build Issues | Procore Observations | Fieldwire Tasks | BCF topic |
|---|---|---|---|---|
| Required | Title, Status, Type (others per type) | not marked in the page read | | Title, Type, Status, author, date |
| Number | sequential per project | auto, editable, duplicates allowed | | `ServerAssignedId` |
| Status set | Draft, Open, Pending, In Review, Closed (admin may restrict); API adds in progress, completed, not approved, in dispute | Initiated, Ready for Review, Not Accepted, Closed | default P1, P2, P3, Completed, Verified; custom statuses | free list |
| Who closes | creator, owner or admin only | the creator | an admin verifies | not defined |
| Assignee | one, plus watchers | user or group, plus a distribution list | | one |
| Other fields | description, location, location details, GPS, start and due dates, root cause, custom fields, references, comments, attachments | type, priority (low to urgent), trade, due date (working days), spec section, location, private, contributing condition and behaviour, hazard, description, attachments | category, location, dates, checklists, photos | priority, labels, stage, due date, description |
| Level | P (Autodesk help) | P (Procore support) | P for statuses (developer docs); rest U | P |

Common core across all four: title, type, status, one responsible person, due date, location, description, photos or
attachments, and a comment thread. The status cycle is the same shape everywhere: raised, answered by the assignee,
checked and closed or sent back by the person who raised it (P, Procore; S, Autodesk and Fieldwire agree in outline).

### 3.2 The pin

- **Autodesk Build** (P, help and the ACC API pushpins guide): an issue is placed on one file or sheet; the user taps
  to place the pin, can drag it later; pin colour follows status, pin label follows type; a thumbnail with the pin is
  made and can be marked up. In the data, a 3D pin keeps the world `position` (x, y, z), the picked element
  (`objectId`, `externalId`), the `viewerState` (the camera) and the exact document version it was placed on
  (`viewableInfo`, `createdAtVersion`). A 2D pin keeps x, y and a draw order.
- **Procore** (P, Model Manager iOS, beta): a "pin" anchors an item to an X, Y, Z point and saves the camera; a "link"
  anchors it to a model object. Pinned items also show on 2D sheets.
- **BIMcollab** (P): automatic from one or two linked components, else placed by hand; colour by status; clustering
  of nearby pins; filters hide pins.
- **Fieldwire**: tasks on plans store a plan and pixel position; tasks in 3D exist (U: help centre refused, 403;
  announcement page P for the viewer only).
- **Dalux**: tasks on 2D drawings or 3D elements, offline sync (U: vendor and review pages; Dalux's own page read, P,
  says the viewer syncs for offline work and admins can limit the element parameters shown on site).
- Practice therefore stores both: the point and the element, with the camera and the model version. This supports
  H5's design (element id plus offset), and adds a third piece that all of them keep: the model version the pin was
  made on.

### 3.3 Offline, sync and notifications

- Autodesk (P): a project is downloaded to the device; by default only active issues; changes wait in a pending list
  with "retry", "force refresh" and "discard"; signing out, uninstalling or removing the project deletes unsynced
  changes; an edit to an item deleted or closed on the web cannot sync and must be discarded.
- Procore (P): only items viewed or downloaded before going offline are available; offline actions are queued until
  the network returns; deleting the app loses the cache.
- PennDOT PSA app: PennDOT's own daily-report app, used offline (its guide is marked "Confidential", so its content is not recorded here; U).
- Notifications: Autodesk adds the assignee as a watcher automatically (P); Procore does not email on creation, a
  user presses "Send Item", and adding an assignee later emails at once; overdue emails only for open states (P).
  None of the pages read describes merging two offline edits of the same item: last writer wins or discard is the
  observed practice (S, inferred from the Autodesk troubleshooting page; U as a general rule).

## 4. The daily report

### 4.1 Sources and their sections

| Source | Sections or minimum contents | Level |
|---|---|---|
| Procore Daily Log (20 sections) | weather (filled from a weather service), manpower (company, workers, hours, cost code), notes, timecards, equipment (hours, inspection), visitors, phone calls, inspections, deliveries, scheduled work, safety violations (with photo), accidents, quantities, productivity, dumpster, waste, photos, plan revisions, delays (off by default), daily construction report | P |
| AIA G711-2018 Architect's Field Report | contract, present at site (trades by number, visitors), observations (deliveries, deviations from documents and schedule, defects), action required (with responsible party and due date), attachments (photos, dated), signature of the visitor | P (AIA's instructions page; the form itself is sold) |
| Alaska DOT Construction Manual 10.3 (2014) | inspector's daily report: contractor and subcontractor activities, labour and equipment including idle and down, observations, conversations, pay item work, measurement; written in real time, the "five C's", no personal remarks, scope limited to the author's area | P |
| TxDOT Construction Administration, project records | at least one daily work report a day: date, temperature and weather, contractor hours, controlling item, work performed with who, inspected or not, and where by **station and offset**; entered by one person, authorised by another | P |
| PennDOT Project Site Activity (PSA) app user guide (Oct. 2026) | Not summarised: although served publicly, its pages are marked "Confidential". Its existence as PennDOT's official daily record is from the TA-TCI guide in the next row. | pointer only |
| PennDOT TA-TCI Inspection Overview reference guide | Publication 2 (Project Office Manual) is the policy; the PSA report is "the official record" of the jobsite; documentation includes measurements, calculations, photos and recommendations for payment | P |
| FHWA-1413 Inspector's Daily Record, FLH Construction Manual | weather, temperature, work description and location | U (highways.dot.gov and fhwa.dot.gov refused, 403 and reset) |

### 4.2 What this says about H6

The common core of a daily report is small and stable across five independent sources: date and author, weather
(with temperature, at stated times), who was on site (crews by trade or company, with numbers and hours), equipment,
work done and where, delays or suspension, safety events, visitors and inspections, photos, and a signature. That holds
H6 for a general site.

The counter-evidence is for public works: a DOT inspector's report is a pay record. PennDOT and TxDOT tie each work
item to a pay item, a quantity and a location (TxDOT's manual: station and offset), and TxDOT requires a second
person to authorise. The app cannot replace PSA (PennDOT's official record) and should not try; it can hold a short
report and export what the inspector would retype. So H6 holds for the app's own report, with the station and offset
as the location of a highway or bridge item.

## 5. Structural results in the field

### 5.1 What the bridge inspection standard asks for (P, FHWA SNBI, FHWA-HIF-22-017, March 2022)

- The SNBI is incorporated by reference in the NBIS (23 CFR 650 subpart C) and merges the 2014 element specification
  (SNBIBE) into the national inventory. Errata 1 and 2 exist (not read).
- Component condition ratings B.C.01 to B.C.07 (deck, superstructure, substructure, culvert, railings, railing
  transitions, bearings; also joints, channel, channel protection, scour): code N or 9 Excellent down to 0 Failed;
  4 Poor is where strength or performance is affected; 3 Serious and 2 Critical typically bring monitoring, load
  restrictions or corrective action.
- Elements: B.E.01 element number, B.E.02 parent element number (for wearing surfaces and protective coatings on a
  deck or member, e.g. 515 steel protective coating on 107 steel girder), B.E.03 total quantity. Element conditions
  B.CS.01 to B.CS.04: the quantity in each of four condition states, CS1 Good, CS2 Fair, CS3 Poor, CS4 Severe, summing
  to the total. Units are each, linear feet or square feet per element. Element data are required for NHS bridges,
  optional for others. Element numbers in Figure 181 include 12 RC deck, 107 steel open girder/beam, 109 PSC girder,
  113 steel stringer, 120 steel truss, 152 steel floor beam, 161 pin and hanger, 162 gusset plate, 205 RC column,
  210 RC pier wall, 215 RC abutment, 231 to 236 pier caps, 300 to 306 joints, 310 to 316 bearings, 330 to 334
  railings, 510 wearing surface, 515 steel coating, 521 concrete protection.
- Inspection events B.IE.01 to B.IE.12: type (1 Initial, 2 Routine, 3 Underwater, 4 NSTM, 5 Damage, 6 In-Depth,
  7 Special, 8 Service, 9 Scour Monitoring), begin and completion dates, certified inspector, interval, due date,
  QC and QA dates, note, equipment.
- Load rating B.LR.01 to B.LR.08 (design load and method, rating date and method, inventory and operating rating
  factors, controlling legal load factor, permit loads) and posting B.PS and B.EP items: one record per bridge.
- NSTM: a primary steel member wholly or partly in tension with no redundancy whose failure may collapse the bridge
  (23 CFR 650.305); it gets its own hands-on inspection type. Which members are in tension is an analysis result.

### 5.2 AASHTO MBEI (S: the manual is sold; read through Caltrans's Bridge Element Inspection Manual, revised 2017,
which reproduces the AASHTO element framework, and agreed with the SNBI)

- Two element kinds: National Bridge Elements (reported to FHWA) and Bridge Management Elements (joints, wearing
  surfaces, coatings); numbers 800 and above are reserved for agency elements.
- Four condition states for every element; each element has a defect table (e.g. RC deck 12: delamination, spall,
  patched area 1080; exposed rebar 1090; efflorescence 1120; cracking 1130 with width bands in inches).
- The worst defect governs where defects overlap. **Condition state 4 often means a structural review**, which may
  include a review of as-built plans or an analysis. This is the one place where the standard sends an inspector's
  finding to the structural model.
- Edition: AASHTO published the second edition in 2019 (S, trade press); the SNBI names the MBEI without an edition
  in the text read. The current edition and its interims are still to confirm.

### 5.3 Do field tools show FEM results on site?

- Searched for field and inspection tools showing analysis results: none of the construction field apps read
  (Autodesk, Procore, Fieldwire, Dalux, Trimble Connect) mentions analysis results. Their 3D viewers show geometry,
  element properties and measurements (P for Dalux and Fieldwire's announcements).
- Bridge inspection tools with a 3D model: Michigan's 3D BridgE tablet app (MTRI for MDOT; P, project page) draws a
  bridge model from the inventory data, lets the inspector place defects as shapes on the model sized by quantity and
  coloured by condition state, pre-fills from the last inspection and reports by element; it does not show analysis
  results. Iowa State's BrIM study (2015, P) tested a Revit model on an iPad (BIM 360 Glue) with Iowa DOT inspectors:
  valued for pinning findings to elements and seeing the previous inspection on site; limits were the modelling effort
  (30 to 40 hours a bridge), no photos attached to elements, an iPad-only viewer, and weak signal (offline needed).
- Analysis apps on iPad exist (SkyCiv viewer, small FEA apps; U, App Store listings), but as design tools, not linked
  to inspection.
- Research prototypes put FEA results in AR on site (U, abstracts only).
- Finding: no practice source shows inspectors using FEM results in the field. The defensible uses are narrower: which
  members are in tension (NSTM and fatigue details), where the high-utilisation zones are (to look harder there),
  and, after a CS4 finding, a quick "what if" for the structural review. This is our inference from 5.1 and 5.2 (U as a
  user need; to ask the owner).

### 5.4 What an inspector needs from the model on site (from the sources above)

Element number and parent, the element's quantity and units, its condition states from the last inspection, the
defects by number, location by the agency's convention (Iowa's inspectors face increasing mileposts, number piers
and abutments from 1 and girders left to right; DOTs locate by station and offset), photos tied to the element,
as-built plans, and the bridge's load rating. Design versus as-built differences matter: MTRI's generic model was
wrong for unusual bridges until inspectors could correct it.

## 6. Counter-evidence: where field apps fail

| Failure | Evidence | Level |
|---|---|---|
| Unsynced offline work lost | Autodesk: sign-out, uninstall or removing the project deletes pending changes; edits to items deleted or closed online must be discarded. Procore: uninstall loses the cache | P |
| No conflict merge | none of the vendors read documents a merge of two offline edits | S |
| Pins drift or vanish across versions | Autodesk forum: issues visible on sheet version 1 but not on version 3; an Autodesk article (refused here) on markups changing place when a new version is uploaded; ACC's API says sheet placements are not supported | U for the forum and the article; P for the API limit |
| Pins overlap | BCF-XML #86: topic icons at component centroids overlapped in Tekla BIMsight; BIMcollab clusters pins | P |
| Too many fields, adoption | NZ survey (Liu, Mathrani, Mbachu 2019; 14 interviews, 228 responses, 137 complete): top barriers industry reluctance and no time to learn (means about 3.2 to 3.5 of 5), then cost; "too difficult" below neutral. Autodesk forces Draft when required fields are empty | P |
| Signal on site | Iowa DOT survey: weak wireless; offline mode needed | P |
| Interop loses fields | older test: tools dropped priority and other fields; Trimble drops multiple assignees; BCF has one assignee | U, P for the schema |
| Model effort | 30 to 40 hours to model a bridge for inspection (Iowa) | P |

## 7. Findings, with confidence

1. **BCF-XML 3.0 has no pin; a zero-length line is the native workaround; BCF 4.0 (API master) adds `markers`.**
   High (read in the schemas, the documentation and two issue threads). Threat: a 3.x XML revision could add markers
   later; whether tools draw a zero-length line as a pin is unknown.
2. **Practice stores a pin as point plus element plus camera plus model version** (Autodesk's data model; Procore's
   pin versus link; BIMcollab's component-derived pins). High.
3. **BCF topic fields cover the field item's core** (title, type, status, priority, labels, assignee, due date,
   stage, description, comments, viewpoints, documents) except photos as first-class attachments: photos travel as
   snapshots (one per viewpoint) or as documents. High.
4. **BCF-API needs a server with OAuth 2.0; BCF-XML files need none.** High.
5. **Write BCF 2.1, read 2.1 and 3.0** for the widest exchange; convert the field of view between versions. Medium
   (tool support is mostly U).
6. **A daily report's core is about ten sections and is stable across AIA, Procore and three DOTs.** High. For DOT
   work it is also a pay record with station locations and a second signature, which the app should export to, not
   replace. High.
7. **A bridge item should carry the SNBI/MBEI element number, parent, condition state 1 to 4, defect number and
   quantity, and a station-and-offset location** as well as the 3D pin. High for the standard's content; medium that
   inspectors want it in this app.
8. **No practice source shows FEM results used in field inspection;** the defensible uses are tension members,
   utilisation hot spots and the structural review after CS4. Medium (absence of evidence from a moderate search).
9. **The main field failures are lost offline work, missing merge, pins that do not follow model versions and data
   entry load.** Medium to high.

## 8. What is still open (U)

- Whether BIMcollab, Solibri, Revit's BCF managers or Trimble draw a zero-length BCF line as a point (test files
  would settle it; no tool here).
- Fieldwire's 3D task data and Dalux's task fields: help centres refused (403) or read only through search summaries.
- FHWA-1413 and the FLH construction manual: fhwa.dot.gov and highways.dot.gov refused or reset.
- PennDOT Publication 2's daily report chapter and PennDOT's bridge inspection rules (Publication 100A, Publication
  238): not read in this pass; the owner may have copies.
- The AASHTO MBEI's current edition and interims (sold; S through Caltrans 2017).
- buildingSMART's certified software list (buildingsmart.org refused, as recorded in the protocol).
- The owner's real need for FEM on site (a question for the owner).

## 9. What the app should copy, in its own words

1. One item record that maps one to one onto a BCF topic: title, type, status, priority, labels, one assignee, due
   date, description, comments, and viewpoints; extra fields (element number, condition state, station) kept as
   labels or as our own extra XML that other readers ignore, as the standard allows.
2. A pin that stores four things: the element's IFC GlobalId, the picked point (world, metres) and its offset from
   the element, the camera, and the model version it was placed on. In BCF 2.1/3.0, write the element as the
   selection and the point as a zero-length line; be ready to write a BCF 4.0 marker.
3. The status cycle every tool shares: open, answered by the assignee, then closed or sent back by the person who
   raised it; colour pins by status and label them by type; cluster pins that overlap.
4. A short daily report with the sections everyone has: date, author, weather with timed temperatures, crews and
   numbers, equipment, work done and where, delays or suspension, safety, visitors and inspections, photos, signature.
   Location for civil work by station and offset as well as by pin.
5. For bridges, pick lists from the SNBI element numbers and MBEI condition states 1 to 4, the last inspection shown
   beside the element, photos on the element; a CS4 entry offers the structural view of that member.
6. Offline first and honest about it: keep everything on the iPad, show unsent items plainly, never delete unsent work
   on sign-out, and on import of a teammate's file show both versions of a changed item rather than overwrite.
7. Few required fields: the tools that force fields fall back to drafts; require only title and type, as BCF does.

## 10. References

All read 2026-12-14.

| # | Source | URL | What was read | Level |
|---|---|---|---|---|
| 1 | BCF-XML 3.0 technical documentation | https://raw.githubusercontent.com/buildingSMART/BCF-XML/release_3_0/Documentation/README.md | whole | P |
| 2 | BCF-XML 3.0 schemas | .../release_3_0/Schemas/markup.xsd, visinfo.xsd, extensions.xsd | element lists | P |
| 3 | BCF-XML 2.1 documentation and schemas | .../release_2_1/Documentation/README.md, Schemas/markup.xsd, visinfo.xsd | extension schema, camera, lines | P |
| 4 | BCF-XML issue #86 | https://github.com/buildingSMART/BCF-XML/issues/86 | thread 2016 to 2023 | P |
| 5 | BCF-API issue #284 | https://github.com/buildingSMART/BCF-API/issues/284 | page and status | P |
| 6 | BCF-API README, release_3_0 and master | https://raw.githubusercontent.com/buildingSMART/BCF-API/release_3_0/README.md, .../master/README.md | sections 1 to 3.5, marker 3.5.2.17 | P |
| 7 | OpenCDE Foundation API | https://raw.githubusercontent.com/buildingSMART/foundation-API/master/README.md | 1.4 CORS, 2.2 auth | P |
| 8 | That Open `BCFTopics` source, @thatopen/components 3.6.1 (MIT) | https://raw.githubusercontent.com/ThatOpen/engine_components/main/packages/core/src/openbim/BCFTopics/ | index.ts, src/types.ts | P |
| 9 | Trimble Connect Topics API | https://developer.trimble.com/docs/connect/topics | versions | P |
| 10 | Trimble Connect Topics FAQ | https://help.trimble.com/en/trimble-connect/trimble-connect/connect-for-browser/bcf-topics/topics-faq | whole | P |
| 11 | BIMcollab, issue pins in the WebViewer | https://helpcenter.bimcollab.com/en/articles/709648-conflict-and-issue-pins-in-the-webviewer | whole | P |
| 12 | Autodesk Build, work with issues in the viewer | https://help.autodesk.com/cloudhelp/ENG/Build-Issues/files/Work_with_Issues_in_Viewer.html | whole | P |
| 13 | Autodesk Build, create issues | https://help.autodesk.com/cloudhelp/ENU/Build-Issues/files/Issues_Create.html | whole | P |
| 14 | Autodesk Build, issue statuses | https://help.autodesk.com/cloudhelp/ENU/Build-Issues/files/create-issues/Issues_Statuses.html | text (the list is an image; statuses from 13 and the API) | P |
| 15 | ACC API pushpins migration guide | https://aps.autodesk.com/en/docs/acc/v1/overview/migration-guides/pushpins-migration-guide/ | whole | P |
| 16 | Autodesk mobile sync troubleshooting; iOS issue sync | https://help.autodesk.com/cloudhelp/ENG/Build-Mobile/files/download-project/Mobile_Sync_Troubleshooting.html; .../Issues_iOS_Sync_and_Download_Considerations.html | whole | P |
| 17 | Procore Daily Log types | https://v2.support.procore.com/product-manuals/daily-log-project/tutorials/daily-log-types | whole | P |
| 18 | Procore create an observation | https://v2.support.procore.com/product-manuals/observations-project/tutorials/create-an-observation | whole | P |
| 19 | Procore pin connected BIM items (iOS) | https://v2.support.procore.com/pl-pl/product-manuals/model-manager-ios/pin-connected-bim-items-to-spatial-coordinates-ios | whole | P |
| 20 | Procore offline FAQ | https://v2.support.procore.com/en-gb/faq-can-i-use-procores-mobile-application-offline | whole | P |
| 21 | Fieldwire custom task statuses | https://developers.fieldwire.com/docs/custom-task-statuses | whole | P |
| 22 | Fieldwire BIM viewer announcement (May 2020) | https://www.fieldwire.com/blog/bim-viewer-announcement | whole | P |
| 23 | Fieldwire help centre (statuses, tasks in 3D) | https://help.fieldwire.com/hc/en-us/articles/360044788912, .../42373523139089 | refused, 403 | U |
| 24 | Dalux 2D and 3D viewer | https://www.dalux.com/solutions/2d-and-3d-viewer-functionality/ | whole | P |
| 25 | AIA G711-2018 instructions | https://help.aiacontracts.com/hc/en-us/articles/1500009310482-Instructions-G711-2018-Architect-s-Field-Report | whole | P |
| 26 | Alaska DOT&PF Construction Manual ch. 10 (2014) | https://dot.alaska.gov/stwddes/dcsconst/assets/pdf/constman/2021/ch10.pdf | 10.1 to 10.3 | P |
| 27 | TxDOT Construction Administration Handbook, project records | https://www.txdot.gov/manuals/cst/cah/project_records_and_closeout/project_records-cihbffbd.html | whole | P |
| 28 | PennDOT PSA mobile app user guide (Oct. 2026) | https://mobile.penndot.pa.gov/helpfiles/psa/MCPSAUserGuide.pdf | not summarised (marked "Confidential") | pointer only |
| 29 | PennDOT TA-TCI Inspection Overview reference guide | https://trainingvideossyst.penndot.pa.gov/TATCI_12_Modules/1_Inspection_Overview/story_content/external_files/Inspection%20Overview%20Reference%20Guide.pdf | whole | P |
| 30 | FHWA SNBI, FHWA-HIF-22-017 (ROSAP copy; the fhwa.dot.gov copy reset the connection) | https://rosap.ntl.bts.gov/view/dot/62664/dot_62664_DS1.pdf | foreword, definitions, 5.1, 6.2, 7.1 to 7.3, Table 20, Figure 181 | P |
| 31 | Caltrans Bridge Element Inspection Manual (rev. 2017, AASHTO framework) | https://dot.ca.gov/-/media/dot-media/programs/maintenance/documents/f0009170-elem-man-a11y.pdf | 1.1 to 1.5, element 12 | S for MBEI |
| 32 | MTRI 3D BridgE app | https://www.mtu.edu/mtri/research/project-areas/transportation/infrastructure/3d-bridge/ | whole | P |
| 33 | Turkan, Laflamme, Al-Shalabi, Digital Documentation of Element Condition for Bridge Evaluation (MATC, 2015) | https://rosap.ntl.bts.gov/view/dot/37144/dot_37144_DS1.pdf | abstract, 3.1, 3.2, appendix notes | P |
| 34 | Liu, Mathrani, Mbachu, Benefits and barriers in uptake of mobile apps in NZ construction (Facilities, 2019, accepted manuscript) | https://pure.bond.edu.au/ws/files/31496558/AM_Benefits_and_barriers_in_uptake_of_mobile_apps_in_New_Zealand_construction_industry.pdf | abstract, 6, 7, 8.2 | P |
| 35 | Autodesk forum threads on issues across sheet versions | https://forums.autodesk.com/t5/bim-360-ideas/issues-in-acc-vs-bim360/idi-p/11146067 | search summary only | U |
| 36 | AASHTO MBEI second edition 2019 (trade press) | https://roadsbridges.com/aashto-releases-revised-manual-bridge-element-inspection | search summary only | U |
| 37 | FHWA-1413, FLH Construction Manual Part A | https://highways.dot.gov/federal-lands/construction/forms/wfl/fhwa-1413; https://highways.fhwa.dot.gov/sites/fhwa.dot.gov/files/M06A-Construction.pdf | refused, 403 | U |
| 38 | SkyCiv iPad app listing; AR FEA papers | https://apps.apple.com/us/app/skyciv/id1511875628 | search summaries | U |

### Search log (abridged)

| Where | Query | Kept |
|---|---|---|
| GitHub raw | BCF-XML release_3_0, release_2_1, master; BCF-API release_3_0, master; foundation-API | 1 to 7 |
| github.com issues | BCF-XML `is:issue pin` | 4, then 5 |
| raw GitHub | That Open BCFTopics | 8 |
| web | BCF pin location BIMcollab Revizto Trimble | 11, 12 |
| web | Autodesk Build statuses; offline sync; pins across sheet versions | 13 to 16, 35 |
| web | Procore Daily Log sections; observations; offline | 17 to 20 |
| web | Fieldwire statuses; API pos_x; 3D tasks | 21 to 23 |
| web | Trimble Connect ToDo BCF versions | 9, 10 |
| web | Dalux Field 3D pins offline | 24 |
| web | FHWA SNBI 2022 | 30 |
| web | PennDOT Publication 2 IDR | 28, 29 |
| web | AIA G711 | 25 |
| web | FHWA FLH daily report; TxDOT; Alaska | 26, 27, 37 |
| web | bridge inspection BIM tablet element condition | 32, 33 |
| web | AR FEA on site; FEM viewer iPad | 38 |
| web | construction mobile app adoption barriers | 34 |
| web | AASHTO MBEI 2019 condition states | 31, 36 |
| web | BCF zero-length line point marker interop | nothing usable (counter-evidence search) |
