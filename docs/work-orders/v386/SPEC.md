# V386: draw a lot on the map

Built 2026-12-26: `TASKS.md`. Rank 8 of the list in `docs/research/research-giraffe-snaptrude.md` (part 6): "Lots in more places, or draw a lot by clicking on the map".
The owner: "then build drawing a lot on the map".

## Why

The app finds a lot by its address in Philadelphia, New York City and the Netherlands. Everywhere else the Site step stopped at a form for bearings and distances. Giraffe and
Snaptrude both let a person press the corners on a map (read 2026-12-26: help.giraffe.build "Create a Project" and "Edit the Boundary"; help.snaptrude.com "Import a Site"):

| | Giraffe | Snaptrude | Ours, now |
|---|---|---|---|
| A corner | a click | a click | a press |
| Close it | the first corner again; Space or Enter from 4 corners | the first corner, Enter, a double click | the first corner, Enter, C, a double click, or Finish on the card |
| A typed length | not mentioned | "you can't type exact edge lengths" | yes, in the project's unit |
| Sides that cross | not mentioned | a warning | shown in red, and not taken |
| Afterwards | drag its points | drag its corners or edges | drag its corners |

## What a person sees

- **Draw the lot** in the Site step's card, in its tools, on the card that says no lots are here, and beside the lots that are offered. Command `DRAWLOT`.
- The plan opens on the site's place over the satellite picture, with a button for the street map. It is there while the lot is drawn and its card is open; the project's own map setting is not changed.
- A card says what to press, how many corners there are and the area. It has Finish, Corner back and Stop, for a phone with no keys.
- The first side drawn is the front, the street side. Where the City's zoning is known (Philadelphia) the street is found as for its own lots, and the district and its limits are filled in.
- Then the card of a lot in use, as before: what is known, what to add, the front, the site setting itself up. Its corners can be dragged while the card is open, or when the lot is selected.

## Rules

- It is the app's own drawing tool: the same snaps, typed points, last point back and Esc. Esc draws nothing.
- Fewer than 3 corners, sides that cross, or less than 1 m2: it says why and goes on drawing.
- A lot there already is replaced only when asked. One Undo takes the drawn lot and its limits back; a dragged corner is one more.
- Only a drawn lot has corners to drag. A lot from a deed or a city's record keeps its numbers.
- It is traced by hand over a picture, and the card says that a survey decides the real line.
- The form for bearings stays, as **Type its bearings**.

## Not in it

Curved sides (a lot here is straight legs); drawing several lots; a new source of lots.
