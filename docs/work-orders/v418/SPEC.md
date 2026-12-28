# V418 spec: Present as a page-layout tool, part 1 of 4: workspace and type

The owner, 2026-12-28: "refine the presentation mode so its more like adobe indesign ... I want their features to be running within the presentation mode without opening a new window." The design
below was shown and answered "Yes go" the same day. State: `TASKS.md`.

## The whole, in four parts, each usable on its own

| Part | Phase | What |
|---|---|---|
| 1 | V418 | One screen: tools, pages, the page, Properties and Styles beside it. Fonts, spacing, columns, paragraph and character styles; a changed style changes every page |
| 2 | V419 | Parent pages, page numbers, margins, guides, bleed, linked text frames, text wrapped around pictures |
| 3 | V420 | Markup on the pages: clouds, callouts, highlights, stamps, notes, counts, measurements at each view's scale; a comment list with author and status; hidden on export if wanted |
| 4 | V421 | PDF: a PDF placed as pages of the set, searched, read by OCR, compared; the set exported as one PDF with sharp lines and selectable text |

- A PDF someone sends becomes pages of the set (the owner took the recommendation).
- The Markup tab stays until part 4 does what is used in it, then goes. MarkupCraft's co-editing and add-ons are left out.
- Existing projects open looking the same.
- There is no PdfCraft among the eight apps; the PDF tools are MarkupCraft's.

## Approaches

| | For | Against |
|---|---|---|
| **The app's own pages, given what they lack (chosen)** | One page, one undo, one file; the views stay live | More to build |
| MarkupCraft's screen restyled inside Present | Quick | Still another app: a flat picture of the plan, its own undo and file |
| An open-source page editor | Much is there | A second page model beside the app's; its own undo; megabytes |

## Part 1: what a person sees

- On a sheet the panel at the right is open beside the page, with **Properties** and **Styles**. Shut, it stays shut for that sheet.
- **Text frame** (TF): two corners, then type. Enter starts a paragraph; a click outside, Escape or Ctrl+Enter keeps it. A frame has corner grips and 1 to 6 columns. Words that do not fit are
  counted, and a red mark stands at the frame's corner while editing. The mark does not print.
- **Text** (T) stays as it was: a click, words, Enter. MT, AutoCAD's text in a box, starts the frame now.
- **Properties** of a text: style, font, size, bold, italic, underline, capitals, line spacing, letter spacing, align with Justify, first line, space before and after, colour, columns and gap.
- **Styles**: paragraph styles (Title, Heading, Subheading, Body, Caption) and character styles (Strong, Emphasis) to begin with. A press gives one to the selected text, or to the paragraph the
  cursor is in, or to the words selected. Edit changes it on every page. New makes one from the selected text. Deleting one leaves the text looking as it did.
- With nothing selected, a paragraph style pressed is the next text's.
- A text's own setting is kept over its style's. Clear changes takes them off. Giving a style takes them off too.

## How

- One composer (`type-set.js`) breaks lines and places them, in millimetres. The screen, Present, the page's picture, print and the exports draw what it gives, so they agree. Parts 2 and 4 need it:
  a browser's own text cannot flow between frames or go into a PDF.
- A text with none of the new settings is drawn on the screen as before. Its print was wrong: a wrapped text was printed as one long line. It prints as the screen shows it now.
- Styles are kept with the set (`A3D.pres.styles`), in the project file and in undo.

## Fonts

No font is shipped: a font is a library, and needs its own research and the owner's yes. The list names fonts most computers have; any other installed one can be typed, or picked with Fonts on this
computer where the browser offers it (Chrome and Edge). On a computer without the font the next one in its family is used, so lines can break differently there.

## Left open

- Text within one frame that mixes fonts needs a character style for it.
- No hyphenation, no right-to-left paragraphs, no bullets.
- A live number or field takes one style, not one for some of its words.
