# V424 spec: PDF pages in Present, and the set as one PDF

The owner, 2026-12-28, yes to: "start V424 (PDFs placed as pages, search, text recognition for scans, comparing versions, and exporting the whole set as one PDF)?" The last part of making Present
work as InDesign does, without a second window (`../v418/SPEC.md`). State: `TASKS.md`.

## Sources (searched 2026-12-28)

| What | Source | Level |
|---|---|---|
| Placing a PDF: which page, what it is cropped to, several pages one after another | creativepro.com, Understanding InDesign's Place PDF options | S |
| An annotation's look is a form: its BBox, through its Matrix, is fitted to its Rect | PDF 1.4 reference and its errata, 12.5.5 (verypdf.com, printtechnologies.org) | S |
| Text render mode 3 is invisible: how a scan's words are kept under its picture | PDF Association, operators cheat sheet | S |
| Comparing: two versions laid over each other, each in its own colour, what is the same in both dark | Bluebeam, Overlay Pages and comparison tools | S |

Nothing new is shipped. pdf.js 6.3.289, pdf-lib 1.17.1, Tesseract.js 7 and CadCraft's `pdf-font.js` are in `runtime/` already.

## Place

- **+ Layout**, **Pages of a PDF...**: each page is a sheet of its own size, with its number and title when the page says them. On a sheet, **More**, **A page of a PDF...** puts one on it. A PDF dropped on
  the app can go to Present too. Up to 60 MB.
- A page is drawn again, finer, when zoomed in. One as large as its sheet is the sheet's ground: a click picks it, a drag over it does not move it.

## Compare

- **Newer version...** in Properties puts the new file in place on every sheet that has the old one, and shows what changed: the same is grey, what is gone is red, what is new is blue. Blue and not
  Bluebeam's green: red and green look alike to many people. **Compare with** takes any other placed page. The old one can be moved across and down when the two do not line up.

## Find

- **Find in the sheets**, in the Presentation panel: the sheets' own words and the PDFs' words. A press goes there and marks it.
- A scan has no words. **Read the scans** reads them, on this device, in English.

## Export PDF

- The whole set, or the sheet that is open. Lines stay lines, words stay words that can be searched and copied, a placed PDF's page goes in as itself, with a scan's words under it. Markups are
  annotations with their comments, so another reader lists them. Page labels are the sheets' numbers; the outline has their names; bleed and trim are in the page's boxes.
- A board that is a web layout goes in as a picture, and the app says how many did.

## Issues

- **Export as issues** in the Comments tab: the markups as BCF 2.1. Reading BCF stays in the Field report.

## Kept

A page on a sheet: `{t:'pdf', src, p, fn, was, cv, dx, dy}`. The file itself is kept once, in the browser's database and in the project file as `pdfs`.

## Not done here

- The Markup tab stays until the owner says it goes. Projects may hold work in it, and the text recognition is in its folder under `runtime/`.
- Words in the app's typeface are Liberation Sans in the PDF, set to the same width.

## Found on the way

A chart in a board was missing from the report's PNG export: its `<svg>` had no namespace inside the picture. It is there now.
