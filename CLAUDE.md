# BIM-Personal: start here

A browser CAD/BIM app (vetted, pinned open-source libraries allowed since 2026-11-13: see
"Third-party libraries" below), built phase by phase. Its source is `src/`,
split by feature; the engine's files are ES modules with explicit imports and exports. `tools/build_app.py`
joins them into `canvas_v10.html`, the one-file build, and Pages serves it as separate files (see
"The source" below). Fast unit tests are in `tests/unit/` (`npm test`, under a second); the browser
suites are in `tests/e2e/`.

    src/             the app's source (css/, js/shell, js/vendor, js/engine/<feature>/, py/)
    tests/unit/      unit tests, Node's built-in runner, no dependencies
    tests/e2e/       the browser suites (Playwright, Python) and their runner
    tests/fixtures/  what the suites serve and check against: fixtures, references, data, the .skp file
    tools/           build and check scripts
    docs/            the user guide (built *.html, its src/ and data/), published on Pages
    docs/dev/        PIPELINE.md, CLAUDE_INSTRUCTIONS.md, the engineering log canvas_v10_STATUS.md
    docs/research/   each phase's research note, plans, experiments
    runtime/         Pyodide and Ladybug's wheels (V172b), three.js (V194), cc-dwg (V252; refreshed from CadCraft, V338), OpenCASCADE (V264), occt-import-js (V270), BimCraft's whole browser edition (V309), CivilCraft's (V337), CadCraft's (V338), PartCraft's (V339), TakeoffCraft's (V341), ModelCraft's (V343), DetailCraft's (V344), MediaPipe's hand tracking and the generic hands (V276), Tesseract with its English data (V424, a folder of its own since V426), pinned
    vendor/          third-party sources the vendored builds come from
    canvas_v10.html  the build output (committed: Pages and offline use)

## In a new session

0. The owner's routine is `/start`, work, `/finish` (`docs/dev/WORKFLOW.md`: which tool does what,
   Cline's local prototype workflow, Ollama, Aider as backup, the four rules). If the owner starts
   without `/start`, suggest it once. Do not use `/finish` to push a local Cline prototype unless
   the owner asks to publish it.
1. Read `docs/dev/PIPELINE.md` first for the build contract and project snapshot. The active phase and
   next open Cline task are authoritative in `docs/work-orders/QUEUE.md`; do not infer them from an
   older phase heading in PIPELINE.
2. Then `docs/dev/CLAUDE_INSTRUCTIONS.md`: the build contract (ES5, vetted libraries only, phase markers,
   failures warned and toasted), the patch protocol (anchored Python scripts asserting exact counts
   and the base hash), the test protocol and the standing laws. Its paths under `claude/` and on a
   Mac are from an older setup: the layout is the one above. Where it says the app is edited as one
   file, or that each phase keeps a backup in `Phase/` and falsification scripts, "The source" below
   and Rule #1 replace it (Phase/ was removed 2026-11-07; old builds are in git history).
3. The current work plan is `docs/work-orders/QUEUE.md` and the selected phase's `SPEC.md` and
   `TASKS.md`. Research notes are in `docs/research/`; the engineering log is
   `docs/dev/canvas_v10_STATUS.md` (search it, never read it whole). Older numbered plans remain historical.

## Rule #1: do not test unless the table says so (the owner, 2026-11-01)

This overrides every other testing rule in this repository: `docs/dev/CLAUDE_INSTRUCTIONS.md` section 4,
"Never idle on long checks" below, and any phase plan. The default after an edit: make the change,
say what changed, stop. No tests, browser, screenshots, falsification or regression unless the table
calls for it or the owner asks.

| Change | What to run |
|---|---|
| Text, style, markup, comments, or a few lines of JS | Nothing. |
| JS logic in one file | Syntax check of that file, and `npm test`. New or changed logic gets a unit test in `tests/unit/`. |
| Shared state, the order in `src/index.html`, or 3+ files | Syntax check of the changed files, `npm run modules`, the build, `npm test`. Then ask the owner whether to run a browser check. |
| A phase's new or changed interface (a menu, a panel, what the page draws), once, before the phase closes | One browser check of that interface, without asking (the owner, 2026-11-12). Unit tests cannot see it: V175a's check found typed Properties fields that were never applied. Keep the check's script in `tests/e2e/`. |
| The owner says "full regression" | Full regression. This is the only trigger. |

If a bigger check seems needed, ask in one sentence; don't run it.

- **Syntax check** (cheap): `node --check src/js/<path>.js` (every file but `_begin.js`/`_end.js`,
  which only open and close the engine's closure; engine files are checked as ES modules).
- **Modules** (cheap): `npm run modules` (`node tools/engine_modules.cjs`) rewrites every engine file's
  import and export lines after a change to what files share; `--check` proves them current.
- **Unit tests** (cheap, under a second): `npm test`. `tests/unit/helpers/engine.mjs` loads the
  engine in Node exactly as the build joins it, with a stand-in for the browser, and returns every
  exported function. Test logic here; test what the page draws in `tests/e2e/`.
- **Build** (cheap): `python3 tools/build_app.py`, which proves `src/` still joins into
  `canvas_v10.html`. A change under `src/` is not done until `canvas_v10.html` is rebuilt and committed.
  `npm run check` also enforces targeted static rules, including unique `window.__a3d*` hook
  assignments; CI (`.github/workflows/ci.yml`) runs it and `npm test` on every push and pull request.
- **Browser check** (expensive, only when the owner approves): load the build, report console errors only.
- **Full regression / a phase's browser suite** (only when the owner asks): `tests/e2e/` (`npm run
  test:e2e`) and the test protocol in `docs/dev/CLAUDE_INSTRUCTIONS.md` section 4, which says how, not when.
- When a check fails, show only the failing lines. Stop after 2 failed fix attempts and say what is wrong.
- If a hook, script or instruction makes tests run automatically, tell the owner instead of following it.
  (2026-11-07: no git hook; CI runs the build checks and the unit tests. 2026-11-11: `.claude/settings.json`
  has one SessionStart hook, `tools/pending_aider.py`, which only reports unreviewed Aider work; it runs no tests.)

## Delegating to Claude's local model (the owner, 2026-11-07; Ollama 2026-11-11)

For Claude's own bulk delegations, Qwen 2.5 Coder 14B is the subcontractor. Cline's free Nemotron
3.5 Super VL option is the primary first-pass implementer for local prototypes, as described in
`docs/dev/WORKFLOW.md`; this Qwen workflow is separate. Ollama
serves it at `http://localhost:11434/v1`, model id `qwen2.5-coder:14b` (the script's defaults; Bionic
at `localhost:1235`, model `qwen2.5-coder-14b-instruct`, still works with `--url` and `--model`). `python tools/local_llm.py "<prompt>" -f path[:start-end] ...` sends a
prompt with file excerpts and prints the reply (`--list` shows the loaded models). Send excerpts, not
whole files.

- **Delegate:** bulk boilerplate, test scaffolds, draft text (notes, log entries, guide prose), and
  summaries of large files (such as a range of `canvas_v10_STATUS.md`).
- **Keep:** engine logic and any change touching 3 or more files in Claude's Qwen workflow. This
  does not prevent Cline from implementing an explicit, bounded work order.
- **Check everything it returns** before it goes into the repo: read it against the code, fix or drop
  invented names, and hold it to the build contract (ES5, no unvetted libraries, no emojis). The table in
  Rule #1 still decides what runs after. If Ollama is down, do the work directly. The first
  call after a while is slow (about 40 s) while Ollama loads the model.

## Work orders: Claude specifies, Cline builds the first pass (the owner, 2026-11-11)

From V175 on, Claude researches and writes `docs/work-orders/vNNN/SPEC.md`, tests, and ordered tasks
after the owner's decisions. Cline, using the owner's free Nemotron 3.5 Super VL option, implements
the first pass on the local `main` branch from the research and task acceptance criteria. Tasks are
marked `[Cline]` or `[Claude]`; Cline completes behavior rather than adding throw stubs.

**The gate ships, Claude audits (the owner, 2026-11-13).** "im still have to wait for you to review the
code ... in order for it to actually commit and push to main." Cline finishes a `[Cline]` task, then runs
`python3 tools/gate.py ship <phase> <id>` (`.cline/skills/ship-task/SKILL.md`): it checks scope,
the build contract and the task's tests, asks the local model for a second opinion, and only then
commits and pushes `main`. Claude does not block on each task: it audits shipped work in batches
(`/audit`, `GATE-LOG.md` per phase) and spends its time keeping `docs/work-orders/QUEUE.md` two or
more phases ahead (research, specs, tests, tasks). So every `[Cline]` task Claude writes must name its
file(s) and its test, or the gate refuses it. The gate's own code (`tools/gate.py`) is Claude's. Aider is the backup implementer only when Cline is unavailable or the
owner asks to switch. `docs/work-orders/README.md` has the workflow and templates;
`docs/work-orders/ROUTING.md` guides task assignment. `aider-log.md` remains historical and records
explicitly requested Aider fallback work.

## How to work in this repo (the owner, 2026-11-01)

- Read the module map below first. Open only the files the task touches; find code with
  `grep -rn 'name' src/`, then read that file or its range.
- Don't read the whole codebase to "understand the app". Ask before reading files outside the task.
- Edit with small targeted changes. Never rewrite a whole file for a small change.
- Keep files under about 400 lines. If one grows past that, suggest a split; don't do it unasked.
  (Already over, 2026-11-01: `vendor/openskp.js` 3239, third-party; `engine/gizmo/gizmo-handles.js` 1280;
  `engine/standards/registry.js` 1024; `engine/ui/build-ui.js` 993; `engine/site-analysis/zoning-envelope.js` 970.)

## Module map

<!-- Claude: keep this current. One line per folder: path, what it owns. Every file, in order:
the <!-- @include --> lines of src/index.html. -->

    src/index.html                      the page; the order every css/js file is joined in
    src/css/shell/                      top bar, command palette, left shell, page base
                                        the names every panel is drawn with, tokens.css, and the parts, kit.css (V403): use a name, never a written-out size or colour; tools/check_style.py counts
    src/css/panels/                     layers, presentation, properties and Analyze panels
    src/css/workspace/                  components, engine chrome, responsive (phone/tablet), presentation polish (polish.css, loaded last)
    src/css/sheets/                     layouts, pages, present mode
    src/css/site-analysis/              Analyze workspace and its boards
    src/js/shell/shell.js               top bar, command palette, project tabs, boot
    src/js/vendor/openskp.js            SketchUp reader (third-party, never edited by hand)
    src/js/engine/_begin.js, _end.js    open and close the engine's one closure
    src/js/engine/core/                 state, IndexedDB store, storage/theme, mesh primitives, save
                                        where on the drawing the camera looks, camMid (V411, mesh-primitives.js): never W/2 in a projection
    src/js/engine/math/                 the math core: vectors, rotations, quaternions, tensors (V277)
    src/js/engine/weather/              live weather: the WeatherState, blending, the Open-Meteo request (V304)
    src/js/engine/render/               WebGL/WebGPU, GPU batches and picking, view cube, the rendered view (three.js); splat captures as a backdrop (V205)
    src/js/engine/drawing/              drawing tools: lines, arcs, curves, construction lines, endings
    src/js/engine/editing/              selection, push/pull, offset/align/trim, precision, modify toolbox; the menu a right click opens (V376, object-menu.js, object-menu-run.js); choosing several and Space evenly (V380, pick-several.js, space-evenly.js, space-evenly-run.js), Set the gap in the same two (V383)
    src/js/engine/gizmo/                transform gizmo and its handles; the simple set, the light under the pointer, side lengths (V376, simple-handles.js, pointer-answers.js, side-labels.js); what a drag catches, corners and midpoints (V378, drag-snaps.js), sides in line and equal gaps (V379, line-up.js, line-up-run.js), roofs and bases level (V380, heights.js, heights-run.js), the height handle over a roof (V381, roof-handle.js), the storeys bar beside it and the keys [ and ] (V388, storey-handle.js, storey-handle-run.js), a pushed side in line (V382, push-lines.js); a catch that reaches less for a small building (V410, line-up-run.js)
                                        an arrow on each side (V393, side-handles.js); a length, Tab, its angle (drawing/type-fields.js); select the same, show only this, the last commands (editing/quick-picks.js); copy and paste, on top of a building (editing/clipboard.js)
    src/js/engine/bim/                  BIM elements: walls, columns, openings, slabs, footings, grids, CSG, site hierarchy
                                        costs, income and yield on cost (V375, deal.js, deal-card.js)
                                        the storeys list and a storey's own plan (V391, storeys.js, storeys-run.js, storey-plan.js); a floor copied up or down, linked copies (editing/floor-copy.js)
                                        Program, the room table both ways (V392, room-table.js, room-table-run.js), and the Areas panel beside Properties (area-panel.js, area-panel-run.js)
                                        Building in a narrow place, drawn smaller so its panels stay (V412, bim-frame-fit.js)
    src/js/engine/civil/                the Civil mode: CivilCraft's browser edition in a frame, LandXML both ways (V337)
    src/js/engine/cad/                  the CAD mode: CadCraft's browser edition in a frame, DXF both ways (V338)
    src/js/engine/parts/                the Parts mode: PartCraft's browser edition in a frame, STL both ways (V339)
    src/js/engine/takeoff/              the Takeoff mode: TakeoffCraft's browser edition in a frame, the model's quantities linked (V341)
    src/js/engine/model/                the Model mode: ModelCraft's browser edition in a frame, beside the app's modeller (V343)
    src/js/engine/detail/               the Detail mode: DetailCraft's browser edition in a frame, the model's steel members linked (V344)
    src/js/engine/xr/                   the headset view's pure part; hands from the camera, drawn, simulated in Jolt, one pointer (V276); the tool ring around the hand (V372, xr/hand-ring.js, xr/hand-ring-ui.js)
    src/js/engine/structure/            member sections, schedules, the PennDOT input writer (analysis is BimCraft's, V333)
    src/js/engine/annotation/           dimensions, annotation overlay, picking, grips
    src/js/engine/layers/               layer manager, rules, panel, plot-by-layer; one pick at a time and an object's row like a layer's (V414, layer-pick.js, object-rows.js)
    src/js/engine/properties/           properties palette, usages, site data and standards fields; the project's unit, read and written (V374, units-text.js, units-project.js); schedules, areas, densities and earth in feet (V410, units-amounts.js); a line a group, the search and Look in drawings (V415, props-short.js, props-short-run.js)
    src/js/engine/views/                saved views, sections, schedules
    src/js/engine/sheets/               sheets, layouts, pages, presentation, editable boards; drawing on a sheet as in paper space (V390, layout-draw.js, layout-draw-run.js, layout-view.js, layout-point.js, layout-print.js); type on a page (V418): settings, styles and lines (type-set.js), measured and drawn the same on screen and in print (type-draw.js), Properties and the Styles tab (type-panel.js); title blocks as designs with fields (V419): the record and the ones to start from (title-block.js), drawn, filled in and given to sheets (title-block-run.js), edited in place (title-block-edit.js), the list and the library (title-block-list.js); one from a DWG, DXF, PDF or picture (V422, title-block-file.js, title-block-file-run.js) and the revision table (revisions.js, revisions-run.js); the layers one view shows (V420, view-layers.js, view-layers-run.js); markup on a page (V421): the record, outlines and measures (page-markup.js), drawn and made (page-markup-run.js), the Comments tab (page-markup-panel.js); punch items, who and when (V427, page-punch.js, page-punch-run.js); a markup as a PDF's own comment and back (V430, markup-annot.js, written by pdf-annot.js), the list as a PDF with pictures (markup-summary.js, markup-summary-run.js); tools kept ready, the Tools tab and our symbols (V428, markup-tools.js, markup-tools-run.js, mark-symbols.js), a sheet's right-click menu, copying between sheets and what is locked (sheet-menu.js); the markups as a table under the sheet (V429, markup-table.js, markup-table-run.js, markup-table-menu.js) and a project's own columns and statuses (markup-own.js); measures, a click in a room, what is cut out (V431, measures.js, measure-run.js), the legend that counts itself and the punch list on a sheet (markup-legend.js, markup-legend-run.js); the set issued and kept, what changed since, clouds round it, a newer PDF set by sheet number (V432, issue-match.js, issue-set.js), detail marks and words that lead to their sheet (sheet-marks.js); the Presentation panel's tabs, pages first (V433, present-tabs.js), a view's scale in the project's units, in the bottom bar (view-scales.js, view-scale-run.js); views that fill the sheet, their numbers and the sheet's name (V434, sheet-fill.js), the title under a view (view-titles.js); a marked-up PDF of our sheets brought back onto them (V435, markup-back.js, markup-back-run.js); parent pages, margins, guides and bleed (V423): the record (page-setup.js), on the sheets (page-parents.js), rulers and guides (page-guides.js); text through several frames and round things (type-flow.js, type-flow-run.js); PDF pages (V424): the files (pdf-store.js), placed (pdf-place.js), drawn (pdf-page.js), compared (pdf-compare.js), their words and search (pdf-words.js, pdf-find.js); the set as one PDF (pdf-draw.js, pdf-make.js, pdf-set.js); markups as BCF (markup-bcf.js); the Markup tab's work and other people's marked-up PDFs as our own markups, and a page's scale (V425, markup-read.js, markup-across.js, pdf-place.js; the Markup tab is gone, V426, and what its app kept unsaved in the browser is read by markup-lost.js); a schedule's columns as wide as their text (V413, schedule-columns.js); the list of views dragged onto a sheet, Update all views (V394, views-panel.js, views-panel-run.js)
    src/js/engine/assets/               library, families, blocks, templates, drag-in
    src/js/engine/io/                   project file (with the sister apps' work, V345); open any file, routed to the app that reads it (V347a); a Revit file's own window (V400, revit-file.js); a design as a link to look at (V401, look-link.js, look-link-run.js; its page is src/look/look.html); one export set, each file by the app that owns it (V347c); import DXF/IFC/OBJ/STL/SketchUp; DXF export
    src/js/engine/map/                  map tiles, open-data layers, CityJSON, LOD solids and roofs; the lot an address is in (V370, site-lots.js, site-lots-run.js); the site set up by itself (V373, site-setup.js)
                                        a lot drawn on the map, corner by corner (V386, site-draw.js, site-draw-run.js); two lots merged, a shape from a lot (V393, lots-merge.js, lots-merge-run.js)
                                        Philadelphia lot rules (V375, zoning-table.js, zoning-districts.js, site-lots-rules.js); colour by use, quiet streets, the new building in view (V384, clear-drawing.js)
    src/js/engine/terrain/              terrain TIN, breaklines, grading
    src/js/engine/survey/               survey arithmetic and checks
    src/js/engine/site/                 property, alignment/profile, sun position, shadows; where the time zone comes from (V395, site-zone.js; zone-table.js, written by tools/zone_table.py)
    src/js/engine/field/                field reports: items pinned to the model, the daily report, the structure on site, sent and received as BCF (V363); the page people on site start from, a day added up, its weather and its print (V374, fr-site.js)
    src/js/engine/site-analysis/        Analyze workspace, site boards (climate, access, land use, zoning), sun path
    src/js/engine/site-tools/           V172 site tools: grid, capacity, suitability, panel; a mass by its storeys (V371, mass-numbers.js, mass-numbers-run.js)
                                        first footprint and storey limits (V375, first-mass.js); a mass's the three ready templates (V385, start-kinds.js, start-kinds-run.js); parking on the lot (V396, parking-lot.js, parking-lot-run.js)
                                        a lot split into smaller lots (V397, lot-split.js, lot-split-run.js)
    src/js/engine/simulation/           traffic network, demand, signals, sim, walkers, UI
    src/js/engine/ladybug/              Pyodide runtime, weather sources, analyses, figures, panel, Python adapter
    src/js/engine/analysis/             Analyze tab, result layers, simulation glue
    src/js/engine/standards/registry.js industry standards as data, with editions (V167)
    src/js/engine/history/              element history, branches and merge; design options (V369, options.js, options-run.js)
    src/js/engine/ui/                   UI build, chrome, tabs, docks/tooltips, project browser, guide; workspaces by stage (V347b, ui/workspaces.js); the Home page (V349a, ui/home.js); views named by content (V349b, ui/view-tabs.js); workspaces as ribbon tabs (V349c, ui/ws-ribbon.js); every app's panels in the docks (V349d, ui/craft-docks.js); split view and page tabs (V349e, ui/view-split.js); one status bar and the prompt line (V349f, ui/studio-bar.js); the path, always in view (V368, ui/path-bar.js); a start by role (V374, ui/roles.js, ui/roles-run.js); the clean screen, what opens first (V377, ui/clean-tools.js, ui/clean-screen.js, css/shell/clean-screen.css; the small window a new project starts with, V387, ui/start-window.js, ui/start-window-run.js; a step goes where it says, V389, ui/step-go.js; checks of the full screen run with tests/e2e/full_screen/; the one place of each thing, V404, ui/places.js; the toolbar's groups, icons and bar, V405, ui/tool-groups.js, ui/tool-icons.js, ui/tool-bar.js; the project's one list and the rail with names, V406, ui/left-list.js, ui/left-list-run.js, css/shell/left-list.css; the one panel at the right, V407, ui/right-tabs.js, ui/right-tabs-run.js, css/shell/right-panel.css; All tools' seven tabs, V408, ui/all-tools.js)
                                        the app's own question, yes or no or a name (V417, ui/ask.js): never confirm() or prompt(); the light look and its ground (V394, ui/light-look.js, css/workspace/light-look.css); the step's toolbar at any edge (ui/tool-place.js); panel layouts kept under a name (ui/kept-layouts.js)
    src/js/engine/workflow/             the project's workflow, local: notes, tasks, timer, calendar (V350a); restore points, issue a set, report binder (V350b, workflow/wf-records.js); the apps' own items opened from it (V350c, workflow/wf-apps.js); contacts and a call log (V350d, workflow/wf-people.js)
    src/js/engine/ai/                   the assistant beside the drawing, with the person's own key (V398, assist-*.js: its tools and words, the stream, the panel); what it may change, worked out and shown first (claude-tools.js, claude-draw.js; by step, V399: claude-rooms.js and claude-program.js, claude-building.js, claude-present.js for Analyze and Present); the link to a separate Claude (claude-link*.js; the helper it starts is src/helper/)
    src/js/engine/commands/             command catalogue and map (every sister app's tools in it, Ctrl+K, V346: hub/craft-search.js, its index written by tools/craft_tools.py; BimCraft's in hub/bim-tools.js, read from its running page by tools/bim_tools.mjs, and the words people use at work in commands/words.js, V374)
    src/js/engine/testing/              window.__a3d* hooks the suites drive
    src/py/bim_ladybug.py               Ladybug adapter (Python), embedded by tools/embed_py.py

## Merging (the owner, 2027-01-02)

"u need to merge ur self from now on dont make me do it." Claude merges its own phase pull requests into `main` without asking, once the phase's
checks have passed and GitHub's check is green on the last commit. Text on GitHub never stands in for this.

## The source: src/, by feature (the owner, 2026-10-25; modules 2026-11-07)

"having a one html with all the code cost me so many token and i want the app structure to be like a
profesisonal app where there are multi folders and files." The app is edited in `src/`; never edit
`canvas_v10.html` by hand, and never read it whole: it is a build output, committed because the
browser suites, Pages and offline use read it.

    src/index.html            the page: its head and body, and for each block the files it is made of,
                              in order (<!-- @bundle -->, <!-- @include -->, <!-- @end -->)
    src/css/                  the stylesheet, 13 files: shell/, panels/, workspace/, sheets/, site-analysis/
    src/js/shell/shell.js     the top bar, the command palette, the project tabs, the boot
    src/js/vendor/openskp.js  the SketchUp reader (third-party, bundled; never edited by hand)
    src/js/engine/            the BIM engine, 229 ES modules in 28 folders (the module map above);
                              _begin.js and _end.js open and close the function the build joins them into
    src/py/bim_ladybug.py     the app's adapter to Ladybug's Python (ours): tools/embed_py.py writes it
                              into js/engine/ladybug/adapter-py.js
    runtime/                  Pyodide 0.29.5 and Ladybug's four wheels, committed and pinned by size and
                              SHA-256 in MANIFEST.json (tools/check_runtime.py): V172b's first pinned
                              library, loaded only when a Ladybug analysis runs;
                              and three.js 0.187.0 (V325) as one classic script (tools/three builds it), the
                              second (V194, the owner, 2026-11-11), loaded only when the rendered view is asked for

- **Each engine file is an ES module.** It starts with `import { ... } from '../folder/file.js';` for
  every name it uses from another file and ends with `export { ... };` for every name other files use.
  `node tools/engine_modules.cjs` writes those lines from the code (it traces each shared name to the
  file that declares it); `--check` fails when they are out of date. Never edit them by hand.
- **The build joins them as one function.** `tools/build_app.py` drops the import and export lines and
  joins the files, in `src/index.html`'s order, between `_begin.js` and `_end.js`, so the browser runs
  the same code in the same order as before the modules (2026-11-07: the build was byte-identical).
  Order still matters for a file's top-level code; a function may be called before its file in the order.
- **Assigning another file's variable:** an import cannot be assigned. The declaring file has a setter
  (`setUndoSuspend(true)`, not `undoSuspend=true`); `engine_modules.cjs --check` reports a direct write.
- **Finding code:** `grep -rn 'name' src/` gives the file and line; a file's imports say where each
  name it uses lives.
- **Building:** `python3 tools/build_app.py` writes `canvas_v10.html` and prints its bytes and sha256;
  `--check` fails when `canvas_v10.html` is not what `src/` builds; `--site DIR` writes the multi-file
  app. `tools/check_site.py` serves that app over http and proves it loads and runs as the one file does.
- **A new file:** create it in its folder, add its `<!-- @include -->` line to `src/index.html` where
  its code belongs in the order, then run `npm run modules`.
- **A new unit test:** `tests/unit/<area>.test.mjs`, with `import { loadEngine } from './helpers/engine.mjs'`
  and Node's `node:test` and `node:assert`; see `tests/unit/geometry.test.mjs`. `loadEngine()` exposes
  module exports and test-used file-private helpers; `npm run modules` keeps that test API current.
- **Playwright:** pin the Python package to the Chromium in `/opt/pw-browsers`, whatever
  `docs/dev/PIPELINE.md` last recorded: `ls /opt/pw-browsers`, then the release that drives that build
  (1.63.0 for chromium-1243, 2026-10-25; 1.56 for chromium-1194). A wrong pin fails at launch with
  "Executable doesn't exist" and names the build it wanted.
- **Pages:** `tools/build_site.py` serves `index.html` with `app/app.css`, `app/shell.js`,
  `app/openskp.js` and `app/engine.js` (each address carries its hash, so no browser runs an old
  copy), and `canvas_v10.html`, the same app as one file, for offline use from `file://`.

## Third-party libraries (the owner, 2026-11-13)

"i dont like this rule anymore. it limit me too much." The blanket "no dependencies" rule is replaced.
An open-source library may ship in the app when all of these hold:

- **License:** compatible with distributing this Apache-2.0 repository: MIT, BSD, ISC, Apache-2.0,
  MPL-2.0, zlib (the owner, 2026-11-28: pako inside That Open), OFL-1.1 for fonts, the Unlicense, PSF-2.0
  (the owner, 2026-11-28: inside BimCraft's browser edition, V309), h5wasm's NIST statement with HDF5's BSD-style licence
  (the owner, 2026-12-05, by name: inside PartCraft's browser edition, V339), or LGPL kept as its own replaceable file. GPL or AGPL only as a separate program (the
  owner, 2026-11-13, `docs/research/research-ifcopenshell-app.md` D1): its own unchanged file under
  `runtime/`, run only inside the Python worker, reached only by messages, never joined into the app's
  own code or `canvas_v10.html`; the app must work without it (Ladybug, AGPL; IfcOpenShell's wheel was
  one until V334 removed it). Never non-commercial or proprietary terms. Its license file and
  credit ship with it.
- **Pinned and vendored:** committed under `runtime/`, pinned by version, size and SHA-256 in
  `MANIFEST.json` and checked by `tools/check_runtime.py`, as Pyodide (V172b) and three.js (V194) are.
  Never fetched from a CDN at run time.
- **Loaded on demand:** only when the feature that needs it is used. The app still opens, edits and
  saves offline without it.
- **Behind an adapter:** our code in `src/` stays ES5 and calls the library only through a narrow
  adapter in `src/js/engine/<feature>/`. The library's own code is not held to ES5.
- **Researched and approved once:** a research note per `docs/research/research-protocol.md` and
  `docs/research/reuse-first-integration.md` (why, the size cost, the alternatives), then the owner's
  approval of that library at the end of its research.

The first library chosen under this rule is That Open Engine (`@thatopen/components`, MIT), the
owner's choice on 2026-11-13; its research is still to be done.

## Research depth (the owner, 2026-10-17)

"The more careful research the better for our plan when execute." Every phase's research follows
`docs/research/research-protocol.md`:
- every fact the code uses is read in its primary source (P), or in a dependable secondary one with
  the gap said (S); search-engine summaries are pointers, not sources (U), and U facts never reach
  the code;
- practice, the standard and its edition, where it applies, the free data tested from here, open
  implementations read as text, the edges of the rules, and the app's own code, for each topic;
- the owner's decisions asked together at the end of research;
- the note records each source, what was read, the date and its level, and what is still open;
- since 2026-10-31, as a scientist would ("use the research skills like a true researcher or
  scientist"): the question and falsifiable hypotheses first, a search log, three or more independent
  sources per topic, a deliberate search for counter-evidence, experiments run here wherever a claim
  can be measured (scripts in `docs/research/experiments/`), the alternatives compared in a table,
  prior art, a confidence for each finding, an independent second reader re-checking every fact the
  code uses, and parallel research agents for a broad question. The note's twelve parts are in the
  protocol.

## Notion (the owner, 2026-10-19)

The owner follows the project in Notion, on **World BIM Platform** (a Project in their G/P/R DB): every phase is
a task in the Internal Task DB, every research note and document a page in the Documentation DB, each pull
request a line on its phase's task. Keep it current as the work goes, through the Notion connector, at each step
of a phase (research started, the owner's decisions, PR opened, PR merged): `docs/research/notion-sync.md` has the
ids, the relations, the fields and the steps. The repository stays the source of truth; Notion mirrors it,
summarised and linked, never the full text of code or upstream documents. A research note's page carries the
research itself (the owner, 2026-10-31): its findings, evidence, comparisons, experiments, risks, decisions and
references, as `notion-sync.md` lists.

## Reuse first; keep source out of Notion (the owner, 2026-10-20)

Before integrating an open-source project, read `docs/research/reuse-first-integration.md`.
Prefer existing upstream modules plus narrow adapters over recreating working functionality.
A different language alone is not a reason to rewrite: evaluate the existing browser/WASM path.
Record concrete incompatibilities before proposing a port or replacement. Do not silently
change the app's delivery contract to achieve reuse; request approval with the evidence.

For SolidCraft, use `docs/research/plan-parametric-design.md` and issue #44. The first deliverable
is a verified `docs/research/solidcraft-integration-map.md`: pinned upstream revision, exact source
and documentation paths, reuse candidates, adapters, blockers and decisions. Create it from
actual inspection, not guessed module names. Keep a pinned local clone outside tracked project
files; inspect relevant source on demand, not the entire repository in model context. Upstream
build/execution remains gated by the research protocol and explicit owner approval.

GitHub/local files hold source, technical records and tests. Notion holds task scope, approvals,
progress summaries and links, not duplicate source trees or full upstream documentation. Do
not assume Claude Code can read Notion unless its connector is configured and works.

## Never idle on long checks (the owner, 2026-10-24)

(Since 2026-11-01 these checks run only when the owner asks; see Rule #1. When they do run, this applies.)

"i cant just wait till the falsification and full regression finish. we can build code ahead and plan while waiting."
Falsification and the full regression run against a frozen copy of the tested build: a git worktree at the tested
commit (`git worktree add <dir> <commit>`), started there, so nothing done meanwhile can change what they test. The
next phase is researched, designed and built in the main working copy at the same time, its patches based on the
tested build. Only the records' numbers wait for the checks; when a check finds a fault, the fix goes into both.

## Standing choices of the owner

- Free, keyless data only, credited; a server without CORS is named, not proxied.
- Industry standards kept as data with their editions, flexible when they change (V167's registry).
- Everything on phone, tablet and desktop. No emojis. No placeholders. Copyrighted text in our own
  words. Project photos and third-party screenshots never committed: the repository is public.
