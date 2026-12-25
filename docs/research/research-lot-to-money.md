# V375: from the lot to the money

Date: 2026-12-25, main at 9887dc67. The owner: "Write next spec". It takes up what `research-first-press.md` part 6 and `research-work-by-role.md` part 6 left: Philadelphia's
limits from the district's name, a larger first mass, prices. Plan: `docs/work-orders/v375/`.

A short engineering note, not the twelve-part study of `research-protocol.md`: the shipped build measured on real lots, the City's own guide and services read, this repository read,
five web searches. No second reader has checked it. Nobody who does feasibility work has been asked.

## 1. The question and the answer

**Question.** The path runs Site, Mass, Building, Analyze, Present. Does a person who types an address see what may be built there, and whether it pays?

**Answer.** No, for three reasons. In Philadelphia the app knows the district's name and none of its limits. The first mass is nothing on a row-house lot, and a tenth of what is allowed on a large one.
And the pro forma stands apart: its costs do not follow the design, so a bigger building always looks better.

## 2. Measured (`experiments/v375-lot-to-money/`)

### e01: 240 Philadelphia lots at random, of 547,421

- Three districts hold 205 of them: RSA-5 134, RSA-3 36, RM-1 35.
- **238 of 240** have a height limit or a floor area ratio that follows from the district alone. The other two are CMX-1, which takes its neighbours' rules.
- 233 are under an overlay, 203 under one that is not, by its name, only about a use, a sign or parking. So a base limit is a start, never the answer.

### e02: eight real lots, one a district, in the shipped build

| District | Lot | Filled in today | Draw a mass today | The same with the district's limits typed in | Then Fill |
|---|---|---|---|---|---|
| RSA-5 | 116 m2 | the name | **nothing: "no room left"** | 138 m2, 3 storeys | the same |
| RM-1 | 148 m2 | the name | **nothing** | 299 m2, 3 storeys | the same |
| CMX-2 | 225 m2 | the name | 90 m2, a 5 m square | 456 m2 | the same |
| CMX-2.5 | 499 m2 | the name | 90 m2 | 1,348 m2 | 1,685 m2 |
| RM-4 | 115 m2 | the name | 90 m2 | 90 m2 | 383 m2, 17 storeys 5 m wide |
| CMX-3 | 2,984 m2 | the name | 1,440 m2 | **1,440 m2, of 14,920 allowed** | 14,760 m2, **41 storeys** 20 m wide |
| CMX-4 | 3,694 m2 | the name | 1,440 m2 | 1,440 m2, of 18,470 allowed | 18,360 m2, 51 storeys |
| ICMX | 3,211 m2 | the name | 1,440 m2 | 9,739 m2 | 12,174 m2 |

(Areas are gross floor area.) Two causes. `bimMnSpot` tries squares of 20, 15, 10 and 5 m, and most row-house lots are under 5 m wide. `bimZnCalc` gives no envelope without a height, so a district
with only a ratio gets the plain square; New York's lots, where the service gives ratios and no heights, go the same way (read in the code).

### e03: from a mass to a yield

- Twelve steps: open Pro forma, a line, its usage, its rate, a cost, its sum, the running costs, a cap rate, and the names.
- **4 storeys: yield 9.28 %. 8 storeys: 20.22 %.** The rent doubled, the cost stayed 3,000,000. A cost is a sum typed by hand; it has no "per square metre".
- Its result is nowhere else: not on the path, not where options are compared. Rates are by the square metre in a project in feet; vacancy and cap rate are typed as 0.05.

### e04: which side is the front, 120 lots at random

- One side open to a street: 96. Two: 21. Three: 2. None: 1.
- The app takes the lot's first side as the front. **It faces a street on 37 of 120.** Front and rear setbacks land on the wrong sides of the rest.

## 3. Outside facts

| Fact | Source | Level |
|---|---|---|
| The dimensional tables 14-701-1 to 14-701-4 for each base district (SPEC part 5) | [Philadelphia City Planning Commission, Zoning Code Base Districts Quick Guide, February 2026](https://www.phila.gov/media/20260213170558/ZONING-QUICK-GUIDE_feb-2026.pdf), pages 6 to 41 | P for the guide: its text read, five of its table pages also by eye. The guide says the code governs, and that overlays may alter any of it |
| The code itself | [American Legal](https://codelibrary.amlegal.com/codes/philadelphia/latest/philadelphia_pa/0-0-0-286773) | Not read: it refuses scripts (403) |
| The City's own table as a service | [ZoningCodeCharacteristics](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/ZoningCodeCharacteristics/FeatureServer/0), last edited 2020-02-06 | P. Every height and ratio in it is still the guide's; RSA-5's and RM-1's coverage are not (70 % then, 75 % now), and RSA-6 and RTA-2 are missing. So the guide's table is kept, not this one |
| The overlays, with the code section and a link for each | [Zoning_Overlays](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Zoning_Overlays/FeatureServer/0), 198 kinds | P |
| Yield on cost is net operating income over total development cost: land, building work, soft costs, financing | [TestFit](https://www.testfit.io/blog/yield-on-cost-explained-does-your-deal-have-legs) | S: search extract. V214's note has the same from a 2018 study read in full |
| Area, revenue, cost and return follow the drawing in Giraffe and TestFit | their pages, by the same searches | S |
| Free rents: the Census needs a key (a call without one is sent to its "missing key" page), HUD answers 401 | tried here, 2026-12-25 | P |
| Free building costs for Philadelphia | none found; RSMeans is sold | S: two searches |

Reading the guide as text put RM-3's side yard under RM-4. The page itself says 6 to 16 ft for RM-3 and 5 ft for RM-4. The remaining table pages are checked by eye in part A.

## 4. The alternatives

| Question | Taken | Not taken, and why |
|---|---|---|
| Limits in Philadelphia | the 2026 guide as dated data in the registry | The City's 2020 service: live, but wrong on coverage. Zoneomics and the like: a key and a price |
| Overlays | named, with their code section and link | Applied: 198 kinds of prose, some of them bonuses. A wrong limit is worse than a named one |
| First mass | all that the rules allow | Four storeys, as now: it hides the lot's worth. A shape by daylight or cores: Generate massing and BimCraft do that next |
| Cost | a price by area, home, stall or share, in the pro forma there is | Takeoff's priced quantities: they need a building; at this stage there is a mass |
| Prices | typed once, then offered again | Built-in averages: none is free, and a wrong one looks like advice |

## 5. Decisions for the owner

Answered 2026-12-25: "Build the work orders so chat gpt can build it all", so **D8: ChatGPT builds it**, from `docs/work-orders/v375/`. D1 to D7 were not answered one by one; the orders take them as recommended.

- **D1 In three parts, each merged on its own:** A the lot's rules, B the first mass, C the money. *Recommended.*
- **D2 Philadelphia's limits come from the City's February 2026 guide,** filled in when a lot is used, with that date shown. Overlays are named and linked, not applied. *Recommended.*
- **D3 Philadelphia only, for now.** New York keeps the ratios its service gives. Another city is a table to add, not code. *Recommended.*
- **D4 Draw a mass draws all that the rules allow.** With no limits known: the lot's own shape, 60 % of it, four storeys. *Recommended.*
- **D5 The front is the side that faces a street;** on a corner the shorter one. One press on another side changes it. *Recommended.*
- **D6 No prices come with the app.** You type yours; this browser offers them again in the next project, with their date. *Recommended.*
- **D7 The yield stands on the path** with the other numbers, opens a card of eight entries, and is compared between options. The full Pro forma stays. *Recommended.*
- **D8 Claude builds it all,** as V370 to V374. *Recommended.*

## 5b. Found while proving the orders (2026-12-25)

The orders were proven against a throwaway build, not kept, with the eight lots of e02 recorded from the City's services (`tests/fixtures/data/v375-philadelphia.json.gz`).

- **The front of a lot is often several short sides.** RM-1's lot has its street edge recorded as 1.2, 2.6 and 2.1 m on one side and 2.2 and 1.9 m on the other, so the rule of e04, which left out sides under 3 m, took a wall of 8.6 m for the front, and with it the wrong depth, yard and coverage. Sides that run on are now joined before they are measured (SPEC, WO-04). e04's 37 and 96 of 120 were counted side by side and were not counted again.
- **The rest of the guide's tables, pages 6 to 44, looked at by eye.** CMX-4, CMX-5 and RMX-3: 90 % with homes and five storeys *or fewer*. RMX-3's drawing shows front and rear yards of 25 ft that its table does not list. RSA-5 on a lot to 45 ft deep: 7 ft at the rear in the table's note, 5 ft low down and 9 above in the drawing. The app takes the table and says so on the card.
- **With the rules in, the first mass on the eight lots:** 3, 3, 3, 5, 8, 7, 6 and 5 storeys (RSA-5, RM-1, CMX-2, CMX-2.5, CMX-3, RM-4, CMX-4, ICMX), each at least 95 % of what is allowed after whole storeys, none over a limit.

## 6. Limits of this

- A base district's limits are what may be built by right before overlays, bonuses, uses and the lot's own history. The card says so. It is not a zoning opinion.
- A mass that fills the rules can be too deep for daylight. It is a ceiling to work down from.
- The yield is one stabilised year: no timing, loans or tax. V214 says the same.
- One lot a district was tried, not a sample of each.

## 7. Still open

- Lots whose parcels leave an alley: 2.5 m of reach closes most of them; the check in A counts how many of e04's fronts look wrong on the map.
- The lots service is the Water Department's, not the deed: its lines can be off (V370).
- Whether eight entries are few enough for a first yield.

## 8. Sources

This repository at 9887dc67 (P): `map/site-lots.js`, `map/site-lots-run.js`, `site-analysis/zoning-envelope.js`, `site-tools/mass-numbers-run.js`, `bim/proforma.js`, `bim/proforma-panel.js`, `bim/usages-live-areas.js`,
`history/options.js`, `sheets/design-options.js`, `ui/path-bar.js`, `standards/registry.js`. `research-later-costs-proforma.md`, `research-zoning-envelope-yield.md`. The pages and services in part 3, 2026-12-25.
