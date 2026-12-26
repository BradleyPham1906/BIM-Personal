# V382 design: pushed walls that line up

The owner, 2026-12-26: "merge pull request 286, then build pushed walls that line up". It is what V381 left out. **State: built (`TASKS.md`).** The choices below are Claude's.

## What a person sees

- Push a side of a building near others (double-click it, or **Push a face**). When it comes in line with a neighbour's side it is pulled there, and a dashed line runs along both.
- It stops against the building beside it, on the lot line, the setback line, the zoning limit, a grid line or a construction line.
- It stops where the gap in front is the same as the gap behind the building, or as the next one in the row. A bar on each gap has its length.
- The wings of an L or a U come level with each other.
- The read-out says how far it went and what holds it, in V379's words. Shift held lets go. SNAP (F3) turns it all off, OSNAP one kind at a time.
- The same for a box, for the end of a wall, and by finger.

## What the others do

| | Giraffe | Snaptrude | Here |
|---|---|---|---|
| A pushed side lines up | Not said in its help | With faces of the same object | With the same object's, with neighbours, and with the site's lines |
| An equal gap while pushing | Not said | Not said | Yes |

Sources: `docs/research/research-giraffe-snaptrude.md`, G15, S11 and S26.

## The rules

- **One side, one way.** Only the pushed side moves, square to itself; the back stays. A slope or a curved side is not lined up.
- **The neighbours are V379's:** the ten nearest objects and five nearest map buildings, seen on the screen, none under a fifth of its size, any angle within half a degree.
- **V380's distances:** 6 pixels for the nearest three, 3 for the others and the map's. Never further than it was pushed, and what it was in line with at the start does not hold it.
- **Never into another building** at its height. One it stood in at the start does not count, nor do the map's old buildings.
- **A corner the pointer reaches for,** off to the side of the arrow, still comes first (V380). Where a corner and a line agree, the line is drawn, not both.
- **What is real comes before GRID,** as before. A typed distance is exact.

## Not in it

A typed gap (built in V383). Pushing the sides of several buildings at once.
