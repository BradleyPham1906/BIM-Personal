# V393: handles on the sides, a length then its angle, the quick picks of a right click, lots merged, a paste that stacks

The owner, 2026-12-26: "u said there are more on snaptrude that we didn't cover. make sure u cover them all for me", with the list of what was left.
This phase is its Snaptrude lines 6 and 8 and its Giraffe lines 1, 3 and 4. State: `TASKS.md`.

## Why

- The roof had a handle (V381) and the sides had none: a side had to be found with a double-click first.
- A length could be typed while drawing, and its angle only by writing `@5<30`.
- The right-click menu had no way to choose all of a kind, to see one thing alone, or to do the last thing again.
- A building on two lots could not have one property line without drawing it by hand.
- Nothing could be copied from one place, or one project, and put down in another; a second building was never put on a first.

## What the two apps do

- Snaptrude (P, help.snaptrude.com, read 2026-12-26). Article 17764945, right click: on the ground undo, show all, zoom, select all, a filter by storey, type and tag, the last three commands, paste as
  instance or unique; on an object turn by 90, duplicate, select the same label, type, tag or instance. Article 17764799, push and pull: a side dragged, or its length typed. A length is typed while
  drawing, Tab, then the angle (S, the videos in the research note, section 4.9).
- Giraffe (S, the same section): handles on the sides of what is chosen; on a lot, merge with the next one and create a shape from it; a copy pasted on a building stands on top of it.

## What a person sees

1. **Side handles.** One building chosen: a round arrow on each side turned to the viewer, in a plan on every side. Dragged, that side moves and lines up as a pushed wall does (V382), and the read-out has
   the length across. Clicked, the length is typed. Where another handle is in the way it stands a quarter along its side.
2. **A length, Tab, its angle, Enter**, for lines, walls and the like; one side, Tab, the other, for a rectangle. 0 is to the right, 90 is up, as in AutoCAD. The preview shows where it goes.
3. **The menu.** *Select the same...*: kind, use, room name, storey, layer, linked copies, each only when it finds more, with how many. *Show only this* and *Show all*. *Choose all...* on the ground.
   *Again: ...*, the last command on an object and the last three on the ground.
4. **Lots.** *Merge with the next lot* on the card or by a right click, then a press on that lot: one lot, both addresses, the areas added. *Take apart*. *Shape from it*: a closed shape along its sides.
   Two districts are said, and the larger lot's limits are shown.
5. **Copy and paste.** Ctrl+C, Ctrl+V: with its middle at the pointer; over a building on its roof, and on top of what stands there. From one project to another too, with its use.

## Different on purpose

- The menu's first row was **Copy** and made a second one at once. That is **Duplicate** now, and **Copy** copies, as everywhere else. Nothing was taken away.
- A paste on a roof stays inside it, or over its middle when it is larger.
- A tower copied off its podium comes down to the ground when it is pasted on the ground.

## How well lots merge

Every pair of lots in three real places (`docs/research/experiments/lots/`): two lots count as side by side when they are within 0.3 m of each other along a side.

| Place | Lots | Pairs merged | Area off by over 1 % | Side by side, not merged |
|---|---|---|---|---|
| Philadelphia | 166 | 190 | 0 | 2 |
| New York | 186 | 301 | 0 | 2 |
| Amsterdam | 214 | 592 | 0 | 1 |

0.45 m and 0.6 m merged no more pairs correctly and put more areas wrong. A pair that is not merged is said, and changes nothing.

## Not in it

- Bring to front, tags and comments from Snaptrude's menu: comments wait for a server, layers do the work of tags.
- A round building and one from the map have no side handles.
- Joining lots in law: the card's merge is a drawing.
