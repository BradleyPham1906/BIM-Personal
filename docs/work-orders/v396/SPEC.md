# V396 spec: parking laid out from the steps

Rank 11 and line 13 of `docs/research/research-giraffe-snaptrude.md`. Asked for by the owner, 2026-12-27. Written and built by Claude, 2026-12-27.
V213's own parking generator was dropped on 2026-12-08 because CivilCraft has one: this uses that one, from the Mass step.

## 1. What it does for the user

- **One press.** In the Mass step's card, **Lay out parking** draws rows of spaces on the open ground of the lot: paving, lines, accessible spaces, islands
  and the way in from the street. Or the command PARKING, or "car park" in Find a tool.
- **No more than are asked for.** The card says how many are needed, and how many are to spare or short. **All that fit** is a choice in Settings.
- **It follows the design.** Move the building, add a storey or change a use, and the parking is laid out again, in the same undo step.
- **It can be changed**: spaces a home, spaces for other floor, the size of a space, the aisle, the strip along the edges, the accessible spaces.
- **A yard of its own**: choose a closed shape first, and it is laid out in that.
- Its number, Spaces, stands with the design's others and in the zoning analysis table; the presentation's picture shows it.

## 2. What was read

| Source | What it gives | Level |
|---|---|---|
| Giraffe help, "Calculating Parking", 16 November 2026 [G17], whole | two ways of counting (area by a ratio, or bays drawn by an algorithm); the spaces required come from a ratio the user types, by home or by area, not from live zoning; the project's total is compared with it | P |
| 2010 ADA Standards for Accessible Design, ada.gov: 208.2 and its table, 208.2.4, 208.3.1, 502.2, 502.3 | how many accessible spaces, one in six for a van, nearest the entrance, 96 in wide with a 60 in access aisle | P |
| `runtime/civilcraft-app/0.13.0/assets/apps/civilcraft/0.13/parking.js` (Apache-2.0), whole | the rows, islands and accessible spaces; its table is the ADA's. It does not check that a car can reach them | P |
| Manual for Streets, 2007, 8.3 (already in the standards registry, `parking.bay`) | 2.4 by 4.8 m, aisle 6 m: used outside the United States | as recorded there |
| 9 by 18 ft on a 24 ft aisle, islands 6 ft, ten spaces in a run | usual sizes in the United States; the engine marks them as typical, not as a rule | S: every one can be typed |

## 3. The pieces

| File | What it holds |
|---|---|
| `src/js/engine/site-tools/parking-lot.js` | the rules, pure (bimPk): which ways to try, the drive, what a car can reach, no more than needed, the outlines, the lines, the words, the order it is painted in |
| `src/js/engine/site-tools/parking-lot-run.js` | the engine loaded when first asked for, the ground read from the model, drawing it, following the design, the card |
| `ui/path-bar.js`, `ui/path-steps.js`, `ui/clean-screen.js` | the card's place, the number Spaces |
| `map/terrain-3d.js`, `sheets/design-views.js` | a print paints it flat, under what stands on it; the picture is wide enough for it |
| `layers/layer-rules.js`, `analysis/simulation.js`, `analysis/design-solids.js`, `site-tools/design-site.js`, `site-analysis/zoning-envelope.js` | not faded on its locked layer; no sun study goes out of date for it; its paving counts as impervious; the table says how many are laid out |

## 4. The rules

1. **The ground** is the lot, or the chosen closed shape. Kept clear: every building that starts less than 2.5 m over the lot, with 1.5 m round it, and other closed
   shapes smaller than half the ground.
2. **Tries.** Rows along and across each street side (two at most) and the longest side; for each, no drive or a drive across the rows at the ends, beside each
   building and at places between. The engine lays out each try with the drive and the buildings as holes.
3. **Reach.** An aisle is reached when its end is open to the street, or when it opens on a drive that is, or on a drive another reached aisle opens on. Rows no car
   reaches are left out and the rest laid out again, so an accessible space is never in a row that is dropped.
4. **The choice.** The most spaces up to what is needed, then the least paving for each. What is not needed goes from the far end, whole aisles first.
5. **Needed** = homes by spaces a home, plus other floor by its rate, less the spaces in the design's own garages (the Parking use). Both rates are the zoning
   record's, 1 and 0 until typed. They are the user's numbers, and the card says so.
6. **Following.** What the layout was worked out from is kept with it. The path's half-second look compares; never while a pointer is down. If nothing fits any
   more it is taken out, and said; Undo brings it back.
7. **The page never stops**: 20 ms of work at a time.
8. The parts are pinned, on a locked layer Parking, so a press goes through to the lot.

## 5. Not in it

Angled rows, one-way loops, ramps and garage floors, trees, kerb radii, grading (it is flat at the lot's level), a check of turning, parking kept behind a building
line, a city's own parking rule, a layout changed by hand. Civil does the angled rows, the grading and the changes by hand.
