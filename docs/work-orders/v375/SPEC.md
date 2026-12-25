# V375 spec: from the lot to the money

Research: `docs/research/research-lot-to-money.md` (decisions D1 to D8 in its part 5). **ChatGPT builds it** (the owner, 2026-12-25: D8). D1 to D7 were not answered one by one: this spec takes them as recommended.
How to work: `START.md`. The tasks: `TASKS.md`. Written by Claude, 2026-12-25, and proven that day against a throwaway build; nothing is built in the app.

## 1. What it does for the user

- Type an address in Philadelphia, use the lot: its height, floor area ratio, coverage, yards and number of homes are there, with the guide's date, and the overlays that may change them.
- Press Draw a mass: all that those rules allow stands on the lot, on a row-house lot too.
- Type your prices once: the yield stands beside floor area and homes, moves with every storey, and is compared between options.

## 2. The parts, each a pull request of its own

| Part | File (`src/js/engine/` unless said) | What it holds |
|---|---|---|
| A | `map/zoning-table.js`, new, given in `files/` | the table of part 5 as data, and the remarks' sentences |
| A | `map/zoning-districts.js`, new | WO-01 to WO-06, pure |
| A | `map/site-lots-rules.js`, new | a lot in use: its front, its limits, its overlays, their words on the card |
| A | `map/site-lots-run.js`, `standards/registry.js`, `site-analysis/zoning-envelope.js`, `sheets/design-views.js`, `sheets/design-options.js`, `history/options.js`, `ui/path-steps.js`, `ui/path-bar.js` | the wiring; homes among the limits |
| B | `site-tools/first-mass.js`, new | WO-07 and WO-08, pure |
| B | `site-tools/mass-numbers-run.js` | Draw a mass |
| C | `bim/deal.js`, new | WO-09 to WO-13, pure |
| C | `bim/deal-card.js`, new | the Yield card |
| C | `bim/proforma-panel.js`, `ui/path-bar.js`, `history/options.js`, `sheets/design-options.js` | costs by a measure; the path; the comparison |

Where each new file's line goes in `src/index.html`: tasks A-0, B-0 and C-0. The browser check and the three unit test files are written already, in `tests/` here.

## 3. Data

- **District row**, in feet and per cent: `{h, st, far, occ: [inside lot, corner lot], front, side, rear, rearPct, shallow: {upto | under, rear, say}, homes, say}`. `homes`: `{one}`, or `{per, first, then, over: [feet, per]}` in square feet of lot a home.
- **Zoning record** (`A3D.site.zoning`): one new field, `homes`, the most homes; blank as the others are.
- **Cost line** (`A3D.proforma.costs`): `{name, kind, basis, rate}`; `kind` `'land'`, `'hard'`, `'soft'`; `basis` `'sum'`, `'lot'`, `'gba'`, `'gfa'`, `'nsa'`, `'home'`, `'pct'` (of the building work). A saved line with `amount` and no basis stays the sum it was.
  `opexPct` (per cent, 0 to 99) is new beside `opex`, there only when it is set. Prices are kept a square metre, whatever the project shows. An income line's `basis` may also be `'HOME'`: its rate is a home, a month.
- **The card's own lines** carry an `id`: the income line `'rent'`; the cost lines `'land'`, `'build'`, `'soft'`. All others are the user's, and the card never touches them. An older project's pro forma goes in and out of `bimPfmClean` unchanged, field for field.
- **Remembered prices**: `a3d-deal-v1` in this browser, with the day. Never in a file unless used in that project. Nothing is sent anywhere.

## 4. Functions

ES5. Pure: a function never changes what it is given. Metres and square metres in and out, unless said.

### WO-01 `bimZdLimits(T, code, lot)` -> `{district, far, maxH, maxStoreys, cover, front, side, rear, say}`, or null

- `T` the table by code; `code` trimmed, in capitals; not a row of `T` itself: null. `lot` `{depth, corner}`, or null.
- Feet become metres, to four decimals. What the row does not say is null; `say` is a copy, or `[]`.
- `cover`: the corner lot's figure on a corner lot that has one. On a shallow lot (depth known, and at most `upto`, or less than `under`) null, `shallow.rear` is the rear yard when given, and `shallow.say` follows the row's own remarks.
- `rearPct`: the greater of the yard and that share of the depth.

### WO-02 `bimZdHomes(rule, area, height)` -> a whole number, or null

- `one`: that. `per`: the lot's square feet over it; `first` and `then`: the first so many square feet at `per`, the rest at `then`, added before rounding down.
- `over`: a building higher than its feet takes its figure. A height not known does not. No rule, or an area not above 0: null.

### WO-03 `bimLfOpen(ring, others, reach)` -> true or false for each side

- Side i runs from corner i to the next. From its points at a quarter, a half and three quarters, look outward up to `reach`: a point is closed when another ring is met. A side is open when fewer than two are closed.
- The ring may run either way round.

### WO-04 `bimLfFront(ring, open, chosen)` -> `{front, run, corner, sure}`

Cities record one street edge as several short sides, so sides are joined before they are measured.

- A **run** is the longest row of sides, one after the other and past the ring's start too, that are all open or all closed and each turn 20 degrees or less from the one before. Runs shorter than 3 m in all are left out.
- The front run is the shortest open run, the first of equals counted from the run that begins first; with none open, the shortest run. `run`: its sides' numbers, in order along the ring. `front`: the longest side in it, the first of equals.
- `corner`: two open runs, by their longest sides, more than 45 and less than 135 degrees apart. `sure`: something is open, and all open runs go one way to within 45 degrees.
- `chosen`, a side's number: the front run is the one that side is in, and `sure` is true. `corner` is worked out as before.

### WO-05 `bimLfDepth(ring, i)` -> metres, or null

- How far the ring reaches from the line through side i, square to it, whichever way the ring runs. A side of no length: null.

### WO-06 `bimZdOverlays(rows)` -> `[{name, section, link, minor}]`

- `rows` `[{overlay_name, code_section, code_section_link}]`, or null. Runs of spaces become one, ends trimmed; at most 160, 40 and 400 characters. No name: left out. The same name twice: the first.
- `link` only when it begins `https://`, else `''`.
- `minor`: the name is only about a use, a sign or parking: it begins `/NIS`, or holds "child care", the word "sign" or "signs", "signage", "marijuana", "animal", "parking" or "loading". "Design" is not a sign. The minor ones come last; the order is otherwise kept.

### WO-07 `bimFmFirst(q)` -> `{n, foot, by}`, or null

- `q` `{plate, lot, far, cover, maxH, storeys, ftf, ratio, most}`: the area inside the yards, the lot, the limits or null, storey height, GFA over GBA, the most storeys.
- The floor is the plate, or the coverage when that is less. The storeys are at most what the height, the storeys limit and `most` leave; `by` names the one that stops them.
- With a ratio: the fewest storeys that use it all, the floor made smaller to meet it exactly, `by` `'far'`; when they do not fit, the storeys that do, on the whole floor.
- No height, storeys or ratio; no plate; not one storey: null.

### WO-08 `bimFmCut(ring, p, n, area)` -> a ring, or null

- `ring` is convex. The part of it that lies nearest `p` along the direction `n` (a unit vector), cut square to `n`, with that area to within 1e-4 m2. The front of the lot is `p` and `n` its inward normal, so the mass stands on the front at the lot's full width.
- The area is the ring's or more: a copy of the whole ring. Area not above 0, or fewer than three corners: null.

### WO-09 `bimDlCosts(items, Q)` -> `{rows: [{name, amount}], total, missing}`

- `Q` `{lot, gba, gfa, nsa, homes}`; the basis `'home'` goes by `homes`. An amount is the rate times its measure; `'sum'` the rate; no `basis`: the line's `amount`.
- `'pct'`: that share of the `'hard'` lines that are not a share themselves, wherever they stand.
- A rate or a measure that is not a number: `amount` null, its name in `missing`, and any share of it is missing too. 0 is a number. `total` adds what is known.

### WO-10 `bimDlDeal(W)` -> `{noi, yield, value, profit, margin, needs}`

- `W` `{income, opex, opexPct, cost, cap, missing}`. NOI is income less `opex` and less `opexPct` per cent of income. Yield is NOI over cost, value NOI over the cap rate (a fraction), profit value less cost, margin profit over cost.
- `needs`, in this order: `'rent'` (no income), `'cost'` (0, or something missing), `'cap'`. A result that needs one of them is null.

### WO-11 `bimDlRate(rate, basis, from, to)` -> the rate

- `from`, `to`: `'m2'` or `'ft2'`. Only prices by area (`lot`, `gba`, `gfa`, `nsa`, in small letters or capitals) change; any other basis comes back as it was. Not a number: null.

### WO-12 `bimDlRead(P)` -> `{use, by, rent, vacancy, opex, land, build, soft, cap}`

- `P` the pro forma. From the line `rent`: `use` its usage or `''`, `by` `'home'` or `'area'`, `rent` its rate, `vacancy`. From the costs `land`, `build`, `soft`: their rate. `opex` is `opexPct`; `cap` the cap rate.
- Vacancy and cap rate are kept as fractions and given in per cent, without the noise of the sum (0.07 is 7). Nothing there: null, `by` `'area'`.

### WO-13 `bimDlWrite(P, k, v, use)` -> a copy of `P` with one entry written

- `k` is one of the nine names of WO-12; any other: the copy, unchanged. `v` as WO-12 gives it, or null to empty it.
- A line that is not there is made: the rent first among the income lines, `{id: 'rent', name: 'Rent', usage: use, basis: 'NSA', qty: null, rate: null, periods: 12, vacancy: null}`; costs at the end, `{id, name, kind, basis, rate}`: Land, `land`, `sum`; Building, `hard`, `gba`; Soft costs, `soft`, `pct`.
- Emptying an entry leaves its line, with null.

## 5. The table: Philadelphia, base districts

From the Quick Guide of February 2026 (research, part 3). Feet and per cent; "in / corner" is an inside and a corner lot. Each remark is one line on the card.

| District | Height | FAR | Coverage | Front | Side | Rear | Homes | Remarks |
|---|---|---|---|---|---|---|---|---|
| RSD-1 | 38 | | 35 | 35 | 15 | 30 | 1 | |
| RSD-2 | 38 | | 35 | 35 | 10 | 30 | 1 | |
| RSD-3 | 38 | | 30 | 25 | 10 | 25 | 1 | the two side yards 25 together |
| RSA-1 | 38 | | 30 | 25 | 10 | 25 | 1 | the two side yards 25 together |
| RSA-2 | 38 | | 40 | 15 | 8 | 20 | 1 | |
| RSA-3 | 38 | | 50 | 8 | 8 | 15 | 1 | rear 20 for a use other than one family |
| RSA-4 | 38 | | 50 | 15 | | 20 | 1 | side yards 8 when it is not attached |
| RSA-5 | 38 | | 75 / 80, none to 45 ft deep | | | 9; 7 to 45 ft deep | 1 | front in line with the neighbours; a third storey may have to stand back 8; to 45 ft deep: the guide gives two rear yards, 7 in its table, 5 low down and 9 above in its drawing |
| RSA-6 | 25 | | 80, none to 45 ft deep | | | 7 | 1 | 35 or 38 in some cases; front in line with the neighbours |
| RTA-1 | 38 | | 50 | 8 | 8 | 15 | 2 | rear 20 for a use other than one family |
| RTA-2 | 35, 3 storeys | | 75 / 80 | | | 7 | 2 | front in line with the neighbours |
| RM-1 | 38 | | 75 / 80, none under 45 ft deep | | | 9; 7 under 45 ft deep | 360 sq ft each to 1,440, then 480 | front in line with the neighbours; bonuses |
| RM-2 | | 0.7 | | | | | | every yard is 3/4 of the height |
| RM-3 | | 1.5 | 50 | 20 | 6 | 20 | | side yards 6 to 16 by the number of families; bonuses |
| RM-4 | | 3.5 | 75 / 80 | | 5 | | | bonuses |
| RMX-1, RMX-2 | | | | | | | | by the whole district and an approved master plan |
| RMX-3 | | 5 | 100 | | | | | 90 % with homes and five storeys or fewer; its drawing shows yards of 25 that its table does not list; bonuses |
| CMX-1 | | | | | | | | the rules of the strictest district beside it |
| CMX-2 | 38 | | 75 / 80 | | | 9, or 10 % of the depth | 480 sq ft each | a small lot may have 2 or 3 in some council districts; bonuses |
| CMX-2.5 | 55 | | 75 / 80 | | | 9, or 10 % of the depth | 360 sq ft each; 270 over 45 ft high | built to the front line; bonuses |
| CMX-3 | | 5 | 75 / 80 | | | | | side yards 8 if there are any, with homes; bonuses |
| CMX-4 | | 5 | 100 | | | | | 90 % with homes and five storeys or fewer; sky plane; bonuses |
| CMX-5 | | 12 | 100 | | | | | 16 on certain lots; sky plane; bonuses |
| CA-1 | 38 | | 60 | | | | | |
| CA-2 | 38 | | 100 | | | | | |
| IRMX | 60 | 5 | 75 / 80 | | | | | lower along a narrow street |
| ICMX | 60 | 5 | 100 | | 8 | 8 | | |
| I-1, I-2, I-3 | | 5 | 100 | | | | | 60 high beside homes or a park, and yards there |
| I-P | | | 100 | | | | | as I-1 |
| SP- districts | | | | | | | | a master plan, or rules of its own |

"In line with the neighbours" leaves the front yard blank: the app does not know where they stand. Yards asked for only "if used" are left blank.

The table is given as code in `files/zoning-table.js`, every page of the guide looked at by eye. Copy it; do not type it again.

## 6. What the parts do, and what done means

- **A, the lot's rules.** Using a lot fills the limits of WO-01 and WO-02 into the zoning record where it is blank, as V370 does now, from the lot's depth and its front (WO-03 to WO-05, on the lots already fetched). What the user typed stays. The source line names the guide and its month.
  The lot's card says: the district and its limits, "for the base district, before overlays"; the front; the remarks; the overlays over the lot by name, each a link to its code section. Overlays are one more request to the same City service, at a point inside the lot. If it fails the card says so, and the limits stay. None is applied.
  The front, all its pieces, is drawn thick on the plan while the card is open, and says "not sure" when it is not; a press on another side makes that one the front, and what was filled in and not changed since follows it, in one step of Undo. Homes over the limit are orange on the path and in the comparison, as height is.
- **B, the first mass.** Draw a mass on an empty lot uses WO-07 on the plate inside the yards at that height, cut by WO-08. A lot with only a ratio works, in New York too. The toast says what stopped it. With no limits: the lot's shape at 60 %, four storeys; a square of 20 m on a lot over 1,000 m2, as now. A second mass goes on as today.
- **C, the money.** The path gets one button, the yield, with the numbers, and "Add prices" until it has one. Its card has eight entries: rent (a month, by area or by home), vacancy, running costs, land, building cost by area, soft costs, cap rate, and, when there is a choice, the usage the rent is for. It shows cost, income and yield as they change, and
  says what is missing (WO-10). It writes ordinary lines of the Pro forma, so "All lines" opens the same figures. "Use my prices of" that day fills them in from this browser. Shares are typed as per cent, prices by the unit of the project.
  Compare options gets Total cost, Income after running costs and Yield on cost. The report and Present's facts stay as they are. The words "a calculator, not a valuation" stay.

**Done when**, in a browser, from an empty project:

1. The eight lots recorded in `tests/fixtures/data/v375-philadelphia.json.gz`: the limits of part 5 are in the record, no other. RSA-5 says 1 home, and RM-1's lot of 1,590 sq ft says 4.
2. Draw a mass on each: never nothing; at least 95 % of what the limits allow after whole storeys; no limit broken; CMX-3 has 8 storeys, not 41.
3. With the overlay service off, the limits are there and the card says that the overlays could not be read.
4. A project saved by today's build opens with its zoning and its pro forma as they were, to the cent.
5. Eight entries give a yield. Four storeys more change the cost and the income both. In feet, 250 a square foot is the same yield as 2,690.98 a square metre.
6. Two options, compared, have two yields. Undo takes back one entry at a time. At 390 px the card fits, with targets of 44 px.

The unit tests hold 1 to 5 and the Undo; the browser check holds the rest. After part A is merged, Claude looks at the front of 20 of the 120 lots of experiment e04 on the map.

## 7. Not in this phase

Overlays, bonuses and uses worked out. Other cities' tables. The sky plane. Yards that grow with the height (RM-2). Loans, timing, tax, sales. Market prices. Prices sent to Takeoff or read from it. Shaping the mass for daylight.
