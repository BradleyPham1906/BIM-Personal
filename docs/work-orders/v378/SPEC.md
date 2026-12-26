# V378 design: a dragged building catches corners and midpoints

The owner, 2026-12-26: "merge pull request 277, then build the corner and midpoint snapping". Research: `docs/research/research-giraffe-snaptrude.md`. It was left for later by V376
and V377. **State: built 2026-12-26 (`TASKS.md`).** The choices below are Claude's.

## What a person sees

- Drag a selected building near another. Within 12 px, its corner or the middle of its side lands exactly on the other's corner or middle.
- A square marks a corner, a triangle a midpoint: the drawing tools' own marks. The read-out says Corner or Midpoint, and keeps clear of Properties.
- It works at the base and at the roof, so a tower's base lands on its podium's roof corner; in plan and in 3D; with Ctrl, for the copy; by finger.
- A lot's corners and the middles of its sides are caught too, and a wall's middle. (As built, only a lot drawn as a line. One found by its address or typed as bearings: V379.)

## The rules

- **What moves:** a solid by its own corners and side midpoints. A wall is still taken by its line, a column by its middle.
- **What it lands on:** every other object on the screen. Hidden objects and layers are not caught. Grid lines, drawn ends and construction lines are, as before.
- **A curve has no midpoints,** and points along a straight side are not corners. A sloped roof gives only the corners at its lowest and highest height.
- **Where it stands is not a catch,** so two buildings that touch can be parted by a little.
- **Several points at once:** a corner is named before a midpoint, then the nearest to the eye, which the buildings do not hide, then the nearest to the pointer.
- **Off:** Snap on the line at the foot (F3); OSNAP chooses corners (Endpoint) and midpoints one by one. A typed distance is exact, whatever is near.
- **Many buildings:** the nearest are read first, up to 6,000 points. A mesh of over 2,000 faces is left alone.

## Not in it

Lining up with a side without touching a corner or a midpoint, and equal gaps between buildings. (Built in V379.)
