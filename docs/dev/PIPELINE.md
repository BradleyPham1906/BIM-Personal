# canvas_v10 — the pipeline

## Current handoff (2026-11-15)

`docs/work-orders/QUEUE.md` is the source of truth for active phases and the next open Cline task.
The phase roadmap and regression figures below are historical snapshots; do not treat an older
`NOW` heading as the current queue. `tools/build_app.py --check` reports the exact build size and
SHA-256 for the checked-out source and build.

2026-11-22: V249 to V273 done and merged (PRs #123 to #128). The CADCraft drafting list is
`docs/research/research-cadcraft-gap.md` and the FreeCAD gaps are `docs/research/research-freecad-gap.md`.
Libraries pinned in this work are cc-dwg (V252), OpenCASCADE through replicad (V264) and occt-import-js
(V270, IGES). Still open from those lists: IGES export (no writer in either OpenCASCADE build); joints
beyond fixed, vertical hinge and slider; and Make2D on meshes (v189, Cline's). Next: the queue as before.

2026-12-04: V304 complete. WO-01 to WO-12 are shipped and audited (`docs/work-orders/v304/GATE-LOG.md`);
C-13 adds the consented Open-Meteo feed, project cache, retry handling, selected-time forecast/archive routing,
WeatherState blending and Properties credit. MET Norway remains off pending the owner's acceptance of its terms.
V304 provides the data state; V305 draws it. Checks: 12/12 V304 acceptance cases, 563/563 unit tests,
`npm run check`, the two-case browser check, and one live Open-Meteo request at synthetic coordinates (0, 0), HTTP 200.

2026-12-09: V351 researched, Takeoff follows the model (`docs/research/research-model-sync.md`; plan in
`docs/work-orders/v351/`). The owner asked whether the sister apps stay in step "like how autodesk work". Inside the app the
schedule panel is live; across to the sister apps nothing is: the bus (`model.changed`, `building.changed`) has no
listener, and Takeoff keeps vanished rows, duplicates every row on a project rename, and gets the BIM mode's building
without sizes (measured, e01). The plan: TakeoffCraft's own model-takeoff library reads the building's IFC (e02: rows by
type from the file's quantity sets), vanished rows go to 0, the project name is pinned, Takeoff and Detail hear the bus.
Waiting for the owner's decisions D1 to D6; then Claude's C-00, Cline's WO-01 to WO-09, Claude's C-10 to C-16.

2026-12-09: V351 complete. The owner: D1 to D6 all as recommended, "Oh, just do it", so Claude built every task. Takeoff
and Detail follow the model while their frames are loaded (`hub/hub-live.js`: 600 ms after the last change, their tabs
shown or not, only into this project's work); the BIM mode's building comes into Takeoff by type from its IFC through
TakeoffCraft's own library (`takeoff/takeoff-model.js`); rows the model no longer gives go to 0; the project's name is
pinned and saved with the project. Checks: the browser check 15 of 15 (walls in Takeoff 659 ms after they were drawn,
the sample building's rows 1080 ms after the apply), 682/682 unit tests, `npm run check`. PR #203.

2026-12-14: V362 complete, the user's own hand (`docs/research/research-hand-calibration.md`). The owner: D1 to D6 all as
recommended, "as recommended do it", so Claude built every task. The hand is placed by all 21 points (depth within 1 mm
at 0 to 85 degrees, where the knuckle span was 0.3 to 1 m off); Calibrate (after a yes) measures the bones over a hold
and a half turn and keeps them in this browser; the tracked hand keeps those lengths with joint limits; the hand is
see-through with an outline, Solid, Fingertips or Hidden, and fades out when lost; left and right name the user's own
hands. Checks: the browser check 19 of 19, 1023/1023 unit tests, `npm run check`. PR #253, merged 2026-12-14.

2026-12-24: V363 complete, field reports with the live model (`docs/research/research-field-report.md`). The owner:
D1 to D11 all as recommended, "As recommended", so Claude built every task. Site, Field report: items pinned to the
model's elements by their GlobalId, with photos (2048 px), comments and SNBI condition states; the daily report with
a CSV for the agency; the structure worked out on site in a worker by BimCraft's own chain, a site load or support
marked "site edit, not checked"; sent and received as a BCF 2.1 file with a sidecar (2.1 and 3.0 read), merged by ids
with the conflicts listed; saved with the project and its file. H5 holds: GlobalIds kept through BIM and BimCraft's
editor. Checks: the browser check 59 of 59, 1042/1042 unit tests, `npm run check`. PR #254.

2026-12-25: V372 complete, the tool ring: the app's tools around the hand (`docs/research/research-tool-ring.md`), the
third phase from the owner's feedback of 2026-12-10. The owner: D1 to D9 all as recommended, "As recommended", so Claude
built every task. D1: the palm check takes the user's own hand (since V276 it took MediaPipe's label, so a palm toward
the screen could not pinch). D2: the tracker follows a moving hand within 10 mm (29.9 before), the depth's filter kept
(E6). The ring: a fist opened into a flat palm toward the screen and held 0.8 s, the key below Escape, or a "Tool ring"
button (the palette, the Hands panel) opens up to eight tools around the hand (Select, Line, Undo and Delete on the axes;
a running tool's options while one runs); the palm's direction lights a tool and a pinch let go runs it; the mouse, a
finger and the keyboard choose as on any menu. A fist's pinch no longer clicks before the ring opens (E5). Found: Move
by hand threw what it let go (V276's design; 306.52 m in V276's check after D2, mostly the hand's own capsules shoving
it); the owner: "Drop on release", so a let-go element now drops where it is. The hands panel, cleaner (C-09; the owner: "it block certain stuff and i cant hide it"): it shrinks to one line, by itself once a hand is tracked, with Camera and Settings closed until opened. Checks: the browser check 48 of 48, V276's
25 of 25 and V362's 19 of 19 rerun, 1143/1143 unit tests, `npm run check`. PR #254.

2026-12-24: V364 and V365 written, one connected path from mass to building (`docs/research/research-mass-to-building.md`;
plans in `docs/work-orders/v364/` and `v365/`). The owner: the apps do not feel connected, "Write the workflow spec". Found:
the BIM building counts in no area (GBA, FAR, pro forma), selection is not shared, and nothing makes a building from a mass.
Measured on BimCraft's shipped core, with no page: a podium and tower become 9 levels with 4400 of 4400 m² in 0.3 s; 40
floors take 3 s in one change; a courtyard comes out wrong, so it is refused. No app code changed. The owner, 2026-12-24:
"Go as recommended" (D1 to D6). Then "You build them all", so Claude built both phases.

2026-12-24: V364 and V365 complete. The BIM building counts in the areas by usage, FAR, coverage and the pro forma
(`bim/building-areas.js`, `properties/building-usage.js`), one selection is shared with BIM by GlobalId (`hub/hub-live.js`),
and MAKEBUILDING makes masses a building (`site-tools/mass-building-run.js`). Browser check
`tests/e2e/bim_phase364_connect_check.mjs` (desktop, phone, time). V363 is the field reports' number (its PR is open).

2026-12-24: V366 and V367 written, the last two steps of the path, Analyze and Present (`docs/research/research-analyze-present.md`;
plans in `docs/work-orders/v366/` and `v367/`). Measured on one design as masses and as a building: the areas agree, but a board's
yearly solar yield goes from 1171 to 4019 MWh (about 2031 is right) and is not marked out of date, the report cannot see the building's
areas or levels, and DA-06 is empty. The cure, closed bodies from the level outlines, gives both the same numbers in under 0.1 s. No app
code changed. The owner, 2026-12-24: "Go as recommended" (D1 to D7), so Claude builds both, V366 first.

2026-12-24: V366 complete. Every sun, solar, shadow, wind and Ladybug study reads the building as closed blocks made from its level
outlines (`analysis/design-bodies.js`, `design-solids.js`), on cells of 3 m; ANALYZEDESIGN runs sun hours and solar in one step and keeps
the totals in `A3D.site.design` (`design-study.js`), which the boards read and mark out of date; Make building adds flat roofs; Colour By
usage colours the building. Browser check `tests/e2e/bim_phase366_analyze_check.mjs` (desktop, phone, time, ladybug).

2026-12-24: V367 complete, the last step of the path. PRESENTDESIGN (`sheets/design-present.js`) makes the six DA sheets, or fills the
empty ones, brings the sun results up to date, draws the pictures and starts the slide show. Seven `mdl.*` figures
(`design-boards.js`, `design-figures.js`) with pictures captured from the model (`design-views.js`); the boards' live fields read
masses and the building alike, with GBA its own field. Browser check `tests/e2e/bim_phase367_present_check.mjs` (desktop, building, phone, time).

2026-12-24: V368 and V369 written, the path always in view and design options (`docs/research/research-path-options.md`; plans in
`docs/work-orders/v368/` and `v369/`). Measured: a mass used again is counted twice (8800 m2 for 4400), a building made again stands on
the old one (80 walls for 44), branches do not share the site, and restoring a version or opening a branch drops every board and the
report (`bimRestoreState` sets `A3D.pres` from a version, which has none; only Undo brings them back). No app code changed. Waiting for the
owner's decisions D1 to D8; they join the queue then.

2026-12-24: V368 complete, the path always in view. The owner: "Go as recommended" (D1 to D8). One bar in the project tabs' row
(`ui/path-steps.js`, `ui/path-bar.js`): the five steps and the design's numbers; a phone has one chip. A building knows the masses it was
made from (`bimModel.made`, `site-tools/mass-remake.js`): it is replaced, not doubled, and going back to the masses counts them once. A
restored version keeps today's boards. The building engine's loads take turns (`bimBldTurn`): two at once could leave Make building
waiting for ever. Browser check `tests/e2e/bim_phase368_path_check.mjs` (desktop, remake, phone, time).

2026-12-24: V369 complete, design options. An option is a branch (`history/options.js`, `history/options-run.js`), made, opened, renamed
and deleted from the bar; what is on screen is kept first; all options stand on one site (`bimOpCarry`, in `bimHistSwitch`). An undo state
names its option (`opt`), so Undo never puts one option's design in another. `sheets/design-options.js`: Compare options and the figure
`mdl.options`, each option read by putting its model in place for a moment (`bimOpWith`) under a revision no edit can have, so no kept
result sees it. Browser check `tests/e2e/bim_phase369_options_check.mjs` (desktop, swap, building, phone, time).

2026-12-24: V370 and V371 written, a site from an address and a mass by its numbers (`docs/research/research-site-mass.md`; plans in
`docs/work-orders/v370/` and `v371/`). Measured: Generate massing over a made building counts it twice (18 000 m2 for 9000), a second run
deletes a changed storey unasked, generated storeys beside a mass with a usage are not in the GFA, the box dialog's 10 is drawn 3.5 m,
and a parcel layer keeps the owners' names in the project file. No app code changed. The owner, 2026-12-25:
"Go." (D1 to D8 as recommended), so Claude builds both, V370 first.

2026-12-25: V370 complete, a site from an address. The Site step starts with an address: the lots around it come from Philadelphia, New
York City or the Netherlands (`map/site-lots.js`, `map/site-lots-run.js`: BIM_SL_SERVICES), the one it is in is offered, and Use this lot
draws the property line and fills in the zoning limits the service publishes, one undo step. Owners' names, mail addresses and values are
dropped from every layer loaded and from a project as it opens, its history too (`bimGeoPublicState`). Generate massing again replaces
its own storeys and building, asks before replacing changed ones, and storeys with no usage are in the GFA. Browser check
`tests/e2e/bim_phase370_site_check.mjs` (desktop, phone, faults).

2026-12-25: V371 complete, a mass by its numbers. A mass has storeys: minus, plus, a number and Fill to the limit, in the path's Mass
card and in Properties (`site-tools/mass-numbers.js`, `mass-numbers-run.js`); what stands on it moves with it. Draw a mass puts one on
the lot's envelope plate, 4 storeys or what fits. Generate massing gives one mass for each run of equal storeys, with its usage, and
fills the floor area the ratio allows. Browser check `tests/e2e/bim_phase371_mass_check.mjs` (desktop, phone, building).

2026-12-25: V373 written, the first press works (`docs/research/research-first-press.md`; plan in `docs/work-orders/v373/`). The owner asked
for the app to be used as an architect, engineers, a site worker and a manager would. Measured: Wall in a new project, and any building
tool pressed while Building opens, answer "Open an IFC first"; Structural Analysis opens a panel the app hides; the plan's PDF and
Markup's sheet have the grid and no building; the address never sets the time zone, so Analyze refuses; the ground comes in 0.2 s and
waits for the neighbours (15 s to over 45 s). No app code changed. The owner: "Build V373", D1 to D5 as recommended. (V372 is the tool ring, on its own branch.)

2026-12-25: V373 complete, the first press works. A building tool pressed anywhere waits for the building, or starts an empty one with the
project's levels (`bim/bim-press.js`, `hub/press-wait.js`); on a phone it presses BimCraft's own button. The PDF, the PNG and Markup's sheet
are a white A3 plan to scale, which Markup measures as it opens (`sheets/plan-print.js`). Use this lot brings the time zone, the ground and
the neighbours by itself, with Stop and Try again (`map/site-setup.js`, `site/site-zone.js`). Browser check
`tests/e2e/bim_phase373_first_press_check.mjs`, answered from `tests/fixtures/data/v373-philadelphia.json.gz`. V374 is work by role.

2026-12-25: V374 specified, work by role, waiting for the owner's D1 to D8 (`docs/research/research-work-by-role.md`, `docs/work-orders/v374/`). Five parts, each
merged on its own: the phone's bar and drawer (a repair), everyday words in Find a tool with BimCraft's 207 tools, one unit for every app, a start by role, a page for
people on site. No app code changed. The owner, the same day: "Go as recommended", D1 to D8.

2026-12-25: V374 part A complete, every app on a phone. The bar along the bottom slides, with More fixed at its right; a sister app opened on a phone or an upright
tablet leaves the drawer shut; the rail slides on a phone held on its side; Home fits the screen, and its cards open their app. Part B, words, is next.

2026-12-25: V374 part B complete, everyday words in Find a tool. All 85 words the roles were tried with find something (27 found nothing before); what no tool works out
says so, then names the nearest; a word nothing answers to can be told. BimCraft's 180 working ribbon tools are in the search and start in a project with no building, on a
phone too where BimCraft has a button for them. Part C, one unit for every app, is next.

2026-12-25: V374 part C complete, one unit for every app. A project can be in feet or in feet and inches; a new one starts so in a US English browser, in metres
elsewhere, and an old one stays as it was. Lengths, lots, areas and dimensions follow, and the sister apps read it through `cc-units` (`properties/units-text.js`,
`properties/units-project.js`). The browser suites are written in metres: `tests/e2e/run_all.py`, `tools/upstream_update.py`
and the upstream checks on main run them with `LANGUAGE=en_GB`; set it when running one by hand.
2026-12-25: V374 part D complete, a start by role. "What do you do?" is asked once, in the row above the drawing, and moves nothing; eight roles, each a workspace
and up to six tools that start in an empty project, on Home until changed (`ui/roles.js` the table, `ui/roles-run.js` the rest). It hides no tool.
2026-12-25: V374 part E complete, on site, and the phase with it. The Field report (V363) opens on three large buttons, Punch item, Daily report and Photo, then what is
open, late ones first (`field/fr-site.js`). A photo, the words and a place on an empty plan take five taps on a phone with no network. A day is added up, prints, and asks
Open-Meteo for its weather when pressed. A project file saved after a reload now holds the report's photos (`io/file-save.js`); before, they were left out.

2026-12-25: V375 specified, from the lot to the money, for ChatGPT to build (the owner; `docs/work-orders/v375/START.md`, `docs/research/research-lot-to-money.md`). Three parts,
each merged on its own: a Philadelphia lot's limits from the City's February 2026 guide, a first mass that uses them, and costs that follow the design with a yield on the
path. No app code changed.

2026-12-25: V375 implemented on the three review branches. Philadelphia lot rules guide the first mass.
The path shows yield from measured areas and user prices. The options comparison keeps costs and income off reports.
V371 counts 96 and 112 homes at the six- and seven-storey boundaries on desktop and phone.

2026-12-25: V376 complete, safe dragging and answers at the pointer (`docs/work-orders/v376/`). A drag on a building only slides it; one knob turns it, and every other handle is one
press away. The building under the pointer lights up, the selected one shows its side lengths and floor area, one typed number moves it that far, Ctrl and drag copies, and a
right click or a held finger opens what can be done.

2026-12-26: V377 complete, the clean screen (`docs/work-orders/v377/`). One bar on top, at most nine tools for the step in use, Properties on selection, one thin line below. The
ribbon opens from All tools, and Pin brings back the screen of before. Nothing was removed: a unit test holds the 1,490 commands of the build before.

2026-12-27: V400 complete, a Revit file dropped here (`docs/work-orders/v400/`): a window shows its release, project and picture, and leads to Revit's own IFC export. Opening the building itself needs a library, the owner's decision: `docs/research/research-open-revit.md`.

2026-12-27: V402 to V409 specified, the order of the interface (`docs/research/research-interface-order.md`): one place for each thing, one look, one toolbar pattern. Eight phases, 17 Cline
functions with tests. D1 to D7 answered as recommended the same day. V402 (faults) complete: the toolbar in the room it has, with More for the rest; an open panel's tools; Ctrl+A; the card under the numbers; one grey; sizes, storeys, volume and mass in feet. Claude builds V403 to V409 as well (the owner: no more Cline).

2026-12-27: V403 complete, one look (`docs/work-orders/v403/`): every size, corner, layer and grey under a name in `src/css/shell/tokens.css`, dark and light; `tools/check_style.py`, in `npm run check`, lets the count of written-out values only go down.

2026-12-27: V405 complete, the toolbar (`docs/work-orders/v405/`): an icon over a name, four groups a step (`ui/tool-groups.js`), the other ways of a tool behind its arrow with the one used last on top, one Tab stop and the arrow keys (`ui/tool-bar.js`), and the icons the ribbon had none for (`ui/tool-icons.js`). Enter and Space now press the button that has the keyboard's focus.

2026-12-27: V409, the proof (`docs/work-orders/v409/SPEC.md` part 7): V402 to V408 measured with the scripts that measured the screen before them. Every target met but one, four names that stand for two things each. The first-press sheet is ready for five people (`docs/research/experiments/v409-first-click/`); C-03 waits for them. The guide's first page has a picture of the six places, taken by `tools/guide_picture.mjs`; `build_docs.py` puts a `.webp` of `docs/src/img/` inside the page.

2026-12-27: V410 complete, what V402 to V409 left of the five rough spots (`docs/work-orders/v410/`): a building dragged among many follows the pointer, and the schedules, usage areas, densities and earthwork of a project in feet are in feet.

2026-12-28: V411 complete (`docs/work-orders/v411/`): when the right panel opens, shuts or is sized, nothing drawn moves on the screen, near or far (`A3D.cam.sh`, read by `camMid`), and the split view fills the room beside it.

2026-12-28: V412 complete (`docs/work-orders/v412/`): in the split view Building keeps its Properties, Project Browser and ribbon; its page gets the 764 px it needs and is drawn smaller to fit (`bim/bim-frame-fit.js`).

2026-12-28: V413 complete (`docs/work-orders/v413/`): the ten faults of the full regression, in one update. `npm run check` now fails when two engine files declare one name, and a unit test holds `BIM_APP_VERSION` to the newest phase of the engineering log.
2026-12-28: V414 complete (`docs/work-orders/v414/`): no sheet tabs on the clean screen; Layers is one list with one pick, and an object's row has a colour, an eye and a lock (`layers/layer-pick.js`, `layers/object-rows.js`). Shorter Properties is V415.
2026-12-28: V415 complete (`docs/work-orders/v415/`): Properties is a line a group on the clean screen, each saying what it holds, with a search, More, and one Look in drawings for the two Graphics groups (`properties/props-short.js`, `properties/props-short-run.js`).

2026-12-28: V416 complete (`docs/work-orders/v416/`): the fifteen faults left once the old browser checks matched the app, in one update. A project of an older version is read after the page's start (`bimStoreOld`), not during it.
2026-12-28: V417 complete (`docs/work-orders/v417/`): polish in one update. Shadows in 3D, the app's own question box (`ui/ask.js`) in place of the browser's, messages clear of the ribbon, finger-sized buttons, arrow keys in length fields.
2026-12-28: V418 complete (`docs/work-orders/v418/`): Present as a page-layout tool, part 1 of 4: text frames, columns, fonts, paragraph and character styles. Next: V419 parent pages and linked frames, V420 markup on the pages, V421 PDF.

2026-12-28: V419 complete (`docs/work-orders/v419/`): title blocks filled in and edited on the sheet, with fields of one's own, a list to drag from and the library. Next: V420 title blocks from a file and the revision table, V421 parent pages and linked frames, V422 markup on the pages, V423 PDF.

2027-01-02: V435 complete, a marked-up PDF back onto its sheets (`docs/work-orders/v435/`). Next: V436, ready-made sets of sheets and layouts to start from.

2027-01-02: V434 complete, sheets that look right from the start (`docs/work-orders/v434/`). Next: V435, a marked-up PDF back on the sheet it came from.

2027-01-02: V433 complete, pages first and a view's scale in the bottom bar (`docs/work-orders/v433/`). Next: V434, sheets that look right from the start.

2027-01-02: V432 complete, a new issue (`docs/work-orders/v432/`): the set issued and kept, what changed since and clouds round it, a newer PDF set
placed by sheet number, marks and words that lead to their sheets. The Bluebeam plan (`docs/research/research-bluebeam-present.md` section 9) is done.

2027-01-02: V431 complete, a legend and measures (`docs/work-orders/v431/`): a legend that counts itself, the punch list on a sheet,
perimeter, angle, radius, volume, pieces cut out, and a room's area from the model. Then V432.

2027-01-02: V429 complete, the markups as a table under the sheet (`docs/work-orders/v429/`): sorted, filtered, grouped with totals,
changed in place, several at once across sheets; the room from the model; columns and statuses of the project's own. Then V431.

2027-01-02: V428 complete (`docs/work-orders/v428/`): markup tools kept ready in a Tools tab, symbols of our own, new shapes, line styles and fills, and a right-click menu and copying between sheets. Then V429.

2027-01-02: V430 complete (`docs/work-orders/v430/`), before V428 and V429 because the owner's consultants work in Bluebeam: a sheet's markups are comments of their own kinds in its PDF, and the Comments list is a PDF with a picture of each.

2027-01-02: V427 complete (`docs/work-orders/v427/`): punch items on the sheets, and who a markup is for and when it is due. Bluebeam Revu is researched for Present (`docs/research/research-bluebeam-present.md`): V428 to V432 are proposed and wait for the owner's decisions.

2027-01-02: V426 complete (`docs/work-orders/v426/`): the Markup tab taken out. Marking up is done on the sheets; old projects keep their PDFs, and work never saved in the tab is found and offered. Next: what only the tab had, brought into Present one at a time, as the owner decides.

2026-12-28: V420 complete (`docs/work-orders/v420/`): the layers one view on a sheet shows, kept under a name and copied to other views, without changing the model. Next: V421 title blocks from a file and the revision table, V422 parent pages and linked frames, V423 markup on the pages, V424 PDF.

2026-12-28: V421 complete (`docs/work-orders/v421/`): markup on the pages, first at the owner's word: clouds, callouts, highlights, pen, notes, stamps, counts, lengths and areas at each view's scale, and a Comments tab. Next: V422 title blocks from a file and the revision table, V423 parent pages and linked frames, V424 PDF.

2027-01-02: V425 complete (`docs/work-orders/v425/`): the Markup tab's marked-up PDFs brought onto the sheets as markups to change, the same for other people's PDFs, and a scale for a PDF page. Next: V426, the Markup tab taken out, when the owner says so.

2026-12-28: V424 complete (`docs/work-orders/v424/`): PDF pages placed as sheets, compared, searched, scans read, and the set exported as one PDF. Next: the owner decides when the Markup tab goes.

2026-12-28: V423 complete (`docs/work-orders/v423/`): parent pages, page numbers, margins, columns, guides and rulers, bleed and crop marks, text that goes on in another frame and round pictures. Next: V424 PDF, then the Markup tab goes.

2026-12-28: V422 complete (`docs/work-orders/v422/`): a title block from a DWG, DXF, PDF or picture, a whole page of one, and the revision table with its clouds. Next: V423 parent pages and linked frames, V424 PDF.

2026-12-27: V408 complete, All tools on the clean screen (`docs/work-orders/v408/`): seven tabs, Build, Draw, Modify, Annotate, Site, View and Project, made from `A3DR_TABS` by the map in `ui/all-tools.js`; the open sister app's tab last. A tool that is not built yet is not drawn, and Find says so (`bimCmdSoon()`). The full screen keeps its sixteen tabs and its workspaces.

2026-12-27: V407 complete, the right side of the clean screen (`docs/work-orders/v407/`): one panel beside the drawing, with Properties, Areas, Results and the Assistant as its tabs (`ui/right-tabs.js`, `ui/right-tabs-run.js`, `css/shell/right-panel.css`), a sister app's own Properties in the same tab. Its width is `--right-w`; `bimRpStill()` keeps what is drawn where it is on the screen. The full screen keeps its dock.

2026-12-27: V406 complete, the left panel of the clean screen (`docs/work-orders/v406/`): a rail with names, one head for its five panels, and the project as one list of five heads (`ui/left-list.js`, `ui/left-list-run.js`, `css/shell/left-list.css`), its storeys drawn by `bim/storeys-run.js` under the same head. The full screen keeps the browser it had. The rail's width is `--rail-w` in CSS and `bimLeftRail()` in code.

2026-12-27: V404 complete, one place for each thing (`docs/work-orders/v404/`): `src/js/engine/ui/places.js` names the one zone of every button, held by `tests/unit/places.test.mjs`. The Menu has fifteen entries, Settings is at the foot of the left strip, the views are in Project, the view buttons stand under the cube, and Find says where a thing is.

2026-12-27: V401 complete, a link others can open to look (`docs/work-orders/v401/`): the design is packed inside the link and drawn by a small page of its own, `look.html` on Pages; it can be saved as one file too. No server.

2026-12-27: V399 complete, the assistant in every step (`docs/work-orders/v399/`): a brief becomes the room table, storeys are copied and added, the design is checked against its limits, parking is laid out, the sun studied, the sheets and a one-page summary made. Each change is shown first. Not tried with a real key yet.

2026-12-27: V398 complete, an assistant beside the drawing (`docs/work-orders/v398/`): a chat at every step, with the person's own Anthropic key; it reads a zoning document into limits, places masses and makes options, each change shown first. Not tried with a real key yet.

2026-12-27: V396 complete, parking from the steps (`docs/work-orders/v396/`): one press in the Mass step lays out the lot round the buildings with CivilCraft's own engine, only the rows a car can reach, no more than are asked for, and again whenever the design changes.

2026-12-27: V395 complete, the time zone (`docs/work-orders/v395/`): a country that keeps one time all over is answered in the app; elsewhere Open-Meteo, its second address and the US National Weather Service in turn. Open from the comparison: sharing and the assistant wait for a server.

2026-12-26: V394 complete, views onto sheets and the look (`docs/work-orders/v394/`): the views in a list, dragged onto a sheet and updated in one press; the light look by one press with a light ground; the step's toolbar at any edge; panel layouts kept under a name. With it every line of the owner's list of gaps against Giraffe and Snaptrude that needs no server is built. Open: the time zone service (rank 10), parking from the path (rank 11); sharing and AI wait for the owner.
2026-12-26: V393 complete, side handles and quick picks (`docs/work-orders/v393/`): an arrow on each side of the chosen building, a length then Tab then its angle, select the same, show only this, the last commands, two lots merged, a paste that stacks.
2026-12-26: V392 complete, Program and Areas (`docs/work-orders/v392/`): the rooms in a table, asked for beside in the model, each changing the other; and a panel of areas against what is asked for.
2026-12-26: V391 complete, the storeys list (`docs/work-orders/v391/`): each storey opens its own plan with the one below faint, a floor is copied up or down, linked.
2026-12-26: V390 complete, draw on a sheet (`docs/work-orders/v390/`): lines, text, dimensions and viewports on the paper, as in AutoCAD's paper space.
2026-12-26: V389 complete, the first look (`docs/work-orders/v389/`): the left panel open, the sheet tabs out of the foot, a step goes where it says, a new building opens in 3D.
2026-12-26: V388 complete, storeys changed on the building (`docs/work-orders/v388/`): a bar with minus, the number and plus beside the height handle, and the keys `[` and `]`. Next on the list: a time zone that does not depend on one busy service.

2026-12-26: V387 complete, one small start window (`docs/work-orders/v387/`): address, name and unit, then the lot found or drawn. Next on the list: storeys changed on the building, by handle or key.
2026-12-26: V386 complete, a lot drawn on the map (`docs/work-orders/v386/`): corners pressed over the satellite picture anywhere, then dragged. Next on the list: one small start window (address, units, lot).
2026-12-26: V385 complete, three ready templates (`docs/work-orders/v385/`): homes, mixed use, industrial, from Home and from the Mass step. Next on the list: lots in more places, or a lot drawn by clicking on the map.
2026-12-26: V384 complete, a clearer drawing (`docs/work-orders/v384/`): floor lines, colour by use, quiet streets over a map, a new building brought into view, one card at a time. Next on the list: three ready templates (V385).
2026-12-26: V383 complete, the typed gap (`docs/work-orders/v383/`). Two or more chosen, right-click, Set the gap: the first stays, the others move.

2026-12-26: V382 complete, pushed walls that line up (`docs/work-orders/v382/`). A pushed side is pulled into line with neighbours, its own building's other sides and the lot's
lines, and to an equal gap.

2026-12-26: V381 complete, a height handle on the roof (`docs/work-orders/v381/`). A selected building's roof is dragged at once, with no double-click; a click on the
handle types the height, and what stands on the building goes with its roof.

2026-12-26: V380 complete, lining up heights and even spacing (`docs/work-orders/v380/`). A pushed roof or a lifted building is pulled level with its neighbours, the height limit, the
levels and whole storeys. Ctrl or Shift and click chooses several, and Space evenly makes the gaps between them the same.

2026-12-26: V379 complete, lining up sides and equal gaps (`docs/work-orders/v379/`). A building slid near others is pulled into line with their sides or middles, onto a lot's own and
setback lines, and to an equal gap in a row, with the lengths shown. Shift held lets go.

2026-12-26: V378 complete, corner and midpoint snapping (`docs/work-orders/v378/`). A dragged building lands its corners and side midpoints on another's, at the base and the roof,
and on a lot's lines.

2026-12-14: V349g, Home reworked for managing the work. The owner: "make it more intuitive and easy to manage stuff ...
make sure you think it hard". Every part of V349a stays, reordered (`ui/home.js`): one action bar (Continue the open
project, New project, Open project file, Open any file, Find a tool), each start offered once; Projects first, one row
each with its state (open now, open in a tab, closed with the day, unsaved work in amber), its own Open and Delete, a
find box and a Recent/Name sort kept in this browser; This project beside it with Save to a file when unsaved, the
timer, Coming up (overdue, today and the week's tasks and the fortnight's events; a task added or ticked off in place)
and the workflow tools; compact workspace cards; help (Find a tool, user guide, report a problem) in the rail. The
browser check `bim_phase349a_home_check.mjs` was updated to the new page but not run (no browser in that container).

2026-12-14: V349h, the empty "Recovered project" cards. The owner's list showed about 16 of them, 0 objects each. Cause:
`bimStoreReconcile` (`core/project-store.js`) took every store key but tpl:, lib: and img: for a project, so each sister
app document (craft:, V345) and splat capture (splat:) was listed as a "Recovered project", and its Delete would have
removed that app's work. Now `bimStoreIsProject` (no "word:" in front) decides; such entries leave the list at the next
start with their data kept, and Delete on one only takes it off the list. Home has Clear empty projects under the list
(`bimDocsClearEmpty`, `assets/templates.js`): closed projects listed with 0 objects go only when the stored record is
empty by `bimRecordEmpty`; one with work, unreadable, or open in another tab is kept.

## Repository restructure (2026-11-07)

The engine's 196 files are ES modules (imports and exports written by `tools/engine_modules.cjs`);
the build drops those lines and joins them as before. Unit tests: `tests/unit/` (`npm test`). Browser
suites: `tests/e2e/`; fixtures: `tests/fixtures/`. Docs: `docs/dev/` (this file), `docs/research/`.
`Phase/` (pre-phase backups, patch and falsify scripts), `wip/`, `Screenshots/` and the zips were
removed; the last commit that has them is 9dc7b87. Build after the restructure: 3935118 bytes,
sha256 9269b3fbeca327ab6f6d069199a55568881063730efff2ad1922c1e396587d37.

## OpenBridge UI enrichment (cross-cutting intake, 2026-10-22)

Research and task annotations were recorded in Notion before repository changes.
See `docs/research/research-openbridge.md` and `vendor/openbridge/README.md`: 17 curated
SVG icons, 124 scoped token values, exact Apache-2.0 snapshot, source copies,
checksums, offline workbench and intake tests. Production HTML and phase
completion remain unchanged. Open `wip/openbridge-ui-preview.html` from the repo tree.

This is supplemental UI work, not a numbered phase or a substitute for V169
3D assets. The research records the existing Notion/main-pipeline numbering
discrepancy for animation/traffic/Contents; no adjacent rows are renumbered,
rescheduled or marked complete by this intake. Further production integration
requires command mapping, full app regressions and owner review.


**Read this first in a new session.** One page. The detail lives in the docs listed at the bottom.

    canvas_v10.html   4446912 bytes (verified from the current working tree, 2026-11-15)
    sha256            235674e3df366887383737db3e83c8ffd59a693e23b220935e72c81a61cd9aa1
    markers           __acad3dV60 ... __acad3dV172, plus __acad3dV105b, __acad3dV113b, __acad3dV113c,
                      __acad3dV121b, __acad3dV124b, __acad3dV166b, __acad3dV166c, __acad3dV166d, __acad3dV171b,
                      __acad3dV171c, __acad3dV171d, __acad3dV172b, __acad3dV172c, __acad3dV172d, __acad3dV172e,
                      __acad3dV172f, __acad3dV172g, __acad3dV172h, __acad3dV174, __acad3dV175a
    runtime           runtime/: Pyodide 0.29.5, Ladybug's five wheels, Pyodide's numpy and Radiance's gendaymtx as
                      WebAssembly (the release rad6R0P1a), 15 files each pinned in runtime/MANIFEST.json
                      (tools/check_runtime.py); asked only when a Ladybug analysis runs (V172b, V172c); and
                      three.js 0.187.0 (V325) as one classic script with its licence, 2 files, asked only when the
                      rendered view is (V194), with its glTF addons and Draco's decoder (V195); and BimCraft's IFC
                      engine with Manifold, 5 files, asked only when an IFC file is opened (V196): 24 files in all
    tests             140 suites, 7156 checks, 0 failures after V172f (historical full regression on main 3f0bcbc,
                      2026-11-07); 280 unit tests (npm test, 2026-11-15)

    The user guide (V142): every phase updates docs/src/, its log entry and BIM_APP_VERSION, then
    runs tools/dump_catalog.py and tools/build_docs.py. The V142 suite and the Pages workflow
    refuse a guide that does not match the build.

    Run the regression in parallel: tests/run_all.py [build] [filter] [-jN], default -j6,
    about 4 minutes; give it the build's absolute path. tests/falsify_all.py
    <falsify_phaseNN.py> <suite.py> [-jN] proves every broken variant is caught: a minute for a
    small suite, seventeen for V123's (56 variants of a 108-check suite); a suite that hangs on a
    variant is reported TIMEOUT. Every current suite is in tests/, the folder the runner reads;
    commit new and amended suites there. Patch and falsify scripts, and each phase's pre-phase
    backup, are in Phase/. The suites need Playwright's Python package and Pillow (V116's reads
    pixels) -- in a fresh container, pip install playwright pillow before the baseline run. Pin
    Playwright to the version of the Chromium in /opt/pw-browsers (1.56 for chromium-1194, V166c;
    1.63.0 for chromium-1243, 2026-10-25),
    and build cjval (cargo install cjval --features build-binary): without it V139 and V140 skip
    three checks.

    The source is src/, by feature (2026-10-25, CLAUDE.md "The source"): the page, 13 CSS files and
    the engine's 196 files in feature folders, and V172b's adapter to Ladybug, src/py/bim_ladybug.py.
    tools/build_app.py joins it into canvas_v10.html, the build above, byte for byte; --check fails
    when they differ. Pages serves the same app as separate files (tools/check_site.py proves they
    run alike).

Never read or output canvas_v10.html whole and never edit it by hand. Edit `src/`, then use
`tools/build_app.py --check` or the check required by CLAUDE.md Rule #1 to verify the generated build.

---

## Historical roadmap snapshot - Buildings from LOD1 to LOD3 (V139 to V145), then the hub's history and branches, the envelope and MEP

The owner looked at Giraffe (giraffe.build), a map-first feasibility app, and chose four of its
ideas, ahead of the MEP runs, then asked for the map "just like how giraffe do". The research, with an
inventory of everything Giraffe does against this app, is in `docs/research/research-giraffe.md`.
In V135 the owner pointed at GeoLibre (an open-source GIS) and chose its portal search (V135), then
colour by attribute with legends (V136) and the map on 3D terrain (V137), ahead of the envelope.
What was and was not taken from it is in `docs/research/research-open-data-portals.md`.

After V138 the owner set the next track: "a progression from LOD1 to LOD2, and then ultimately LOD3
... imagery reconstruction based on the facade ... do it carefully". The research, the sources and the
reasons for the order are in `docs/research/research-lod-reconstruction.md`. In short: automatic where the
research is proven (LOD1.3, LOD2 from OSM roofs and from LiDAR, 3DBAG's method), guided by the owner
where it is not yet (LOD3 openings from rectified facade photos), each level verified as V138 verifies a
survey. The GPL tools (roofer, City3D, val3dity) are methods to follow, not code to copy.

V128 to V130 settled how commands are found (see Recently finished):
- **V128:** one command search over every command and tool.
- **V129:** a centred shortcuts panel, and real tooltips.
- **V130:** that panel holds every tool too. The dock is one row of the tools pinned for the
  discipline.

**Rules for new commands and keys:**
- A new command goes into the search (`CADCMDS` or the ribbon registry, with synonyms in
  `BIM_CMD_TERMS`).
- A new key goes in `A3D_KEYS`, with the command it runs (`cmd`).
- A new ribbon tool appears in the Tools and shortcuts panel by itself. Only add it to
  `A3D_DOCK_PIN_DEFAULTS` if it is one of a discipline's few most-used tools.
- Check any chrome change against the drawing space and the suites' fitted views:
  - V129's taller dock broke four suites' geometry.
  - V130's shorter one put a sketch's midpoint grip under the gizmo's X box in V110 (a grip wins
    a press, V97).

**Design rule (owner, V147): every redesign works on a phone, a tablet and a computer.** Each UI
phase's suite checks three sizes, measured in the browser:
- a phone, 390 x 844, touch;
- a tablet, 820 x 1180, touch (and 1180 x 820 where it differs);
- a computer, 1500 x 950, mouse.

On touch, targets are at least 36 px and nothing depends on hover. On a phone, panels are bottom
sheets; on a tablet, drawers; on a computer, docked and resizable. The breakpoints are the app's
three tiers: compact up to 720 px wide or 500 px high, medium up to 1024 px, desktop above.

**Design rule (owner, V125):** keep the interface clean and consistent, following Rhino's model
(see `docs/research/research-structural-ui.md`).
- Settings are Properties pages that follow the selection.
- An analysis is a display turned on and off by its command.
- A feature adds a window, rail tab or toolbar strip only when no existing one can hold it.

| # | Phase | Scope | Notes |
|---|---|---|---|
| 139 | LOD-A: LOD1.3, labelled LODs, CityJSON | **Done** (see Recently finished) | `docs/research/research-lod-reconstruction.md` (1, 4, 6). |
| 140 | LOD-B: LOD2 from OSM roofs | **Done** (see Recently finished) | `docs/research/research-lod-reconstruction.md` (7). |
| 141 | Panels and Analyze | **Done** (see Recently finished) | The owner's order: panels and Analyze, Simulation, terrain, then the LOD track again. |
| 142 | User guide and versions | **Done** (see Recently finished) | `docs/`, `tools/build_docs.py`, `tools/build_site.py`; the site keeps every older build at v/<version>/. |
| 143 | Simulation | **Done** (see Recently finished) | Next: weather years (EPW, NASA POWER) for expected yield; sun on facades; wind and energy later. |
| 144 | Terrain | **Done** (see Recently finished) | Breaklines, boundaries, own faces, slope/elevation/aspect bands, LandXML 1.2 in and out. |
| 145 | Grading | **Done** (see Recently finished) | Daylight slopes (fans, valleys), the proposed surface, exact TIN-to-TIN cut and fill, the cut and fill map, spot elevations, slope arrows. Next: sloped pads, retaining walls, sections along an alignment. |
| 146 | Hub H1: element history | **Done** (see Recently finished): commits, per-element diffs, restore, an element's history, saved with the project | The first piece of the owner's "GitHub for BIM" (`docs/research/research-bim-hub.md`). Every object already has a stable ID and the project is JSON. |
| 147 | The right panel, redesigned | **Done** (see Recently finished): a bottom sheet on a phone, a 340 px drawer on a tablet, 36 px touch targets; tokens for dark and light, sentence-case headers, one row grid, one input and button style, Show all, resizable and minimisable. Next: More for rarely used fields, type by type | The owner's note: "clean up more... aesthetic and minimal, easy to use". `docs/research/research-presentation-panels.md` (3). Every Properties suite is amended where the markup changes, never the behaviour. |
| 148 | Analyze, redesigned; results as layers | **Done** (see Recently finished): a list in four groups with a search; Add as layer for sun hours, rain, slope, elevation, aspect and cut and fill; Layers' Analysis and Data sections. Next: result layers on sheets, locking, blend modes with the boards | QGIS writes a processing run's outputs as layers into a named group. `docs/research/research-presentation-panels.md` (2). |
| 149 | The shell on phone and tablet | **Done** (see Recently finished): a tab bar and a drawer on a phone upright, the rail and a drawer on a tablet upright or a phone on its side, unchanged on a computer; safe areas. Next: a context menu on a long press when the drawing has one | The owner (V147): "consider the adaptation for phone, iPad/tablet, and computer". |
| 150 | A tool palette for a phone and a tablet | **Done** (see Recently finished): the essentials in a frosted capsule, dragged anywhere, docked upright at an edge, folded to one button; the dock gives way to it on a phone and an upright tablet | The owner: "make it clean like how Apple did it ... only the essential ones". |
| 151 | Hub H2: branches and merge | **Done** (see Recently finished): branches switched between and compared by their numbers; a three-way merge per element and per field, conflicts side by side, Keep or Take; a merge version with two parents. Next: a graph of the branches; solar and usages in Compare | Replaces "Design scenarios" (Giraffe's scenarios, Revit's Design Options). |
| 152 | Render R1: GPU-friendly batches | **Done** (see Recently finished): merged chunks, one object table on the GPU sending only the rows that change, the camera alone sending nothing; 5,000 elements in 1 draw call instead of 5,000, the same pixels; the per-object path kept as the fallback. Next: the table's upkeep only for objects that changed; culling; instances | The owner (V151): WebGPU for efficiency and scale. |
| 153 | Render R2: the WebGPU engine, WebGL kept | **Done** (see Recently finished): WebGPU where the browser has it, from V152's description; WGSL shaders, the table as a storage buffer, 4x multisampling, every draw in a render bundle replayed with only the camera sent; WebGL while it starts, without it, after a lost device or a failed frame, by choice (GRAPHICS), and for the map and terrain in 3D | WebGL stays for devices without WebGPU (iOS before 26, some Android phones and browsers). |
| 154 | Render R3: the map and terrain in WebGPU | **Done** (see Recently finished): the basemap and the draped terrain drawn with WebGPU (tile textures with mipmaps made on the GPU, given back with their tiles); outlines pulled toward the eye in both engines, ending their depth tie with the face | V153 handed those frames to WebGL. |
| 155 | Render R4: culling and BENCHMARK | **Done** (see Recently finished): chunks by 64 m cells, a chunk out of view not drawn in either engine; WebGPU bundles per chunk and pass, kept; BENCHMARK times 5,000 and 20,000 elements with both engines on the owner's own devices | The owner's "easier to scale later". |
| 156 | Render R5: the frame's upkeep and picking | **Done** (see Recently finished): the owner's BENCHMARK read in (5,000: WebGPU 3.1 ms, WebGL 4.1; 20,000: 9.3 and 10.5, all well within 60 fps); the frame's upkeep cut down (no search for removed objects unless the count says one is gone; a type's colour once a frame); a click on a model over 20,000 faces picked by a WebGL id pass, even while WebGPU draws (here 56 ms against 198) | The next cut: upkeep only for what changed, once every edit path marks what it changed. |
| 157 | Site context C2: the whole surroundings | **Done** (see Recently finished): from the same free Overpass API, four new kinds (railways, airports, power, land use) and every line kind with a 3D surface: roads as strips of their width (the width tag, lanes at 3.3 m, else by class), coloured by use (car road, pedestrian zone, footway, cycleway, path); bridges as decks 6 m up a layer, on piers every 30 m; tunnels as their line only; rail 3.2 m, tram 2.6 m, platforms 1 m high; runways 45 m, taxiways 18 m, aprons and helipads paved, the aerodrome its boundary; trees as trunk and crown at their height, tree rows a tree about every 8 m; pylons and the line hung 20 m up; land use as a ground tint; all following the terrain. Not done yet: fetching a large area in tiles; woods filled with trees; tunnels dashed in plan; man_made=bridge outlines, stations and terminals; OpenRailwayMap; the US NBI, NTAD and FAA layers as V134 presets | `docs/research/research-site-context.md`; the owner's notes on free infrastructure sources (Overpass, OpenRailwayMap, NTAD). |
| 158 | Site analysis SA1: the workspace and the standard | **Done** (see Recently finished): a Site tab on the rail; the stages as buttons; Define (boundary, project type, questions); the ten categories in their fixed order, each with its findings, a desk checklist and a site checklist; findings with class, severity, confidence, source, date, note, photograph and a numbered pin on the plan, red flags first; Fill from the model (location, built context, property, data layers, terrain relief and slope, water, day lengths, trees, streets by use, rail, airport, power, land use), refilled in place keeping what the owner said. Analysis and Data made group rows in the Layers tree, as Context is. Not yet: pins on sheets and opening a finding from its pin; findings drawn as diagrams | `docs/research/research-site-analysis-process.md`. The owner: "i want to standardize the whole process". |
| 159 | Site analysis SA2: climate and risk | **Done** (see Recently finished): research on how professionals present climate and risk (`docs/research/research-climate-risk-presentation.md`); Site analysis moved inside Analyze (the owner: "they should be together"); CLIMATEGET from ERA5, CAMS and USGS (free, no key); the Climate and risk board: header, nine indicators with states, nine figures (temperature with rain, wind roses, hourly heat map, sun path, degree days, solar, psychrometric comfort, earthquakes, PM2.5) each titled with its finding, sourced and tabled; hover, print A3, phone. Not yet: wind and sun on the plan, ventilation potential and UTCI, EPW input, the flood summary (SA3) | `docs/research/research-arcgis-site-analysis.md` (2, 3); `docs/research/research-climate-risk-presentation.md`. |
| 160 | Site analysis SA3: regulation | **Done** (see Recently finished): the zoning record (district, uses, FAR, height, storeys, coverage, parking, the source), by hand or from council layers under the lot (the district, and the FAR and height where the layer has them: MapPLUTO, an FSR and building-height layer, feet to metres); a rule for each kind of side, as Giraffe's envelope tool has (a setback at the ground, steps, an angular plane; the street wall and stepback and the sky exposure plane at the front); any side's role by hand (a corner lot's two fronts); the envelope in 3D, exact, of whole flat faces, on its own layer, rebuilt with each change; the yield (plates by storey, capacity, FAR, what governs, net, units, parking); the design checked (GFA, height, coverage, elements outside); the Zoning and yield board (indicators, the zoning analysis table, two sections at true scale after ZD1, the rules by side, the plan, the plates, the yield). Not yet: massing generated inside the envelope and costs (the Generators and Costs rows below); overlays and bonuses; parking and loading layout; the flood summary | `docs/research/research-zoning-envelope-yield.md`, with what was taken from Giraffe and what was not. |
| 161 | Site analysis SA4: access and people | **Done** (see Recently finished): ACCESSGET from OpenStreetMap (one Overpass request: the network, places, parks, stops and routes) and the US Census (TIGERweb, the ACS 5-year), free; walk times from the lot along the network (Dijkstra, 80 m a minute, steps slower, leaving the lot anywhere along its frontage), the rings of 5, 10 and 15 minutes as service-area lines; daily needs in seven kinds (a park to its edge); stops grouped with their lines; the frontage streets with class, speed, lanes, sidewalks; LEED ND's intersection density and route directness; the tract, county and state with margins of error (the Census Bureau's formulas, differences tested at 90%); eight findings; a Walk times layer on the plan; the Access and people board (ten indicators, eight figures). Not yet: GTFS frequency, cycling and slope-aware walks, census figures for the whole walk shed | `docs/research/research-access-people.md`. |
| 162 | One Analyze; the boards are pages of the set | **Done** (see Recently finished): Analyze is one list by the ten categories, each with its data, analyses and findings, Model at the end, one search; the boards are pages in Presentation beside the sheets (thumbnail, the main view, Present, Print set, + Board), and Analyze links to them | The owner: "they should be just one ... it should be on the presentation layer". `docs/research/research-one-analyze-boards.md`. |
| 163 | Open SketchUp files | **Done** (see Recently finished): openskp's TypeScript reader (MIT, with fflate and earcut) bundled and compiled to ES5 syntax by `tools/openskp/build_reader.mjs`, inlined by its hash as a script of its own, the licences in it; a `.skp` from any SketchUp (the 2021 ZIP too) opens as locked solids per placement and material, each face once, the tags as sub-layers of the file's layer (colour, on and off), see-through materials on a sub-layer at their opacity, textures by the colour SketchUp keeps with them, named components as Assets blocks; Properties says where each came from; Import CAD, SKPIN, the library's Import. Not yet: textures drawn as images, a face's own tag, hidden instances, SketchUp's scenes as views | `docs/research/research-sketchup-import.md`. | The owner chose this from openskp (github.com/iamahsanmehmood/openskp): a file toolkit in five languages, not a modelling app, so only the browser reader is taken. After V162, as the owner asked. |
| 164 | Site analysis in the model I: the button, and the climate around the building | **Done** (see Recently finished): **Analyze site** (`ANALYZESITE`) from the site's place or an address -- the context (300 m at least), then the access, the climate with the site's time zone beside them, the zoning where a council layer covers the property, each step listed (Done, Partly, Failed, Skipped), one undo step; six analyses drawn as live, editable `diag` elements on Layers > Site analysis (compass and distance rings, sun paths on a dome, the model's shadows on three dates, winds by season and the strongest, isovists and named views, road noise by CRTN screened behind buildings by ISO 9613-2); kept through a re-run when changed, deleted stays deleted, Reset; a key on the view; each a row in its category. Removed: the stages, Define, typed findings, photographs, pins, checklists | `docs/research/research-site-analysis-in-model.md` (sections 1, 3, 5, 7). |
| 165 | Site analysis in the model II: land and water | **Done** (see Recently finished): a Ground and water step in Analyze site (the ground every 5 m for 150 m around from AWS Terrain Tiles, kept in metres above sea level; FEMA's flood zones for US sites); six layers -- contours at round heights coloured by height, slope in five classes and aspect read for warmth (Horn's method, off at first), flow lines by Strahler order with the divides between the large catchments and the land draining onto the site (Priority-Flood and D8), ponds, FEMA's zones with their base flood elevations; three findings; an area picked by its inside. Not yet: the ground finer than the tiles, culverts and pipes, flood depth, the site's own drainage design | `docs/research/research-site-analysis-in-model.md` (2). |
| 166 | Site analysis in the model III: movement | **Done** (see Recently finished): the access step's one Overpass request also asks for the crossings' controls, the doors, the garage entrances and the car parks, and keeps every street within 800 m with the tags movement reads (a budget of 6,000 nodes, the window kept said); six layers -- the street hierarchy by class, cycling level of traffic stress by the 2012 criteria with the 2016 crossing table and the site's low-stress reach (off at first), transit with its 8- and 12-minute catchments and PTAL where OpenStreetMap maps the headways, walk times (off at first), the way to each daily need, vehicle access (driveways, an arrow at the lot line or a provisional entry from the lowest street, doors, car parks, on-street parking by side); colours for the dark plan and a light map; two findings new and Transit's with PTAL. The owner: no timetable files, only free online data; Transitous not used (its terms would open the code and rule out selling the app). Not yet: headways where OpenStreetMap has none, daily traffic, refuges and bike-lane widths beside parking, one-way streets ridden one way | `docs/research/research-site-analysis-in-model.md` (4). |
| 166b | The panels | **Done** (see Recently finished): Properties' Analysis tab gone (Project, Site, View); Frame analysis's settings, results and floor loads, and the areas by usage, in their Analyze rows; the usages on Project; the left panel's edge dragged by mouse, pen or finger (242 to 560 px, the drawing keeping 320 px beside Properties, kept in this browser, a double click to reset, the keys of W3C's window splitter) and a button that widens it a step at a time (WCAG 2.2's 2.5.7); a computer's layout, a tablet on its side included | The owner: "make sure to fix the right panel also since i still see the analysis tab on it ... left panel needs to be dragable like the right panel also". `docs/research/research-panels.md`. |
| 166c | The analytical member, cleaned | **Done** (see Recently finished): the four fields `bimAnalyticalModel` gave each member and nothing read -- `hy` and `hz` (dead since V126 took the section from the profile), `p2` and `material` -- no longer written; the member is derived on every solve and never stored, so no project carried them | V166b's follow-up: `falsify_phase125.py`'s retired `column_axes_swapped`. |
| 166d | Properties' width by one press | **Done** (see Recently finished): a button in Properties' header beside the minimise (30 px, 36 on a touch screen) widening it 240, 320, 400, 480, 560 within what the screen allows, then back to 240, its label saying where the next press goes (WCAG 2.2's 2.5.7 and 2.5.8); the drawing keeps 320 px beside the left panel at its narrowest; the edge a W3C window splitter (Left widens, Home, End, Enter minimises) dragged by any pointer; docked by the stylesheet's own query; the shell's audit reaches Properties' header | V166b's "Not done". `docs/research/research-panels.md` (V166d). |
| 167 | Standards registry | **Done** (see Recently finished): every standard, guideline and assumption an analysis applies is a record (32 topics: 18 applied, 14 in the US catalogue), each edition with where and when it is in force, its source to the section and the level it was read at; one reader, the edition in force for the site's place (from the address search) and the project's date, the most specific winning, a method applied outside its place saying so; overrides with a reason; stamps on every run and on the data fetched once, Out of date with why; packs with their SHA-256 and every difference shown first; Properties > Site > Standards (`STANDARDS`); no standard's number left in code, which a suite scans for. Not yet: IDS-shaped checks (I2), a pack's export, the roofs, survey tolerances and usages' defaults as records | The owner: "building a system based on the industry standards (but flexible enough when the standards changed)". `docs/research/research-standards-registry.md` (As built). |
| 168 | Site analysis in the model IV: land | **Done** (see Recently finished): land use by LBCS's activities through a crosswalk checked against LBCS's descriptions, in LBCS's hues stepped to pass the colour-blindness checks for every pair on the light map and the dark plan, every area outlined, three families textured, named on large areas; the mix on a 5 m grid with Cervero's entropy over the eight families; the figure-ground with Spacematrix's GSI, FSI, OSR and L for the 400 m square and its 100 m cells, and the grain; green and trees with 3-30-300 (the trees seen by the sight lines, the canopy on a 2 m grid cut to the context and said, the walk to a public green space of 0.5 ha or more); the zoning around in a council layer's own colours, read once from its drawing info; four findings; LBCS, Spacematrix, 3-30-300 and the app's land settings as records (the owner: 500 m, 0.5 ha, 8 families). Not yet: Spacematrix's types (the book not read), a land cover map for the canopy, the canopy beyond the context's square | `docs/research/research-site-analysis-in-model.md` (6, As built). |
| 169 | Assets: people, cycles, vehicles, parking and trees | **Done** (see Recently finished): thirteen models in Assets for scale and the simulations, each built from its parameters and the standards registry (a new area, Assets, eleven topics): a man, a woman, a child of 8 and a seated person at NCHS's mean heights with NASA's proportions (eyes, shoulders), a wheelchair user at the Access Board's measured sizes within ADA's clear floor space, its turning space on the plan; LTN 1/20's cycle and Sheffield stand; Manual for Streets' bay; AASHTO's P, SU-30 and CITY-BUS from the Green Book's 7th Edition (the owner's copy), each with its turning path on the plan, left or right; broadleaf and conifer trees by the Urban Tree Database's types; a deciduous tree bare out of the site's growing season (ETCCDI's GSL from the climate), its trunk alone casting a shadow; the context's mapped trees by their leaf tags, needle-leaved ones cones; a standards change rebuilding every placed asset. Not yet: turning templates through an angle, glTF models | The owner (V166): "do we have asset designed yet ... trees, building shape, human, bike, car for later simulations?" `docs/research/research-assets.md`. |
| 170 | Animated site analysis | **Done** (see Recently finished): one clock for every analysis, still until Play; Pause keeps the moment, Stop gives the still drawing back; the app opens still, and pauses where the device asks for reduced motion while it plays; the clock waits while the page is hidden. Marching dashes along the water's flows, the views, the vehicle entries and the routes (as drawn) and along the walks, the ways to daily needs and the stops (away from the site); the winds drawn on, tail to tip; the 100 m rings growing outward as one ripple; the layers coming in one after another at each Play; the sun along its path from sunrise to sunset of the study's day, with one shadow at its moment, the sun study in plan on the same clock, the project's time unchanged. Motion a style of each element (Properties, Motion), kept when the analysis runs again. Play, Pause and Stop in the status bar, first and as icons on a phone or tablet; PLAY. Save image with the 3D model (it had the overlay only). No video and no batch stills (the owner) | `docs/research/research-animation.md` (9, as built). V171's traffic and pedestrians draw with the same clock. |
| 171 | Simulation S1: traffic and pedestrians around the site | **Done** (see Recently finished): Traffic and people in Analyze's Access, on V170's clock (`TRAFFIC`): V166's streets within 300 m, lanes capped by a mapped width; cars by the IDM (the authors' standard car at the street's speed) and MOBIL, entering where there is room, seeing the next line, taking an amber only when they reach their line in it, keeping a signal clear, turning left after the oncoming inside the junction, claiming the lane they go into; each mapped signal's own assumed plan (Webster's cycle held between 60 and 120 s, Kell and Fullerton's yellow and red clearance, every green at least WALK and the crossing at 3.5 ft/s), all-way stops, stops on one approach, right of way as SUMO gives it; each street's typical traffic by class at Florida's 9%, half each way, turns by NCHRP 255 with no exit drawing more than its junction's busiest way in, a ramp its quieter end's; the design's trips by San Diego's rates from its usages; walkers at Helbing and Molnar's speeds over the junctions' corners, crossing only where a crossing is, on green at a signal, cars giving way on their half; typed-array pools by quality (Light, Normal, Detailed, from the device); drawn in plan and 3D; Run lays the plans, the entry's queue, the doors' people and the junctions' delays. Not a calibrated model, and said. Not yet: protected lefts and turn lanes, crossings between junctions, left-hand traffic, offsets between signals | The owner chose to build on valdrada's methods inside the app (`docs/research/research-valdrada.md`), credited; none of its code is in the build. `docs/research/research-traffic.md` (8, 9). |
| 171b | The analysis workspace | **Done** (see Recently finished): the site analysis as a place one goes into and leaves, as archiMap and Forma show theirs; Analyze site ends in it; a bar over the view names the analysis in focus; the 23 analyses on the left in six groups, one in focus drawn alone, others ticked under it (the layers' visibility, one undo step); the one analysis on the right where Properties is (its sentence, settings, Play, chart, key, source, standards, Run again, Select, Reset); the view quiet in the app's light or dark mode (ground, map greyed and faded, context in the mode's tones, words and key); the drawing tools put away; a phone's chips and Details; `SITEWORKSPACE` | `docs/research/research-analysis-workspace.md`; the owner, 2026-10-25: the look follows the mode, one analysis at a time. |
| 171c | One Analyze | **Done** (see Recently finished): Analyze is the workspace, opened and left with its tab; the left one list (the site and Analyze site, Overview, the ten categories with the analyses that answer each, Model), nothing opening in place; the right what is picked (the overview with the red flags first and the run's steps, a category's question, findings, analyses and data, an analysis's panel with what it found, a model's analysis with its settings and buttons); a pick over a selection keeps it; a phone's sheet | The owner: Analyze and the site analysis "should not be two separate hubs", the words on the right. `docs/research/research-analysis-workspace.md` (V171c). |
| 171d | The sun path, one clock | **Done** (see Recently finished): the sun's math held to NREL's SPA (0.003 deg), the dome already the owner's formula; the sun's elements follow the place, the time zone, the date and the time without a run; the day studied, the sun now with its altitude and azimuth drawn, the analemma, the temperature on the sun's band of the sky by hour and month; Play through the day or the year, the shadows following; the zone kept with the site and its standard time (Open-Meteo's offset is the request day's), daylight saving Off or Auto; hours beside their dots, path names on their paths; the panel: the sun now, sliders, the turning points by hemisphere, two diagrams | The owner: the sun path, its animation and the shadows should agree through the hours and the dates; sliders; a temperature mesh; the solstices broken down. `docs/research/research-sun-path.md`. |
| 172 | Site analysis SA5: tools and synthesis, ArcGIS's way | **Done** (see Recently finished): one pane for every analysis tool (typed parameters checked as filled, Run, messages, History to rerun from, results as layers); buffer, distance, slope classes, exclusions, weighted suitability in Esri's four steps (criteria, transform, weight, locate); the constraints and opportunities map; the buildable area (Pennsylvania's site capacity calculation, the owner); sun hours left to V172c (the owner, 2026-10-27); each tool a guide page in one template (summary, usage, parameters, how it works) | `docs/research/research-arcgis-site-analysis.md` (1); `docs/research/research-site-analysis-tools.md` (the research and the owner's four decisions). |
| 172b | Ladybug L1: weather and comfort | **Done** (see Recently finished): Ladybug Tools' own Python (AGPL-3.0, the owner's choice), unchanged, run by Pyodide in a Web Worker made on the first run, its runtime committed with the site and pinned by SHA-256 (`runtime/`, the zero-dependency contract's one written exception): an EPW or a station's ZIP opened from a file, or Open-Meteo's last full year; UTCI in CBE Clima's four conditions, the psychrometric chart with the PMV zone at 0.5 and 1.0 clo and Ladybug's five strategies, the wind rose, the design days, on the climate board and in Analyze's Climate, Ladybug credited; and the boards made editable (the owner, 2026-10-31): Edit under the drawing's Snap, Grid and Ortho, any analysis on any board, boards of one's own | `docs/research/research-ladybug-tools.md` (the experiment, the owner's decisions of 2026-10-26); `docs/research/research-ladybug-weather-comfort.md` (the phase's research, 2026-10-31). No Honeybee export (the owner). |
| 172c | Ladybug L2: sun-hours and radiation on the model | **Done** (see Recently finished): Ladybug's incident radiation (its SkyMatrix, Radiance's own `gendaymtx` built to WebAssembly from the release rad6R0P1a, Tregenza's or Reinhart's sky) and direct sun hours (its Sunpath, the day studied or the year) on each face of the model's solids, the app's rays over a bounding-volume hierarchy, Ladybug's own sums; kept, out of date and why, drawn in Ladybug's legend colours, two rows in Analyze's Climate; beside V143's Solar and V148's Sun hours (kept, the owner) | `docs/research/research-ladybug-sun-radiation.md` (with As built, 13). |
| 172d | Storage A1: large projects in IndexedDB | **Done** (see Recently finished): a project record localStorage refuses goes to IndexedDB (`BIM-Personal`, store `projects`), a pointer in its place written once the record has committed; boot reads it back and saves nothing until then; switching parks and reopens it; deleting removes it; a waiting autosave written when the page is hidden. What fits stays where it was | `docs/research/research-local-storage.md` (D1, D9, D10; the owner, 2026-10-31). |
| 172e | Storage A2: the library and templates in IndexedDB | **Done** (see Recently finished): the Assets library and templates localStorage refuses kept in the database (`lib:family`, `tpl:<id>`), pointers written once committed, the library read back after start with anything added meanwhile kept; the browser asked to keep the app's storage at the first Save (D3) | `docs/research/research-local-storage.md` (D1, D3). |
| 172f | Storage A3: every project in IndexedDB, the old keys retired | **Done** (see Recently finished): every project, template and the Assets library in the database (`BIM-Personal` version 2, the schema version), the list under `acad3dProjectsV2`; the older keys copied in one transaction, read back, compared, then removed if unchanged; older keys found later kept when they hold anything; every write committed explicitly and a `pagehide` journal; a project open in another tab read-only here, with Take over (Web Locks) | Same note, part 13 (D1, D7, D9, D10; the owner's F1, F2). |
| 172g | Storage B: files as the real save | **Built** (PR #69; the browser check clean; the new suite 49/49, V115, V172d, V172e, V172f passing; the full regression not run): a "not saved to a file" marker on each project, a reminder after 30 minutes and at the first save in Safari or a private window (D2); Save and Open through the File System Access pickers in Chrome and Edge, download and a file input elsewhere; the envelope version 2 with the view; an optional `.acad3d.json.gz` known by its first bytes (D4); the `file://` build told when storage is refused (D5) | Same note, D2, D4, D5; part 14 (research 2026-11-07, PR #69: e16-e19, the independent check 13 of 14 confirmed, 1 corrected; the owner's G1-G5, all as recommended: the first-save reminder wherever `persisted()` is false, gzip in a worker, Save as offers both types, ask before overwriting a file changed elsewhere, no warning at leaving). |
| 172h | Storage C: installable and offline | **Built** (the build checks, `npm test` 28 of 28 with 6 new, the browser check 21 of 21 and one fault it found fixed; no phase suite, the full regression not run): a manifest (`id` `/BIM-Personal/`, standalone, 192, 512 and maskable icons, an `apple-touch-icon`) and an ES5 service worker at `/BIM-Personal/sw.js`, both written by `tools/build_pwa.py` into the Pages site only; the page and its four `?v=` bundles from one precache (option C, amending D6's network-first page), the Ladybug runtime cached on first use, the guide, the one-file build and other sites left to the network; "A new version is ready" with Reload and Later, Reload asking every tab and letting the new build in only when none has work not yet in the database; "Ready to work offline" once; a self-removing `tools/sw-remove.js` kept ready | Same note, part 15 (research 2026-11-07 to 11-08, PR #70: three parallel researchers, experiments v172h-e01 to e07, the independent check 30 of 32 confirmed; the owner's Q1-Q7, all as recommended). |
| 173 | Site analysis SA6: the Contents pane | The owner's D1-D14 all as recommended (2026-11-07). **V173a built** (branch `v173a-symbology`; the build checks, `npm test` 46 of 46 with 9 new; no browser check yet, the full regression not run): a data layer coloured by a number is classified by `map/classify.js` (natural breaks and 5 classes by default; quantile, equal interval, standard deviation, pretty, log, manual) on ColorBrewer ramps (`map/colour-ramps.js`, written from its schemes file), its method, classes, ramp, reverse, interval and breaks in Properties, one undo step each, its classes as the row's swatch and legend patches in Layers, its fit (GVF) and notes said; V136's suite amended for the new default. PR #75. **V173b built** (branch `v173b-filter-labels`, on V173a; `npm test` 57 of 57 with 11 new; no browser check): a data layer's filter as CQL2 text (`map/layer-filter.js`, ported from the research's parser: three-valued, LIKE without RegExp, never eval; D9-D11), limiting what is drawn, picked, classified and labelled, with a clause builder in Properties and a count in Layers; labels from a field or a template (D12), areas at polylabel's pole of inaccessibility (ported, ISC, credited), lines at their middle, points beside, greedy collision. PR #76. **V173c built** (branch `v173c-list-by`, on V173b; `npm test` 62 of 62 with 5 new; no browser check): the Layers tab's List by switch, Drawing order (as before, the kinds in paint's fixed order), Source (data layers by server with failures counted, results, site analyses, the model) and Selection (each layer holding the selection, with its count) (D1); data layers listed top-first and dragged to their place, one undo step (D2, D3). PR #77. **V173d built** (branch `v173d-layer-cake`, on V173c; `npm test` 68 of 68 with 6 new; the browser check 2026-11-08 in Edge over http, V173a to V173d driven once each: 19 of 19, no console errors, no [BIM] warnings; the full regression not run): McHarg's layer cake (D13), a Layer cake toggle in the Layers header that lifts each site analysis layer shown, then the shown data layers (paint's order, so a higher tier draws over a lower), to heights of their own (a fifth of the context radius apart, 10 to 200 m), through bimDgW and the data layers' draw, pick and labels, with each tier's frame and name; a plan turns to the oblique view; result layers stay in plan; analyses are not picked while lifted (their edits work at the ground); data rows also step Up and Down for touch screens. V173's four parts are built; next, after the PRs merge and the owner's browser check or regression: V174. The layer stack by drawing order, by source and by selection, a legend patch under each layer; symbology (by category, graduated, stretch), labels and a filter (definition query); the stack exploded in 3D as McHarg's layer cake | ArcGIS Pro's Contents pane. |
| 174 | Presentation P1: boards | **Built** (PR #82, merged 2026-11-08). **Researched** (2026-11-08, PR #80, merged; the owner's D1-D20 all as recommended, 2026-11-08: "just go for it"; the build in four parts, V174a to V174d, D20): `docs/research/research-presentation-boards.md`, from six working notes, experiments `v174-blend`, `v174-layout`, `v174-pages`, `v174-scalebar`. Found: Figma has 18 blend modes plus Pass through, not 16, so the board offers the W3C 16 under Figma's names (canvas, CSS, SVG and PDF all have them; Chromium within 1 unit of the formulas); the app's "ANSI D" is Arch D (24 x 36 in); ISO 216 is a table, not a rounded rule; recommended: an HTML and SVG board with canvas map frames (D1). V162 made the site analysis's boards pages of the set, and V172b their figures editable (arranged, added, sized under Snap, Grid and Ortho; boards of one's own); this phase is boards you design. New Layout's page gallery (ANSI, Architectural, ISO, portrait and landscape); map frames with a live legend, north arrow and scale bar. A board is a sheet you design on: one layer tree (frames, groups, lock, hide, reorder), opacity and blend modes on every element (the W3C's 16, under Figma's names; Figma adds two linear modes no canvas or PDF has), masks, shapes, text, images; align, distribute, smart spacing; rows and columns that space their children (a light auto layout). **V174a built** (branch `v174a-tree`, PR #82, draft; rebuilt 2026-11-08 after the owner rejected the first build's separate element tree and panel: "everything should be one just like autocad layer system", decisions R1-R4 in the note's 11a; the build checks, `npm test` 83 of 83 with 15 new; no browser check of the rebuild yet, the full regression not run): a board's shapes, text and images are paper-space objects on the one layer table (R1); Blend beside Transparency on a layer, ByLayer with an object's override in the Properties panel, drawn in Presentation and Present (R2); the Layers list's order is a board's paint order, Up and Down and drag to reorder, layer 0 found by its id (R3); a mask clips the objects of its layer above it (R4); objects listed under their layers in the Layers tab; images by hash in IndexedDB (D4). **V174b to V174d built** (the same branch and PR, D20 set aside for the no-stacked-PRs rule; `npm test` 96 of 96 with 13 new; the browser check 2026-11-08 in headless Edge, `tests/e2e/bim_phase174_boards_edge_check.mjs`: 27 of 27, no console errors; the phone pass, 390 x 844, 7 of 7; the full regression not run): align, distribute, tidy, smart spacing at 12 px, a layer's stack on a board (row, column, wrap; Fixed or Fill; a column on a phone); page sizes as registry records (ISO 216, ASME Y14.1, Architectural; ISO 5457, ISO 7200), the gallery in New Sheet and a board's Page, a board with a page printing as that page, ISO and US title blocks; map frames with the site's data and basemap on paper and credited, a legend, a north arrow through the frame's camera and a 1-2-5 scale bar. Not built: per-object min and max, nested stacks, a frame's rotation. A board one draws on becomes a page at its first drawing (the smallest standard size that holds it; No page stays a choice), so a designed board prints as its page (the owner, 2026-11-08: "a combo of cad and tools from figma, canva"). | Figma's layer model. `docs/research/research-presentation-panels.md` (1); `docs/research/research-presentation-boards.md` (the phase's research, 2026-11-08). |
| 175 | Presentation P2: live elements | **V175a built** (PR #87, merged 2026-11-12, and its browser check, 28 of 28): fields in text, numbers, overrides with Reset, Keep and Unlink, the marks, Print's message, units kept with the project, opening a project moves the revision; `docs/work-orders/v175/`. **V175b built** (2026-11-12): schedules, single indicators and result charts on a board, the sun and solar numbers; WO-01 to WO-10 by Cline, WO-11 by Claude; browser check 21 of 21. Researched (PR #84; the owner's D1 to D16 all as recommended, 2026-11-11). The row as planned: Elements linked to their source and redrawn when the model changes: model views, schedules, legends, the V157 dashboard's charts and cards, any result layer's chart, analysis results (sun hours, cut and fill, solar), numbers (GBA, cut volume, site area), text bound to project data (autotext). An edit on the board is an override, marked, with Reset | Archicad's linked drawings and autotext; SketchUp LayOut's overrides and Reset. The data stays connected (the owner's rule). |
| 175c | One paper space: Pages and Boards as one Layout | **Start here.** Researched (`docs/research/research-one-paper-space.md`; the owner's D1 to D8 all as recommended, 2026-11-12). D3's quick fixes built (Snap, Grid, Ortho on every sheet and obeyed by viewports; the board bar's copies removed; Technical style / Presentation style). Next: the merge, in three steps (one list and tab row with numbers and one + Layout; one editor with the viewport as an object; one vector print). **Step 1 built** (2026-11-13): every sheet and board a layout with a tab and a number in one series, one + Layout; browser check 16 of 16. Steps 2 and 3 (one editor, one vector print): **work orders** in `docs/work-orders/v175c/TASKS-step2.md`, WO-11 to WO-17 for Cline, `sheets/layout-merge.js`. **Steps 2 and 3 built** (2026-11-21, WO-18, `sheets/layout-open.js`): a sheet's Open as layout (the sheet bar, `SHEETLAYOUT`) makes it a drawing layout in the board editor, in its place and number, one undo step (refused with the reason for a size outside the gallery or a schedule other than rooms and levels); its viewports are map frames at their scales and pans, with Work in viewport; its Draw menu has no live values or charts (D4); it prints, alone and in Print set, as one vector page with each frame clipped; browser check 13 of 13. Sheets are not converted all at once: each stays a sheet until opened as a layout. | AutoCAD layouts, Revit sheets, Archicad layouts, LayOut pages: one kind of sheet; one set of drafting aids. |
| 176 | IfcOpenShell I: in the app's own Python | **Work orders** (`docs/work-orders/v176/`): IfcOpenShell's WebAssembly wheel (LGPL-3.0, 0.9.0.post1, unchanged) and its seven dependencies, pinned, in the app's Pyodide 0.29.5; the adapter `src/py/bim_ifcos.py` (Cline): read an IFC's summary, a new IFC4 project, a wall by `ifcopenshell.api`, write and read back. Measured 2026-11-13: it imports in about 0.8 s | The owner, 2026-11-13: Bonsai's own engine (ifcopenshell.api) instead of writing our own; Apache-2.0 app, LGPL library loaded as a separate file. |
| 177 | IfcOpenShell II: IFC save, editable IFC elements | Step 2a (the app's model as the adapter's data): **work orders** in `docs/work-orders/v177/TASKS.md`, WO-09 to WO-15 for Cline, `io/ifc-save.js`. **Researched** (`docs/research/research-ifcopenshell-app.md`; the owner's D1 to D4, 2026-11-13: the wheel, which contains GPL code, as a separate file in the Python worker; core elements as IFC elements, the rest as shapes; editing in this phase; File, Export, IFC). Step 1's work orders ready (`docs/work-orders/v177/`). The row as planned: The wheels pinned in `runtime/`; Save as IFC from the model through the adapter; an imported IFC's walls and slabs editable, written back with their GlobalIds | After V176's measurements. |
| 178 | Presentation P3: the report, styles, export | **Done** (2026-12-09): Report in the presentation panel makes the eight Site Analysis boards (and the six DA sheets), each with its figures and a numbers line whose missing values say Not available; the headings are instances of the report title, synced or detached; Export PDF, PNG per board and the manifest JSON, bound to the model's revision; the map legend says "and N more"; `sheets/report-build.js`, `tests/e2e/bim_phase178_report_check.mjs` 19/19. Archimap additions and PowerPoint held in `v178/TASKS-2.md`. The Site Analysis report (eight boards) and the DA set (six sheets) on the layouts; every number with its state and source; components with overrides; PDF and PNG with a frozen manifest. **Work orders** (`docs/work-orders/v178/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-12 for Cline (`sheets/report-model.js`), each with its tests, then Claude's wiring and its browser check. | `docs/research/research-notion-v178-presentation.md`. |
| 179 | Interiors I1: programme and adjacency | **Done** (2026-11-16; the build checks, 12 tests in `tests/unit/interiors-programme.test.mjs`; the browser check `tests/e2e/bim_phase179_programme_browser_tests.py` 19 of 19): the Programme group in Properties (uses, counts, area ranges, why; relations between uses with kind, strength and status), each line checked against the rooms drawn; the bubble diagram as the board figure `int.bubble`. The programme (uses, counts, areas) and its relations checked against the drawn rooms: shared walls, doors, routes; a bubble diagram. **Work orders** (`docs/work-orders/v179/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-09 for Cline (`bim/interiors.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v179/SPEC.md` lists its research. |
| 180 | Interiors I2: clearance and ergonomics | **Done** (2026-11-16; the build checks, `npm test` 301 of 301 with 9 in `tests/unit/interiors-clearance.test.mjs`; the browser check `tests/e2e/bim_phase180_clearance_browser_tests.py` 19 of 19): a Clearance group in Properties for furniture and fixtures (kind, facing, body, zone, what blocks it), doors (clear width against 404.2.3) and rooms (the widest turning circle against 304.3.1), each naming its edition; zones drawn on the plan for the selection. Furniture and fixtures with bodies and clearance zones from the registry; blocked zones; turning circles; measurements against a rule with its clause and edition. **Work orders** (`docs/work-orders/v180/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-06 for Cline (`bim/interiors-clearance.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v180/SPEC.md` lists its research. |
| 181 | Interiors I3: circulation and escape | **Merged** (commit 4ca9ca7, pushed to main): marked exits on doors; room routes around wall and solid obstacles, drawn on the plan; a project travel limit from an explicitly unset, owner-selected registry record; estimate disclaimer. WO-01 to WO-05 pure logic (Cline) and WO-06 integration (Claude/Copilot) are complete; the tests moved to `tests/unit/interiors.test.mjs`. `npm test` 287/287; focused browser check: no limit -> not evaluated, 10 m override -> within, route and exit marker drawn, Hide routes works, no console errors. WO-07 (PIPELINE row + Notion mirror) remains pending. | `docs/work-orders/v181/SPEC.md` lists its research. |
| 182 | Interiors I4: sightlines and views | **Done** (2026-12-09): Sightlines (Room and Area): click a point; its isovist at the eye height (1.2 m by default) is drawn on the plan with its area, and each window says how much of it is seen; geometry, not daylight. `bim/interiors-views-model.js`, `tests/e2e/bim_phase182_sightlines_check.mjs` 18/18. Isovists, sightlines and the share of each window seen from a point; geometry, not daylight. **Work orders** (`docs/work-orders/v182/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-05 for Cline (`bim/interiors-views.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v182/SPEC.md` lists its research. |
| 183 | Freeform F1: NURBS curves | **Dropped** (the owner, 2026-12-08: ModelCraft's and PartCraft's NURBS curves does it; the app's pure part and its work orders removed, in git history). Our own ES5 NURBS: knots, spans, basis, rational points, tangents, adaptive samples; the Curve tool. **Work orders** (`docs/work-orders/v183/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-06 for Cline (`drawing/nurbs.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v183/SPEC.md` lists its research. |
| 184 | Freeform F2: surfaces from curves | **Dropped** (the owner, 2026-12-08: ModelCraft's and PartCraft's surfaces does it; the app's pure part and its work orders removed, in git history). Extrude, revolve, loft and Coons edge surfaces as quad meshes, rebuilt from their curves. **Work orders** (`docs/work-orders/v184/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-06 for Cline (`drawing/surfaces.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v184/SPEC.md` lists its research. |
| 185 | Freeform F3: sweeps, pipes, caps | **Dropped** (the owner, 2026-12-08: ModelCraft's and PartCraft's sweeps and pipes does it; the app's pure part and its work orders removed, in git history). Rotation-minimising frames (double reflection), sweeps, pipes, caps. **Work orders** (`docs/work-orders/v185/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-05 for Cline (`drawing/sweeps.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v185/SPEC.md` lists its research. |
| 186 | Freeform F4: surface analysis | **Dropped** (the owner, 2026-12-08: ModelCraft's and PartCraft's surface analysis does it; the app's pure part and its work orders removed, in git history). Zebra, draft angle and Gaussian curvature (angle deficit) in Analyze. **Work orders** (`docs/work-orders/v186/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-05 for Cline (`analysis/surface-analysis.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v186/SPEC.md` lists its research. |
| 187 | Freeform F5: point editing and blends | **Dropped** (the owner, 2026-12-08: ModelCraft's and PartCraft's point editing does it; the app's pure part and its work orders removed, in git history). Knot insertion (Boehm), control-point moves, G1 blends, degree elevation, reversal. **Work orders** (`docs/work-orders/v187/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-05 for Cline (`drawing/nurbs-edit.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v187/SPEC.md` lists its research. |
| 188 | Freeform F6: picture planes, text, flow along a surface | **Dropped** (the owner, 2026-12-08: ModelCraft's picture planes and flow does it; the app's pure part and its work orders removed, in git history). Picture planes at the image's aspect, text boxes, flow onto a bilinear patch. **Work orders** (`docs/work-orders/v188/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-05 for Cline (`drawing/flow-picture.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v188/SPEC.md` lists its research. |
| 189 | Freeform F7: Make2D | **Dropped** (the owner, 2026-12-08: PartCraft's and CadCraft's hidden-line drawings does it; the app's pure part and its work orders removed, in git history). Boundary, silhouette and crease edges cut to their visible runs: a hidden-line drawing. **Work orders** (`docs/work-orders/v189/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`drawing/make2d.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v189/SPEC.md` lists its research. |
| 190 | LOD-C: point clouds | Local LAS (1.2 to 1.4) and PLY read, sampled to a budget, rebased in double precision; classes, height colours, ground to surface on confirmation. LAZ, COPC, EPT later in the phase, after the library rule. **Work orders** (`docs/work-orders/v190/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-11 for Cline (`map/pointcloud.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v190/SPEC.md` lists its research. |
| 191 | LOD-D: LOD1.3 and LOD2.2 roofs from LiDAR | **Parked** (2026-12-09): the pure part (Jacobi, the least-squares plane and its RMS, points in a footprint, coverage, height on a plane) done in `map/roofs-lidar.js` and tested; the rebuilt buildings wait for classified points, since V190 was dropped for BimCraft's point clouds. Roof planes by least squares (Jacobi) with RMS, footprint coverage; 3DBAG's method, not its GPL code. **Work orders** (`docs/work-orders/v191/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-05 for Cline (`map/roofs-lidar.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v191/SPEC.md` lists its research. |
| 192 | LOD-E: facade images | **Done** (2026-12-10): FACADE (`map/facade-panel.js`, `facade-tex.js`): your photo matched to a wall by four control pairs or more, the error from check points in metres, the picture rectified onto the face and drawn in the rendered view; over 5 cm RMS or unchecked, labelled not for measuring; browser check 18/18. The owner's photo rectified onto a wall by a normalised-DLT homography from clicked points, with its check-point error. **Work orders** (`docs/work-orders/v192/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-06 for Cline (`map/facade-rectify.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v192/SPEC.md` lists its research. |
| 193 | LOD-F: LOD3 openings | **Done** (2026-12-09): Openings on a Facade (the Window button's menu): the selected wall's elevation; drag to draw windows and doors, Regularise lines them up (5 cm) and says how far they moved, Apply cuts them through the app's opening code with their source kept. Drawn on the wall's elevation until V192's rectified photo is built. `bim/facade-openings-ui.js`, `tests/e2e/bim_phase193_facade_openings_check.mjs` 15/15. Openings drawn on the rectified facade, regularised into rows and columns, cut into the wall. **Work orders** (`docs/work-orders/v193/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-05 for Cline (`bim/facade-openings.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v193/SPEC.md` lists its research. |
| 194 | Render R6: the rendered view | **Done** (PR #88, merged 2026-11-12; the owner tried it in the app and it worked; the build checks, `npm test` 175 of 175; experiment e01 in headless Edge, nine cases, no errors; the app's own browser check not run, the full regression not run): `RENDER` and Properties > View > Display show the model in daylight, by three.js 0.186.1 (MIT) as a pinned runtime loaded on first use, the second written exception to "no dependencies" (the owner, 2026-11-11); the picture is the average of 16, 64 or 256 passes (the camera, the sun and a sky light each moved a little: smooth edges, soft shadows, shaded corners), BimCraft's method (Apache-2.0, credited), the first pass at once and the rest while the view is still; the site's sun and clock, or the shaded view's light; four skies and a night; a ground; edges; terrain surfaces; the overlay, picking and Save image as before; any failure falls back to the shaded view in the same frame. Not yet: the basemap and draped terrain, sheets and Present, materials by element type, textures, lamps | `docs/research/research-rendered-view.md`, with what each reference project (BimCraft, BIMCraft, BeamCraft, CreaBIM, Open CAD Studio, Open Infra Studio, Bonsai, FreeCAD) can and cannot give the app, and the order after this: glTF, full IFC, surfaces by kind, the map in the rendered view, the interface. `docs/work-orders/v194/`. |
| 195 | glTF and GLB, in and out | **Done** (PR #91 merged 2026-11-12; the build checks, `npm test` 181 of 181 with 6 new; the app's own browser check not run): `GLTFIN` and Import read .glb and self-contained .gltf by three.js's own GLTFLoader, with Draco and meshopt compression (the owner, 2026-11-12), into locked solids by material on a layer named after the file, see-through ones on a sub-layer, and the file as a block in Assets (to 20,000 triangles); a mesh draws its outline only (borders and folds over 20 degrees, `mesh.fe`), not every triangle; `GLTFOUT` writes the model shown as one .glb, an element a mesh under a node for its layer. Not yet: textures, KTX2, a .gltf with separate files | `docs/research/research-gltf.md`. The owner's five after V194, in order: glTF (this), full IFC (V196, research first: web-ifc or BimCraft's reader), surfaces by kind, the map in the rendered view, the interface. |
| 196 | Full IFC import | **Done** (PR #94 merged 2026-11-12; the build checks, `npm test` 217 of 217 with 3 new; the app's own browser check not run): Import and `IFCIN` read IFC2x3, IFC4 and IFC4.3 through BimCraft's own IFC engine (cc-ifc @ cfbd948, Apache-2.0) and Manifold 3.5.4 (Apache-2.0, cuts openings), the owner's choice (2026-11-12) after experiment e01 (13 public files: the same elements and model box as web-ifc on all 13), pinned in `runtime/cc-ifc/cfbd948/` (`tools/ifc/build_ifc.mjs`, source in `vendor/cc-ifc/`), loaded only when an IFC is opened: every element one locked solid in its colour, on a layer for its class under one named after the file, glass on a see-through sub-layer; storeys as levels; GlobalId, storey and property sets in Properties. The walls-and-slabs reader stays as the fallback when the runtime cannot load. Not yet: IFC writing, editable walls from IFC (the old reader recovered simple ones), georeference on the map, a worker for files over about 100 MB | `docs/research/research-ifc-engine.md`. Next of the owner's five: surfaces by kind, the map in the rendered view, the interface. |
| 197 | Colours by surface kind | **Done** (PR #96 merged 2026-11-12; the build checks, `npm test` 224 of 224 with 7 new; the app's own browser check not run): View, Colours: own colours (the default), Study model or Natural, the owner's two palettes (2026-11-12), saved with the project; roofs, walls, ground, water, green, trees, roads, glass and BIM and IFC elements by type, in the shaded and the rendered view; a map or city building's faces looking up drawn in the roof colour from a second row of the scene's table (`B.roof`), so no shader changed; the lens and the Analyze look still come first | `docs/research/research-surface-kinds.md`. Next of the five: the map in the rendered view, then the interface. |
| 198 | The map in the rendered view | **Done** (PR #99 merged 2026-11-13; the build checks, `npm test` 229 of 229 with 5 new; the browser check `tests/e2e/bim_phase198_rendered_map_check.mjs` 12 of 12): the basemap on the ground and draped on a terrain in the rendered view, lit by the site's sun and taking the model's shadows; the shaded view's own tiles, store and credit, so no extra requests; one canvas of tiles a surface (`render/rendered-map.js`), placed exactly where the shaded view puts them (100% of samples, also turned by true north); opacity and the Analyze look as in the shaded view | `docs/research/research-rendered-map.md`. Next of the five: the interface (needs a browser walk-through). |
| 199 | The interface pass | **Done** (PR #100 merged 2026-11-13; the build checks, `npm test` 250 of 250; the walkthrough `tests/e2e/bim_ui_walkthrough.mjs`, desktop, tablet and phone, 33 screenshots, re-run after the fixes): the owner's choice of three of four groups (2026-11-13): the status bar and the tool bar no longer cut their parts (they scroll when too narrow; the tablet's status bar fits), the Analyze panel no longer cut by its scroll bar (now dark), notices at the top of the drawing area instead of over the bars, plain Project Browser labels, the dark List by, Usages' figures under the name. Not now: the version string (V172 shown) | `docs/research/research-ui-pass.md`. The last of the owner's five after V194. |
| 200 | The 2D view no longer paints big faces over the model | **Done** (PR #103, merged 2026-11-13): `render/painter-split.js`. | |
| 201 | MEP runs | Duct and pipe runs, a checked single-source tree, straight-run friction only (Darcy-Weisbach, Colebrook), paths and the critical one; labelled friction only. **Work orders** (`docs/work-orders/v201/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-07 for Cline (`bim/mep-flow.js`), each with its tests, then Claude's wiring and its browser check. | `docs/research/research-notion-v193-mep.md`. |
| 202 | Site context C3: measured heights, ground and bridges | 3DEP 1 m ground, the city's measured building heights, the National Bridge Inventory's decks. **Work orders** (`docs/work-orders/v202/`; research `docs/research/research-site-context-accuracy.md`; the owner's D1 to D5 as recommended, 2026-11-13): WO-00 built, WO-01 to WO-05 for Cline (`map/measured-context.js`), then Claude's WO-06 to WO-10. | Measured on the Dilworth Park site: 31% of OSM buildings carry a height; Terrarium 1.2 m RMSE off 3DEP. |
| 203 | Walkthrough W1: walk | **Researched** (2026-11-14, `docs/research/research-walkthrough.md`; experiments e01 and e02 in `docs/research/experiments/w1-walk/`; the independent check 11 of 12 confirmed at the source, 1 at S; the owner's D1 to D7 answered 2026-11-14: Jolt; the user walks, first or third person, switched as in games; the step-up from the code risers where the site is (0.206 m under the IRC, 0.220 m in Philadelphia once its amendment is read at the source (not applied until then)); every visual style; our own joystick; the usual keys). **Spec and work orders** (`docs/work-orders/v203/`): WO-01 to WO-08 Cline's, C-02 to C-08 Claude's; C-01 done (`walk/walk-math.js` in the page's order): walk through the model as a V169 person at their eye height and speed, stopped by walls, up steps to 0.25 m and slopes to 35 degrees, a wheelchair user stopped by any step (an accessibility check); Fly and pass through walls as in SketchUp and Unreal; pointer lock on desktop, our own joystick on phone and tablet (iOS has no pointer lock); a moving mode for the rendered view. Recommended: Jolt Physics 1.1.1 (MIT, 0.95 MB gzipped), pinned in `runtime/`, loaded on Walk's first press, behind `src/js/engine/walk/` | SketchUp's Walk, Navisworks's collision and gravity, Unreal's Collab Viewer. The owner, 2026-11-14: "a walk through feature. like i can be in a car, walking, swimming". |
| 204 | The Parametric Design Foundation | **Dropped** (the owner, 2026-12-08: PartCraft's sketch, Pad and Pocket with its feature history does it; the app's pure part and its work orders removed, in git history). Sketch, Pad, Pocket as feature records: dependency order, safe expressions, rebuild keeping the last valid result. **Work orders** (`docs/work-orders/v204/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`bim/parametric.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v204/SPEC.md` lists its research. |
| 205 | LOD-G: Gaussian splats (was row 200) | **Done** (2026-12-09): a .splat capture as a visual-only backdrop in the rendered view, on the layer Splat backdrop, placed by two point pairs with its error, back to front in a worker, kept with the project (its bytes in the browser), thinned over 1,000,000. WO-01 to WO-05 Cline (audited, WO-03 and WO-04 fixed), WO-06 and WO-07 Claude; `render/splats.js`, `render/splat-draw.js`, `render/splat-layer.js`. `npm test` 699; browser check 29 of 29. | `docs/work-orders/v205/SPEC.md` lists its research. |
| 206 | That Open: the Review view and IFC import (with Hub H3) | The owner's choices of 2026-11-13; IFC GlobalIds kept on every element (Hub H3 folded in). **Work orders** (`docs/work-orders/v206/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-07 for Cline (`io/ifc-review.js`), each with its tests, then Claude's wiring and its browser check. **Done 2026-11-28**: That Open 3.6 and web-ifc 0.0.79 pinned (`runtime/thatopen/3.6.0/`, `tools/thatopen`); REVIEW (`io/thatopen-review.js`, 18 of 18 over http and file://); the import through That Open (`io/thatopen-runtime.js`; e03: 12 of 13 agree with cc-ifc, the 13th better; 2.5 to 5 times slower on large files). The whole gap with That Open and the plan to close it (OB1 to OB8, BCF, IDS, the ports): `docs/research/research-thatopen-gap.md`; the owner's answers 2026-11-28 ("as recommended"): colours fixed, web-ifc 0.0.81, point clouds and splats in REVIEW (21 of 21), OB1 to OB3 specified as 305 to 307. | `docs/work-orders/v206/SPEC.md` lists its research; `docs/research/research-thatopen-gap.md`. |
| 305 | OB1, IFC identity: GlobalIds that last | Every element, wall segment, opening, storey, building, the site and the project keeps one GlobalId across saves; copies get new ones; hidden layers exported; the faster That Open import measured, then cc-ifc retired. **Work orders** (`docs/work-orders/v305/`): WO-01 to WO-06 for Cline (`bim/ifc-identity.js`), WO-07 to WO-10 Claude's. | `docs/research/research-thatopen-gap.md` part 11 (the owner, 2026-11-28); `research-thatopen-gap/authoring-openbim.md` 9. |
| 306 | OB2, IFC class and predefined type | Each element saved as its IFC4 class with its predefined type, chosen in Properties. **Work orders** (`docs/work-orders/v306/`): WO-01 to WO-04 for Cline (`bim/ifc-class.js`), WO-05 Claude's. | The same. |
| 307 | OB3, types as IFC type objects | The app's types saved as IfcWallType and kin, elements assigned to them. **Work orders** (`docs/work-orders/v307/`): WO-01 to WO-05 for Cline (`io/ifc-save-types.js`), WO-06 Claude's. | The same. |
| 308 | DESIGN on BimCraft's authoring core (the owner, 2026-11-28: "copy their code") | BimCraft @ 79b603f6 copied unchanged (`vendor/bimcraft`, 181 files) and bundled (`runtime/bimcraft`); DESIGN: typed compound walls that join, doors and windows by type, floors, ceilings, roofs, rooms, section lines on BimCraft's live plan view (door swings, poche), undo, plan and drawing-set PDFs, IFC, Send to model. **Done 2026-11-28** by Claude in PR 139: e05 11 of 11, browser check 17 of 17 (http and file://). | `docs/research/research-bimcraft-gap.md` and its four parts. |
| 309 | BIMCRAFT, the whole of BimCraft in the app (the owner, 2026-11-28: "i want everything ... i want all those files") | BimCraft's browser edition 0.11.0, every code file, library and add-on, English only (2,275 of 4,905 files, 73 MB; `runtime/bimcraft-app/0.11.0`, `tools/bimcraft/copy_edition.py`, pinned through `FILES.json`), a mode of the left rail beside Analyze (the owner: "it should just be switching mode"), in a frame on the app's origin; Send our model (IFC through BimCraft's handoff), Bring into our model (BimCraft's Save as IFC, through the app's import); its hardware report off; web only. **Done 2026-11-28** by Claude in PR 139: e06, browser check 14 of 14 (http) and 3 of 3 (file://). | `docs/research/research-bimcraft-gap.md` part 5. |
| 310 | The BIM mode made the app's own (the owner, 2026-11-29: "i don't like seeing BIMcraft stuff in the BIM mode ... it must intergrate in our current app to make it unify") | The copy rebranded by `copy_edition.py` (TRADEMARKS.md: a changed copy takes its own name): BimCraft and CadCraft become "World BIM Platform" in 643 text files, IFC data names kept; the favicon ours; `brand.css`: BimCraft's bar hidden, the app's font, type size and colours, dark and light following the app's theme. One slim BIM bar: Load our model, Apply to our model, status, Help, Settings, Back. Cline's queue held by the owner meanwhile (the overlap with BimCraft). **Done 2026-11-29** by Claude: browser check 15 of 15 (http), 3 of 3 (file://). | `docs/research/research-bimcraft-gap.md` part 5. |
| 311 | B1: the building as BimCraft's IFC model in the project (the owner, 2026-11-29: its IFC model is the building's source of truth; B1 first; Claude builds) | `bim/bim-model.js`: one building per project (`A3D.bimModel`: its IFC text, name, revision) in the save, the file and every undo step; each change drawn in the app's 3D view from BimCraft's own reload (`modelTriangles`, the coordination shift taken back), each element a locked solid with its GlobalId on "Building (BIM)" by class. Design edits it live (no Send to model; its Undo is the app's); the BIM mode loads it and Apply makes its edit the building (no copies). **Done 2026-11-29** by Claude: `tests/e2e/bim_phase311_building_check.mjs` 14 of 14; Design 17 of 17 (http, file://). | `docs/research/plan-bim-mode.md` B1. |
| 312 | B2 to B4, B7: BimCraft's building tools in Design | Rectangle, Erase, Retype, + Level, Column, Stair (with railings), Ramp, Railing, Curtain wall, Grid, each BimCraft's own operation, each change the project's building (`bim/bimcraft-design-tools.js`; the bundle gains model-columns, res-stair, stair-sketch, res-railing, model-ramps). Design's plan draws the level's other elements, cut or below, and the grids. A change BimCraft cannot write is taken back. **Done 2026-11-29** by Claude. | `docs/research/plan-bim-mode.md` B2 to B4, B7. |
| 313 | B5, B6: the drawing set on the app's pages | Sheets to pages: BimCraft's set (plans, elevations, sections, schedules) as A1 drawing layouts of the Presentation, each the sheet's own drawing; a second run replaces them. **Done 2026-11-29** by Claude. | The same, B5, B6. |
| 314 | B8, B9: wall types and schedules | Schedules of doors, windows, walls by type (gross, deductions, net) and rooms in Design, live, each as CSV (BimCraft's schedules); New wall type: layers, validated and written as an IfcWallType by BimCraft, drawn by the Wall tool (`bim/bimcraft-design-data.js`). **Done 2026-11-29** by Claude. | The same, B8, B9. |
| 315 | B10 to B12: coordination, structure, MEP, energy on the one building | The BIM mode keeps to the project's building by itself: shown, it loads the building when it changed; left, it applies its changes (one undo step); Load and Apply stay. So clash, BCF, IDS, audit, frame and finite elements, MEP, energy, daylight and the rest work on the one building. **Done 2026-11-29** by Claude: building check 16 of 16, tools 21 of 21 (http, file://), BIM mode 15 of 15, Design 17 of 17. | The same, B10 to B12. |
| 316 | The BIM mode's interface in the app's look (the owner, 2026-11-29: "clean up the BIM mode UI ... so it consistent with our app rather than look like an app in an app") | `tools/bimcraft/brand.css`, linked last into the edition: 1 px hairlines for every interface border (BimCraft's pens are CSS only), the app's small grey buttons and primary blue, the right panel's tabs as the app's segmented switch, panel headers as the app's, grey one-tone icons with the chosen tool in blue, quiet status and read-outs, a hairline splitter, the app's fields. **Done 2026-11-29** by Claude: BIM mode check 16 of 16 (a new case: no border over 1 px, the grey buttons, the segmented tabs), building check 16 of 16. | `docs/research/plan-bim-mode.md`. |
| 317 | The BIM mode in Revit's layout (the owner, 2026-11-29: "update the nav tools/UI just like how revit has") | The BIM mode starts in BimCraft's AutoRev workspace (`cc-workspace`): the quick access row, Revit's ribbon tabs (File, Architecture, Structure, Systems, Insert, Annotate, Analyze, Massing and site, Collaborate, View, Manage, Modify) and panels, the options bar, Properties and the Project Browser docked left, the view control and status bars, panes that drag and dock; a layout chosen in its Settings stays. **Done 2026-11-29** by Claude: BIM mode check 17 of 17, building check 16 of 16, file:// 3 of 3. | `docs/research/plan-bim-mode.md`. |
| 318, 319 | One shell for both modes (the owner, 2026-11-29: the BIM mode "still feel like an app in an app": one nav bar, one left panel, one right panel, the view control bar in the main app) | V318 `ui/ribbon.js`: one Revit-style ribbon under the top bar for the whole app, the floating dock giving way on desktop; in the app's modes built from A3DR_TABS, in the BIM mode BimCraft's own tabs, groups and tools read from its page and pressed there; Load, Apply, Help and Settings at the tab row's right end; the view control bar in the app's status bar (Zoom to Fit; in the BIM mode its scale, detail, View Range, Zoom to Fit). V319 `bim/bim-mirror.js`: the app's left panel (the BIM tab) and right panel carry live copies of BimCraft's Properties and Project Browser and its Properties and library, every click, value and Enter done in BimCraft's page; the BIM view only in the app's drawing area; BimCraft's own title row, ribbon, view controls, status bar and panels hidden when embedded. **Done 2026-11-29** by Claude: BIM mode check 18 of 18, building 16 of 16, Design 17 of 17, tools 21 of 21, file:// 3 of 3. | `docs/research/plan-bim-mode.md`. |
| 320, 321 | The one shell finished, and the upstreams watched (the owner, 2026-11-29: "ok fix those to wrap this up"; "how do we sync everytime they update their codes on their repos?") | V320: Design and Review open under the ribbon beside the rail, and close on a mode switch; a chart in a mirrored panel is our canvas repainted from BimCraft's every 900 ms, a click on it done at the same place there. V321 `tools/upstream_check.py`: each pin (That Open, web-ifc, three.js from `tools/thatopen/package.json`; BimCraft's edition TAG and source REV) against npm's and GitHub's latest; `.github/workflows/upstream.yml` weekly keeps one "Upstream updates" issue current; `docs/dev/UPSTREAM.md` the update steps and checks. It reports only: updates are taken one upstream per PR. **Done 2026-11-29** by Claude: BIM mode check 19 of 19, Design 18 of 18, Review 21 of 21, `npm test` 540 of 540; first report: three.js 0.187.0 is out (ours 0.186.1), That Open and web-ifc current. | `docs/dev/UPSTREAM.md`. |
| 322 | Revit's frame for both modes (the owner, 2026-11-29, with Revit's interface figures: "do we have exact set up like revit yet? ... the panels looks really messy with data that i have to scroll all the way down"; "Everything must be seemlessly synchronomous") | `ui/revit-dock.js`: on a computer the left dock holds Properties over the Project Browser, each its own pane and scroll, a splitter dragged and kept; the app's Properties moves into it, so nothing is fixed at the right (a phone or tablet keeps its sheet and drawer). The navigation bar (Zoom to Fit, In, Out) at the drawing area's top right, in the BIM mode passed to BimCraft's view. View > User Interface at the ribbon's tab row (Properties, Project Browser, Navigation Bar, Status Bar; in BIM its palettes). BIM mode: BimCraft's Properties copied into the same top pane as Revit's (type, grouped two-column values, no help prose), its Project Browser as a tree with a row's or group's actions by right click, its right panel a palette over the drawing area shut until chosen; its view cube at the top right; its visual styles and selection in the app's view control and status bars; the app view's header and level picker give way to BIM's own view. **Done 2026-11-29** by Claude: V322 check 12 of 12, BIM 19 of 19, building 16 of 16, tools 21 of 21, Design 18 of 18, Review 21 of 21, `npm test` 542 of 542. Not done: Revit's selection toggles (BimCraft has none to drive). | `tests/e2e/bim_phase322_revit_check.mjs`. |
| 323 | Every BimCraft tool in the ribbon (the owner, 2026-11-29: "we are excluding some of the features from BIMcraft, such as the VR mode"; "We dont leave them out. Only add them in. The revit style layout nav is the framework standard, we add stuff around that") | `ui/ribbon.js`: the tools BimCraft's own Revit-style layout leaves out (its 3D view's toolbar and its title bar, 51) read from its page and added to the ribbon's tabs by `bimRibPlace`: View (3D Views, Graphics, Windows, Visibility, Presentation: Walk, Render, Live view, VR, saved Views, Paint), Insert (BIM File: Open IFC, Save as IFC; Export: glTF, .gltf, USD, IFC5, Collada; Reality Capture: point clouds, scan registration, map layers; Library), Modify (Clipboard: cut, copy, paste, paste in place, duplicate, select all, select none, undo, redo), Manage (What each tool does here), Add-Ins (the print stage, and any tool not placed, so one BimCraft adds later is never lost); Full Screen at the tab row's end; their states lit from BimCraft's page; icons from BimCraft's own Bootstrap Icons (MIT, in its pinned edition). A panel that does not fit folds into a drop-down from the right, as Revit's narrow ribbon. The app's Undo and Redo in the BIM mode are the BIM model's. **Done 2026-11-29** by Claude: V323 check 8 of 8 (every one of BimCraft's 98 ribbon commands and 51 other tools reached in ours), V322 12 of 12, BIM 19 of 19, Design 18 of 18, tools 21 of 21, `npm test` 544 of 544. | `tests/e2e/bim_phase323_tools_check.mjs`. |
| 324 | The older Properties suites brought to the dock (the owner, 2026-11-29: "then do it then. wrap this up") | V147, V166b and V166d measured a Properties panel at the right on a computer; since V322 it is the left dock's top pane. Rewritten: V147's resize and minimise (its width is the left panel's, its share by the splitter, kept; off and on in View > User Interface), V166b's 1280 px case (nothing at the right to give way to), V166d's button, keys and pointer parts as the splitter's (a press steps 30, 45, 60 percent after a double click's time, WCAG 2.2 2.5.7; Down, Up, Home, End, Enter; its keys kept from the model's shortcuts; a mouse drag that follows the pointer; a tap on a tablet on its side). Found and fixed: the shell's audit counted the docked Properties' fields and the splitter as unclaimed; the dock was applied on 1000 to 1024 px windows where Properties is a drawer by its own query (now the dock follows that query). V166b's Programme group (V236) added to its expectations, a failure from before V322. **Done 2026-11-29** by Claude: V147 33 of 33, V166b 67 of 67, V166d 22 of 22, V322 12 of 12, V323 8 of 8, V309 19 of 19, `npm test` 545 of 545. | The three suites. |
| 325 | Wrapped up: three.js 0.187.0, and Revit's selection toggles (the owner, 2026-11-29: "when i tell u to wrap it up u wrap it up") | three.js 0.186.1 to 0.187.0 (the first update V321's watch reported): `tools/three` and `tools/thatopen` pinned and rebuilt (That Open asks three >= 0.182), the old bundle removed, the rendered view's and That Open's SRI re-pinned, `build_three.mjs` reads the new revision's quoting. Selection toggles at the status bar's end in the app's own mode: Select links (an xref, the project's BIM building), Select underlay elements (on a level other than the active one), Select pinned elements; at the pick and select rules (`bimLayerPickable`, `bimLayerSelectable`), so a click, a window and Select All all obey them, and a refused pick says which toggle; kept per browser; hidden in the BIM mode, where BimCraft has no such filter. Revit's other two (by face, drag on selection) are not added: the app has no face selection or press-drag move for them to switch, and a button that switches nothing is a placeholder. **Done 2026-11-29** by Claude: rendered view 15 of 15, rendered map 12 of 12, Review 21 of 21, V325 5 of 5, V322 12 of 12, V309 19 of 19, V166b 67 of 67, `npm test` 546 of 546. | `tests/e2e/bim_phase325_selection_check.mjs`. |
| 326 | The hub: the platform and its blocks, phase A (the owner, 2026-11-30: "the playground must be able to accommodate the lego blocks and must not have anything duplicate") | `hub/hub.js`: the registry of capabilities by block and domain, collisions and overlaps found from it, the owner's winners, a router that runs the winner for the domain in use (or nothing where two compete unchosen), an event bus; `hub/manifests.js`: the app's engine, BimCraft and That Open as data. One collision (IFC reading, That Open first as now), 16 overlaps across domains for the owner's decisions. **Done 2026-11-30** by Claude: `npm test` 550 of 550. Phases B to E open. | `docs/research/plan-block-architecture.md`. |
| 327 | The hub, the owner's D2 ("as long as they not colliding, each has each purpose") | The building is BimCraft's, the site the app's, Review That Open's: the app's building tools (wall, door, window, column, floor, roof, ceiling, stair, room, tag room, level, beam, foundations, structural analysis) are manifest lines in the `building` domain, BimCraft the winner; `hubHandOff`, asked first by `bimRunAct`, opens the BIM mode and starts BimCraft's own tool (its tab, then its command). Site tools stay the app's. **Done 2026-11-30** by Claude: V327 check 3 of 3, V322 12 of 12, `npm test` 551 of 551. | `tests/e2e/bim_phase327_handoff_check.mjs`. |
| 328 | The hub, phases B, C and E (the owner, 2026-11-30: "work on the todo so we can wrap it up") | B: `hubRibbonModel` adds a block's tool to the app's ribbon from its manifest (`ribbon: {tab, panel}`), run by `hubRun`: That Open's Review IFC on Insert. C: the bus carries selection.changed, model.changed, level.changed, building.changed and mode.changed. E: `npm run hub` (`tools/hub_report.mjs`) and the seven steps for a new repo in the plan. **Done 2026-11-30** by Claude: V327 check 5 of 5, V322 12 of 12, V323 8 of 8, `npm test` 552 of 552. | `docs/research/plan-block-architecture.md`. |
| 207 | glTF models in Assets, and valdrada's credited models | glTF and GLB as Assets models through V195's reader, limits that ask first, credits. **Work orders** (`docs/work-orders/v207/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`assets/gltf-assets.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v207/SPEC.md` lists its research. |
| 208 | Walkthrough W2: drive | A kinematic bicycle-model car on the streets, a chase camera. **Work orders** (`docs/work-orders/v208/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`walk/walk-drive.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v208/SPEC.md` lists its research. |
| 209 | Walkthrough W3: fly and drone | An altitude band, orbits, waypoint routes. **Work orders** (`docs/work-orders/v209/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`walk/walk-drone.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v209/SPEC.md` lists its research. |
| 210 | Walkthrough W4: swim | Under the surface, thrust, drag and buoyancy, haze by depth. **Work orders** (`docs/work-orders/v210/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`walk/walk-swim.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v210/SPEC.md` lists its research. |
| 211 | Walkthrough W5: record and replay | Recorded poses, replay by interpolation, export as video. **Work orders** (`docs/work-orders/v211/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`walk/walk-record.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v211/SPEC.md` lists its research. |
| 212 | Survey control | **Dropped** (the owner, 2026-12-08: CivilCraft's survey and traverse adjustment (handed to it in V337b) does it; the app's pure part and its work orders removed, in git history). Traverses: DMS, latitudes and departures, closure for loops and links (never open), the compass rule. **Work orders** (`docs/work-orders/v212/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-05 for Cline (`survey/traverse-control.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v212/SPEC.md` lists its research. |
| 213 | Generators: massing, parking, lots | **Done** (2026-12-09): Generate massing (Site analysis, Zoning): storeys that fill the zoning envelope to the achievable area, the last one shrunk to what is left, on the layer Massing, each tagged with its storey, area and usage; one undo. `site-tools/massing.js`, `tests/e2e/bim_phase213_massing_check.mjs` 13/13. **Parking and lots dropped** (the owner, 2026-12-08: CivilCraft's Parking lot and lots do it; WO-03 to WO-05 removed, in git history); the massing part stays. The achievable area in V160's envelope plate by plate, stalls from ratios, parking modules, lots. **Work orders** (`docs/work-orders/v213/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-05 for Cline (`site-tools/generators.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v213/SPEC.md` lists its research. |
| 214 | Costs and pro forma | **Done** (2026-12-09): Pro forma panel on the Program ribbon panel (`bim/proforma-panel.js`), kept with the project; browser check 14/14. Income lines, NOI, cost, yield on cost, value at a cap rate, margin; a calculator, not a valuation. **Work orders** (`docs/work-orders/v214/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`bim/proforma.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v214/SPEC.md` lists its research. |
| 215 | Flows and an app SDK | **Done** (2026-12-09): Manage, Automate (`commands/flows-panel.js`): a flow on an object drives its parameter; apps on another origin, sandboxed, reached only by checked messages; browser check 23/23. Node graphs as checked DAGs; the postMessage bridge's origin, command and argument checks; read-only snapshots. **Work orders** (`docs/work-orders/v215/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`commands/flows.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v215/SPEC.md` lists its research. |
| 216 | Hub H4: share and sync | **Done** (2026-12-09): Manage, Share & Sync (`history/hub-sync.js`): push one commit, non-force; pull compares three ways, conflicts and broken references decided before one undo; browser check 29/29. One canonical file per element, hashes, the manifest, orphaned references after a merge. **Work orders** (`docs/work-orders/v216/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-05 for Cline (`history/hub-files.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v216/SPEC.md` lists its research. |
| 217 | Hub H5: the server's access rules | **Done** (2026-12-09): Manage, Project, Sharing (`history/hub-share.js`): roles on the project and elements, checks by the audited rules, the access log; browser check 18/18. The server is parked for the owner (host, accounts, security review). Roles per project and element, denials, redacted private checks, the audit log; the host is the owner's choice. **Work orders** (`docs/work-orders/v217/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`history/hub-access.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v217/SPEC.md` lists its research. |
| 218 | Streaming: OGC 3D Tiles | **Done** (2026-12-09): Site, 3D Tiles (`map/tiles3d-layer.js`): a tileset streams into the rendered view about the site, coarse to fine; the source saved, never its tiles; browser check 21/21. Read-only tiles in the rendered view: screen-space error, refinement by REPLACE and ADD. **Work orders** (`docs/work-orders/v218/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-03 for Cline (`map/tiles3d.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v218/SPEC.md` lists its research. |
| 219 | WebGPU compute: the CPU reference first | **Done** (2026-12-09): Manage, Settings, GPU Check (`analysis/gpu-compute.js`): the WGSL diffusion kernel matches the CPU reference (6.1e-10) before the GPU is used; browser check 18/18. Explicit diffusion in double and single precision, compared; a GPU kernel ships only when it matches. **Work orders** (`docs/work-orders/v219/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`analysis/gpu-compute-ref.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v219/SPEC.md` lists its research. |
| 220 | Water and presentation rendering | **Done** (2026-12-10): Water: Rain flow's ponds in the rendered view, Fresnel by Schlick, a moving surface as an option, the not-a-flood-model note (`render/water-layer.js`); audit fixes in `water-sim.js`. Heightfield waves, drops, Schlick's Fresnel, caustics by area ratio; ponds first. **Work orders** (`docs/work-orders/v220/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`render/water-sim.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v220/SPEC.md` lists its research. |
| 221 | Wind around buildings: the lattice Boltzmann reference | **Done** (2026-12-10): Analyze, Wind (qualitative): BimCraft's `lbm3d.js` (D3Q19) run unchanged in a module worker, the site's side in `analysis/lbm-ref.js`, the panel and plane in `analysis/wind-panel.js`, labelled "Qualitative: not a design wind or a comfort assessment". D2Q9 equilibrium, moments, collide and stream conserving mass and momentum; qualitative until benchmarked. **Work orders** (`docs/work-orders/v221/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`analysis/lbm-ref.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v221/SPEC.md` lists its research. |
| 222 | 4D/5D CP0 to CP3: quantities, cost lines, allocation | Slab net volumes, cost lines, allocations that never exceed 100%, planned cost by day. **Work orders** (`docs/work-orders/v222/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`bim/cost-plan.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v222/SPEC.md` lists its research. |
| 223 | 4D/5D CP4 and CP5: procurement and drawing intake | Order-by dates in working days, precision and recall of the intake. **Work orders** (`docs/work-orders/v223/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-03 for Cline (`bim/procurement.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v223/SPEC.md` lists its research. |
| 224 | Track E: field work | **Done** (2026-12-10): Site, Field (`site/field-panel.js`): bearings to the model's points (the compass or typed, with the declination) place you on the plan with their spread; the field's steps in order, each waiting on its prerequisites, with a photo; saved with the project; browser check 24/24. A field aid, not a survey. A position from sightings to known points with its spread; field steps in order. **Work orders** (`docs/work-orders/v224/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`site/field-guide.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v224/SPEC.md` lists its research. |
| 225 | The OpenBridge UI foundation | **Done** (2026-12-10): Appearance, OpenBridge day, dusk and night (`ui/openbridge-ui.js`): the app's bars, panels, fields and buttons in the vendored kit's colours, each text role checked for WCAG AA before use; browser check 17/17, every visible text measured in the page at 4.5:1 or more. OpenBridge's palettes as data, every pair checked for WCAG contrast; icons after the licence review. **Work orders** (`docs/work-orders/v225/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-04 for Cline (`ui/openbridge-theme.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v225/SPEC.md` lists its research. |
| 226 | Track C: the PennDOT LRFD input writer | **Parked** (2026-12-10): the command tables, the shared core and STLRFD's order are done and tested (audited: the invented names replaced by the research's inventories); the writer waits for the manuals' field definitions, which cannot be fetched from the cloud container. PSLRFD and STLRFD commands by program (the DPL trap), the shared core, STLRFD's order; field records after their definitions are extracted. **Work orders** (`docs/work-orders/v226/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-03 for Cline (`structure/penndot-input.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v226/SPEC.md` lists its research. |
| 227 | Track D: the drone bridge project, flight planning | **Done** (2026-12-10): Drone capture: Site, Drone Capture plans flight lines over the selection from the camera, a target GSD and the overlaps, drawn over the model and exported as waypoints (`site/drone-panel.js`); audit fix in `drone-plan.js`. GSD, the height for a GSD, footprints, overlap spacing, flight lines; photogrammetry stays outside the app. **Work orders** (`docs/work-orders/v227/`; the owner's decisions as the research recommends, 2026-11-14): WO-01 to WO-05 for Cline (`site/drone-plan.js`), each with its tests, then Claude's wiring and its browser check. | `docs/work-orders/v227/SPEC.md` lists its research. |
| 228 | Generated elements: a stable key, re-run in place, hand overrides | **Done** (2026-12-10): Generated elements: keyed by how they were made, run again in place by reconciliation, hand edits kept, dormant or listed (`bim/generated-elements.js`, audited; wired in `bim/facade-generator.js`). An element a generator makes is keyed by how it was made, updated in place on a re-run and keeps its id; hand edits stored beside the generator, the ones whose place is gone kept dormant, the ones whose rule is gone listed. **Work orders** (`docs/work-orders/v228/`; the owner's thirteen decisions all as the research recommends, 2026-11-15): WO-01 to WO-05 for Cline (`bim/generated-elements.js`), each with its tests, then Claude's wiring (the generator record, the batch maker, the Properties form with the rules as text) and its browser check. | `docs/research/research-algorithmic-design.md` (identity: Dynamo's binding, Lipp 2008 and 2019, e03). |
| 229 | A split grammar for facades | **Done** (2026-12-10): A split grammar for facades: Openings, Facade Generator divides a wall face by rules into doors and windows cut into the wall (`bim/split-grammar.js`, audited; `bim/facade-generator.js`). Rules as data: split (absolute, relative, floating sizes), repeat to the nearest count, checked before anything runs, derived into named leaves with their paths. **Work orders** (`docs/work-orders/v229/`; decisions as above): WO-01 to WO-05 for Cline (`bim/split-grammar.js`), then Claude's facade generator on V228's records and its browser check. | `docs/research/research-algorithmic-design.md` (Esri's CGA reference, Wonka 2003, e02). |
| 230 | The model graph: parameters, generators and analyses joined | One graph for the model on the app's expression evaluator and V215's ordering: dirty marks downstream, each node recomputed once in order, skipped when its inputs' stamps are unchanged, cycles refused when the edge is made; permanent node ids, layout stored apart. **Implemented** in `MODELGRAPH`. See [Adaptive design](ADAPTIVE_DESIGN.md) and `tests/unit/model-graph.test.mjs`. | `docs/research/research-algorithmic-design.md` part 4.1. |
| 231 | Exploring a design space | Seeded sampling, a Pareto filter, a parallel-coordinates view; then pattern search on stepped variables; no genetic algorithm at first. **Implemented** in `MODELGRAPH`. See [Adaptive design](ADAPTIVE_DESIGN.md) and `tests/unit/model-graph.test.mjs`. | `docs/research/research-algorithmic-design.md` part 4.7 (Wortmann 2019, e04). |
| 232 | The graph canvas | Our own node editor in ES5 with pointer events, the author's view of the same generator and graph records, docked as a tab or popped out as a window (e07); the form in Properties stays the way to use a generator on a phone. **Implemented** in `MODELGRAPH`. See [Adaptive design](ADAPTIVE_DESIGN.md) and `tests/unit/model-graph.test.mjs`. | `docs/research/research-algorithmic-design.md` part 10a. |
| 233 | Brief and programme | Carried by V179, amended 2026-11-16 before it is built: programme items with the brief fields (building, level, group, status, source, parameters, walk-through), relations of eight kinds with strength 1 to 3, reason and status. No phase of its own (research-program-to-plan decision 1). | `docs/research/research-program-to-plan.md` part 11. |
| 234 | The programme graph engine | **Done** (2026-12-10, the core): BUBBLES, the Programme panel (`bim/program-panel.js`, `bim/program-io.js`): the bubble diagram on the force simulation, pins and kept layout saved with undo, the adjacency matrix, Close all, links suggested from parameters, CSV in, SVG out; radar charts, program map, polygons, display modes, PDF/DXF and .xlsx left open (v234/TASKS.md). Bubble diagram (a deterministic force simulation, rooms inside their buildings, pins), adjacency matrix, links from weighted parameters (Gower), building-level links; the Programme workspace with every Anthropocity feature mapped to it. **Work orders** (`docs/work-orders/v234/`; the owner's decisions all as recommended, 2026-11-16): WO-01 to WO-07 for Cline (`bim/program-graph.js`), then Claude's workspace and browser check. | `docs/research/research-program-to-plan.md`, `anthropocity-features.md`, `algorithms.md`. |
| 235 | Graph analysis and user paths | **Done** (2026-12-10): Graph Lab, a tab of the Programme panel (`bim/program-lab-panel.js`): hubs, depth, articulation rooms and bridges, Louvain clusters as zones, building shape, user paths suggested, edited, approved and their coverage, walk-through settings; saved and undone. Bridges, articulation points, hubs, depth, clusters (Louvain with a resolution), path coverage, walk-through rooms, building aspect, a suggested path; Graph Lab. **Work orders** (`docs/work-orders/v235/`): WO-01 to WO-09 for Cline (`bim/program-graph-lab.js`), then Claude's wiring and browser check. | As V234. |
| 236 | The layout view | **Done** (2026-12-10): the Layout tab of the Programme panel, placed as rooms that a re-run updates in place; `tests/e2e/bim_phase236_layout_check.mjs` 14/14. Rooms on a bay grid in two bands, small rooms clustered, the wall graph, corridors from user paths (direct legs, spine, spurs), the stair, the scorecard; studies, not answers. **Work orders** (`docs/work-orders/v236/`): WO-01 to WO-08 for Cline (`bim/program-layout.js`), then Claude's view (keyed by V228) and browser check. | As V234, and `layout-methods.md`, e01. |
| 237 | Programme to BIM spaces and IFC | Spaces from layouts with their programme number, planned areas in Pset_SpaceCommon, GlobalIds from element ids; IDS checks with ifctester, xmlschema and elementpath in the worker (a new library: the owner's approval of the library itself is still needed). Work orders after V177. | `docs/research/research-program-to-plan.md` decisions 5 and 6, `practice-ifc-ids.md`. |
| 238 | Design evaluation | Folded into V231 as criteria, hard gates and a decision record; no single weighted score (decision 7). No phase of its own. | `docs/research/research-program-to-plan.md` part 11. |
| 239 | Floor loads from the place | Live loads by occupancy (IBC 2021 / ASCE 7-22), live load reduction (a switch, off by default), roof live load; floors as line loads on beams. **Work orders** (`docs/work-orders/v239/`; the owner's decisions answered 2026-11-22: standard and scalable, part 11 of the note): WO-01 to WO-03 for Cline (`structure/floor-loads.js`), each with its tests, then Claude's wiring and its browser check. | `docs/research/research-physical-world.md`, `docs/research/research-physical-world/loads-wind-gravity.md`. |
| 240 | Wind loads from the place | ASCE 7-22 directional procedure for enclosed rigid buildings: Kz, q (Kd in p), leeward Cp, storey forces, the four load cases, the approximate frequency; V typed by the user; Ke given. **Work orders** (`docs/work-orders/v240/`; the owner's decisions answered 2026-11-22: standard and scalable, part 11 of the note): WO-01 to WO-06 for Cline (`structure/wind-loads.js`), each with its tests, then Claude's wiring and its browser check. | `docs/research/research-physical-world.md`, `docs/research/research-physical-world/loads-wind-gravity.md`. |
| 241 | Earthquake loads from the place | ASCE 7-22 ELF (methods 1 and 2, the lower bounds), the two spectra, Ta, Cu, Fx, drift; the USGS service (keyless, CORS, its two traps). **Work orders** (`docs/work-orders/v241/`; the owner's decisions answered 2026-11-22: standard and scalable, part 11 of the note): WO-01 to WO-09 for Cline (`structure/seismic-elf.js`), each with its tests, then Claude's wiring and its browser check. | `docs/research/research-physical-world.md`, `docs/research/research-physical-world/seismic-dynamics.md`. |
| 242 | Modes and the response spectrum | Rigid-floor storey model, our own Jacobi, participation, CQC/SRSS, scaling to 100 % of the ELF shear. **Work orders** (`docs/work-orders/v242/`; the owner's decisions answered 2026-11-22: standard and scalable, part 11 of the note): WO-01 to WO-07 for Cline (`structure/modal.js`), each with its tests, then Claude's wiring and its browser check. | `docs/research/research-physical-world.md`, `docs/research/research-physical-world/seismic-dynamics.md`. |
| 243 | Concrete members: cracking and strength | ACI 318-19 Ec, fr, Mcr, Icr, Ie (Bischoff), the three cracking states, phi Mn; f'c and bars as new inputs. **Work orders** (`docs/work-orders/v243/`; the owner's decisions answered 2026-11-22: standard and scalable, part 11 of the note): WO-01 to WO-06 for Cline (`structure/rc-checks.js`), each with its tests, then Claude's wiring and its browser check. | `docs/research/research-physical-world.md`, `docs/research/research-physical-world/member-checks-cracking.md`. |
| 244 | Steel members: AISC 360-22 checks | Plates to properties, compactness, E3, F2 (Lp, Lr, Cb), H1-1; Fy, Lb, K, Cb as new inputs; noncompact and other shapes refused. **Work orders** (`docs/work-orders/v244/`; the owner's decisions answered 2026-11-22: standard and scalable, part 11 of the note): WO-01 to WO-07 for Cline (`structure/steel-checks.js`), each with its tests, then Claude's wiring and its browser check. | `docs/research/research-physical-world.md`, `docs/research/research-physical-world/member-checks-cracking.md`. |
| 245 | The building under a ground motion | Rayleigh damping, Newmark average acceleration (one and many dof), a record read from text; a study on V242's storey model, no record shipped. **Work orders** (`docs/work-orders/v245/`; the owner's decisions answered 2026-11-22: standard and scalable, part 11 of the note): WO-01 to WO-05 for Cline (`structure/time-history.js`), each with its tests, then Claude's wiring and its browser check. | `docs/research/research-physical-world.md`, `docs/research/research-physical-world/seismic-dynamics.md`. |
| 246 | Form-finding | **Done** (2026-12-10): Form-find panel wired (analysis/form-panel.js), solver guards added, browser check 15/15. Force density method, then dynamic relaxation with kinetic damping; gridshells handed to the frame solver; a V230 node later. **Work orders** (`docs/work-orders/v246/`; the owner's decisions answered 2026-11-22: standard and scalable, part 11 of the note): WO-01 to WO-03 for Cline (`analysis/form-finding.js`), each with its tests, then Claude's wiring and its browser check. | `docs/research/research-physical-world.md`, `docs/research/research-physical-world/formfinding-runoff.md`. |
| 247 | Stormwater runoff on the site | **Dropped** (the owner, 2026-12-08: CivilCraft's Make it rain (runoff, handed to it in V337b) does it; the app's pure part and its work orders removed, in git history). Priority-Flood with epsilon, D8, accumulation, composite C and the rational method (HEC-22, 2024); rainfall typed or pasted from NOAA. **Work orders** (`docs/work-orders/v247/`; the owner's decisions answered 2026-11-22: standard and scalable, part 11 of the note): WO-01 to WO-05 for Cline (`terrain/runoff.js`), each with its tests, then Claude's wiring and its browser check. | `docs/research/research-physical-world.md`, `docs/research/research-physical-world/formfinding-runoff.md`. |
| 248 | The shape of the ground | **Done** (2026-12-10): Curvature, Ruggedness and Viewshed in the Site analysis menu (site-analysis/land-shape.js), browser check 15/15. Plan and profile curvature (Zevenbergen and Thorne), Riley's ruggedness index, a viewshed by sight lines over the ground; three Site analysis entries. Heights on one datum and the GEM-15 surface model went into V202 as part C (the owner, 2026-11-21); water on the ground is V247 (another session's physical-world track). **Work orders** (`docs/work-orders/v248/`). | `docs/research/research-terrain-surface.md`. |
| 274 | XR-1, the headset view | **Done** (2026-12-10): the rendered view's Headset mode for a phone in a cardboard viewer (render/headset-view.js, a stereo pass in rendered-core.js): two eyes on the lenses with the correction, the head from the motion sensors, the viewer from its QR link. Work orders `docs/work-orders/v274/`; browser check 16/16. |
| 275 | XR-2, the Explode view | **Done** (2026-12-10): the storeys pulled apart upward by one amount, display only (views/explode-view.js): EXPLODEVIEW, a button and slider over the 3D view, drawn and picked where shown, kept by saved views, closed before an edit. Work orders `docs/work-orders/v275/`; browser check 13/13. |
| 276 | XR-3, the input layer and the simulated hand | **Done** (2026-12-10): HANDS: the hands from the camera (MediaPipe 1.2.3 vendored, in a worker) as a skinned hand drawn over the view (three's XRHandMeshModel, the generic hands vendored), a Jolt capsule on every bone, one pointer for mouse, touch and hands (a pinch is a click), two hands moving the view, Move by hand, the calibration. Work orders `docs/work-orders/v276/`; browser check 24/24. |
| 277a | The math core, layer 1 | **Done** (2026-12-10): `math/math.js`, vectors, row-major 3x3, quaternions [x, y, z, w] (Hamilton), the exponential map, slerp, yaw/pitch/roll about the displayed axes, a column-major TRS 4x4, Mandel tensors and their rotation, invariants, Jacobi principal values, isotropic and orthotropic elasticity, a 6x6 inverse; the Wood Handbook's ten complete species in the registry; the named vector helpers replaced; the Sun panel's dome point in X east, Y north, Z up. `tests/unit/core-math.test.mjs`, `tests/e2e/bim_phase277a_math_check.mjs`. Research `docs/research/research-tensors-rotations.md`, work orders `docs/work-orders/v277a/`. |
| 304 | Live weather, the data feed | **Done** (2026-12-04, recorded 2026-12-10): `weather/` gives the WeatherState from Open-Meteo after the project's one-time consent, sampled at the sun's time, blended each frame, cached with the project, the sky preset outside the forecast. MET Norway off until the owner accepts its terms. Work orders `docs/work-orders/v304/`. |
| 353 | Tools and definitions, the plug-in unit | A tool registry in MCP's shape, mirrored into BimCraft's frame; one definition format (typed inputs, outputs, a graph, rules or Python body); inputs read from BimCraft's Python header lines; forms from inputs. Python runs inside the served BIM frame. Chromium blocked the file import. **Implemented and browser-tested**, 2026-12-24. See `DESIGNTOOLS`, [tasks](../work-orders/v353/TASKS.md) and `tests/unit/v353.test.mjs`. | `docs/research/research-adaptive-layout.md`, `docs/research/research-adaptive-layout/scripting-path.md`. |
| 354 | The adjacency calculation | REL letters by method (Muther, ALDEP, CORELAP), the programme's relations as letters, TCR, touching, centroids, flow times distance, CORELAP's order, CRAFT's savings, the QAP cost and pairwise exchange; every value published. **Implemented and browser-tested**, 2026-12-24. See `LAYOUTS`, [tasks](../work-orders/v354/TASKS.md) and `tests/unit/v354.test.mjs`. | `docs/research/research-adaptive-layout.md`, `docs/research/research-adaptive-layout/layout-algorithms.md`. |
| 355 | Alternatives compared | Seeded alternatives, their measures, signatures to drop duplicates, dominance and the Pareto set. **Implemented and browser-tested**, 2026-12-24. See `LAYOUTS`, [tasks](../work-orders/v355/TASKS.md) and `tests/unit/v355.test.mjs`. | `docs/research/research-adaptive-layout.md`, `docs/research/research-adaptive-layout/layout-algorithms.md`. |
| 356 | Live re-dimensioning | Our own two-phase simplex; the layout's arrangement kept while the boundary is dragged, rooms re-sized by an LP; refused when it no longer fits. **Implemented and browser-tested**, 2026-12-24. See `LAYOUTS`, [tasks](../work-orders/v356/TASKS.md) and `tests/unit/v356.test.mjs`. | `docs/research/research-adaptive-layout.md`, `docs/research/research-adaptive-layout/layout-algorithms.md`. |
| 357 | Layout in real boundaries: grid growth | Constrained growth (Lopes et al. 2010) on a cell grid with columns and cores: the fit check, seeds, rectangular and L growth, measures, the largest free rectangle; the research's L-shaped result reproduced. **Implemented and browser-tested**, 2026-12-24. See `LAYOUTS`, [tasks](../work-orders/v357/TASKS.md) and `tests/unit/v357.test.mjs`. | `docs/research/research-adaptive-layout.md`, `docs/research/research-adaptive-layout/boundaries-reuse-stacking.md`. |
| 358 | Adaptive reuse and stacking | Depth from the exterior walls, the screen before laying out an existing building, a unit's width against its depth, departments to floors (greedy plus swaps). **Implemented and browser-tested**, 2026-12-24. See `LAYOUTS`, [tasks](../work-orders/v358/TASKS.md) and `tests/unit/v358.test.mjs`. | `docs/research/research-adaptive-layout.md`, `docs/research/research-adaptive-layout/boundaries-reuse-stacking.md`. |
| 359 | Parking-lot landscape | Stall geometry by angle, trees by ordinance (NYC 37-922, Henderson Co.), islands in a row, the solver adding islands until the trees fit. **Implemented and browser-tested**, 2026-12-24. See `SITEDESIGN`, [tasks](../work-orders/v359/TASKS.md) and `tests/unit/v359.test.mjs`. | `docs/research/research-adaptive-layout.md`, `docs/research/research-adaptive-layout/landscape-automation.md`. |
| 360 | Paths within a slope limit | Least-cost paths refusing moves over 1:20 (or 1:12), joined by a minimum spanning tree, with their slope profile. **Implemented and browser-tested**, 2026-12-24. See `SITEDESIGN`, [tasks](../work-orders/v360/TASKS.md) and `tests/unit/v360.test.mjs`. | `docs/research/research-adaptive-layout.md`, `docs/research/research-adaptive-layout/landscape-automation.md`. |
| 361 | Water quality volume and bioretention | NY State WQv and the bioretention filter area by edition (2015, 2024: the area halves). Available alongside Rain flow after V247 was retired. **Implemented and browser-tested**, 2026-12-24. See `SITEDESIGN`, [tasks](../work-orders/v361/TASKS.md) and `tests/unit/v361.test.mjs`. | `docs/research/research-adaptive-layout.md`, `docs/research/research-adaptive-layout/landscape-automation.md`. |

### Track D (V227), the owner's drone bridge project (Skydio, PennDOT/NYSDOT)

The owner's live project: Skydio photos go through photogrammetry to a digital model of NSTM
bridges that exist only as CAD. Photogrammetry stays outside the app, in Pix4D, iTwin Capture or
free WebODM/OpenSplat. The app does everything before and after that step. Parked by the owner
until after the LOD track ("Gaussian splats should be later on"). Detail
is in `docs/research/research-bridge-splatting.md` (7).

| # | Phase | Scope |
|---|---|---|
| D1 | Flight read-in and coverage | Skydio JPEG EXIF/XMP (or the geolocation CSV) to cameras on the map and in 3D; GSD, overlap and blind spots, checked on site |
| D2 | Hand-off to processing | Image list, control and check points, CRS, written for ODM/COLMAP and Pix4D |
| D3 | Bring the capture back | Point cloud, mesh, splat and solved camera positions, in site coordinates (shared with LOD-C, LOD-G) |
| D4 | Bridge model from the CAD | DXF to IFC 4.3 `IfcBridge` members with NSTM flags and member IDs |
| D5 | Register and compare | Control points then ICP; per-member deviation by colour; check-point RMSE |
| D6 | Photo-linked findings | A point on a member lists the raw photos that saw it; findings with condition state, tied to the member and the photos; report |

Project photos, models and drawings are never committed: the repo and its site are public.

### Track E (V224), field work and autonomy

The owner (2026-10-18) shared DeepScenario's visual localisation without GPS, and BILT, SimLab and
Synode, "for the phase where field and autonomous work" happens. Read at the source in
`docs/research/research-field-autonomy.md`: the three companies make 3D work instructions, training and
VR from CAD, not site simulation; DeepScenario's published method (OrthoLoC) places a drone photo on
an orthophoto and a surface model, but its code and data are non-commercial, so the method only.
Candidates, their order the owner's (five questions in the note):

| # | Phase | Scope |
|---|---|---|
| E1 | glTF and GLB export | Meshes named by element ID and layer, metres, +Y up; opens in Synode, SimLab, Blender and headsets |
| E2 | Steps | A sequence over the model: a view, elements shown, ghosted, highlighted or moved, text read aloud, tools and safety, a check; by element ID, so the steps follow the model; offline on phone, tablet and computer |
| E3 | Field record | Checks done on site with time, who and a photo; a report; xAPI if wanted |
| E4 | Place a photo | Guided camera solve from points matched on the photo and the map or model, each point's error; shares Track D's control-point solve (D5) |
| E5 | A track and its video | GPX or CSV tracks and Track D's flights on the map beside a video in step; real speeds as a check on V171 |
| E6 | Automatic matches | Optional: a light matcher (XFeat, Apache-2.0) proposing E4's points against USGS NAIP orthophotos (0.6 m, keyless, CORS open) |
| E7 | 1:1 on site | E2's steps in WebXR (`docs/research/research-scale.md`, step H) |
| E8 | Simulation out | V166's streets as ASAM OpenDRIVE 1.9.0, a V171 run as OpenSCENARIO XML 1.4.0 |

### Track A, drafting (moved behind Track B in V100; its tools are in the numbered phases)

The numbers in this table are its order, not phase numbers: a phase takes the next free V number
when it starts (V111 to V138 went to other work; V139 to V193 are in NOW).

| # | Phase | Scope | Notes |
|---|---|---|---|
| 111 | Associativity, part 3 | Walls take added vertices; openings re-hosted after Break | What V99 did not cover. Openings are indices along a centreline, so a vertex insert or a Break has to move them with the geometry.  |
| 112 | WIPEOUT and 3DPOLY | A masking region, and a polyline with per-vertex elevation | WIPEOUT is a draw-order question rather than a geometry one, and V96's `explicit` appearance flag is the mechanism it needs. 3DPOLY needs per-vertex Y. |
| 113 | ELLIPSE and SPLINE | The two shapes bulges cannot express | Needs its own storage decision the way arcs did in V88. DONUT waits here too: it is a filled ring, which needs either polyline width or a hole in a sketch profile, and this build has neither. |
| 114 | Fillet and Chamfer between curves | Tangent-arc constructions, replacing the line-line intersections those two use now | Largest remaining piece of the curve series. |
| 115 | Join and Merge on curves | Colinearity replaced by concentricity | Smaller than 101 and independent of it. Finishes the eight modify tools. |
| 116 | Modify toolbox, rest | STRETCH EXPLODE ARRAYPATH PEDIT MATCHPROP PROPERTIES OOPS OVERKILL | What V87 did not cover. |
| 117 | Dimension set | DIMORDINATE DIMBASELINE DIMCONTINUE DIMALIGNED DIMARC DIMSTYLE QDIM DIMEDIT DIMTEDIT | DIMORDINATE is station-and-offset — civil and bridge drawings can't be issued without it. |
| 118 | Blocks and data | ATTDEF ATTEDIT BEDIT WBLOCK DATAEXTRACTION TABLESTYLE TABLEDIT TABLEEXPORT | First phase that's about the disciplines, not drafting. BLOCK and INSERT landed in V124, as the Assets library's blocks: saved records inserted as independent copies. A block reference that follows its definition (what BEDIT edits) is not built. |
| 119 | Sheets and plotting, rest | MVIEW (draw a viewport on the paper) PAGESETUP (plot settings beyond Sheet Setup) PUBLISH (V122's Print set prints every sheet in one job; a chosen subset and page setups remain) EXPORTPDF (vector PDF of a sheet) VPLAYER (per-viewport layer visibility) viewport lock | LAYOUT, MSPACE and PSPACE landed in V116, with layout tabs and model space through a viewport. |

**Recently finished:** V172f, **storage A3: every project in IndexedDB, the old keys retired** (2026-11-02 to 11-07; the
version stays V172).
- Research: `docs/research/research-local-storage.md`, part 13. Measured: a database write started as the page goes away was
  lost at every reload without `commit()` (0 of 10) and kept with it once the database existed (120 of 120); a pre-V172d
  build wiped V172d's pointer at start; Web Locks freed in 11 to 62 ms on reload, close or crash. The owner: F1 (older
  versions in memory; moot since PR #65 publishes none), F2 (Web Locks only).
- `core/idb-store.js`: version 2, `commit()` on every write, the store's mode; `core/project-store.js` (new): the start, the
  migration (copy, check, retire), older keys found later (empty ones dropped), the journal; `core/tab-lock.js` (new): a lock
  per project, the read-only bar, Take over; `save3d`, switching, deleting, templates and the library follow the mode.
- Checked: modules, the build, `npm test` 18 of 18 (4 new); the browser check clean; the new suite
  `tests/e2e/bim_phase172f_idb_every_project_browser_tests.py` 26 of 26; seven suites amended for the database and all
  passing: V115 49/49, V121b 21/21, V124 67/67, V124b 20/20, V163 115/115, V172d 38/38 (two pointer checks removed, the
  pointer retired), V172e 27/27. Found by the suites: a reload with every tab closed reopened a tab (fixed); a confirmed
  journal stamped ahead of the clock stayed (fixed); the read-only bar under the engine's toolbar (fixed); a refused save
  during a switch lost the project's last state (now kept in the tab and journaled); empty orphan records listed (now
  removed). The full regression (2026-11-07, main at 3f0bcbc): 6957 of 6962; five suites failed and were amended:
  V117, V122 and V126 still read the project from `acad3dV1` (now from the database), V142 and V167 still expected the
  kept builds PR #65 removed (no `v/` folder; the build before V167 read from git history). V117 26/26, V122 93/93, V126
  61/61, V142 29/29, V167 195/195 (it had stopped after 8): 140 suites, 7156 checks, 0 failures.

V172c, **Ladybug L2: sun-hours and radiation on the model** (2026-11-01; the version stays V172).
- The owner's answers: `gendaymtx` compiled and run here, then added to the runtime (over a Python port of its sky);
  numpy added; V143's Solar and V148's Sun hours kept beside. Research: `docs/research/research-ladybug-sun-radiation.md`.
- **The sky:** ladybug-radiance runs Radiance for its sky and its rays; Radiance's `gendaymtx`, its C built unchanged to
  WebAssembly (`runtime/radiance/`, `tools/gendaymtx/build_wasm.py`), gives Ladybug the native values exactly. Built
  from the release rad6R0P1a: `master`'s `NAVERAGED=` header line puts every patch one off under Ladybug (the second
  reader found it; `docs/research/experiments/v172c-sky/alignment.py` tests it).
- **The rays:** the app's own, over a bounding-volume hierarchy (`ladybug/rays.js`): exact against closed-form
  geometry, 20,000 faces in about 3.5 s. Ladybug's own components use the CAD's rays the same way.
- **Found by the suite:** V143's stamp counted vertices, not where they are, so a raised box left Solar, Sun hours and
  the studies current (patch e); a study now keeps V148's key, not the date (patch f). Suite 51 checks; 22 variants,
  all caught; the full regression 139 suites, 7133 checks.

V172e, **storage A2: the library and templates in IndexedDB** (2026-11-01; the version stays V172).
- The owner's decisions D1 and D3 of `docs/research/research-local-storage.md`. The Assets library localStorage refuses goes
  to the database (`lib:family`), its pointer written once committed; read back after start, anything added meanwhile
  kept after it, nothing saved over it until then. A template localStorage refuses is kept under `tpl:<id>`, its entry
  marked; using it reads it back, removing it removes it; one both refuse is said so and its entry goes.
- **D3:** the browser asked to keep the app's storage once, at the first Save, never on load; "no" is normal.
- Found by the suite: a database refusing at once answered inside the call, before the template's entry existed;
  every database answer comes after the call returns now (patch b). Suite 27 checks; 15 variants, all caught.

V172b, **Ladybug's weather and comfort; the boards made editable** (2026-10-31 to 11-01).
- The owner's decisions (2026-10-31): Ladybug's runtime committed with the site (the more reliable of the two); UTCI in
  CBE Clima's four conditions; the psychrometric chart at 0.5 and 1.0 clo with Ladybug's five strategies; and the boards
  editable, "like a generate table or chart in excel", under "the config i already have (snap, grid, ortho)", any
  analysis on any board, within V172b. Research: `docs/research/research-ladybug-weather-comfort.md`; archiMap's one-click
  report kept for V178 (`docs/research/research-archimap-site-report.md`; renumbered from V176, 2026-11-13).
- **The runtime:** Pyodide 0.29.5 and four wheels (ladybug-core 0.44.63, ladybug-geometry 1.35.7, ladybug-comfort
  0.19.13, click 8.3.3) under `runtime/`, pinned by size and SHA-256 (`tools/check_runtime.py`, run by the Pages
  workflow); a Web Worker made on the first run, each wheel checked before it is unpacked; the one-file app reads them
  from the Pages site, the multi-file app from its own `runtime/`.
- **The weather:** an EPW or a station's ZIP (its DDY gives ASHRAE's design days), read in the browser, or Open-Meteo's
  last full year in the site's standard time; the project keeps where the hours came from, not the hours.
- **The analyses**, Ladybug's own code: UTCI in four conditions (the sun by SolarCal), the ten categories, the hours
  outside the formula's range counted; the psychrometric chart with the merged PMV zone and the five strategies; the
  wind rose; the design days. On the Climate and risk board and in Analyze's Climate (five rows), each kept with the
  standards it used (`utci`, `ashrae.55`, `app.comfort`, `ashrae.dd`), marked when one changes.
- **The boards made editable:** every figure named; Edit on a board's bar (drag, size, the keys, a figure's menu, Add a
  figure with its preview, Reset) under Snap, Grid and Ortho; New board, Duplicate and Rename; laid out 1408 px across
  and zoomed to the view, printed in bands kept whole, on a phone in reading order; each change one undo step, kept
  with the project; Present, Print set and the thumbnail as arranged.
- **Checked** in 116 checks against `tests/ladybug_reference.py` (UTCI by the official polynomial, hour by hour;
  Fanger's PMV held to ISO 7730's cases; the wind's sectors; the DDY as text; the bands) and the same adapter run on
  the committed wheels in CPython; broken 77 ways, all caught on the final suite (the first run missed three, each check made to measure what it claimed: the zoom against the main view's width, a band's own break on the printed page, the print page drawn with Edit on). Found while building: Open-Meteo's instants an hour late
  (Ladybug moves an EPW's last row to the front for the fields at an instant); the catalogue's previews outside the
  board's rules; two class names put together that V114 cannot read. The full regression: 137 suites, 7055 checks,
  all passed on the build merged with main (V124b and V172d); V62, V141, V148, V162, V167 and V171c amended.

V172d, **storage A1: large projects in IndexedDB** (2026-10-31 to 11-01; the version stays V172).
- The owner's decision D1 of `docs/research/research-local-storage.md`: phase A, the IndexedDB project store; A1 is its first
  half. `src/js/engine/core/idb-store.js`, ES5 and callbacks: one database `BIM-Personal` (D10), store `projects`.
- **A record localStorage refuses** goes to the database under the project's id; `acad3dV1` keeps a pointer (id, name,
  count), written once the record has committed. One toast says where the project is kept. What fits stays where it was.
- **Boot** names the project from the pointer and reads the record after start; nothing saves until it arrives, and a
  record that cannot be read is said so and never saved over. **Switching** parks a record too large for its key in the
  database (the pointer first, safe because `acad3dV1` still holds it), and opening it reads it back; the list counts
  it. **Deleting** removes its database copy. An autosave waiting when the page is hidden is written then (D9).
- Found while building: an orphan record when a parked key refused even its pointer (patch b). V115's full-store check
  amended: the database is made to refuse too.

V124b, **the Assets library's save, warned and toasted** (2026-10-31; built on V172, the version
stays V172). The owner's decision D8 of `docs/research/research-local-storage.md`: when browser storage refused the library,
`bimSaveFamilyLibrary` only warned to the console, so an asset added to a full store was gone at the next reload without
a word. It now toasts once per run of failures (what is lost and what to do), says so when a save works again, and
returns whether it stored. Suite 20 checks; 7 variants, all caught; the build kept before it is
`Phase/canvas_v10.html.bak_phase172_v124b_pre`, named for the version it holds (V142's rule, as 149c). Next: the local
storage phases A, B and C (the same note's part 11).

V172, **the site analysis tools, ArcGIS's way** (2026-10-27 to 31).
- The owner's four decisions (2026-10-27): the tools in the analysis workspace; the buildable area by Pennsylvania's site
  capacity calculation; sun hours left to V172c (Ladybug); a simple Locate. Research: `docs/research/research-site-analysis-tools.md`.
- **Eight tools** in the workspace's Tools group, in the shape of Esri's geoprocessing pane: typed parameters checked as
  they are left (a message beside the field, Run held with why), Run, status and messages, the output a result layer
  shown alone, every run in History (Open, Run again, Remove), kept with the project. `SITETOOLS` and a command each.
- **Buffer, Distance** (Felzenszwalb and Huttenlocher's exact transform), **Slope classes** (the registry's),
  **Exclusions** (restricted kept apart from no value), **Suitability** (Esri's transform and weight: Linear, Small, Large,
  Near from QGIS's formulas, classes, categories; Multiplier or Percent), **Locate** (the best connected region of an
  area), **Constraints and opportunities** (the registry's working set), **Buildable area** (Chalfont's section 440-17 as a
  registry record: overlaps at the highest ratio, the net buildable site area, units not rounded up, where to build).
- **The grid:** the lot and 100 m around it in 1 m cells, coarser past 250,000; the wetlands from the National Wetlands
  Inventory (CORS open).
- **Checked** in 93 checks against `tests/site_tools_reference.py` (the grid, the distance by brute force, QGIS's
  formulas, Esri's rescale, Locate's growth, Chalfont's form, in numpy); broken 84 ways, all caught (the first run
  missed four: three checks made exact, a rule that did nothing replaced by the tick rows' height). Found while
  building: Locate could not read Suitability's output (the levels' alphabet one short); Get wetlands threw; the
  setbacks waited on the envelope's height limit; float noise added a row of cells; a function nothing called (V120's
  check); a test hook's `TypedArray.from` (the ES5 contract). The full regression: 134 suites, 6879 checks, all passed; V62, V141, V143, V148, V162, V167, V171c and
  V171d amended.

**Before it:** V171d, **the sun path, one clock** (2026-10-26, with V171c in its PR).
- The owner: the sun path, its animation and the shadows should agree through the hours and the dates; the math
  checked against NOAA, the dome by X = R cos(alt) sin(az), Y = R sin(alt), Z = R cos(alt) cos(az); sliders; a
  temperature mesh on the dome; the solstices and equinoxes on the right with diagrams. Research:
  `docs/research/research-sun-path.md`; decisions taken under the owner's standing choice (daylight saving Off by default,
  a tried place never saved, the mesh by half-year, the year in 36 s).
- **The math** matches NREL SPA's example within 0.003 deg; the dome was already the owner's formula, north on -Z.
- **The zone:** Open-Meteo returns the request day's offset for the whole year; the site keeps its zone and its standard
  time; daylight saving Off or Auto (Properties, the panel).
- **One clock:** the sun's elements follow the place, the zone, the date and the time without a run, each keeping the
  inputs it was drawn from; the day studied, the sun now and its angles, the analemma, the temperature mesh; Play
  through the day or the year, the shadows following.
- **The words:** hours beside their own dots (the floating "13h" the owner saw), path names along their paths.
- **The panel:** the sun now with its point on the dome, sliders (a tried place never saved; the study's date and
  time, one undo step), Play's two ways, the turning points by hemisphere, two diagrams, the temperature's bands.
- **Checked** in 62 checks against `tests/sun_reference.py` (NOAA in Python, Python's own time zones); broken 47 ways,
  all caught on the final build (the first run missed two: a dead timer removed, a check made to see the panel's
  morphing redraw). Found while building: a run left the sync's inputs stale; a function named twice. The full
  regression: 133 suites, 6786 checks, all passed; V170 and V171b amended.

V171c, **one Analyze** (2026-10-25 to 26, after V171b merged).
- The owner: Analyze and the site analysis "should not be two separate hubs", the words and conclusions on the right.
  Research and as built: `docs/research/research-analysis-workspace.md`, V171c.
- **Analyze is the workspace**, opened and left with its tab. **The left, one list:** the site and Analyze site,
  Overview, the ten categories counted (red flags in red) with the analyses that answer each, Model; nothing opens in
  place. **The right, what is picked:** the overview (red flags first, the categories, the run's steps), a category
  (question, findings, analyses, data), an analysis (V171b's panel, what it found), a model's analysis (settings,
  buttons). A pick over a selection keeps it; a phone's sheet.
- **Found:** V118's change handler ran before the panel's (handled in the capture); a field's words kept through a
  refresh; a finished fetch refreshing the panel; the runs' colours by the map again; a pick leaving a focused field.
- **Checked** in 100 checks; broken 64 ways, all caught (the first run missed three: two checks read the run's steps
  and Legal's count too loosely, now strict). The full regression: 132 suites, 6724 checks, all passed; 20 older suites
  amended where the hub's markup changed.

V171b, **the analysis workspace** (2026-10-25, after V171 merged).
- The owner, with archiMap's video and Forma's microclimate analysis: their layout clean and professional, ours a
  mess when analysing and simulating. The owner's two decisions: the look follows the app's light or dark mode; one
  analysis at a time, others ticked under it. Research: `docs/research/research-analysis-workspace.md`.
- **The workspace:** Analyze site ends in it; Open, `SITEWORKSPACE` and `TRAFFIC` open it; a bar over the view names
  the analysis in focus, its cross leaves. The 23 analyses on the left in six groups, one in focus drawn alone, others
  ticked under it (the layers' visibility, one undo step); the one analysis on the right where Properties is (its
  sentence, settings, Play, chart, key, source, standards, Run again, Select, Reset).
- **The view quiet in the mode:** the ground, the map greyed and faded, the context in the mode's tones, the words and
  the key in its colours, the key at the bottom left; the drawing tools put away. A phone: the view in sight, chips,
  Details.
- **Checked** in 88 checks, the look read back from the view's pixels; broken 47 ways, all 47 caught on the final
  build (the first run missed four: two dead pieces removed, two checks added). The older suites that read a run's
  analyses leave the workspace when a run ends. The full regression: 131 suites, 6625 checks, all passed.

Phase 171 (V171), **traffic and people around the site**.
- The owner's choices (2026-10-25), each as the research proposed: each junction's own signal plan; the authors'
  standard car at the street's speed; Florida's 9% on the typical traffic by class, turns by NCHRP 255; the lot's
  trips by San Diego's rates from its usages. Then: go on without stopping for questions. The first phase built in
  `src/` after the split; the simulation is its own folder, `src/js/engine/simulation/` (seven files).
- **Cars** by the IDM and MOBIL on V166's streets within 300 m, entering where there is room, seeing the next line,
  taking an amber only when they reach their line in it, keeping a signal clear, turning left inside the junction
  after the oncoming, claiming the lane they go into; **signals** where mapped, each junction's assumed plan (Webster,
  Kell and Fullerton, the least greens, WALK and the crossing), all-way stops, stops on one approach, right of way as
  SUMO gives it; **demand** by class at Florida's K, turns by NCHRP 255 (no exit above its junction's busiest way in;
  a ramp its quieter end's), the design's trips by San Diego's rates.
- **Walkers** over the junctions' corners, crossing only where a crossing is, on green at a signal; cars give way on
  their half.
- **Light:** typed-array pools allocated once (Light 200 cars and 300 walkers, Normal 600 and 1,000, Detailed 1,500
  and 3,000), the quality from the device; 0.14 ms a step at Light here.
- **Traffic and people** in Analyze's Access (its row: Simulate, the peak hour, the quality, the speed), on V170's
  clock; drawn in plan and 3D; Run lays the signals' plans, the entry's queue, the doors' people, the junctions' delays.
  `TRAFFIC`, `TRAFFICOFF`. Ten standards topics in a new area, Traffic.
- **Checked** in 109 checks against a Python reference worked from the sources; broken 62 ways, all 62 caught on the final suite (the first run missed
  two, a dead filter and a tolerance the fixture never reached, each fixed). Found while building:
  red runs at short links, an amber taken then lost, walkers across four lanes at a driveway, a motorway drawing 76%
  of a junction, two cars in one place, a merging ramp with the way; each fixed (`research-traffic.md`, 9). The full
  regression: 130 suites, 6537 checks, all passed;
  V62, V141, V142, V148, V162, V165 and V167 amended.

Phase 170 (V170), **the site analysis in motion**.
- The owner's choices (2026-10-24): still until Play, with Pause; all four motions; no video and no
  batch of stills ("just image at the moment it captured"). Built while V169's checks ran, from a
  frozen copy (the owner: never idle on long checks).
- **One clock**, run by the browser's frames while playing, at most 30 a second; Pause keeps the
  moment, Stop gives the still drawing back pixel for pixel; nothing saved or undone.
- **The motions:** marching dashes along flows, views, vehicle entries and routes (as drawn) and along
  walks, the ways to daily needs and the stops (away from the site); winds drawn on; the 100 m rings
  growing as one ripple; the layers coming in in Analyze's order; the sun on its dome through the
  study's day with one shadow, the sun study in plan following. Each element's Motion in Properties.
- **Play, Pause and Stop** in the status bar; on a phone or tablet first, as icons. `PLAY`.
- **Save image** has the model now: the 3D canvas copied in the task it is drawn in, the overlay over it.
- **Checked** in 104 checks against a Python reference of the design and the canvas's own pixels;
  broken 83 ways, all 83 caught on the final suite (four
  earlier runs found ten checks the fixture never reached or compared wrongly, each fixed). Found: Save image lost the model; the status bar already ran past a tablet's screen.
  The full regression: 129 suites, 6431 checks, all passed, no older suite amended.

Phase 169 (V169), **assets: people, cycles, vehicles, parking and trees**.
- The owner's choices (2026-10-19): vehicles sized to AASHTO's design vehicles, the owner sharing the
  Green Book (its 7th Edition, from their Notion, kept out of the repository; only its numbers used,
  cited); the van as the SU-30; the context's trees by their leaf tags; Manual for Streets' bay where
  no rule is recorded.
- **Thirteen models** in Assets' new group, each built from its parameters and the standards registry
  (a new area, Assets, eleven topics): people at NCHS's mean heights with NASA's proportions (eyes,
  shoulders; a child extrapolated and said; seated); a wheelchair user at the Access Board's sizes
  within ADA's clear floor space, its turning space on the plan; LTN 1/20's cycle and Sheffield stand;
  Manual for Streets' bay; AASHTO's car (P), delivery truck (SU-30) and city bus (CITY-BUS), each with
  its turning path, from the inner rear wheel out to the front overhang's corner, left or right; a
  broadleaf and a conifer by the Urban Tree Database's types.
- **Trees in leaf** over the site's growing season (ETCCDI's GSL from the climate fetched): out of it,
  a deciduous tree is bare and casts its trunk's shadow only. The context's mapped trees take their
  crown from their leaf tags; needle-leaved ones are cones.
- **A standards change rebuilds** every placed asset, a size set by hand kept.
- **Checked** in 183 checks against a Python reference of every source and method; broken 100 ways, all 100
  caught on the final suite (the first run missed one, and the suite was fixed). Found while building: a
  cycle 1.782 m long (its wheels' sides), V157's crowns 0.85 of their size, the Green Book's two tables
  differing for the city bus (12.80 m, 41.6 ft), an override not resizing what was placed, labels cut off.
  The full regression: 128 suites, 6327 checks, the failures of three older suites explained in the log
  (V142 until the log and the guide caught up; V82 by design, amended; V132 under load), each passing after.

Phase 168 (V168), **site analysis in the model IV: land**.
- The owner's choices (2026-10-18): a 500 m neighbourhood for the canopy, 0.5 ha as the smallest
  public green space, the mix over LBCS's eight families; each a standards record, overridable.
- **Land use** by the American Planning Association's LBCS activities, through a crosswalk from
  OpenStreetMap's tags checked against LBCS's descriptions (a hotel residential, a port movement, a
  place of worship assembly); LBCS's hues stepped so any two pass the colour-blindness checks on the
  light map and the dark plan, every area outlined, industrial, assembly and natural resources
  textured, names on large areas, the key of nine; the mix by Cervero's entropy index.
- **Figure-ground** with Spacematrix's GSI, FSI, OSR and storeys for the 400 m square and its 100 m
  cells, and the grain; **green and trees** with 3-30-300 (the trees seen by the sight lines, the
  canopy on a 2 m grid cut to the context and said, the walk to a public green space of 0.5 ha or
  more); **zoning around** in a council layer's own colours, read once from its drawing info.
- Four findings; LBCS, Spacematrix, 3-30-300 and the app's land settings as records in a new area,
  Land and green; the context asks for 24 more land use values and the grounds of amenities.
- **Checked** in 92 checks against a Python reference of every method; 84 variants, all caught (three
  told apart by the fixture first). Found while building: a crown missing every 5 m cell (the canopy
  is counted on 2 m), 0.49 x 10000 a hair over 4900, the key keeping eight of nine families. V62,
  V133, V141, V148, V157, V158, V162, V164, V165 and V167 amended; 18 falsify anchors moved by V167,
  V168 and earlier re-anchored. V153 (a lost device under load) and V167 (its date written in) made
  robust. 127 suites, 6144 checks, 0 failures.

V166d, **Properties' width by one press** (inside Phase 166, built on V167; the version stays V166).
- V166b's "Not done": Properties' edge had only the drag and the minimise. A button in its header,
  beside the minimise, widens it a step at a time -- 240, 320, 400, 480, 560 within what the screen
  allows, then back to 240 -- and says where the next press goes: WCAG 2.2's single-pointer way. It
  is hidden where Properties is a drawer or a sheet, and while it is minimised.
- **The drawing keeps 320 px** beside the left panel at its narrowest, whatever the left panel does
  (it gives way to Properties, never below 242). The drag, End and a width kept from a wider screen
  stop there too.
- **The edge** follows W3C's window splitter: a focusable separator named Properties; Left widens it
  (the splitter moves the way the arrow points), Home, End, Enter to minimise. A finger drags it now:
  it took the mouse alone.
- **Found:** the code docked Properties wherever the window was wider than 900 px and the stylesheet
  only over 1024 by 500, so between them its arrow shrank a drawer or a phone's sheet to a 42 px strip;
  the code now reads the stylesheet's own query. Properties could leave the drawing under 320 px on a
  window narrower than 1176 px. The shell's audit had never reached Properties; it now reaches its
  header and edge.
- **Checked** in 50 checks on a computer, a tablet either way and a phone either way, and at eleven
  sizes either side of 1024 and 500 px. 51 falsify variants, all caught. V147's and V166b's falsify
  scripts re-anchored; V166b's suite now waits for the left panel's easing to settle.

Phase 167 (V167), **the standards registry**.
- The owner: "building a system based on the industry standards (but flexible enough when the
  standards changed)", any country, with fallbacks, overrides with a reason, new editions with app
  versions and as files. The owner's answers (2026-10-18): a method outside its place still runs and
  says so; only the analyses' assumptions overridable now; the US catalogue listed; packs shown by
  their SHA-256 and publisher first, unsigned.
- **Every standard is a record:** 32 topics (PTAL, the walking speed and distances, LEED ND, FHWA's
  classes, CRTN, WHO's air and road noise guidelines, the stress methods, FEMA's zones, IBC's occupant
  loads, ASCE 7's combinations, and the app's own assumptions; 14 US codes in a catalogue), each
  edition dated, placed, cited to its section with its level (21 read at the source, 7 secondary, 4
  the app's, 3 not read and never applied). V105 to V166's constants are gone; every sentence that
  states a value builds it from the record.
- **In force here:** the address search gives the site's country, region, district and city; the
  most specific edition adopted there on the project's date applies; elsewhere a method says
  "applied outside its place". An edition can be chosen; a value overridden with a reason.
- **What a result keeps:** each run and the data fetched once keep the standards and values they
  were worked out with; a row or finding says Out of date and why; the findings are worked out again
  at once from the data kept.
- **Packs** add editions as files, their differences, SHA-256 and publisher shown before Apply.
- **Properties > Site > Standards** (`STANDARDS`, `CODES`), on a phone in its sheet.
- **Checked** in 195 checks against a Python reference of every record and rule; 123 falsify
  variants, all caught. Found while building: the compass rings stamped under the wrong name; numbers
  worked out at fetch said at today's values; findings fixed until Analyze ran again; typed fields
  lost on a redraw; seven standards' numbers left in sentences (among them WHO's 53 dB, now a record);
  a level overstated; two older suites' rules (V114's dead CSS, V141's tab heights) met by the app.
  V62, V73, V132, V141, V161 and V166b amended. Full regression 125 suites, 5999 checks, 0 failures.

V166c, **the analytical member keeps only what is read** (inside Phase 166; the version stays V166).
- V166b's follow-up. `falsify_phase125.py`'s `column_axes_swapped` swapped a member's `hy` and `hz`
  and was not caught: nothing reads them.
- **The audit first.** They were never on the element: `bimAnalyticalModel` derives a member from
  each column and beam on every solve, and that member is never stored (not in `bimCarryBim`, the
  project's JSON, the history, IFC or Properties). Of its seventeen fields, thirteen are read; `hy`,
  `hz`, `p2` and `material` are not, and were not in V125's own build either. In V125 the locals
  `hy` and `hz` fed the section; since V126 the section is the profile's.
- **Patch 166g** writes the thirteen and drops the two locals. Nothing a user sees changes; the
  guide, the release notes and BIM_APP_VERSION stay as they are.
- **Checked:** V125 50 of 50 and V126 61 of 61, their falsify scripts 35 of 35 each; every literal
  anchor of the 84 falsify scripts unmoved; a frame saved by V166b's Save opens in V166c with the
  same members, model and solve, and a file whose members carry `hy` and `hz` opens and analyses as
  the plain one. No new suite: a removal of what nothing reads cannot be seen in behaviour.
- **Full regression** 124 suites, 5801 checks, 0 failures. V166b recorded 5804; its own build gives
  5801 here too, every suite the same count, so the three are not this phase's.

V166b, **the panels** (inside Phase 166; the version stays V166).
- The owner: "make sure to fix the right panel also since i still see the analysis tab on it (looks
  like form the old design). left panel needs to be dragable like the right panel also."
- **Properties has three tabs** with nothing selected: Project, Site, View. The Analysis tab was
  Analyze's settings left behind when Analyze moved to the left. Frame analysis's row in Analyze
  now holds its combination, self-weight, display and deflected shape, its results, and the
  level's floor loads. Areas by usage's row lists the areas usage by usage. The usages are on
  Project.
- **The left panel's edge** is dragged by a mouse, a pen or a finger, from 242 to 560 px. The drawing
  keeps 320 px beside Properties. The width is kept in this browser, and a double click puts it
  back. It follows W3C's window splitter: a focusable separator, the arrows, Home, End, and Enter
  to shut the panel.
- **A button beside the collapse** widens the panel a step at a time and from the widest back to
  242. That is the single-pointer way WCAG 2.2's 2.5.7 asks for. The light theme's collapse, white
  on white since the shell was built, is grey now.
- **Checked** in 68 checks (the edge by mouse, by touch on a tablet on its side, and by pointer
  events; its clamps; 1280 px beside a wide Properties; the keys; the drawers on an upright tablet
  and a phone). 54 falsify variants, all caught. Five older suites amended. Falsification found two
  pieces of dead code, now removed, and one empty check in V141's suite, now made to test.

Phase 166 (V166), **site analysis in the model III: movement**.
- The third of the four phases the owner's one button grows by. The owner's answers to the research:
  Transitous not used ("do what is best": its terms would open the code and rule out selling the
  app), no timetable files ("use what's available online free"), no class set by hand.
- **Analyze site**'s access step asks the same free Overpass request for the crossings' controls,
  the doors, the garage entrances and the car parks, and keeps every street within 800 m with the
  tags movement reads, so the layers run again offline.
- Six more layers, each live and editable: the street hierarchy by class; cycling stress (each
  street's level of traffic stress by the 2012 criteria and why, the uncontrolled crossings of main
  streets by the 2016 table, the site's low-stress reach; off at first); transit (the 8- and
  12-minute catchments, the routes, the stops with their lines, PTAL by TfL's method where
  OpenStreetMap maps the headways); walk times (off at first); the way to each daily need; vehicle
  access (an arrow where a driveway enters the lot, or a provisional entry from its lowest street;
  doors, car parks, garage entrances, parking by side). Colours for the dark plan and a light map.
- Transit's finding gives PTAL; Cycling and Vehicle access and parking are new findings.
- **Checked** in 98 checks against the methods worked out again in Python (the 2012 stress criteria
  case by case, the 2016 table at every junction, the low-stress reach by two Dijkstras, PTAL by TfL's
  method), on V161's street grid with a case of each rule added; 117 falsify variants, all caught; six
  older suites amended, and two more made to measure what they claim (V155's table growing past a
  chunk that is not rebuilt; V159's second press, a race under load).

Phase 165 (V165), **site analysis in the model II: land and water**.
- The second of the four phases the owner's one button grows by ("button then the analysis run ...
  then put that under analysis layers, built straight in the model").
- **Analyze site** now fetches the ground every 5 m for 150 m around the site (the free AWS
  Terrain Tiles, kept with the project in metres above sea level) and, for a US site, FEMA's flood
  zones, beside the context and the climate. The project's own surface is read instead where it
  covers the site.
- Six more layers, each live and editable as V164's: contours coloured by height, slope in five
  classes (15% and 25% the decision points), aspect read for warmth, water flow (flow lines by
  Strahler order, the divides between the large catchments, the land draining onto the site and
  where its water leaves), ponds, and FEMA's zones with their base flood elevations. Three findings
  follow: the site's slope, its drainage, its flood zone (a red flag in the floodway).
- An area -- a slope class, a pond, a flood zone -- is selected by clicking inside it, after the
  model and the lines and words over it.
- Cleaned up on the owner's word: flood zones labelled apart, not stacked by the site; a short
  view's key keeps the analyses turned on last; the diagrams' words keep clear of the north arrow,
  the view cube and the key.
- **Checked** in 111 checks against every method worked out again in Python (Horn, marching
  squares, Priority-Flood with D8, Strahler, the catchments, the divides, the ponds, FEMA's
  classes), on a made-up ground served as Terrarium tiles and a FEMA answer, with FEMA down, a site
  outside the US, the context's terrain and a survey of the project's own; 82 falsify variants,
  all caught; four older suites amended. V148's falsify script was re-anchored, and its suite
  closes a gap left since V158: a layer dragged onto the Analysis heading is refused.

Phase 164 (V164), **site analysis in the model, from one button**.
- The owner: "all i want is button then the analysis run ... then put that under analysis layers,
  built straight in the model that i can interact with", "a live analysis that is editable", and
  the checklist removed entirely.
- **Analyze site** needs only the site's place (or an address): it fetches the context, the
  access, the climate with the time zone and the zoning, lists each step as it arrives or fails,
  and draws six analyses on Layers > Site analysis -- compass and distance, sun paths, shadows,
  winds, views, noise. One undo step.
- Each element is the analysis's and yours: moved, turned, restyled or relabelled it is kept
  through a re-run; deleted it stays deleted; Reset gives it back. Properties says what it shows,
  how, and from where. The stages, Define, typed findings, photographs, pins and checklists are gone.
- **Checked** in 171 checks against the standards and geometry worked out again in Python (CRTN,
  ISO 9613-2, the sight lines, the wind binned again, the sun's declination), with every service
  answered by a fixture and each one broken in turn, and a project from before V164 opened; 69
  falsify variants, all caught; six older suites amended.

Phase 163 (V163), **SketchUp files open as the app's own objects**.
- The owner asked for openskp's code ("they opensource sketchup like app ... make it work in our
  app") and chose Open .skp files. Its reader goes in as written, compiled to ES5 syntax by a
  pinned, reproducible build, its licence and its two packages' in the page.
- A SketchUp file opens where it was drawn: a locked solid for each placement and material, every
  face once; the tags as sub-layers in their colours, off where SketchUp had them off; glass on a
  see-through sub-layer; named components as blocks in Assets. One undo step.
- **Checked** in 115 checks against a file written by openskp's own writer from geometry the
  test knows (bounds, areas, a nested and a mirrored placement), and 54 falsify variants, all
  caught; by hand on openskp's samples, SketchUp 2017 to 2025, a Portuguese file among them.

Phase 162 (V162), **one Analyze, and the boards as pages of the set**.
- The owner: the analyses and the site analysis "should be just one", and the boards belong "on
  the presentation layer not its own thing". They chose Analyze by the ten categories, and boards
  as pages in the set.
- Analyze is one list: the stages and Define, the ten categories each holding its data, analyses
  and findings, then Model. One search: a category your words name shows whole, otherwise only
  its matching analyses.
- Climate and risk, Zoning and yield, and Access and people are pages in Presentation beside the
  sheets: a thumbnail, the main view with the panels beside it, Present, Print set on A3
  landscape, + Board, dragged among the sheets. Analyze fetches the data and links to them.
- **Checked** in 109 checks, with 60 falsify variants, all caught; eight older suites amended.

Phase 161 (V161), **access and people: walk times, transit, the frontage, connectivity, the census, and the board**.
- From free sources, no key: OpenStreetMap through Overpass (the walking network, the places of
  daily need, parks, stops and their routes) and the US Census (TIGERweb, the ACS 5-year).
- Walk times from the lot along the streets, drawn as Network Analyst draws service areas; daily
  needs in seven kinds; the stops with their lines; the streets the lot fronts; connectivity as
  LEED ND counts it; the tract against its county and state, with every margin of error.
- The Access and people board (ten indicators, eight figures), eight findings, and a Walk times
  layer on the plan.
- **Checked** in 152 checks against an independent working (a half-metre net, heapq,
  numpy, the Census formulas written out again), with a reference that breaks each walking rule
  to show it matters, and 64 falsify variants, all caught.

Phase 160 (V160), **zoning, the envelope by side, the yield, and the board**.
- The owner asked, mid-phase, whether this matches Giraffe's zoning analysis. On the core it does;
  the one gap in the envelope (a profile for every side, not the front only) was closed before
  shipping. Generated massing and costs are their own later phases.
- The zoning record, by hand or from council layers (MapPLUTO, FSR and height layers). Each kind of
  side has a rule (a setback, steps, an angular plane). The envelope is worked out exactly and
  built as a closed solid of whole faces. Then the yield, and the design checked against it.
- The Zoning and yield board: the permit-style zoning analysis table, true-scale sections after
  ZD1, the rules by side, the plan, plates and yield.
- **Checked** in 132 checks against independent working (rectangles by formula, an L-shaped and a
  U-shaped lot by hand, the mesh as a closed surface), and 42 falsify variants, all caught.

Phase 159 (V159), **climate and risk, and the board**.
- The owner asked for research on how professionals present it, and for a really professional
  result. The board follows CBE Clima, Ladybug, Weather Spark, ArcGIS Dashboards and data-journalism
  practice: indicators with references, figures titled with their findings, every number sourced
  and tabled.
- Ten years of ERA5 climate, a year of hours, CAMS PM2.5 and USGS earthquakes, free, worked out in
  the app and kept with the project; nine findings join the Site analysis.
- Site analysis now lives inside Analyze, as the owner asked.
- **Checked** in 89 checks against an independent recomputation, and 29 falsify variants.

Phase 158 (V158), **the site analysis workspace and its standard**.
- The owner: "i want to standardize the whole process." A Site tab runs every site analysis the
  same way: the stages, the ten categories, checklists for the desk and the site.
- Every finding names its source, date and confidence, and is classed (fact, opportunity,
  constraint, red flag) and weighed; red flags come first; findings are pinned on the plan, with
  photographs.
- Fill from the model turns what the app already knows into findings with their sources.
- Analysis and Data are group rows in the Layers tree, as Context is, each with one eye for all
  it holds.
- **Checked** in 92 checks and 34 falsify variants.

Phase 157 (V157), **the whole surroundings, in 3D**.
- The owner: "the trees and roads and tunnels, bridges railway and airports. currently we only
  have buildings." From the same free Overpass API, the context now brings railways, airports,
  power lines and land use too, each on its own layer under Context.
- Every road, railway, runway and taxiway has a surface of its width; a road is coloured by its
  use. Bridges stand on piers at their deck; tunnels are their line only. Trees have trunks and
  crowns; tree rows are planted. On the terrain, everything follows the ground.
- **Checked** in 121 checks and 25 falsify variants.

Phase 156 (V156), **the frame's upkeep and picking**.
- The owner's BENCHMARK (their computer): 5,000 elements 3.1 ms a frame with WebGPU, 4.1 with WebGL;
  20,000, 9.3 and 10.5. Both far inside the 16.7 ms of 60 fps; WebGPU 25% and 11% quicker.
- At 20,000 the shared JavaScript upkeep is most of the frame: cut down (the search for removed
  objects only when one is gone; colours by type once a frame).
- A click on a large model picked by a GPU id pass: what is drawn there, frontmost by depth.
- **Checked** in 17 checks and 10 falsify variants.

Phase 155 (V155), **culling and BENCHMARK**.
- Chunks by 64 m cells of the ground; a chunk wholly out of view is not drawn, in either engine,
  with the same picture. Up close on 20,000 elements, 15 of 16 chunks are left out.
- WebGPU records a bundle per chunk and pass, kept: the view sweeping the model records nothing.
- BENCHMARK times 5,000 and 20,000 elements with WebGPU and WebGL on the device it runs on, and
  puts the model back.
- **Checked** in 24 checks and 15 falsify variants.

Phase 154 (V154), **the map and terrain in WebGPU; outlines that hold**.
- The basemap and a terrain surface with the map draped on it drawn with WebGPU, each tile a
  texture with mipmaps made on the GPU; a site project now stays on WebGPU.
- Outlines pulled toward the eye by 0.02% of their distance in all three shaders: no more depth
  tie with their face, no flicker, and the two engines agree.
- **Checked** in 24 checks and 18 falsify variants.

Phase 153 (V153), **the WebGPU engine, WebGL kept**.
- WebGPU draws the model where the browser has it, from V152's description; every draw recorded
  once in a render bundle and replayed with only the camera sent.
- WebGL draws while it starts, without it, after a lost device or a failed frame, by choice
  (GRAPHICS), and for the map and terrain in 3D; Statistics names the engine.
- Checked against WebGL pixel by pixel, offscreen (a headless browser cannot present WebGPU).
- **Checked** in 38 checks and 23 falsify variants.

Phase 152 (V152), **the 3D scene in GPU-friendly batches**.
- Objects merged into chunks; each object's offset, transparency, colour and selection in one
  table on the GPU, only changed rows sent; the camera alone rebuilds and sends nothing.
- 5,000 elements: 1 draw call instead of 5,000, a frame about twice as fast in software; 20,000:
  4 instead of 20,000, about three times. The same pixels as before in every case checked.
- **Checked** in 39 checks and 19 falsify variants.

Phase 151 (V151), **branches and merge (the Hub's H2)**.
- Design options as branches: New Branch, switch (refused over changes not committed), each
  branch's own line of versions, Compare's numbers side by side, Delete asked once.
- Merge In, three ways against the version both share: one side's change taken, both sides'
  fields put together, the same field both ways or a change against a delete a conflict, shown
  side by side, kept or taken; Finish Merge makes a version with two parents.
- On a phone and a tablet the History commands open the Properties sheet; the tab strip is no
  longer see-through as the panel scrolls.
- **Checked** in 56 checks and 37 falsify variants.

Phase 150 (V150), **a tool palette for a phone and a tablet**.
- Select, Pan, Line, Rectangle, Circle, Wall, Door, Window, Dimension, Delete and All tools in a
  frosted capsule; the tool in use in blue; dragged by its grip, docked upright at an edge or flat,
  folded to one round button, kept where it was left. The dock gives way to it on touch layouts.
- **Checked** in 36 checks and 23 falsify variants.

Phase 149 (V149), **the shell on a phone and a tablet**.
- A phone upright: a labelled tab bar along the bottom with More for the rail's tools; the left
  panel a drawer over a full-width drawing, shut at the start, shut by its tab, a tap beside it
  or Esc. A tablet upright or a phone on its side: the rail and the same drawer. A computer and a
  tablet on its side: unchanged. The layout follows the screen as it turns.
- Safe areas (notch, home bar) kept clear; messages above the bar; pinch and pan checked again.
- Typing on a phone: every field 16 px on a touch screen, so iOS does not zoom in; the keyboard
  lifts Properties and the drawer, the field tapped in view; Find keeps the address typed.
- **Checked** in 74 checks on five screens, and 39 falsify variants.

Phase 148 (V148), **Analyze, redesigned; results as layers**.
- Analyze is a list in four groups (Model, Site and terrain, Structure, Environment): one line a
  row, opened in place to the rest; a search that matches the starts of words.
- **Add as layer**: sun hours and rain kept as run (saved, comparable, out of date when the model
  moves, Update on their own date); slope, elevation, aspect and cut and fill following their
  surface. Layers has Analysis and Data sections: eye, opacity, legend, rename, reorder, remove.
- Sized for a finger on a phone and a tablet; the Project Browser's tree no longer covers the
  other tabs on a phone.
- **Checked** in 114 checks measured in the browser, and 57 falsify variants.

Phase 147 (V147), **the right panel, redesigned**.
- One set of tokens for dark and light; sentence-case headers on a hairline; one row grid that
  stays inside the padding; one input and one button style; the element's name at 13 px.
- Resizable from its left edge (240-560 px, remembered, double click resets) and minimisable to a
  strip; long lists end in Show all.
- On a phone a bottom sheet (62%, a grab bar to 92%); on a tablet a 340 px drawer; 36 px targets
  on any touch screen.
- **Checked** in 24 checks measured in the browser, and 19 falsify variants.

Phase 146 (V146), **history by element** (the Hub's H1).
- **COMMIT** keeps the model as a version; each element (every object, and each project part)
  stored once by a 128-bit hash of its canonical JSON, so a version adds only what changed.
- **HISTORY**: changes since the latest version, field by field ("moved by 1, 0, 2", "Level 1
  added"); each version's changes; Restore (undoable, the history never rewritten); an element's
  own history. Saved with the project.
- **Checked** in 42 checks (the hash recomputed in Python) and 28 falsify variants.

Phase 145 (V145), **grading**.
- **GRADE** runs each pad's cut and fill slopes out to the ground -- square to its edges, fanning
  round outside corners, meeting in valleys at inside ones -- into a proposed surface, updated in
  place and out of date when a pad or the ground changes.
- **CUTFILL** is exact between any two surfaces (overlapping triangles clipped, plane differences
  integrated); **CUTFILLMAP**, **SPOTELEV**, **SLOPEARROWS**; a Grading card in Analyze.
- **Checked** in 62 checks against closed forms and a 5 cm integral of the defining surface, and
  38 falsify variants.

Phase 144 (V144), **terrain: breaklines, boundaries, analysis, LandXML**.
- **Breaklines** from polylines (BREAKLINE) or the survey's BL/BRK codes, forced into the
  triangles; crossing lines meet at a shared vertex. **A boundary** trims the surface
  (TERRAINBOUNDARY); points outside are left out and counted, not failed.
- **Slope, elevation and aspect** bands in plan, with a legend and the area of each (SLOPEMAP,
  ELEVATIONMAP, ASPECTMAP; Properties and the Analyze tab).
- **LandXML 1.2** out in the survey's own coordinates and units, with breaklines and boundary;
  in with the file's own triangles (LANDXMLOUT, LANDXMLIN, IMPORTCAD).
- **Checked** in 83 checks against independent calculations, and 36 falsify variants.

Phase 143 (V143), **Simulation**.
- **Sun hours** on the ground through a day (SUNHOURS), **clear-sky solar** on every face through a
  year with shading (SOLAR, shown by Colour By), **rain on terrain**: ponds, their volume, and flow
  lines (RAINFLOW). In the Analyze tab's Simulation section.
- **Checked** in 43 checks, each against an independent Python calculation, and 24 falsify variants.

Phase 142 (V142), **the user guide, and versions**.
- **A guide on the site** (`/docs/`): nine pages written for this app, a command reference built
  from the app's own catalogue, release notes for V87 to V142, and a versions page.
- **Every older build kept** at `/v/<version>/` (55 of them), from the builds kept in `Phase/`.
- **In the app:** the version in Properties > Project > Statistics; DOCS, RELEASENOTES; F1 in the
  command search opens the command's entry.
- **Checked** in 31 checks (the guide is held to the build) and 12 falsify variants.

Phase 141 (V141), **a shorter right panel, and an Analyze tab**.
- **Properties' tabs** with nothing selected: Project | Site | View | Analysis; the site's place and
  sun in a Location group; commands turn to their group's tab; the tab is remembered.
- **Analyze**, on the rail below Assets: seven cards, each saying what it shows, to run it or open
  its settings. ANALYSES.
- **Checked** in 49 checks and 21 falsify variants; ten older suites amended for the tabs.

Phase 140 (V140), **LOD-B: LOD2 roofs from OSM's tags**.
- **Roofs made of planes, never smoothed:** hipped by the straight skeleton; gabled, half-hipped,
  gambrel, mansard and skillion as the lower envelope of planes; pyramidal to an apex; flat. Walls
  rise to the roof's edge: one closed solid, LOD2.0.
- **From the tags:** roof:height, roof:levels, roof:angle (else 30 degrees), roof:direction,
  roof:orientation; curved and unknown shapes kept as blocks, with the reason.
- **Checked** against hand-worked volumes in 55 checks, and 32 falsify variants.

Phase 139 (V139), **LOD-A: building parts, labelled LODs, CityJSON**.
- **LOD1.3 from OSM's building parts:** an outline with parts is drawn as its parts, each from its
  base to its top, standing on its building's ground; whole buildings stay LOD1.2.
- **Every building says its LOD** and how it was made, with a **solid check** by val3dity's rules
  (LODCHECK).
- **CityJSON 2.0 out and in:** in the site's UTM zone, Building and BuildingPart, typed surfaces,
  OSM's credit; read back to the millimetre; other grids placed by their centre and named.
  CITYJSONOUT, CITYJSONIN.
- **Checked** in 116 checks (cjval validates the export) and 62 falsify variants.

Phase 138 (V138), **verify the survey**.
- **A Survey Check on every surface:** lines skipped, duplicates, the surface through every point,
  bust shots, check shots' RMSE, control points, and the public terrain (offset, feet read as
  metres), with a verdict and a report to export. SURVEYCHECK.
- **Verified every time:** surveys in `tests/data/surveys/` with a sidecar are held to it on every
  build; `tools/verify_survey.py` checks any file headless. See `tests/data/surveys/README.md`.
- **Checked** in 57 checks and 33 falsify variants.

Phase 137 (V137), **the map on 3D terrain**.
- **Terrain in 3D:** a surface (the one CONTEXT brings, or a survey) drawn shaded in 3D views, the
  basemap draped over it tile by tile, lined up with the flat map around it.
- **Buildings on the ground:** context buildings stand on the lowest ground under their footprint
  (Site Context: Buildings on the terrain, on by default).
- **Checked** in 28 checks and 23 falsify variants.

Phase 136 (V136), **colour by property**.
- **The model coloured by** usage, level, type, layer, material, height or any property (OSM tags,
  imported attributes), in 3D and 2D, with a legend of each colour and its count. Kept with the
  project; one undo step. COLOURBY.
- **A data layer coloured by** one of its attributes, at an opacity.
- **Checked** in 56 checks and 38 falsify variants.

Phase 135 (V135), **find open data**.
- **238 US open-data portals** (federal, state, city and county) from GeoLibre (MIT), searched from
  the Data Layers group: ArcGIS Hub through ArcGIS Online's search, Socrata through its Discovery
  API. The portal is guessed from the site's address.
- **A result becomes a data layer:** a layer, a service's layers picked one by one, a GeoJSON item,
  or a Socrata dataset asked for the site's box only.
- **FINDDATA** opens it. Checked in 77 checks and 51 falsify variants.

Phase 134 (V134), **data layers**, and V134d.
- **Data layers.** Parcels, zoning and flood zones from any ArcGIS REST layer, WFS or GeoJSON file,
  with presets for FEMA's flood zones and Philadelphia's parcels and zoning. They are read for the
  site's area and drawn on the plan.
- **Click to read.** A click reads a feature's attributes, and a parcel becomes a property line in
  one step.
- **Kept with the project.** Features are saved with the project, outside the undo snapshots.
- **V134d (the owner's "i cant get any context").** CONTEXT asks Overpass with a plain GET and
  tries its public mirrors when overpass-api.de refuses.
- **Checked** in 72 checks and 32 falsify variants.

V133d and V133e, from the owner's first real use.
- **The street map** is Esri's World Street Map (V133f). OSM's own servers answer a page opened as
  a file with "Access blocked" tiles, and CARTO's with "API KEY REQUIRED".
- **The satellite's zoom** counts screen density, and every tile is mipmapped.
- **Zoom** goes from 0.5 m to 200 km, about the cursor, as in AutoCAD and Revit. The far plane
  follows the view.
- **Checked** in 21 checks at device scale 2, and 11 falsify variants.

Phase 133 (V133), **site context in one click**.
- **One press** (CONTEXT, or Get Context in Properties) brings the buildings, roads, water, green
  and trees around the site from OpenStreetMap (Overpass), and the ground from AWS Terrain Tiles.
  The area is 150 m by default, around the property lines or model 0,0.
- **Buildings** are extruded to their height tag, levels × 3 m, or an assumed 6 m (said).
  Multipolygons are joined; a courtyard is filled and counted.
- **The terrain** becomes a V108 surface sampled from the Terrarium tiles. Its datum is kept on the
  site, or is the survey base's, and its credit names the tiles' own sources.
- **The objects** are pinned, on Context sub-layers, each with its source, credit, OSM id and tags.
  A fresh fetch replaces only what it brings, in one undo step. Each source's failure is named.
- **Checked** in 102 checks and 49 falsify variants. A screenshot found the new surface left
  selected; falsification found a dead current-layer restore.

Phase 132 (V132), **the map**, "just like how giraffe do", free sources only.
- **Placed on the earth:** the site's latitude and longitude are model 0,0 and true north turns
  the model; metres become degrees on the WGS84 ellipsoid (checked against a Vincenty geodesic).
- **The basemap:** OpenStreetMap's street map, Esri's imagery, or any `{z}/{x}/{y}` tile URL with
  its own credit, under the plan and the 3D ground, in WebGL and on the 2D canvas. Off until
  turned on, so nothing is asked of the network until then; never on paper.
- **Tiles:** zoom from metres per pixel, at most 80 a view, 12 in flight, nearest first, a parent
  while one loads, about 400 kept. A server that fails, or does not allow browser access, is named
  in the credit line.
- **The address:** Find (Nominatim, one request a press, a second a second) puts the site there.
- **Site data:** GeoJSON and KML in, as sketches and points with their properties on a Site data
  layer (a projected file refused with the reason); the plan out as GeoJSON in longitude and
  latitude, a mass as its footprint.
- **Commands:** MAP, FINDADDRESS, GEOIMPORT, GEOEXPORT, on the ribbon and in the search.
- **Checked** in 157 checks and 49 falsify variants. A routed response cannot fail CORS (the
  harness answers it), so the suite starts a real local server that sends no CORS header.

Phase 131 (V131), **usages and live areas**, the first of Giraffe's ideas.
- **The library:** a usage (Residential, Office, Retail, Hotel, Parking, or your own) carries a
  colour, GBA→GFA and GFA→NSA ratios, a floor-to-floor height, parameters and formulas. It is kept
  with the project's types.
- **Measuring:**
  - a mass is stacked into floors and each floor sliced at mid-height;
  - a floor slab is one floor of gross;
  - a room is net, measured.
- **Formulas:** `units = floor(NSA / unitSize)`, read by our own evaluator, with every mistake said
  in words.
- **In Properties:** the Usage page (for a whole selection at once), the project's Areas by Usage,
  and the usage editor. An Areas by Usage schedule, and USAGE and USAGES.
- **Checked** in 56 checks and 32 falsify variants. Falsification found two undo checks that passed
  without their undo step.

Phase 130 (V130), **every tool in one panel, and a dock of the few used
most**, the owner's request ("this tool bar is very crowded ... only show the keys one").
- **The panel:** Tools and shortcuts lists every ribbon tool, grouped by tab, then every key. It has:
  - one search;
  - All / Tools / Keys filters;
  - sorting by group, by name, or by most used;
  - an On the dock list, and a pin on each tool.

  A row runs its tool.
- **The dock:** one row, about 50 px tall against V129's 143. It holds the discipline, the tools
  pinned for it (the most used by default, twelve at most), All tools (`?`) and the search.
- **Checked** in 59 checks and 21 falsify variants. Sixteen older suites were amended, because their
  tools moved from the dock's More menus into the panel. V129's falsify retired three variants and
  re-anchored three.

Phase 129 (V129), **the shortcuts panel and a labelled dock**, the owner's request, built to a
mockup the owner approved.
- **The panel:** `?` or SHORTCUTS opens it centred over the drawing, with a search, categories
  with counts, and the keys in a right-hand column beside the command to type. Typing points (x,y,
  d<a) is its own page.
- **The dock:**
  - every tool and every group is named, and the overflow says More;
  - search is a labelled pill;
  - tooltips show after a short pause, or at once on keyboard focus, with the name, keys, what to
    type, what it does and where it lives;
  - Appearance can switch to icons only.
- **Checked** in 62 checks and 34 falsify variants. The first labelled dock was 53 px taller and
  broke four suites' geometry. It was made compact (143 px against 119), and falsification caught
  a panel whose every click counted as a category click.

Phase 128 (V128), **one command search**, the owner's request.
- **One search.** Ctrl+K, the dock's magnifier, and typing a letter on the drawing (AutoCAD's
  type-anywhere) all open the same search, which covers every command and every ribbon tool.
- **Rows** show what each command does, where it sits on the ribbon, its alias and its keys, with
  the matched letters marked.
- **Matching:** synonyms (ROUND → FILLET), abbreviations (PLNE), keyboard chords (Ctrl+Z → UNDO),
  and a typo when nothing else matches. Results are ordered by match, then by use, and an empty
  search starts with the recently used.
- **Shortcuts:** `?` searches the keyboard shortcuts, and so does the shortcut sheet's new search
  box.
- **Teaching:** every ribbon tooltip names the command to type.
- **Checked** in 50 checks and 38 falsify variants. Falsification found two fixtures that matched
  by more than the rule under test.

Phase 127 (V127), **alignments and profiles**, Track B item 3.
- **ALIGNMENT** turns an open polyline into a route, in its place. Each PI gets a circular curve,
  and curves that would overlap are refused.
- **Stations** are ticked every 20 m and labelled every 100 m, and every PC and PT is marked.
  STATION reads the station and offset of any clicked point, exactly on the arcs.
- **The profile** has PVIs and AASHTO parabolic vertical curves, with K and the high or low point.
  It is set in Properties next to the Alignment page. PROFILEVIEW draws it in model space over the
  ground sampled from a V108 surface.
- **Schedules and export:** Alignment and Profile schedules, and the route in DXF, SVG and on
  sheets.
- **Checked** against the textbook on a route turned off the axes. A fixture with room to spare
  hid the fitted radius until falsification caught it.

Phase 126 (V126), **the section-profile library**, Track B item 2. A column or
beam type may carry a profile -- rectangle, round, HSS, pipe, I (W and IPE) or channel -- and the
member is that section: its solid is the profile swept along it (a beam hung by its top with its web
upright, a column's section turned with it), its analysis takes the section's A, I and J (computed
exactly from its nominal dimensions, fillets stated as not modelled), and Properties' Structural page
shows them with the mass per metre. 28 sections ship: AISC W, C, HSS and pipe, EN IPE, and concrete
rounds, all Steel except the rounds. A stored project gains them once and keeps its own types. The
section is chosen in the Type list (now grouped by material), or dropped from a folded Sections group
in Assets; a profiled member's width is refused, and Edit Type locks it. Checked against the textbook
to 1e-12, the AISC manual within the fillets' share, A x L for every solid, and PL^3/3EI. Found: a
square section and a bounding box each hid a wrong rule from the checks; the falsify runner skipped
six variants with capitals in their names.

Phase 125 (V125), **the structural object model**, Track B item 1. The
analytical model is derived from the live columns and beams (lines at column centres and beam tops,
ends merged within 50 mm, a member split where another lands on it); supports at column bases
(Automatic, Fixed, Pinned, Free) and beam end connections (Rigid, Pinned); D and L loads -- self-
weight, line and point loads on beams, lateral loads at column tops -- and the ASCE 7 combinations;
a 3D direct stiffness solve (RCM-ordered band, Cholesky) that refuses an unstable frame by node and
direction. ANALYZE shows the analytical lines, a moment, axial or shear diagram labelled with each
member's peak and the deflected shape over the model; ANALYZEOFF hides it; a changed model shows no
result, only that it is out of date. Set in Properties -- the member's Structural page, the model's
Analysis page -- with SUPPORT and LOAD opening them, and one Analyze button: the owner asked mid-phase
for a clean, consistent interface after Rhino's, and nothing new was opened. Checked against closed
forms, a plane-frame solve written in the suite, and equilibrium. Found: a sampled peak missed the
real one between samples; a typed load value was lost when the panel re-rendered; four checks that
could not tell right from wrong (an axis-aligned member's turn is its own transpose).

Phase 124 (V124), **Assets**, the third panel of the owner's stack: "blocks
templates premade for easy drag and drop into the project", a library that "can be built upon ... when
I go online and collect items, obj, or import models". The Assets tab is the library: a search, Import,
Block, Model and Template; models (a starter set of nine at real sizes, and the user's), blocks and
templates as tiles with thumbnails; annotation, materials, wall types and patterns after them. Drag a
tile onto the drawing and it lands at that point on the active level, snapped as a click is; a
material, wall type or pattern goes on the object it is dropped on; a click places at the centre of
the view. An imported OBJ or STL asks its unit and up axis and shows the size it would come in at. A
block is the selection's own records -- a wall stays a wall with its type -- inserted on the active
level at its elevation, its members' links pointing at each other's copies; a template opens a new
project tab. BLOCK, INSERT and ASSETS on the command line. Found: a block's room did not follow its
wall; a copy made by Ctrl+D, the gizmo or an array kept the ORIGINAL's links, so a copied hatch
re-traced onto the original when the original's sketch was edited (since V99) -- one relink rule for
every copy path now; a real click was eaten after a drop; Escape did not end a drag once anything was
selected (V83's lesson again).

Phase 123 (V123), **direct manipulation**, taken ahead of Assets on the
owner's word: "geometry manipulation for objects, shapes and assetts ... quite limited for my push,
pull, rotate ... Look into Autodesk but also Rhinoceros by McNeel on how they do it." Researched
against Rhino's gumball, AutoCAD's PRESSPULL, Revit's drag controls and temporary dimensions,
SketchUp's Push/Pull and Fusion's Press Pull (`claude/research-direct-manipulation.md`). A face is
taken by a double-click, Ctrl+Shift+click or PRESSPULL, stepped with Tab, and pushed or pulled along
its normal by hand -- stopping on other geometry, a level, the grid -- or by a number; what it means is
the object's rule: a box's Height, a cylinder's Radius, a wall's top and ends (the type kept, the
openings following), a column's top, a solid's flat faces, a closed sketch pulled into a solid. A
click on any gizmo handle asks for its value, in the project's unit. Dragging an object by its body is
the gizmo's move. Found: a typed length was metres in every project (500 in a millimetre project
moved half a kilometre); a wall lost its type through eleven rebuild and copy paths; a copy of a moved
object was made where the original had been; a turned floor kept its old outline; the body drag was
not an undo step (Ctrl+Z deleted the box); a click on a handle added an empty undo step, Ctrl+click an
invisible copy; a box's size was shown nowhere, and its Base Offset read its middle.

Phase 122 (V122), **Presentation**, the second panel of the owner's stack:
"Need a presentation for doing presentation with clients. using layout spaces, with multi pages view
like a pdf viewer." A Presentation panel second on the rail -- the sheets as a PDF reader's thumbnail
column, in order, with Present, + Page and Print set; click to read, double-click to edit, drag or
Move up / down to reorder (one order: the tabs, pages, Present and the set follow it). The sheet
view's Pages display, every sheet in one scroll with page n of N, zoom and page keys. Present: full
screen, one page at a time, keys from one table, click, wheel and a bar; Esc back to where it
started. Print set: every page in one print job on its own paper size, for the client's PDF. Found:
the model's selection (and a half-drawn sketch) was drawn on every sheet; a schedule on a sheet never
drew (its decimals were called as a function); every sheet raster at 6 px/mm -- the PNG export, the
raster print -- drew its text at half size; and a sheet's raster ignored the Presentation appearance
its print used. A page is now the same page at any size, in the appearance it prints in.

Phase 121b (V121b), **the old canvas's saved data, cleared**: the owner's
answer to V120's question, "No i want to clear them up". Seven browser-storage entries the whiteboard
wrote (`obsidian-canvas-enhanced-v6`/`-v5`, `acadDrawingsV1`, `acadLayoutsV1`, `acadBlocksV1`,
`acadDockV1`, `canvas-grid`) are removed at start by exact name, never by pattern -- a page opened
from disk shares storage with every other page opened from disk -- and the app's own keys are
untouched. Found: the light interface went dark on every reload since V114, because the Appearance
menu still saved it under the whiteboard's `canvas-theme` and nothing read that back; the theme is
`acad3dTheme` now, restored at every start, with the old value carried over once.

Phase 121 (V121), **Layers**: the owner's "layers (this should combine with
model) ... manipulate a table like how autocad do like linetype, color, hide/show, layer, sub layer,
transparency". A Layers panel first on the rail -- the layer tree with the model inside it -- and
AutoCAD's Layer Properties Manager from LAYER / LA (listed since V86, it ran nothing), with the
meanings researched from AutoCAD's help: off is still taken by SELECT ALL, frozen by nothing, locked
is drawn faded and plotted, no-plot is drawn and not plotted, and a sub-layer is what its parents
leave it. Linework is drawn By Layer in acadiso linetypes and AutoCAD lineweights; everything takes
its layer's transparency. Every way of selecting asks the layers; the plan SVG, sheet SVG, sheet
paper and plan PDF/PNG are plots; the DXF writes and reads every layer's state and linetype. Found:
locking a layer hid its room tags everywhere; hidden layers stayed snap targets; turning a layer off
left its linework drawn; nine makers gave no layer, so walls followed whichever layer was current;
SELECT ALL took frozen and locked objects; exports drew every layer and the DXF wrote them all white
and on.

Phase 120 (V120), the canvas-era cleanup: the whiteboard's stylesheet, names and scaffolding out,
the CSS one stylesheet, the shell's ids its own; the dock's User Interface menu works again.

Phase 119 (V119), the owner's "quick clean up of this drop down" and Rayon's
clean rail. The view dropdown is gone, and the HUD names the active view in its place: "Level 0 - Floor
Plan", "3D View", "Section", a saved view's own name, a sheet's number and name. The left rail is icons
only, and the "File" tab is named for what it opens, the Project Browser.

The dropdown was the one readout that named the view. Moving the name into the HUD showed that the
engine's record of the active view was right only for views opened from the Project Browser. The status
bar's 3D / 2D, the > key, every drawing tool started in 3D, the ViewCube, the dock's view buttons,
sections, saving or deleting a view, and the status bar's level all changed the view without it, and
the Project Browser's mark and Properties had been wrong the same way since V84. Every one of them
records the view now, and the name follows what it names.

Also fixed in V119:
- "flat means plan" in six more places, one predicate now: LINE started in an elevation stayed there and
  refused both clicks; the north arrow, terrain, shadows and sun path were drawn in elevations;
- an invisible ViewCube: in the plan, 51 of 121 clicks in the empty top-right corner switched the view;
- Zoom extents on an empty plan swung the camera into 3D (from the Small list);
- a saved section view's Exit goes back to the view before it.

Lesson: a rule nothing checks is a convention. V84 wrote "every view opens through bimActivateView",
and it held for the one caller V84 fixed.

Phase 118 (V118), Properties keeps the focus through its own rebuild.
Every panel edit used to re-render the panel by replacing its elements. That dropped the focus to
the page, where the next key belongs to the model, so the second ArrowDown on the wall's Type
dropdown, or the second ArrowUp on its Height, moved the wall a metre.

Panels now render through one helper that brings the live panel into line with the new markup and
keeps every element that is still there. That covers Properties, the dock's Discipline dropdown, the
views list and the level rows.

Also fixed in V118:
- after any field edit, Properties re-renders from the model: a refused Type change on a pinned wall
  used to go on showing the refused type;
- an open dialog owns the keyboard, through one gate: the nudge keys moved the object behind a dialog,
  and Ctrl+Z undid the object a dialog was about to act on;
- V105's room-field workaround is gone, and a click from one field into another now lands.

Lesson: a falsification variant that cannot fail named the missing scenario, and it held a real
bug.

Phase 117 (V117), the rest of the 2D wire shell. Deleted:
- the whiteboard's click-to-select;
- its hidden Properties / Layers / Blocks dock and rail buttons;
- its wire marquee and its Delete listener;
- seven hooks and 76 CSS rules.

The prune is proven by a same-length control, because the byte shift alone moved two anti-aliased
pixels.

**The BIM engine's Delete key had been riding on the deleted listener.** It is the engine's own now,
behind the engine's key gates. That closed two leaks:
- Delete erased the selection of the project behind the Start page;
- Backspace erased the object behind an open dialog.

**A dropdown counts as a field now:** ArrowDown on the wall's Type dropdown used to move the wall a
metre. Lesson: before deleting a hook, grep for what assigns or wraps it, not only what calls it.

Phases 115 and 116 (V115, V116), the owner's "startup tab, and project side
by side ... model and paperspace (copying the autocad and revit layout)". **Projects side by side:**
AutoCAD's file tabs -- Start, one tab per open project with its own close button, and + -- each tab
its own model with its own undo history, stored one project per key with `acad3dV1` still the one on
screen; Open opens a file in a new tab instead of replacing the model; close is not delete. The Start
page had never been seen (z-index under the drawing area; V114's suite read a class), and the
quick-access bar's Save, Open, Undo, Redo and Plot had done nothing since V113c. **Model and layout
tabs:** Model, one tab per sheet and + at the left of the status bar, drawn from the sheets; every way
onto and off a sheet is a view now (seven paths were not); and model space through a viewport --
double-click in, drag to pan, wheel through standard scales 1:1 to 1:5000, Escape out -- with the pan
in the camera every output solves. Keys and tools no longer act on the model hidden behind a sheet.
An edit made in the autosave's 300 ms wait no longer dies with a reload. Harness lesson: a Playwright
init script that touches localStorage on `file://` cuts the page's storage off about half the time.

Phase 114 (V114), **the whiteboard's stylesheet, and what was left of its
document model.** 1,583 CSS rules, 16 selector lists, 22 keyframes and 5 style elements that could
never match anything, deleted by a patch that DERIVES the dead set from the file and asserts its
output re-analyses to nothing dead -- then proved invisible: every element's computed style, with
::before and ::after, and the screenshot, identical in twelve driven states. 204 KB. On the way the
state walk found what no suite had: the Start tab and + threw after V113c, because the "drawings"
were whiteboard wire sets -- a surface that had already been misleading before, since the BIM model
was never part of them. They are one honest project tab and a Start screen that offers only what
works. And nine shell toasts had been silently doing nothing since V113c; they go through the BIM
engine's one toast now. The V114 suite keeps an independent copy of the dead-CSS analysis as a
permanent guard.

Phase 105b (V105b), **area plans**. Gross floor area per level, measured to
the inside face of the exterior walls the way IBC 202 defines it, derived from the same wall
arrangement the room tool traces; net area from the rooms; efficiency; and occupant load taken per
IBC factor rather than per room. An Areas by Level schedule, and AREAPLAN drawing the gross ring on
the plan. What it found: **a room was measured to the wall CENTRELINES**, so the same plan drawn as
one closed wall and as four separate walls reported two different areas, and a level's net area
came out larger than its gross -- impossible, and the reason the bug finally surfaced. A room now
stops at the faces of the walls that bound it, from the same inset the gross ring uses; a floor or
a foundation slab still runs to the centrelines, because a slab does run under its walls.

Phase 112 (V112), the second half of "upgrade the thing and logic": **what a
gizmo drag understands.** Object snapping (the selection's own points land on other objects'
points, through the handle's own freedom, nearest first, marked and named SNAP); a typed distance,
angle or factor that finishes the gesture exactly while the gesture keeps deciding the direction;
Escape restoring everything mid-drag; Ctrl-drag leaving a copy behind; Shift as precision; and a
pivot the user can place with Alt so rotations and scales happen about a chosen point. Found on the
way: Backspace and Delete never reached the drafting workspace at all - two workspace-era key gates
claim them before the BIM engine's handler runs, the same class V94 fixed for letters.

Phase 111 (V111), on the owner's "still lacking, I want the full detail":
**the gizmo completed against the references** (Unity, 3ds Max, Blender, three.js, Revit).
Hover highlighting with the handle named in the read-out; rotation as four full rings - one per
axis plus the screen ring about the camera - with the near half drawn solid and picked first and
the far half faded, measured by depth; the swept angle filled as a sector with witness lines; and
3ds Max's even-scale triangle between the scale boxes. The vertical ring is still V78's, so a wall
turns exactly as before.

Phase 110 (V110), on the owner's references: **the transform gizmo,
reworked.** Plane squares between the arrows, a free-move centre square (plan plane in 2D, screen
plane in 3D), tilt arcs about X and Y, scale boxes on every axis (Shift for an even scale), all in
Revit's colours - X red east, Y green north, Z blue up, origin lines included. World / Local / View
alignment and Hide from a right-click menu on any handle, or the GIZMO command. Tilt and scale are
drawn only when the WHOLE selection can follow: generic solids in 3D, sketches in plan, building
elements never. Found on the way, and fixed as a class: the transform dispatcher applied world
transforms to local geometry, so anything that had been moved turned about the wrong point in
ROTATE, MIRROR, SCALE, polar ARRAY and the ring alike; a parametric Box could not be turned at all
(it now becomes a plain solid and says so); a mirrored mesh was inside out; MIRROR and ARRAY
straightened a sketch's arcs.

Phase 109 (V109), taken out of order on the owner's request: **the view
controls moved into the status bar.** Pan, orbit, the 2D/3D switch and Tech/Pres now sit beside
SNAP, ORTHO and GRID instead of in a pill floating over the drawing -- the same buttons, so every
handler, shortcut and selector still works; the pill, its CSS and every reference to it are gone.

Phase 108 (V108), site 3: **terrain.** SURVEY takes pasted survey points
(PNEZD, PENZD, NEZ or ENZ; metres, feet or US survey feet; a base point kept on the site; turned to
True North) and makes a TIN surface (Delaunay, derived from the points, never stored). Contours in
plan, every fifth an index contour, labelled; interval from the relief or set in Properties. A
closed outline given a Pad Elevation in Properties is measured against every surface under it by
the TIN prism method -- cut, fill, and the area off the surface -- shown there and in an Earthwork
schedule. Found on the way: patches written through a tool call had been putting literal non-ASCII
into the file since V105 (JSON turns a typed \u00b2 into the character).

Phase 107 (V107), site 2: **sun position, shadows, sun path.** The NOAA
solar equations, checked against NREL SPA (pvlib) at six places and dates: elevation and azimuth
within 0.01 deg, sunrise and sunset within half a minute, the midnight sun handled. Latitude,
longitude, UTC offset, date and time on the site, set in Properties with nothing selected, with
altitude, azimuth, sunrise and sunset shown beside them. SUNSTUDY draws the model's shadows on
the ground in plan (projected along the sun, the building's own footprint cut out, ground slabs
neither casting nor hiding) and a polar sun path turned to true north. Found on the way: zoom to
extents on an empty drawing leaves plan for the 3D home view.

Phase 106 (V106), structural 2: **tributary areas and the column load
takedown.** Each column carries the slab of the level its top reaches; its tributary area is the
perpendicular-bisector cell of that slab (the half-bay rule on a grid, true bisectors off it);
dead and live kPa per level, set for the active level in Properties; loads taken down column on
column from the top; a Column Loads schedule with grid marks (B-2), D, L, D+L and 1.2D+1.6L, blank
where a level has no load; TRIBAREA draws the cells. No live load reduction, no self-weight,
columns only -- all labelled. Found on the way: level elevation, height and name are editable only
in a container that is never shown.

Phase 105 (V105), rooms 2: **occupant load and room colour fill.** Occupant
load per room from IBC Table 1004.5 (2018/2021), kept in published square feet with gross or net and
the m2 value derived; a room Load Factor the owner sets overrides it; occupants = area / factor
rounded up, blank when there is no factor, never 0. The room schedule and Properties show factor,
basis, source and load. ROOMCOLOR fills rooms by Department or Occupancy with a legend drawn from
what was painted; off by default, undoable, saved, and carried by plan SVG and sheet viewports.
Found on the way: room copy had dropped Comments since V101, and a Tab between room fields lost
the cursor. A first attempt at this phase divided by a persons-per-square-foot rate (100 m2 of
office = 14,286 people) and was discarded unshipped. Area plans moved to 105b.

Phase 104 (V104): **exports are where objects are, north up.** DXF, plan
SVG and sheet viewports apply position offsets; DXF and plan SVG are no longer mirror images
(DXF Y = -Z, bulges flipped; SVG y = +Z); DXF import is the exact inverse; sheet viewports frame
sketch-only plans.

Phase 103 (V103), site 1: **property lines from a survey, setbacks, true
north.** Parcels entered by bearing and distance with closure shown before OK, or made from a drawn
shape; per-side setbacks with the buildable area and live violation marks; True North setting and
a north arrow. Found on the way: exporters ignore moved objects' positions and DXF is mirrored --
now Phase 104.

Phase 102 (V102), structural 1: **foundations and a type catalogue.**
Isolated footings under columns and wall foundations under walls, each following its host through
move, resize, re-type, turn and reshape, deleted with it, detached and told when moved alone;
foundation slabs; beam and footing types; footing schedules with concrete volume; the three greyed
foundation buttons now work. Found on the way: every exporter drew turned columns axis-aligned.

Phase 101 (V101), first of Track B: **room data and room tags.** Rooms
carry a number (per level: 101.., 201..), department, occupancy and finishes; tags show them live
and can never disagree with their room; Tag Room (un-greyed on the ribbon) and Tag All Rooms work
from ribbon and command line; tags move with their room and go when it is deleted; the room label
steps aside when tagged, on canvas and in every export, and sits inside L-shaped rooms now.

Phase 100 (V100): **ending a drawing command keeps what was drawn.**
Escape, a plan/3D switch or starting another command used to throw away a LINE, PLINE or wall
chain in progress; now they keep it through the same finisher Enter uses. PLINE Enter ends the
polyline open, as AutoCAD. Found on the way: no drawing command was ever undoable. Fixed; a LINE
run is one undo step.

Phase 99 (V99): **a region follows every shape that bounds it.** A room,
hatch, floor, ceiling or roof traced from several shapes - walls, sketches, construction lines -
is linked in the relation graph to each of them and re-traces when any one changes; a shape
drawn across it, deleted from it or dragged into it is caught at `saveSoon()` by a plane
signature. An open boundary keeps the last shape and says so. Older multi-wall rooms are adopted.
Found on the way: a body drag teleported sketches and lines by their distance from the origin,
and consequence toasts were overwritten by the action's own summary. Both fixed.

Phase 98 (V98), taken out of order on the owner's report: **annotations
and grid lines could not be touched or edited.** A dimension or text label inside a room could
not be clicked, because the model was picked before the annotations drawn on top of it; angular,
radius, diameter and leader annotations could not be clicked anywhere; no annotation had grips;
and a grid could not be selected at all. Annotations are now picked first, every kind, where they
are drawn; each kind has grips that re-derive it; and a grid can be clicked, dragged by its ends
or its line, renamed, retyped, deleted, and selected from its Levels-panel row.

Phase 97 (V97) made **everything built on a boundary follow it**,
prompted by the owner testing the app: a room on a rectangle did not adapt as the rectangle's
vertices were edited. The graph already linked a room to its sketch; what broke was HOW it
re-measured - a curved sketch failed outright, a sketch moved before the room was made could not
be picked, and a room moved together with its sketch landed twice as far away. Floors, ceilings,
roofs and hatches did not follow at all: the source edge was room-only, and a roof that stored
its source was never linked to it. All five now follow through one reader of the source's
boundary, a detach is announced by name, and a sketch takes an ADDED vertex from a midpoint grip.
"Everything derived follows its source" is now standing law 7.

Driving the owner's scenario with the mouse found three more: the move gizmo swallowed the
midpoint grip on any symmetric shape, and both the grips and the gizmo were hit-tested from the
last paint, so a drag on a deselected sketch could still edit or rotate it.

Phase 96 (V96) shipped **HATCH and HATCHEDIT** and a real hatch object.
The Phase 53 pattern library turned out to be alive and wired into three sinks - the gap was
that it had no object to draw, no reachable command, and no ANGLE: direction was baked into
the tile names, so a hatch could not be set to 30 degrees. Pattern angle is now a real parameter
applied by one rotation function in every sink, with the sign that y-down drawing requires.

Found along the way: the SVG export of a Technical drawing dropped every hatch, because all
four sinks gated patterns on presentation mode and the new hatch branches inherited that gate
while the canvas - the one being looked at - did not. A material's own hatch angle was being
thrown away after choosing a tile name. And a duplicate test export silently shadowed the new
signature and dropped its angle argument.

Still not done, and stated: DXF writes a hatch's BOUNDARY only (R12 has no HATCH entity;
exploding the pattern into clipped LINE entities is its own phase). No GRADIENT - there is no
gradient renderer, and a command that opens a dialog and draws nothing is a decorative control.
A hatch has no hole, so a region with an island is covered and the toast says so.

Phase 95 (V95) shipped **BOUNDARY**, and with it the planar arrangement
the app has never had: every edge split at every crossing before the face walk runs, arcs
included, with the walk's angular key taken from the tangent rather than the chord. The face
walk itself was already there and correct since V22 - what was missing was the arrangement in
front of it, which is why room tracing had only ever worked on walls meeting end to end.

The V22 wall tracer is DELETED, not parked beside the new one, so Room, Floor and Ceiling
inherit three fixes: walls that cross now enclose a region, a curved wall no longer traces as
its chord, and a moved wall no longer bounds rooms from where it used to be.

It also found that the **entire BIM toolset was unreachable from the command line** - ROOM,
FLOOR, CEILING, ROOF, STAIR, COLUMN, BEAM, DOOR, WINDOW, SECTION and the gridline tool were all
ribbon-only. Third time this class has surfaced (V87, V90), and the third time a test wanting to
drive a tool is what found it.

Phase 94 (V94) shipped **XLINE and RAY** as real construction geometry:
stored as a root and a direction, clipped by one Liang-Barsky clipper for all four renderers,
snappable at their roots and at every crossing with a wall, a sketch or each other, and picked
where they are drawn. The extent they are drawn across is derived from the drawing, so the same
command works on a 3 m room and a 400 m bridge.

It also found that the letters **V, H and N have never reached the drafting workspace at all**.
Two separate Canvas-era guards, both registered on window in the CAPTURE phase at load and both
ahead of the BIM key handler, swallow plain letters - and in a CAD workspace H and V mean
Horizontal and Vertical. Both gates now ask the drawing whether it wants the key instead of
keeping a list of their own, and the letters a point-taking tool claims became one table that
the handler dispatches through and the gates query.

Phase 93 (V93) shipped **POLYGON, POINT, DIVIDE and MEASURE**, and made
CIRCLE a real circle — two vertices with bulge 1 instead of a 24-sided polygon that was out by
0.14 m2 on a 2 m circle. DIVIDE and MEASURE walk ARC LENGTH, so a mark on a quarter circle
lands at the sweep midpoint and not 0.414 m away at the chord midpoint. Two real bugs fell out
of making the circle exact: the viewport had been drawing every committed arc as its CHORD
since V88 (drawSketchPath was handed `o.pts` unflattened while the rubber band that produced it
flattened), and five consumers read `o.pts` as the outline, which a two-vertex circle turns from
a quiet approximation into a hard refusal. Both fixed as classes.

Phase 92 (V92) taught **Extend and Lengthen** curves through one shared
"grow the end" operation — on an arc the sweep changes while the centre and radius stay put.
Five of the eight modify tools now handle curves.

Phase 91 (V91) taught **Trim and Break** curves, on one implementation
that replaced the straight-only versions rather than sitting beside them — and deleting those
turned up a real bug within one run, because a piece cut exactly at an endpoint has two identical
points and a vertex-count guard accepts it.

Phase 90 (V90) made curves DRAWABLE — `A` switches WALL and PLINE into
arc segments and `L` back, each arc leaving the run tangent to the segment before it — and taught
**Offset** to produce concentric arcs. Also found and fixed that WALL was not reachable from the
command line at all.

Phase 89 (V89) made wall centerlines curve and gave **FILLET a radius**; wall length became arc
length in the same phase, because a schedule reporting the chord is quietly wrong.

Phase 88 (V88) settled the arc-storage question — **bulge factor per vertex**, DXF group code
42, an optional `bulges` array parallel to `pts` where absent means straight. Detail in
`claude/canvas_v10_STATUS.md`.

Phase 87 (V87) shipped EXTEND, BREAK, BREAKATPOINT, LENGTHEN, CHAMFER, SCALE and FILLET-at-0,
made ROTATE / ARRAYRECT / ARRAYPOLAR / ALIGN / JOIN reachable from the command line for the
first time, and fixed the typed-coordinate class bug.

**Small, unscheduled, do when convenient:**

- Make F8 ortho constrain the *rubber band*, not just the snap. Roughly an hour, and it finishes
  the V86 command line.
- Thirteen legacy suites (`bim_phase28`–`bim_phase40*`) hardcode
  `file:///home/claude/canvas_v10.html` and take no argument, so they cannot run against a named
  build. One line each.
- Openings are not re-hosted onto the second piece after a Break.
- Level elevation, height and name can only be edited in #a3d-lvlrows, which is display:none, so
  in the visible UI a level cannot be renamed or moved. Found in V106, which put floor loads in
  Properties for that reason. Needs a visible level editor (Properties with nothing selected is
  the natural place, beside the level picker).
- Terrain, not yet: breaklines and a boundary (the TIN covers the convex hull of the points);
  terrain in 3D views; contours in DXF and SVG exports.
- V105-V107 put literal non-ASCII (the squared and cubed signs, an em dash) into labels and
  toasts; convert them to \u escapes. V108's patch scripts escape inserted text by code.
- The gizmo's pivot drag and plane handles use the ground plane in every flat view
  (`bimGizmoBeginPivot`, the plane pick), so in an elevation they act on an edge-on plane. The fix
  is the view plane, not `bimCameraIsPlan`. Found in V119.
- Fit to Model does not count grids, so a model of grids alone fits to nothing. Found in V119.
- The project title at the top of the left panel is clipped by the panel's first row in every tab
  (the Assets tab's search box, the Project Browser's first group). Seen in V124; V123 is the same.
- ROTATE's dialog is labelled "Angle (degrees, CCW)" and a positive angle turns the plan
  CLOCKWISE; the V110 gizmo reads angles the Revit way (positive is counter-clockwise seen from
  above), so the two disagree. The sign belongs to ROTATE, the polar array's fill angle and the
  column rotation property together, with tests, not to one dialog.

---

## NEXT — Track B, the object model

Items 1 to 3 were built in V125 to V127; item 4 is in NOW.

The command audit's central finding: implementing all 902 AutoCAD commands would still leave MEP,
HVAC and civil alignment work **entirely unbuilt**. The object model is where the discipline value
actually is.

1. **Structural object model** — loads, supports, load combinations, results. `TYPE_CATS` still
   covers wall/floor/ceiling/column only.
2. **Section-profile library** — steel sections, reinforcement, bolt patterns.
3. **Alignment / profile objects** — horizontal alignment, vertical profile, station-offset.
4. **Connector-based MEP objects** — ducts and pipe as connected runs with size and flow.

**Items 1 and 2 are the common prerequisite for three separate things**: the ARCH5 port, the
PennDOT input writer, and any real structural work. Build them once, three things unblock.

A linear-elastic 3D frame solver (the STAAD-equivalent) IS item 1 — direct stiffness method,
textbook math, bounded scope, validates against closed-form solutions. Most tractable major piece
on this whole list.

---

## ALSO READY — DXF, no dependencies

**DXF export then import.** R12 ASCII. Published format; both AutoCAD and MicroStation read it.
Days, not weeks, and it stops work being trapped inside the app. Can slot in anywhere.

---

## Track C (V226), PennDOT bridge engineering

**Deliberately later.** Scoped and documented so it can start cold whenever wanted.

- **Blocked on nothing technical.** The input formats are published: PennDOT's official manuals are
  free and public at `penndot.engrprograms.com`, and Chapters 5/6 document the command records
  field by field. 44 commands for PSLRFD, 57 for STLRFD, **23 shared between them**.
- **What's needed to start:** run `docs/research/penndot/fetch_manuals.sh` to pull the PDFs, then
  extract the field definitions. Also worth grabbing one real `.dat` input file plus its output
  from a past job — that's the validation fixture and settles the format question from the artifact
  rather than the manual.
- **Recorded trap:** `DPL` means "Drape Point Location" in PSLRFD and "Design Plate Location" in
  STLRFD. A code table keyed only on the three letters emits a valid-looking, wrong file.
- **Build order when it starts:** output parser first (needs only a sample output file, no format
  docs, delivers automated rating reports immediately) → generic command emitter → shared core →
  per-program member modules.
- **Depends on Track B items 1 and 2** for the loads and sections it has to write.

**Also parked:** the ARCH5 port. `ENGPROG/in-house/arch5.for`, 1,424 lines of FORTRAN, the firm's
own RC arch rib load-rating program, rights confirmed. `ARCH527.OUT` is a worked example with
published answers (inventory RF 2.52, operating RF 4.20, 207.4 / 346.3 tons) — the port isn't done
until the JS reproduces them. Same Track B dependency.

**Out of scope permanently:** reimplementing or reverse-engineering the licensed programs — PennDOT
suite, STAAD, MicroStation, CSiBridge, AASHTOWare. Confirmed there's no source to copy in any case;
they ship as compiled binaries.

---

## Where the detail lives

| Doc | What's in it |
|---|---|
| `claude/canvas_v10_STATUS.md` | Full phase history from V60 on, every bug and its lesson, per-phase scope. Large — search it, don't read it start to finish. |
| `claude/roadmap-autocad-command-coverage.md` | All 902 AutoCAD commands scored against the five disciplines, with coverage counts. |
| `claude/penndot-official-documentation.md` | PennDOT program inventory, licensing, verified manual URLs. |
| `claude/penndot-input-spec.md` | The input command inventory for PSLRFD and STLRFD, shared-core analysis, model-data mapping. |
| `docs/research/penndot/fetch_manuals.sh` | Pulls the public manuals down. Run on any machine with normal internet. |

## Standing rules

- **Research to the protocol** (the owner, 2026-10-17: "the more careful research the better"):
  `docs/research/research-protocol.md`. Every fact the code uses is read in its primary source, or a
  dependable secondary one with the gap said; search summaries are pointers, never sources.
- Every phase ships with a browser test suite, **falsified against a deliberately broken build**
  carrying the phase marker before it's trusted.
- Assert on the **model**, not on appearance. The V86 lesson: a palette that looked perfect and did
  nothing passed every appearance check for as long as it existed.
- **Claim a control only after driving it** (the V85 lesson — a whitelist entry taken on faith is
  worse than no whitelist).
- Never hand-list what can be derived (V74; applied again in V86 to prompt strings).
- Full regression before shipping; commit to the Mac and verify by hash.
- An overlay is "shown" when it is what the pointer hits: assert `elementFromPoint`, not a class (V115 --
  the Start page was under the drawing area for a whole phase while its suite passed).
- Never touch localStorage from a Playwright init script on a `file://` page: about half the time it cuts
  the page's storage off from the browser and a reload finds nothing (V115, measured 4 of 8). Seed stored
  state from a blank page on the same origin, with the app closed.
- A flaky failure needs a rate, not a run: measure each side several times before naming a cause (V115).
- "Used" means something could reach it: a CSS name is live where an element can be given it, not where
  the word appears (V120 -- a toast saying "the viewport" kept the whiteboard's `#viewport` for seven
  phases). The V120 suite derives dead rules, unread custom properties and unused functions this way.
- When a control goes, grep every selector that named it: an opener's contract includes its closer
  (V120 -- the dock's User Interface entry did nothing from V70 on because the close handler named only
  the removed button). The V120 suite checks that every `[data-x="v"]` in the code names a live control.
- A look the painter decided is not a line on the canvas: where drawing is the claim, measure the pixels
  (V121 -- a painter that ignored the lineweight passed every check that read the decision).
- When two mechanisms cover a case, test the case only one of them covers, or removing either passes
  (V121 -- a locked layer leaves the selection twice over; a layer turned off only once).
- A render that borrows the live paint clears everything the live paint draws for the person at the
  screen, listed from what the draw functions read, not from memory (V122 -- sheets drew the model's
  selection from `A3D.selSet` for as long as they had viewports).
- A second resolution is a backing scale on one layout, never a second layout (V122 -- a sheet at
  6 px/mm drew every pixel-sized text at half its size on the paper).
- A catch that keeps a page drawing keeps its fault quiet: test the pixels behind it (V122 -- every
  schedule on a sheet had been a grey box and a console line).
- A rebuild owns only the geometry it writes. Every other field of an element's record is carried by
  `bimCarryBim`, never listed by the caller (V123 -- eleven rebuild and copy paths had eleven lists, and
  a wall's type fell out of most of them).
- A press is not a gesture until it moves: the undo step, and any copies, are made by the first
  movement past the click distance (V123 -- a click on a handle added an empty undo step, and
  Ctrl+click an invisible copy).
- What a face means is the object's decision, never the mesh's (V123): a box's top is its Height, a
  wall's side its type's thickness.
- The browser delivers pointer positions in whole pixels: aim a drag at whole pixels and compute the
  expectation from what was sent. Undo depth stops at `UNDO_MAX`: a suite that counts undo steps starts
  each scene from an empty history (V123).
- A suite never waits without a bound, and never ends without a RESULT line: every page step has
  STALL seconds, and a stall or an exception is a FAIL naming where it stopped. The falsify runner
  reports a hung variant as TIMEOUT instead of cancelling every variant still queued (V123 -- its
  first falsify run reported nothing).
- A fallback masks the fault it backs up wherever it happens to be right: test the case it gets wrong
  (V123 -- a copy that lost its type had it re-guessed from its size, right for every type of a
  unique size).
- A fixture is what its computed property says, not what it is called (V123 -- the "inside-out" test
  cube ran outward, and the outward-normal code went untested). Press where only the gesture under
  test answers: at an object's centre a press is the gizmo's.
- Time is measured in the page, where it happens: a slow suite reads late, never early (V123).
- A copy is a new object: every link it holds is decided when it is made -- pointed at what was copied
  with it, or dropped and said -- read from the ORIGINAL record, never inherited by copying the record
  (V124 -- a copied hatch re-traced onto the original's sketch since V99; `bimRelinkCopies` is the one
  rule for every copy path).
- Suppress the one event you mean by when it is dispatched, never by a window of time: a time window
  eats whatever the user does next (V124 -- a click after a drop was lost for 400 ms).
- A new state that Escape ends is a line at the head of `onKey`'s chain, not a listener of its own:
  `onKey` is registered at load and stops Escape for anything selected (V83, and again in V124).
- A fixture that is symmetric agrees with a wrong rule by accident: a member along the model's axes
  has a rotation matrix equal to its transpose, so a transposed turn passed every check (V125). Test a
  member turned off the axes.
- Where an extreme can be found exactly, find it: a sampled maximum is a lower bound that reads as the
  answer (V125 -- a moment's peak is where its shear passes zero).
- A form in a panel that can re-render under it keeps its state outside the DOM, read before any
  handler can re-render (V125 -- a typed load value was lost).
- New features fit the existing interface first: Properties pages that follow the selection, a
  command and its Off form for a display, one toolbar button (owner, V125; Rhino's model).
- A square section is a symmetric fixture, and so is a bounding box: check a turn on a section that
  is not square, and check that a rebuild kept its shape by the solid's volume, not by its extent
  (V126).
- Count the variants the falsify runner ran against the number written: it reads lower-case names
  only, and a skipped variant reads as caught (V126 -- six were skipped).
- One reader for a derived quantity: the solid, the analysis, Properties and Assets all read a
  section through `bimProfileProps` and `bimMemberSection`, so they cannot disagree (V126).
- A fixture must need the rule it tests: an alignment whose legs left room for a 142 m curve could
  not tell whether the 100 m default respected its legs (V127). Pick the fixture the rule binds on.
- An edit is made to a copy and checked before it is kept: a number that would break the model is
  refused by name and never reaches it (V127, `bimAlignEdit`).
- Every command is found in one place: a new typed command goes in `CADCMDS`, a new tool in the
  ribbon registry, and the command search (`bimCmdCatalog`) picks up both. Give it search words in
  `BIM_CMD_TERMS`, and a chord in `A3D_KEYS` (with `cmd`) if it has one (V128).
- Nothing listens for a plain letter on the drawing except type-anywhere, which asks
  `__a3dTypeAnywhere` first. A new state that takes letters must make that test refuse (V128).
- When a phase changes how a value is read, remove what still writes the old one: V126 took a
  member's section from its profile and left its `hy` and `hz` written for nothing until V166c, found
  only because a falsify variant that swapped them stopped being caught.
