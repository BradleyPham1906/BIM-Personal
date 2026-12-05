# V336 draft: 2D drafting, documentation and quantities (CadCraft, DetailCraft, MarkupCraft, TakeoffCraft)

Scope of this part: the app's own drafting (drawing/, annotation/, layers/, sheets/, views/, assets/ blocks, io/ DXF and
DWG, the V249 to V265 drafting commands) against getcadcraft's CadCraft, DetailCraft, MarkupCraft and TakeoffCraft, and
against what BimCraft 0.11.0 (vendored) already has. Read 2026-12-05. Evidence: P = read here in the primary source
(path given); S = dependable secondary, gap said; U = pointer only.

## 1. Scope and method

Read: each app's README.md, THIRD_PARTY.md, TRADEMARKS.md (CadCraft's), PROVENANCE.md (CadCraft's), the head comment of
about 15 source files per app (`git show HEAD:app/<file>`, one blob each); Studio's `hub/route.js`, `hub/handoff.js`,
`pack/suite.mjs`; the app's `src/js/engine/hub/manifests.js`, `bim/bimcraft-app.js`, `runtime/MANIFEST.json`,
`docs/research/research-cadcraft-gap.md`, `research-dwg-library.md`; BimCraft's vendored files named below.

Search log:

| # | Where | What | Found |
|---|---|---|---|
| 1 | `up/<app>.files` | app/ top-level JS and folders | CadCraft 469 top-level JS + dwg/ lisp/ walls/ plan2d/ ... and 49 add-ons; DetailCraft 112; MarkupCraft 141; TakeoffCraft 138 (P) |
| 2 | `git log -1` in each clone | heads | cadcraft 78b478b (2026-11-30), detailcraft dd93d4b (2026-12-02), markupcraft 5197d49, takeoffcraft b0a0a2f (2026-11-30) (P) |
| 3 | `git ls-tree HEAD app/dwg/` vs `git hash-object` of BimCraft's vendored `dwg/` | is CadCraft's DWG the app's cc-dwg? | 37 files; 29 byte-identical, 7 changed (write side: write.js, objects-write.js, container-write.js, mleader-write.js, model-pack.js, spline-fit.js, dynblock-read.js), 1 only in CadCraft (`dynblock-write.js`) (P) |
| 4 | `runtime/MANIFEST.json` | the app's cc-dwg | `cc-dwg/e36a94d/bim-dwg.min.js`, 315,128 bytes, from getcadcraft/bimcraft@e36a94d `tests/lib/dwg` (P) |
| 5 | Studio `hub/route.js` ROUTES | who opens what | dwg/dxf: cadcraft first, then bimcraft; pdf: markupcraft or takeoffcraft (ask); nc1/nc: detailcraft; ifc: bimcraft, detailcraft; takeoff.json: takeoffcraft (P) |
| 6 | grep BimCraft vendored `*.js` for `handoffUrl`, `DETAILCRAFT`, `takeoff` | BimCraft's own hand-offs | `dwg-open-ui.js:249` editDrawing (DWG to the drafting app), `:256` handIfc (IFC to the detailing app), `input-bimcraft.js:297` command `DETAILCRAFT`, `rsu-takeoff.js:53` and `res-takeoff.js` (plan PDF with the takeoff embedded, to TakeoffCraft) (P) |
| 7 | grep BimCraft for `nc1|DSTV`, `rebar`, `revcloud|redline`, `calibrat` | does BimCraft do the sister apps' work? | no NC1 writer (2 hits are EXR/render words); rebar only in the pool add-on and carbon/takeoff packs; no PDF markup; calibration only in 3D-print add-ons (P) |
| 8 | grep app `src/js/engine` for pdfjs, MLEADER, LAYERSTATE, PUBLISH, SHEETSET, PDFATTACH, DATAEXTRACTION, DIMREASSOCIATE, XCLIP, lisp, shx, dynamic block, DSTV, BCF | the app's own gaps | none of these found; BEDIT, XATTACH, DONUT, WIPEOUT, DIMSTYLE, DIMBASELINE, ATTDEF, MASSPROP, QUICKCALC, OVERKILL, MATCHPROP, LAYISO, EXPORTDWG, REVCLOUD found (P) |
| 9 | `wc -l` app drafting folders | size of "ours" | drawing 5,135; annotation 1,517; layers 1,895; sheets 7,613 (most is presentation boards); views 1,213; assets 2,403; io 3,836 lines (P) |
| 10 | BimCraft `assets/vendor/` vs CadCraft THIRD_PARTY.md | shared libraries | every CadCraft library (CoolProp 6.6.0, RDKit 2026.9.1, PDF.js 6.3.289, three 0.186.1, Manifold 3.5.4, Proj4 2.22.0, web-e57 1.2.0, laz-perf 0.0.7, noble-*) is already in BimCraft's edition at the same version (P) |
| 11 | `gh api .../releases/latest` | release zip sizes | refused (repository not enabled for this session); sizes stay U |

Not read: the running apps, their help pages, CadCraft's 1,600 add-on files, release zips.

## 2. Inventory

All four: Apache-2.0 (P: README "License"), version 0.12.1 in each README (P), own code ("We do not copy code from other
projects", CadCraft PROVENANCE.md, P). Names are trademarks of The Data Design Group, Inc.; a fork that changes code must
rename and drop the logo (CadCraft TRADEMARKS.md, P). Browser edition: yes for each, a `<app>-browser-edition-v0.12.1.zip`
in GitHub Releases or built from a clone (README, P; size U). Studio packs all eight in one origin, apps under
`apps/<slug>/`, shared folders, "Every app at the same build" (`pack/suite.mjs` head, P). Hand-off between apps: IndexedDB
`cadcraft-handoff`, store `files`, page opened at `?handoff=<uuid>` (`hub/handoff.js`, P); the app already speaks this
protocol to BimCraft (`src/js/engine/bim/bimcraft-app.js` head, P).

**CadCraft** (AutoCAD-style 2D drafting and documentation; README, P). Libraries: CoolProp, laz-perf, Liberation Sans,
Manifold, noble-*, PDF.js, Proj4js, RDKit, three.js, web-e57, Bootstrap, fonts; all MIT, BSD-3, Apache-2.0, OFL-1.1; earcut
(ISC) followed in `app/m3d/earcut.js` (THIRD_PARTY.md, P). By area (file heads, P):
- Command line and automation: `commands.js`, `aliases.js`, `macro.js`, an AutoLISP interpreter with DCL dialogs and VLA
  (`app/lisp/`, 20 files), `appload.js`, `cuix.js`.
- Drawing core: `doc.js`, `geom2d.js`, `spline.js`, `conic.js`, `region2d.js`, `tancircle.js`, `gcons.js` + `gsolve.js`
  (2D constraint solver), `ucs.js`, `isodraft.js`.
- Annotation: `dims.js`, `dimkinds.js`, `dimstyles.js`, `dims-assoc.js` (DIMREASSOCIATE, DIMBREAK), `dims-ors.js`,
  `leader.js`, `mleader-edit.js` (MLEADEREDIT, ALIGN, COLLECT), `mtext*.js`, `textstyles.js`, `shx*.js` (compiled SHX fonts),
  `annoscale.js`, `fields.js` (text that updates), `tables*.js` (table objects with formulas), `keynotes.js`, `hatch*.js`
  (gradient, trim, library, PAT files).
- Blocks and references: `blocks-*.js`, `dyn-blocks.js`, `blockparams*.js`, `paramblock*.js` (dynamic and parametric blocks),
  `attedit.js`, `wblock.js`, `xref.js`, `xclip.js`, `blocklib.js`, `dataextract.js` (DATAEXTRACTION, COUNTTABLE).
- Layers: `layerstates*.js`, `layerfilters*.js`, `layergroups.js`, `lockedlayers.js`, `linetypes.js`.
- Paper: `layout-ops.js`, `makeviewport.js`, `vpclip.js`, `pagesetup.js`, `plot.js` (vector PDF), `plotstyle.js`, `ctb.js`,
  `stb.js`, `sheetset*.js` (sheet sets, one PDF), `publish-set.js` (one DWG per sheet), `autosheet.js`, `sheetnum.js`.
- Files: `dwg/` (cc-dwg, read and write, newer than the app's; row 3 above), `dxf*.js` (ASCII, binary, R2000),
  `pdfunder.js` + `pdf-vector.js` (PDFATTACH, PDFIMPORT), `etransmit.js`, `recover.js`, `audit.js`, `gis-import.js`,
  `shapefile.js`, `geojson.js`, `e57.js`, `las.js`.
- Review: `drawing-compare.js` (DWGCOMPARE-style), `redline.js` (redline to revision, with MarkupCraft), `drawing-history.js`.
- Beyond 2D: `walls/` and `plan2d/` (2D smart walls, doors, windows, floors), `terrain.js` (to CivilCraft), `survey.js`,
  `pointcloud.js`, `model3d.js`, and 49 trade add-ons (`app/addons/`: electrical, hvac, piping, pid, substation, lighting,
  apparel, cabinet, pool ...).

**DetailCraft** (steel and rebar detailing; README, P). Libraries: noble-*, three.js, Bootstrap, fonts; earcut followed
(THIRD_PARTY.md, P). Areas (file heads, P): `model.js`, `build.js`, `profiles.js`; `connections.js` ("the two connections
DetailCraft builds", parametric); `nc1.js` (DSTV NC1 for I, channel, angle, HSS, plate, per the 7th edition 1998);
`shop.js` (single-part shop drawings), `drawings.js` (GA and assembly sheets, A4 to A1 and ANSI B to D), `dwgout.js` (sheets
as DWG/DXF), `marks.js`, `nest.js` (bar nesting with kerf), `rebar.js` (pad footing mats, starters, ASTM A615 #3 to #11,
bending schedule), `rc-detail.js`, `framing.js` (timber and light-gauge wall panels), `stair.js`, `foundation.js`,
`erection.js` (crane picks), `analysis.js` (frame solver), `clash.js`, `ifc-import.js` (IFC2X3/IFC4 through cc-ifc).
Add-ons: `regs`, `zeman`.

**MarkupCraft** (PDF plan review; README, P). Libraries: noble-*, pdf-lib 1.17.1 (MIT), PDF.js, tesseract.js 7.0.0 and
tessdata_fast 4.1.0 (Apache-2.0) (THIRD_PARTY.md, P). Areas (P): `model.js`, `shapes.js`, `redline.js`, `chest.js` (tool
chest, shared as JSON), `pdf-read.js`, `pdf-write.js` (marked-up copy via pdf-lib), `compare.js` (overlay two revisions),
`vecdiff.js`, `ocr.js`, `forms.js` (AcroForm), `textsearch.js`, `records.js` (RFIs, submittals, daily logs), `tasks.js`,
`bcf.js` (BCF 2.1 out), `issues-markup.js`, `permit.js` (BimCraft's permit review comments as notes), `titleblock.js`,
`signature-ui.js`, live sessions (`live*.js`).

**TakeoffCraft** (PDF quantity takeoff and estimating; README, P). Libraries: Manifold, noble-*, pdf-lib, PDF.js, three.js
(THIRD_PARTY.md, P). Areas (P): `pdfset.js`, `viewer.js`, `model.js` (items, assemblies, marks, scales, priced estimate),
`formula.js` (safe assembly formulas), `countall.js` + `autocount-*` (symbol counting), `cadcount.js` (exact counts from DWG/DXF
via cc-dwg), `roomfill.js`, `quantities/` (measurement methods, shared with BimCraft), `modeltakeoff/` (IFC model takeoff),
`rvt-reader.js` (what can be read of RVT), `prices.js` (price memory), `bid.js` (bid and proposal PDF), `carbon.js`
(embodied carbon, 5D table), `export.js` + `xlsx.js` (CSV, XLSX with live formulas), `embed.js` (takeoff inside the PDF),
17 trade packs (`app/packs/*.ccpack.json`; CC0 per BimCraft's `res-takeoff-packs.js` head, S).

## 3. Capability table

App = `src/js/engine/`; BC = BimCraft 0.11 vendored (`runtime/bimcraft-app/0.11.0/assets/apps/bimcraft/0.11/`).

| Capability | The app today | BimCraft | Sister app | Verdict |
|---|---|---|---|---|
| Object snaps, tracking, draw, modify (LINE..ELLIPSE, TRIM, FILLET, ARRAY, OVERKILL, DRAWORDER) | `drawing/`, `editing/` (V249, V250, V253, V265) | drafting lines, polylines, rectangles, hatch on a plan view only (`drafting.js`, `drafting-ui.js`) | CadCraft `commands.js`, `geom2d.js`, `arrays.js`, `overkill.js` | OVERLAP with the app's own (owner may hand over) |
| Dimensions, styles, baseline/continue/ordinate | `annotation/dimensions.js`, `dim-tools.js` (V258) | wall dimensions, autodim (`wall-dimensions.js`, `autodim.js`) | `dims*.js`, `dimstyles.js` | OVERLAP |
| Associative dimensions, DIMBREAK | none found (grep 8) | none found | `dims-assoc.js` | GAP filled by CadCraft |
| Multileaders, table objects, fields | leader only; schedules (`views/schedules.js`) | schedules, tables lib (`tables/`) | `mleader-edit.js`, `tables.js`, `fields.js` | GAP (CAD domain) filled by CadCraft |
| Text, MTEXT, styles | V254, V259 (six web fonts) | n/a | `mtext*.js`, `textstyles.js`, `shx*.js` (SHX) | OVERLAP; SHX is a GAP |
| Hatch (patterns, holes, DXF out) | `drawing/hatch*.js`, V261, V265 | drafting hatch regions | `hatch*.js`, `patfile.js`, gradient | OVERLAP |
| Blocks, attributes, BEDIT, XATTACH | `assets/blocks.js`, `block-attribs.js`, `block-editor.js`, `io/xref.js` (V260, V265) | families (building) | `blocks-*.js`, `attedit.js`, `xref.js`, `xclip.js` | OVERLAP; XCLIP a GAP |
| Dynamic / parametric blocks | none | none | `dyn-blocks.js`, `blockparams*.js`, cc-dwg `dynblock-*` | GAP filled by CadCraft |
| Layer manager, LAYISO set | `layers/` (V256) | layers of its own views | `layerstates*.js`, `layerfilters*.js` | OVERLAP; layer states and filters a GAP |
| Inquiry (ID, DIST, AREA, LIST, MASSPROP, CAL) | `annotation/inquiry*.js` (V255, V262) | measure | `lencalc.js`, `count.js`, `seltotals.js` | OVERLAP |
| Model/paper layouts, viewports | `sheets/layouts.js`, `viewports.js` (965 lines), `layout-tabs.js` | sheets of the building (`sheet` cap is BC's in the building domain, `hub/manifests.js`) | `layout-ops.js`, `makeviewport.js`, `vpclip.js` | OVERLAP (site domain) |
| Plot styles CTB/STB, page setups | plot by layer (`layers/plot-by-layers.js`) | `plotstyle/` folder | `ctb.js`, `stb.js`, `plotstyle.js`, `pagesetup.js` | GAP (CTB/STB files) filled by CadCraft |
| Sheet sets, publish (PDF, DWG per sheet) | none found | issue sets (`issue-set.js`) for the building | `sheetset*.js`, `publish-set.js` | GAP filled by CadCraft |
| Title blocks | sheets (site) | `title-block.js`, `title-designer.js`, `title-svg.js` | `sheetnum.js`, `autosheet.js` | ALREADY COVERED (BC for the building) |
| DXF read/write | `io/import-dxf.js`, `dxf-entities.js`, `dxf-export.js` (no `$ACADVER`, no handles: research-cadcraft-gap.md part 6) | `dxf-model.js` (read), `plan-dxf.js` (R2000 write) | `dxf*.js`, `dxf2000.js`, binary | OVERLAP; the app's writer is the weakest of three |
| DWG read/write | `io/dwg-io.js` over cc-dwg e36a94d (`runtime/cc-dwg/`) | `dwg/` (37 files), `dwg-view.js` viewer, `plan-cad.js` | CadCraft `dwg/` = same library, newer write side (search 3) | ALREADY COVERED (one library, three copies); update it from upstream |
| Editing an opened DWG as a drawing | V252 imports into the site model | viewer only; "Edit in drafting app" hand-off (`dwg-open-ui.js:249`) | CadCraft is that target (Studio route dwg: cadcraft first) | GAP filled by CadCraft (BC's hand-off has no target in the app) |
| PDF underlay, snap, PDF to lines | none (no PDF reader in the app) | `pdfhost.js`, `pdf-vector.js`, `pdf-snap.js`, `plan-pages.js` (PDF to walls) | `pdfunder.js` (PDFATTACH, PDFIMPORT) | COVERED by BC for the building; GAP for the site drawing |
| AutoLISP, scripts | none | none | `app/lisp/` | GAP; NOT NEEDED unless the owner wants AutoCAD macros |
| Drawing compare, redline to revision | none found | `ifc-compare.js` (model) | `drawing-compare.js`, `redline.js` | GAP filled by CadCraft |
| GIS import into drawings, terrain, survey | the app's own `map/`, `terrain/`, `survey/` | `georef-*`, survey lib copy | `gis-import.js`, `terrain.js`, `survey.js` | NOT NEEDED (the site is the app's; would duplicate) |
| 2D smart walls, floors | site/CAD lines; walls are BC's | walls | `walls/`, `plan2d/` | NOT NEEDED (walls are BimCraft's, D2) |
| Steel connections, shop drawings, NC1 | `structure/` (sections, schedules, PennDOT input) | `steelstair-bim.js`, `framing.js` (copy of DetailCraft's), DETAILCRAFT hand-off | DetailCraft `connections.js`, `shop.js`, `nc1.js`, `nest.js` | GAP filled by DetailCraft (optional) |
| Rebar detailing, bending schedules | none | pool add-on only | DetailCraft `rebar.js` (pad footings only) | GAP, narrow upstream coverage |
| PDF markup, revision compare, OCR, forms, RFIs | REVCLOUD in drawings (`drawing/draw-extra.js`) | BCF issues (`bcf.js`, `bcf-issues-ui.js`), issue log (`issue-set.js`) | MarkupCraft | GAP filled by MarkupCraft; outside the app's core goals |
| Model quantities, measurement methods | `views/schedules.js`, mass takeoff (`core/state.js:29`) | `quantities/`, `quantity-method.js`, `layer-quantities.js`, `quantity-schedules.js` | TakeoffCraft `quantities/` (same shared lib) | ALREADY COVERED by BC |
| Cost, 5D | `bim/proforma.js` (site pro forma) | `cost5d.js` (takes TakeoffCraft's rate shape), `carbon-factors.js` | TakeoffCraft `prices.js`, `bid.js`, `carbon.js` | ALREADY COVERED by BC for the model; bids NOT NEEDED |
| Takeoff from PDF plans, auto-count, estimate export | none | hand-off to TakeoffCraft (`res-takeoff.js`) | TakeoffCraft | GAP filled by TakeoffCraft; outside core goals |

## 4. Integration cost per candidate

Common to all: delivered as a browser edition, unchanged but for the brand, next to BimCraft's under `runtime/`, opened in
a frame on the app's origin over http(s) only, reached through the hand-off protocol and hub manifest lines with `press`
selectors, exactly as V309/V326 did for BimCraft (`bim/bimcraft-app.js`, `tools/bimcraft/copy_edition.py`, P). Licence: all
Apache-2.0 with MIT/BSD/ISC/Apache/OFL libraries, inside CLAUDE.md's list (P). Trademarks: the copy must be renamed, as
`copy_edition.py` does for BimCraft (`BRAND = 'World BIM Platform'`, line 35, P); each new app needs its own name.

Version catch: the vendored BimCraft is 0.11.0; the sister apps are 0.12.1. Studio packs "every app at the same build"
(`pack/suite.mjs`, P), and the hand-off and shared libs (cc-dwg, quantities, tables) are kept byte-identical per build
(`handoff.js` head in DetailCraft, P). Mixing 0.11 and 0.12 is untested (U); the clean path is BimCraft to 0.12.1 first.

| Candidate | New libraries beyond BimCraft's | Size | Adapter surface | Cost |
|---|---|---|---|---|
| CadCraft | none (search 10) | U; repo 31,765 files, 49 add-ons; the add-ons can be left out as V309 left out languages | DWG/DXF open and save by hand-off both ways; BimCraft's "Edit in drafting app" target (`data-edit-url`); manifest lines for drafting caps in a new "drawing" domain | Medium. Shared vendor folder saves most bytes; the work is the domain split and the round trip back into the site model |
| DetailCraft | none | U; smallest of the four in libraries | IFC hand-off already in BimCraft (`handIfc`, `DETAILCRAFT`); NC1 and PDF come out as downloads | Low |
| MarkupCraft | pdf-lib 1.17.1, tesseract.js 7.0.0 + tessdata (MB scale, U) | U | a PDF hand-off from the app's sheet export | Low to medium; new libraries need MANIFEST pins |
| TakeoffCraft | pdf-lib 1.17.1 | U | BimCraft's `res-takeoff.js` already makes its file | Low |

## 5. Counter-evidence searched

- "BimCraft already drafts like CAD": `drafting.js` is lines, polylines, rectangles and hatch regions stored as
  IfcAnnotation in one view (head, P). No snaps set, dims styles, blocks or layouts as a CAD program has. Held: BimCraft is
  not a drafting block.
- "The app's drafting is complete since V265": research-cadcraft-gap.md part 6 says the list closed, but it measured
  storytold/cadcraft, a different and smaller project. Against getcadcraft's CadCraft, grep 8 finds no MLEADER, layer
  states, sheet sets, publish, CTB, PDF underlay, associative dims, dynamic blocks, XCLIP, LISP. Held: gaps remain.
- "cc-dwg in the app is a separate engine": search 3 shows 29 of 37 files byte-identical with CadCraft's `dwg/`; it is one
  library. The app's copy (e36a94d) lags on the write side.
- "BimCraft lacks quantities and cost": `quantities/`, `quantity-method.js`, `cost5d.js` exist and take TakeoffCraft's rate
  shape (P). Refuted; only PDF takeoff is missing.
- "DetailCraft fills rebar": `rebar.js` covers pad footings only (head, P). Partial.
- Not checked: whether CadCraft's frame page runs inside another app's frame without its Studio hub (BimCraft does, so
  likely, U); whether its edition zip ships the add-ons optionally (U).

## 6. Open questions and owner decisions

Open (U): release zip sizes (GitHub API refused here); whether 0.12 apps work beside BimCraft 0.11; whether a DWG edited in
CadCraft and handed back keeps the app's site georeference; how much of CadCraft's add-ons can be dropped.

Decisions suggested:

1. **CadCraft as the drafting block?** Recommend yes, in a new "drawing" domain (a DWG or DXF as a document: open, edit,
   layouts, sheet sets, plot, publish), and as the target of BimCraft's "Edit in drafting app". It fills associative dims,
   multileaders, tables, fields, dynamic blocks, layer states, CTB/STB, sheet sets, PDF underlay, compare, SHX. Confidence
   medium (from file heads, not a run).
2. **"Use theirs, remove ours" for the app's drafting (drawing/, annotation/, blocks, layer commands, DXF/DWG writers,
   about 12k lines)?** Recommend not yet. The app's drafting draws on the site model and map in 3D, which CadCraft does not
   share; remove only per capability once a round trip (site plan to CadCraft and back) is proven. First candidates to hand
   over: the DXF writer (`io/dxf-export.js`, weakest of three) and DWG write (take cc-dwg's newer write side). Confidence medium.
3. **cc-dwg update:** refresh `runtime/cc-dwg/` from upstream so the app, BimCraft and CadCraft write the same DWG.
   Recommend yes, small. Confidence high.
4. **DetailCraft:** fits only if steel fabrication is a goal. Recommend optional, low cost, behind BimCraft's existing
   DETAILCRAFT hand-off. Confidence medium.
5. **MarkupCraft:** PDF review is outside BIM, CAD and site authoring; BimCraft already has BCF and issue logs. Recommend
   not now. Confidence medium.
6. **TakeoffCraft:** model quantities and 5D are BimCraft's already; PDF takeoff and bidding are an estimator's tool.
   Recommend not now, or only to make BimCraft's existing TakeoffCraft button work. Confidence medium.
7. **BimCraft to 0.12.1 before any sister app**, so the hand-off and shared libraries match. Recommend yes. Confidence medium.
