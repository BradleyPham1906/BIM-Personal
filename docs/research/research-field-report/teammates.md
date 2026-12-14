# V363 reader's note: teammates exchanging field reports, pins and comments

Reader: Claude, research agent, 2026-12-14, for `docs/research/research-field-report.md` (H3). Levels per
`docs/research/research-protocol.md`: P (primary, read here), S (dependable secondary, gap said), U (pointer only, to
confirm). Every source below was read on 2026-12-14 unless said. Nothing the owner would identify was sent to any
outside service: the experiments use invented data (example.org addresses, a made-up bridge).

## 1. Abstract

**Question.** How can people on one team exchange field reports (items pinned to elements, photos, comments) from an
iPad, when the app is static files on GitHub Pages with no server of its own, must work offline, and may use only free,
keyless services and vetted, vendored libraries; and when the owner chose in V350 (D5) that the Workflow panel is local
only?

**Answer.** Only one option meets every standing choice today: **a file, exchanged through the iPad's share sheet**
(`navigator.share({files})`, which on iPadOS reaches AirDrop, Mail, Messages, Save to Files and any installed chat or
storage app), with **Open file** (`<input type=file>`, which on iPadOS browses the Files app, iCloud Drive included) to
take a teammate's file in, and **a merge on import** so two copies edited offline come back together. The file should be
BCF 2.1 (which our vendored sister apps already write) so other BIM tools read it, carrying our extra fields beside it.
Peer-to-peer WebRTC needs a signalling channel that no dependable free, keyless public service provides; copy-paste or
QR signalling works without a server but only for two devices at once, on networks where traversal succeeds. A CRDT
library (Yjs, MIT, 29 KB gzip) merges offline copies correctly, but a plain merge by random ids with per-field
"latest wins" did the same in our test, flagged the true conflict, and needs no library. Calling a team's own BCF
server (OpenProject) is not possible from a browser today: OpenProject's BCF API sends no CORS headers (P, its code),
and an account and OAuth client are needed; that would also reverse D5, so it is the owner's decision.

**Recommendation.** Build "Send report" (share sheet, falling back to download) and "Receive report" (open file, merge
by id, conflicts shown), on BCF 2.1 plus a JSON sidecar; no server, no account, no new library. Re-ask D5 only for the
narrow change "reports can leave the iPad as a file the person sends".

## 2. The question and the hypotheses (written before the search)

- **T1** iPadOS Safari can share a file (zip or JSON) from a web page through the share sheet, including AirDrop.
  *Falsified if* `navigator.share` with files is missing or limited to images and PDF on iPadOS. **Held** (P): WebKit
  enables file sharing on Cocoa platforms and has no type list; Safari 14 and later. One limit found: the bytes and the
  file name pass to the share sheet, not the MIME type (section 4.1).
- **T2** There is no dependable free, keyless public WebRTC signalling service. *Falsified if* one is found with a
  service promise. **Held** (P, S): Yjs's own defaults moved host three times and failed in 2023 and 2026; MDN tells
  developers to use their own servers.
- **T3** Two offline copies can be merged by exchanging one file each way, with no server. *Falsified if* the merge
  loses an edit or the copies differ afterwards. **Held** for Yjs, Automerge and a plain id-keyed merge (experiment E3).
- **T4** A team's existing BCF server can be called directly from the app on Pages. *Falsified if* the server sends no
  CORS headers for its BCF API. **Falsified** for OpenProject (P, its code and its docs).
- **T5** A 20-topic BCF report with snapshots fits easily in a share sheet or a mail (under 10 MB). **Held** with
  1024 x 768 images (0.8 to 4.4 MiB, E2); full-resolution iPad photos would break it (estimate, U).
- **T6** IndexedDB on iPad Safari keeps a field report safely between visits. *Falsified if* storage is evicted
  routinely. **Partly falsified** (P): in a Safari tab, ITP deletes all script-writable storage after 7 days of Safari
  use without interaction with the site; a Home Screen web app is exempt.

## 3. Method

**Search log** (where, query, kept / set aside):

| # | Where | Query or path | Kept | Set aside |
|---|---|---|---|---|
| 1 | GitHub raw, mdn/browser-compat-data main | `api/Navigator.json`, `api/Window.json`, `api/StorageManager.json`, `api/RTCDataChannel.json`, `api/FileSystemHandle.json`, `api/BarcodeDetector.json`, `html/elements/input/file.json` | Safari / iOS support versions | |
| 2 | MDN | Navigator.share | requirements, exceptions, the type list (Chromium's) | |
| 3 | GitHub raw, w3c/web-share | `index.html` | transient activation, NotAllowedError, hostile-share wording | |
| 4 | web search | WebKit navigator.share files zip allowed types | pointers to bugs 198606, 261498, 207491 | web.dev summaries (Chromium-centred) |
| 5 | GitHub raw, WebKit/WebKit main | `Source/WebCore/page/Navigator.cpp`, `ShareDataReader.cpp`, `LocalDOMWindow.cpp`, `Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml` | canShare / share code, 5 s activation, file-share preference | |
| 6 | bugs.webkit.org | 198606, 261498, 234566 | history, iOS 17 share-sheet regression, file input behaviour | |
| 7 | rfc-editor.org | RFC 6068 text | sections 2, 4, 7 | |
| 8 | webkit.org | blog 14403 (2023), blog 10218 (2020), tracking-prevention page, WWDC25 post (p=16993) | quotas, eviction, persist(), Home Screen | idownloadblog, heise, MacRumors (secondary) |
| 9 | inkandswitch.com | Local-first software essay | ideals, CRDT, networking limits | |
| 10 | npm into the scratch folder | yjs 13.6.33, @automerge/automerge 3.5.0, y-indexeddb 9.0.12, jszip 3.10.2, qrcode 1.5.4, esbuild 0.28.2 | licences, sizes, the QR capacity table, the merge test | jszip (dual MIT / GPL; not needed, we have our own zip writer) |
| 11 | GitHub raw, yjs/y-webrtc | `README.md`, `src/y-webrtc.js` | default signalling hosts | |
| 12 | github.com (fetch tool) | y-webrtc issues 43, 73 | public servers down 2023, 2026 | the gh API refused this repository from here |
| 13 | MDN | WebRTC Signaling and video calling | signalling unspecified, "use your own" STUN/TURN | |
| 14 | web search | WebRTC TURN percentage NAT traversal | webrtcHacks / callstats 2016, Tailscale 2020 | vendors' blogs (metered.ca etc.), medium post (403) |
| 15 | github.com | cjb/serverless-webrtc | manual signalling exists | |
| 16 | GitHub raw | buildingSMART/BCF-API `release_3_0` README, foundation-API `release_1_1` README | auth, CORS, topologies | |
| 17 | openproject.org docs | BCF REST API page; API and webhooks admin page | version 2.1, OAuth, "CORS not implemented"; CORS setting | |
| 18 | GitHub raw, opf/openproject dev | `LICENSE`, `config/initializers/rack-cors.rb` | GPL-3.0; CORS paths | |
| 19 | docs.github.com | contents API, CORS page | token required, CORS any origin | |
| 20 | support.apple.com | 119857 (AirDrop) | Share then AirDrop, 10-minute Everyone | iPad guide page (table of contents only) |
| 21 | the app's code | `src/js/engine/workflow/wf-store.js`, `io/export-set.js`, `annotation/annotation-pick.js`, `runtime/*/bcf.js` | ids, zip writer, mailto, BCF 2.1 writers | |

**Experiments** (scripts in `docs/research/experiments/field-report/`, outputs beside them, `.out.txt`):
E1 `teammates-browser.cjs` (snapshot sizes; a WebRTC offer's size for QR signalling), E2 `teammates-bcf-size.cjs`
(a 20-topic BCF zip), E3 `teammates-merge.mjs` (two offline copies merged by Yjs, Automerge, and no library).
Environment: Linux, Node 22.23.5, headless Chromium 158.0.8127.88 (Playwright 1.63.0). E3 ran three times, identical.
**Not testable here:** iPad Safari itself, AirDrop, the Files app, a real NAT. Those facts rest on WebKit's code and
Apple's and WebKit's pages, as said per finding.

**Independent check:** not yet; this note is input to `second-reader.md`.

## 4. Findings, by option

### 4.1 A file through the share sheet (Web Share API with files)

| # | Fact | Level | Source |
|---|---|---|---|
| F1 | `navigator.share` in Safari since 12.1; the `files` member of share and canShare since Safari 14; iOS Safari mirrors desktop Safari. | P | BCD `api/Navigator.json` [R1] |
| F2 | WebKit turned file sharing on everywhere Web Share Level 1 is on in changeset 267762 (bug 217105), January 2021; it had shipped off by default in iOS 14.0. So iOS / iPadOS 14.5-era and later. | S (bug comments; Apple does not announce dates, said there) | WebKit bug 198606 [R6] |
| F3 | WebKit's preference `WebShareFileAPIEnabled` is true on `PLATFORM(COCOA)` (iOS, iPadOS, macOS), false on watchOS and tvOS. | P | `UnifiedWebPreferences.yaml` [R5] |
| F4 | WebKit's `canShare` has **no file-type list**: it returns true whenever files are present and the document may share (permission policy, fully active). Chromium's list (MDN's "shareable file types": PDF, images, audio, video, text, CSV, HTML; no zip, no JSON) does not apply to Safari. | P | `Navigator.cpp` lines 153-164 [R5]; MDN [R2] |
| F5 | `share()` rejects with NotAllowedError unless the window has transient activation, which it consumes; in WebKit the activation lasts **5 seconds** (`defaultTransientActivationDuration { 5_s }`). So the zip must be ready, or nearly, when the person taps Send; a long build after the tap fails. | P | `Navigator.cpp` 185; `LocalDOMWindow.cpp` 207, 1603 [R5]; W3C spec [R3] |
| F6 | WebKit passes each file to the share sheet as **its name and bytes** (`RawFile{fileName,fileData}`), not its MIME type. The receiving apps offered depend on what iOS infers from the name. A WebKit bug (iOS 17, open, no engineer reply) reports fewer target apps than iOS 16 for a typed file (GPX), consistent with this. So use common extensions (`.zip`, `.bcfzip` only if tested, `.json`, `.pdf`, `.jpg`). | P (code), S (bug report), U (which apps appear for `.bcfzip`) | `ShareDataReader.cpp` [R5]; bug 261498 [R7] |
| F7 | One share at a time (InvalidStateError if one is pending); third-party iframes need `allow="web-share"`. Our sister apps run in frames: the Send button must call share in the top page. | P | `Navigator.cpp` 175-182 [R5] |
| F8 | AirDrop is reached from the share sheet ("tap the Share button, then tap AirDrop"); both devices need Wi-Fi and Bluetooth on and nearby; "Everyone for 10 Minutes" reverts after 10 minutes (iOS 16.2+). Where received files land is not on that page. | S (Apple support, one page; not tested here) | Apple 119857 [R20] |
| F9 | Safari's `<input type=file>` on iOS offers "Photo Library", "Take Photo or Video" and "Choose File" (the Files app, iCloud Drive and any file provider). Custom extensions in `accept` have been reported to grey files out on iOS; the app's open input lists `.bcfzip`. | S (WebKit bug reports, not engineer statements) | bug 234566 [R8]; app `ui/build-ui.js:151` |

Counter-evidence searched: WebKit bugzilla for share regressions (found 261498, above); Chromium's type list (does not
apply to WebKit, F4). Confidence: **high** that an iPad can share a zip from the page (code read, shipped since 2021);
**medium** on which apps the sheet offers for a given extension (device test needed).

**mailto with an attachment is not possible.** RFC 6068 defines `mailto:` header fields and a `body` that is "the
content for the first text/plain body part"; no base64 or other encoding is applied, "header fields related to message
encoding ... MUST be ignored", and clients SHOULD NOT create a message with dangerous header fields; there is no
attachment field (P, RFC 6068 sections 2, 4, 7 [R9]). The app already builds `mailto:` links for contacts
(`wf-store.js:93`, `bimWfMailto`): fine for a text summary, never for the file. Mail with the file goes through the
share sheet's Mail target instead. Confidence high.

**Download and upload** always work: the app downloads with an `<a download>` and an object URL
(`annotation-pick.js:195`, `bimTriggerDownload`); on iPadOS Safari that goes to Downloads in the Files app, from where the
person can send it by any app. This is the fallback when `navigator.share` is missing or refused.

### 4.2 Peer to peer (WebRTC data channels)

| # | Fact | Level | Source |
|---|---|---|---|
| W1 | RTCDataChannel in Safari since 11 (iOS mirrors). | P | BCD [R1] |
| W2 | "WebRTC doesn't specify a transport mechanism for the signaling information"; MDN: "You should always use STUN/TURN servers which you own, or which you have specific authorization to use." | P | MDN [R10] |
| W3 | Yjs's WebRTC provider needs a signalling server; its README advertises "public signaling servers"; the code's default is now `wss://y-webrtc-eu.fly.dev`. Its earlier defaults (`signaling.yjs.dev`, two herokuapp hosts) were down in February 2023 (issue 43; the maintainer had moved providers that "had gone out of business, failed regularly, or changed focus"); from here today `signaling.yjs.dev` has no DNS record and the herokuapp hosts answer 404. In April 2026 (issue 73) the fly.dev default connected but relayed nothing; closed without a fix, the advice being to run your own. | P (code, our probes), S (issue threads via the fetch tool) | [R11] [R12] [R13] |
| W4 | Manual signalling exists: serverless-webrtc exchanges offer and answer "manually by the users, for example via IM". | S (README via fetch tool; licence not named on the page) | [R14] |
| W5 | Measured (E1): Chromium's offer with one data channel and no STUN server is 586 to 587 bytes of SDP, 425 to 429 deflated, about 570 characters in base64url, with one (mDNS-obscured) host candidate. A QR code holds 2,331 bytes at version 40 level M, 666 at version 20 level M (qrcode 1.5.4's table). So an offer fits a mid-size QR; the answer needs a second code the other way. | P (measured) | E1; qrcode [R15] |
| W6 | Without STUN, a Chromium host candidate is an mDNS `.local` name, so the link works only on one local network; with a public STUN server (Google's are widely used but MDN calls using them without authorisation "bad form") more peers connect, but not all. | P (E1), S | MDN [R10] |
| W7 | Without a relay, a share of connections fails: callstats.io saw 22 % of conferences needing a TURN relay (Jan 2015 to Feb 2016, 100+ customers); Tailscale estimates basics give direct paths "over 90 % of the time" and that two hard NATs succeed about 0.01 % of the time; carrier-grade NAT (an iPad on cellular) needs hairpinning or a relay. No free keyless TURN exists (Tailscale: "no open TURN servers"). | S (two practitioners, different years; no recent independent study found) | [R16] [R17] |
| W8 | Safari's BarcodeDetector is behind a preference flag (Safari 17), so reading a QR on the iPad would need a vendored decoder. | P | BCD [R1] |
| W9 | Kleppmann et al.: peer-to-peer "is not production-ready", NAT traversal unreliable, and both peers must be online at once (the "closed-laptop" problem). | P (the essay) | [R18] |

Conclusion: WebRTC suits two people standing together; it adds nothing that AirDrop does not already do on an iPad, and
it fails for the case that matters (a teammate in the office while the inspector is on site). Confidence high.

### 4.3 Local-first merging (CRDTs) by exchanged files

| # | Fact | Level | Source |
|---|---|---|---|
| C1 | Yjs 13.6.33, MIT; lib0 (its dependency) MIT; y-indexeddb 9.0.12 MIT. Yjs bundled and minified: 93,528 bytes, **28,739 gzip**; y-indexeddb 1,702 gzip. | P (package.json, LICENSE, measured with esbuild) | npm [R19] |
| C2 | Yjs is "network agnostic"; its updates "are commutative and idempotent", may be applied "in any order and multiple times"; `encodeStateAsUpdate(doc, stateVector)` gives just what the other side lacks. | P (README in the package) | [R19] |
| C3 | Automerge 3.5.0, MIT; it is Rust compiled to WebAssembly: `automerge.wasm` 3,644,225 bytes, **1,136,568 gzip**; the IIFE build 5.0 MB. | P (measured) | npm [R19] |
| C4 | y-webrtc needs a signalling server (W3); y-indexeddb stores the doc in IndexedDB (and so is subject to 4.6). | P | [R11] [R19] |
| C5 | Kleppmann, Wiggins, van Hardenberg, McGranaghan, "Local-first software", Onward! 2019: seven ideals (no spinners; not trapped on one device; the network optional; seamless collaboration; the long now; security and privacy by default; ultimate ownership); CRDTs sync "over any channel", including a USB stick; concurrent changes to **the same property** still need the app or user to resolve; open problems: history growth, networking, schema evolution, permissions ("stop sharing" cannot recall copies), showing sync state. | P | [R18] |
| C6 | Measured (E3), three runs, identical: two copies from 5 shared items; A adds 3, B adds 2, both comment on item 1, A closes item 2 while B renames it, both set item 3's status differently. **All three methods converged** (10 items, both comments, item 2 both closed and renamed). The true conflict: Yjs silently kept B's value (higher client id); Automerge kept A's as the winner but **kept both** in `getConflicts`; the plain merge kept the later edit and **flagged** `i3.status`. File sizes: Yjs deltas 212 to 265 B, whole state 568 B; Automerge deltas 447 to 504 B, whole 893 B; plain JSON 836 B (no history). | P (measured) | E3 |
| C7 | The app's workflow ids are a per-project counter (`bimWfId`: `'w'+w.seq`, `wf-store.js:32`): two iPads editing copies of one project both make `w12`, so an id-keyed merge would wrongly join different items. Field-report items need random ids (or device-prefixed) from the start. | P (the app's code) | `wf-store.js:8,32` |

Counter-evidence: C5's own open problems (history grows; Yjs and Automerge keep tombstones); E3's Yjs result shows a
CRDT can lose a conflicting value silently, which is wrong for a report where "closed" versus "in progress" matters.
Confidence high that file-exchanged merges work; medium on the choice (the plain merge was tested on one scenario).

### 4.4 A team's own BCF server (BCF-API)

| # | Fact | Level | Source |
|---|---|---|---|
| B1 | BCF-API (buildingSMART, release 3.0) is REST + JSON over HTTPS; every implementation must implement the OpenCDE Foundation API first. | P | BCF-API README [R21] |
| B2 | Foundation API: authentication is OAuth 2.0 (authorization code, implicit, resource-owner password; client credentials "not supported"); it describes CORS headers servers put on responses "to work with browser based API clients". | P | foundation-API README 1.4, 2.2 [R22] |
| B3 | OpenProject (GPL-3.0) implements **BCF API 2.1** at `/api/bcf/2.1`, OAuth 2.0 only (authorization code, client credentials) with clients registered by an admin, scope `bcf_v2_1`; comments, paging, documents, events and dynamic client registration not supported; its compliance table says **CORS: not implemented**. | P (docs) | OpenProject BCF API page [R23] |
| B4 | OpenProject's CORS middleware covers only `/api/v3*` and `/oauth/*` when an admin enables CORS and lists origins (`*` refused): the BCF path gets no CORS headers, so a page on github.io cannot call it. Its API v3 (work packages, with attachments) could be called with CORS on and a user's token or OAuth. | P (code) | `rack-cors.rb` [R24]; admin guide [R25] |
| B5 | OpenProject's "BIM" features (BCF) sit in its BIM edition; whether the Community edition includes the BCF API is not on the page read. | U | [R23] |
| B6 | Commercial BCF servers (BIMcollab, Trimble Connect, Catenda) need paid accounts; not read in their own documents. | U | none read |

So: no BCF server is free, keyless and reachable from our page today; a team that already runs OpenProject could be
reached through API v3 (not BCF) once its admin allows our origin and gives each person a token. That is a server and an
account, against the standing choice and D5. Confidence high on OpenProject (code read); U on others.

### 4.5 Shared folders and hosted stores

| # | Fact | Level | Source |
|---|---|---|---|
| H1 | `showDirectoryPicker`, `showOpenFilePicker`, `showSaveFilePicker`: Safari `version_added: false` (iOS mirrors). Only the origin-private file system (`navigator.storage.getDirectory`, Safari 15.2) exists, which is private to the site, not a shared folder. | P | BCD [R1] |
| H2 | iCloud Drive (or any Files provider, e.g. a team's OneDrive, Google Drive or Dropbox app) is reachable for reading through `<input type=file>` "Choose File" (F9), and for writing only through the share sheet's "Save to Files" (F6). So a shared iCloud folder works as a manual mailbox: save into it, open from it. No automatic sync. | S | F6, F9 |
| H3 | GitHub as a store: writing a file needs a token with `repo` scope ("OAuth app tokens and personal access tokens (classic) need the repo scope"); the REST API allows CORS "from any origin". Keyed, and it puts tokens in the iPad's storage; rejected by the standing choice. Not tested from here (the proxy refuses writes to GitHub's API). | P (docs) | [R26] [R27] |
| H4 | Google Drive's and Dropbox's web pickers need a developer key or app key registered to our origin. | U (not read; to confirm if ever proposed) | none read |

### 4.6 iPad Safari storage facts that matter

| # | Fact | Level | Source |
|---|---|---|---|
| S1 | Since Safari 17 (iOS 17, iPadOS 17, macOS Sonoma), a browser app's origin quota is up to 60 % of the disk, overall 80 %; other apps' web views 15 % and 20 %; cross-origin frames 10 % of the main frame's origin quota; Safari 17 no longer prompts for more space. | P | WebKit blog 14403, Sihui Liu, 2023-08-10 [R28] |
| S2 | ITP deletes "all cookies created in JavaScript and all other script-writeable storage" (IndexedDB, LocalStorage, Service Worker registrations and cache, ...) after **7 days of Safari use** with no user interaction (click, tap, key; scrolling does not count) on the site. A Home Screen web app's first-party domain is **exempt**. | P (two WebKit pages, 2020 and the current tracking-prevention page, agree) | [R29] [R30] |
| S3 | `navigator.storage.persist()` and `persisted()` since Safari 15.2; `estimate()` since 17. WebKit "grants a request based on heuristics like whether the website is opened as a Home Screen Web App"; persistent origins are excluded from eviction. | P | BCD [R1]; [R28] |
| S4 | iPadOS 26: "By default, every website added to the Home Screen opens as a web app"; the user can turn off "Open as Web App". | P | WebKit WWDC25 post, 2025-06-09 [R31] |
| S5 | The sister apps run in frames; a cross-origin frame gets 10 % of the quota (S1). Ours are same-origin (vendored under `runtime/`), so this does not bite. | P (S1) plus the app's layout | |

Consequence for field reports: an inspector who opens the app in a Safari tab and leaves it for a week of Safari use
can lose unsent reports. Add to Home Screen (S2, S4) and a persist() request (S3) protect it; and a report that has been
sent as a file is safe in the teammate's hands either way. Confidence high.

## 5. The alternatives compared

Criteria stated first: what the owner's standing choices require (free, keyless, no server of ours, offline, vetted
licence) and what the field needs (iPad Safari, privacy of site photos, merging two people's edits, size).

| Option | Cost | Server or account? | Offline | iPad Safari | Privacy | Conflicts | Licence | Size added |
|---|---|---|---|---|---|---|---|---|
| **1a. File via share sheet** (`navigator.share` files: AirDrop, Mail, Messages, Files, chat apps) | free | none of ours; the person's own mail or chat | create offline, send when a channel exists (AirDrop needs none) | yes, iPadOS 14.5-era and later (F1, F2) | the person chooses each recipient; no third party of ours | merge on import (4.3) | ours | ~0 (zip writer exists) |
| 1b. Download / open file | free | none | yes | yes (Downloads, Files) | as 1a | as 1a | ours | 0 |
| 1c. mailto with attachment | | | | **impossible** (RFC 6068) | | | | |
| 2a. WebRTC + public signalling (y-webrtc) | free | a third party's signalling host, unpromised | no (both online at once) | yes (Safari 11) | encrypted with a room password; metadata to the host | Yjs | MIT | 29 KB + y-webrtc |
| 2b. WebRTC + QR / copy-paste signalling | free | none | LAN or STUN only; both present | yes, plus a QR decoder (W8) | good | any | MIT decoder | ~50 KB |
| 3a. CRDT (Yjs) over files | free | none | yes | yes | as 1a | automatic; same-field conflicts silently resolved (E3) | MIT | 29 KB gzip |
| 3b. CRDT (Automerge) over files | free | none | yes | WebAssembly yes | as 1a | automatic, both values kept | MIT | **1.1 MB gzip** |
| 3c. Plain merge by random id (no library) | free | none | yes | yes | as 1a | latest edit wins per field, conflicts listed for the person (E3) | ours | a few KB of ours |
| 4. Team's BCF server (OpenProject) | the team's | **yes**: server, account, OAuth client, admin CORS | no (sync needs it) | BCF path **blocked by CORS** (B4) | the team's server | server-side | GPL server, not shipped | adapter |
| 5a. Shared folder (File System Access) | | | | **not in Safari** (H1) | | | | |
| 5b. iCloud / Files folder by hand | free (iCloud tier) | an Apple ID (the person's own) | yes | yes (F9, H2) | Apple / provider | merge on import | | 0 |
| 5c. GitHub as a store | free | **token** | no | yes (CORS) | public repo risk | git | | adapter |

**Recommendation: 1a with 1b as its fallback, 3c for merging, the file in BCF 2.1 with a JSON sidecar.**

1. It is the only row with no server and no key that works on iPad Safari for a teammate who is not standing beside you.
2. BCF 2.1 is what MarkupCraft, BimCraft and ModelCraft already write (`runtime/markupcraft-app/0.13.0/assets/apps/markupcraft/0.13/bcf.js`:
   BCF 2.1, its own stored zip, name-based GUIDs so re-export gives the same topics), so other BIM tools can read the
   report; the field-specific data (pin's element id and offset, weather, crew) goes in a sidecar JSON inside the same
   zip, which BCF readers ignore. (Whether BCF holds the pin is `practice.md`'s question, H2.)
3. A plain merge matched the CRDTs on the test and, unlike Yjs, showed the conflict to the person; reports are small,
   discrete records (items, comments, photos), not text edited by keystroke, which is where CRDTs earn their weight.
   Comments and photos are append-only by random id; fields are latest-wins with the losing value listed.
4. It keeps D5's intent (nothing leaves the browser on its own): the person sends each file, as they would a PDF.

**What would change it:** a team that must see each other's pins live (then 4 with a server the owner accepts, or 2a
with a signalling host the owner accepts); a report edited by several people at once in one text (then Yjs, 3a); a
WebKit change adding a type filter to file sharing (then test `.zip` again).

## 6. The experiments

- **E1** `teammates-browser.cjs`, Chromium 158, one run (deterministic drawing): model-like snapshot 1024 x 768 PNG
  40,206 B, JPEG q0.8 49,544 B; photo-like (noise) PNG 1,625,909 B, JPEG q0.8 188,736 B. WebRTC offer, one data channel,
  no STUN: 586 to 587 B SDP, 425 to 429 B deflate-raw, ~570 B base64url, 1 candidate (two runs).
- **E2** `teammates-bcf-size.cjs`, 20 topics, each markup.bcf (1,233 B, 646 deflated) with two comments and a
  viewpoint.bcfv (486 B): A, a model PNG per topic: **834,911 B (0.80 MiB)**; B, a model JPEG per topic: 1,021,673 B
  (0.97 MiB); C, a model PNG and a site photo JPEG per topic: **4,623,204 B (4.41 MiB)**. Python's `zipfile.testzip()`
  found no error in C (101 entries). The XML is under 3 % of the zip: photos decide the size.
- **E3** `teammates-merge.mjs`, three runs, identical: see C6.

What E2 does not show: a real iPad photo (12 MP, typically 2 to 5 MB as JPEG or HEIC; U, not measured here). Twenty of
those would be 40 to 100 MB, past mail limits; the report should store photos downscaled (2048 px long side) and keep
the originals on the iPad unless asked.

## 7. Edges

- The tap that sends must not wait more than 5 s for the zip (F5): build it when the report is saved, not on Send.
- `navigator.share` missing (an old iPad, Firefox on a desktop) or refused (AbortError when the person cancels: not an
  error to toast; NotAllowedError when activation was lost): fall back to download.
- In a sister app's frame, `share()` is refused unless the frame has `allow="web-share"` (F7).
- The same report imported twice: the merge must be idempotent (by id), as E3's third-copy check shows for Yjs.
- Item ids from the per-project counter collide across devices (C7).
- A file sent from a newer app version with fields an older one lacks: `bimWfClean` already drops unknown fields
  (`wf-store.js:12`), which would lose them on re-export; the sidecar should keep unknown fields.
- Safari tab versus Home Screen: 7-day eviction only in the tab (S2).
- `accept` with custom extensions on iOS (F9): test `.bcfzip` and `.bcf` on a device; offer `.zip` as well.

## 8. What the app already has

- `src/js/engine/workflow/wf-store.js:1-4`: D5, local only. `:8` `bimWfNew` (issues, notes, contacts, calls). `:32`
  counter ids. `:93` `bimWfMailto` (text only). `:101` issue zip names.
- `src/js/engine/workflow/wf-records.js:16,122`: "issue a set": a numbered zip, downloaded.
- `src/js/engine/io/export-set.js:57`: our stored-zip writer (no library), `:18` the export set includes BCF.
- `src/js/engine/annotation/annotation-pick.js:195`: `bimTriggerDownload`.
- `src/js/engine/ui/build-ui.js:151`: the open-file input accepts `.bcf,.bcfzip`.
- `src/js/engine/io/file-save.js:141-171`: gzip with `CompressionStream`.
- `runtime/{markupcraft,bimcraft,modelcraft}-app/0.13.0/.../bcf.js`: BCF 2.1 writers (Apache-2.0); MarkupCraft also
  `bcf-read.js`.
- No `navigator.share` anywhere in `src/` (grep, 2026-12-14).

## 9. Risks and threats to validity

- Nothing was run on an iPad; iPad behaviour rests on WebKit's source (main branch, 2026-12-14, which may be ahead of
  the shipped Safari) and WebKit's and Apple's pages.
- Which apps the share sheet offers for `.zip` / `.bcfzip` is unknown (F6, bug 261498).
- The NAT figures are old (2016) or estimates (2020).
- E3 is one scenario; deletions and a third device were not tested for the plain merge.
- OpenProject's docs and code agree on CORS today; a later release could add it.

## 10. Still open (U)

- B5 (OpenProject's edition with BCF), B6 (commercial servers), H4 (Drive / Dropbox keys): not read; none would be
  chosen under the standing choices.
- Where AirDrop puts a received `.zip` on iPadOS 26, and whether Safari can open it straight back into the app (a
  device test).
- iPad photo sizes (section 6).

## 11. The owner's decisions

1. **D5 narrowed?** May a field report leave the iPad as a file the person sends through the share sheet (AirDrop,
   Mail, Messages, Files, their chat app)? Nothing is sent automatically, no server of ours. (Recommended: yes.)
2. **The format:** BCF 2.1 zip with our JSON sidecar (recommended), or the whole project file?
3. **Merging:** the plain merge with conflicts shown (recommended, no library), or Yjs (MIT, 29 KB gzip, conflicts
   resolved silently)?
4. **A team server, later?** Calling a team's own server (OpenProject API v3, its admin enabling CORS for our origin,
   each person a token) would break "no account" and D5. Rule it out, or keep it as a later, opt-in phase?
5. **Photos:** downscale to 2048 px in the report (recommended), or keep originals (reports of 40 to 100 MB)?
6. **Home Screen:** should the app ask the inspector to add it to the Home Screen and request persistent storage, so
   unsent reports survive ITP's 7-day rule?

## 12. References

| # | What | URL | Read | Level |
|---|---|---|---|---|
| R1 | MDN browser-compat-data, main branch | https://github.com/mdn/browser-compat-data (raw: `api/Navigator.json`, `api/Window.json`, `api/StorageManager.json`, `api/RTCDataChannel.json`, `api/FileSystemHandle.json`, `api/BarcodeDetector.json`, `html/elements/input/file.json`) | support entries for share, canShare and their files member; pickers; persist/estimate/getDirectory; RTCDataChannel; BarcodeDetector | P |
| R2 | MDN, Navigator: share() | https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share | requirements, exceptions, shareable file types | P (for the spec's behaviour); the type list is Chromium's |
| R3 | W3C Web Share API, editor's draft source | https://raw.githubusercontent.com/w3c/web-share/main/index.html | share() steps, NotAllowedError, transient activation | P |
| R4 | (unused number) | | | |
| R5 | WebKit source, main | https://github.com/WebKit/WebKit: `Source/WebCore/page/Navigator.cpp` (153-240), `ShareDataReader.cpp`, `LocalDOMWindow.cpp` (207-231, 1603-1608), `Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml` (WebShareFileAPIEnabled) | as cited | P |
| R6 | WebKit bug 198606, Implement Web Share API Level 2 | https://bugs.webkit.org/show_bug.cgi?id=198606 | history, comments 2020-2021 | S |
| R7 | WebKit bug 261498, iOS 17 share sheet missing apps | https://bugs.webkit.org/show_bug.cgi?id=261498 | report and comments | S |
| R8 | WebKit bug 234566, file input | https://bugs.webkit.org/show_bug.cgi?id=234566 | report | S |
| R9 | RFC 6068, The 'mailto' URI Scheme (2010) | https://www.rfc-editor.org/rfc/rfc6068.txt | sections 2, 4, 7 | P |
| R10 | MDN, Signaling and video calling | https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Signaling_and_video_calling | signalling and ICE servers | P |
| R11 | y-webrtc README and source | https://github.com/yjs/y-webrtc (raw `README.md`, `src/y-webrtc.js` line 601) | signalling, defaults | P |
| R12 | y-webrtc issue 43 | https://github.com/yjs/y-webrtc/issues/43 | thread (fetch tool digest) | S |
| R13 | y-webrtc issue 73 | https://github.com/yjs/y-webrtc/issues/73 | report (fetch tool digest) | S |
| R14 | serverless-webrtc | https://github.com/cjb/serverless-webrtc | README (fetch tool digest) | S |
| R15 | qrcode 1.5.4 (MIT), npm | https://www.npmjs.com/package/qrcode | `lib/core/version.js` getCapacity | P (as a reprint of ISO/IEC 18004's table: S for the standard) |
| R16 | Lumiaho and Singh, callstats.io, on webrtcHacks, 2016-04-08 | https://webrtchacks.com/usage-stats/ | TURN 22 %, TCP 9 % | S |
| R17 | Anderson, How NAT traversal works, Tailscale, 2020-08-21 | https://tailscale.com/blog/how-nat-traversal-works | hard NAT, CGNAT, relays, estimates | S |
| R18 | Kleppmann, Wiggins, van Hardenberg, McGranaghan, Local-first software, Onward! 2019 | https://www.inkandswitch.com/essay/local-first/ | ideals, CRDTs, networking, open problems | P |
| R19 | yjs 13.6.33, lib0 0.2.121, y-indexeddb 9.0.12, @automerge/automerge 3.5.0 (npm, scratch folder, never the repo) | https://github.com/yjs/yjs, https://github.com/automerge/automerge | package.json licences, README (Yjs 906-990), sizes measured | P |
| R20 | Apple, Use AirDrop on your iPhone or iPad | https://support.apple.com/en-us/119857 | sending, requirements, 10-minute setting | S |
| R21 | buildingSMART BCF-API, release_3_0 | https://github.com/buildingSMART/BCF-API (raw README) | 1, 1.1, 1.2 | P |
| R22 | buildingSMART OpenCDE Foundation API, release_1_1 | https://github.com/buildingSMART/foundation-API (raw README) | 1.4 CORS, 2.2 auth | P |
| R23 | OpenProject, BCF REST API | https://www.openproject.org/docs/api/bcf-rest-api/ | version, auth, compliance table | P |
| R24 | OpenProject source, dev | https://github.com/opf/openproject (raw `LICENSE`, `config/initializers/rack-cors.rb`) | GPL-3.0; CORS resources | P |
| R25 | OpenProject, API and webhooks settings | https://www.openproject.org/docs/system-admin-guide/api-and-webhooks/ | CORS, tokens | P |
| R26 | GitHub REST, create or update file contents | https://docs.github.com/en/rest/repos/contents | token scope | P |
| R27 | GitHub REST, CORS | https://docs.github.com/en/rest/using-the-rest-api/using-cors-and-jsonp-to-make-cross-origin-requests | CORS any origin | P |
| R28 | Sihui Liu, Updates to Storage Policy, WebKit, 2023-08-10 | https://webkit.org/blog/14403/updates-to-storage-policy/ | quotas, eviction, persist(), estimate() | P |
| R29 | John Wilander, Full Third-Party Cookie Blocking and More, WebKit, 2020-03-24 | https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ | 7-day cap section | P |
| R30 | WebKit, Tracking Prevention in WebKit | https://webkit.org/tracking-prevention/ | 7-day cap, Home Screen exemption | P |
| R31 | WebKit, News from WWDC25: WebKit in Safari 26 beta, 2025-06-09 | https://webkit.org/?p=16993 | Home Screen web apps | P |
| E1-E3 | Our experiments | `docs/research/experiments/field-report/teammates-*.{cjs,mjs}` and `.out.txt` | | P |
