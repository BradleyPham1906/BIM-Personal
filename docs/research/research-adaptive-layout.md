# Adaptive layout, landscape automation and a plug-in scripting path

Research note, 2026-12-11, by Claude, following `docs/research/research-protocol.md`. The work behind it is in
`docs/research/research-adaptive-layout/`: the question (`00-question.md`), four topic notes written by parallel research
agents (`layout-algorithms.md`, `boundaries-reuse-stacking.md`, `landscape-automation.md`, `scripting-path.md`) and the
independent check (`independent-check.md`); the experiments are in `docs/research/experiments/adaptive-layout/`.

## 1. Abstract

The owner (2026-12-10): a client gives a square footage or a rectangle; as the rectangle changes, the layout changes and
adapts to the criteria set at the start, by "a very specific calculation", the adjacency matrix studied in school; the
same automation for architecture and landscape architecture, because requirements change and cannot all be redone by
hand; and a Grasshopper-like path where users plug in Python with their own inputs that drive the model.

**The answer.** The calculation from school can be built exactly: Muther's REL chart, CORELAP, ALDEP, CRAFT and the
quadratic assignment problem were stated from their sources and reproduced against every published worked example
(20 of 20 checks). Laying rooms out with an exact solver works but is slow: the best browser solver (HiGHS, MIT,
4 MB) proved an 8-room layout optimal only after 241 s and found nothing for 20 rooms in 300 s, which matches the
literature (minutes to hours for 9 to 15 rooms). What makes dragging the boundary work is different: keeping each pair
of rooms' left/right/above/below relation and re-solving only the dimensions turns the problem into a small linear
program solved in 2 ms, with 0 to 2 pairs changing side per step, where a fresh solve changed the neighbours of 10 to 12
rooms per step. Irregular sites and existing buildings fit one grid method (constrained growth with blocked cells for
columns, cores and shafts; 6 to 9 ms for 12 rooms in an L-shape). Landscape tasks with stated rules (parking-lot
landscaping, slope-limited paths, stormwater bioretention) can be automated from ordinances kept as registry data, and
site zoning is the same adjacency method on the site's grid. The Grasshopper path mostly exists in the platform already:
BimCraft's sealed Python runner builds its Python module from whatever tools an app registers, so the app needs a tool
registry and a declared-interface definition format, not a Python runtime of its own.

**Recommendation.** Three tracks, each in small phases: (A) the adjacency engine and adaptive layout (classic scores and
methods, alternatives compared, live re-dimensioning, real boundaries and reuse, stacking, an optional exact search);
(L) landscape automation (parking landscape, paths, bioretention); (S) the scripting path (a tool registry, the
definition format, then V230 and V232 on it, then Python bodies on BimCraft's runner).

## 2. The question and the hypotheses

The question is in `00-question.md`. Outcomes:

| # | Hypothesis | Outcome | Evidence |
|---|---|---|---|
| H1 | The school methods (SLP, CRAFT, CORELAP, ALDEP, QAP) can be stated exactly and tested against published examples | **Held**: 20 of 20 checks (CRAFT 815, 755, 740 and all 16 and 18 savings estimates; ALDEP 260 of 270; CORELAP's TCR, order and score 42; Spiral 385 and 405 of 435; nug12 = 578) | layout-algorithms 4.1, e01 |
| H2 | A permissive browser MILP solver solves 15 to 25 rooms in seconds | **Failed as stated**: HiGHS-js exists (MIT) but proved 8 rooms optimal at 241 s, left a 118 % gap on 12 at 60 s and found no layout for 20 in 300 s; results also depend on CPU load | layout-algorithms 4.3, e02, independent check |
| H3 | Re-solving from the previous layout keeps a dragged layout stable | **Held in a changed form**: a move penalty is a dial (frozen or jumping); fixing the pairwise topology and re-dimensioning by LP is stable (2 ms, 0 to 2 pairs flip per step) until the boundary shrinks past about 0.95 of the reference; on grids, keep-and-repair moved 0.6 rooms per step against 2.6 for a fresh solve | layout-algorithms e03; boundaries e-b1 |
| H4 | Adaptive reuse fits the same formulation as blocked cells or fixed rectangles | **Held for the plan**: columns, cores, shafts, holes and facade cells on one grid; storey height, post-tensioned slabs, risers and zoning need a separate screen first | boundaries 4.1, 4.2 |
| H5 | Landscape tasks with stated rules can be automated from free data and standards | **Mostly held**: parking landscape, paths, bioretention, street-tree clearances; site zoning is the building method on a site grid (its own-method sub-claim failed); plant availability and design intent cannot | landscape 4, 5 |
| H6 | BimCraft's visual script and Python can drive the design side, so V232 and a runtime are not needed | **Half held**: its Python can, once the app registers tools (shown in Node); its visual script cannot (19 fixed node types, building only, remove-and-remake on every run) | scripting-path 3, e-s3 |

## 3. Method

- Four parallel research agents, one per side, each with its own search log, sources by kind, hypotheses, edges and
  open items (protocol step 10).
- Experiments (step 5), all re-run by the second reader: classic methods (`e01-classic.mjs`), MILP solve times
  (`e02-solve-times.mjs`, `layout-milp.mjs`), drag stability (`e03-stability.mjs`), JS solvers compared
  (`e04-js-solvers.mjs`), constrained growth in an L-shape with columns and a core (`e-b1-growth-boundaries.mjs`),
  planting, slope paths and parking trees (three Python scripts), Python runtimes and the Pyodide reach test (`e-s1`,
  `e-s2`, `e-s3`).
- Independent check (step 9): 70 facts, 65 confirmed, 3 not confirmed (corrected in each topic note's last section),
  2 unreachable (NY Multiple Dwelling Law 277, refused; two security write-ups no code rests on).
- Refused hosts: qaplib.mgi.polymtl.ca, core.ac.uk, gerad.ca, apps.dtic.mil, nyc.gov (scripts), TU Delft, ULI, TestFit,
  Land F/X, amlegal, municipal.codes, ecode360, nysenate.gov.

## 4. Findings, by topic

### 4.1 The adjacency calculation (layout-algorithms.md)

- **The letters and their numbers depend on the method:** Muther's own document gives A 4, E 3, I 2, O 1, U 0, X -1 (P);
  ALDEP uses 64, 16, 4, 1, 0, -1024 so one A outweighs four E (S); CORELAP 6 to 1 (S). Scores: total closeness rating
  (TCR) per room, adjacency score summed over touching pairs, flow times rectilinear distance (CRAFT, QAP). High.
- **Construction and improvement:** CORELAP and ALDEP place rooms in order of TCR or a sweep; CRAFT improves by pairwise
  exchanges estimated from centroid swaps. All reproduced. High.
- **The app's programme strength 1 to 3, required and forbidden** map naturally to E/I/O, A and X (a decision).

### 4.2 Exact layout and its limits (layout-algorithms.md)

- A formulation small enough to build (section 5 of the topic note): rooms as rectangles in a boundary, non-overlap by
  four binaries per pair, area by tangent cuts plus a perimeter term (area error under 2 %), required pairs as contact of
  at least a door width, desired pairs as weighted shared-wall length, forbidden pairs kept 0.5 m apart. High.
- HiGHS-js 1.16.0: MIT, 3,985,864 B wasm, LP and MILP, MIP starts, infeasibility explanations; no quadratic objective.
  javascript-lp-solver (Unlicense) reaches 75 to 80 % of HiGHS's scores; glpk.js is GPL-3.0. High.
- Solve times (above) make the MILP a background "search for a better arrangement", time-limited, reporting its gap,
  not the live tool. High.

### 4.3 Live adaptation and real boundaries (both layout notes)

- **Rectangle, dragged:** fixed topology plus an LP (2 ms) is the live tool; when the LP turns infeasible (about 0.95 of
  the reference width), fall back to a fresh layout v1 and say so. High (measured, one programme).
- **Irregular outlines and existing buildings:** constrained growth on a grid (Lopes et al. 2010, read in full) handles
  L-shapes, courtyards, column grids and fixed cores; leftover floor is reported as spare. In the L test, 10 of 14
  adjacencies were met, worst area error 7 %, and 30 seeded alternatives met 57 to 86 %. The largest rectangle in that L
  covers only 45 % of the floor, so v1 alone would waste the site. High.
- **Adaptive reuse screen:** depth from core to exterior wall 25 to 35 ft for residential conversions (TAMU 2023); NYC
  ZR 15-112(c) unit width at least a quarter of its depth; storey height, slab type, risers, lifts and zoning eligibility
  checked before any layout. High (P/S as each note says).
- **Several storeys:** two stages in practice and papers: departments to floors (stacking, with the core repeated), then
  each floor laid out. Medium (most papers read as abstracts).
- **A boundary too small** still yields a layout, short of area: a "does not fit" check must run first. High.

### 4.4 Landscape (landscape-automation.md)

- Rules read at the source: NYC ZR 37-921/922 (perimeter rule from 18 spaces or 6,000 sq ft; interior from 36 spaces or
  12,000 sq ft), Henderson County NC, Los Angeles and NYC street-tree clearances, ADA 403.3 (1:20) and 405.2 (1:12), ABA
  1017.7 trails, NY State water quality volume and bioretention (2015 and 2024 editions: the soil rate doubled, halving
  the filter area). High.
- Algorithms: least-cost paths on a slope-limited cost surface joined by a minimum spanning tree (Esri's method; a 1:20
  route detoured 1.22 to 1.28 times the straight line, and steeper ground has no route, which must be said); Poisson-disc
  planting keeps only 0.55 to 0.65 of the rule's count, so the count comes from the area rule; parking trees by
  ordinance need an island solver (NYC's spacing alone left 2 trees unplaced). High.
- Data: USDA Soil Data Access (keyless, CORS open); hardiness zones via phzmapi.org (MIT, CORS open) or PRISM's ZIP file
  (no CORS); USDA PLANTS has no CORS. High.
- CivilCraft (already in the app) does parking with islands, planting beds and a plant library with zones; it lacks the
  rules as data and any ordinance check. High.

### 4.5 The scripting path (scripting-path.md)

- BimCraft's Python add-on: CPython for WASI in a sealed worker (no network, files or JavaScript), scripts declare their
  inputs in header lines and get a form, and the `cadcraft` module is generated from every tool registered with the app,
  arguments checked. Shown in Node with a stand-in design tool. High.
- Its visual script: 19 fixed node types, its model nodes call BimCraft's building tools only, and each run removes and
  remakes what it drew: the preview-then-bake pattern decision 11 (2026-11-15) rejected. High.
- Pyodide (in the app for Ladybug) is not a sandbox: a script reached `fetch` and `process` through the Function
  constructor. It must not run user scripts. High.
- What makes a definition plug and play, in Grasshopper/Hops, Dynamo, Geometry Nodes, Sverchok, Speckle Automate and
  Houdini alike: typed inputs with defaults and ranges kept apart from the body, a pure body, a versioned name, a form
  generated from the inputs. High.

## 5. The alternatives compared

Criteria, stated first: (a) answers the owner's ask (adaptive, exact calculation, alternatives); (b) live while dragging;
(c) honest about what it cannot do; (d) runs offline in the app's contract; (e) effort; (f) duplication with the sister
apps.

| Option | (a) | (b) | (c) | (d) | (e) | (f) | Verdict |
|---|---|---|---|---|---|---|---|
| A1 Layout v1 only (V236 as queued) | Partly: one method, rectangles | Yes, but jumps | Yes (scorecard) | Yes | Done in queue | None | Keep as the base |
| A2 Classic scores and methods + alternatives + fixed-topology LP + grid growth for real boundaries | Yes | Yes (2 ms, stable) | Yes, with fallbacks said | Yes (own LP or HiGHS) | Several small phases | None | **Recommended** |
| A3 MILP as the main tool | Yes, exact | No (minutes) | Yes (gap) | Library, 4 MB | Medium | None | As an optional background search only |
| A4 Learned layouts (House-GAN and kin) | Not a stated calculation | Fast | Weak | Trained weights, large | Large | None | Out |
| S1 Our own canvas only (V232 as planned) | No user Python | - | - | Yes | Medium | A second editor | Not alone |
| S2 BimCraft's add-ons as they are | Python yes, nodes no | - | - | No (BIM mode is http only) | Low | None | Not alone |
| S3 Tool registry + definition format, our canvas and BimCraft's Python runner both on it | Yes | - | - | Our editor yes; the runner to prove from `file://` | Medium | One runtime | **Recommended** |
| S4 Pyodide Python nodes | Yes | - | Not sealed | Yes | Medium | A second runtime | Out for user code |

What would change it: a solver fast enough for 20 rooms in seconds (none found) would make A3 live; the WASI runner
failing to load outside BimCraft's frame would keep Python inside the BIM mode until it can.

## 6. The experiments

| Script | Measured | Result |
|---|---|---|
| e01-classic.mjs | CRAFT, ALDEP, CORELAP, Spiral, distance score, QAP | 20 of 20 published values |
| e02-solve-times.mjs, layout-milp.mjs | HiGHS-js MILP, 8 / 12 / 20 rooms, 5 to 300 s | 8 optimal at 241 s (within 0.3 % at 60 s); 12 at 118 % gap at 60 s; 20 none in 300 s; load-dependent |
| e03-stability.mjs | Width dragged in 10 steps | fresh solve: 10 to 12 rooms change neighbours per step, no layout on 2 of 9; fixed topology LP: 2 ms, 0 to 2 pairs flip |
| e04-js-solvers.mjs | javascript-lp-solver, YALPS against HiGHS | 75.9 vs 94.4 (8 rooms), 78.2 vs 116.8 (12); YALPS none |
| e-b1-growth-boundaries.mjs | Constrained growth in an L, 2 columns, a core; drags | 10/14 adjacencies, worst area error 7 %, 6 to 9 ms; keep-and-repair 0.6 rooms moved per step vs 2.6 fresh |
| landscape_*.py | Planting, slope path, parking trees | Poisson 0.55 to 0.65 of the rule count; 1.22 to 1.28 detour at 1:20; 2 trees unplaced without added islands |
| e-s1, e-s2, e-s3 | Python runtimes, Pyodide reach, BimCraft bridge | Pyodide 1.6 to 2.3 s cold, reaches fetch; the bridge turns a design tool into a typed Python function |

## 7. Edges

Required vs desired vs forbidden pairs; a boundary too small (a fit check first); the LP turning infeasible as the
boundary shrinks (fall back and say so); keep-and-repair leaving a room up to 39 % short (fall back past a limit);
columns inside small rooms; floors deeper than the daylight limit; rounding gaps in ordinances (28 or 29 trees);
slopes with no legal route; editions that change answers (NY 2015 vs 2024); user scripts that run long or fail
(budgets, one undo step).

## 8. What the app already has

- `bim/program-graph.js`, `program-panel.js`, `program-io.js` (V234): programme items, the adjacency matrix with
  strength 1 to 3, required and forbidden relations, the bubble diagram.
- `bim/program-layout.js` (V236, queued): spine and bands, ordered slicing, pair swaps, the scorecard; one level, one
  rectangle.
- `bim/generated-elements.js` (V228): stable keys, update in place, overrides; `split-grammar.js` (V229);
  `dependency-graph.js`, `region-regenerate.js`.
- `site-tools/` (V172 grid, capacity, suitability), `terrain/` (V247 runoff, V248 ground shape).
- BimCraft (`runtime/bimcraft-app/0.13.0`): Python and visual-script add-ons; `massing_describe`/`massing_add`
  (massing from a room programme). CivilCraft (`runtime/civilcraft-app`): parking, planting, plants and soils.

## 9. Risks and threats to validity

Solver timings are from Node on one machine and vary with load; browser and phone timings are not measured. The drag
experiments use one programme each. The classic methods' rules come from course texts copying Tompkins and Moore
(the 1963 and 1967 papers were not read). Most stacking papers were read as abstracts. TestFit's and Forma's re-solve
behaviour is undocumented. The WASI runner has not been loaded outside BimCraft's frame or from `file://`.

## 10. What is still open (U)

Liggett 2000 and Anjos and Vieira 2017 (downloads refused); how many distinct alternatives no-good cuts yield; HyparSpace's
algorithm (MIT, not read); NY Multiple Dwelling Law 277 (refused); ULI and ITE parking tables (sold); USDA PLANTS nativity
(no API); Groundhog's licence (its pages disagree); the WASI runner as a classic-script library and from `file://`.

## 11. The owner's decisions

Asked together. Each has a recommendation; the topic notes hold the evidence.

**Answered 2026-12-12: all eighteen as recommended** (the owner: "as recommended, then write the work orders."). The work
orders are V353 to V361 (`docs/work-orders/v353/` to `v361/`). One correction made while writing them: in the app's programme
(V234), strength 1 is the strongest, so the mapping is strength 1 = E, 2 = I, 3 = O (decision 1 below had it reversed).

**The adjacency engine and layout**
1. **Which calculation is "the one from school".** The REL chart scored by Muther's A 4 to X -1, or ALDEP's 64 to -1024,
   or flow times distance (CRAFT/QAP)? All three as selectable methods with their editions in the registry; default
   Muther. And the programme's strength 1/2/3 = E/I/O (1 strongest, as V234 keeps it), required = A, forbidden = X. Recommended: yes. (If the owner's
   course used a specific text, its scale becomes the default.)
2. **Forbidden pairs:** no door between them (a short shared wall allowed), or no shared wall at all? Recommended: no
   shared wall, as measured.
3. **Live dragging** re-dimensions with the arrangement fixed (the LP); "search for a better arrangement" is a separate,
   time-limited action. Recommended: yes.
4. **The solver:** approve HiGHS-js (MIT, 4 MB, loaded only for the search) under the library rule, or write our own
   small LP for re-dimensioning and leave the exact search out for now? Recommended: our own LP first (under 200
   variables), HiGHS researched as the library for the optional search.
5. **The search's budget:** 10 s with its gap shown, a "best found" offered with its gap. Recommended: yes.

**Real boundaries, reuse and storeys**
6. Irregular outlines and existing buildings by grid growth (with v1 kept for plain rectangles). Recommended: yes.
7. Cell size: 0.5 m by default, or a divisor of the column grid when there is one. Recommended: the column-grid divisor
   when a grid exists, else 0.5 m.
8. Daylight depth as a registry entry with its source (TAMU's 25 to 35 ft core-to-wall for residential conversions;
   NYC's width-to-depth rule where NYC applies). Recommended: yes.
9. Drag on grids: keep and repair, falling back to a fresh solve when any room is more than 10 % short. Recommended: yes.
10. Several storeys: stage 1 by a greedy assignment plus swaps (no library), then each floor. Recommended: yes.

**Landscape**
11. First places' ordinances: NYC and Henderson County are read; add the owner's own jurisdictions (which?).
12. App tools or CivilCraft add-ons for the parking-landscape check and the bioretention calculator? Recommended: rules
    and checks as app tools in the registry (so Python and nodes reach them), applied to CivilCraft's lots.
13. Hardiness zones: phzmapi.org live (MIT, CORS open) with PRISM's ZIP file as the credited fallback. Recommended: yes.
14. Paths: a hard 1:20 limit by default with ramps flagged, ABA trail rules as an option. Recommended: yes.

**The scripting path**
15. A tool registry in the app (MCP's tool shape), mirrored into BimCraft's frame when the BIM mode is open.
    Recommended: yes, first.
16. One definition format (typed inputs with ranges, outputs, a body that is a graph, rules or Python, a versioned
    name), shared through the Hub. Recommended: yes.
17. V230 and V232 rebuilt on the registry and the format; V232 imports BimCraft's visual-script graphs. Recommended: yes.
18. Python bodies on BimCraft's sealed runner (Apache-2.0, already vendored), approved as a library once a work-order
    experiment proves it loads outside the frame; Pyodide never for user code. Recommended: yes.

**Order.** Recommended: S (registry and format) and A (scores, alternatives, live LP) first, since everything else plugs
into them; then real boundaries and reuse; then landscape; then the optional exact search and storeys.

## 12. References

All read 2026-12-10 and 2026-12-11; each topic note's part 12 (or 8) lists every source with its URL, what was read and
its level. The principal ones:

| Source | What was read | Level |
|---|---|---|
| Muther, Systematic Layout Planning (his 2015 document) | the A to X scale and the REL chart | P |
| Tompkins et al., Facilities Planning; course texts copying Tompkins and Moore 1978 | CRAFT, CORELAP, ALDEP rules and worked examples | S |
| QAPLIB nug12 (second copy) | the instance and its optimum 578 | P |
| Wu et al. 2018; Huchette et al.; Meller, Narayanan and Vance 1999 | MIQP/MILP formulations and solve times | P/S |
| HiGHS, highs-js 1.16.0 (npm and repository) | licence, wasm size, MILP | P |
| Lopes et al. 2010 | constrained growth | P |
| Eppstein's survey; the rectangle-decomposition library (MIT) | rectangle partition | P |
| TAMU 2023; Calgary 2026; NYC 2023 reuse study; NMHC/ULI; NYC ZR 15-112 | adaptive reuse feasibility | P/S |
| NYC ZR 37-92 to 37-922; Henderson County NC 42-170 to 174; LA and NYC Parks tree rules | parking and tree ordinances | P |
| 2010 ADA Standards 403.3, 405.2; ABA 1017.7 | slopes | P |
| NY State stormwater design manuals 2015 and 2024 | WQv, bioretention | P |
| USDA Soil Data Access; phzmapi.org; PRISM PHZM 2023 | data access, CORS | P (tested) |
| BimCraft 0.13.0 add-ons, CivilCraft (in `runtime/`) | code read as text | P |
| Grasshopper/Hops, Dynamo, Geometry Nodes, Sverchok, Speckle Automate, Houdini docs | definition interfaces | P/S |
| MDN browser-compat-data | JSPI support | P |
