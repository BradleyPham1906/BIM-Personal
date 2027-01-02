# V430 spec: markups out to others

The owner, 2027-01-02: their consultants work in Bluebeam, so this comes before V428 ("yes"). `docs/research/research-bluebeam-present.md`, section 9.

## What a person sees

- An exported sheet's markups are comments of their own kinds in Bluebeam, Acrobat and any other PDF reader: listed by kind, maker, day, words and status, with the answers under them, and on a layer that can be turned off.
- Such a PDF brought back gives the same markups again, with what was answered, moved, recoloured or reworded since.
- **PDF summary** under the Comments list: each markup that the list shows, in its order, with a picture of its place, on the set's own title block when a letter or A4 page has room for it, else the small one. With **Summary and sheets** the sheets follow, and a picture goes to its place.

## How it is written

ISO 32000-1:2008, read 2027-01-02 (https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf), 12.5.

| Ours | In the PDF |
|---|---|
| Cloud | Square, or Polygon with `IT PolygonCloud`; `BE /C` |
| Callout | FreeText, `FreeTextCallout`, `CL` |
| Highlight, Pen, Note, Stamp | Highlight, Ink, Text, Stamp |
| Count | one Ink, a ring round each |
| Length, Area | Line, PolyLine or Polygon, as dimensions, with `Measure` |
| Punch item | Stamp |
| Kind; maker; words; days | `Subj`; `T`; `Contents`; `CreationDate`, `M` |
| An answer | Text, `IRT` the markup |
| A status | Text with `StateModel Review`; a person's next one answers that person's last (12.5.6.3) |
| Layer | `OC`, an optional content group |

- The look is ours (`AP`), and has the transparency in it: `CA` is not used where there is an appearance (12.5.2).
- `QuadPoints` go top then bottom, left to right, as Acrobat writes them, though 12.5.6.10 says counterclockwise. The appearance decides until somebody edits it.
- Punch number, for whom, due and revision are the last line of the words. A callout's box shows its words, so its line is an answer instead.
- Beside each, `BIMSheet` has our own record. It is used only while the annotation is as large as it was; otherwise the annotation is read as another program's.
- In the summary each sheet is one form in the file and every picture a window on it: the pictures are lines, not pixels, and the file stays small.

## Faults found on the way, mended

- The words of a length or an area were hidden by their white edge in an exported PDF, since V424.
- A markup's transparency was lost in print and in the PDF.
- On a phone the last buttons of the panel were under the bar at the bottom.

## Not in it, and not known

- Nobody has opened these files in Bluebeam Revu or Acrobat here. They were read with pypdf, pdf.js and Poppler.
- Bluebeam's own columns (its custom statuses, spaces) are not in the standard and are not written.
- Putting what came back onto the sheet it left from: that waits for the owner's answer on reviewing together.
