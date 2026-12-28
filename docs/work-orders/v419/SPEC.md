# V419 spec: title blocks you can edit, the first half of part 2

The owner, 2026-12-28: "Is there a way that we can make the title block just like how Revit does? Being able to editable or import ... how can we make it more intuitive? Do we need an asset for the
title block". The design below was shown in chat; the answer: "Im starting fresh so go". State: `TASKS.md`. The page-layout tool as a whole is `../v418/SPEC.md`.

## What Revit does, and what is kept of it

| Revit | Here |
|---|---|
| A title block is a family, drawn in its own editor and loaded into each project | Drawn on the sheet itself, kept in the project, and saved to the library for other projects |
| A label shows a parameter of the project or of the sheet; it is filled in on the sheet | The same: a field is the project's or the sheet's. Click it on the sheet and type |
| A field of one's own needs a shared parameter file, added to the family and to the project | Add field: a name, and it exists |
| Loading the changed family updates every sheet with it | Every sheet with it changes as it is edited |
| An `.rfa` file | Cannot be read: its format is private. DWG, DXF, PDF or a picture come in V420 |
| Properties of a selected title block has the Type Selector, to change which one this sheet has | **Type**, for this sheet; no list of values |

From Autodesk's Revit help (About title blocks; Add a custom field to a title block; Create a title block), read as text 2026-12-28.

The owner, the same day, of the lists of fields first built in Properties ("On this sheet", "On every sheet"): "It needs to like be like Revit, like where you click to edit it, or else it's gonna update
the whole thing." Read again for that, 2026-12-28 (P): Enter Project-Specific Information for Title Blocks (2022: click the placeholder text on the sheet; every sheet follows), Adding Custom Fields to a
Title Block (2014: a sheet's values change that sheet alone), Changing the Title Block Used on a Sheet (2014: the Type Selector), Modify a Title Block (2018: the design is changed in the family).

## What a person sees

- **Fill it in.** Click the title block: what can be changed turns blue. Click a blue value and type. A line under the box says "Changes every sheet" or "Changes this sheet only". Tab goes to the next field, Enter keeps it, Escape leaves it. What the app counts,
  as "1 of 6", is not typed.
- **Edit title block**, in Properties. The rest of the sheet is dimmed. Line, Polyline, Rectangle, Circle, Arrow, Text, Text frame and Picture work as on the sheet; a field is written `[Client]` in a text.
  **Add field** lists the fields and makes new ones. **Done**, or Escape with nothing selected, goes back.
- Every sheet with that title block changes with it. **Only this sheet** makes a copy first.
- **Title blocks** in the Presentation panel, with pictures: the ones in this project, in your library, and five to start from. Drag one onto a sheet, or press it for This sheet or All sheets. New
  sheets get the one last given to all.
- **Save to the library** keeps it for every project in this browser, its pictures with it.

## Approaches

| | For | Against |
|---|---|---|
| **A design in the set, drawn on each sheet from its record (chosen)** | One change reaches every sheet; the sheet's own tools, Properties and undo edit it; a sheet keeps only its fields | The tools have to be given the design in place of the sheet while it is edited |
| The title block taken apart into loose objects on each sheet | Nothing new to draw | Fifty sheets to change by hand |
| A separate title block editor | As Revit | Another screen, which the owner asked not to have |

## How

- `A3D.pres.tb`: `d` the designs (`id`, `nm`, `w`, `h`, `at`: corner, right or bottom, `objs`), `f` the fields made here (`k`, `nm`, `sc`: `p` the project's, `s` the sheet's), `def` the one new sheets get.
- A sheet's title block has `d`, the design's id, and `f`, its own field values. The project's are in `A3D.titleBlock.x`.
- A field in a text is a live text's (`{{project.client}}`, `{{tb.x1}}`), shown as `[Client]` while it is written.
- A design's places stretch with the block, its type and line widths do not: one strip fits every page height.
- A title block without a design is drawn as before. Pressing **Edit title block** makes one of it, for every sheet that has the same.
- While it is edited, `bimBrdRec()` gives the tools a sheet made of the design; `bimBdeCommit` writes that back into the design.

## Order of the rest, and its new numbers

| Phase | What |
|---|---|
| V419 | This |
| V420 | Title blocks brought in: DWG and DXF as lines, with the fields it finds; PDF and pictures behind fields. The revision table |
| V421 | Parent pages, page numbers, margins, guides, bleed, linked frames, text around pictures |
| V422 | Markup on the pages |
| V423 | PDF; then the Markup tab goes |

## Left open

- Boards that flow and have no page have no title block, as before.
- The library is this browser's, as its blocks and templates are. A project file carries its own title blocks.
- An office's own title block must not be committed: the repository is public.
