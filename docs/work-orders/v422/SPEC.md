# V422 spec: a title block from a file, and the revision table

The owner, 2026-12-28, asked what to build next: "v422". Its words in the design approved with V419 (`../v419/SPEC.md`): "Title blocks brought in: DWG and DXF as lines, with the fields it
finds; PDF and pictures behind fields. The revision table". State: `TASKS.md`.

## Sources (read 2026-12-28)

| What | Source | Level |
|---|---|---|
| A revision schedule sits in the title block; its columns are the set's revisions; built top down or bottom up | Revit help, Add a Revision Schedule to a Title Block (2018) | P |
| Numbered through the project, or on each sheet; numbers or letters | Revit help, About Numbering for Revisions (2023) | P |
| A sheet has the revisions of its clouds | The same, and search summaries on per-sheet numbering | S |
| An attribute's template: tag 2, prompt 3, height 40, turn 50, flags 70, set to a point 72, 74, 11, 21; paper space 67; the layout's paper 44, 45, margins 40 to 43, unit 72, turn 73; MTEXT 71 | Autodesk DXF Reference, ATTDEF, common group codes, PLOTSETTINGS, MTEXT | P |
| The US National CAD Standard's revision block | Not read: not claimed anywhere | U |

Revit's `.rfa` is private and is not read: the app says to export the sheet as a DWG.

## From a file

**Title blocks**, **From a file**, in the Presentation panel. Everything is read in the browser.

- **DWG, DXF.** What can be one: each layout, on its own paper; each block with three attributes or more; else the drawing itself. More than one, and a menu asks which, with its size and fields.
  Lines, arcs, circles, solid fills and words come in as objects that Edit title block can change. Drawn black, as a title block prints: only a true colour or a grey is kept. Layers that are off,
  frozen or not plotted stay out. More than about 390 objects: lines that meet are joined; still more, and the lines are one picture under the words.
- **Fields.** An attribute is a field by its tag: a table of names finds the app's own (sheet number, title, project, client, drawn, checked, date, sheets, revision), the rest become fields of
  one's own, the project's or the sheet's by their words. An attribute that is always the same stays words. A label such as `DRAWN BY:` with a value beside it, or none, gets a field too. What the
  file had typed is not brought over.
- **PDF.** One page, as a picture at 300 to the inch or a little less, its own size, with fields over the labels its text has. **A picture**: the same without the fields.
- **Its size**: the layout's paper; else the file's unit; else inches or centimetres, whichever makes it a sensible size, and then the app says it guessed.
- **Its place**, by its shape: a whole page, down the right, along the bottom, or the corner. The whole page (`at:'p'`) is new: under everything, without the sheet's own frame, larger or smaller
  with the sheet, its type too. Only its words, lines and tables are pressed, and a view dropped on the sheet finds room between them. The sheet offers to become its size.

## The revision table

- **Revisions**, in the bar of Edit title block, puts the table in the design. Columns: number, description, date, by. The newest at the top or at the bottom; full, the oldest are left out.
- On a sheet it is filled in as the rest is: click a value and type; the box says how many sheets it changes. The first empty row adds one: new, with today's date, or one of the project's.
  The number has a menu: off this sheet, on every sheet, delete, numbered on each sheet, letters.
- A cloud can carry a revision (Properties, **Revision**): its number is beside it in a triangle, and its sheet has that revision.
- Fields: **Revision** and **Revision date**, the sheet's last.
- Kept in `A3D.pres.rv`; a sheet's own in its title block (`rv`), a cloud's in the cloud (`rv`).

## Found on the way

V419's title block on a sheet used the class name of the app's old toolbar (`a3d-tb`), and took its width limit and its place in front. It is `a3d-tblk` now.
