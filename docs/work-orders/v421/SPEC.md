# V421 spec: markup on the pages

The owner, 2026-12-28, asked what to build next: "Markup on the page." It is part 3 of the design approved for V418 (`../v418/SPEC.md`): "clouds, callouts, highlights, stamps, notes, counts,
measurements at each view's scale; a comment list with author and status; hidden on export if wanted". State: `TASKS.md`.

## What MarkupCraft has, and what is on the page now

Read in its own build, `runtime/markupcraft-app/0.16.0/` (P): its statuses, stamps and colours are kept, so a set reads the same in both.

| MarkupCraft | On a sheet |
|---|---|
| Cloud, callout, highlight, pen, note, stamp, count, length, area | All of them, in the row that **Markup** opens. Each is an object of the sheet: undo, layers, grips, copy and Properties are the sheet's own |
| A scale set by hand for each page | Not needed: a measure inside a view reads at that view's scale, and stays on what it measured when the view is panned or rescaled |
| Open, Accepted, Rejected, Completed, and a thread | The same, in the **Comments** tab beside the sheet and at the top of Properties |
| BCF, OCR, comparing two versions | Still in the Markup tab, until V424 |

## What a person sees

- **Markup** in a sheet's tools opens a second row: Cloud, Cloud by points, Callout, Highlight, Pen, Note, Stamp, Count, Length, Area, Comments. Their letters work too (CLOUD, CALLOUT, DIST, AREA).
- The one just drawn is selected, so its comment can be typed at once.
- **Comments** lists every markup of the set by sheet: what, who, when, status, answers. A press goes to it. It can be answered, given a status, deleted, filtered, and exported as a table (CSV).
- Two switches: seen on the sheets, and in Present, print and exports.
- A measure in a view that looks at an angle is refused, since it would read wrong. On bare paper it reads the paper.

## How it is kept

`{t:'mk', k}` in the sheet's `objs`, checked by `bimMkKeep`. `by`, `at`, `s`, `st`, `rp` are the comment. They are on a layer named Markup, made with the first one in the same undo step, and are painted
over everything whatever the order of layers. `A3D.pres.mkoff` leaves them out of print. One function draws them in millimetres for the screen, Present, print and the exports (`bimMkSvg`).

## Also put right

On a sharp screen the default title block and a view's caption lost the tops of their letters when the sheet was zoomed out (there since those were made; measured at 2 pixels to 1).

## The phases after it

V422 title blocks from a file, and the revision table. V423 parent pages, page numbers, margins, guides, bleed, linked frames, text around pictures. V424 PDF; then the Markup tab goes.
