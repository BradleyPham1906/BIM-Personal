# Adaptive layout: the adjacency-matrix algorithms and an exact solver

Started 2026-12-10, finished 2026-12-11. One of four parallel research notes for `00-question.md`; this side covers H1, H2
and H3 (the classic adjacency-matrix methods, an exact solver in the browser, and stability while the boundary is
dragged). It builds on `../research-program-to-plan/layout-methods.md` (slicing, treemaps, rectangular duals, GPLAN,
Wu 2018 from its supplement, Medjdoub CP, Michalek SQP, Merrell), which is cited and not redone. Evidence levels as in
`../research-protocol.md`: P (read in the source, or measured here), S (dependable secondary, the gap said), U
(search summary or our inference without a check).

## 1. Abstract

The question: can the adjacency-matrix methods taught in architecture and facility planning be built exactly, can an
exact solver that fits the app's library rule solve a 15 to 25 room layout in seconds in the browser, and does
re-solving from the previous layout keep a layout stable while its boundary is dragged? The answer, from 18 published
worked values reproduced to the digit, three solvers run on the same model, and a 10-step drag measured three ways:
the classic methods (Muther's REL chart, CORELAP, ALDEP, CRAFT, Spiral, the Koopmans-Beckmann QAP) are fully
specifiable and testable (H1 holds). HiGHS (MIT) compiled to WebAssembly solves the room-layout MILP, but not "in
seconds": 8 rooms needed 241 s to prove optimality, 12 rooms ended 60 s with a 118 % gap, and 20 rooms found no
feasible layout in 300 s unless given a start (H2 fails as stated; the commercial-solver literature reports the same
difficulty). Stability comes from fixing the topology, not from the warm start: with the relative positions held, the
MILP becomes an LP that re-dimensions 12 rooms in 2 ms per step with at most 3 of 66 pairs changing side, where a
fresh solve changed the neighbours of 10 to 12 rooms at every step (H3 holds in a revised form). Recommendation: a
deterministic construction plus exchange improvement (the app's v1 and CRAFT's rule) for the first layout and its
alternatives, topology-fixed LP re-dimensioning for live dragging, and the MILP as an optional, time-limited,
seeded "search for a better arrangement" in a Worker that reports its gap; HiGHS-js is the candidate library for both
the LP and the MILP.

## 2. The question and the hypotheses

From `00-question.md`: what calculation and which solver lay a programme (areas and a weighted adjacency matrix) out
inside a boundary the user changes, with alternatives generated and compared by a stated calculation, and stable as
the boundary moves.

| Hypothesis | Outcome | Evidence | Confidence |
|---|---|---|---|
| H1. The adjacency-matrix methods taught in architecture and facility planning (Muther's SLP and REL chart, CRAFT, CORELAP, ALDEP, the QAP) can be stated exactly enough to be built and tested against published worked examples. | **Holds.** Every rule (inputs, numeric scales, selection, placement, tie-breaks, score) is stated in two independent course texts; 18 published values from the Tompkins-Moore example and QAPLIB's nug12 optimum reproduce exactly (section 6.1). Two caveats: the numeric value of a letter is a convention that differs by program (Muther 4..-1, ALDEP 64..-1024, CORELAP 6..1), and the random steps of ALDEP and Spiral need a seeded generator to be repeatable. | P (measured), S (rules via two copies of Tompkins and Moore 1978) | high |
| H2. An exact solver (LP/MILP), MIT or BSD, runs in the browser, fits the app's rules, and solves a 15 to 25 room layout MILP in seconds. | **Fails as stated; holds in part.** The solver exists: HiGHS 1.16 via highs-js, MIT, WebAssembly, LP, MILP and convex QP, 4.0 MB wasm (1.36 MB gzipped), warm starts, IIS. "In seconds" fails: 8 rooms proved optimal only at 241 s (good incumbent at 60 s); 12 rooms 118 % gap at 60 s; 20 rooms no feasible layout in 300 s unseeded. CPLEX on the facility-layout MILP family behaves the same (9 to 15 boxes: minutes to hours, 14 and 15 boxes unsolved after 4 h), and Wu et al. accept Gurobi's sub-optimal solutions after 5 s. | P (measured; Huchette et al.; Wu et al. main paper) | high for the measured formulation; medium that stronger formulations would not change the conclusion |
| H3. Re-solving with the previous layout as a warm start (or a penalty on moving) keeps a layout stable while the boundary is dragged, where a fresh solve jumps. | **Holds in a revised form.** A fresh solve jumps (10 to 12 of 12 rooms change neighbours per step, about 50 of 66 pairs change side, about 50 % mean centre shift). A warm start with a move penalty is either frozen (lambda 1: nothing moves, the layout ignores the new space) or jumps when the search finds a better topology (lambda 0.1: two jumps in 9 steps). Fixing the topology (every pair's side and contact) and re-solving only the dimensions is stable (at most 3 side changes per step, 2.0 to 2.5 % mean shift) and takes 2 ms, but it fails when the boundary shrinks past what that topology fits (infeasible at 0.90 of the reference width). | P (measured, one programme, two settings) | medium-high (one programme) |

## 3. Method

- **Sources by kind.** Course texts reproducing the original programs' rules and the Tompkins-Moore example
  (Goetschalckx, Georgia Tech, chapters 16 and 17; Nanda, Virginia Tech M.Eng. report); the practitioner's own
  document (Richard Muther and Associates, SLP capsule summary, 4th edition, 2015); the papers (Huchette, Dey, Vielma
  2016 with their code repository; Wu, Fan, Liu, Wonka 2018 main paper, now read; Burkard, Cela, Pardalos, Pitsoulis's
  QAP survey); data (nug12 in netlib TOMS 754); the libraries' own packages read as text (highs-js, javascript-lp-solver,
  YALPS, glpk.js, or-tools-wasm and cpsat-js metadata); HyparSpace's README and licence.
- **Experiments** (scripts and results in `docs/research/experiments/adaptive-layout/`; libraries downloaded to
  `/tmp/claude-0/dl-layout/`, never committed): `e01-classic.mjs` (worked examples), `layout-milp.mjs` (programmes,
  formulation, evaluator, seed), `e02-solve-times.mjs` (H2), `e03-stability.mjs` (H3), `e04-js-solvers.mjs` (pure-JS
  solvers). Environment: Node v22.23.5, 4-core Intel Xeon 2.10 GHz, Linux; HiGHS single-threaded WebAssembly. Browser
  runs were not made here (Node runs the same wasm; browser speed is U).
- **Independent check:** not yet done. A second reader should re-check the facts marked for the code in section 4
  (the scales, the CRAFT candidate rule, the formulation's constraints, the licence and size rows) before a work
  order uses them.

### 3.1 Search log

| # | Date | Where / query | Target | Result | Kept |
|---|---|---|---|---|---|
| 1 | 12-10 | web: CORELAP TCR worked example | lecture notes | only network-centrality pages | - |
| 2 | 12-10 | web: Lee Moore 1967 CORELAP | paper, method | Goetschalckx CAL chapter, VT report, DTIC reports | pointers |
| 3 | 12-10 | web: Armour Buffa 1963 CRAFT | paper | Management Science 9(2) 294-309 record only | S (record) |
| 4 | 12-10 | web: Seehof Evans ALDEP | paper | Goetschalckx; Scribd manuals (not opened) | pointers |
| 5 | 12-10 | www2.isye.gatech.edu | Goetschalckx ch. 17 "Computer Aided Layout" | 200, PDF | S (rules), P (tables) |
| 6 | 12-10 | apps.dtic.mil ADA131216, ADA171339 | DTIC layout reports | HTML challenge page, not the PDF | refused |
| 7 | 12-10 | macsphere.mcmaster.ca | El-Gammal 1972 thesis | 200 (5.6 MB), not read | - |
| 8 | 12-10 | web: Muther SLP A E I O U X | SLP values | pointers to richardmuther.com, Goetschalckx ch. 16 | pointers |
| 9 | 12-10 | www2.isye.gatech.edu | Goetschalckx ch. 16 "Layout Methodology" | 200 | S, P (tables) |
| 10 | 12-10 | web: QAPLIB nug12 578 | data | QAPLIB site; netlib TOMS 754 | pointers |
| 11 | 12-10 | qaplib.mgi.polymtl.ca | nug12.dat, nug12.sln | 502 connect_unreachable | refused |
| 12 | 12-10 | netlib.org/toms-2014-06-10/754 | nug12.dat | 200 | P (data) |
| 13 | 12-10 | web: Liggett 2000 | paper | Structurae record only | open |
| 14 | 12-10 | web: Anjos Vieira 2017 | review | CORE copy, GERAD | - |
| 15 | 12-10 | core.ac.uk (curl and fetch tool) | Anjos and Vieira PDF | Cloudflare challenge / 403 | refused |
| 16 | 12-10 | gerad.ca, publications.polymtl.ca | G-16-05 | 404 / Incapsula challenge | refused |
| 17 | 12-10 | web: ALDEP 64 16 1024; CORELAP 6..1 | second copies | VT report (Nanda), muni.cz CORELAP help | - |
| 18 | 12-10 | tugraz.at | Burkard et al. QAP survey | 200 | P (formulation), S (history) |
| 19 | 12-10 | is.muni.cz | CORELAP_HELP.pdf | HTML, not the PDF | refused |
| 20 | 12-10 | vtechworks.lib.vt.edu | Nanda, review of CAL packages | 200 | S |
| 21 | 12-10 | cowles.yale.edu | Koopmans and Beckmann 1955 discussion paper | HTML, not the PDF | refused |
| 22 | 12-10 | web: Muther Hales SLP 4th ed. | Muther's own document | richardmuther.com capsule summary | - |
| 23 | 12-10 | richardmuther.com | SLP capsule summary (4th ed., 2015) | 200 | P |
| 24 | 12-10 | web: Meller Narayanan Vance; Sherali Fraticelli Meller | papers | records; Huchette et al. arXiv 1602.07760 | pointers |
| 25 | 12-10 | arxiv.org 1602.07760v1 | Huchette, Dey, Vielma | 200 | P |
| 26 | 12-10 | raw.githubusercontent.com joehuchette/floor-layout, FloorLayout.jl | instances | README, get_problem_data.jl 200; LICENSE 404; GitHub API not enabled for this session | P (instance sizes) |
| 27 | 12-10 | peterwonka.net with browser headers | Wu et al. 2018 main paper | 200 (113 MB) | P |
| 28 | 12-10 | registry.npmjs.org | highs, javascript-lp-solver, glpk.js, yalps, heap | 200, tarballs | P |
| 29 | 12-10 | raw.githubusercontent.com ERGO-Code/HiGHS | LICENSE.txt | 200, MIT | P |
| 30 | 12-11 | web: OR-Tools CP-SAT WebAssembly | ports | cpsat-js, or-tools-wasm | pointers |
| 31 | 12-11 | registry.npmjs.org | or-tools-wasm, cpsat-js; CBC wasm names | 200; CBC names 404 | P (metadata) |
| 32 | 12-11 | raw.githubusercontent.com hypar-io/HyparSpace | LICENSE.md, README | 200, MIT | P |

## 4. Findings by topic

### 4.1 The classic methods, stated exactly (H1)

**Inputs: the REL chart and its numbers.**

| Fact | Source, place | Level | Confidence |
|---|---|---|---|
| Muther's closeness letters: A absolutely necessary, E especially important, I important, O ordinary, U unimportant, X not desirable, XX extremely undesirable; value A 4, E 3, I 2, O 1, U 0, X -1, XX -2, -3, -4; diagram lines 4, 3, 2, 1, none, wavy | RMA SLP capsule summary, 4th ed. (2015), conventions panel | P | high |
| Each rating carries a reason code; a U rating needs none | search summaries of SLP guides | U | - |
| ALDEP's fixed values A 64, E 16, I 4, O 1, U 0, X -1024 (powers of four; X large negative) | Goetschalckx ch. 17, Table 17.21; Nanda (VT), ALDEP section, Table 2 values from Tompkins and Moore | S (two independent copies) | high |
| CORELAP's selection values A 6, E 5, I 4, O 3, U 2, X 1 (TCR); the location step uses user values (the example: mandatory 1024, A 64, E 16, I 4, O 1, U 0, X -1024) | Goetschalckx Tables 17.25 and 17.26; Nanda, CORELAP section (Lee and Moore's example used 6 to 1) | S | high |
| Other course scales (A 5..X 0; A 4..X -1; A 4..X -4) | search summary of lecture notes | U | - |
| A flow (from-to) chart is made symmetric by adding the two triangles; CRAFT's relationship is flow times cost per unit distance | Goetschalckx ch. 17 Spiral step 1 and CRAFT section; Nanda, CRAFT section | S | high |

So the numbers attached to the letters are a program's convention, not a standard. The app's `program-graph.js`
already stores `kind` (required, desired, forbidden) and `strength` 1 to 3 per relation (WO-03, line 86); a mapping
to Muther's letters (required = A, strength 1/2/3 = E/I/O, forbidden = X) is our inference and would be a choice for
the owner (section 11).

**The scores.**

| Score | Definition | Source | Level |
|---|---|---|---|
| Adjacency score | sum over adjacent pairs of the relationship value; "adjacent" is side contact (G16, MATCH) or corner contact too (ALDEP) | Goetschalckx eq. 16.1 and 17.4; ch. 17 ALDEP | S, reproduced P |
| Efficiency | e = (PA - NS) / (PA + PS - NS - NA): P/N positive/negative, A/S adjacent/separated; ranking by A equals ranking by e | Goetschalckx eq. 16.1 | S |
| Distance score | sum of r_ij d_ij with rectilinear centroid-to-centroid distance; plus distance to the outside min(xc, W - xc, yc, H - yc) times r_i0 | Goetschalckx eq. 16.4, 16.6 to 16.8, 17.6 to 17.8 | S, reproduced P |
| Shape-adjusted distance score | D plus, for each department, max(0, s_i - S_i) times a penalty | Goetschalckx eq. 17.9 | S |
| MATCH's adjacency | value times common boundary length, summed; the outside counts as a department | Goetschalckx ch. 17 MATCH | S |
| CORELAP's final score | boundary-to-boundary shortest rectilinear path, from mid-sides of unit squares, times the relationship value | Goetschalckx ch. 17 CORELAP | S, reproduced P |
| QAP (Koopmans-Beckmann) | min over permutations phi of sum_i sum_j f_ij d_phi(i)phi(j) (+ sum b_i,phi(i)); NP-hard | Burkard, Cela, Pardalos, Pitsoulis, sec. 1 and 2 | P |

**The procedures.**

- **CORELAP** (Lee 1966, Lee and Moore 1967): TCR_i = sum of the values with every other department. First the
  highest TCR (ties: larger area, then smaller index). Then, for the relationship level from A down, for each placed
  department in order of entry, the unplaced departments with that level form the candidates; one candidate enters;
  several: highest TCR, then area, then index. It is placed where the sum of its values with its new neighbours
  (the placement rating) is highest; ties: longest boundary with placed departments, then the first position clockwise
  from the top left. The layout grows like a crystal, so its outline is irregular (Goetschalckx ch. 17, Algorithm
  17.1; Nanda describes the same with "winner/victor" words and arbitrary final ties). S, high; the two copies differ
  only in the last tie-break (index versus arbitrary).
- **ALDEP** (Seehof and Evans 1967): first department at random; next, at random among unplaced departments rated at
  least the minimum closeness with the last one; none: at random among all. Placed in that order in a serpentine
  sweep of vertical strips of the sweep width, from the top left; many layouts generated, each scored, those under a
  minimum score dropped (Goetschalckx ch. 17; Nanda: the same, plus multi-storey and fixed locations). S, high.
- **CRAFT** (Armour and Buffa 1963): an improvement method from a given layout. Candidates for exchange are pairs (or
  triples) that are adjacent or of equal area; the estimated saving swaps their centroids; the best estimated
  exchange is made unit square by unit square, the actual saving computed, kept if positive; repeat until no
  exchange saves; variants 2-way, 3-way and their orders; dummy departments fill the rectangle; result depends on the
  start, so several starts are advised (Goetschalckx ch. 17; Nanda, CRAFT). S, high.
- **Spiral** (Reed 1967 manual method, Goetschalckx 1986): rank pairs by relationship (adjusted by relationships with
  the outside), grow a hexagonal adjacency graph greedily, then build a block layout in layers (Goetschalckx ch. 17).
  S, high.
- **SLP** itself (Muther 1961/1973): relationships, space, adjustment, then alternative plans X, Y, Z evaluated and
  one approved (capsule summary: the "full SLP pattern" ends in "alternative layouts" and "evaluation"). P, high.
  The procedure produces alternatives by design; it does not prescribe an algorithm.

**Counter-evidence and limits found.** Goetschalckx's own evaluation: computer layouts are "a very useful help" for
alternatives but cannot produce a final layout without human adjustment; CRAFT makes irregular shapes and, without
a cohesion cost, can scatter a department; CORELAP's building shape is irregular; ALDEP's quality per layout is low
and its values cannot be tuned (P for the text, high). Lobos and Donath 2010 (already in layout-methods.md) found no
generator in daily use. The facility-layout methods optimise flow or adjacency of departments with given areas; they
have no corridor, no daylight and no door rule; the "adjacency" of ALDEP counts a corner touch, which a plan cannot
use for a door (our reading of the definitions, medium).

### 4.2 Exact formulations for rooms in a rectangle

| Fact | Source, place | Level | Confidence |
|---|---|---|---|
| The floor layout problem: boxes with centre (cx, cy), lengths (lx, ly), on a fixed rectangle; area lx ly >= alpha (second-order-cone representable); aspect ratio enforced by width bounds ub = min(sqrt(alpha beta), L), lb = alpha / ub; objective sum p_ij (abs dcx + abs dcy) | Huchette, Dey, Vielma 2016, sec. 3, eq. 1 to 5 (Observation 1 from Castillo et al. 2005) | P | high |
| Non-overlap as a four-branch disjunction (i before j in x or y, or j before i); the big-M form with four binaries summing to 1 is Meller et al. 1999's model, about four times smaller than the ideal extended form but not ideal | Huchette et al., Definition 1, Proposition 1 (eq. 8) | P (S for Meller 1999) | high |
| Sherali, Fraticelli, Meller 2003: a polyhedral outer approximation of the area constraint, as accurate as wanted; symmetry breaking and branching priorities | Huchette et al. sec. 2; Operations Research 51(4) abstract via search | S | medium |
| Sequence-pair (Meller, Chen, Sherali 2007) and the "refined unary" formulation won all benchmarks; no formulation dominates; relaxation gaps stay 57 to 100 % even with valid inequalities | Huchette et al., sec. 8, Table 1 | P | high |
| CPLEX 12.6, 4 h: apte (9), xerox (10), hp (11), Camp91 (10), Bozer97-1 (9) solved in 161 to 5251 s by the best variants; Bozer97-2 (12) 4299 s; Bazaraa75-1 (13) 3171 s; Bazaraa75-2 (14) and Bozer91 (15) unsolved, best gaps 25.5 % and 21.7 %; Gurobi 6.0 "not competitive" | Huchette et al., Table 1, sec. 8; sizes from FloorLayout.jl get_problem_data.jl (P) except the MCNC ones (9, 10, 11: U) | P | high |
| Wu et al. 2018: rectangles (x, y, w, d) inside the domain; non-overlap with four binaries, M = w + d, sum >= 1 (eq. 2); objective the uncovered area Area - sum w d (MIQP, non-convex); size bounds and target-size error (eq. 5, 6); aspect ratio with an orientation binary (eq. 7); boundary contact with a binary per candidate edge (eq. 9); adjacency as a hard constraint forcing an overlap of at least c, the door's contact length, with a direction binary (eq. 10) | Wu et al., main paper sec. 5.1, 5.2 | P | high |
| Wu et al. use Gurobi, accept sub-optimal solutions that meet all constraints, give Gurobi 90 to 110 % size bounds and relax them by 10 % until a feasible solution comes in reasonable time, and stop at 5 s for up to 20 rooms | Wu et al., sec. 5.4 | P | high |
| HiGHS solves LP, MILP and convex QP; not mixed-integer QP; so Wu's objective (sum w d) cannot be used as is in HiGHS | highs-js README "What can it solve?" | P | high |

### 4.3 Solvers for the browser

| Fact | Source | Level |
|---|---|---|
| highs-js 1.16.0 (2026-11-20), MIT ("Copyright (c) 2023 highs-js, (c) 2026 HiGHS"); HiGHS itself MIT (ERGO-Code LICENSE.txt); WebAssembly build for Node and browsers; single-threaded (Workers for parallel or responsive use); CPLEX LP text, MPS, or sparse arrays; persistent model with setSolution (MIP start), setBasis (LP warm start), getIis, feasibilityRelaxation, multiple objectives, callbacks with interrupt; options time_limit, mip_rel_gap, mip_improving_solution_save, mip_max_improving_sols | package README, types.d.ts, package.json, LICENSE | P |
| highs.wasm 3,985,864 bytes (1,358,213 gzipped), highs.js 168,538 bytes; tarball sha256 633fafdf...f9af3 | measured here | P |
| javascript-lp-solver 1.2.0 (2026-11-28): Unlicense; branch-and-cut MIP, timeout and tolerance options; 356 KB browser module | package LICENSE, README | P |
| YALPS 0.6.4 (2025-12-24): MIT; dense matrix; its README says "a few hundred" integer variables at most and recommends glpk.js for large or integral problems; needs heap 0.2.7 (MIT) | package README, package.json | P |
| glpk.js 5.0.0: GPL-3.0, so only as a separate program under the library rule, never in the app's code | package.json | P |
| or-tools-wasm 2.2.1 (2026-12-04), Apache-2.0, 180 MB unpacked, CP-SAT, routing, MIP; cpsat-js 1.6.0 (2026-12-05), Apache-2.0, 12.8 MB unpacked. Both community ports; both published less than two weeks before this note, so not pinnable under the artifact rule yet; not run here | npm registry metadata | P (metadata), U (quality) |
| CBC as an npm WebAssembly package: none found under the names tried | npm registry 404s | U |

### 4.4 Alternatives and how products present them

- **Generating several:** HiGHS keeps improving solutions (mip_improving_solution_save, mip_max_improving_sols, P),
  which are a trajectory, not a diverse set. Distinct alternatives need no-good cuts on the topology binaries (a cut
  that requires at least k side binaries to differ from each earlier solution); this is standard MILP practice
  (inference, not measured here). Enumerating topologies is what Medjdoub and Yannou do (72 consistent topologies for
  10 rooms) and GPLAN does (256 to 1300 layouts per graph), both already in layout-methods.md; GPLAN's authors list
  "too many to read" as the first limitation. ALDEP and CRAFT generate alternatives by random starts (P via
  Goetschalckx); SLP itself ends in plans X, Y, Z evaluated against weighted factors (P, capsule summary).
- **Products (prior art):** HyparSpace is MIT (LICENSE.md, P; this corrects layout-methods.md, which found no licence),
  and splits into zone planning (Space Planning, Circulation, which make space boundaries from building geometry) and
  layout functions that furnish them (README, P); its algorithm was not read here (open). TestFit, Finch3D, Maket,
  Archistar and Autodesk Forma were covered at the home-page level in layout-methods.md (S at best); none states its
  method or a satisfaction rate.

### 4.5 Edges

| Edge | What happens, measured or read | Level |
|---|---|---|
| Boundary too small (sum of minimum areas > W H) | the MILP is infeasible; HiGHS reports it and can return an IIS or a feasibility relaxation (P, README); our fixed-topology LP became infeasible at 0.90 of the reference width (e03) while a fresh MILP may still fit | P |
| A feasible boundary where no layout is found in time | office20 unseeded: no incumbent in 5, 60 or 300 s, even with every relation removed (pure packing) (e02 and a run in section 6.2) | P |
| Minimum widths | width bounds lb, ub from area and aspect ratio (Castillo's rule); a 5 m2 WC at aspect 3 is at least 1.29 m wide | P |
| Fixed rooms (adaptive reuse) | fix x, y, w, h by bounds; fixed rooms also fix their pairs' side binaries, which shrinks the search (inference) | U |
| Ties | CORELAP: TCR, then area, then index; CRAFT: best estimate, kept only if actual saving is positive; in a MILP, equal optima and identical rooms (four consult rooms) multiply the search; mirror symmetry was broken here by keeping room 0's centre in the lower-left quadrant | S, P |
| Required versus desired | required (A) as hard contact of at least a door width (Wu eq. 10, P); desired weighted by shared wall length (MATCH, S) | P, S |
| Forbidden (X) | ALDEP: -1024 in the score (S); here: hard separation by a gap of 0.5 m in x or y, which forbids even a wall with no door (a stricter reading than "no door"; a door-length cap would need more binaries) | S, P |
| Area accuracy | tangent cuts make area a lower bound with up to about 2 % under-run (measured max area error 1.0 to 2.1 % when not growing); without an upper bound rooms grow into spare space (37.5 % at 5 s, up to 149 % in the fixed LP with a weak perimeter penalty); a perimeter penalty of 1 kept growth under 2 % | P |
| A corner touch | ALDEP counts it as adjacency; a plan cannot put a door there; the app's scorecard (`bimPlScore`) counts a shared wall of at least 1 m | S, P |

## 5. The formulation recommended

Small enough to implement, stated as `layout-milp.mjs` builds it (inference from the sources in 4.2; measured in 6).

**Data:** rooms i with target area a_i and maximum aspect beta (3 here); the boundary rectangle W x H; pairs with a
letter: A (required), E, I, O (desired, weights 3, 2, 1 after Muther), X (forbidden); door length c (1.0 m); gap g for
X (0.5 m); M = 2 max(W, H).

**Variables:** per room x_i, y_i (lower-left corner), w_i, h_i (continuous); per pair four binaries L, R, B, T (i
left of, right of, below, above j); per weighted pair four contact binaries cL, cR, cB, cT and a shared-wall length s.

**Constraints:**
1. Containment: x_i + w_i <= W, y_i + h_i <= H, x, y >= 0.
2. Size: lb_i <= w_i, h_i <= ub_i with ub_i = min(sqrt(a_i beta), W, H), lb_i = a_i / ub_i (aspect ratio by bounds).
3. Area (outer approximation): h_i + (a_i / w_k^2) w_i >= 2 a_i / w_k at K = 6 points w_k across [lb_i, ub_i].
4. Non-overlap: x_i + w_i + g_ij <= x_j + M (1 - L), and the same for R, B, T; L + R + B + T >= 1 (g_ij = g for X pairs, else 0).
5. Contact (weighted pairs): cK <= K for each side K; cL + cR + cB + cT <= 1; touching: x_i + w_i >= x_j - M (1 - cL) (and so on); s <= overlap on the other axis + M (1 - cK) (two inequalities per side); s <= M (cL + cR + cB + cT).
6. Required pairs: cL + cR + cB + cT >= 1 and s >= c.
7. Symmetry: room 0's centre in the lower-left quadrant.

**Objective:** maximise sum over weighted pairs of weight times s, minus mu times sum (w_i + h_i) (mu 0.1 to 1; it stops
rooms growing into spare space).

**Two modes:**
- *Search* (MILP): sizes 372 rows and 148 binaries for 8 rooms, 664 and 316 for 12, 1458 and 836 for 20.
- *Re-dimension* (LP): every L, R, B, T, cK fixed at the current layout's values; only x, y, w, h, s remain. Solved in
  about 2 ms for 12 rooms. Optional move penalty lambda sum (abs d centre) for the search mode when started from the
  current layout.

**What it leaves out** (each a reason for the owner to choose scope): corridors (a corridor could be a room with
width bounds, as Wu does), doors to corridors, daylight edges (Wu's eq. 9 adds them with one binary per candidate
edge), non-rectangular boundaries (Wu's hierarchical scheme; H4's side), multiple storeys.

## 6. The experiments

### 6.1 The worked examples reproduced (e01-classic.mjs, e01-results.txt)

Data: the Tompkins and Moore (1978) seven-department example as Goetschalckx gives it (flows, areas, REL chart) and
nug12 from netlib TOMS 754. All 20 checks pass on the first run.

| Method | Published value | Computed |
|---|---|---|
| Spiral: total symmetric flow | 435 | 435 |
| Spiral: adjacency score of Fig. 17.6; of Fig. 17.7 | 385; 405 | 385; 405 |
| ALDEP: selection order with minimum E and the trace's random picks | 3, 7, 6, 5, 2, 1, 4 | same |
| ALDEP: serpentine layout score (corner adjacency, A64..X-1024); maximum | 260; 270 | 260; 270 |
| Scoring example (ch. 16): adjacency score with flows, side contact | 260 | 260 |
| Scoring example: rectilinear centroid distance score, 10 x 10 squares | 8,150 | 8,150 |
| CORELAP: TCR (A6..X1) | 19, 22, 14, 19, 23, 22, 17 | same |
| CORELAP: selection order | 5, 6, 7, 2, 1, 4, 3 | same |
| CORELAP: distance score in unit squares | 42 | 42 |
| CRAFT: initial distance score | 815 | 815 |
| CRAFT: iteration 1, candidate pairs and all 16 estimated savings (Table 17.30) | 16 of 16 | 16 of 16 |
| CRAFT: after the D-H exchange (estimate 90, actual 60) | 755 | 755 |
| CRAFT: iteration 2, all 18 estimated savings (Table 17.31) | 18 of 18 | 18 of 18 |
| CRAFT: after the C-H exchange | 740 | 740 |
| CRAFT: no improving 2-way exchange in iteration 3 | 0 | 0 |
| QAP nug12: cost of the reported optimal permutation | 578 | 578 |

Two extra measurements (our construction, not published): the same eight departments as equal cells on a 4 x 2
grid, solved exactly by enumerating 40,320 assignments, have an optimum of 570, while best-improvement pairwise
exchange (CRAFT's rule) from three starts stops at 580; on nug12, pairwise exchange from 20 random starts reached 586
at best (median 610, worst 644), never the optimum 578. Exchange methods stop at local optima, as their sources say.

### 6.2 Solve times (e02-solve-times.mjs, e02-results.txt)

Programmes: a house (8 rooms, 93 m2, 2 A, 7 desired, 1 X), the clinic of layout-methods.md (12 rooms, 194 m2, 1 A,
12 desired, 2 X), an office (20 rooms, 299 m2, 2 A, 17 desired, 2 X); boundary height fixed, width so the programme
fills 90 %. HiGHS 1.16 (wasm), one fresh process per solve, mip_rel_gap 1e-4. Objective = weighted shared wall minus
0.1 times sum (w + h).

| Rooms | Start | Limit | Status | Objective | Dual bound | Gap | Nodes | Required met | Desired met |
|---|---|---|---|---|---|---|---|---|---|
| 8 | none | 5 s | time limit | 68.83 | 144.48 | 110 % | 1,953 | 2/2 | 6/7 |
| 8 | none | 60 s | time limit | 94.42 | 125.41 | 33 % | 33,768 | 2/2 | 6/7 |
| 8 | none | 600 s | **optimal at 241 s** | 94.67 | 94.68 | 0 % | 107,843 | 2/2 | 6/7 |
| 12 | none | 5 s | time limit | 51.61 | 307.39 | 496 % | 198 | 1/1 | 5/12 |
| 12 | none | 60 s | time limit | 116.80 | 254.12 | 118 % | 10,602 | 1/1 | 8/12 |
| 20 | none | 5, 60, 300 s | time limit | **no layout** | 298, 288, 265 | - | up to 23,911 | - | - |
| 20 | none, no relations (packing only) | 60 s | time limit | no layout | - | - | - | - | - |
| 8 | shelf seed (score 57.9) | 5 / 60 s | time limit | 67.20 / 94.42 | 138.6 / 125.8 | 106 / 33 % | | 2/2 | 5/7, 6/7 |
| 12 | shelf seed (score 65.4) | 5 / 60 s | time limit | 51.69 / 116.80 | 307.4 / 254.1 | 495 / 118 % | | 1/1 | 6/12, 8/12 |
| 20 | shelf seed (score 122.7) | 5 / 60 s | time limit | 106.96 / 106.96 (the seed, not improved) | 298.0 / 287.5 | 179 / 169 % | | 2/2 | 14/17 |

The pure-JavaScript solvers on the same model, 60 s (e04-js-solvers.mjs, e04-results.txt): javascript-lp-solver
1.2.0 found 75.88 for the house (HiGHS 94.42) and 78.23 for the clinic (HiGHS 116.80, but better than HiGHS's 5 s
51.61); YALPS 0.6.4 found nothing for either and stopped with "timedout".

What it shows: the best layout is often found early (the house's 60 s incumbent is within 0.3 % of the optimum) but
proving it takes minutes, because the big-M relaxation is weak (dual bound 33 % above at 60 s); this matches
Huchette et al.'s description of the typical trajectory and their 57 to 100 % relaxation gaps. At 20 rooms, the
search does not even find a packing without help; a construction heuristic's layout given as a start is accepted
but not improved in 60 s. A one-room "seconds" budget, as Wu et al. use with Gurobi, gives HiGHS poor incumbents
here (a gap of 110 to 500 %). One programme per size and one run per setting: the spread is not known (threat).

### 6.3 Stability while the boundary is dragged (e03-stability.mjs, e03-results.txt, e03-results-b.txt)

The clinic (12 rooms, 66 pairs), height 12 m, width dragged from 0.95 to 1.40 of 17.96 m in 10 steps (17.06 to 25.15
m). Base layout: the MILP at step 0 with 60 s. Fresh: the MILP from nothing at each step (10 s). Warm: the MILP started
from the previous layout with a move penalty lambda per metre of centre shift (10 s). Fixed: the base layout's
binaries fixed, an LP. Counted between consecutive steps: rooms whose wall neighbours (shared wall >= 1 m) change,
pairs whose relative side changes, mean centre shift as a share of the rectangle.

| Run | Method | Steps with a layout | Rooms changing neighbours (sum over steps) | Pairs changing side (sum) | Mean centre shift per step | Time per step | Score first to last |
|---|---|---|---|---|---|---|---|
| A (lambda 1, mu 0.1) | fresh | 8 of 9 | 78 over 7 compared steps (10 to 12 each) | 347 (33 to 55 each) | 51.8 % | 10 s (limit) | 102.6, then 67.5 to 118.2, erratic |
| A | warm | 9 of 9 | 0 | 0 | 0.0 % | 10 s (limit) | 102.6 throughout: frozen, ignores the new space |
| A | fixed LP | 9 of 9 | 13 | 6 | 2.5 % | 0.002 s | 102.6 to 116.6, but areas grow up to +149 % |
| B (lambda 0.1, mu 1) | fresh | 7 of 9 | 58 over 5 compared steps (10 to 12 each) | 242 | 49.5 % | 10 s | 72.1, then 35.4 to 109.2, erratic |
| B | warm | 9 of 9 | 24 (two jumps: steps 2 and 9, 12 rooms each) | 93 | 9.3 % | 10 s | 72.1, 107.8 from step 2 |
| B | fixed LP | 9 of 9 | 17 (0 to 5 per step) | 6 (0 to 2 per step) | 2.0 % | 0.002 s | 72.1 to 78.6, area error under 2 % |

Drag back with the fixed LP (both runs): feasible from 1.40 down to 0.95; infeasible at 0.90, 0.85, 0.80.

What it shows: a fresh exact solve is not usable for live dragging: almost every room changes neighbours at every
step, and 2 of 9 steps produced no layout within 10 s. A warm start with a move penalty is a dial between frozen and
jumping, decided by lambda, and each step still costs the full time limit. Holding the topology is stable by
construction; its few "neighbour changes" are shared walls crossing the 1 m door threshold as rooms stretch, not new
arrangements. Its cost: it cannot discover a better arrangement (run B's warm search found 107.8 where the fixed LP
stays at 78.6), and it fails when the boundary shrinks past the topology's fit. The design that follows: re-dimension
live with the LP, offer "search again" (the seeded MILP or the heuristic) as an explicit action, and fall back to it
when the LP is infeasible. One programme and one direction of drag were measured (threat).

## 7. The alternatives compared

Criteria, stated first: (1) exact, stated calculation that a user can check; (2) quality of layout (required met,
desired met, area error); (3) time for 8 to 20 rooms in a browser; (4) stability under a dragged boundary; (5)
licence and size under the library rule; (6) code the app must write and keep; (7) honesty about failure (reports
infeasible or a gap).

| Option | (1) Stated calculation | (2) Quality | (3) Time | (4) Stability | (5) Licence, size | (6) Code | (7) Failure reporting |
|---|---|---|---|---|---|---|---|
| Classic construction (CORELAP, ALDEP, Spiral) | yes, every rule and tie-break (H1) | low to medium; corner adjacency; irregular shapes (sources' own words) | milliseconds | none (re-run changes all) | none needed | about 100 to 200 lines each (inference) | the score only |
| Exchange improvement (CRAFT 2/3-way; the app's v1 pair swaps) | yes | local optimum (580 vs 570; nug12 586 vs 578) | milliseconds for 20 rooms (inference from n^2 swaps; app v1 8 ms for 12) | high if only accepted swaps change the plan (inference) | none | exists in part (`program-layout.js`) | the score only |
| MILP, HiGHS (search mode) | yes, with a proven bound and gap | best found (house optimal; clinic 8/12 desired at 60 s) | 8 rooms optimal 241 s; 12 rooms 118 % gap at 60 s; 20 rooms needs a seed | poor for fresh solves; a dial for warm starts | MIT; 4.0 MB wasm (1.36 MB gz) loaded on demand | adapter plus model builder (about 200 lines, from layout-milp.mjs) | status, gap, IIS, feasibility relaxation |
| LP re-dimension, fixed topology (HiGHS LP, or any LP) | yes | keeps the arrangement; adapts sizes | 2 ms for 12 rooms | high (0 to 2 side changes per step) | MIT (HiGHS); or an LP in javascript-lp-solver (Unlicense, 356 KB) | small: same builder, binaries fixed | infeasible when shrunk too far |
| javascript-lp-solver MILP | yes | lower (75.9 vs 94.4; 78.2 vs 116.8 at 60 s) | 60 s limit used | as MILP | Unlicense; 356 KB | same builder, another format | feasible / not |
| YALPS MILP | yes | none found | - | - | MIT; 10 KB + heap | - | timed out |
| glpk.js | yes | not run | not run | - | GPL-3.0: separate program only | - | - |
| OR-Tools CP-SAT ports | yes | not run | not run | - | Apache-2.0; 12.8 to 180 MB; under two weeks old | - | - |

Recommendation (follows from the table): **(a)** keep the deterministic construction plus exchange improvement
(the app's v1, with CRAFT's candidate rule and its estimated-then-actual saving check) as the first layout and as the
generator of alternatives from several starts, scored with the classic stated scores (adjacency score, efficiency,
distance score) next to the app's scorecard; **(b)** for a dragged boundary, re-dimension with the topology fixed as
an LP; **(c)** offer the MILP as an optional search in a Worker, seeded with the current layout, time-limited, showing
its gap and, when infeasible, the IIS in plain words; HiGHS-js is the one library that serves (b) and (c), subject to
the owner's approval under the library rule. What would change this: a formulation (sequence-pair, the refined unary
of Huchette et al., or symmetry handling for identical rooms) that brings 20 rooms to a proven optimum in seconds
in HiGHS; or the owner deciding that live dragging is not needed, in which case (b) adds nothing.

## 8. What the app already has

- `src/js/engine/bim/program-layout.js` (V236, pure part): WO-01 `bimPlBayWidth` (line 10), WO-02 `bimPlSmall` small-room
  clusters (line 31), WO-03 `bimPlBands` two bands on a corridor (line 68; its stacking is what the shelf seed here
  reused), WO-04 `bimPlWallGraph` (line 99), WO-05 `bimPlRoute` Dijkstra (line 136), WO-06 `bimPlCorridors` (line 159),
  WO-07 `bimPlStair` (line 213), WO-08 `bimPlScore` scorecard: fill, corridor share, area deviation, required met with a
  shared wall of at least 1 m, forbidden broken (line 236). No exchange search or alternative generation is in the file
  yet; the classic adjacency score and efficiency are not in the scorecard.
- `src/js/engine/bim/program-graph.js` (V234): relations carry `a`, `b`, `kind` ('required', 'desired', 'forbidden'),
  `rel` ('next'), `strength` 1 to 3 and `status` (line 86); `bimPgCollapse` (line 91) and the force layout
  (`bimPgTick`, line 132) give the bubble diagram that could seed a layout.

## 9. Risks and threats to validity

- One programme per size, one run per setting, one machine; Node, not a browser (the same wasm; browser timing U).
- The formulation is ours; stronger ones exist (Huchette et al.) and were not built; HiGHS options were left at
  defaults apart from the limits.
- The classic rules come from two course texts, both reproducing Tompkins and Moore (1978); the original 1963 and 1967
  papers were not read. The texts agree; Nanda's OCR is poor in places (letters garbled, numbers legible).
- The nug12 optimal permutation came from a search summary; its cost was verified here (578), which makes it P.
- The warm-start runs used a full 10 s per step; a shorter limit might reduce jumps (not measured).

## 10. Still open (U)

- Liggett 2000 (Automation in Construction 9(2)): no open copy; Anjos and Vieira 2017: CORE, GERAD and Polytechnique
  copies all refused a script; the Meller 1999 and Sherali 2003 papers themselves (reached through Huchette et al.).
- Armour and Buffa 1963, Lee and Moore 1967, Seehof and Evans 1967, Tompkins et al. "Facilities Planning" and Francis,
  McGinnis and White: not read in the original (rules S via two copies).
- Browser timing of highs-js; or-tools-wasm and cpsat-js quality (not run; too new to pin); a CBC WebAssembly build.
- Number and diversity of alternatives from no-good cuts in HiGHS: not measured.
- HyparSpace's space-planning algorithm (MIT; code not read).
- The independent second reader (protocol item 9).

## 11. The owner's decisions (asked together, with the evidence above)

1. Letter values: Muther's A 4 ... X -1 for the stated scores (P, his own document), or ALDEP's 64 ... -1024 that make
   one A worth four E (S)? And does the programme's `strength` 1/2/3 map to E/I/O with `required` = A, `forbidden` = X?
2. A forbidden pair: no door between them (a shared wall shorter than a door is allowed), or no shared wall at all
   (what was measured)?
3. Live dragging re-dimensions with the arrangement fixed, and "search for a better arrangement" is a separate
   action: accepted?
4. Approve research of HiGHS-js (MIT, 4.0 MB wasm, loaded only for the search and re-dimension) as a library under the
   library rule, or keep the solver out and do re-dimensioning with a small LP of our own (inference: feasible, as the
   LP has under 200 variables)?
5. The search's time budget shown to the user (for example 10 s, with the gap reported), and whether a layout with a
   gap may be offered as "best found".

## 12. References

All read 2026-12-10 or 2026-12-11.

1. Goetschalckx M. Logistics Systems Design, ch. 17 "Computer Aided Layout" (Spiral, LayOPT, BLOCPLAN, PLANOPT,
   ALDEP, CORELAP, CRAFT, MATCH). https://www2.isye.gatech.edu/~mgoetsch/cali/Logistics%20Systems%20Design/Full%20Text%20PDF/Computer%20Aided%20Layout.pdf
   Read: whole; Tables 17.1 to 17.34, eq. 17.1 to 17.9. S (rules), P (tables reproduced).
2. Goetschalckx M. Same, ch. 16 "Layout Methodology". .../Full%20Text%20PDF/Layout%20Methodology.pdf Read: Table 16.2,
   section 16.4, Tables 16.3 to 16.5. S, P (reproduced).
3. Nanda N. A Review of Computer Aided Facilities Layout Packages. M.Eng. project report, Virginia Tech.
   https://vtechworks.lib.vt.edu/bitstreams/ab0b8140-9f88-4d8f-a62c-ee01c51ed01a/download Read: 3.1.1 ALDEP, 3.1.5
   CORELAP, 3.1.6 CRAFT. S.
4. Richard Muther and Associates. SLP capsule summary, 4th edition (2015).
   https://richardmuther.com/wp-content/uploads/2021/06/SLP-On-Line-Training-SLP-Capsule-Summary.pdf Read: whole. P.
5. Burkard R E, Cela E, Pardalos P M, Pitsoulis L S. The quadratic assignment problem (Handbook of Combinatorial
   Optimization preprint). https://www.opt.math.tugraz.at/~cela/papers/qap_bericht.pdf Read: sec. 1, 2. P (S for
   Koopmans and Beckmann 1957, Econometrica 25(1) 53-76, not read).
6. Netlib, ACM TOMS Algorithm 754 (Li and Pardalos's GRASP code), nug12.dat. https://netlib.org/toms-2014-06-10/754
   Read: nug12.dat. P.
7. Huchette J, Dey S S, Vielma J P. Strong mixed-integer formulations for the floor layout problem. arXiv 1602.07760v1
   (2016). https://arxiv.org/pdf/1602.07760v1 Read: sec. 1 to 5, 8, Table 1. P. Instances:
   https://raw.githubusercontent.com/joehuchette/FloorLayout.jl/master/src/get_problem_data.jl (P); README of
   joehuchette/floor-layout (P); licences not found (404).
8. Wu W, Fan L, Liu L, Wonka P. MIQP-based layout design for building interiors. Computer Graphics Forum 37(2) 2018.
   https://peterwonka.net/Publications/pdfs/2018.EG.Wenming.MIQPFloorplan.pdf Read: sec. 5.1 to 5.4. P.
9. Meller R D, Narayanan V, Vance P H. Optimal facility layout design. Operations Research Letters 23 (1998/1999)
   117-127; Sherali H D, Fraticelli B M P, Meller R D. Enhanced model formulations for optimal facility layout.
   Operations Research 51(4) 2003 629-644. Records only; content via 7. S.
10. Anjos M F, Vieira M V C. Mathematical optimization approaches for facility layout problems. EJOR 261(1) 2017
    1-16. Not reached (CORE Cloudflare, GERAD 404). U.
11. Liggett R S. Automated facilities layout: past, present and future. Automation in Construction 9(2) 2000 197-215.
    Record only (Structurae). U.
12. Armour G C, Buffa E S 1963, Management Science 9(2) 294-309; Lee R C, Moore J M 1967, J. Industrial Engineering
    18, 195; Seehof J M, Evans W O 1967: records and the copies in 1 and 3. S.
13. highs-js 1.16.0 (npm `highs`), README, types.d.ts, package.json, LICENSE; HiGHS LICENSE.txt
    https://raw.githubusercontent.com/ERGO-Code/HiGHS/master/LICENSE.txt. P; run here.
14. javascript-lp-solver 1.2.0 (npm), README, LICENSE. P; run here.
15. YALPS 0.6.4 (npm `yalps`), README, package.json; heap 0.2.7 (npm). P; run here.
16. glpk.js 5.0.0 (npm), package.json licence GPL-3.0. P (metadata).
17. or-tools-wasm 2.2.1 and cpsat-js 1.6.0, npm registry metadata. P (metadata); not run.
18. Hypar. HyparSpace README and LICENSE.md (MIT). https://raw.githubusercontent.com/hypar-io/HyparSpace/master/README.md P.
19. `../research-program-to-plan/layout-methods.md` (2026-11-16) for slicing, duals, GPLAN, Medjdoub, Merrell, products. S (our own earlier note).
20. The app: `src/js/engine/bim/program-layout.js`, `src/js/engine/bim/program-graph.js`. P.

## After the independent check (2026-12-11)

`independent-check.md` confirmed the classic methods (Muther's A to X, ALDEP's 64 to -1024, CORELAP, CRAFT's 815, 755,
740), nug12 = 578 from a second copy, HiGHS-js 1.16.0 (MIT, 3,985,864 B wasm, MILP), javascript-lp-solver (Unlicense),
glpk.js (GPL-3.0) and that the fixed-topology model is a pure LP. One wording change: the 5 s solves **depend on CPU
load**. Run alone they reproduce (the house exactly; the clinic at a different layout of the same score class); run
beside two other solves, the house fell from 68.83 to 52.75 and the clinic found no layout, twice. This strengthens the
finding that a MILP is not a "seconds" tool for live use.
