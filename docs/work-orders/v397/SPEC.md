# V397 spec: a lot split into smaller lots

Line 14 of `docs/research/research-giraffe-snaptrude.md`. Asked for by the owner, 2026-12-27. Written and built by Claude, 2026-12-27.
V213 left lots out on 2026-12-08 for CivilCraft, but its parcels are drawn one by one: nothing in the app split a lot.

## 1. What it does for the user

- **One press.** In the Site step's card, **Split into lots** cuts the lot into as many as fit, each on a street or a new road. Or the command SPLITLOT, a right
  click on the lot, or "subdivide" in Find a tool.
- **A new road when it is worth it**, straight in from the street with lots on both sides, and a turning circle where a dead end is longer than 150 ft. The card says
  what the road takes, and how many lots there would be without it.
- **The zoning's own least lot**, where the limits came from Philadelphia. Elsewhere 50 ft and 5,000 sq ft, or 15 m and 450 m2: usual sizes, said to be no rule.
- **It can be changed**: least width and area, equal widths or equal areas, the road's width, the circle, which sides are on a street.
- **Each lot is a real lot**: numbered, with its area, its sides, and the zoning's setbacks drawn on it. The lot they come from stays: the zoning, the studies and
  the sheets still read that one.
- **It follows**: change the lot, its zoning or a setting and it is split again, in the same undo step.
- The card says it is a layout to study, not a legal subdivision.

## 2. What was read, 2026-12-27

| Source | What it gives | Level |
|---|---|---|
| Giraffe help 12551979 "Lot Subdivision", 17629719 "Subdivide Site" (beta), 17665820 "Subdivide Mix", 13056517 "Subdivide Rectangles" | it solves for a width or an area along a spine; road edges are chosen by hand; a road width, a depth, a dead end's circle | S: the settings partly from a summary |
| Esri CityEngine help, block parameters | three ways to cut a block; along a skeleton every lot reaches a street | S |
| Seattle Fire Code 2021, Appendix D, tables D103.1 and D103.4 (the International Fire Code's appendix as a city publishes it) | past 150 ft a dead end needs a place to turn: a circle 96 ft across is one; past 750 ft an approval of its own | P |
| Philadelphia Zoning Quick Guide, February 2026, pages 6 to 22 | the least lot width and area of 17 districts, and three remarks | P: read by eye and as text |
| Town subdivision codes (depth to width, corner lots) | refused automated reading | none of their numbers are used |
| 50 ft and 5,000 sq ft; 15 m and 450 m2; a road 40 ft or 12 m wide with its sidewalks | usual sizes | S: each can be typed, and the card says they are no rule |

## 3. The pieces

| File | What it holds |
|---|---|
| `src/js/engine/site-tools/lot-split.js` | the splitter, pure (bimLs): cutting a shape by a line, the streets, the rows, the roads, the choice |
| `src/js/engine/site-tools/lot-split-run.js` | the facts read from the model, the lots and road drawn, following, the card, the numbers on the drawing |
| `src/js/engine/map/zoning-table.js` | `lot` and `lotSay`, the least lot of each district |
| `src/js/engine/site/property.js` | `bimIsLot`: the site's lot, not one of its parts; how a part is drawn; a house on the next lot is not this one's fault |
| `src/js/engine/ui/path-bar.js` | `bimPbRedo`: one part of an open card written again in place |
| `sheets/viewports.js`, `layers/plot-by-layers.js`, `io/export-mappings.js` | a part's number and area on a sheet, in a plot and in the DXF, in place of bearings |
| `site-tools/parking-lot.js`, `parking-lot-run.js`, `design-site.js` | parking keeps off the new road; the road counts as hard ground |

## 4. The rules

1. **Streets** are the sides ticked, at first the zoning's front. Sides nearly in one line are one street.
2. **Side lines** run square to the street, or as the lot's own sides do; both are tried.
3. **Tries**: one row; two rows back to back where streets are on both sides; one, two or more roads straight in, with lots on both sides or on one.
4. **A lot counts** when it has the least width and area, and at least four fifths of that width on a street or a road.
5. **The choice**: the most lots, then the least road. A road is laid only when the lots it adds hold at least as much land as it takes; **For most lots** lays it
   whenever it adds one, and the card says what that would give.
6. What is in no lot is said, in area. A split adds up to the lot exactly.
7. At most 300 lots in a row.

## 5. Not in it

Curved roads, crossings and loops, a road drawn by hand, lots of several kinds in one split, corner lots made wider, a lot's line dragged (each lot's sides can be
typed), utilities, grading, a plat for the record. Civil draws parcels and roads by hand.
