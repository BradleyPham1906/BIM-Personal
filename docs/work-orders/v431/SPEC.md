# V431 spec: a legend that counts itself, and measures

Plan: `docs/research/research-bluebeam-present.md`, section 9. The owner, 2027-01-02: "need u to auto everything, the merge and everything."

## What a person sees

- **Measures** in the Markup row: Perimeter, Room area, Cut out of an area, Volume, Angle, Radius; and Legend, Punch list.
- **Room area**: a click in a room on a plan makes an area with the room's outline, number and name, from the model.
- **Cut out**: a ring inside an area that is measured already; the area is less by it and its fill leaves it open. Properties puts it back.
- **Volume**: an area, then its depth. Any area in a view gets a depth in Properties, and is a volume from then on.
- **The legend**: a picture, a name, how many, how much. By name and colour; of this sheet or the whole set; of everything or of what is ticked. It follows the markups. From what is chosen, from a set of tools, or of all.
- **The punch list on a sheet**: number, sheet, what has to be done, for, due, status; all, or only what is still to do.

## Rules

- A legend does not count itself, nor a markup whose layer is off.
- What is measured on bare paper is counted, and not added to what is measured in the model.
- A volume needs a scale: a view, or a page of a PDF whose scale is set.
- What is cut out stays inside its area and is cut out once. Moving a corner of the area leaves it where it was.
- Three points in a line have no radius. A view at an angle is not measured.
- A room's area is what it was when it was clicked: it is a markup, and does not change with the model. The area schedule does.
- In a PDF the measures are listed with what they come to. An area with a piece cut out, and a volume, carry no scale there: a program that measured them again would be wrong.

## Not in it

- Slope, rise and drop (the model has them), fill by clicking in a closed space of a drawing (a room does it from the model).
