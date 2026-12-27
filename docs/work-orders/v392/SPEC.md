# V392: Program, the room table both ways, and the Areas panel

The owner, 2026-12-26: "u said there are more on snaptrude that we didn't cover. make sure u cover them all for me". The list is in `docs/research/research-giraffe-snaptrude.md`, section 4.11;
this phase is its Snaptrude lines 1 (the first half: Program is a place of its own), 3 and 4. State: `TASKS.md`.

## Why

- What a building needs was typed in Properties, a list with no totals, and compared in another panel. Rooms were in a schedule that could only be read.
- No area stayed in sight, by department or against what was asked for.
- A press on a step opened a small card. Snaptrude's Program is a page.

## What Snaptrude does (P, help.snaptrude.com, read 2026-12-26)

- Article 17761308 (program mode): a spreadsheet; columns for the label, area each and count, asked for and achieved, department, storey, height, width, length; filter and sort; an achieved area typed
  keeps the width and changes the length.
- Article 17764772: a label, an area and a count typed on a blank row make the spaces on Enter; the targets stay while the achieved figures follow the model.
- Article 17764773: departments are tags of a space; a gross target is the net one times a factor.
- Article 17764903 (areas): views for net, gross, excluded, floor area ratio and count; sorted by storey, label or tag, with filters; targets with an allowed deviation of 5 %, orange under and red over; a
  ring, or bars.

## What a person sees

- **Program** is the first tab at the top. It opens the table over the drawing, with no card. **Beside the model** puts it under the drawing instead. Any other step brings the drawing back.
- A row is one kind of room: name, department, area each and count **asked for**; area each and count **in the model**; both totals, the difference and the per cent, orange and "under" or red and "over"
  outside the allowed difference. Rows stand under their department, with its totals and its colour.
- The last row is empty: name, department, area, count, Enter, the next one. Rows copied from a spreadsheet are pasted there. **Open a CSV file**, **Save as CSV**.
- **Make 3** draws the missing rooms beside what stands on the storey in use; **Make the 12 missing** does it for all. A count typed under In the model draws more or takes the last away.
- The arrow opens a row into its rooms: number, name, department, width, length, area, storey, and what it counts as. An area typed keeps the width; a width typed keeps the area. A room that follows its
  walls says so and keeps its size.
- A kind renamed renames its rooms, and a department given to it goes to its rooms. **Show** chooses the rooms in the drawing; a room chosen in the drawing lights its row (beside the model).
- Find, and sort by any heading. Every change is one undo step.
- **Areas** stands beside Properties in the right panel: net, gross, not counted, floor area ratio, or number of rooms; by department, name, storey or use; a ring or bars, and the list with what was asked for. A
  part pressed chooses its rooms. The allowed difference is 5 % until changed.
- A room **counts as** net, gross or not at all (Properties, or the table). One that does not count leaves the areas by use as well.
- A room called what the brief calls it is that room, whatever its usage.
- Typed: `PROGRAM`, `AREAS`. The brief is the one V179 keeps, so Properties, the bubbles and the layouts read the same lines; an area asked for becomes the range they use.

## Different from Snaptrude, on purpose

- The table is over the drawing in the same window, not in another browser tab.
- A blank row's Enter adds the line; the rooms are drawn when **Make** is pressed, so a brief can be typed before there is a building.

## Not in it

- Formulas in the table. The CSV goes to a spreadsheet and back.
- Departments as masses of their own, and a gross target from a factor.
- A mass's area counted by storey takes its usage's height a storey, as in Usages.
