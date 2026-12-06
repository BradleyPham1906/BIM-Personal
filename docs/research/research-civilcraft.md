# V337: CivilCraft as a block (the civil domain)

Date: 2026-12-05. The owner: "all as recommended" on `research-v336-gaps.md`. Decision 2 makes CivilCraft
(getcadcraft/civilcraft, Apache-2.0) the block for civil design, in a domain of its own. Decision 3 hands it the
overlaps where it is deeper, once it is in. Decision 4 keeps the app's site analysis the winner.

## 1. Question

Can CivilCraft's browser edition be held inside the app the way BimCraft's is (V309), with these properties?

- It is pinned and loaded on demand.
- It runs under the app's name.
- Nothing leaves the site.
- The site's ground goes to it and comes back without loss.

## 2. Hypotheses (falsifiable)

- **H1.** The edition runs from a sub-folder served with plain headers (as GitHub Pages serves it), with no request
  leaving the site and no cross-origin isolation.
- **H2.** CivilCraft reads the app's own LandXML, as `terrain/breaklines.js bimLandXmlDoc` writes it (north east z,
  one-based faces), without error. Test: the heights of a known plane within 1e-9.
- **H3.** CivilCraft's own LandXML writer can be reached from the app, so its surfaces come back by the app's existing
  LandXML import and no new reader is needed.
- **H4.** Vendored English-only, the edition costs under 20 MB that BimCraft's edition does not already have.
- **H5.** Its licences are all on the owner's list (CLAUDE.md, third-party libraries).

## 3. Method

- **Pinned zip.** The release zip `civilcraft-browser-edition-v0.12.1.zip`, tag `civilcraft-v0.12.1`, SHA-256
  `5fbcd54e...76fd2a`.
- **Copy.** It is copied by `tools/civilcraft/copy_edition.py`, which runs BimCraft's `tools/bimcraft/copy_edition.py`
  with CivilCraft's pins. So the language cut, the two edits to `index.html` and the app's name and look (V310) are
  the same code.
- **Experiment.** `docs/research/experiments/v337-civilcraft/run.mjs` serves the edition and opens it in Chromium. It
  sends a 5 x 5 LandXML plane, then reads CivilCraft's surface back from its page.
- **Browser check.** `tests/e2e/bim_phase337_civilcraft_check.mjs` runs the same round trip inside the app.

## 4. Results (measured here)

| Measure | Value |
|---|---|
| Release zip | 67.5 MB; 309 MB unpacked (help 174 MB, other languages 54 MB) |
| Vendored, English only | 1,645 files, 52,933,443 bytes |
| Byte-identical to BimCraft 0.12.1's edition | 35.2 MB |
| New to the repository | 17.8 MB |
| Ready in Chromium | 0.65 to 1.1 s; `crossOriginIsolated` false, not needed |
| Requests off the site | none (experiment and browser check) |
| LandXML plane read by CivilCraft | 25 points, 32 faces, height error 1.4e-14 |
| V337 browser check | 11 of 11 |

## 5. Findings

- **H1 holds (high confidence).** The edition runs with no special headers and no request off the site.
  - Its add-ons are off by default.
  - The weather add-on asks `cdn.getcadcraft` for data, so it stays off.
  - The hardware report (`cc-hw-share`) is set off before the page loads, as in the BIM mode.
- **H2 holds (high).** The plane comes back exact to 1.4e-14 m. CivilCraft's x is east and y is north; the app writes
  north then east, as LandXML says.
- **H3 holds (high).**
  - CivilCraft's manifest accepts only `live`, not `handoff`, so the app opens a file in it by
    `window.civilcraft.openText(text, name)`.
  - The app brings the surfaces back with `civil-agent.js landXmlOf(project)`, the same writer as CivilCraft's
    Export > LandXML. The app imports that module inside the frame's own realm, so the module's relative imports
    resolve in CivilCraft's page.
  - The existing ground and the graded surface both come back, each as a terrain.
- **H4 holds.** The edition adds 17.8 MB new, under the 20 MB set in H4.
- **H5 holds.** `THIRD_PARTY.md` lists MIT, Apache-2.0, ISC, BSD, OFL-1.1, zlib and the Unlicense; there is no GPL or
  LGPL. Its libraries: sql.js, proj4, geotiff, laz-perf, delaunator, robust-predicates, pdf.js, three, rdkit, coolprop,
  noble, bootstrap and fonts.

## 6. What was built

- **The mode.** `src/js/engine/civil/civilcraft-app.js` is the Civil mode, a tab of the left rail beside BIM (the
  `CIVIL` command, alias `CIVILMODE`).
  - CivilCraft runs in a frame over the drawing area.
  - Its own bar is hidden: `brand.css` serves both editions.
  - The mode's slim bar carries Send ground, Bring back, Help, Settings, a status line and Back.
- **The hub.**
  - A new domain, `civil`. `hubDomain()` is `civil` while the mode is open.
  - Thirty-two CivilCraft lines, each a `[data-cmd]` control of its page, covering alignment, profile, corridors,
    grading, pipes, water, utilities, ponds, runoff, earthwork, parking, survey, coordinate systems, GIS, and the
    LandXML, DWG and IFC exports.
  - No line collides. The app's site tools stay the app's in `site` (decision 4).
- **The upstream watch.** `tools/upstream_check.py` and `tools/upstream_update.py` take `civilcraft-edition` as they
  take BimCraft's (`docs/dev/UPSTREAM.md`).
- **Tests.** `tests/unit/civilcraft-app.test.mjs` checks the addresses, the hub domain, and that every pressed control
  is in the vendored page.

### V337c: Civil on the ribbon, one app (the owner, 2026-12-05)

The owner: "civil and other craft products should be on the top nav bar next to architecture, structure ... they must act
like in the same app not separate system that dont talk to each other". So:

- **A ribbon tab.** Civil is a tab of the app's ribbon after Architecture, Structure and the app's other tabs. It is in
  the BIM mode's ribbon too. The sister apps are listed once, as data (`hub/manifests.js` `HUB_CRAFTS`), so CadCraft
  (V338) and PartCraft (V339) are one line each.
- **CivilCraft's own tools.** The tab is CivilCraft's toolbar, read from its page each time, as the BIM mode reads
  BimCraft's ribbon (`civilCraftAppModel`).
  - Its groups (File, Edit, View, Export, Surface, Design, GIS, and Landscape and Power lines, which it adds at run
    time) become the tab's panels.
  - Its buttons, with their own icons, are the large tools; every item of its More menus is a small tool.
  - The tool in use shows as on.
  - CivilCraft's own toolbar and the app's left panel give way on a computer. A phone keeps them, as it has no ribbon.
- **Models in step.** The two models keep in step by themselves, as the BIM mode's do (V315):
  - Opened, Civil gets the site's ground when it changed and Civil has nothing of its own to lose. Otherwise the status
    says that Send ground replaces Civil's project.
  - Left, what Civil changed comes back into the app's model, in one Undo step, in place of what it brought before
    (`fromCivil` on those terrains).
  - Civil's existing ground, unchanged since it was sent, is not brought back. The ground is never doubled.
- **The hub.** A civil tool run from anywhere opens the Civil tab first, then presses the tool once CivilCraft is
  ready. Both moves are announced on the hub's bus (`model.changed`).
- **Checks.** The browser check `bim_phase337_civilcraft_check.mjs` passes 19 of 19, and `npm test` passes 521.

### V337b: the overlaps handed to CivilCraft (decision 3)

The app's own tools that CivilCraft does more deeply are CivilCraft's in the civil domain (`HUB_WINNERS`):

| Capability | The app's tool | CivilCraft's tool |
|---|---|---|
| `alignment` | ALIGNMENT and the Massing & Site Alignment button | Alignment |
| `profile` | PROFILEVIEW | Profile view |
| `station.offset` | STATION | Station and offset |
| `grading.pad` | GRADE | Pad |
| `breakline` | BREAKLINE | Breakline |
| `surface.boundary` | TERRAINBOUNDARY | Boundary |
| `runoff` | RAINFLOW | Make it rain |
| `gis.import` | GEOIMPORT and its Site button | GIS import |
| `gis.export` | GEOEXPORT | GIS export |

How the hand-off works:

- Each of the app's tools listed above opens the Civil tab and starts CivilCraft's tool (`hubHandOff`, `hubHandOffCmd`).
- The app's code stays: the terrain, its LandXML in and out, and the analysis boards still read the app's TIN, as
  decision 3 asked ("keep a thin TIN reader").
- The choice can be turned back per browser with `hubChoose`.
- Where CivilCraft cannot run (a page opened from a file, offline), the app's own tool runs. So the app still works
  without CivilCraft, as the third-party rule asks, and the older browser suites, which open the page from a file
  (V127, V132, V144, V145), still test the app's own code.

Checks: `npm test` passes 521. The browser check passes 21 of 21: typed GRADE starts CivilCraft's Pad, and the Massing &
Site Alignment button starts CivilCraft's Alignment. Opened from a file, ALIGNMENT runs the app's own tool.

## 7. Alternatives

| Option | For | Against |
|---|---|---|
| The whole edition in a frame (chosen) | every tool as CivilCraft ships it; the update is one script; the same as BIM | 17.8 MB new |
| CivilCraft's core modules only, under the app's own interface | smaller | the interface rebuilt by hand; every release breaks it |
| A link to getcadcraft's own site | no bytes | leaves the app; the owner's data goes to another site |

## 8. Risks

- **A renamed `data-cmd`.** A new release can rename a control. The unit test fails then, and the upstream update
  lists added and removed commands.
- **The import path.** `landXmlOf` sits at `assets/apps/civilcraft/<version>/civil-agent.js`. A release that moves it
  breaks Bring back, and the browser check catches it.
- **Web only.** The mode runs over http(s) only, as BIM does. A `file://` page shows a link to the web version.

## 9. Still open

- **V337b, decision 3.** Hand CivilCraft the overlaps: alignment and profile, grading, TIN editing, traverse, runoff,
  GeoJSON and KML. Keep a thin TIN reader for the analysis boards.
- **Two-way updates.** The building's mode keeps in step by itself (V315), but the Civil mode moves surfaces only when
  asked.

## 10. Prior art

The BIM mode (V309 to V323, `bim/bimcraft-app.js`) is the pattern followed here. getcadcraft's Studio hub routes
between the eight apps by the same `live` and `handoff` manifests.

## 11. Second reader

The browser check re-measures H1 to H3 inside the built app, independent of the experiment's own page.

## 12. References

- getcadcraft/civilcraft release `civilcraft-v0.12.1` (P, read 2026-12-05):
  - the zip;
  - its `index.html`;
  - `assets/apps/civilcraft/0.12.1/civilcraft.js` (`window.civilcraft`);
  - `civil-agent.js` (`landXmlOf`);
  - `LICENSE`, `THIRD_PARTY.md`, `TRADEMARKS.md`.
- LandXML 1.2 schema: `<P>` north east elevation, `<F>` one-based (P, as read for V167's terrain).
- `docs/research/research-v336-gaps.md` (decisions 2 to 4) and `research-v336-gaps/site-civilcraft.md`.
- `docs/research/experiments/v337-civilcraft/result.json`.
