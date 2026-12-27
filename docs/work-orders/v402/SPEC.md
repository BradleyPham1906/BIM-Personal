# V402 design: the five rough spots

The owner, 2026-12-27: "yes, fix all five, start with the jumpy snapping". They are the five the UI tests found when they were run again
(`docs/research/research-giraffe-snaptrude.md`, 4.11). **State: built (`TASKS.md`).** The choices below are Claude's.

## 1. A building among many follows the pointer

A catch reached 12 px for a corner and 8 px for a side, at any zoom. Seen from far off, 12 px is a quarter of a building, so among a hundred others it was
always held by something and moved in jumps.

- **The reach follows the building's size on the screen.** 120 px across or more: as before. Smaller: in proportion, never under 30 % (3.6 px for a corner).
- **It is not caught to where it would stand inside another building.** One it stood in at the start does not count, nor do the map's. The sides already
  had this rule (V379); now the corners have it.
- Columns and other small parts keep the full reach, so they still find their grid.
- **Shift** lets go of it all while held, as since V379. The bottom line now says so during a drag.

Dragged among 100 buildings (e11), before and after:

| | Steps held away from the pointer | Off by, 95 % of steps |
|---|---|---|
| The whole site in view | 100 %, now 22 % | 6.8 px, now 2.3 px |
| Zoomed in four steps | 92 %, now 49 % | 11.0 px, now 5.3 px |

## 2. A project in feet is in feet

- Properties: volume in cubic feet, mass in pounds, density in pounds a cubic foot, concrete and earthwork in cubic yards, the walls a mass makes in inches,
  the room targets in square feet.
- Areas by usage in Analyze, and the schedules, on screen, on a sheet, in the binder and as CSV: headings and numbers change together.
- **Storeys start round in feet:** homes 10', offices 12', shops 15', a hotel 10'-6", parking 10', a warehouse 30'. The first level, an added one and a
  new building's are 10'. The first mass is 65'-6" square.
- Choosing the unit of an empty project changes these too, where nobody has edited them. A project with anything drawn in it is never changed.
- Metric projects are as they were. The model is kept in metres throughout.

**Still metric, with the unit in the label:** contour interval, pad elevation, setbacks for all sides, an alignment's start station, the context radius,
walker height, material strengths (MPa, GPa), and what grading and comparing two branches report.

## 3. The left list

Project model stands once, over the workspaces. It was under each of the six, and is the same model in each. Every workspace and every other view is still there.

## 4. The tools and the zoom buttons

With Properties open, the tools take the middle of the room left of the zoom buttons, not the middle of the whole drawing.

## 5. The first message

A first visit reads: "Your work saves by itself in this browser. Use Save to keep a copy as a file." Someone whose older work was moved is told what was moved.
