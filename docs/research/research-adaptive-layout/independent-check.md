# Adaptive layout: the independent check (protocol step 9)

2026-12-11. The second reader for the four topic notes of `00-question.md`: `layout-algorithms.md`,
`boundaries-reuse-stacking.md`, `landscape-automation.md`, `scripting-path.md`. Method: `../research-protocol.md`, step 9
of "Research as a scientist does it". The notes' wording was not trusted. Every fact below was re-read at its source, or in
another dependable copy when the cited one was unreachable. Numbers were re-derived where they could be. Every experiment
script was run again. Nothing in the topic notes or elsewhere in the repository was edited.

Environment: Node v22.23.5, Python 3.13 (`python3 -I`), Linux, 4-core Intel Xeon 2.10 GHz. Downloads were kept in
`/tmp/claude-0/dl-check3/` and read as text: `highs@1.16.0`, `javascript-lp-solver@1.2.0` and `yalps@0.6.4` from npm (to
run e02 to e04), plus PDFs and pages. Up to three HiGHS runs shared the machine at once, so time-limited results ran under
load (see 2.2).

Levels are those of the protocol: P (read in the source or measured here), S (a dependable secondary copy), U.

## 1. Summary

- Facts checked: **70** (21 layout, 6 layout experiments, 11 boundaries, 12 landscape, 20 scripting). **CONFIRMED 65**
  (two of them narrower or with a caveat: X3, B10), **NOT CONFIRMED 3** (G2, G9, S8), **UNREACHABLE 2** (B8, S20).
- Experiment scripts: **12 of 12 run**. Nothing was missing and no network was needed. The deterministic scripts
  reproduce their recorded numbers exactly. The exceptions are wall-clock times and HiGHS's 5 s rows when other solves
  share the machine (part 3).
- The NOT CONFIRMED items go back to U until their note is corrected. Part 4 gives each correct value, and the wording
  fixes for X3 and B10.

## 2. The facts

### 2.1 Layout algorithms (`layout-algorithms.md`)

| # | Fact as the note states it | What was checked | Source read | Level | Result | Note |
|---|---|---|---|---|---|---|
| L1 | Muther's values: A 4, E 3, I 2, O 1, U 0, X -1; XX -2, -3, -4 | Conventions panel of the capsule summary | RMA SLP capsule summary, 4th ed. 2015, richardmuther.com PDF (200, 149 KB) | P | CONFIRMED | The panel reads "XX -2,-3,-4,?". The value of X in the evaluation column is "?", not -1. |
| L2 | ALDEP's values: A 64, E 16, I 4, O 1, U 0, X -1024 | Table 17.21; Nanda's table | Goetschalckx ch. 17 (gatech PDF); Nanda VT report, p. at line 1255 of the text | S (two copies agree) | CONFIRMED | |
| L3 | ALDEP counts a corner touch as adjacency | Text of ch. 17 | Goetschalckx ch. 17 ("corner adjacency is sufficient") | S | CONFIRMED | |
| L4 | CORELAP: TCR_i = sum of rel_ij with A 6, E 5, I 4, O 3, U 2, X 1 | Eq. 17.1, Table 17.25 | Goetschalckx ch. 17 | S | CONFIRMED | |
| L5 | CORELAP selection: highest TCR first (ties: larger area, then smaller index). Then the levels from A down, over the placed departments in order of entry. One candidate enters; with several, highest TCR, then area, then index | Steps 2 to 6, Algorithm 17.1 | Goetschalckx ch. 17 | S | CONFIRMED | |
| L6 | CORELAP placement: the highest adjacency score with the user values. Ties: the longest boundary with placed departments, then the first position clockwise from the top left. User values: mandatory 1024, A 64, E 16, I 4, O 1, U 0, X -1024 | "Location procedure", Table 17.26 | Goetschalckx ch. 17 | S | CONFIRMED | |
| L7 | CORELAP example: TCR 19, 22, 14, 19, 23, 22, 17 | Table 17.27 | Goetschalckx ch. 17 | S | CONFIRMED | e01 also reproduces it (part 3). |
| L8 | CRAFT: the candidates are departments of equal area or adjacent ones. The estimate swaps centroids. An exchange with a positive estimate is made unit square by unit square, and kept if the actual saving is positive | "Selection Procedure", steps 1 and 2, "Location procedure" | Goetschalckx ch. 17 | S | CONFIRMED | The text only says a positive estimate is executed. "The best estimate" comes from the worked example, which takes the largest. |
| L9 | CRAFT example: initial score 815; exchange D-H (4-8) estimate 90, actual 60, giving 755; C-H (3-8) 15, giving 740; no improving 2-way exchange in iteration 3 | Example text and Tables 17.30, 17.31 | Goetschalckx ch. 17 | S | CONFIRMED | |
| L10 | QAP nug12 optimum is 578 | QAPLIB's solution file in a copy. The data were re-read from a second copy and the cost recomputed | qaplib.mgi.polymtl.ca: 502 (unreachable). nug12.sln as copied in the R package `qap` (raw.githubusercontent.com/mhahsler/qap): "12 578", permutation 12 7 9 3 4 8 11 1 5 6 10 2. nug12.dat from coral.ise.lehigh.edu | S (two copies) + P (recomputed) | CONFIRMED | Recomputed here: sum a_ij b_p(i)p(j) = 578 with the copy's permutation (the transposed reading gives 784). |
| L11 | HiGHS-js `highs` 1.16.0: MIT ("(c) 2023 highs-js, (c) 2026 HiGHS"), published 2026-11-20 | LICENSE, package.json, npm registry `time` | npm tarball; registry | P | CONFIRMED | |
| L12 | highs.wasm 3,985,864 B (1,358,213 B gzipped); highs.js 168,538 B; tarball sha256 633fafdf...f9af3 | Measured | the installed package; `npm pack` | P | CONFIRMED | The sha256 is 633fafdf73e751d83c804ed5ae780404a340b82741e5af099a6e5a9ef3b19af3 in full. 1,358,213 is gzip's default level; `-9` gives 1,354,636. |
| L13 | HiGHS solves LP, MILP and convex QP, not mixed-integer QP | README "What can it solve?" | highs README | P | CONFIRMED | "It does not handle general nonlinear models or mixed-integer quadratic programs." |
| L14 | HiGHS itself is MIT | LICENSE.txt | raw.githubusercontent.com/ERGO-Code/HiGHS/master/LICENSE.txt | P | CONFIRMED | |
| L15 | highs-js is single-threaded and offers setSolution, mip_improving_solution_save, mip_max_improving_sols, time_limit, mip_rel_gap | README lines 136-137; types.d.ts | highs package | P | CONFIRMED | |
| L16 | javascript-lp-solver 1.2.0 is Unlicense; browser module 356 KB | LICENSE, package.json, dist | npm package | P | CONFIRMED | `index.browser.mjs` is 356,124 B. |
| L17 | YALPS 0.6.4 is MIT; its README says "a few hundred" integer variables at most and recommends glpk.js | package.json, README line 137 | npm package | P | CONFIRMED | |
| L18 | glpk.js 5.0.0 is GPL-3.0 | package.json, LICENSE | npm registry (`npm view`) and the tarball in `/tmp/claude-0/dl-layout/` | P | CONFIRMED | |
| L19 | With the topology fixed (every L, R, B, T and cK fixed), the MILP of section 5 becomes a pure LP | `buildLP` in `layout-milp.mjs` read line by line | the experiment's code | P | CONFIRMED | Every constraint is linear in x, y, w, h, s and d once the binaries are fixed. The area cut h + (a/wk^2) w >= 2a/wk is the tangent of h = a/w at wk, so it is a linear outer approximation. A fixed binary becomes a bound (`v <= b <= v`) and no `Binaries` section is written. HiGHS returned status 7 (optimal LP) at every fixed step. |
| L20 | Section 5 states the model as the code builds it: M = 2 max(W, H); ub = min(sqrt(a beta), W, H), lb = a/ub; K = 6 cuts; g = 0.5 for X; door 1.0; mu on sum(w + h); room 0 in the lower-left quadrant | `buildLP` | the experiment's code | P | CONFIRMED | One omission: the A pairs are rewarded in the objective too, with weight 4. Section 5 lists only E, I and O as weighted (3, 2, 1). |
| L21 | Huchette et al.: CPLEX 12.6, 4 h limit; Gurobi 6.0 "not competitive"; Bazaraa75-2 and Bozer91 unsolved, best gaps 25.5 % and 21.7 % | Section 8 and Table 1 | arXiv 1602.07760v1 | P | CONFIRMED | |

### 2.2 Layout experiments re-run (H2, H3)

| # | Claim | Re-run | Level | Result | Note |
|---|---|---|---|---|---|
| X1 | house8 is optimal at 94.67 after 241 s (600 s limit) | Optimal 94.67, bound 94.68, 107,843 nodes, 233.4 s | P | CONFIRMED | The node count is identical, so the search is deterministic. Only the time differs. |
| X2 | 60 s results: house8 94.42 (gap 33 %), clinic12 116.80 (gap 118 %), office20 no layout | 94.42 (32.7 %), 116.80 (117.6 %), no layout (bound 287.79) | P | CONFIRMED | |
| X3 | 5 s results: house8 68.83 (gap 110 %); clinic12 51.61 (gap 496 %, 5/12 desired); office20 no layout | **Alone on the machine, twice:** house8 68.83 (gap 109.9 %, 6/7) both times; clinic12 51.69 (gap 494.7 %, 6/12 desired, area error 14.6 %) both times. **With two other solves running:** house8 52.75 (gap 181 %), and clinic12 **no layout** in two runs. office20: no layout | P | CONFIRMED, with a caveat | house8 reproduces exactly. clinic12 is within 0.2 %, but its incumbent is a different layout: 6/12 desired, not 5/12, and 14.6 % area error, not 2.1 %. A 5 s result depends on the CPU the run gets. See part 4, item 4. |
| X4 | e03 run A (lambda 1, mu 0.1): fresh 78 rooms / 347 pairs / 51.8 %; warm frozen; fixed LP 13 / 6 / 2.5 %, 0.002 s; drag back infeasible at 0.90 | Fresh 78 / 346 / 51.9 % (step 8 scored 114.1, not 118.2); warm identical; fixed LP identical | P | CONFIRMED | The fresh MILP steps vary slightly. The conclusions do not change. |
| X5 | e03 run B (lambda 0.1, mu 1): fresh 58 / 242 / 49.5 % over 5 compared steps; warm 24 / 93 / 9.3 % (two jumps); fixed LP 17 / 6 / 2.0 %; infeasible at 0.90 | Same totals: fresh 58 / 242 / 49.5 % over 5 steps; warm 24 / 93 / 9.3 %; fixed 17 / 6 / 2.0 %; 0.90 infeasible | P | CONFIRMED | |
| X6 | e04, 60 s: javascript-lp-solver 75.88 (house8) and 78.23 (clinic12, 6/12); YALPS times out on both | 75.88 (2/2, 6/7); 78.23 (1/1, 6/12, area error 22.0 %); YALPS "timedout" at 15.97 s and 53.15 s | P | CONFIRMED | |

### 2.3 Boundaries, reuse, stacking (`boundaries-reuse-stacking.md`)

| # | Fact as the note states it | What was checked | Source read | Level | Result | Note |
|---|---|---|---|---|---|---|
| B1 | Lopes et al. 2010. The grid is a raster with cells such as 0.5 m, and cells outside the building weigh 0. Seed weights: cells far enough from the walls weigh 1, and cells near the seeds of required neighbours get high weights. Growth runs as rectangles to a maximum size, then as L-shapes along the longest line, with U-shapes prevented. Leftover cells go to the room that fills most of the adjacent area. Generation restarts if an adjacency fails, and runs N times to rank. Timings are under 100 ms for an 11 x 9 m house and about 1 s for an L-shaped 17 x 20 m villa. The stair room is duplicated on each floor. Limits: no per-room dimensions, random doors, no arbitrary angles, and offices are better served by simpler subdivision | Full text | TNO repository PDF (200) | P | CONFIRMED | One detail the note leaves out: the next room to grow is drawn at random, weighted by its size ratio (`SelectRoom`). E-B1 replaced this with a deterministic rule, which the note calls "our stated changes". |
| B2 | Minimum rectangle partition of an orthogonal polygon with n vertices and h holes: n/2 + h - g - 1 rectangles, g the largest set of disjoint good diagonals. Polynomial by bipartite matching: O(n^2.5) by Hopcroft-Karp, O(n^1.5 log n) with geometry | Section 3 | Eppstein, arXiv 0908.3916 | P | CONFIRMED | Holes are allowed in this count, and the problem stays polynomial with them. |
| B3 | `rectangle-decomposition` 1.0.0 is MIT, handles holes, cites Lipski, Ohtsuki and Suk, and has three small dependencies | LICENSE, package.json, README, and each dependency's licence | raw.githubusercontent.com/mikolalysenko/...; npm registry | P | CONFIRMED | The README's example region has a hole. All three dependencies (`bipartite-independent-set`, `interval-tree-1d`, `dup`) are MIT. |
| B4 | Minimum-ink partition is polynomial without holes (O(n^4), O(n^3) in special cases) and NP-complete with holes, even point holes | Abstract | Lingas, Pinter, Rivest, Shamir 1982, MIT bib record | P (abstract) | CONFIRMED | |
| B5 | Thick partition: O(n^3 log^2 n) without holes; the decision version is NP-complete with holes; minimum ink O(n^3) | Abstract | Kim, Lee, Ahn, arXiv 2111.01970 | P | CONFIRMED | |
| B6 | The window-to-core depth (TAMU's "relief span") is 25 to 35 ft. Also: 9 ft 6 in residential and 11 ft office floor-to-floor, 30 x 30 ft columns, post-tensioned slabs, 8,000 to 10,000 sq ft plates | Full text | Hunt and Gilliland, TAMU Publication 2374, 2023-02-20 | P | CONFIRMED | Wording: TAMU measures "from a residential building's core to exterior walls", not from a window. Typically 25 to 35 ft. |
| B7 | NYC ZR 15-112(c): where a storey has more than one unit, each unit's average width is at least one fourth of its depth. Depth is measured from the farthest point to the window wall, perpendicular to it | Section text | zr.planning.nyc.gov/article-i/chapter-5/15-112 (Last Amended 2/2/2011) | P | CONFIRMED | The entityprint PDF the note cites answered 504 today. The section page answered. |
| B8 | NY MDL 277(7)(b): a court 15 ft deep, a 30 ft rear yard, windows 10 % of floor area | Section text | nysenate.gov/legislation/laws/MDW/277: 403 to a script | - | UNREACHABLE | Not re-read. It stays as the note's single reading. |
| B9 | HyparSpace is MIT | LICENSE.md | raw.githubusercontent.com/hypar-io/HyparSpace | P | CONFIRMED | "Copyright (c) 2021 Hypar Inc." |
| B10 | On re-run, Hypar re-attaches a user's assignments to the nearest new space whose centroid is within 2.0 m | `SpacePlanningZones.cs` lines 213-330 | raw GitHub, master | P | CONFIRMED, narrower than stated | The 2.0 m rule (line 288) covers hand assignments that were neither auto-placed nor split. Those are matched by their own centroid. Merges are matched by parent centroid within **1.0 m** (line 220). Split cells are matched within 0.01 m (line 323). Auto-placed overrides go to the nearest parent centroid with no distance limit (line 262). |
| B11 | Hypar: outer band depth 6 m by default (8 m at the ends). Columns and the adjacency matrix are read but not used | hypar.json defaults; grep of the .cs file | raw GitHub | P | CONFIRMED | `adjacencies` is passed to `AutoLayoutProgram` and never read inside it. `columnsModel` is read and never used. |

### 2.4 Landscape (`landscape-automation.md`)

| # | Fact as the note states it | What was checked | Source read | Level | Result | Note |
|---|---|---|---|---|---|---|
| G1 | NYC ZR 37-922 (last amended 2023-12-06). Applies at 36+ spaces or 12,000+ sq ft. One tree per 8 spaces, with half or more rounding up to one. 3 in caliper. 150+ sq ft of pervious island per tree, where no part under 2 ft counts. Each tree centred in 8 x 8 ft. Trees in one island 25+ ft apart. End spaces of rows of 5+ abut an island. At most 15 spaces between islands. At 150,000+ sq ft, a continuous 8 ft island on every other row. Islands are sunk 6 to 12 in and drain in 24 h | Section text, and 37-92 | zr.planning.nyc.gov 37-92, 37-922 | P | CONFIRMED | The note leaves out the 37-923 alternative, which applies when solar canopies cover more than 75 % of the spaces (37-92). |
| G2 | NYC ZR 37-921: a 7 ft perimeter strip, one 2 in tree per 25 ft of street frontage, shrubs 24 in on centre, under the same 36-space / 12,000 sq ft threshold | Section text, and 37-92 | zr.planning.nyc.gov 37-92, 37-921 (Last Amended 6/6/2024) | P | NOT CONFIRMED (threshold) | The strip, tree and shrub numbers are right. Part 4 has the threshold. |
| G3 | Henderson County NC 42-170 to 42-174. Applies at 10+ spaces. One tree per 5 spaces. Trees in the lot or within 20 ft of it. Every space within 60 ft of a trunk. With several bays, one third in islands of 130+ sq ft per tree and 8+ ft wide. Plants within 6 ft of unkerbed pavement protected. No rounding rule | Full subpart | hendersoncountync.gov code page (200) | P | CONFIRMED | 42-173 says one third "of the required plant material" goes in islands. The note leaves out 42-172: a 10 ft planting strip with 2 trees per 100 ft where there is no buffer and parking is within 20 ft of a property line. |
| G4 | ADA 2010 403.3: running slope no steeper than 1:20, cross slope 1:48. 405.2: ramp runs no steeper than 1:12. 405.6: 30 in maximum rise per run | Section text | access-board.gov/ada (200) | P | CONFIRMED | An edge the note does not record: 405.2's exception lets existing sites use ramps steeper than 1:12, per Table 405.2. |
| G5 | NYS 2015: WQv (acre-ft) = P Rv A / 12 with Rv = 0.05 + 0.009 I | Ch. 4, lines 12-13, 89 | extapps.dec.ny.gov swdm2015chptr04.pdf | P | CONFIRMED | |
| G6 | NYS 2015 ch. 6.4: Af = WQv df / (k (hf + df) tf), with k = 0.5 ft/day for bioretention soil (Claytor and Schueler 1996) and 3.5 ft/day for sand, and tf = 2 days for bioretention and 1.67 for sand | Ch. 6, Design Guidance | swdm2015chptr06.pdf | P | CONFIRMED | |
| G7 | NYS 2024-07-31: the same WQv and Rv, with a minimum 90 % rainfall of 1.0 in. k = 1 ft/day for bioretention, hf at most 0.5 ft, at least 50 % of WQv ponded above the media. "An edition change that halves the bioretention area" | 6.4.4.2 and ch. 4 text | the 2024 manual PDF (20.5 MB) | P | CONFIRMED | Halving holds only with df, hf and tf the same. The 2024 text also caps hf at 0.5 ft. |
| G8 | Stall depth = L sin(a) + W cos(a); width along the aisle = W / sin(a) | Trigonometry, and Burr Ridge's table | Derivation; Burr Ridge App. V on zoneomics (200) | P | CONFIRMED (the identity) | W / sin(a) gives Burr Ridge's 12'9" and 10'5" exactly. |
| G9 | "Experiment 3 reproduces Burr Ridge's three wall-to-wall modules exactly (53, 59, 60 ft) and SLC's modules to within 2 in" | Script read, re-run, and both tables read | `landscape_parking_trees.py`; Burr Ridge App. V; SLC F1.c2 PDF (200) | P | NOT CONFIRMED | The script adds each table's own depth and aisle. It never puts the formula's depth into the module. Part 4. |
| G10 | USDA Soil Data Access `Tabular/post.rest` is keyless and CORS-open, with the preflight answered | POST with Origin today; OPTIONS preflight | sdmdataaccess.sc.egov.usda.gov | P (tested 2026-12-11) | CONFIRMED | POST 200, `access-control-allow-origin: *`. The answer was a map unit and `hydgrp` (A at -93.6, 42.0). The preflight answered 200 with methods GET, POST, OPTIONS and header Content-Type. |
| G11 | phzmapi.org: CORS `*`; frostline is MIT; the data are PRISM's (free to reproduce with credit); not every ZIP is covered | GET with Origin; manifest; README; LICENSE; PRISM terms | phzmapi.org/19104.json (7b), /manifest.json; frostline LICENSE; prism.oregonstate.edu/terms | P | CONFIRMED | The manifest gives `source_vintage` "2023", "license": "MIT", 40,283 ZIPs and 3,164 without data. PRISM's terms: "All data ... may be freely reproduced and distributed", with the reference stated. |
| G12 | CivilCraft 0.13 has parking islands (`islandW` 6 ft rounded up to whole stalls, `maxRun` 10, `endIslands`). Every parking table is `verified:false`. Planting beds with a mix, spacing and a triangular or square pattern, split by largest remainder. Plants with USDA zones 1 to 13. The SSURGO add-on. Apache-2.0 | Code read | `runtime/civilcraft-app/0.13.0/assets/apps/civilcraft/0.13/`: `parking.js` 11, 58, 196-214; `parking-tables.js`; `landscape/planting.js` 10, 100, 144-145, 213; `landscape/plants.js` 16, 127-128; `addons/site-ssurgo-soil/lib/source.js`; LICENSE | P | CONFIRMED | `parking-tables.js` holds no `verified: true`. The hardiness zone is `zone {min, max}` and is null unless 1 <= min <= max <= 13. |

### 2.5 Scripting (`scripting-path.md`)

| # | Fact as the note states it | What was checked | Source read | Level | Result | Note |
|---|---|---|---|---|---|---|
| S1 | `runner.js:3-12`: a fresh interpreter per run, an in-memory file tree and `/dev/cs`; "No network, no real files, no JavaScript reachable from Python, standard library only". The header says "Needs JSPI: Chromium 137+, Node 24" | Lines 1-17 | `runtime/bimcraft-app/0.13.0/.../addons/python/lib/runner.js` | P | CONFIRMED | |
| S2 | `runner.js:92-116`: the device answers only `job`, `error`, `budget` and `tool`. `fd_read` is wrapped in `WebAssembly.Suspending` and `_start` in `WebAssembly.promising`. The only imports are WASI's. A budget stop cannot be caught by Python (`:98`) | Lines 81-123 | runner.js | P | CONFIRMED | |
| S3 | `bridge.js:36-95`: Python names and keyword signatures come from `{name, group, title, description, inputSchema}`, required arguments first. Arguments are schema-checked before the host runs them. Groups are read, edit, save and export. `run(label, fn)` is one undo step | Whole file | bridge.js | P | CONFIRMED | e-s3 also runs it (part 3). |
| S4 | `scripts.js:5-18` header inputs (number, integer, text, bool, choice); `:22-26` limits of 100 kB per script, 100 scripts and 50 plug-in files | Lines 1-30 | scripts.js | P | CONFIRMED | There is also a 600 kB total limit (`MAX_TOTAL_BYTES`, line 25) that the note leaves out. |
| S5 | `keep.js:5`: no app offers a document-level place yet, so scripts stay in the browser | Whole file | keep.js | P | CONFIRMED | `keepFor` returns null. |
| S6 | Python `addon.json`: eight apps, `api` 1.0, `default` off | Whole file | python/addon.json | P | CONFIRMED | |
| S7 | CPython 3.14.7 for WASI: `python.wasm` 7,629,964 B, `python-stdlib.zip` 4,851,661 B | `main.js:37-40`; e-s1 sizes on disk | python/main.js; e-s1 | P | CONFIRMED | |
| S8 | The visual-script add-on has **17 node types**, fixed in `nodes.js:25-202` | `NODE_TYPES` counted by importing `nodes.js` in Node, and by reading it | visual-script/nodes.js | P | NOT CONFIRMED | There are 19. Part 4. |
| S9 | The model nodes call six Draw tools: `levels_add`, `walls_add`, `floor_add`, `opening_add`, `grid_add`, `model_describe` | grep `cx.draw` | nodes.js 133-191 | P | CONFIRMED | Five are `draws: true` nodes. `describe` reads the model. |
| S10 | Replace deletes what the last run made, then the run makes new elements (`main.js:6-8, 99-122`). Auto re-runs 500 ms after a change | main.js 1-11, 98-128 | visual-script/main.js | P | CONFIRMED | Replace is a switch (`S.replace`). With it off, a run adds to the model. "New GlobalIds" is inferred from `api.draw.run` making new elements (S). |
| S11 | `graph.js:142-169`: every node is evaluated in order on every run, with no dirty marks or stamps. Format `bimcraft-visual-script` v1, one link per input; limits 500 nodes, 2000 links, 10,000 items | Lines 7-12, 25, 138-170 | visual-script/graph.js | P | CONFIRMED | |
| S12 | Ports are 0.7 rem dots and zoom is the mouse wheel, with no pinch (`main.js:48, 290-358`) | main.js 11, 24, 48, 350 | visual-script/main.js | P | CONFIRMED | |
| S13 | BimCraft puts its control on the page as `window.bimcraftControl` (`assistants-wire.js:38`). `host.control.tool({...})` returns an unregister function (`host.js:1143`). `control.person` lists every tool, not gated by Assistants (`host.js:1390-1395`). The `hosts` map is module-private (`host.js:2406`) | Those lines | BimCraft 0.13 `assistants-wire.js`, `host.js` | P | CONFIRMED | |
| S14 | `api.draw` gives `tools`, `run`, `made` and `remove`, and removes only what the add-on made (`bimcraft-api.js:433-485`) | Lines 18, 60, 464-479 | addons/bimcraft-api.js | P | CONFIRMED | |
| S15 | JSPI per MDN BCD `webassembly/jspi.json`: Chrome 137, Firefox 153, Safari 27, Edge mirroring Chrome | The file today; the browsers' release files | raw.githubusercontent.com/mdn/browser-compat-data | P | CONFIRMED | Release dates from BCD: Chrome 137 2025-05-27, Firefox 153 2026-07-21, Safari 27 2026-09-14. `webassembly/api/Suspending.json` exists (200) with the same three versions. The note's search 12 asked for a path that does not exist. |
| S16 | web-features `wasm-jspi`: Baseline low, 2026-09-14 | `wasm-jspi.yml.dist` | web-platform-dx/web-features | P (derived from BCD) | CONFIRMED | Its compat features include `webassembly.api.Suspending` and `webassembly.api.promising_static`. |
| S17 | Node 22.23.5 (V8 12.4) has neither `WebAssembly.Suspending` nor `WebAssembly.promising` | e-s1 re-run | measured | P | CONFIRMED | |
| S18 | Pyodide is not a sandbox: by default Python reaches `js.fetch` and `js.process`. With `jsglobals: {}` they are hidden, but the Function constructor of `pyodide_js` still returns live `fetch` and `process`. `socket` and `urllib` fail | e-s2 re-run (offline: the committed `runtime/pyodide/0.29.5`) | measured | P | CONFIRMED | Same output, key for key. |
| S19 | Pyodide 0.29.5 cold start 1.6 to 2.3 s, a run 0.5 to 4 ms, numpy load 0.8 to 1.1 s; the lock lists shapely but only numpy's wheel is committed | e-s1 re-run (3 runs, while HiGHS jobs used other cores) | measured | P | CONFIRMED (order of magnitude) | Here: cold 1.20 to 1.73 s, runs 0.4 to 5 ms, numpy 0.75 to 0.94 s. Shapely listed, not committed. Keys were the same across inputs. |
| S20 | Cyera DEF CON 34 and Grist CVE-2026-24002 | not re-read | - | - | UNREACHABLE (not attempted) | No code rests on them. e-s2 is the primary evidence. |

## 3. The experiment scripts

| Script | Runs | Output against the note | Note |
|---|---|---|---|
| `e01-classic.mjs` | yes | **identical** to `e01-results.txt` (diff empty): 20 checks, "all published values reproduced", 4x2 optimum 570 and exchange 580, nug12 578 and exchange best 586 / median 610 / worst 644 | |
| `layout-milp.mjs` | library (imported by e02 to e04) | - | |
| `e02-solve-times.mjs` | yes (`HIGHS=.../highs@1.16.0/build/highs.js`) | The 60 s rows match. So does the 600 s row: house8 optimal at 233 s, with the same 107,843 nodes. Run alone, the 5 s rows match (clinic12 51.69 against 51.61). Under load they do not (X3) | office20 at 300 s and the seeded rows were not re-run. |
| `e03-stability.mjs` | yes, run A (defaults) and run B (`10 60 0.1 1`) | run A matches (X4). Run B: every total is identical (X5) | |
| `e04-js-solvers.mjs` | yes (`JSLP`, `YALPS` pointed at the scratch install) | **identical** objectives (X6) | YALPS's stop times differ (15.97 and 53.15 s against 15.06 and 51.45 s). |
| `e-b1-growth-boundaries.mjs` | yes | **identical** except the date and times: cap mode 7.64 ms (note 6.0 to 9.3), fill 3.53 ms (note 4.2 to 5.7), 30 runs 346 ms (note 321). Every layout number, the drag table (2.58, 6.33, 1.50, 0.58 rooms per step; 1.01, 1.19, 0.33, 0.07 m), the edges and the 45 % largest rectangle agree | |
| `landscape_poisson_planting.py` | yes | **identical** numbers: 126.3 / 604.8 / 54.2 / 240.6, ratios 0.570 / 0.552 / 0.652 / 0.586, r = 0.755 / 0.743 / 0.807 / 0.766 s, multi-class 0.113 / 0.118, largest first 0.268 / 0.282 | |
| `landscape_slope_path.py` | yes | **identical**: 1.276 / 1.243 / 1.220 / 1.180 x, rows 52 / 49 / 51 / 47, steepest 15.7 % | |
| `landscape_parking_trees.py` | yes | **identical** numbers: NYC 5 / 11 / 18 trees against 8 / 12 / 16 places, Henderson 8 / 17 or 16 / 29 or 28, coverage 136 of 144 | What it checks for stall geometry is weaker than the note says (G9). |
| `e-s1-python-runtimes.mjs` | yes | matches (S7, S17, S19) | |
| `e-s2-pyodide-reach.mjs` | yes, offline | **identical** (S18) | |
| `e-s3-bimcraft-engines-as-libraries.mjs` | yes | **identical**: `layout_bay_width(areas: list, depth: float, bmin=None, bmax=None)`; the bad call is refused ("arguments.depth must be number"); ids g1..g4, then g5..g8 | Node prints a typeless-package warning, which does not matter here. |

The raw outputs of these runs are in the session scratchpad. They are not part of the repository.

## 4. Corrections the notes need

1. **`scripting-path.md`, sections 1 and 3.1 (F7), and the alternatives table: the visual-script add-on has 19 node types,
   not 17.** `NODE_TYPES` in `nodes.js` (lines 25-202) holds: input 4 (number, point, text, toggle), math 4 (expression,
   series, range, item), geometry 4 (rectangle, polygon, move, line), model 6 (levels, walls, floor, opening, grid,
   describe), output 1 (watch). F7's own list names all 19.
2. **`landscape-automation.md` 4.1: NYC's perimeter rule (37-921) has its own, lower threshold.** It applies to open lots
   with **18 or more spaces or at least 6,000 sq ft that front on a street** (ZR 37-92). The 36 spaces / 12,000 sq ft
   threshold is for the interior rule (37-922) only. 37-921 was last amended **2024-06-06**. Add the 37-923 solar-canopy
   alternative (more than 75 % of spaces covered) as an edge.
3. **`landscape-automation.md` 4.1 and 6.3: the stall-geometry claim.** The script does not put L sin(a) + W cos(a) into the
   modules. It checks that each table's own figures add up (2 x table depth + aisle = table module). The correct
   statements:
   - Burr Ridge (9 ft stalls; 19 ft long at 45 and 60 degrees, 18 ft at 90). The formula gives depths of **19.80, 20.95
     and 18.00 ft**. The table has 20, 21 and 18 (rounded up). Modules from the formula are 52.6, 58.9 and 60.0 ft against
     the table's 53, 59 and 60. The match is within 0.4 ft per module after rounding, not exact. The script's 90-degree
     row uses a 19 ft stall, which Burr Ridge does not use at 90 degrees.
   - Salt Lake City F1.c2 tabulates a **vehicle** projection (16'10" at 45 degrees, the same for every stall width). It
     is not the stall's L sin(a) + W cos(a): with 9 x 18 ft that gives 19.09 ft. "Within 2 in" is only SLC's own
     arithmetic (2 x 16.83 + 12.50 = 46.17 against its 46.33).
   - What stands: the identity itself, and W / sin(a), which reproduces Burr Ridge's 12'9" and 10'5".
4. **`layout-algorithms.md` 6.2, a caveat rather than an error: the 5 s rows depend on load.** Run alone, they reproduce:
   house8 68.83, and clinic12 51.69 (the note has 51.61), though that incumbent meets 6/12 desired with 14.6 % area error,
   not 5/12 with 2.1 %. Run beside two other solves, house8 gave 52.75 (gap 181 %) and clinic12 found **no layout**,
   twice. The note should say that a 5 s result depends on the CPU the run gets. On a busy device, or a slower phone,
   12 rooms can end a 5 s limit with no layout at all. The 60 s and 600 s rows, and the conclusion that H2 fails "in
   seconds", stand. The caveat makes that conclusion stronger.
5. **`boundaries-reuse-stacking.md` 2 (H3) and 4.4 (Hypar), wording.** The 2.0 m tolerance covers only manual
   assignments that were neither auto-placed nor split. Merges re-match by parent centroid within 1.0 m. Split cells match
   within 0.01 m. Auto-placed overrides go to the nearest parent centroid with no limit (`SpacePlanningZones.cs` 220, 262,
   288, 323). The conclusion (re-attach by location, not by solver warm start) stands.

Smaller wording points, not errors: TAMU's 25 to 35 ft is measured from the core to the exterior walls (B6). Muther's X is
-1 as a closeness value, and "?" in the evaluation column (L1). Section 5 of `layout-algorithms.md` should say that A pairs
are also rewarded with weight 4 (L20). Lopes's growth order is random, weighted by size ratio (B1). `scripts.js` also caps
the total at 600 kB (S4). ADA 405.2 has an existing-site exception (G4). Henderson's 42-172 planting strip is missing from
the summary (G3). The NYS bioretention area halves only with df, hf and tf the same (G7). The note's BCD search 12 used a
wrong path; `webassembly/api/Suspending.json` exists (S15).

## 5. Not re-checked

MDL 277 (nysenate.gov 403). QAPLIB's own server (502; a copy was used, L10). The Wu et al. 2018 paper. Goetschalckx
ch. 16. NMHC/ULI, Calgary, Gensler, Kadence, Gable, TestFit. LA UFD and NYC Parks tree standards. Leeds. SITES v2. ABA
1017.7. Bridson. Esri. Vectorworks. Maryland. Massachusetts R401.3. Hops, Dynamo, Blender, Sverchok, Speckle, IfcOpenShell,
Houdini, MCP. Cyera and NVIDIA. These rows of the topic notes keep their own levels. Before any of them reaches code, it
needs its own second reading.
