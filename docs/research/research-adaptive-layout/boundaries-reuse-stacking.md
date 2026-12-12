# Layout in real boundaries: irregular sites, existing buildings, several storeys (H3, H4)

Research agent note, 2026-12-10 (finished 2026-12-11). One of four parallel notes for
`00-question.md`. Evidence levels as in `../research-protocol.md`: P (read in the source here), S (a
dependable secondary source, or a vendor's own claim), U (search summary only, or our own unchecked
reasoning). The experiment's script is `../experiments/adaptive-layout/e-b1-growth-boundaries.mjs`, its output
`../experiments/adaptive-layout/e-b1-results.txt`.

## 1. Abstract

The question for this side: how should the app lay out a programme inside a boundary that is not a clean
rectangle: an L-shaped or courtyard site, an existing building with fixed columns, cores, windows and
storey heights, or several floors? It must also say what keeps the layout steady while the user drags the
outline. Practice treats an existing building as a set of fixed facts. The facts are the column grid,
cores, shafts, windows and floor-to-floor height. The main feasibility test is the depth from window to core,
about 25 to 35 ft in residential practice (TAMU 2023, P). New York adds a width-to-depth rule for converted
units (ZR 15-112(c), P). Of the algorithms, a constrained-growth method on a grid (Lopes et al. 2010, P)
handles every case asked about through one representation: blocked cells for columns and cores, outside
cells for an L or a courtyard, and facade cells for windows. Our run gave 10/14 adjacencies with a 7 % worst
area error in about 8 ms. A minimum or "thick" rectangle partition (Eppstein's survey, P; Kim, Lee, Ahn 2021,
P) is the alternative. It cuts an outline into pieces for layout v1, but columns used as holes make it fall
apart. On drag, warm-starting from the previous room centroids was *worse* than a fresh solve: 6.3 against
2.6 of 12 rooms moved per step. Keeping each room's previous cells and repairing moved only 0.6 per step.
So H3 holds only in the "keep and repair" form. H4 holds for geometry: columns, cores, shafts, holes and
windows all fit the same grid. It does not hold for storey heights, slab type or services, which need a
separate check, though not a separate method. For several storeys, practice and the papers agree on two
stages: assign departments to floors with a vertical weight through the core, then lay out each floor with
the core fixed. Recommendation: keep v1 (bands) for rectangles. Add a grid growth layout for any other
boundary, with fixed elements as blocked cells, keep-and-repair re-solving, a feasibility screen run before
the layout, and two-stage stacking.

## 2. The hypotheses and their outcomes

- **H3.** Re-solving with the previous layout as a warm start, or with a penalty on moving, keeps the layout
  stable while the boundary is dragged, where a fresh solve jumps.
  **Outcome: partly supported, partly falsified (medium).** A warm start that keeps the previous *cells*
  (keep and repair) moved 0.58 of 12 rooms per 1 m step and shifted centroids by 0.07 m on average. A fresh
  deterministic solve moved 2.58 rooms (1.01 m). A warm start that only re-seeds at the previous
  *centroids* moved 6.33 rooms (1.19 m), the worst of the four, and it met fewer adjacencies (56 % against
  72 %). Re-seeding at the previous seed *cells* came between them (1.50 rooms, 0.33 m). So "warm start"
  alone is not enough: what is carried over decides stability. Keeping cells also keeps their faults. When
  the outline shrank, the area error under keep-and-repair grew from 0 % to 39 % over six steps, because
  rooms that lost cells could not grow back. A rule for when to fall back to a fresh solve is needed. Hypar's
  code shows the same idea in practice: a user's edits are re-attached to the nearest space within 2 m of the
  stored centroid (P).
- **H4.** Adaptive reuse (fixed walls, columns, cores and windows of an existing building) can be expressed
  as blocked cells or fixed rectangles in the same formulation, without a separate method.
  **Outcome: supported for geometry, falsified as the whole of feasibility (medium-high).** In the run,
  columns and the core were blocked cells and windows were facade cells, with no change to the method.
  Hypar's own space-planning function does the same: cores become voids in the floor profile, existing walls
  split the floor into zones, and the floor is inset to a perimeter band (P). What practice says decides
  feasibility is partly *not* geometry on the plan. That covers floor-to-floor height, post-tensioned slabs
  that cannot be cut, MEP risers, elevator power and stair pressurisation (TAMU, NMHC/ULI, Calgary; P), and
  zoning eligibility by age of building (NYC; P). These are a screen run before the layout, Gensler-style
  (S), and not cells. Risers can be cells: wet rooms carry a link to a fixed riser element, as the run linked
  the WC to the core.

## 3. Method

**Sources by kind.** Practitioner and agency documents read in full or by section: the NYC Office Adaptive
Reuse Study (2023), NYC Zoning Resolution 15-11 and 15-112, NY Multiple Dwelling Law 277, Hunt and
Gilliland (TAMU, 2023), NMHC/ULI "Behind the Facade", and Calgary's "Key Considerations" (2026). Firm
statements: Gensler's blogs and service page, and a Marketplace interview with Gensler's lead. Papers:
Lopes et al. 2010, Green et al. 2019, Eppstein 2009, Kim, Lee and Ahn 2021, Lingas et al. 1982 (abstract),
Daniels, Milenkovic and Roth 1995, Afrazeh et al. 2010, Bernardi and Anjos 2013 (abstract). Open code read as
text: Hypar's `HyparSpace` (MIT) and mikolalysenko's `rectangle-decomposition` (MIT). Vendor documents:
TestFit, Autodesk Forma, Kadence and Gable. App code: `src/js/engine/bim/program-layout.js` and
`generated-elements.js`.

**Search log.**

| # | Where | Query | Result | Kept / set aside |
|---|---|---|---|---|
| 1 | Web | Gensler office-to-residential conversion algorithm floor plate depth | Gensler pages, Marketplace, Fast Company | Kept: Gensler service page, blogs, Marketplace (fetched). Fast Company's "150 aspects" only seen in the summary (U) |
| 2 | Web | NYC office conversion light and air floor plate depth 30 feet | NYC study, appendix 3 deck, Arup, ZR | Kept: study (read), ZR (read). Appendix 3 too big for the fetch tool; Arup 404 to a script |
| 3 | Web | Lopes Tutenel Smelik constrained growth pdf | TU Delft links (503, timeout) | Copy found through OpenAlex in TNO's repository, read in full |
| 4 | Web | Calgary office conversion guidelines floor plate | Calgary pages and PDFs | Kept: Key Considerations (read in full). Incentive guide downloaded, not needed |
| 5 | Web | ULI "Behind the Facade" core to window | NMHC copy, ULI articles | Kept: NMHC PDF (physical sections read). ULI's urbanland 403 |
| 6 | Web | office conversion "window to core" depth feet | TAMU, Cornell, Milrose, NAIOP | Kept: TAMU (read in full). Milrose's 30 ft habitable-room rule, Cornell's 26 ft and NAIOP's 68-70 ft plate only from the summary (U) |
| 7 | Web | constrained growth floor plan github | Green et al. 2019, Camozzato thesis | Kept: Green et al. (read). Thesis host timed out |
| 8 | GitHub API | floor plan generator; space planning; rectilinear partition; largest empty rectangle; org:hypar-io; stacking plan; test fit | 0 to 231 hits; few licensed | Kept: hypar-io/HyparSpace (MIT), Function-SpacePlanning. Others unlicensed or off-topic; repo-level API refused ("not enabled for this session"), so read through raw.githubusercontent.com |
| 9 | Web | minimum edge length rectangular partition NP-hard Lingas 1982 | MIT bib record, arXiv 2111.01970 | Kept both (read) |
| 10 | Web | Daniels Milenkovic Roth largest axis-parallel rectangle | Harvard TR-22-95 | Kept (abstract and intro read) |
| 11 | arXiv | 0908.3916 (Eppstein) | | Kept: section 3 read |
| 12 | raw GitHub | mikolalysenko/rectangle-decomposition | MIT, JS, holes supported | Kept (README, licence, package) |
| 13 | Web | multi-floor facility layout two-stage Meller Bozer | abstracts only | Kept: abstracts (S). No open full text |
| 14 | OpenAlex | multi-floor facility layout floor assignment, open access | 7 hits | Kept: Afrazeh et al. 2010 (read). TTU 403, UCL 500 |
| 15 | Web | stacking plan blocking plan workplace guide | vendor blogs | Kept: Kadence, Gable (fetched, S) |
| 16 | Web | TestFit help site boundary regenerate | TestFit blog, knowledge base behind login | Kept: blog (S). KB refused (login) |
| 17 | Web | Autodesk Forma building layout geometry changes | Forma blog posts | Kept as S, from the summary only; not fetched (U for detail) |
| 18 | Semantic Scholar API | Lopes, Merrell | 429 rate limit | Set aside |

**Refused or unreachable hosts (2026-12-10):** www.nyc.gov (Akamai 403 to scripts; the fetch tool reached the
study's PDF, and the appendix deck exceeded 10 MB); graphics.tudelft.nl and publications.graphics.tudelft.nl
(503 or timeout); meriva.pucrs.br (timeout); api.github.com repository endpoints and codeload.github.com
(session-bound, 403); urbanland.uli.org (403); support.testfit.io (login); api.semanticscholar.org (429);
ttu-ir.tdl.org (403); discovery.ucl.ac.uk (500); arup.com PDF (404 to a script); publications.polymtl.ca
(empty page).

**Experiment.** E-B1, Node v22.23.5 on an Intel Xeon at 2.10 GHz. The script is deterministic: three repeat
runs gave the same layouts, and times varied from 6.0 to 9.3 ms. Section 6 has the numbers.

**Independent check.** Not done by this agent. Protocol step 9 needs a second reader for every fact the code
will use (section 4's P rows). Until then they stay as listed.

## 4. Findings by topic

### 4.1 Adaptive reuse in practice: what is fixed, what decides feasibility

| # | Finding | Source, section | Level | Confidence |
|---|---|---|---|---|
| R1 | Physical feasibility of a conversion rests on floor plate size and shape, envelope and facade, where the core sits, ceiling heights, and energy and acoustics. Older buildings with shallow plates and operable windows convert most easily. Post-1960s plates are deeper with curtain walls, so apartments lay out less efficiently. 180 Water Street was made to work by carving an internal courtyard. | NYC Office Adaptive Reuse Study, Jan 2023, "Architectural Findings" p. 21 | P | high |
| R2 | In NYC, eligible conversions use the light-and-air rules of MDL 277 instead of the yard and window-distance rules for new buildings. Eligibility depends on district and on year of construction (pre-1961, pre-1977 or pre-1997 by area). The MDL caps residential FAR at 12 for most buildings. | same, "Regulations Governing Reuse" p. 12; ZR 15-11 (amended 2024-12-05) | P | high |
| R3 | ZR 15-112(c): where a storey has more than one unit, each unit's average width must be at least a quarter of its depth. Depth runs from the farthest point in the unit to the exterior wall whose windows meet the light rule, measured at right angles to that wall. | ZR 15-112 (amended 2011-02-02), read from zr.planning.nyc.gov on 2026-12-10 | P | high |
| R4 | MDL 277(7)(b): every converted unit needs at least one window onto a street, a court (15 ft deep at right angles to the window, 100 sq ft) or a 30 ft rear yard, with listed exceptions down to 15-20 ft. A living room's window area is 10 % of its floor area, falling to 5 % for large rooms, and at least half must open. | NY MDL section 277, current revision 2026-08-28, nysenate.gov | P | high |
| R5 | Architects interviewed in Texas agreed on the fixed facts: floor-to-floor height (new residential needs about 9 ft 6 in; most offices have at least 11 ft), column spacing (30 x 30 ft in 1980s offices is adequate; smaller may not be), elevators (separate access for residents), MEP and HVAC age (vertical runs save cost), plate size (8,000 to 10,000 sq ft preferred) and plate shape. The optimal core-to-exterior "relief span" is 25 to 35 ft; beyond that units get a tunnel effect. Post-tensioned slabs cannot be cut, which raises risk. Lounges or gyms by the core and atriums are fallbacks, but none beats a shorter span. | Hunt and Gilliland, TAMU Publication 2374, 2023-02-20 (read in full) | P | high for the practitioners' consensus; medium as a general rule (Texas, 1980s Class A) |
| R6 | Developers named the floor plate, column grid, floor-to-floor height, window systems, HVAC and sewer outfall as what must be studied. Moving from central toilets to per-unit risers forced unit layouts to follow the building. Cutting slabs needed structural checks, and one floor had no rebar. Bedrooms without natural light were a common answer to large plates. | NMHC/ULI "Behind the Facade", "The Physical Picture" pp. 12-15 | P | high (interviews) |
| R7 | Gensler's tool weights building form 30 %, floor plate 30 %, servicing 20 %, site context 10 % and envelope 10 %. | Gensler office-to-residential services page | S (vendor) | medium |
| R8 | Gensler's algorithm divides the local average unit size by the window-to-core depth to get unit width. 25 ft wide by 30 ft deep is good; 10-12 ft by 50-60 ft is not. Office depths are often 50 to 60 ft. Over 800 buildings were scored, with 25 to 30 % viable; a later post says over 1,300 assessed and about 25 % suitable. | Marketplace interview with S. Paynter, 2023-06-02; Gensler blog "What we learned assessing ..." | S | medium |
| R9 | Gensler's design responses: treat the plate as changeable (voids, light wells, removed bays, shafts cut through the core), give deep interior zones to amenities, vary units to fit the column spacing and facade module, and upgrade facades. | Gensler blog, 5 strategies, New York | S | medium |
| R10 | Calgary, after 21 approved conversions, lists title agreements, hoarding, provincial warranty, site servicing, occupancy reclassification, elevator emergency power and stair pressurisation. There is no geometric rule; the city calls the list non-prescriptive. | Calgary, Key Considerations for Downtown Office Conversions, 2026-05-27 (read in full) | P | high |

What this means for the app (inference, medium). The plan-level facts, which are columns, cores and shafts, the
facade with or without windows, and existing walls kept, belong in the layout as fixed elements. The section
and system facts belong in a feasibility screen beside it: floor-to-floor height, slab type, risers, elevators,
zoning eligibility, and a depth check against a daylight limit or the width/depth ratio. A conversion is a
test fit of units or rooms into that frame. The depth rule is a cheap check on any cell layout: the farthest
cell from a facade edge, and width divided by depth.

Counter-evidence and gaps: the 30 ft "habitable room within 30 ft of a window" figure seen for NYC (Milrose)
was not read at its source (U), and practitioners measure depth in different ways (window to core, core to
exterior wall, whole plate). Gensler's thresholds are not published. NAIOP's 68-70 ft "ideal plate" is a whole
double-loaded plate, not a window-to-core depth (U). Bedrooms without light (NMHC) show that a hard window
rule is not universal.

### 4.2 Algorithms for irregular and constrained boundaries

| # | Finding | Source | Level | Confidence |
|---|---|---|---|---|
| A1 | Constrained growth: the footprint polygon is rasterised to a grid (for example 0.5 m cells). Cells outside the building are part of the grid, so the outline need not be a rectangle. Seeds are chosen from a weight grid: cells far enough from walls weigh 1, and cells near the seeds of required neighbours get high weights. Rooms grow first as rectangles up to a maximum size, then as L-shapes, using the longest free line, with U-shapes prevented. Leftover cells go to the neighbour that holds most of the boundary. The method is hierarchical (zones, then rooms) and is re-run N times to rank alternatives. If an adjacency fails, generation restarts. Times: an 11 x 9 m house under 100 ms; an L-shaped 17 x 20 m villa about 1 s. For several floors, the stair room is copied to the same place on each floor and other rooms grow round it. Stated limits: no dimension constraints per room (L-shaped garages), random door positions, no arbitrary angles. For angles they suggest axis-aligned parts, each with its own rotation, laid out separately and then joined. | Lopes, Tutenel, Smelik, de Kraker, Bidarra 2010, GAME-ON (TNO repository copy, read in full) | P | high |
| A2 | A variant grows cell by cell without the rectangle preference; a thousand connected buildings take a few seconds; rooms may not grow into exterior walls. | Green, Salge, Togelius 2019, arXiv 1906.05094 | P | high |
| A3 | The minimum number of rectangles in a partition of an orthogonal polygon with n vertices and h holes is n/2 + h - g - 1, where g is the largest set of disjoint "good diagonals" (segments joining two concave vertices). Finding it is a maximum independent set in a bipartite graph, so it is polynomial: O(n^2.5) by Hopcroft-Karp, O(n^1.5 log n) with range searching. Found independently by Lipski et al. 1979, Ohtsuki 1982 and Ferrari, Sankar and Sklansky 1984. | Eppstein 2009, arXiv 0908.3916, section 3 (originals not read: S for them) | P | high |
| A4 | An open JavaScript implementation of A3 exists, handles holes, and cites Lipski, Ohtsuki and Suk et al.: `rectangle-decomposition` 1.0.0, MIT, with three small dependencies. | github.com/mikolalysenko/rectangle-decomposition (README, LICENSE, package.json read) | P | high (code not run) |
| A5 | Minimum-ink partition (least total cut length) is polynomial without holes (O(n^4), O(n^3) in special cases) and NP-complete with holes, even point holes. | Lingas, Pinter, Rivest, Shamir 1982, abstract (MIT bib record) | P (abstract) | high |
| A6 | "Thick" partition (maximise the shortest side of any rectangle, so no slivers) is O(n^3 log^2 n) without holes, using cuts from vertices. The decision version is NP-complete with holes. Minimum ink is O(n^3). | Kim, Lee, Ahn 2021, arXiv 2111.01970, abstract | P | high |
| A7 | The largest axis-parallel rectangle in a general polygon with holes is O(n log^2 n), with a lower bound of Omega(n log n). On a grid, the histogram method gives it in O(cells), as measured in E-B1. | Daniels, Milenkovic, Roth 1995, Harvard TR-22-95 (abstract and intro) | P | high |
| A8 | Hypar's open auto-placer (MIT; archived as "Space Planning Zones Auto-Place") cuts cores out of the level profile as voids, splits the floor by existing walls, insets the perimeter by an "outer band depth" (default 6 m, deeper at short ends), puts a corridor ring at the inset, and runs corridors out from the cores. Each zone is aligned to its longest corridor edge, which gives a local frame per zone. Programme widths are then packed along zone lengths by a remote optimisation service ("bucketing"). The function reads Columns and an adjacency matrix but uses neither. | hypar-io/HyparSpace, `ZonePlanningFunctions/Archive/SpacePlanningZonesAutoPlace/src/SpacePlanningZones.cs` and `hypar.json`, master, read 2026-12-10 | P | high |

**Which method handles which case** (P for what each source states; the run's columns are ours).

| Case | Largest rectangle + v1 | Rectangle partition + v1 per piece | Constrained growth on a grid | Perimeter band + corridor ring (Hypar) |
|---|---|---|---|---|
| L-shaped boundary | only the largest piece: 45 % of the usable floor in E-B1's L | yes: two pieces for an L; one band layout per wing | yes (A1: Lopes's villa; E-B1) | yes (inset of any polygon) |
| Courtyard (hole) | no; the rectangle avoids the hole and the rest is spare | yes (A3, A4 allow holes); thick partition is NP-complete with holes (A6) | yes: the hole is outside cells | yes: a profile void with its own ring |
| Columns on a grid | as holes they cut the plate; in practice ignored | as holes each adds rectangles and slivers (A3's h term); poor | yes: blocked cells; a column ends inside a large room or as a notch | not used (A8) |
| Fixed core | as a hole | as a hole | blocked cells, plus a link to rooms that must touch it | profile void with corridors from it |
| Non-orthogonal wing | no | per piece with a rotated frame (inference) | per wing with its own grid rotation (A1, suggested, not shown) | per-zone alignment frame (A8) |

Counter-evidence: Lopes et al. say the method suits houses and that very regular buildings such as offices
are better served by simpler subdivision methods (P). Growth also makes many L-shaped rooms (E-B1: 6 of 12 in
cap mode, 10 of 12 in fill mode), which they list as a limit. Minimum-count partitions favour slivers, which is
why the thick partition (A6) exists.

### 4.3 Stacking several storeys

| # | Finding | Source | Level | Confidence |
|---|---|---|---|---|
| S1 | Workplace practice orders it stack, then block, then seat. Stacking assigns teams to floors from capacity, peak-day demand and placement rules, shown as one bar per floor. Ignoring adjacency is a common mistake. | Kadence glossary "Stack planning" | S (vendor) | medium |
| S2 | Inputs: headcount by unit, 12-18 month growth, peak-day attendance, space inventory. Steps: compute demand plus about 10 % buffer; check total supply first; place anchor teams with the fewest options first; place the rest largest first, near their partners; keep 5-10 % of each floor unallocated; compare 2-3 scenarios. Adjacency on four levels: must share a floor, should share a building, anywhere, apart. When tight, keep "must" pairs and split a "should" pair before splitting a team. | Gable "Stack planning" 2026 guide | S (vendor) | medium |
| S3 | The two-stage method: a MILP assigns departments to floors to minimise vertical interaction cost globally, then each floor gets a local layout. One version handles one elevator; another lays out all floors at once with several elevators. | Bernardi and Anjos 2013, JORS 64(3), abstract | S | medium |
| S4 | Meller and Bozer 1997 compared a one-stage heuristic, where departments may change floors, with a two-stage one (floors first). The two-stage approach did "quite well" on a real facility. | abstract through search and the citing paper's text | S/U | medium-low |
| S5 | A multi-floor MIP form: cost = same-floor flow x distance + flow between floors x (distance to the elevator on each floor + height between floors); each location holds one department per floor. | Afrazeh, Keivani, Farahani 2010, AMO 12(2), section 2 | P | medium (small equal-area model) |
| S6 | Elements that span floors (elevator shafts, stairs) are placed first, then the floors are split (Hahn et al. 2006, as Lopes summarise it). Lopes copy the stair room to the same position on each floor (A1). | Lopes 2010 (P), Hahn 2006 through it (S) | P/S | high |

Formulation implied (inference, medium). Stage 1 is an assignment of departments d to floors f, with area
a_d at most the capacity of floor f less a buffer. It minimises the sum of w_de times the floor difference for
department pairs, or with Afrazeh's distance through the core. "Must share a floor" pairs are hard
constraints and anchors are fixed. At 5-30 departments and 2-10 floors this is a small integer programme; a
greedy order with pair swaps, like V236's, is a deterministic alternative. Stage 2 is the per-floor layout,
with cores and shafts as the same blocked cells on every floor. The rooms that must touch the core carry
links to it, as in E-B1.

### 4.4 Interactive re-solve in products

| Product | What its own material says | Level |
|---|---|---|
| TestFit | "Generate then edit": a starting plan to edit at once; goals and constraints changed "on the fly" with the design updating in real time; adjust "without restarting". Site nodes can be dragged. The blog does not say what stays fixed, whether hand edits survive, or how much is re-solved; the knowledge base needs a login. | S |
| Hypar | Hand assignments are stored with an identity: the parent centroid, own centroid, alignment edge and boundary. On re-run they are re-attached to the nearest new space whose centroid is within 2.0 m. Auto-placed spaces that were overridden are split again from the stored edge. Merges are re-matched by parent centroid. | P (code) |
| Autodesk Forma | Stairs adjust their risers when floor height changes; unit-level area; "Building Layout Explorer" is an experimental generative feature in Site Design. What re-runs on a geometry change was not found. | S/U (summary only) |
| Anthropocity | Earlier note (`../research-program-to-plan/layout-methods.md` 2.3): layout view regenerated from the graph per level; method not documented. | S |

Reading (inference, medium): the one product whose code was read keeps stability by re-attaching user
decisions by location, with a distance tolerance, and not by solver warm starts. That matches what E-B1
measured (keep is stable, centroid re-seeding is not) and V228's stable keys in the app.

## 5. The alternatives compared

Criteria, stated first: (1) handles L, courtyard, columns and a fixed core; (2) exact or reported areas;
(3) adjacency met; (4) window and depth access; (5) stable under drag; (6) deterministic; (7) size in ES5
with no library; (8) reuse of what exists (v1, V228 keys).

| Option | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| A. Largest rectangle + v1, report the rest | poor (45 % of the L's floor used) | exact in the rectangle | v1's (77 % on one case earlier) | v1's bands | as v1 | yes | about 30 lines on a grid | full |
| B. Rectangle partition (thick or minimum) + v1 per piece | L and courtyard yes; columns poor; core as a hole | exact per piece, but the split of the programme between pieces is a new step | weak across piece borders | per piece | jumps when the partition changes topology (inference) | yes | partition: a few hundred lines, or the MIT JS library behind an adapter | high |
| C. Constrained growth on a grid (Lopes, deterministic, cap mode) | all four (E-B1) | reported: max 7 %, mean 1 % in E-B1; spare floor reported | 10/14 (71 %) deterministic; 57-86 % over 30 seeds | facade distance per cell; 1 window room failed | keep and repair: 0.6/12 moved per step | yes; seeded alternatives repeatable | about 270 lines of experiment code, ES5-able | uses V236's scorecard; keys by room |
| D. Perimeter band + corridor ring + packing (Hypar) | L, courtyard, core yes; columns ignored | packing by width; areas approximate | none (the matrix is read but unused) | by construction (band depth) | centroid re-attach within 2 m | packing done by a remote service | band geometry needs polygon offset; the packing service is not open | idea only |
| E. MILP or CP (another agent's side) | in principle all | exact within bounds | as constraints | as constraints | penalty on moving | yes given a solver | needs a solver library | see the solver note |

**Recommendation (inference, medium).**
1. **Keep v1 for rectangles.** Where the outline is not a rectangle, or the building has fixed elements, use
   option C. Represent the floor as a grid, with a cell between 0.5 m and a divisor of the column grid. Use
   cells marked outside, blocked (column, core, shaft, kept wall), facade (window, solid) and free.
2. **Daylight first:** rooms that need a window seed within their size of a facade. Report each room's
   farthest cell from a facade against a daylight limit kept in the standards registry, with its source:
   25-35 ft from TAMU, and for NYC conversions ZR 15-112(c) width >= depth/4. Do not hard-code it.
3. **Cap mode with spare floor reported,** not Lopes's fill mode, which reached a 43 % area error. Spare
   floor is the candidate for circulation; V236's corridor routing can run on the walls of a cell layout.
4. **Keep and repair on drag.** Keep each room's cells that are still free and grow on. Fall back to a
   fresh solve, offered to the user as an alternative, when the worst area error passes a threshold (E-B1:
   shrinking pushed it from 0 % to 39 %). Rooms are keyed with V228's generated-element keys, so hand edits
   re-apply.
5. **A feasibility screen before the layout** for existing buildings: floor-to-floor height, slab type,
   risers, elevators, plate depth (Gensler's area / depth gives unit width), and zoning eligibility. Each
   result is reported pass, fail or unknown; none is hidden in a score.
6. **Several storeys in two stages:** assign departments to floors first (capacity with a buffer, must-share
   pairs, vertical weights through the core), then lay out each floor with cores repeated as blocked cells.
7. Option B is a reasonable cheaper first step if the owner wants only L and courtyard outlines without
   fixed columns. The thick partition avoids slivers, and the MIT JS library would need the library rule's
   research and approval.

What would change this: a solver path (E) that is fast enough and allowed, a corridor-first requirement
(D's band suits offices), or users rejecting L-shaped rooms. Rooms then need aspect and shape limits, which
Lopes's method lacks.

## 6. The experiment (E-B1)

**Set-up.** The site is an L-shaped plate, a 30 x 11 m bar plus an 18 x 9 m wing (492 m2), with 1 m cells. A
4 x 5 m core is fixed and there are two single-cell columns. The programme has 12 rooms totalling 422 m2;
seven need a window. There are 14 weighted links (weights 1-3), two of them to the core. Met means a shared
wall of at least 1.0 m. The method is Lopes's three phases with our stated changes: deterministic argmax
seeding with a spread term, the room with the lowest area/target grows next, growth must reduce area error,
and phase-2 runs may be cut to the deficit.

| Run | Adjacency met | Max / mean area error | Rooms without window | Non-rectangular rooms | Spare | Time (median of 50) |
|---|---|---|---|---|---|---|
| Cap mode | 10/14 (weighted 76 %) | 7 % / 1.0 % | 1 (meet1) | 6/12 | 45 m2 | 6.0-9.3 ms over 3 runs |
| Fill mode (Lopes) | 11/14 (85 %) | 43 % / 14.8 % | 1 | 10/12 | 0 | 4.2-5.7 ms |
| 30 seeded alternatives (cap) | 57 / 71 / 86 % (min / median / max) | best-ranked 10 % | 1 to 4 | 4-7 | 51-53 m2 | 321 ms for all 30 |

The largest free axis-aligned rectangle in the L is 210 of 470 m2 usable (45 %).

**Drag** (east edge 30 to 36 m, and 30 to 24 m, 1 m steps, 12 steps; moved means centroid > 1 m or cell
overlap < 0.5):

| Strategy | Rooms moved per step | Mean centroid shift | Mean adjacency met | Mean worst area error |
|---|---|---|---|---|
| Fresh solve | 2.58/12 | 1.01 m | 72 % | 12 % |
| Warm, previous centroids as seeds | 6.33/12 | 1.19 m | 56 % | 26 % |
| Warm, previous seed cells | 1.50/12 | 0.33 m | 67 % | 14 % |
| Keep cells and repair | 0.58/12 | 0.07 m | 71 % | 10 % (0 % when growing, up to 39 % when shrinking) |

**Edges.** Boundary too small (bar 22, 20, 18 m: usable 382, 360, 338 m2 for 422 m2): shortfall 63, 81 and
110 m2, worst area error 34, 78 and 54 %; the solver still returns a layout, so a "does not fit" check must
run first. One column swept over every free cell: in 16 positions it ended inside a room, never one under
25 m2 in cap mode (the first, uncut version put it inside the 20 m2 meeting room 3 times). On square plates
with a central core, the floor beyond 9 m from a facade was 0, 2, 14 and 24 % for 18, 24, 30 and 36 m
plates; window rooms without a facade rose to 2-3; the open office reached 11.5 m deep on the 30 m plate.

**Limits.** One programme, one outline family, one cell size, one machine. The scoring weights for
alternatives are ours. Windows are any facade edge, not existing window positions; no corridor; walls are not
blocked edges; no rotated wing. Confidence in the direction of the drag result: medium; in the numbers: low
to medium.

## 7. Edges

- **Too small:** sum of targets above usable area. Growth returns rooms below target without saying so;
  check before solving and report the shortfall (E-B1: 63-110 m2).
- **A room that cannot touch a window:** in an L, 1 of 7 failed; on a 36 m deep plate, 3. The NYC rule is per
  dwelling unit (R4), not per room, and NMHC reports bedrooms without light, so whether this is a failure
  depends on the use and place (registry entry).
- **A column inside a small room:** a blocked cell becomes a notch; flag rooms under a threshold area that
  enclose a column. The threshold is an owner question.
- **Plate deeper than the daylight limit:** 14 % of a 30 x 30 m plate lies beyond 9 m. Practice gives it to
  amenities or carves a court (R1, R5, R9); the app should show this zone and not force window rooms into it.
- **Holes and thick partitions:** NP-complete (A5, A6); a grid avoids this but inherits cell-size error.
- **Shrinking under keep and repair:** area error builds up (to 39 %); needs the fallback rule.
- **Existing building eligibility:** a NYC building outside the date or area rules cannot use MDL 277 at all
  (R2); that is a fact, not a layout result.

## 8. What the app already has

- `src/js/engine/bim/program-layout.js` lines 10-27 (bay width), 68-97 (two bands in a rectangle), 99-134
  (wall graph from rectangles), 236-262 (scorecard). All assume rectangles; a cell layout would need its
  walls traced to rectangles or segments for WO-04 to WO-08.
- `src/js/engine/bim/generated-elements.js` lines 1-30: generator keys and hand edits re-applied (V228),
  which keep-and-repair can use for room identity.
- `src/js/engine/bim/structural-grids.js` and `columns-openings.js` exist (not read here) and are the likely
  sources of column positions.

## 9. Risks and threats to validity

Practice sources are North American conversion studies of offices to housing. Vendor claims (Gensler
weights, TestFit) are unchecked. The experiment is one case, and our own deviations from Lopes could favour
or hurt the method. The stacking papers were read only as abstracts, except Afrazeh et al. No second reader
yet.

## 10. Still open (U)

- NYC study appendices 2 and 3 (too big for the fetch tool, scripts refused); the "30 ft from a window" rule
  for habitable rooms at its source.
- Gensler's thresholds and scoring formula (unpublished); Fast Company's "150 aspects".
- Meller and Bozer 1997, Bernardi and Anjos 2013, and Meller's 1992 dissertation in full (paywall or scan).
- Ferrari et al. 1984 and Ohtsuki 1982 read directly (only through Eppstein).
- TestFit's and Forma's behaviour on outline change (login, not reached); Hypar's packing service (remote,
  closed).
- Rotated wings, existing window positions, and kept walls as blocked edges: not tested.
- Non-US daylight depth rules (UK, EU) for the registry.

## 11. The owner's decisions

1. For non-rectangular and reuse boundaries, grid growth (C) or rectangle partition with v1 per piece (B)?
2. Cell size: fixed (0.5 m), or a divisor of the column grid?
3. Daylight limit: which rule by default (25-35 ft relief span, NYC width/depth), kept as a registry entry?
4. Smallest room allowed to enclose a column?
5. Drag: keep and repair with a fallback to a fresh solve at what worst area error?
6. Several storeys: stage 1 as a greedy and swap search (no library), or wait for the solver note?

## 12. References (all read 2026-12-10 unless said)

| Source | URL | What was read | Level |
|---|---|---|---|
| NYC Office Adaptive Reuse Study, Jan 2023 | https://www.nyc.gov/assets/hpd/downloads/pdfs/services/office-adaptive-reuse-study.pdf | "Regulations Governing Reuse" pp. 12-13, "Architectural Findings" p. 21, recommendations pp. 25-29 | P |
| NYC Zoning Resolution 15-11, 15-111, 15-112 | https://zr.planning.nyc.gov/entityprint/pdf/node/18372 | whole print (2024-12-05 / 2011-02-02 amendments) | P |
| NY Multiple Dwelling Law section 277 | https://www.nysenate.gov/legislation/laws/MDW/277 | subdivisions 1-7, revision 2026-08-28 | P |
| Hunt, Gilliland, "A Towering Task", TAMU 2374, 2023 | https://trerc.tamu.edu/wp-content/uploads/2023/06/2374.pdf | whole | P |
| NMHC / ULI, "Behind the Facade" | https://www.nmhc.org/globalassets/research--insight/research-reports/conversion/behind-the-facade_conversion-report.pdf | pp. 12-16 | P |
| City of Calgary, Key Considerations for Downtown Office Conversions, 2026-05-27 | https://www.calgary.ca/content/dam/www/pda/pd/documents/DTS-key-considerations-for-downtown-office-conversions.pdf | whole (3 pp.) | P |
| Gensler, office to residential services | https://gensler.com/office-to-residential-services | weights | S |
| Gensler blog, what we learned assessing conversions | https://www.gensler.com/blog/what-we-learned-assessing-office-to-residential-conversions | whole (fetch digest) | S |
| Gensler blog, 5 strategies New York | https://www.gensler.com/blog/5-strategies-office-to-residential-conversions-new-york | whole (fetch digest) | S |
| Marketplace, "How an algorithm helps convert empty offices into housing", 2023-06-02 | https://www.marketplace.org/episode/2023/06/02/how-an-algorithm-helps-convert-empty-offices-into-housing | whole (fetch digest) | S |
| Lopes et al. 2010, constrained growth, GAME-ON | https://publications.tno.nl/publication/104066/Yar9HQ/lopes-2010-constrained.pdf | whole | P |
| Green, Salge, Togelius 2019 | https://arxiv.org/pdf/1906.05094 | sections 1, 3.1, 4.1 | P |
| Eppstein 2009, graph-theoretic solutions | https://arxiv.org/pdf/0908.3916 | section 3, refs 35, 55, 60 | P |
| mikolalysenko/rectangle-decomposition | https://raw.githubusercontent.com/mikolalysenko/rectangle-decomposition/master/README.md | README, LICENSE (MIT), package.json | P |
| Lingas, Pinter, Rivest, Shamir 1982 | https://people.csail.mit.edu/rivest/pubs/LPRS82.bib.txt | abstract | P (abstract) |
| Kim, Lee, Ahn 2021 | https://arxiv.org/pdf/2111.01970 | abstract, introduction | P |
| Daniels, Milenkovic, Roth 1995, TR-22-95 | https://dash.harvard.edu/bitstream/handle/1/27030936/tr-22-95.pdf | abstract, introduction | P |
| hypar-io/HyparSpace (MIT) | https://raw.githubusercontent.com/hypar-io/HyparSpace/master/ZonePlanningFunctions/Archive/SpacePlanningZonesAutoPlace/src/SpacePlanningZones.cs | lines 14-700 and hypar.json; README; LICENSE.md | P |
| Afrazeh, Keivani, Farahani 2010 | https://camo.ici.ro/journal/vol12/v12b10.pdf | sections 1-2 | P |
| Bernardi, Anjos 2013, JORS 64(3) | https://ideas.repec.org/a/pal/jorsoc/v64y2013i3p352-364.html | abstract | S |
| Meller, Bozer 1997, J. Manufacturing Systems 16(3) | (no open copy) | abstract via search | U/S |
| Kadence, stack planning | https://kadence.co/glossary/what-is-stack-planning/ | whole (fetch digest) | S |
| Gable, stack planning guide | https://www.gable.to/blog/post/stack-planning | whole (fetch digest) | S |
| TestFit, ten years of generate then edit | https://www.testfit.io/blog/ten-years-of-generate-then-edit-real-time-feasibility-built-for-iteration | whole (fetch digest) | S |
| Autodesk Forma blog posts | https://www.autodesk.com/blogs/design-with-forma/whats-new-in-forma-building-design-stairs-section-slicing-and-unit-level-gfa/ | search summary only | U |
| E-B1 script and results | `../experiments/adaptive-layout/e-b1-growth-boundaries.mjs`, `e-b1-results.txt` | run here | P (measured) |

## After the independent check (2026-12-11)

`independent-check.md` confirmed Lopes et al., Eppstein, the rectangle-decomposition library (MIT), TAMU's 25 to 35 ft and
NYC ZR 15-112(c). Two corrections: TAMU measures **from the core to the exterior walls**, not from a window; and Hypar's
2 m re-attach covers only hand assignments that were neither auto-placed nor split (merged zones match by parent
centroid within 1.0 m, split cells within 0.01 m, auto-placed ones to the nearest parent with no limit). NY Multiple
Dwelling Law section 277 could not be re-read (nysenate.gov refused, 403): it stays S.
