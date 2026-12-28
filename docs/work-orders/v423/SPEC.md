# V423 spec: parent pages, guides, bleed, and text that flows

The owner, 2026-12-28, yes to: "start V423 (parent pages, page numbers, margins, guides, bleed, text that flows from one frame to the next, and text that wraps around pictures)?" It is part of
making Present work as InDesign does, without a second window (`../v418/SPEC.md`). State: `TASKS.md`.

## Sources (searched 2026-12-28)

Adobe's help refuses automated reading, so all of these were read as search summaries of the pages named, with a second source where there is one. The code relies on how the features behave, not on Adobe's code.

| What | Source | Level |
|---|---|---|
| What is on a parent page stands behind what is on the page, on the same layer; it is overridden before it can be changed on one page | InDesign help, Parent pages, Layers; Packt, Designing the Adobe InDesign Way, ch. 7 | S |
| A frame has an in port and an out port; a red plus is text that does not fit; a click on it loads the text, then a frame is drawn or pressed; a broken thread leaves the words as overset | InDesign help, Threading text; O'Reilly, Moving to InDesign, ch. 20 | S |
| Text wrap: round the box, round the shape, jump over; to the right, left, both sides or the largest area; an offset | InDesign help, Text wrap; Adobe's scripting reference, TextWrapModes | S |
| Bleed: 3 mm usual; marks start 6 pt (2.117 mm) out, and further than the bleed | InDesign help, Printer's marks and bleeds; Adobe Community | S |
| A guide is pulled from a ruler and dropped back on it to go; a parent's guides are not changed on the page | InDesign help, Ruler guides | S |
| Ctrl+Shift+click to override; Ignore text wrap; how page numbers restart | From memory, not confirmed: ours are our own choice | U |

## Parent pages

- **Parent pages** in the Presentation panel: a new one, opened as a sheet is. What is on it shows on every sheet that has it, under the sheet's own things. **Put it on every sheet** also gives it to new
  sheets. A sheet's own is in Properties with nothing selected, and in its menu in the list.
- Its things are not picked on a sheet. A double click asks: change it on this sheet only, or open the parent page. Changed ones are the sheet's own, until **Put back**. Ctrl+Shift+click does the first at once.
- A sheet of another size: each thing keeps its distance to the nearer edge, or the middle; one held at both edges stretches.
- **Page number**: a live text, `{{board.page}}`. Numbers run through the set; any sheet can start anew, as 1, i, I, a or A.
- No title block on a parent page: that is the sheet's, with its number.

## Set out a page

- Margins and columns, typed; as on the parent until the sheet has its own. Guides, pulled from the rulers or added in Properties, to 1 mm or 1/16 inch (Shift: anywhere), locked or hidden.
- The tools, and what is dragged, catch them. Nothing of this prints.
- **Bleed** is the set's: how far past the edge, and crop marks. The printed paper is that much larger. Present, pictures and SVG stay the page's size.

## Text

- A frame that is selected has two small boxes. The one at the right, red with a plus when there is more, takes the text up; a frame drawn, or a text pressed, on this sheet or another, is where it goes on.
- The words, and their styles, are kept in the first frame, and can be typed in any. Each frame keeps its own size and columns. Deleting one: the text goes on past it, no word is lost. A copy of a sheet
  keeps a story that is all on it; a copy of one frame has the words it showed.
- **Text wrap** in Properties: round the box, round the shape (circles, polygons, stars, closed lines), or none beside it; how far off; on which side. A text can go over things in its way.
- Not linked: live, turned and single-line texts, and those on a parent page. A text that stands wholly on a picture is not pushed off it.

## Also

- One sheet prints as lines, not as a picture, when it has pictures, polygons, stars, north arrows, scale bars and legends too. A tiled picture or a mask still prints as a board does.
- A text holds 20,000 characters, not 4,000.

## Kept

`A3D.pres.mp` (parent pages, `board-m1`...), `mpd` (what a new sheet gets), `bl` (bleed). A sheet: `mp`, `mpx` (the parent's things it does not show), `mg`, `gc`, `gd`, `pn`. An object: `nx` (the frame its text goes on
in), `tw` (wrap), `iw` (goes over), `po` (what it was on the parent).

## Found on the way

Every sheet in a printed set named its viewport clips alike, so the second sheet's views were cut to the first one's. Each has its own now.
