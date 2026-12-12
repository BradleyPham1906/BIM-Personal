# Landscape and site automation (H5): what rules can do for the landscape architect

2026-12-10. One of four parallel research agents on `00-question.md`; this side is hypothesis H5. Method:
`docs/research/research-protocol.md`. Experiments: `docs/research/experiments/adaptive-layout/landscape_*.py`.
Downloads were kept in `/tmp/claude-0/dl-land/`, read as text, never run.

## 1. Abstract

**Question.** Which landscape and site design tasks that practitioners repeat can be stated as exact rules, driven
by published standards and free data, so the app re-solves them when the site or the brief changes?

**Answer.** H5 holds, with limits. Six tasks have rules that can be stated exactly from primary sources read here:
parking-lot landscaping (trees per stalls, island size and spacing: NYC Zoning Resolution 37-922 and Henderson
County NC 42-170 to 42-174), street and site tree clearances (Los Angeles UFD 2026 and NYC Parks tree planting
standards), stormwater quality volume and bioretention filter area (New York State manual, 2015 and 2024 editions,
which differ), accessible path slopes (2010 ADA Standards 403.3 and 405.2; ABA 1017.7 for trails), plant quantities
by area and spacing (a geometric identity, confirmed by experiment; quantities by rate or share as Vectorworks
Landmark does), and planting diversity (SITES v2 P4.3's 10/20/30 guide). Path networks have an exact, documented
method (least-cost paths on a cost surface joined by a minimum spanning tree: Esri's Optimal Region Connections).
Grading's "away from the building" rule is stated (IRC R401.3: 6 in in 10 ft; impervious 2%) but amended locally.

Three findings change how it should be built:
1. **Quantity and position are separate.** A Poisson-disc (Bridson 2007) layout at the nursery spacing holds only
   0.55 to 0.65 of the plants the triangular quantity rule gives (experiment 1, 20 runs per case). The count must
   come from the rule (area and spacing, or rate, as Vectorworks and CivilCraft do); the natural-looking positions
   are then drawn to carry that count, at about 0.75 of the spacing.
2. **The family already has the layout tools.** CivilCraft 0.13 (Apache-2.0, vendored in `runtime/civilcraft-app/`)
   already lays out parking with islands, fills planting beds by mix and spacing (triangular or square), keeps a
   plant library with USDA hardiness zones, and reads SSURGO soils. What it lacks is the **rules as data**: its
   parking tables say `verified:false`, and nothing checks a lot against an ordinance (experiment 3: its default
   island rhythm meets NYC's tree count on the three lots tried, but nothing in it would say so, or say what
   Henderson County's 60 ft rule needs).
3. **Rules change by place and edition.** NYS's bioretention permeability doubled from 0.5 to 1 ft/day between
   the 2015 and 2024 manuals and the 2024 edition adds a 1.0 in minimum rainfall; Maryland's 2025 draft replaces
   the Rv form; Massachusetts rewrote R401.3 without the 2% impervious clause; Henderson County's tree ratio has no
   rounding rule. This is exactly what the standards registry (V167) is for.

**Recommendation.** Build first (1) an ordinance checker and solver for parking-lot landscaping and tree
clearances, as registry records with editions, applied to CivilCraft's lot and to the app's own trees; (2) a
cost-distance and least-cost path tool on the V172 grid, with the slope limits from the registry's ADA record and an
MST to join several destinations; (3) a water quality volume and bioretention sizing calculator (NYS 2015 and 2024
as two editions). Leave planting layout to CivilCraft, adding only a "natural" (Poisson) pattern that keeps the
rule's quantity. Site programme zoning reuses the building layout's method (H1 to H3) on the V172 grid and is
not a separate algorithm.

## 2. The question and the hypothesis

H5: *Landscape architecture has automatable tasks with stated rules (planting spacing, path networks, parking,
stormwater measures, grading) that free data and published standards can drive.*

It would be proved wrong if the rules were only judgement (no numbers), only in sold texts, or if the data to drive
them could not be reached keylessly. Sub-claims tested:

| Sub-claim | Outcome | Evidence |
|---|---|---|
| H5a. Parking landscape rules are numeric and computable | **Holds** | NYC ZR 37-921, 37-922; Henderson Co. 42-170 to 174 (P); experiment 3 |
| H5b. Planting quantities follow a formula; natural layouts can keep it | **Holds, with a correction** | geometry; Vectorworks help (P); experiment 1: Poisson at the spacing undercounts by 35 to 45% |
| H5c. Accessible paths can be routed on terrain by a stated slope limit | **Holds** | ADA 403.3, 405.2, ABA 1017.7 (P); Esri Distance Accumulation's Binary vertical factor (P); experiment 2 |
| H5d. Stormwater measures can be sized by a manual's equation | **Holds, edition-dependent** | NYS 2015 ch. 4 and 6, NYS 2024 (P); Maryland 2000 ch. 2 copy (S); MD 2025 draft differs |
| H5e. Grading away from buildings is a stated rule | **Holds, locally amended** | MA 780 CMR 51 R401.3 (P, a state amendment); IRC base text (S) |
| H5f. Free data drive it: hardiness, native plants, soils | **Partly** | SSURGO SDA: keyless, CORS open (P, tested). PHZM 2023: free, redistributable, credit required; CORS only on a community mirror (P, tested). PLANTS: checklist downloadable, no CORS; its API answers 500 (P, tested) |
| H5g. Site programme zoning is a separate method | **Fails** (it is the building's method on a grid) | V172 suitability (app's code) + the adjacency score (H1); no landscape-specific algorithm found |

## 3. Method

### 3.1 Search log

| # | Where | Query or address | Came back | Kept / set aside |
|---|---|---|---|---|
| 1 | Repo | `PIPELINE.md` rows 172, 213, 246, 247, 248; `site-tools/`, `terrain/`, `site-analysis/land-*.js` headers | V172 grid, suitability (Esri's 4 steps), capacity; V213 parking and lots dropped for CivilCraft; V247 runoff dropped for CivilCraft | Kept: the build-on points (part 8) |
| 2 | Repo | `runtime/civilcraft-app/0.13.0/.../landscape/`, `parking*.js`, `detention.js`, `addons/site-ssurgo-soil` | Planting beds, plant library (hardiness zones), parking with islands, rational and SCS hydrographs, SSURGO add-on | Kept: prior art inside the family; read as code |
| 3 | curl | `sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest` with Origin, and a preflight | 200, `access-control-allow-origin: *`, map unit and hydrologic group | Kept (P) |
| 4 | curl | `plantsservices.sc.egov.usda.gov/api/PlantProfile`, `plants.usda.gov/api/...`, `plants.sc.egov.usda.gov/DocumentLibrary/Txt/plantlst.txt` | API 500 ("Failed to generate SSPI context"), 301 then 404; checklist 200, 93,157 lines, no CORS header, last modified 2025-05-29 | Kept: checklist only |
| 5 | curl | `phzmapi.org/19104.json`; `prism.oregonstate.edu/phzm/`, its data files and terms; `planthardiness.ars.usda.gov` | Mirror: CORS `*`, zone 7b. PRISM: 2023 grids, shapefiles, ZIP CSV, no CORS; terms: free to reproduce with credit. USDA site: an ArcGIS Experience iframe | Kept (P) |
| 6 | raw GitHub | `waldoj/frostline` README, LICENSE | MIT; static per-ZIP JSON built from PRISM's files | Kept (P) |
| 7 | WebSearch | parking lot interior landscaping ordinance, trees per stalls, island width | Pointers to ~15 codes | Pointers only (U) |
| 8 | curl | Henderson Co. 42-170..174; NYC ZR 37-92, 37-921, 37-922 | 200; text read | Kept (P) |
| 9 | curl | amlegal (Palo Alto, Forest Lake), Redmond and Nehalem municipal.codes, ecode360 | 403 to scripts; WebFetch also 403 | Refused (named in part 10) |
| 10 | WebSearch + curl | parking stall and aisle dimensions by angle | SLC Transportation F1.c2 PDF (200); Burr Ridge App. V via zoneomics (200); Garrett Co. PDF (garbled columns); Idaho NIATT lab manual 403 | Kept SLC (P), Burr Ridge (S: a third-party copy) |
| 11 | WebSearch + curl | NYS stormwater manual WQv, bioretention Af | NYS 2015 ch. 4 and 6; NYS 2024-07-31 manual | Kept (P) |
| 12 | WebSearch + curl | Maryland manual ch. 2 | MDE 2000 ch. 2 copy at waterboards.ca.gov (S); MDE 2025 draft ch. 2 (P, draft); MDE's own 2009 path 404 | Kept both |
| 13 | curl | `access-board.gov/ada/`, `/aba/` | 403.3, 405.2, 405.6, 1017.7 read | Kept (P) |
| 14 | curl | Bridson 2007, `cs.ubc.ca` | PDF read | Kept (P) |
| 15 | WebSearch + curl | Wei 2010 multi-class blue noise | ACM and MSR copies; microsoft.com 403, liyiwei.org 429 | Not read (U) |
| 16 | WebSearch + curl | plant spacing multipliers (extension) | Montgomery Co. MD and UMaine pages 404 | Set aside; geometry used and measured |
| 17 | curl | Land F/X docs (Natural spacing, 959, 1454, modular mix) | 403 / 405 to scripts and to WebFetch | Refused; search digest only (U) |
| 18 | curl | Vectorworks help 2026 Landscape area settings; 2024 Parking along a path | 200, read | Kept (P) |
| 19 | raw GitHub + site | Groundhog README; groundhog.philipbelesky.com plugin, documentation, plants | README: GPL v3; changelog 0.13.1 (2021-06-08): "Altered license to LGPL"; site footer still GPL v3; GitHub API refused in this session | Kept (P), licence conflict recorded |
| 20 | curl | Esri Distance Accumulation; Optimal Region Connections | Vertical factor table (Binary, cut angles); ORC: least-cost paths, then a minimum spanning tree | Kept (P) |
| 21 | curl + WebSearch | IRC R401.3 | codes.iccsafe.org 403; Cornell LII copy of Massachusetts 780 CMR 51 R401.3 (P); gocodebook CRC digest (S) | Kept |
| 22 | curl | SITES v2 (June 2015) PDF (Arlington VA FOIA copy) | P3.1, C3.3, P4.3, C4.9 read | Kept (P of a copy; addenda 2025 not read) |
| 23 | curl + WebSearch | street tree clearances | LA UFD Tree Spacing Guidelines 2026-05-01; NYC Parks Tree Planting Standards | Kept (P) |
| 24 | curl + WebSearch | tree soil volume | Leeds CC Urban Tree Planting, Rev C, Dec 2018 | Kept (P); LI TGNs not found on landscapeinstitute.org |
| 25 | curl | `landscapeinstitute.org/technical/`, `asla.org` | Pages load; no TGN on tree spacing or parking found | Set aside |

### 3.2 Sources by kind

Standards and codes: ADA 2010, ABA, NYC ZR, Henderson Co. LDC, NYS stormwater manual 2015 and 2024, Maryland 2000
and 2025 draft, MA 780 CMR, SITES v2. Agencies' guidance: LA UFD, NYC Parks, Leeds CC, SLC Transportation.
Papers: Bridson 2007. Vendors' documents: Vectorworks, Esri; Land F/X refused. Open implementations read as text:
CivilCraft 0.13 (Apache-2.0), Groundhog (GPL v3 or LGPL), frostline (MIT). Data tested: SDA, PHZM (PRISM and
phzmapi.org), PLANTS. Experiments: three scripts here.

### 3.3 The independent check

Not yet done. Before any of these values reaches code, a second reader re-reads every P fact in part 4 at its
source (protocol, step 9). Until then they are P as read by one reader.

## 4. Findings by task

Each: the rule, the algorithm, the data, the source and level, and confidence.

### 4.1 Parking-lot landscaping

- **Rule (NYC ZR 37-922, last amended 2023-12-06; P).** Applies to open lots with 36+ spaces or 12,000+ sq ft
  (37-92). One tree per 8 spaces, a fraction of one half or more counting as one; 3 in caliper; each tree in an
  island with 150+ sq ft of pervious area (no part under 2 ft wide counts), centred in an 8 x 8 ft planted area;
  trees in one island 25+ ft apart; each end space of a row of 5+ abuts an island or the perimeter; at most 15
  spaces between islands; lots of 150,000+ sq ft add a continuous 8 ft island on every other row. Islands are
  sunk 6 to 12 in to take runoff and drain in 24 h. Perimeter (37-921): a 7 ft strip, one 2 in tree per 25 ft of
  street frontage, shrubs 24 in on centre.
- **Rule (Henderson County NC LDC 42-170 to 42-174; P).** Lots of 10+ spaces: one tree per 5 spaces; trees in the
  lot or within 20 ft of it; every space within 60 ft of a trunk; with several bays, one third of the trees in
  islands of 130+ sq ft per tree and 8+ ft wide; plants within 6 ft of unkerbed pavement protected. **Edge:** no
  rounding rule for the ratio.
- **Pointers only (U):** Tempe 1 per 12, Redmond 1 per 4, Palos Park one island per 15 spaces, Marana 5 ft islands
  every 10 (search digest; amlegal and municipal.codes refuse scripts).
- **Algorithm.** Given a stall layout (CivilCraft's `layout()`), count stalls, then: required trees by the ratio and
  its rounding; islands forced by the distribution rules (row ends, maximum run); trees placed in islands in the
  ordinance's priority order; then **add islands** (each costing a stall position) until the trees fit the
  per-tree area and spacing rules; check the coverage radius where there is one (nearest point of each stall
  rectangle to a trunk). A greedy loop is exact enough here: each added island adds one place.
- **Stall geometry (P for the method and the SLC table; S for Burr Ridge).** Depth perpendicular to the aisle
  = L sin(a) + W cos(a); width along the aisle = W / sin(a); module = 2 x depth + aisle. Experiment 3 reproduces
  Burr Ridge's three wall-to-wall modules exactly (53, 59, 60 ft) and SLC's modules to within 2 in. Aisle widths
  are a table, not geometry: SLC (a 9 ft stall, 1991/1994) gives 12'6" at 45 deg to 22'7" at 90 deg; Burr Ridge
  13 to 24 ft; CivilCraft's unverified defaults 13 to 24 ft (one-way at angles). ULI and ITE tables are sold and
  were not read.
- **Data.** None external: the ordinance is the data. The registry already has `parking.bay` (Manual for Streets
  2007) and `ada.2010`.
- **Confidence: high** for the two ordinances' numbers (read in full); medium for their being typical (two
  places read, several more as pointers).

### 4.2 Tree placement against clearances and soil volume

- **Rule (Los Angeles UFD Tree Spacing Guidelines, 2026-05-01; P).** Street tree distances: driveway aprons 8 ft,
  hydrants 10, pedestrian lights 15, street lights 20, power poles 20, unsignalised intersections 45 ft from the
  curb lines' intersection; trees 25 to 40 ft apart by species.
- **Rule (NYC Parks Tree Planting Standards; P).** Corner 40 ft to the trunk; stop sign 30; streetlight 25 (20 for
  small species); utility pole 10 (15 with serviceable equipment); hydrant 3 ft to the bed's edge; driveway 7 ft to
  the trunk; trees 20 to 30 ft apart; mains 6 to 8 ft; no trees in medians under 8 ft. **Edge:** some distances are
  to the trunk, some to the bed's edge.
- **Rule (Leeds CC, Urban Tree Planting, Rev C 2018; P).** Target soil volume = mature canopy area x 0.6 m, after
  Lindsey and Bassuk (1991): large (8 m+ crown) 30 m3, medium 12 m3, small 5 m3; not for columnar trees.
- **Algorithm.** Exclusion buffers (V172's Buffer and Exclusions tools already exist), then candidate points along
  the planting line at the species spacing, dropped where a buffer covers them: a 1D packing along a polyline. The
  app's site data (OpenStreetMap hydrants, lamps, poles) feeds the buffers where mapped.
- **Confidence: high** for the two cities' numbers; they disagree with each other (street light 20 vs 25 ft), which
  is the point of keeping them as places in the registry.

### 4.3 Planting: quantities, spacing, mixes

- **Rule (geometry; checked by experiment).** On-centre spacing s gives A / s^2 plants on a square grid and
  2A / (sqrt(3) s^2) = 1.1547 A / s^2 on a triangular grid. Land F/X's own example, seen only as a search digest,
  gives 62 rectangular vs 72 triangular plants (ratio 1.16) and its "Natural" pattern 65, "10% less than
  triangular" (U: landfx.com refuses scripts and the fetch tool).
- **Rule (Vectorworks Landmark 2026 help, Landscape area settings; P).** Quantities come from a distribution rate
  (per area, or on centre) or a percentage share per plant; "Randomize plant position" moves plants for appearance
  and the help says it does not change the calculated quantities. This is finding 1 as practice.
- **Rule (SITES v2, June 2015, Soil+Veg P4.3; P of a copy).** As a guide for larger sites, no more than 10% of any
  species, 20% of any genus, 30% of any family. Plants appropriate to site and climate; nursery stock to ANSI Z60.1.
- **Algorithm (Bridson 2007; P).** Poisson-disc sampling in O(N): a background grid of cell r/sqrt(n), an active
  list, up to k = 30 candidates in the annulus r to 2r around a random active sample, a candidate kept if no sample
  lies within r. Restricted to a polygon by rejecting candidates outside it (experiment 1).
- **Multi-species.** Wei (2010), multi-class blue noise with a matrix of minimum distances between classes, was
  not read (microsoft.com 403; U). Experiment 1 shows a naive version (species drawn per candidate, distance
  (ri + rj)/2) under-delivers the larger species: asked 20%, got 11 to 12% on average. A "largest first" variant
  overshoots (27 to 28%) and leaves gaps. So the share must be enforced by assignment, not hoped for from geometry.
- **What CivilCraft does (P, code).** `landscape/planting.js`: beds with a mix of `{key, pct}`, spacing from the
  species or the bed, pattern triangular or square, an angle and a seed; `shares()` splits the count by largest
  remainder; a schedule by species, cultivar and supplied size. `plants.js`: species with `zone {min, max}` (USDA
  1 to 13), light, water, soil, density as an alternative to spacing.
- **Groundhog (P, its docs).** Plant palette from CSV, plants drawn at an age (growth over time); distribution is
  left to the user's own points. Licence: README badge GPL v3; changelog 0.13.1 (2021-06-08) "Altered license to
  LGPL"; website footer GPL v3. Unresolved; method only, no code taken.
- **Confidence: high** on the quantity identity and on the Poisson shortfall (measured); medium on what Land F/X
  does (digest only).

### 4.4 Paths: accessible routes, trails, networks

- **Rule (2010 ADA Standards; P).** 403.3: running slope of walking surfaces not steeper than 1:20, cross slope not
  steeper than 1:48. 405.2: ramp runs not steeper than 1:12; 405.6: rise per run 30 in max; 405.7: landings 60 in
  long, 60 x 60 in at a change of direction. Already in the registry as `ada.2010` (walk_slope 5, cross_slope 2.08,
  ramp_slope 8.33).
- **Rule (ABA 1017.7, trails; P).** No more than 30% of a trail's length steeper than 1:12; no segment steeper than
  1:8; over 1:20 to 1:12 at most 200 ft, over 1:12 to 1:10 at most 30 ft, over 1:10 to 1:8 at most 10 ft, with a
  resting interval at each end; cross slope 1:48 (1:20 on soft surfaces where needed for drainage).
- **Algorithm (Esri Distance Accumulation, Pro help; P).** Cost-distance over a raster with a vertical factor of
  the slope angle between cells; the **Binary** factor sets the cost to infinity outside a low and high cut angle
  (defaults -30 and 30 deg). A 1:20 limit is cut angles of plus and minus atan(0.05) = 2.862 deg. Other factors
  (Linear, Hiking time and so on) give penalties instead of walls.
- **Algorithm (Esri Optimal Region Connections; P).** Least-cost paths between neighbouring regions (found by cost
  allocation), then the **minimum spanning tree** of the graph of regions and path costs gives the network. This is
  the "join the entries, the playground and the parking" tool. Steiner trees (Gilbert and Pollak 1968) can be
  shorter than an MST, at most by the Steiner ratio; the paper was not read here (U), and an MST over least-cost
  paths is what Esri ships.
- **Desire lines.** No practitioner rule was found that states them exactly; shortest paths between the
  programme's entrances on a walking-cost surface are the computable stand-in (U as practice).
- **Experiment 2** (part 6): a 1:20 binary limit sends the path over the saddle, 1.28 x the straight line with 8
  neighbours and 1.22 x with 16; the 16-neighbour path is 4.4% shorter, so the neighbourhood matters.
- **Confidence: high** on the limits and on the method; medium on the discretisation (one synthetic surface).

### 4.5 Grading to drain

- **Rule (IRC R401.3 as copied; S).** The grade falls at least 6 in within the first 10 ft from the foundation (5%);
  where lot lines or walls prevent it, drains or swales; impervious surfaces within 10 ft slope at least 2% away.
  The ICC text refused scripts (codes.iccsafe.org 403); read through a California Residential Code digest (S).
- **Local amendment (Massachusetts 780 CMR 51, R401.3, eff. 2024-10-11; P, Cornell LII copy).** Replaces the
  section: the 6 in in 10 ft stays; the exception and the 2% impervious clause are not in the replacement text.
- **Algorithm.** A check on the graded TIN (V108's terrain, CivilCraft's grading): sample the ground along the
  outward normal of each footprint edge at 0 and 10 ft, flag a fall under 6 in; on paved triangles within 10 ft,
  flag a slope away under 2%. Proposing the grading itself is CivilCraft's (Pad, feature grading).
- **Confidence: medium** (the model code's text not read at the source).

### 4.6 Stormwater: water quality volume and bioretention

- **Rule (NYS Stormwater Management Design Manual 2015, ch. 4; P).** WQv (acre-ft) = P Rv A / 12, Rv = 0.05 +
  0.009 I, I the impervious percent, P the 90th percentile rain (Figure 4.1), A acres.
- **Rule (NYS 2015 ch. 6.4; P).** Filter area Af = WQv df / (k (hf + df) tf), WQv in cf; k = 0.5 ft/day for
  bioretention soil (Claytor and Schueler 1996), 3.5 for sand; tf 2 days for bioretention, 1.67 for sand.
- **Rule (NYS manual, 2024-07-31; P).** The same WQv, with "the minimum 90% rainfall value shall be 1.0 inch"
  added; Af the same equation with k = **1 ft/day** for bioretention, hf at most 0.5 ft, and at least 50% of WQv
  ponded above the media. **An edition change that halves the bioretention area.**
- **Rule (Maryland 2000 manual ch. 2, a copy hosted by the California Water Boards; S).** WQv = P Rv A / 12 with
  the same Rv; P = 1.0 in (Eastern zone) or 0.9 in (Western). **Counter-evidence:** MDE's 2025-09-19 draft ch. 2
  (P, a draft) writes WQv as Qi Ai + Qp Ap (runoff depths for impervious and pervious areas): the Rv form is being
  replaced there.
- **Rule (SITES v2 P3.1, C3.3; P of a copy).** Retain the 60th percentile event (EPA EISA 438 guidance) on site;
  4 to 6 points for the 80th, 90th or 95th.
- **Prior art (CivilCraft `detention.js`; P, code).** SCS curve number runoff, the rational method, hydrographs,
  storage routing. It has no WQv or bioretention filter-area calculation.
- **Data.** Hydrologic soil group from SSURGO (tested: Clarion loam, group B, in Story County IA); the 90th
  percentile rain is a map figure (not tested as data here: U).
- **Confidence: high** for NYS's equations in both editions; medium for Maryland (a copy).

### 4.7 Shade and canopy

The app has 3-30-300 (`site-analysis/land-use.js`, V168). SITES v2 C4.9 (P) gives a heat-island credit by area:
non-roof measures / 0.5 + high-reflectance roof / 0.75 + vegetated roof / 0.5 >= paving + roof area, with shade
counted from plants within 10 years of planting. Computable from crown areas (the registry's `utd.trees` crown
sizes) at 10 years, which the Urban Tree Database's growth curves could give (not read here: U).

### 4.8 Site programme zoning

No landscape-specific algorithm was found. Practice places a playground, lawn, parking and entries by suitability
and adjacency; the app has Esri's weighted suitability on the V172 grid (`site-tools/suitability.js`, P, code) and
the building's adjacency matrix (V234). The same score (suitability per cell plus weighted adjacency between zones)
on the site grid is H1 to H3's method with a different boundary. H5g fails: it is not a separate method.

### 4.9 Free data

| Data | Access tested 2026-12-10 | Keyless | Browser (CORS) | Licence | Use |
|---|---|---|---|---|---|
| USDA SSURGO, Soil Data Access `Tabular/post.rest` | POST SQL with a WKT point: map unit, components, `hydgrp`, `drainagecl` | Yes | Yes: `*`, preflight answered | US government data (licence page not read: S) | Hydrologic soil group for runoff; drainage class for plant choice. CivilCraft's `site-ssurgo-soil` add-on already calls it |
| USDA PHZM 2023 (PRISM, Oregon State) | ZIP CSV, grids, shapefiles at `prism.oregonstate.edu/phzm/data/2023/` | Yes | No CORS header | PRISM terms: data freely reproduced and distributed; credit name, URL and access date | Vendor the 1.2 MB ZIP CSV or the grid, credited |
| phzmapi.org (frostline, MIT, from PRISM's files) | `/{zip}.json`: zone 7b for 19104 | Yes | Yes: `*` | MIT code; data PRISM's | Live lookup by ZIP; not every ZIP covered (its README) |
| USDA PLANTS checklist | `plants.sc.egov.usda.gov/DocumentLibrary/Txt/plantlst.txt`: 93,157 rows, symbol, name, family | Yes | No CORS header | US government (not read: S) | Names and families for SITES's 10/20/30 check; no nativity or zone in it |
| USDA PLANTS API | `plantsservices.sc.egov.usda.gov/api/PlantProfile` | n/a | n/a | n/a | Answered 500 ("Failed to generate SSPI context"); nativity by state not reached |

## 5. The alternatives compared

Criteria, stated before the table: **V** value to a landscape architect (how often the task recurs, how much
manual counting it removes); **E** how exactly it can be stated (P sources, numbers, no judgement); **D** data
needed and reachable keylessly; **N** new to the family (not already in CivilCraft or the app); **C** cost to
build on what exists. Each scored 1 (low) to 3 (high).

| Task | V | E | D | N | C | Sum | Notes |
|---|---|---|---|---|---|---|---|
| Parking-lot landscape check and island solver | 3 | 3 | 3 | 3 | 3 | **15** | Ordinances as registry editions; runs on CivilCraft's layout |
| Water quality volume and bioretention area | 3 | 3 | 2 | 3 | 3 | **14** | NYS 2015 and 2024 as editions; P from a map (typed); HSG from SDA |
| Cost-distance and least-cost path, MST network | 3 | 3 | 3 | 3 | 2 | **14** | New grid tool beside Distance; slope limits from `ada.2010` |
| Tree clearances and soil volume | 3 | 3 | 2 | 2 | 3 | **13** | Buffers exist (V172); street furniture from OSM where mapped |
| Grading away from buildings, a check | 2 | 2 | 3 | 3 | 3 | **13** | On the TIN; IRC text S; amendments by place |
| ABA trail segments check | 1 | 3 | 3 | 3 | 2 | **12** | On a drawn path's profile |
| Planting diversity (10/20/30) and hardiness check | 2 | 2 | 2 | 2 | 3 | **11** | PLANTS families, PHZM zones; CivilCraft's library has zones |
| Natural (Poisson) planting that keeps the quantity | 2 | 3 | 3 | 1 | 2 | **11** | CivilCraft fills beds already; add a pattern |
| Site programme zoning | 3 | 2 | 3 | 1 | 2 | **11** | H1 to H3's method on the grid; not separate |
| Parking stall layout | 2 | 2 | 3 | 1 | 1 | 9 | CivilCraft's (owner, 2026-12-08); only its tables need verifying |

**Recommendation follows the table:** the parking landscape solver, the WQv and bioretention calculator, and the
least-cost path tool first. What would change it: if the owner wants CivilCraft to own all civil and landscape
rules, the checkers become CivilCraft add-ons fed by the app's registry, not app tools; if a jurisdiction the owner
works in is outside the US, the first records must be that place's (Manual for Streets and Leeds are the UK start).

## 6. The experiments

Environment: Python 3.13 in this container, standard library only, deterministic seeds. Scripts in
`docs/research/experiments/adaptive-layout/`.

### 6.1 `landscape_poisson_planting.py`: Poisson-disc planting, two mixes, counted (20 seeds per case)

| Bed | Mix | Square rule | Triangular rule (grid laid) | Poisson at r = s: mean (sd, min to max) | / triangular | r for the triangular count |
|---|---|---|---|---|---|---|
| L-bed 192 m2 | shrubs 1.0 m, 50/30/20 | 192.0 | 221.7 (224) | 126.3 (2.7, 122 to 131) | 0.570 | 0.755 s gives 220.2 (0.993) |
| L-bed 192 m2 | groundcover 0.45 m, 70/30 | 948.1 | 1094.8 (1117) | 604.8 (6.6, 593 to 619) | 0.552 | 0.743 s gives 1087.7 (0.993) |
| strip 2.4 x 30 m | shrubs 1.0 m | 72.0 | 83.1 (90) | 54.2 (2.4, 49 to 58) | 0.652 | 0.807 s gives 80.8 (0.972) |
| strip 2.4 x 30 m | groundcover 0.45 m | 355.6 | 410.6 (469) | 240.6 (4.7, 229 to 248) | 0.586 | 0.766 s gives 401.1 (0.977) |

The closest pair always kept the spacing (1.001 to 1.013 m; 0.450 to 0.451 m). Shares by largest remainder are
exact by construction (63/38/25 of 126). Multi-class (80/20 at 1.0 and 1.8 m, (ri + rj)/2): L-bed 110.7 plants,
accent share 0.113 (asked 0.200, range 0.068 to 0.176); strip 47.6, share 0.118 (0.019 to 0.200). Largest first:
share 0.268 and 0.282, fewer plants (82.2, 35.7). **Shows:** (a) a Poisson layout at the specified spacing
undercounts the quantity rule by 35 to 45%, more in large beds; (b) about 0.75 s restores the count, so the
spacing a natural layout keeps is not the specified on-centre spacing, and the schedule must come from the rule;
(c) the triangular grid laid in a narrow strip overshoots the area rule (90 vs 83, 469 vs 411): edges matter in
islands; (d) species shares must be assigned, not drawn.

### 6.2 `landscape_slope_path.py`: least-cost path with a 1:20 limit

Ground 120 x 60 cells of 1 m, a ridge 2.5 m high and 50 m wide (steepest 15.7% on the direct line), a saddle at 30%
of the ridge's height near the north edge; A (10, 20) to B (109, 20), 99.0 m apart.

| Neighbours | Limit | Length (x straight) | Steepest move | Over 1:20 | Over 1:12 | Route |
|---|---|---|---|---|---|---|
| 8 | none | 99.0 (1.000) | 15.7% | 40.0 m | 32.0 m | straight over the ridge |
| 8 | 1:20 binary | 126.3 (1.276) | 4.9% | 0 | 0 | over the saddle (row 52) |
| 8 | 1:12 binary | 123.0 (1.243) | 7.6% | 27.5 m | 0 | north flank (row 49) |
| 8 | ABA-like costs | 126.3 (1.276) | 4.9% | 0 | 0 | the 1:20 route |
| 16 | none | 99.0 (1.000) | 15.7% | 40.0 m | 32.0 m | straight |
| 16 | 1:20 binary | 120.8 (1.220) | 4.9% | 0 | 0 | over the saddle (row 51) |
| 16 | 1:12 binary | 116.8 (1.180) | 8.2% | 35.6 m | 0 | north flank (row 47) |
| 16 | ABA-like costs | 120.8 (1.220) | 4.9% | 0 | 0 | the 1:20 route |

An earlier run on a steeper ridge (4 m over 10 m) found no 1:20, 1:12 or ABA route with 8 neighbours, and only an
ABA-like route (1.67 x) with 16: where no route exists, the tool must say so, not draw one. **Shows:** the binary
limit works as Esri states it; the neighbourhood changes the length by 4 to 5%; a 1:12 route has 14 to 36 m over
1:20, which as an ADA ramp needs landings every 30 in of rise (not modelled: the route must be checked against
405.6 and 405.7 afterwards, or the limit kept at 1:20 for routes that are not ramps).

### 6.3 `landscape_parking_trees.py`: islands and trees by NYC 37-922, Henderson 42-171/173, and CivilCraft's defaults

Lot: 90 deg stalls 9 x 18 ft, 24 ft aisles, 4 rows. Islands take one stall position (9 x 18 = 162 sq ft).

| Positions per row | NYC islands (stalls) | NYC trees required vs places | CivilCraft islands (stalls) vs NYC | Henderson trees (up / down) | Henderson 60 ft coverage, NYC layout / CivilCraft layout |
|---|---|---|---|---|---|
| 12 | 8 (40) | 5 vs 8: enough | 8 (40): meets | 8 / 8 | 40/40, 40/40 |
| 24 | 12 (84) | 11 vs 12: enough | 12 (84): meets | 17 / 16 | 80/84, 84/84 |
| 40 | 16 (144) | 18 vs 16: **short by 2** | 20 (140): meets | 29 or 28 / 28 | 136/144, 140/140 |

**Shows:** the distribution rules alone do not give enough tree places on a long lot (NYC, 40 per row): the solver
must add islands until the trees fit; Henderson's ratio needs more trees than islands give, so two thirds go to the
perimeter (within 20 ft), and its missing rounding rule changes the answer (29 vs 28); CivilCraft's island every 10
stalls happens to meet NYC on these lots but nothing in it checks or says so. Stall geometry: depth L sin(a) +
W cos(a) reproduces Burr Ridge's wall-to-wall modules (53, 59, 60 ft) exactly and SLC's to within 2 in.

## 7. Edges

- Rounding: NYC counts a half or more as one; Henderson says nothing (ceil or floor change 28 vs 29).
- Thresholds: NYC interior rules at 36 spaces or 12,000 sq ft, continuous islands at 150,000 sq ft; Henderson at 10
  spaces; ADA ramp rise 30 in per run; ABA segment lengths at 1:20, 1:12, 1:10, 1:8; NYS P at least 1.0 in (2024).
- Units and reference points: distances to the trunk or to the bed's edge (NYC hydrant 3 ft to the bed); island
  area of pervious surface with no part under 2 ft; stall depth measured to the wall or interlocked.
- Editions: NYS bioretention k 0.5 (2015) to 1 ft/day (2024); MD Rv form (2000) to runoff depths (2025 draft);
  Massachusetts's R401.3 replacement.
- Geometry: a narrow bed's grid count exceeds its area rule; Poisson undercounts; 8 vs 16 neighbours.
- No route: a path limit may make B unreachable; that is an answer.

## 8. What the app already has

- `site-tools/grid.js` (V172): the analysis grid (1 m cells over the lot plus 100 m, up to 250,000 cells) and
  `bimTlDistance` (a Euclidean distance transform, lines 89 to 95). A cost-distance (Dijkstra) tool fits beside it.
- `site-tools/basic.js`: Buffer, Distance, Slope classes (the registry's `land.slope`), Exclusions.
- `site-tools/suitability.js`: Esri's weighted overlay and Locate. Site zoning builds here.
- `site-tools/capacity.js`: Pennsylvania's site capacity; `site-tools/massing.js` (V213).
- `site-analysis/land-use.js`: 3-30-300; `terrain/terrain-tin.js`, `grading.js`, `breaklines.js`: the TIN, contours,
  earthwork; `terrain/terrain-shape.js` (V248): curvature, ruggedness, viewshed.
- `standards/registry.js`: `ada.2010` (walk 5%, cross 2.08%, ramp 8.33%), `parking.bay` (MfS 2007, 8.3),
  `utd.trees` (crown sizes), `land.slope`, `green.33300`.
- CivilCraft 0.13 (`runtime/civilcraft-app/0.13.0/assets/apps/civilcraft/0.13/`): `parking.js` (layout with islands,
  `islandW` 6 ft rounded up to whole stalls, `maxRun` 10, `endIslands`), `parking-tables.js` (every table
  `verified:false`), `parking-apply.js` (a tree per island), `landscape/planting.js`, `plants.js` (USDA zones),
  `detention.js` (CN, rational, routing), `addons/site-ssurgo-soil` (SDA). Runoff (V247) and parking (V213) were
  handed to CivilCraft by the owner (2026-12-08).

## 9. Risks and threats to validity

- Two ordinances read in full stand for many; their numbers are not typical of every place (pointers show 1 per 4
  to 1 per 12).
- The IRC text was not read at ICC (refused); SITES was read in a third-party copy of June 2015, without the 2025
  addenda; Maryland 2000 in a third-party copy.
- Experiments use synthetic beds and ground, one machine; Poisson counts depend on k = 30 and the polygon test.
- Land F/X, Wei (2010), Gilbert and Pollak (1968), ULI and ITE parking tables: not read.
- No second reader yet (part 3.3).

## 10. Still open (U)

- Land F/X Natural spacing and its counts (landfx.com refuses scripts and WebFetch).
- Wei (2010) multi-class blue noise (microsoft.com 403, liyiwei.org 429).
- Gilbert and Pollak (1968), the Steiner ratio; ULI and ITE parking dimension tables (sold).
- Many municipal codes: amlegal.com, municipal.codes and ecode360.com refuse scripts and the fetch tool.
- PLANTS nativity and distribution by state (the API answers 500); SSURGO's and PLANTS's licence pages.
- The 90th percentile rain as data (NYS Figure 4.1 is a map); EPA EISA 438 percentile data.
- The Landscape Institute's technical guidance notes (not found on its site by script).
- Groundhog's licence (GPL v3 or LGPL: its own pages disagree).
- Urban Tree Database growth curves for canopy at 10 years (SITES C4.9).

## 11. The owner's decisions (to ask with the others)

1. Which places' ordinances first (NYC and Henderson Co. are read; the owner's own jurisdictions?).
2. App tools or CivilCraft add-ons for the parking landscape check and the WQv calculator (both read CivilCraft's
   lot; the registry is the app's).
3. Vendor PHZM 2023's ZIP CSV (1.2 MB, credited) or call phzmapi.org live (CORS open, not every ZIP).
4. Paths: a hard 1:20 limit by default (ramps checked after), or ABA's trail rules for outdoor paths.

## 12. References

All read 2026-12-10 unless said.

| Source | URL | What was read | Level |
|---|---|---|---|
| NYC Zoning Resolution 37-92, 37-921, 37-922 | https://zr.planning.nyc.gov/article-iii/chapter-7/37-922 (and 37-92, 37-921) | Full sections | P |
| Henderson County NC LDC, Subpart B, 42-170 to 42-174 | https://www.hendersoncountync.gov/code-document/subpart-b-parking-lot-landscaping-standards | Full subpart | P |
| Salt Lake City Transportation, Policy F1.c2 Off-street parking | https://www.slcdocs.com/transportation/design/pdf/F1.c2.pdf | Policy and standard detail table | P |
| Burr Ridge IL Zoning, App. V (Ord. A-834-13-25, 2025-08-25) | https://www.zoneomics.com/code/burr-ridge-IL/chapter_21 | Stall, aisle, module table | S (third-party copy) |
| Garrett County MD, 157.092 | https://www.garrettcountymd.gov/sites/default/files/2023-11/TVRU%20Parking%20Standards.pdf | Table, columns garbled in text | S, set aside |
| NYS Stormwater Management Design Manual 2015, ch. 4 | https://extapps.dec.ny.gov/docs/water_pdf/swdm2015chptr04.pdf | 4.2 WQv | P |
| NYS manual 2015, ch. 6 | https://extapps.dec.ny.gov/docs/water_pdf/swdm2015chptr06.pdf | 6.4 filtering, Af, k | P |
| NYS Stormwater Management Design Manual, 2024-07-31 | https://extapps.dec.ny.gov/fs/projects/24-25DraftCGPDesignManual/Manual.SW.CGP.2024-07-31.Design_Manual_Issued_2024-07-31.pdf | WQv, 6.4.4.2 sizing, tree pits | P |
| Maryland Stormwater Design Manual 2000, ch. 2 (copy) | https://www.waterboards.ca.gov/rwqcb2/water_issues/programs/stormwater/muni/nrdc/chapter2.pdf | WQv, Rv, P by zone | S |
| MDE draft ch. 2, 2025-09-19 | https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/ANPRM%209-25/2025%20September%2019%20Chapter%202%20-%20DRAFT.pdf | WQv form | P (draft) |
| 2010 ADA Standards (Access Board) | https://www.access-board.gov/ada/ | 403.3, 405.2, 405.3, 405.6, 405.7 | P |
| ABA Accessibility Standards | https://www.access-board.gov/aba/ | 1017.7, 1017.8 | P |
| Bridson, Fast Poisson Disk Sampling in Arbitrary Dimensions, SIGGRAPH 2007 sketch | https://www.cs.ubc.ca/~rbridson/docs/bridson-siggraph07-poissondisk.pdf | Whole | P |
| Wei, Multi-class blue noise sampling, ACM TOG 29(4) 2010 | https://www.microsoft.com/en-us/research/wp-content/uploads/2009/01/paper.pdf | Refused (403) | U |
| Vectorworks 2026 help, Landscape area settings | https://app-help.vectorworks.net/2026/eng/VW2026_Guide/Plants2/Landscape_area_settings.htm | Distribution rate, percentage, randomize | P |
| Vectorworks 2024 help, Creating parking along a path | https://app-help.vectorworks.net/2024/eng/VW2024_Guide/Parking/Creating_parking_along_a_path.htm | Whole | P |
| Land F/X docs 1454, 959 | https://landfx.com/docs/planting/planting-getting-started/1454 | Refused (403); search digest | U |
| Esri ArcGIS Pro, Distance Accumulation | https://pro.arcgis.com/en/pro-app/latest/tool-reference/spatial-analyst/distance-accumulation.htm | Vertical factor and its defaults | P |
| Esri ArcGIS Pro, Optimal Region Connections | https://pro.arcgis.com/en/pro-app/latest/tool-reference/spatial-analyst/optimal-region-connections.htm | How the network is made (MST) | P |
| Groundhog README; plugin page; plants docs | https://raw.githubusercontent.com/philipbelesky/groundhog/main/README.md ; https://groundhog.philipbelesky.com/plugin/ ; https://groundhog.philipbelesky.com/documentation/plants/ | Licence, changelog, components | P |
| SITES v2 Rating System, June 2015 (copy) | https://arlingtonvafoia.s3.dualstack.us-east-1.amazonaws.com/2018/21/SITES-Rating-System-June-2015.pdf | P3.1, C3.3, P4.3, C4.9 | P (copy; 2025 addenda unread) |
| Massachusetts 780 CMR 51, R401.3 (Cornell LII) | https://www.law.cornell.edu/regulations/massachusetts/780-CMR-CHAPTER-51-ch-R4-R401.3 | Whole | P |
| California Residential Code R401.3 digest | https://gocodebook.com/us/california/california-residential-code/foundations/general-requirements/site-drainage-and-grading-near-foundations | Summary | S |
| LA StreetsLA UFD Tree Spacing Guidelines, 2026-05-01 | https://streets.lacity.gov/sites/default/files/2026-05/UFD-Tree-Spacing-Guidelines-05012026.pdf | Distances table | P |
| NYC Parks Tree Planting Standards | https://www.nycgovparks.org/pagefiles/217/NYCP26245-Tree-Planting-Standards-04__6a63c0684bc8e.pdf | Clearances | P |
| Leeds CC, Urban Tree Planting, Rev C Dec 2018 | https://www.leeds.gov.uk/docs/Guidance%20Urban%20Tree%20Planting.pdf | Soil volumes | P |
| USDA NRCS Soil Data Access | https://sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest | Two queries, CORS, preflight | P (tested) |
| PRISM, USDA PHZM 2023 data and terms | https://prism.oregonstate.edu/phzm/ ; https://prism.oregonstate.edu/terms/ | File list, ZIP CSV header, terms | P |
| frostline (phzmapi.org) | https://raw.githubusercontent.com/waldoj/frostline/master/README.md ; https://phzmapi.org/19104.json | README, MIT, a request with CORS | P |
| USDA PLANTS checklist and API | https://plants.sc.egov.usda.gov/DocumentLibrary/Txt/plantlst.txt ; https://plantsservices.sc.egov.usda.gov/api/PlantProfile?symbol=QURU | Header, a row, CORS; API 500 | P (tested) |
| USDA Plant Hardiness Zone Map site | https://planthardiness.ars.usda.gov/ | Home page (an ArcGIS iframe) | P |
| CivilCraft 0.13 (Apache-2.0), vendored | runtime/civilcraft-app/0.13.0/assets/apps/civilcraft/0.13/ (parking.js, parking-tables.js, parking-apply.js, detention.js, landscape/planting.js, landscape/plants.js, addons/site-ssurgo-soil) | Headers and the island code | P (code) |
| The app | src/js/engine/site-tools/*.js, standards/registry.js (lines 109 to 123, 320 to 330, 487 to 490) | As cited in part 8 | P (code) |

## After the independent check (2026-12-11)

`independent-check.md` corrections:

- **NYC ZR 37-921 (perimeter landscaping)** applies to open lots of 18 or more spaces or at least 6,000 sq ft that front
  on a street (ZR 37-92); the 36 spaces / 12,000 sq ft threshold is the interior rule, 37-922, only. 37-921 was last
  amended 2024-06-06. The strip, tree and shrub numbers stand.
- **Stall geometry:** the formula depth = L sin(a) + W cos(a) holds, and W / sin(a) gives Burr Ridge's 12'9" and 10'5"
  exactly, but the script never put the formula into the modules. Done by the second reader: Burr Ridge's depths come
  out 19.80, 20.95, 18.00 ft against 20, 21, 18 (modules within 0.4 ft, not exact; 90 degrees uses an 18 ft stall, not
  19). Salt Lake City's table lists a vehicle projection (16'10" at 45 degrees), not the stall's, so it is not a check
  of the formula. A work order must test the formula against a table built from it, not claim "exact".
