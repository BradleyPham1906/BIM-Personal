# V410 design: smoother dragging, and schedules in feet

The owner, 2026-12-27: "yes, fix all five, start with the jumpy snapping". They are the five rough spots the UI tests found when they were run again
(`docs/research/research-giraffe-snaptrude.md`, 4.11). Another session put right the same faults on the screen at the same time (V402: the toolbar, the first
message, volume and mass, storeys; V406: the left list). Its work is the one kept. **This phase is what it did not have. State: built (`TASKS.md`).**

## 1. A building among many follows the pointer

A catch reached 12 px for a corner and 8 px for a side, at any zoom. Seen from far off, 12 px is a quarter of a building, so among a hundred others it was
always held by something and moved in jumps.

- **The reach follows the building's size on the screen.** 120 px across or more: as before. Smaller: in proportion, never under 30 % (3.6 px for a corner).
- **It is not caught to where it would stand inside another building.** One it stood in at the start does not count, nor do the map's. The sides already
  had this rule (V379); now the corners have it.
- Columns and other small parts keep the full reach, so they still find their grid.
- **Shift** lets go of it all while held, as since V379. The bottom line now says so during a drag.

Dragged among 100 buildings (e11), on `main` before this phase and after, on the same screen:

| | Steps held away from the pointer | Off by, 95 % of steps |
|---|---|---|
| The whole site in view | 100 %, now 19 % | 6.5 px, now 2.8 px |
| Zoomed in four steps | 88 %, now 47 % | not comparable, now 4.7 px |

## 2. The rest of a project in feet

- The schedules, on screen, on a sheet, in the binder and as CSV: headings and numbers change together.
- Areas by usage in Analyze; density in pounds a cubic foot; earthwork in cubic yards; the walls a mass makes in inches; the first mass 65'-6" square.
- Metric projects are as they were. The model is kept in metres throughout.

**Still metric, with the unit in the label:** contour interval, pad elevation, setbacks for all sides, an alignment's start station, the context radius,
walker height, material strengths (MPa, GPa), and what grading and comparing two branches report.

**Not in this phase.** Since V407 choosing a building opens the panel beside the drawing, and what is drawn is moved so that it stays where it is. It does for what is at the
middle of the view, within 3 px. In 3D, what is nearer or farther moves by up to 38 px (measured at 1440 px), and back when the panel shuts.
