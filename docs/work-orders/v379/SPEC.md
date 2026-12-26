# V379 design: lining up sides, and equal gaps

The owner, 2026-12-26: "merge pull request 283, then build lining up sides and equal gaps". It is what V378 left out. **State: built 2026-12-26 (`TASKS.md`).** The choices below
are Claude's.

## What a person sees

- Slide a building near others. When one of its sides comes in line with a neighbour's side, or its middle with the neighbour's middle, it is pulled into line and a dashed line
  shows it. It still slides freely along that line.
- In a row, it is pulled to where the gap equals the gap next to it, or halfway between two neighbours. A bar on each equal gap carries the length.
- One pull in each direction: in line with the street front and at an equal gap, together.
- On a site, it stops on the lot line, the setback line, the zoning limit, a grid line or a construction line.
- The read-out says which: Touching, On the lot line, On the setback line, On the zoning limit, On the grid line, On the construction line, In line, Centres in line, Equal gaps.
- **Shift held lets go of every pull,** corners included. The bottom line says so while something is slid. By finger, SNAP on that line does it.

## What the others do

| | Giraffe | Snaptrude | Here |
|---|---|---|---|
| Side with side, middle with middle, while dragging | Yes, "Smart Snaps", on by itself, a guideline | "Magnetic": objects sit against each other | Both, at any angle |
| Equal gaps while dragging | No. A command (Distribute) | No | Yes |
| Off | Map, Snaps, Align to objects; typing a number | Settings; Alt held | OSNAP, each by itself; F3; Shift held; typing a number |

Sources: their help pages, read 2026-12-25 (`docs/research/research-giraffe-snaptrude.md`). Alt already lifts a building here, so it is Shift. The gaps' method is the sheet editor's
(`sheets/board-arrange.js`, V174b, after Excalidraw, MIT), made to work at any angle.

## The rules

- **Corners first.** A corner or a midpoint (V378) within its 12 px wins. Else a side, a middle or a gap within 8 px.
- **Like with like.** A side lines up with one that faces the same way, front with front. It goes against one that faces it only where the two overlap by a tenth.
- **Never into another building.** One it stood in at the start, such as its podium, does not count. Nor does an old building of the map, which it may be there to replace.
- **The map's buildings pull half as far:** corners within 6 px, sides within 4, and not by their middles. A street of row houses has a corner every few metres, and a building
  dragged about a lot there was caught more than half the time.
- **Any angle.** A side lines up with a side within half a degree of parallel. Nothing is tied to X and Y.
- **Never pulled further than it was dragged,** so nothing jumps at the start of a drag.
- **Already in line, it stays in line when slid along it, and leaves when moved away from it:** the pull is at most a third of the way it has gone along the line.
- **Neighbours only:** the ten nearest objects and the five nearest map buildings, on the screen, not hidden. Things under a fifth of its size are passed over (trees, cars).
- **A gap** is the clear distance between two sides that face each other, with nothing between. Under 0.3 m it is not a gap. Columns are spaced from middle to middle.
- **What lines up:** buildings and other solids by their sides and middle; a round tower by its edge and middle; an L by its sides only. Walls by their line, columns by their
  middle. A lot's sides, middle and setback line, drawn lines, grid lines and construction lines are lined up with, not streets on the map. The zoning envelope by its sides.
- **A side in small steps** counts as one where its pieces lie on one line, and only if they make up a fifth of it.
- Arrows along X or Y are pulled the same way, along the arrow. Lifting is not. What is real comes before GRID, as before.

## How it is drawn

- In line: a dashed line past the ends of both. Touching, or on a line of the site: a solid one. Middles: dashes and dots.
- Seen from low down, the line on the far side of the building is faint, and the bars stand at the near end of the gap.
- A length stands beside its bar, clear of the read-out and of the other lengths.

## Put right on the way

- V378 said a lot's corners and midpoints are caught. That was so only for a lot drawn as a line. One found by its address, or typed as bearings, was missed. Both are caught now.
- The names of keys on the bottom line are gone where there is no keyboard (a phone, a tablet by touch). They pushed SNAP off the phone's screen.
- Pan and Select on the clean screen light at once. They waited for the next redraw, up to half a second.

## Not in it

Lining up heights, and a command that spaces a selection evenly: both built in V380.
