# Bluebeam Revu and Present: what it does, what we have, what to build

2027-01-02. The owner: "we need to see how we can copy bluebeam into our present mode. i want to research their UI, their app workflow, every
functions, features. i think this present mode we building has a lot of features in bluebeam".

## 1. Abstract

Revu is four things that feed each other: **tools kept ready to use** (the Tool Chest), **one table of every markup** (the Markups List),
**measuring to scale**, and **reviewing with others** (Studio). Present already has most of the drawing and comment tools, comparison, search, sets
and PDF output. It lacks the two parts that make Revu quick: a Tool Chest, and a list whose columns and statuses are the office's own. It also
lacks a legend, most measures beyond length, area and count, a right-click menu on a sheet, and copying from one sheet to another. The
recommendation is five phases, V428 to V432, all on our own code with no new library. Live sessions need a server, so they are the owner's decision.

## 2. The question and the hypotheses

What does Revu do, how is it worked with, and which parts would make Present better for an architect whose drawings come from their own model?

| | Hypothesis | Outcome |
|---|---|---|
| H1 | Present already has most of Revu's markup tools | **Held.** Of 17 entries in Revu's markup menu, 13 have an equal on a sheet (section 5) |
| H2 | What sets Revu apart is its tools, not how they are kept and listed | **Failed.** Its own guides, a review firm's tool set and its reviews all turn on the Tool Chest and the Markups List |
| H3 | A PDF from Present can be worked on in Revu as it is | **Failed.** Our markups go out as annotations of subtype Stamp with words and author only: no status, no kind, no answers (`pdf-make.js:198`) |
| H4 | All of Revu is worth having | **Failed.** Forms, signing, redaction, page repair, scanning and file servers serve PDFs made by others |

## 3. Method

- **Primary:** Bluebeam's Revu 21 manual on support.bluebeam.com. All 161 pages its contents list names were fetched once on 2027-01-02 and their titles
  read, which gives the function list in section 4. About 40 were read, most of them in their opening part, as were the release notes of 21.7 to 21.12.1 and the shortcut list.
- **Secondary:** Helonic's drawing-review tool set (steps checked by them in November 2026) and its review of Revu; Drawboard's comparison (a competitor); Architosh on Bluebeam Max.
- **The app's own code**, read on the V427 build.
- **Search log** (2027-01-02, 11 searches): markup tools; Markups List; legends and tool sets; measuring; shortcuts; Studio, Revit and Max; batch
  tools; architects' practice; complaints; alternatives; Bluebeam's own keys in a PDF. The answers were used as pointers, and the pages were then read.
- **Refused or missing:** bluebeam.com's pricing and news pages (403), zentekconsultants.net (403), uchapter2.com (403), novedge.com (429), South Dakota DOT's manual (404).
- **Not done:** no copy of Revu was run, and no second reader has checked this note. Each phase checks the facts it uses against the page again before its code is written.

## 4. What Revu does

### The screen (P, high)

- A menu bar, tool bars one can arrange, panels left, right and bottom, and a navigation and a status bar.
- The **Properties bar** under the menus shows the most used properties of what is selected: colour, line, fill, font.
- The **Markups List** is at the bottom by default, as wide as the window. Panels can be moved, split or floated. An arrangement is kept as a **profile**.
- One letter takes a tool: C cloud, K cloud with callout, Q callout, T text, H highlight, P pen, L line, A arrow, R rectangle, E ellipse, N note, S stamp, M measure, J fill. In Present these keys already follow AutoCAD.

### The functions, by family

| Family | What is in it |
|---|---|
| Markup | text box, typewriter, note, callout, pen, highlight, eraser, line, arrow, arc, polyline, dimension, rectangle, ellipse, polygon, cloud, Cloud+ (cloud with its callout), image, flag, review text |
| Changing markups | align, distribute, group, order, rotate, flip, lock, control points, curves, offset, format painter, paste in place, apply to all pages, flatten and undo it |
| Looks | line styles and hatches of one's own, in sets; fill, opacity |
| Tool Chest | recent tools, My Tools (keys 1, 2, 3...), sets to share as a file, a set's scale, legends |
| Markups List | columns, columns of one's own, statuses, filters, search, summaries |
| Measuring | length, polylength, area, perimeter, diameter, two radii, angle, volume, two cutouts, count, fill, sketch to scale, depth, slope, rise and drop, page scales and viewports |
| Stamps | text with the user, the day and the file filled in when placed |
| Comparing | compare (clouds around what changed), overlay (each version a colour), slip sheet (a new issue replaces the old page and keeps its markups) |
| Sets | many files as one, newest revision first, tags, a drawing log, links made in bulk from sheet numbers |
| Pages | labels, order, rotate, crop, split, headers and footers, OCR, redaction, repair |
| Spaces | named areas of a page, rooms say; a markup knows which one it is in |
| Studio | Sessions (people marking up one PDF live, with a record) and Projects (a file server) |
| Forms, signing | fields, digital signatures, certificates, batch sign and seal |
| Max plan | Smart Overlay and Review, sheets stitched into one, markups seen in Revit, an AI assistant that reads and writes markups |

### The Tool Chest (P, high)

Right-click any markup, **Add to Tool Chest**, and it can be placed again with a click. A tool has two modes: **properties** (the same look, drawn anew) and
**drawing** (an exact copy). **My Tools** gives each tool a number key. **Recent Tools** fills itself and is emptied when Revu is closed. A set drawn at one scale can
fit itself to the scale of the drawing it is placed on.

### The Markups List (P, high)

A row for each markup; pressing it goes there. The columns can be chosen and ordered, and include subject, page, status, author, dates, colour,
comments, layer, space and every measure. There are **six types of custom column**: checkmark, choice, date, formula, number and text. A choice can carry a number, for a formula to use.
Filtering dims the other markups on the drawing. Sorting makes groups that fold, with totals. Statuses come in models: Review has Accepted,
Rejected, Cancelled, Completed and None, and one's own can recolour the markup. A **summary** is a PDF with a small picture of each markup, a CSV, an XML or a print.

### The legend (P, high)

A table on the sheet: symbol, description, quantity and any column of the list. It counts a tool set or chosen markups, on this page, some or all,
and **keeps itself current**. It is itself a markup, so it can be kept as a tool.

### How it is worked with

1. **Redlines** (S, medium): an office's tool set, each tool with its subject, colour and layer, so that the list sorts itself. Helonic's has 15: red for conflicts, yellow questions, orange missing, blue RFIs, green verified.
2. **Back-check** (S, medium): statuses in order, from Open to Closed; the designer answers in the list; the log goes out as a CSV.
3. **Punch** (P, high): sets by trade, spaces for rooms, columns for who and when, a summary for each.
4. **Takeoff** (P, high): scale, fill and count, a legend, totals by subject.
5. **A new issue** (P, high): overlay to see what moved, slip sheet to carry the markups over.

### Against it

- No native Mac or iPad app, and the browser edition lacks much (S, from a competitor; Bluebeam's own compatibility page confirms that measures other than length, area and count are only partly supported on the web).
- Legends, sets, sessions, overlay and measures beyond length and area need Core or higher; fill, batch links and slip sheet need Complete (P). Plans run from 260 to 590 dollars a year for each person (S, medium: the pricing page refused us).
- Reviewers praise working together and the drawing tools, and complain of large files, price and slow flattening (S, medium).
- It reads a PDF. It does not know a wall, a room or a door, and Present does. **This is where we can do better than copy.**

## 5. Revu and Present compared

| | Present on V427 | Gap |
|---|---|---|
| Cloud, callout, highlight, pen, note, stamp, count | yes | Cloud+ as one markup; stamps with the day and the user; count symbols |
| Text, line, arrow, polyline, rectangle, circle, dimension, image | yes | arc, polygon, eraser; line styles and hatches on a sheet |
| Right-click menu on a sheet | **no** | whole |
| Copy and paste, to other sheets too | **no**, only Duplicate | whole |
| Tool Chest | **no** | whole |
| Markups List | the Comments tab: list, answers, 4 statuses, person, day, CSV | table, chosen columns, filter on each, editing in place, several at once |
| Custom columns and statuses | **no** | whole |
| Legend | **no** | whole |
| Summary | CSV, BCF | PDF with pictures |
| Measures | length (several points), area, count; the view's own scale | angle, radius, diameter, perimeter, volume, cutouts, fill |
| Compare | grey, red, blue on one page | the whole set at once; clouds around changes |
| A new issue | Newer version, one page at a time | the set matched by sheet number |
| Links between sheets | bookmarks and page numbers in the PDF | links on section and detail marks |
| Sets, page labels, search, reading scans, layers in a view | yes | search for a symbol |
| Spaces | rooms are in the model, unused by markups | a markup knows its room |
| Other programs' markups | read in, with status and answers | **written out as plain stamps** |
| Together, live | no | a server |
| Files for issues (BCF), title blocks, parent pages, text styles | yes | Revu has none of the page design |

## 6. Experiments

None run: nothing here rests on a measured claim. H3 was settled by reading `pdf-make.js`. V428 should open one of our PDFs in Revu, if the owner has it, and report what the list shows.

## 7. Edges

- A legend that counts must not count itself, nor what is hidden or on a parent page.
- A tool kept from a view measures at that view's scale; placed on bare paper it must not claim one.
- A status of one's own must still go out as one of the PDF's and BCF's, or another program shows nothing.
- Columns are the project's. A file from someone else may bring columns with the same name and another type.
- In a PDF a status is a reply of its own, so one person's status does not erase another's.

## 8. What the app already has to build on

`page-markup.js` (kinds, `bimMkKeep`), `page-markup-run.js` (drawing, making), `page-markup-panel.js` (Comments, CSV), `page-punch*.js` (who, when, filters),
`layout-draw-run.js` (tools and keys), `type-set.js` (styles that apply by name, the pattern for tool sets), `title-block-list.js` (a library on this
computer), `schedule-columns.js` (tables on a sheet), `editing/object-menu.js` (the right-click menu in the model), `markup-across.js` (reading other
programs' markups), `pdf-make.js` (writing them), `pdf-compare.js`, `workflow/wf-people.js` (contacts).

## 9. The alternatives, and the plan

| | Value to an architect | Cost | Breaks |
|---|---|---|---|
| A. All of Revu | low per part: forms, signing, batch | very high | clutter |
| B. **The five parts that feed each other, tied to the model** | high | five phases | nothing |
| C. Better PDFs for Revu only, and mark up there | medium | one phase | the owner's wish for one place |

**B is recommended.** C's one useful part is its V430. If the owner's consultants turn out to work only in Revu, V430 should move to the front.

| Phase | What one gets |
|---|---|
| **V428 Tools kept ready, and the right-click** | A Tools panel: Recent, My tools (keys 1 to 9), sets for the project and for this computer, as a file to share. Each tool: same look, or exact copy. Starting sets of our own drawing: review, punch, symbols. Right-click: status, copy, paste in place, paste on every sheet, order, lock, add to tools. Copy between sheets. Line styles, hatches, arc, polygon, Cloud+. A subject for each markup |
| **V429 The list as a table** | At the bottom, as wide as the sheet: choose, order and sort columns, filter each, groups with totals, change in place, several rows at once. Columns and statuses of one's own. The rest dims on the sheet. Room as a column, from the model |
| **V430 Out to others** | PDFs whose markups Revu and Acrobat list by kind, subject, status, answers and layer. A PDF summary with a picture of each, by person or sheet, on our own title block |
| **V431 Legend and measures** | A legend that counts itself, for a tool set or for what is chosen. A punch list on a sheet. Angle, radius, perimeter, volume, cutouts; a click in a room gives its area from the model |
| **V432 A new issue** | The whole set against the last one, sheets matched by number, clouds around changes, markups carried over, section and detail marks that link to their sheets |

Left out: forms, digital signatures, redaction, page repair, scanning, a file server, stitching (the model is already one drawing) and Spaces drawn by hand (rooms are in the model).

**Copying, and what is not copied:** functions and ways of working are open to all. Bluebeam's icons, symbols, tool sets, names such as Tool Chest and Studio, and its text are not used. Our symbols are drawn by us.

## 10. Risks and threats to validity

- A manual says what a program should do. Nobody here has used Revu beside it.
- Helonic sells review software and Drawboard competes with Bluebeam. Neither settles a decision above alone.
- Present is already full of buttons. Each phase should put things where one looks for them (the right-click, the panel) and add no row of tools.
- How Revu keeps its own columns in a PDF is not documented, so V430 promises only what the PDF standard has.

## 11. Still open (U)

- The keys Bluebeam writes for its columns (`BSIColumnData`): seen once, in a search answer. A PDF saved from Revu by the owner would settle it.
- Today's prices, from Bluebeam itself.
- What Revu shows for our PDFs.

## 12. The owner's decisions

1. **Start with V428**, tools and the right-click? Recommended: every later phase uses its subjects and sets.
2. **The list at the bottom**, wide, as in Revu, with the Comments tab kept for reading and answering? Recommended.
3. **Reviewing with others:** by file, each person's PDF or project merged by markup, which needs no server (recommended); or live, as Studio is, which needs a server to run and pay for, and accounts.

Answers (the owner, 2027-01-02):

- 1: **V430 first**, then V428, V429, V431 and V432: the consultants work in Bluebeam.
- 2: **yes**, the list at the bottom, wide, with the Comments tab kept.
- 3: **not answered yet**. V430 and V428 do not depend on it.

## 13. References (read 2027-01-02)

- P: Revu 21 manual, contents: https://support.bluebeam.com/user-manual/dashboard.html . Pages read, under `/user-manual/`: `welcome/revu-interface`, `menus/tools/`
  (`tools-menu`, `markups-legend`, `dynamic-fill`, `count-tool`, `edit-markups`, `edit-stamps`, `control-points`, `embedded-markup-media`, `polylength-measurement`,
  `set-page-scale`), `menus/window/` (`window-menu`, `markups-list`, `custom-columns`, `custom-status`, `use-tool-chest`, `punch-list`, `measurements-panel`, `spaces-panel`, `flags`,
  `links-panel`, `sets-panel`, `create-edit-tags`, `search-panel`, `session-host`, `studio-panel-session`, `manage-sessions-permissions`), `menus/document/` (`compare-documents`, `overlay-pages`,
  `flatten-markups`, `stitching`), `menus/batch/` (`slip-sheet`, `link`, `summary`), `toolbars/` (`properties-toolbar`, `custom-line-styles`, `hatch-patterns`), `multiview`.
- P: release notes: https://support.bluebeam.com/revu/resources/revu-21-release-notes.html ; shortcuts: https://support.bluebeam.com/revu/resources/keyboard-shortcuts.html ;
  on the web: https://support.bluebeam.com/bluebeam-cloud/resources/markup-compatibility.html
- S: https://helonic.com/blog/bluebeam-tool-chest-drawing-review ; https://helonic.com/blog/is-bluebeam-worth-it ; https://www.drawboard.com/blog/best-bluebeam-alternatives-know ;
  https://architosh.com/2026/05/ai-powered-bluebeam-max-launches-globally/
