# V425 and V426 plan: the Markup tab goes, and no one loses work

The owner, 2027-01-02, yes to: "plan the removal of the Markup tab, keeping old projects' work safe". The owner, the same day: "yes, start V425". V425 is built; V426 waits for the owner. Two steps, each merged on its own, so that
there is a version in which the old tab and the new way both work:

- **V425** brings old work onto the sheets and closes the one gap that matters. The tab stays.
- **V426** takes the tab out (`../v426/TASKS.md`).

## What was found (read in the code and measured, 2027-01-02)

| Question | Answer | Level |
|---|---|---|
| Where is Markup's work? | In the project: leaving the tab saves each marked-up PDF once, under `crafts.apps.markup` (`io/craft-docs.js`) | P |
| Can it be read without MarkupCraft? | Yes. 19 markups of 18 kinds, written with its own writer and read with pdf-lib alone: 19 of 19 whole, and their 38 answers. `docs/research/experiments/markup-removal/roundtrip.mjs` | P, measured |
| Can a PDF page with markups be a sheet now? | Yes, V424; but the markups are part of the picture, and cannot be edited | P |
| What else uses its folder? | Reading scans (V424): 14 MB of Tesseract and its English data. The rest, about 37 MB of 51, is used by nothing else | P |
| What breaks if its entry is simply deleted? | `bimCraftsValid` refuses the whole record when it meets an app it does not know: an old project would lose its Civil, CAD and other work too. The name must stay known | P |

## V425: bring the work across

- **On opening** a project with Markup work, the app asks once: "This project has 3 marked-up PDFs from the Markup tab. Bring them onto your sheets?" Yes, or Not now. It is also in **+ Layout** at any time. Nothing happens unasked.
- Each PDF page becomes a sheet, as in V424. Its markups become ours: place, colour, words, comment, author, date, status and answers.
- The old PDF stays in the project, unchanged. Undo takes the new sheets away.
- At the end it says what came across and what did not, by name and page.

| Markup's | Becomes |
|---|---|
| Both clouds, callout, highlight, pen, note, stamp, count, length, area | The same, in Present. A count's marks are one count |
| Line, arrow, arc, rectangle, ellipse, polyline, polygon, text | The sheet's own shapes on the Markup layer; its comment, author and answers go on a note beside it when something was said. Without a comment, a shape does not keep who drew it |
| Angle, legend, picture, an area with a hole, a highlight drawn at a slant, words turned another way than the page | Its look stays in the page; its words go on a note |
| Punch item, task, decision, own columns, a link to a sheet | The first of the markup's answers, in words |
| Marks on a layer that was off | Stay in the old PDF; the app says how many |
| Sealed private notes | Stay in the old PDF: only their writer can open them. The app says so |

- A PDF marked up in another program gets the same: its plain notes, clouds and highlights can be made editable.

**The gap:** a length drawn on a placed PDF reads paper millimetres, as the page has no scale. In V425 a PDF page has a **Scale** in Properties: chosen from the list, or set from two points a known distance apart.
Lengths and areas on it then read true. A scale set in Markup comes across too.

## V426: the tab goes

- Gone: the tab, its ribbon, its entries in search, workspaces and split view. Typing MARKUP, or opening an old shortcut to it, goes to a sheet's markup tools.
- A PDF goes to Present, a BCF to the Field report.
- Tesseract moves to a folder of its own under `runtime/`, pinned as the others are. The weekly upstream update stops for MarkupCraft.
- The project record still knows the name `markup`: an old project opens whole, and its PDFs can be brought across or saved to a file.
- The download is about 37 MB smaller.

## What is not in Present after this

Each can be built later if it is missed. In Markup now, and lost with the tab:

- Changing a PDF's own text and lines; filling in a PDF's form
- Punch items and tasks with a person and a date; own columns; the list as a spreadsheet or PDF (a CSV stays)
- Angle; a legend of markups; links between sheet numbers made in one go; a cloud round every search result
- The client review link: in a browser it does not work today either, its own code says

## Not checked

- A real project of the owner's with Markup work in it. The browser check marks up a PDF in the Markup tab itself and brings that.
- Work that was never saved because the browser closed while the tab was open is in MarkupCraft's own recovery store, not in the project. V425 does not look there, as the tab still offers it: V426 has to, before the tab goes.

## Found while building

- On a sheet made of a PDF page, a thing on a lower layer than the page's was drawn under the page and could not be seen (since V424). A page that is first on its sheet is now under all that is drawn on it.

## The owner decides

1. Two steps, V425 then V426 (recommended), or both at once.
2. Whether anything in "What is not in Present after this" is used. The recommendation: let it go, and add punch items next if they are missed.
