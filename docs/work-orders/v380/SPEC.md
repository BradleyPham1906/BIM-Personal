# V380 design: lining up heights, and even spacing

The owner, 2026-12-26: "merge pull request 284, then build lining up heights and even spacing". It is what V379 left out. **State: built (`TASKS.md`).** The choices
below are Claude's.

## What a person sees

**Heights**

- Push a roof up near other buildings. When it comes level with a neighbour's roof it is pulled to it, and that roof is outlined, with a dashed line across to yours.
- Lift a building (Alt and drag, or its up arrow). Its base is pulled level with a neighbour's base, onto the roof of what it stands over, to the ground, or to a level. Its
  roof is pulled level with a neighbour's roof.
- A roof also stops at the zoning height limit over the lot, at the project's levels, and at whole storeys.
- The read-out gives the height, how far it went, and what holds it: "HEIGHT 12 m  +3 m   Roofs level, 4 storeys".
- **Shift held lets go,** as it does for a slide. OSNAP has a box for heights. F3 turns all of it off.

**Even spacing**

- Choose three or more: click the first, then **Ctrl and click** the others. On a phone, hold a finger on each. A box drawn with Ctrl and drag still works.
- Right-click, **Space evenly**. The two at the ends stay. The others move along the row until every gap is the same. A bar on each gap shows its length for a few seconds.
- Run it again on a grid of buildings and it spaces the rows the other way.

## What the others do

| | Giraffe | Snaptrude | Here |
|---|---|---|---|
| Level with a neighbour's roof, while dragging | No. The handle on top goes by whole levels; Shift, by half a metre | No. A pushed face lines up with other faces of the same object | Yes, and with bases, levels, the limit and whole storeys |
| Lifting stops at the ground | Yes | Not said | It is pulled there, and to a roof below |
| Space three or more evenly | Yes: right-click, Arrange. Equal gaps or equal middles, across or up | No command found | Yes: right-click. Along the row, whatever its angle |
| Choose several | Shift and click | Ctrl and click | Both |

Sources: their help pages, read 2026-12-26 (`docs/research/research-giraffe-snaptrude.md`).

## Heights: the rules

- **What can move:** a level face that is pushed, up or down; or a whole building that is lifted, by its base and by its top.
- **What it is pulled to.** A roof: roofs and other tops near it, the underside of what is above it, the project's levels, the zoning limit when it stands over the lot,
  whole storeys. A base: bases near it, the top of what it stands over, the ground, the project's levels.
- **How far.** Within 6 pixels up or down the screen for the three nearest; 3 for the others and for the map's buildings; 2 for storeys, and never more than a quarter of the way
  between two. The nearest wins; a neighbour before a storey when both are as near. Wider pulls were tried and held the roof up to three quarters of the time.
- **Never further than it has been moved,** so nothing jumps at the start. Where it stood when the drag began is not a catch.
- **Neighbours only,** as in V379: the six nearest of the project's objects and the three nearest map buildings, on the screen, not hidden. Things under a fifth of its size are
  passed over.
- **A stepped neighbour** counts by each flat part of its roof that is a fifth of its plan or more.
- **Storeys** are a mass's own, from its base, by its use's floor to floor. Only for a mass with a use, or one that already stands in whole storeys.
- **In a lift,** heights first, then corners (V378). V379's sides are left out. GRID gives way to what is real, as before.
- **In a slow drag** (Shift at the press) no height pulls, but a corner reached for still counts.
- **A face out of reach is not a catch.** A roof is not thrown down to a corner at the foot of another building.
- A typed distance is never pulled.

**The point under the pointer** (V123) brings a pushed face level with it, however far. That stays, but only when the pointer reaches for it: more than 40 pixels to the side of the
arrow, and more than a third of how far it has gone. Straight up the arrow, a corner counts only when the face is already within 6 pixels of it (3 for the map's). Before, every corner the pointer
passed threw the face to its own height (measured below).

## Heights: how they are drawn

- A neighbour's outline at that height, dashed, and a dashed line between the two nearest points. What it stands on, and the limit over the lot: solid.
- Levels, the ground and storeys: words only.

## Even spacing: the rules

- **Which way.** Along the row: the line their middles make. When at least half of the things share a direction of side and the row is within 22.5 degrees of it, along that side,
  so buildings that keep a street's line go on keeping it. Nothing moves across the row.
- **What moves as one.** Things that overlap along the row by more than half of the narrower: a tower and its podium, the houses of one column in a grid. What stands on a moved
  mass goes with it.
- **The gap** is the clear distance between two neighbours along the row. Columns are spaced middle to middle.
- **The ends stay.** The first and the last do not move, so they may be locked. One locked between them is refused, by name.
- **No room:** when the things are longer than the space between the ends, nothing moves, and it says by how much.
- **Already even:** it says so, with the gap. On a grid (three rows or more, two or more in each) it then spaces the rows the other way.
- One undo step. Left out: the map's buildings, lots, openings, rooms, terrain, construction lines.

## Choosing several

- **Ctrl and click, or Shift and click,** adds a thing to what is chosen, or takes it out. Before, Ctrl and click kept only a second thing, and a third replaced it, so three could be
  chosen only by drawing a box.
- Tools that need two things (Join, Merge, Fillet, Chamfer, Union, Cut, Intersect) work as before: the first, then the second, which is still outlined in gold.
- **All that is chosen is shown as chosen.** Before, only the first was.
- Ctrl and click on the empty ground keeps the selection. A plain click there lets go, as before.
- By finger: hold on another thing to add it; hold on the ground to draw a box, as before.

## Put right on the way

- The throw above.
- A roof standing on a level at the start stuck there for the first 12 pixels.
- A pushed roof's read-out had no height, only how far it had moved.

## Not in it

A typed gap. A pushed side that lines up with a neighbour's side or the lot line. A height handle that stands on a building's roof all the time, as Giraffe has: built in V381.
