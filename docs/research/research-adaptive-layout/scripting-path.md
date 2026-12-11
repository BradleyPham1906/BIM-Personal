# The Grasshopper path: plug-and-play Python and node logic that drives the model

2026-12-10. One of four parallel research agents on `00-question.md`; this side tests **H6**. Method:
`docs/research/research-protocol.md`. Experiments: `docs/research/experiments/adaptive-layout/e-s1` to `e-s3`. No
independent second reader has re-checked this note yet (protocol step 9): every finding below that a work order would
use must be re-read before it reaches code.

The owner: "Grasshopper is like a Python module we can plug and play and let the user determine the input and the
variance that can connect to the model."

## 1. H6 and its outcome

**H6.** BimCraft's visual-script and Python add-ons can drive the app's design side (programme, layout, site) through
tools the app offers, so the app does not need to build V232's canvas and a Python runtime of its own.

**Outcome: split.**

- **The Python half holds in mechanism, not in practice today.** BimCraft's Python add-on generates its `cadcraft` module
  at run time from whatever tools the page's `host.control` lists (`bridge.js:5-12`, `prelude.js` `_make`), and BimCraft
  exposes that registry to its page as `window.bimcraftControl` (`assistants-wire.js:38`). The app opens BimCraft in a
  same-origin frame and already reaches into it (`bimcraft-app.js:116, 130-136, 166`). Tools the app registered there
  would show up in Python as typed functions, schema-checked (e-s3). But: nothing registers design tools today; it works
  only over http(s) and only while the BIM mode is loaded (`bimcraft-app.js:24-25, 212-215`); the scripts are kept in the
  browser, not the project (`keep.js:5`); the add-on is off by default (`addon.json`). So the *runtime* need not be
  built again (falsifies "the app needs a Python runtime of its own" for the sealed case), but the tool surface must be.
- **The visual-script half fails.** Its 17 node types are fixed in `nodes.js:25-202`; the model nodes call only six of
  BimCraft's Draw tools through `api.draw` (`nodes.js:125-194`, `bimcraft-api.js:433-485`), which reach the IFC building
  and nothing else; a re-run removes what the last run made and makes it again with new GlobalIds (`main.js:6-8, 99-122`),
  each Draw node its own undo step; every node runs every time (`graph.js:142-169`, no stamps). It cannot reach the
  programme, the layout or the site, and its identity model is the preview-then-bake failure decision 11 rejected. The app
  still needs V230's graph; V232's canvas stays ours, but it should borrow BimCraft's format and lacing.

Confidence: high for what the code does (P, read and, for the engines, run in Node); medium for the "works in practice"
claims about registering tools across the frame (read, not run in a browser: Rule #1).

## 2. Search log

| # | Where | Query or path | Came back | Kept / set aside, why |
|---|---|---|---|---|
| 1 | Repo | `src/js/engine/bim/bimcraft-app.js` (386 lines) | Frame, handoff, bring | Kept: how models pass |
| 2 | Repo | `runtime/bimcraft-app/0.13.0/.../addons/visual-script/` (graph, nodes, main, addon.json) | Whole add-on | Kept, read whole |
| 3 | Repo | `.../addons/python/` (main, scripts, lib/runner, bridge, worker, prelude, addon.json) | Whole runner path | Kept |
| 4 | Repo | grep "add-on API" in the BimCraft runtime | `addons.js` (shared loader), `addons/bimcraft-api.js` (1.0 to 1.7), 10 add-ons citing versions | Kept |
| 5 | Repo | grep `control.tool`, `window.bimcraft*` | `host.js:1143, 1392`, `assistants-wire.js:38`, `agents.js:219` | Kept: the tool registry and its page bridge |
| 6 | Repo | `src/js/engine/{bim,commands,hub,ladybug}` | V215 SDK, V228 keys, V229 grammar, V236 layout, hub, Pyodide | Kept |
| 7 | Repo | `docs/dev/PIPELINE.md` 204, 213, 215, 216, 230-236 | V204 dropped 2026-12-08 | Kept: V230 loses its expression base |
| 8 | Repo | grep docs for "visual script", "bimcraftControl" | No prior note on reusing either add-on | Gap confirmed |
| 9 | raw.githubusercontent.com | mdn/browser-compat-data `webassembly/jspi.json`, `browsers/*.json` | Chrome 137, Firefox 153, Safari 27; release dates | Kept (P) |
| 10 | raw.githubusercontent.com | web-platform-dx/web-features `wasm-jspi.yml(.dist)` | Baseline low 2026-09-14 | Kept (P; derived from BCD, not independent) |
| 11 | api.webstatus.dev | `/v1/features/wasm-jspi` | Same dates | Kept (third copy, same root) |
| 12 | raw.githubusercontent.com | BCD `javascript/builtins/WebAssembly/Suspending.json` | 404 (path does not exist) | Set aside |
| 13 | WebFetch developer.rhino3d.com | Hops guide | Get components, At Most, Min/Max (Player only), caching, parallel, ghhops-server | Kept (P) |
| 14 | raw.githubusercontent.com | mcneel/compute.rhino3d 8.x `ghhops_server/{base,params,component}.py`, `LICENSE.md` | Decorator, param encoding | Kept (P, read as text, MIT per PyPI classifier) |
| 15 | api.github.com | mcneel/compute.rhino3d tree | Refused: "sessions are bound to their configured repositories" | Recorded; used raw paths instead |
| 16 | WebSearch + WebFetch | GH_Component.SolveInstance, ExpireSolution, GH_Path API pages | Verbatim summaries | Kept (P) |
| 17 | WebSearch + WebFetch | Rhino 8 Script component guide | Language-agnostic, `# r:` requirements | Kept (P) |
| 18 | WebFetch primer2.dynamobim.org | Python node page; publish-a-package page (first URL 404, moved) | IN/OUT; pkg.json, versions | Kept (P) |
| 19 | WebSearch + WebFetch help.autodesk.com | Dynamo Player "Is Input" | Steps, supported input types | Kept (P) |
| 20 | docs.blender.org | WebFetch 403; curl with a browser agent 200; manual source on projects.blender.org | Group sockets: default, min, max | Kept (P) |
| 21 | raw.githubusercontent.com | nortikin/sverchok `LICENSE`, `docs/nodes/script/script1_lite.rst` | GPL-3; SNLite header `in name type d= n=` | Kept (P) |
| 22 | raw.githubusercontent.com | specklesystems/speckle_automate_python_example `main.py`, `README.md`, `LICENSE` | pydantic inputs, Docker, release = version | Kept (P) |
| 23 | raw.githubusercontent.com | IfcOpenShell v0.8.0 `ifcopenshell/api/__init__.py` | `run`, listeners, `extract_docs` (node specs from signatures) | Kept (P); note: `extract_docs` reads `.Usecase`, which v0.8's function usecases may no longer have (drift, U) |
| 24 | WebFetch sidefx.com | `assets/versioning.html` 404; `assets/namespaces.html` | `namespace::name::version` | Kept (P) |
| 25 | raw.githubusercontent.com | modelcontextprotocol spec 2025-11-25 `server/tools.mdx` | inputSchema, outputSchema, annotations, structuredContent | Kept (P) |
| 26 | WebSearch | "Pyodide sandbox untrusted ... not a sandbox" | Cyera (DEF CON 34), Grist CVE-2026-24002 (mirror only), NVIDIA blog | Kept Cyera (read), NVIDIA (read, the counter-view); CVE mirror U |
| 27 | WebSearch | Pyodide load time benchmark | No dependable figure | Set aside; measured here instead (e-s1) |

Downloads went to `/tmp/claude-0/dl-script/`, read as text, never run. The only code run was the repository's own
committed runtimes (Pyodide; BimCraft's DOM-free `graph.js` and `bridge.js`) in Node, as experiments.

## 3. Findings

### 3.1 What the app already has (read as code, P)

**How BimCraft is attached.**

- F1. BimCraft 0.13.0 (Apache-2.0) runs in a same-origin `<iframe>` over http(s) only; from `file://` the mode shows a
  link to the web version (`bimcraft-app.js:14-25, 32-36, 209-216`). Confidence high.
- F2. Models pass as IFC files, not as calls: Send writes the building's IFC into BimCraft's handoff store (IndexedDB
  `cadcraft-handoff`, `bimcraft-app.js:80-93`) and reloads the frame at `?handoff=<id>`; Bring clicks BimCraft's Save as
  IFC, catches the download link and commits the bytes as the project's building, one undo (`:154-168, 184-204`); the
  mode re-sends or brings by itself on entry and exit (`:251-280`). Nothing of the programme, layout or site crosses,
  except the site's latitude and longitude written into IfcSite (`:50-76, 139-144`). Confidence high.
- F3. The parent already reaches into the frame's document and window (`contentDocument`, `contentWindow.fetch`,
  button clicks: `:116, 130-136, 166, 226`). So calling a BimCraft page global from the app is the existing practice.

**The add-on API.**

- F4. The loader is shared by every sister app ("the add-on loader every app uses", `addons.js:4-9`): manifest checks
  (`:20-48, 112-140`), `apps: [...]` must include the host app, `api` must share the major and not exceed the minor
  (`:30, 124`), and a base API: `t`, `url`, `storage` (localStorage), `onDeactivate`, `log`, `help`, `ui.panelTab`,
  `rules`, `model`, `ownData`, `ui.busy`, `jobs.run` (`:55-71`). Installed add-ons need a signature unless developer mode
  is on (`:42-44`). Confidence high.
- F5. "World BIM Platform add-on API" is BimCraft's own layer on that loader, versions 1.0 to 1.7
  (`addons/bimcraft-api.js:4, 91`): `model` (read, write as one undo step through the Draw module), `edit`, `mep`,
  `commands`, `props`, `draw`, `rules`, `defaults`, `tools.add` (1.6: add-on assistant tools, behind a kept grant),
  `analysis` (1.7) (`:13-60`). `api.draw` (1.1, contributed by ChimingLu) wraps BimCraft's assistant Draw tools
  (`modelTools`, `agents.js:219`): `tools()`, `run(name, args)`, `made()`, and `remove()` only of what that add-on made
  (`bimcraft-api.js:433-485`). It is BimCraft-specific; the base loader is shared. Confidence high.
- F6. The visual-script add-on: `apps: ["bimcraft"]` only, `api: "1.1"`, permissions `draw`, `model`, author ChimingLu,
  `default: off` (`visual-script/addon.json`). Graph format `{format: 'bimcraft-visual-script', version: 1, nodes: [{id,
  type, x, y, v}], links: [{from, out, to, in}]}`, one link per input (`graph.js:7-12`); limits 500 nodes, 2000 links,
  10,000 items (`:25`); value depth per kind and Dynamo-style "longest" lacing (`:13-15, 26, 114-128`); cycles refused at
  connect (`:84-91`); a failed node blocks only its downstream (`:19, 157`). Every run evaluates every node in order;
  there is no dirty mark or stamp (`:142-169`). Confidence high.
- F7. Its nodes (`nodes.js`): input (number slider with min/max/step, point, text, toggle), math (expression via
  BimCraft's `expr.js`, series, range, item), geometry (rectangle, polygon, move, line), model (levels, walls, floor,
  opening, grid, describe), output (watch). The model nodes call `cx.draw` with `levels_add`, `walls_add`, `floor_add`,
  `opening_add`, `grid_add`, `model_describe` (`:125-194`). The graph is kept in `api.storage` (this browser), exported
  and imported as JSON (`main.js:9, 79-83, 165-199`). Replace removes the last run's elements, then the run makes new ones
  (`main.js:106-113`); Auto re-runs 500 ms after a change (`:123-128`). The editor uses pointer events and the mouse
  wheel for zoom; there is no pinch, and ports are 0.7 rem dots (`main.js:48, 290-358`). Confidence high.
- F8. The Python add-on: `apps` lists eight sister apps (cadcraft, bimcraft, modelcraft, markupcraft, takeoffcraft,
  civilcraft, detailcraft, partcraft), `api: "1.0"`, default off (`python/addon.json`). It needs `host.control.person`
  from the app's host (`main.js:21-33`); CPython 3.14.7 for WASI, `python.wasm` 7,629,964 B and `python-stdlib.zip`
  4,851,661 B, vendored under `assets/vendor/cpython-wasi/3.14.7/` (`main.js:37-40`; sizes checked on disk, e-s1).
- F9. The sandbox (`lib/runner.js:3-12, 81-123`): a fresh interpreter per run in a worker; an in-memory file tree (stdlib,
  `/tmp`) and one device `/dev/cs`; "No network, no real files, no JavaScript reachable from Python, standard library
  only." The one channel is JSON requests on `/dev/cs`; `fd_read` is wrapped with JSPI (`WebAssembly.Suspending`,
  `WebAssembly.promising`) so a host call that awaits looks like a blocking read to Python. A line budget is counted by
  `sys.settrace` every 1000 lines and ends the program from the host, uncatchable by Python (`prelude.js` `_run`,
  `runner.js:98`); Stop terminates the worker (`worker.js`). Confidence high (read); not run here (F21).
- F10. The tool bridge (`lib/bridge.js:36-95`): from tool definitions `{name, group, title, description, inputSchema}` it
  makes Python names and keyword-only signatures, required arguments first, and checks every call's arguments against the
  tool's JSON Schema before the host runs it; groups read, edit, save, export; one undo step per run (`run(label, fn)`).
  `control.person` lists every registered tool, ungated by the Assistants setting because the person started the script
  (`host.js:1209, 1392-1395`). Confidence high; e-s3 ran it.
- F11. Scripts declare their inputs in their header: `# input width: number(1..500) = 100 | Width in mm`, types number,
  integer, text, bool, choice; a form opens before the run; values arrive as `cadcraft.inputs`; `# button:`,
  `# command:` make it a toolbar button or a typed command; plug-in folders of `.py` files (`scripts.js:5-18`, 100 kB per
  script, 100 scripts, 50 plug-in files: `:22-26`). There are **no declared outputs**: a script acts through tools.
  Scripts are kept in browser storage: "No app offers a document-level place for add-on data ... yet" (`keep.js:5`).
- F12. Registering a tool: `host.control.tool({name, group, title, description, inputSchema, run})` returns an
  unregister function (`host.js:1143, 922, 1344`); BimCraft puts the control on its page as `window.bimcraftControl`, "the
  page's scripting bridge ... same tools" (`assistants-wire.js:38`). The `hosts` map behind `getHost` is module-private
  (`host.js:2406-2409`), so this global is the reachable door. A tool registered from the parent page would run the
  parent's function; BimCraft's assistants (Studio, MCP) would see it too, gated by Settings, Assistants.
- F13. BimCraft already has a programme-to-massing generator as tools: `massing_describe`, `massing_add`, `massing_option`
  ("Massing options for a room program": bar, block, tower, L, U; deterministic: "Same input, same answer")
  (`agents.js:345-372`, `program-mass.js:1-20`). It overlaps V213's massing and V234's programme; the other agents' notes
  should weigh it.

**The app's engine side.**

- F14. V215's Flows and Apps (`commands/flows.js`, `flows-panel.js`): a per-object node graph of `value`, `sum`,
  `double`, `mul`, ordered deterministically with cycles refused (`flows.js:8-84`), Apply writes one output to one
  parameter, one undo (`flows-panel.js:12-18`); Apps on another origin in a sandboxed frame, reached only by checked
  postMessage, commands `snapshot`, `select`, `toast` (`flows-panel.js:23, 179, 194-210`; `bimSdkCheck`, `flows.js:140-162`).
  This is the app's own tool surface today: read-only, three commands, no JSON Schema per command. Confidence high.
- F15. V228's generated elements (`bim/generated-elements.js`): keys `gen|rule:ix/rule:ix` (`:10-22`), reconcile into
  update, create, remove (`:33-55`), overrides applied, dormant or listed (`:58-70`). This is exactly what a scripted or
  graph generator needs to update in place; BimCraft's Replace has no equivalent.
- F16. V229 (`split-grammar.js`), V236 (`program-layout.js`, e.g. `bimPlBayWidth`) and the programme graph
  (`program-graph.js`) are pure functions on plain data, "none uses another file's names" (their headers): each can be
  wrapped as a tool with an input schema without touching its code.
- F17. `dependency-graph.js:2-25` (V50) derives edges from the live model each time and propagates in order with cycles
  reported; it is the propagation V230 joins to. V204's expressions, on which V230 was planned, were **dropped** on
  2026-12-08 (PIPELINE row 204); V230 needs another expression base (V215's ops are four; BimCraft's `expr.js` is not
  ours).
- F18. Pyodide 0.29.5 is committed (`runtime/pyodide/0.29.5`: `pyodide.asm.wasm` 8,647,684 B, `python_stdlib.zip`
  2,424,003 B, `pyodide.asm.js` 1,074,322 B, numpy 2.2.5 wheel 2,823,762 B) and run in a classic worker for Ladybug
  (`ladybug/runtime.js:5-22`), boot and run timeouts 180 s each. Its lock file lists shapely, scipy, networkx and sympy,
  but **only numpy's wheel is committed** (e-s1); shapely would have to be vendored under the library rule.
- F19. The hub (`hub/hub.js:14-24`) routes capabilities between blocks so nothing is duplicated (the owner,
  2026-11-30). There is no app-side registry of tools with input schemas; `hub/craft-tools.js` is a search list of the
  sister apps' toolbar items, not callable tools.

### 3.2 How the established tools do it

| Tool | Declared interface | Packaging, versions, sharing | Level |
|---|---|---|---|
| Grasshopper | A component's inputs and outputs are typed params with access item, list or tree; `SolveInstance` is "called (successively) from within ComputeData" once per item combination; `ExpireSolution` erases caches and expires everything downstream, `recompute` re-solves at once; data trees address items by `GH_Path`, "a series of integers, each one ... an index in a branch structure" | `.gh` documents, user objects, Yak packages (packages not read here, U) | P (API pages) |
| Rhino 8 Script component | One component for Python 3, IronPython, C#; inputs and outputs added on the component; package requirements in the source (`# r: numpy`) | Script stored with the definition; pip on demand | P (guide) |
| Hops / Rhino.Compute | A definition is a function: Get components are inputs (name, prompt, At Least / At Most, tree access, min and max "only in the Grasshopper Player", presets); Context Bake / Print are outputs; runs on local or remote Compute; cache in memory or on server; one parallel process per branch | Separate `.gh` files or a Python server (`ghhops-server`, MIT: `@hops.component("/uri", inputs=[HopsNumber(...)], outputs=[...])`, encoded as `{Name, ParamType, AtLeast, AtMost, Default}`) | P (guide, code) |
| Dynamo | Nodes; the Python Script node takes `IN[0..n]` and returns `OUT`; Player shows nodes marked "Is Input" (number, slider, boolean, string, file path, levels, selections ...) and "Is Output" | Packages through the Package Manager, `pkg.json`, "Publish Version ... a higher version", several versions kept | P (primer, Autodesk help) |
| Blender Geometry Nodes | The group interface: input and output sockets with type, description, default ("used when nothing is connected"), min and max for the UI control; a node group asset becomes a modifier with those inputs | Node group assets in asset libraries | P (manual source) |
| Sverchok (GPL-3) | SNLite script node: a triple-quoted header `in name type d=default n=nesting`, `out name type`, then Python | Exported as JSON gists with `include` dependencies | P (docs, licence) |
| Speckle Automate | A Python function `automate_function(context, inputs)`; inputs a pydantic model (its JSON Schema drives the form; `SecretStr` for secrets); runs on a model version, attaches results to objects, marks the run | A Docker image built by CI; a GitHub release is a new version | P (template code) |
| IfcOpenShell / Bonsai | `ifcopenshell.api.run("module.usecase", file, **settings)` with pre and post listeners; `extract_docs` turns a usecase's signature and docstring into a node spec (inputs with types and defaults, one output) | LGPL-3 Python; Bonsai is the Blender add-on | P (code); `extract_docs` drift U |
| Houdini digital assets | A parameter interface; the type name `[namespace::]name[::version]` so "previous versions of the asset co-exist with the current version", because a new one "might have a different interface that would break channel references" | `.hda` files | P (SideFX docs) |
| MCP (BimCraft's tool shape) | `name`, `description`, `inputSchema` (JSON Schema), optional `outputSchema`, `annotations`; results may carry `structuredContent` | A server lists its tools | P (spec 2025-11-25) |

- F20. **What makes a definition plug and play**, common to all of them (confidence high, seven independent hosts): (1) a
  declared interface separate from the body: named, typed inputs with a default and, for numbers, a range; named, typed
  outputs; (2) the body is a pure function of the inputs and the model it reads, so the host can cache and re-run; (3) a
  stable identity and a version in the name or the package (Houdini's `::version`, Dynamo's package versions, Speckle's
  releases), with old versions able to coexist; (4) the interface becomes a form for people who never open the graph
  (Dynamo Player, Grasshopper Player through Hops' Get components, Geometry Nodes modifiers, BimCraft's `# input` form).
  The interface is written in four ways: decorators (Hops, Speckle), header comments (SNLite, BimCraft `scripts.js`),
  socket lists in a panel (Geometry Nodes, Grasshopper), JSON Schema (MCP, Speckle's pydantic). JSON Schema is the one
  the app's existing surfaces can share (BimCraft's tools already use it; V215 checks arguments by hand).
- F21. Where they run: on the host's own machine with full access (Grasshopper, Dynamo, Script component), on a server
  (Hops remote, Speckle Automate in Docker), or in the host's own process (Geometry Nodes, Sverchok). **None of them
  sandboxes a user script** in the desktop case; the browser forces the question (3.3).

### 3.3 Python in the browser

- F22. **JSPI is Baseline (newly available) since 2026-09-14**: Chrome and Edge 137 (2025-05-27), Firefox 153
  (2026-07-21), Safari and iOS Safari 27 (2026-09-14) (MDN BCD `webassembly/jspi.json`; web-features `wasm-jspi.yml.dist`;
  webstatus.dev). The three copies share one root (BCD), so it is P from the compatibility data, not from three browser
  tests. BimCraft's comment "Needs JSPI: Chromium 137+" (`runner.js:11`) is out of date in the useful direction. A device
  that cannot update to Safari 27 (older iPads) cannot run the sealed runner. Confidence high for the dates; medium for
  real devices (none tested here).
- F23. Node 22.23.5 (V8 12.4) has neither `WebAssembly.Suspending` nor `WebAssembly.promising`, with or without
  `--experimental-wasm-jspi` (measured): BimCraft's runner cannot be timed here; its header names Node 24.
- F24. **Pyodide's cold start, measured** (e-s1, Node 22, 4-core Xeon 2.1 GHz, three runs, files on local disk): 2312,
  1566, 1573 ms; a small definition's first call 2 to 4 ms, a re-run 0.5 to 1 ms; loading numpy 786 to 1056 ms. A browser
  adds the download (about 12 MB of core files, numpy 2.8 MB more) and a phone is slower: the app's own 180 s timeouts
  say how far apart devices can be. No dependable published figure was found (search 27). Confidence medium (one machine,
  Node not a browser).
- F25. **Pyodide is not a sandbox, measured** (e-s2): by default a script reaches `js.fetch` and `js.process`;
  `loadPyodide({jsglobals: {}})` hides `js.fetch`, but `pyodide_js.constructor.constructor('return ...')()` still returns
  live `fetch` and `process` (the Function constructor of any JS proxy). `socket` and `urllib` fail in Node ("Host is
  unreachable"), so the door is the JavaScript bridge, not Python's networking. Independent confirmation: Cyera's DEF CON
  34 research (2026-08-07) on seven products that sandboxed with Pyodide import blocklists and were escaped through
  `ctypes` and Emscripten exports; their advice: "Treat Python-level restrictions as an additional control, not the sole
  boundary". The counter-view (NVIDIA, 2024-12-16) holds that browser Pyodide "inherit[s] all of the security benefits of
  a browser sandbox" — true of the user's machine, but it does not discuss the JS bridge; in the app, a Pyodide worker on
  the app's origin can read the origin's IndexedDB (projects, the handoff store) and send it anywhere. Confidence high.
- F26. **CPython for WASI as BimCraft builds it is sealed by construction**: its only imports are WASI's
  (`runner.js:107-116`), there is no JavaScript bridge to climb, and the one device answers only `job`, `error`, `budget`,
  `tool` (`:92-104`). It has the standard library only: no numpy, no shapely (`addon.json` "honesty"). Confidence high
  (read; not run, F23).
- F27. The interface contract that fits the app (worked out here from F10, F11, F15, F20; e-s1 shows the shape runs): a
  definition declares inputs (JSON Schema types with `minimum`, `maximum`, `default`, `enum`) and outputs; outputs that are
  elements carry a key of V228's form, built from the definition's id and the item's semantic index
  (`bay-rooms|bay:0` ...), so a re-run with changed inputs yields the same keys where the same places exist and
  `bimGelReconcile` updates in place (e-s1 run A and B: same four keys for widths 24 and 25). Level: U (our design, to be
  specified and tested in a work order).

### 3.4 Experiments (scripts in `docs/research/experiments/adaptive-layout/`)

| Id | Measures | Result |
|---|---|---|
| e-s1 `e-s1-python-runtimes.mjs` | JSPI in Node 22; Pyodide cold start, numpy load, a keyed definition run twice; what the lock lists and what is committed | No JSPI; 1.6 to 2.3 s cold, 0.5 to 4 ms per run, numpy 0.8 to 1.1 s; keys stable across inputs; shapely listed but not committed |
| e-s2 `e-s2-pyodide-reach.mjs` | What Python reaches in Pyodide, default and with `jsglobals: {}` | `fetch` and `process` reachable in both (the second through the Function constructor) |
| e-s3 `e-s3-bimcraft-engines-as-libraries.mjs` | BimCraft's `bridge.js` on an app tool (V236's bay-width contract); `graph.js` with a node type not in `nodes.js` | Python signature `layout_bay_width(areas: list, depth: float, bmin=None, bmax=None)`; a bad argument refused by the schema check; `graph.js` accepts any node list, but nothing in it keeps identity across runs (ids g1..g4 then g5..g8: identity is the nodes' job, and BimCraft's Draw nodes make new GlobalIds) |

Raw output is printed by each script (JSON); run them again to reproduce. Environment: Node v22.23.5, Linux, 4 cores.

## 4. The alternatives compared

Criteria, stated before the table: **(1)** what users can do (inputs, variance, their own logic); **(2)** reach: does it
drive the design model (programme, layout, site, generators) and not only BimCraft's building; **(3)** identity: re-runs
update in place with V228 keys and stored overrides (decision 11: no preview-then-bake); **(4)** phone and tablet;
**(5)** offline and `file://` (the one-file build); **(6)** security of user code; **(7)** effort; **(8)** duplication with
BimCraft (the owner's "must not have anything duplicate", hub.js); **(9)** contract fit (ES5 in `src/`, libraries
pinned, on demand, behind an adapter).

| | (a) Build V232 our own canvas, as planned | (b) Adopt BimCraft's add-ons for the design side, the app exposing design tools | (c) Both editors on one declared-interface definition format | (d) Pyodide Python nodes inside V230's graph |
|---|---|---|---|---|
| (1) Users | Nodes and sliders over our generators; no user code | Python with typed tools and forms (strong); BimCraft's 17 fixed nodes, no design nodes | Forms, our nodes, and Python scripts, all as definitions with the same interface | Python with numpy (and shapely if vendored) inside the graph |
| (2) Reach | Full | Python: full once tools are registered in the frame (F12); visual script: building only (F7) | Full | Full |
| (3) Identity | Built for V228 | None: Replace removes and remakes (F7); Python acts through tools, so identity depends on the tools | Built for V228; Python outputs keyed (F27) | Possible (F27), same as (c) |
| (4) Phone | The form in Properties; canvas tablet and up (decision 11) | Script buttons with forms work; code editing and the canvas (no pinch, 0.7 rem ports) poor | Form everywhere; canvas tablet up; scripts run from their form | As (a) |
| (5) Offline / file:// | Yes | No: BIM mode is http(s) only (F1); runtime fetched or kept on the device (F8) | Our editor yes; Python only where the WASI runtime loads (a worker from a classic script: to prove) | Pyodide's runtime loads from Pages on `file://` (`runtime.js` `bimLbBase`) |
| (6) Security | No user code | Sealed WASI, line budget, one channel (F9, F26) | The same sealed runner, reused | **Not sealed** (F25): needs an extra boundary (an opaque-origin frame with a strict CSP) to be safe |
| (7) Effort | V230 + V232 as researched | Low for a prototype (register tools via `window.bimcraftControl`), but tied to the frame's lifetime | V230 + V232 + a tool registry + an adapter to BimCraft's runner (it is DOM-free, Apache-2.0, already vendored) | V230 + a Pyodide node + the boundary |
| (8) Duplication | A second node editor beside BimCraft's | None new | One runtime (BimCraft's), one format; two canvases remain (theirs on the building, ours on the design) | A second Python runtime for user code beside BimCraft's |
| (9) Contract | ES5, ours | BimCraft's code is ES2020 modules; usable only inside its frame | Runner as a pinned library loaded on demand behind an ES5 adapter (the three.js pattern) | Pyodide already pinned; fits |

**Recommendation: (c).** It is the only column that passes (2), (3) and (6) together. (b) fails (3) and (5) and, for nodes,
(2); (d) fails (6) unless a second boundary is built, and it duplicates a runtime the platform already has sealed. (a)
alone leaves the owner's "Python module we can plug and play" unanswered.

What would change it: if the WASI runner cannot be loaded as a classic-script library in the app's own worker (to prove
in a work-order experiment), (c)'s Python runs inside the BIM frame only, as (b)'s prototype, until it can; if numpy or
shapely become a hard need for user scripts, Pyodide in an opaque-origin frame with `connect-src 'none'` (d's boundary)
becomes the second runtime, and that frame must be measured before it is trusted.

## 5. What V230 and V232 should become

- **A tool registry in the app (new, before V230; small).** Every design function a definition may call is registered
  once as `{name, group: read|edit, title, description, inputSchema, outputSchema, run}` (MCP's tool shape, part 3.2,
  as BimCraft's tools are): programme (`program-graph.js`), layout (`program-layout.js`), split grammar, massing
  (`site-tools/massing.js`), site reads. V215's `BIM_SDK_CMDS` (`snapshot`, `select`, `toast`) becomes three entries of
  it, and its sandboxed Apps reach the same list by the same checked postMessage. Edit tools run as one undo step per
  run. The registry is ES5 and can be mirrored into BimCraft's frame with `window.bimcraftControl.tool(...)` when the
  BIM mode is loaded, so BimCraft's Python (and its assistants, under their own gate) see the design side at once: the
  owner's sister-app reuse, with no change to BimCraft.
- **A definition format (the plug-and-play unit).** JSON: `{format: 'design-definition', id: 'namespace::name', version:
  'semver', inputs: {name: JSON Schema with default, minimum, maximum, enum, description}, outputs: {name: {type,
  kind?}}, body: {kind: 'graph' | 'rules' | 'python', ...}}`. Taken from: Houdini's versioned names, Hops' and Geometry
  Nodes' input ranges, Dynamo Player's "Is Input", BimCraft's `# input` header (a Python body may keep writing its
  interface as header lines; the app parses them into this JSON). The form in Properties (decision 11) is generated from
  `inputs`; the canvas shows the same; Hub (V216) shares the file; an older version stays usable beside a newer one.
- **V230, the model graph.** Its node types are the registry's tools plus `rules` bodies (V229) and `python` bodies, each
  with the definition interface. It keeps the plan: dirty marks downstream, one recompute per node in order, skip when the
  input stamps are unchanged (Grasshopper's expiry, which BimCraft's `graph.js` lacks), cycles refused at connect.
  Outputs that are elements carry V228 keys and go through `bimGelReconcile` and the overrides, never remove-and-remake.
  Its expression nodes need a new base now that V204 is dropped (F17): decide between V215's four ops grown to a small
  safe expression language, or an expression tool in the registry. Lacing: adopt Dynamo's "longest", as BimCraft's
  `graph.js:114-128` already does, so graphs mean the same in both editors.
- **V232, the canvas.** Stays our own ES5 editor (decision 8 stands: BimCraft's editor is ES2020, building-only, mouse-wheel
  zoom, small ports). It reads and writes the definition format; it imports a `bimcraft-visual-script` v1 graph (format,
  nodes, links as in `graph.js:7-12`), mapping BimCraft's input and math nodes to ours and its six Draw nodes to registry
  tools, so a graph made in BIM mode can be brought to the design side. Pinch zoom and 44 px ports for tablets.
- **Python nodes.** Run on BimCraft's sealed CPython-for-WASI runner and its bridge (Apache-2.0, already vendored at
  `runtime/bimcraft-app/0.13.0/.../addons/python/lib/` and `assets/vendor/cpython-wasi/3.14.7/`), registered under the
  library rule (pinned by size and SHA-256 in `MANIFEST.json`, loaded on first run, behind an adapter in
  `src/js/engine/<feature>/`). A Python body returns its declared outputs as JSON (`{"rooms": [{key, kind, outline}]}`)
  and calls registry tools for anything it reads. Not Pyodide for user code (F25); Pyodide stays for Ladybug.

## 6. Edges

- **Security.** The sealed runner's only door is the tool registry, so the registry decides what a script can do: edit
  tools need the person's run (BimCraft: `session.person`, `host.js:1209`); a definition from Hub (shared by another user)
  should open with its interface and body shown and run only when the person runs it, never on file open (BimCraft's
  rule, `python/main.js:8-10`). Tools that return the person's data (names, addresses) are fine inside the worker, which
  has no network; any tool that writes outside the model (export, save, network) stays out of the script group.
- **Determinism.** BimCraft's model.write demands "no clocks, no random numbers" because Redo re-runs `fn`
  (`bimcraft-api.js:20-24`); the same rule for definitions: a random input is a declared seed input. Keys from semantic
  indexes, not output order (Lipp 2019, round one; Rhino.Inside.Revit's reported output-index tracking, U).
- **Long runs.** The line budget (`prelude.js`) and Stop (terminate the worker) exist; a graph run needs a time budget per
  node and Auto's debounce (BimCraft: 500 ms) so dragging a slider does not queue runs. Pyodide's cold start (F24) and the
  WASI runtime's first load are paid once per session; first-run cost on a phone is not measured.
- **Undo.** One definition run is one undo step (BimCraft Python: one per run; BimCraft visual script: one per Draw node,
  which is the wrong grain for a graph).
- **Sharing.** A definition is a file (Hub V216 shares files per element with hashes); a tool it names that the
  receiver's app version lacks must refuse at load with the missing name, as BimCraft's bridge does
  (`pyhost.tool.missing`).
- **API versions.** The registry carries a version; a definition states the version it needs, refused on a newer major,
  as `addons.js:124` does for add-ons (same major, minor not newer). Tool renames go through aliases, never silent.
- **Browsers.** The sealed runner needs JSPI (F22): an older Safari gets the form and graph, not Python, with the reason
  shown. `file://`: the WASI worker's loading from a one-file page is not proven.

## 7. Still open (U)

1. Whether BimCraft's runner, worker and bridge (ES modules) can be turned into a classic-script bundle the app's ES5
   code starts in a worker, from Pages and from `file://` (as three.js was, `tools/three`). Needs an experiment.
2. Registering a tool through `window.bimcraftControl` from the parent page and calling it from BimCraft's Python: read,
   not run in a browser (Rule #1). The cross-realm `run` (a parent function called from the frame's dispatcher) should
   work same-origin; to confirm.
3. CPython-for-WASI and Pyodide cold starts in browsers and on a phone; neither runner measured in a browser here.
4. Firefox 153's and Safari 27's JSPI behaviour with BimCraft's runner specifically (compatibility data only).
5. Grasshopper's Yak packages and the `.gh` storage of Script component code: not read.
6. IfcOpenShell's `extract_docs` against v0.8's function-style usecases (drift suspected, not checked).
7. Grist's CVE-2026-24002: seen only on a mirror.
8. Whether the owner wants BimCraft's own assistants (Studio, MCP) to see the design tools once they are registered in the
   frame, or only its Python add-on (the registry can filter).
9. No independent second reader yet (protocol step 9).

## 8. References (all read 2026-12-10)

| Source | URL or path | What was read | Level |
|---|---|---|---|
| The app, BIM mode | `src/js/engine/bim/bimcraft-app.js` | whole | P |
| The app, V215 | `src/js/engine/commands/flows.js`, `flows-panel.js` | whole / 1-24, 185-255 | P |
| The app, V228, V229, V236, V50 | `src/js/engine/bim/generated-elements.js`, `split-grammar.js`, `program-layout.js`, `dependency-graph.js` | whole / heads | P |
| The app, Pyodide | `src/js/engine/ladybug/runtime.js` 1-60, `rays.js` 13-25, `runtime/pyodide/0.29.5/` and `pyodide-lock.json`, `runtime/MANIFEST.json` | as cited | P |
| The app, hub | `src/js/engine/hub/hub.js` 1-40, `craft-tools.js` 1-5 | heads | P |
| PIPELINE | `docs/dev/PIPELINE.md` rows 204, 213, 215, 216, 230-236 | rows | P |
| Round one and two | `docs/research/research-algorithmic-design.md` 10a, 11 | parts | P |
| BimCraft loader | `runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/addons.js` 1-140 | header, manifest check | P |
| BimCraft add-on API | `.../addons/bimcraft-api.js` 1-91, 405-500, 517-561 | header, drawApi | P |
| BimCraft wiring | `.../addons-wire.js`, `.../assistants-wire.js` 1-40 | whole / head | P |
| BimCraft host | `.../host.js` 1-66, 922, 1136-1160, 1209, 1385-1400, 2406-2420 | control, person, getHost | P |
| BimCraft agents | `.../agents.js` 219-592 (tool names), 345-372; `program-mass.js` 1-20 | tools | P |
| Visual script | `.../addons/visual-script/{addon.json,graph.js,nodes.js,main.js}` | whole | P |
| Python add-on | `.../addons/python/{addon.json,main.js,scripts.js 1-60,keep.js,lib/runner.js,lib/bridge.js,lib/worker.js,lib/prelude.js}` | whole or as cited | P |
| CPython WASI files | `runtime/bimcraft-app/0.13.0/assets/vendor/cpython-wasi/3.14.7/` | sizes, LICENSE present | P |
| MDN BCD | https://raw.githubusercontent.com/mdn/browser-compat-data/main/webassembly/jspi.json ; `browsers/{chrome,firefox,safari}.json` | support, release dates | P |
| web-features | https://raw.githubusercontent.com/web-platform-dx/web-features/main/features/wasm-jspi.yml.dist | baseline | P (same root as BCD) |
| webstatus.dev | https://api.webstatus.dev/v1/features/wasm-jspi | implementations | P (same root) |
| Hops guide | https://developer.rhino3d.com/guides/compute/hops-component/ | whole (fetch digest) | P |
| ghhops-server | https://raw.githubusercontent.com/mcneel/compute.rhino3d/8.x/src/ghhops-server-py/ghhops_server/{base,params,component}.py ; README.md ; PyPI JSON (MIT classifier) | decorator, encode | P |
| Grasshopper SDK | https://developer.rhino3d.com/api/grasshopper/html/M_Grasshopper_Kernel_GH_Component_SolveInstance.htm ; .../M_Grasshopper_Kernel_GH_DocumentObject_ExpireSolution.htm ; .../T_Grasshopper_Kernel_Data_GH_Path.htm | descriptions | P |
| Rhino 8 Script component | https://developer.rhino3d.com/guides/scripting/scripting-component/ | inputs, `# r:` | P |
| Dynamo primer | https://primer2.dynamobim.org/8_coding_in_dynamo/8-3_python/1-python ; https://primer2.dynamobim.org/1_developer_primer_intro/3_developing_for_dynamo/4_publish_a_package | IN/OUT; publishing | P |
| Dynamo Player | https://help.autodesk.com/cloudhelp/2024/ENU/Civil3D-Dynamo/files/Dynamo_Player/dynamo_player_require_input.html | Is Input, types | P |
| Blender manual | https://projects.blender.org/blender/blender-manual/raw/branch/main/manual/interface/controls/nodes/groups.rst | group sockets | P |
| Sverchok | https://raw.githubusercontent.com/nortikin/sverchok/master/docs/nodes/script/script1_lite.rst ; LICENSE | SNLite header; GPL-3 | P |
| Speckle Automate | https://raw.githubusercontent.com/specklesystems/speckle_automate_python_example/main/{main.py,README.md,LICENSE} | function, inputs, release | P |
| IfcOpenShell | https://raw.githubusercontent.com/IfcOpenShell/IfcOpenShell/v0.8.0/src/ifcopenshell-python/ifcopenshell/api/__init__.py | run, listeners, extract_docs | P |
| Houdini | https://www.sidefx.com/docs/houdini/assets/namespaces.html | name::version | P |
| MCP | https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/docs/specification/2025-11-25/server/tools.mdx | tool fields | P |
| Cyera | https://www.cyera.com/research/sandcastles-not-sandboxes-how-one-architectural-flaw-exposed-seven-products | finding, advice (2026-08-07) | S (a researcher's account; matches e-s2) |
| NVIDIA | https://developer.nvidia.com/blog/sandboxing-agentic-ai-workflows-with-webassembly/ | the counter-view (2024-12-16) | S |
| Grist CVE-2026-24002 | https://vulners.com/search/tags/Deno%20mitigation (search result only) | title | U |
| Experiments | `docs/research/experiments/adaptive-layout/e-s1-python-runtimes.mjs`, `e-s2-pyodide-reach.mjs`, `e-s3-bimcraft-engines-as-libraries.mjs` | run here | P (measured) |

Refused or failed: api.github.com for mcneel/compute.rhino3d (session-bound refusal); docs.blender.org through WebFetch
(403; curl with a browser user agent answered 200); sidefx.com `assets/versioning.html` (404); a moved Dynamo primer page
(404); BCD `javascript/builtins/WebAssembly/Suspending.json` (404, no such path). No proxy refusals.

## After the independent check (2026-12-11)

`independent-check.md`: BimCraft's visual script has **19** node types, not 17 (4 input, 4 math, 4 geometry, 6 model,
1 output, as F7's own list names them). Nothing else in this note changed; every file:line citation, the JSPI support
(Chrome 137, Firefox 153, Safari 27) and the Pyodide escape (re-run offline) were confirmed.
