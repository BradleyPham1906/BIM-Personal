---
title: Sheets and files
order: 8
---
# Sheets and files

## Sheets

- **Layouts:** `LAYOUT` adds a sheet layout with viewports. `TITLEBLOCK` edits the title block.
- **Model and paper space:** `MSPACE` and `PSPACE` switch between them.
- **Presenting:** the **Presentation** tab on the left rail lists the pages of the set, with their
  thumbnails. From there you can present them full screen or print the set.
- **Boards in the set:** **+ Board** adds a board of the site analysis as a page: Climate and risk,
  Zoning and yield, or Access and people. Analyze's **Show in Presentation** does the same.
  - A board's page opens in the main view, with the panels beside it, and lays out by the room it
    has. **Esc** gives the drawing back.
  - Drag a board to move it among the sheets; the sheets keep their own order. Right-click it to present from it, print it alone, move it or remove it from the set.
    Its data stays in Analyze.
  - **Present** shows it as on screen; the wheel scrolls it to its end, then goes on to the next
    page. **Print set** prints it on A3 landscape pages of its own, in its place in the set.
- **Printing one sheet:** `PLOT`.
- **An older sheet** opens as it was. **Draw on this sheet**, on its bar (or `SHEETLAYOUT`), makes it one to draw on, in its
  place in the set, with its number, name and page. Each viewport keeps its scale, and a rooms or levels schedule comes too.
  Undo brings the old sheet back. A sheet whose size is not in the page gallery, or that holds another schedule, says why it
  cannot change yet. Older sheets are never changed on their own.

## Draw on a sheet

**+ Page**, **Drawing sheet**, in the Presentation panel, opens a new sheet: the paper, its frame and title block, and a row
of tools above it. It works as a layout in AutoCAD does.

- **Line, Polyline, Rectangle, Circle, Arrow** (`L`, `PL`, `REC`, `C`): click the points. Type a length and press Enter for an
  exact one, in millimetres of paper, or inches in a feet project. Enter ends a line, Enter again takes the same tool, Esc
  leaves it. The line at the foot of the window says what to do next.
- **Text** (`T`): click, then type on the paper.
- **Text frame** (`TF`): click two corners, then type. Enter starts a paragraph; a click outside keeps it. See
  [Type and styles](#type-and-styles).
- **Filling a sheet:** press a view in the list and it takes the whole page; press another and they share it. Drop one where you want it and the others
  make room. Move or size one yourself and the sheet is yours: nothing is laid out again.
- **Titles:** each view has its number, name and scale under it. Change the number in Properties. The sheet is named after its views until you type a name.
- **Viewport** (`MV`): click two corners, then choose the view. It gets a scale that fits. Double-click it to pan and zoom
  inside it, and double-click the paper to go back. Pulling its corner shows
  more of the drawing and keeps the scale.
- **Its scale:** choose a view and its **Scale** and **Lock** are in the bottom bar, and at the top of Properties. The list is in your project's units,
  1/8" = 1'-0" or 1:100, with the other kind after. **Type a scale** takes any: 1:300, or 1" = 25'. Inside a view, the wheel takes the next one.
- **Views**, a tab of the Presentation panel: every plan, elevation, section and saved 3D view. Drag one onto the sheet, or press it for the
  first free place. A 3D view is a picture and has no scale. **Save this view** adds the one on the screen.
- **Update all views** (`UPDATEVIEWS`): the views follow the model by themselves; this fits them again when the design has grown out of
  its frame. A view you scaled, moved or locked keeps what you gave it. With some chosen on the sheet, only those.
- **Dimension** (`DIM`): click two points, then where the line goes. On the paper it gives the length on paper; over a viewport
  that shows a plan or an elevation, the building's own length. It follows the viewport's scale. It does not follow a wall that
  is moved later: draw it again.
- **More** has the ellipse, polygon, star, image, legend, north arrow, scale bar, schedules, page size, the title block's words,
  and the exports.
- **Changing things:** click one, then drag it or its corners. A box dragged to the right takes what is inside it; to the left,
  what it touches. Delete removes. Everything is on the project's layers.
- **Moving about:** the wheel zooms, the middle button or two fingers pan, **Fit** shows the whole sheet.
- Snap catches the ends and middles of what is on the paper; Ortho keeps lines straight (F3, F8).
- Print, Print set and Present show the sheet as it is on screen.

## Layers in one view

The layers are the project's own, shared by the model and every sheet. Turned off in **Layers**, a layer is gone everywhere; with its
**Plot** off, it shows while you work and is left out of print. To hide one in a single view:

- Click the view on the sheet. **Layers in this view**, in Properties, has an eye for each layer. Press one to hide it there, on screen and
  in print. The model and the other views stay as they are. The map underneath and open data have an eye too.
- With several views selected, a press changes all of them. **Copy to** gives the same layers to views on any sheet.
- **Save as** keeps them under a name, `Client plan` say. Choose it under **Use** in any other view. Save again under the same name, and
  every view that uses it changes.
- "Off in the model" means the layer is off in the whole project: turn it on in **Layers** first.
- On a phone, press **Properties** in the corner of the sheet.

## Mark up a sheet

1. On a sheet, press **Markup** in the row of tools. A second row opens: **Cloud**, **Cloud by points**, **Callout**, **Highlight**, **Pen**, **Note**, **Punch item**, **Stamp**, **Count**, **Length**, **Area**, **Cloud and words**, **Shapes** and **Tools**.
2. Draw it. The new markup is selected, so type its comment in **Properties** at once.
3. Press **Comments**, the last button of the row, for every markup of the set, sheet by sheet.

- **Length** and **Area** inside a view read the model at that view's scale, and stay on what they measured when the view is panned or
  rescaled. On bare paper they read the paper. A view that looks at an angle cannot be measured.
- **Count**: click each thing, then Enter. **Count more** adds to the same count later.
- Enter or a double-click ends a cloud by points, a length, an area or a count; U takes a point back.
- **Punch item:** click where it is and type what has to be done. It gets a number, and a pin: red is to do, orange is completed, green is
  accepted. To put another markup on the punch list, tick **On the punch list** in its **Properties**.
- **For** and **Due**, under any markup's comment, say who it is for and by when. Names come from your contacts in **Workflow**, or type a new
  one. In **Comments**, show one person's, the late ones or only the punch items, and sort them by person, day or number.
- In **Comments**, press one to go to it, answer it, or set its status: Open, Accepted, Rejected or Completed. Give **Your name**
  once; it signs what you add from then on.
- Clear **In Present, print and exports** to print the set clean. **Show them on the sheets** hides them while you draw.
- **Export the list** saves the comments as a table (CSV).
- They are on a layer named Markup. **Export as issues** saves them as BCF, for other BIM programs.

- **Shapes** has a line, an arrow, an arc, a rectangle, an ellipse and a polygon. **Cloud and words** is a cloud and its callout in one: drag the cloud, then click where the words go.
- **Subject**, in **Properties**, says what a markup is about. The list can be sorted by it. **Line style** and **Fill** are further down, under how it looks.

### The markups as a table

- In **Comments**, press **As a table**, or right-click empty paper. Every markup of the set stands in a table under the sheet. Drag its top edge to make it higher.
- Press a column's name to sort. The small arrow beside it filters, moves or hides the column. **Group by** adds up each group: how many, lengths, areas, counts and your own numbers.
- Click a row to go to that markup. Click again in the row to change what you clicked: the comment, the status, who it is for, the day, the subject. Enter goes down, Tab goes to the next.
- Tick several rows, or use Ctrl or Shift, and a change in one changes all of them, on every sheet. Ctrl+Z takes it back in one step.
- While the table is filtered, the other markups are faint on the sheet. They still print.
- **Room** is read from the model, from the plan the markup is on.
- **Columns** adds columns of your own, such as a cost or a trade. **Statuses** adds statuses of your own; each counts as Open, Completed, Accepted or Rejected. Both are saved with the project.
- **Export** writes the table as you see it, for a spreadsheet.

### Measures and a legend

- In the Markup row press **Measures**: **Perimeter**, **Volume** (an area, then how deep it is), **Angle**, **Radius**, and **Cut out of an area**, for a shaft or a stair. Inside a view they measure the model.
- **Room area**: click in a room on a plan. Its outline, its name and its area come from the model.
- **Legend of the markups**, in the same menu or with a right click on empty paper, puts a table on the sheet: each kind of markup, how many, and how much. It follows the markups. In Properties choose what it counts, and this sheet or the whole set. Choose some markups first and right-click, **Legend of these**, for a legend of those.
- **Legend** under a set in **Tools** makes one of what that set draws.
- **Punch list on the sheet** puts the list there, for the whole set or the sheet, with only what is still to do if you like.

### Issue the set, and what changed since

- In **Present**, under **Setup**, open **Issues of the set** and press **Issue the set**. You get the PDF, and the project keeps it.
- Later, **What changed since** says for each sheet: no change, how many changes, new, or no longer there. Press a sheet to open it.
- **Cloud the changes** draws a cloud round each one and adds a revision for them. One undo takes them off.
- **Forget** takes an issue's PDF out of the project, which makes the project file smaller.
- Were you sent a newer PDF of drawings that are sheets here? **Newer PDF set** puts each page on the sheet of its number, adds the new ones, and tells you which are missing. It says what it will do first. What you drew stays.

### Marks that lead to their sheet

- **Detail mark**, in the row of drawing tools: click where it goes and pick the view, or the sheet. Its numbers follow when the view or the sheet is given another. In Properties choose detail, section or elevation, and which way it looks.
- In Present and in the PDF, press a mark to go to its sheet. Words that name a sheet, such as "see 3/A-501", lead there too.

### Tools kept ready

- Press **Tools**, in the Markup row or beside the sheet. Press a tool, then draw or click on the sheet. Esc puts it down.
- To keep one of your own, right-click a markup (or hold a finger on it) and choose **Add to my tools**. *Draw another like it* keeps how it looks; *an exact copy* puts the same thing down again.
- The first nine of **My tools** have the keys 1 to 9. They stay in this browser. **This project** goes with the project file, to everybody who opens it.
- **Export** and **Import** move a set to another computer or a colleague as a file.
- There are three sets to start from: **Review**, **Punch list by trade** and **Symbols**. Press **More** beside a tool to take it into your own.

### The right-click menu, and copying

- Right-click anything on a sheet to set a markup's status, copy, bring to front, lock or delete it. On a phone or tablet, hold a finger on it.
- Ctrl+C and Ctrl+V copy, on one sheet or from one to another. **Paste in the same place** is Ctrl+Shift+V. **Paste on every other sheet** puts it on all of them at once; Ctrl+Z takes them all off.
- **Lock where it is** keeps something from being moved or deleted. It can still be answered.

### Markups for people who use Bluebeam or Acrobat

- Export the sheets as a PDF as always. Each markup in it is a comment of its own kind (cloud, callout, highlight, length and so on), with its words,
  who made it and when, its answers and its status. It can still be moved, answered and changed there.
- The markups are on a layer, which can be turned off in the other program. A punch number, a name and a due day have no place of their own in a PDF, so they are the last line of the comment.
- When such a PDF comes back, bring it in from **Comments**: see below.
- **PDF summary**, under the list in **Comments**, makes pages with a picture of each markup. It follows the list: filter it or sort it by person first to get that person's.
  **Summary and sheets** puts the sheets after it, and a picture clicked goes to its place.

### A marked-up PDF that comes back

In **Comments**, press **Bring in a marked-up PDF** and choose the file, or several. It can be marked up in this app, Bluebeam, Acrobat or another program. You are
told what came back, from whom and for which sheets. New markups go onto their sheets, and answers go under what they answer. **Ctrl+Z** takes them off.

- Something of yours that was moved, reworded or taken off in the PDF is not changed for you. The list at the top of Comments shows each one: **Take theirs** or **Keep ours**.
- **Previous** and **Next** step through what is new.
- The same file a second time brings nothing twice, and a markup you deleted stays away.
- If the PDF was flattened, its markups are part of the page and cannot be read: ask for the file as it was before.

## PDF pages

- **Bring one in:** press **+ Page**, then **Pages of a PDF...**. Each page becomes a sheet of its own size. To put one page on a sheet
  you already have, press **More**, then **A page of a PDF...**.
- **See what changed:** click the page, press **Newer version...** in **Properties** and choose the new file. Grey is the same, red is
  gone, blue is new. Clear **Show what changed** to see the new page alone. If the two do not line up, move the old one across or down.
- **Find words:** type in **Find in the sheets**, in the Presentation panel, and press a result to go to it. A scan is a picture, so press
  **Read the scans** first. It is read on your device, in English.
- **Its scale:** click the page and choose a **Scale** in **Properties**, or press **Scale from two points...**, click two points and type
  the distance between them. Lengths and areas drawn on the page then read at that scale.
- **Somebody else's markups:** when a PDF has notes, clouds, highlights or pen marks on it, you are asked whether to make them yours to
  change. Other marks stay in the page as they look, with their words on a note beside them.
- **Your work from the Markup tab:** a project that has some asks once whether to bring it onto your sheets. It is also under **+ Page**,
  as **Work from the Markup tab**. That tab is gone: marking up is done on the sheets. The PDFs themselves stay in the project, and **Save the PDF**
  in that question, or **Export set**, gives them to you as files. Work you never saved there is looked for in this browser and offered too.
- **Export PDF**, in the panel's menu (the three dots), makes one file of the whole set, with lines and words that can be searched. For one sheet, open it and use **Export PDF** under
  **More**. Your markups go in as comments other PDF programs list. Boards that are not sheets go in as pictures.

## Title blocks

- **Change what it says:** click the title block, and what you can change turns blue. Click a blue value, type, press Enter. Tab goes to
  the next. A double click does both. As in Revit, the sheet's own values, such as its number, change on that sheet only; the project's,
  such as the client, change on every sheet. The line under the box says which. What the app counts, such as 2 of 12, is not typed.
- **Put another on this sheet:** choose it under **Type** in Properties. What was filled in stays.
- **Change its design:** select it and press **Edit title block** in Properties. It opens where it stands, large, with the rest of the
  sheet pale. Use the line, shape, text and **Picture** tools, for a logo say; move, delete and restyle what is there. **Done**, or Esc,
  goes back, and every sheet with that title block has the change. **Only this sheet** makes a copy for the one you are on.
- **Add field** puts one in: from the project, from the sheet, or a new one of your own, for every sheet or for each sheet. In a text,
  a field is written by its name in brackets: `Status: [Status]`. Rename or delete yours in Properties while you edit.
- **Choose another:** **Title blocks**, in the Presentation panel under **Setup**, has the ones in this project, the ones in your library and five to
  start from. Drag one onto the sheet, or press it to give it to this sheet or to all of them. What was filled in stays. New sheets get
  the one last given to all. They are also in **Page size and title block**.
- **Save to the library** keeps one for your other projects, on this computer. Its own fields come with it, without what was typed.
- **Your office's own:** **From a file**, under **Title blocks**, opens a DWG, a DXF, a PDF or a picture. A DWG or DXF comes in as lines
  and words you can edit, with a field for every attribute and for labels such as `DRAWN BY:`. A PDF page or a picture comes in as a
  picture, with fields over the labels a PDF names; put in the rest with **Add field**. When a file has several layouts or blocks, a menu
  asks which. One as large as the page lies under the drawings, and the sheet offers to become its size. The file stays on this computer.
- Title blocks on older sheets look as they did until you edit them. A Revit title block family (`.rfa`) cannot be opened: in Revit, export
  a sheet as a DWG and open that.

## Revisions

- **Put the table in:** select the title block, press **Edit title block**, then **Revisions**. Drag it into place and press **Done**.
- **Add one:** click the title block, then the first empty row of the table, and type what changed. It gets today's date and the next
  number. If the project has others, a menu offers those too.
- **Change it:** click its words, its date or who made it. The box says how many sheets it changes.
- **Its number** has a menu: take it off this sheet, put it on every sheet, delete it, number them on each sheet or through the project,
  numbers or letters.
- **On a cloud:** select a revision cloud and choose the revision in Properties. Its number shows beside the cloud, and the sheet has it.
- When they do not all fit, the oldest are left out: make the table higher in **Edit title block**. **Revision** and **Revision date**
  are fields too, for the last one on the sheet.

## Parent pages

What should be on every sheet goes on a parent page: a line, a logo, the page number.

- **Make one:** in the Presentation panel, under **Setup**, open **Parent pages** and press **New parent page**. Draw on it as on a sheet. **Put it on every sheet**, in Properties, gives it to all of them and to new ones. **Done** goes back.
- **On one sheet:** with nothing selected, pick its **Parent page** in Properties.
- **Change something of it on one sheet:** double-click it and choose **Change it on this sheet only**. **Put back**, in Properties, undoes that at any time.
- **Page number:** **Add the page number** on a parent page, or **More**, **Page number** on a sheet. Under **Page number** in Properties a sheet can start anew, in numbers, roman numerals or letters.

## Margins, guides and bleed

With nothing selected, Properties has them all. None of the lines print, and the drawing tools catch them.

- **Margins and columns:** type them. A sheet has its parent page's until you change them.
- **Guides:** turn on **Rulers** and drag a guide from one. Drag it to move it; drop it back on the ruler to remove it. **Locked** keeps them where they are.
- **Bleed:** how far a picture runs past the edge, for the whole set, with **Crop marks**. The printed paper is that much larger.

## Text through several frames

- **Go on in another frame:** select a text frame. A red **+** at its right side means there is more text. Press it, then draw a frame or press another text, on this sheet or another one. Esc puts the text down.
- Type in any of the frames: it is one text. The small arrows at their sides go to the frame before and after. **Unlink** is in Properties.
- **Text around a picture:** select the picture or shape, and under **Text wrap** choose round its box, round its shape, or no text beside it, and how far off.

## Type and styles

The panel at the right has two tabs beside a sheet: **Properties** and **Styles**.

- **Properties** of a text: its style, font, size, bold, italic, underline, capitals, alignment with **Justify**, line and letter
  spacing, first line, and the space before and after a paragraph. Under **Text frame**, one to six columns and the gap between them.
- **A paragraph style** is a set of these under a name: Title, Heading, Subheading, Body and Caption to begin with. Select a text and
  press one in **Styles**. While you type, it goes to the paragraph the cursor is in. With nothing selected, it is for the next text.
- **A character style**, Strong or Emphasis, is for some words. Double-click the text, choose the words, then press it. Press it
  again to take it off. `Ctrl+B` and `Ctrl+I` do the same while you type.
- **Edit** beside a style changes it on every page of the set. **Match the selected text** makes the style what that text is.
  **New from the selected text** makes one of your own. **Delete** leaves the text that had it looking the same.
- A setting changed on one text is marked with a dot and stays when its style changes. **Clear changes** takes it off.
- **Text that does not fit** its frame is counted in Properties, and a red mark stands at the frame's corner. The mark does not print.
- **Fonts:** pick one or type the name of any font on your computer. In Chrome and Edge, **Fonts on this computer** lists them. The
  font is not kept in the project: on a computer that does not have it, a similar one is used and lines can break in other places.

## Present the design

**Present design** (in the Presentation panel's menu, under **Building** in Properties, or type `PRESENTDESIGN`) makes the
sheets of a development application from the model and shows them full screen. It works on masses and on a building.

- **Six sheets:** DA-01 the context plan, sun and wind; DA-02 the key numbers and the areas by usage; DA-03 the shadows
  at three times and the design coloured by usage; DA-04 the storeys and their areas; DA-05 the four elevations with the
  zoning section and plan; DA-06 two views from the street.
- **The sheets follow the model.** Change the design and their numbers and pictures change with it. Press **Present
  design** again to update the sun results too.
- **Still missing**, in the Presentation tab, lists what the sheets wait for, such as climate data, and which sheets need
  it. Each has the button that gets it, where there is one.
- **The shadow study** is drawn at 9:00, 12:00 and 15:00 on the project's sun date. Change the day and the times in the
  Presentation tab. The ground is drawn level.
- **The two street views** are perspectives, not to scale. Use one of your saved views in place of either in the figure's options.
- **Floor area:** the sheets show the floor area zoning counts, with the built area beside it. A number over the zoning limit is marked.
- **Your own changes stay.** A sheet you arranged keeps its arrangement. Only a sheet with no figure on it is filled:
  **Report**, **Fill the empty sheets** does that alone.
- One **Undo** takes a new report away.

## Design options

Try more than one design on the same site. The option on screen is named at the top, beside the design's numbers; press it for
the menu. On a phone it is in the path's button.

- **New option** copies the design on screen, or starts from an empty site. The one you leave is kept.
- **Open another option** by its name. What is on screen is kept first, as a version in the History, so nothing is asked or lost.
- **One site for all.** The location, the property line, the neighbours, the terrain and the zoning limits are shared: change one
  in any option and it is changed in all. So are the saved views, the sheets and the title block.
- **Compare options** (or type `OPTIONS`) shows them side by side, at one scale: floor area, FAR, homes, storeys, height, coverage
  and the sun on the roofs. A number over a limit says so. **Open** puts one on screen.
- **The options compared** is also a figure for a board, under **The design**. The report's other sheets follow the option on screen.
- **Rename** and **Delete** act on the option on screen. Undo brings a deleted one back, and its versions stay in the History.
- **Undo** just after opening an option goes back to the one you came from.
- An option is a branch in the project's **History**, where two can also be merged. The pro forma and the contacts are the project's,
  one for all options.

## Arranging a board

A board's **Edit**, on its bar, arranges its figures, as a sheet's viewports are arranged:
- Drag a figure by its handle or its body; size it by its corner. **Snap**, **Grid** and **Ortho**
  are the drawing's own (F3, F9, F8) and govern it: Snap catches an edge on another figure's or the
  board's, Grid puts the edges on the board's 12 columns and on rows of the same step, Ortho keeps a
  drag straight across or straight down.
- The arrow keys move the figure in focus; Shift and the arrow keys size it; Delete removes it.
- A figure's menu (its button, or a right-click): **Options** (its title; the chart, its numbers as a
  table, or both; UTCI's condition), **Fit the height to its content**, **Duplicate**, earlier or
  later in reading order, **Remove**.
- **Add a figure** lists every analysis the project has, from any board, each with its preview; it
  goes below the others at its own width.
- **Reset** gives one of the three boards its own figures in their own places again.

Each change is one undo step and is kept with the project. A board not yet arranged keeps its own
layout. Once it is arranged, figures of its own that come later, with new data, wait below the others
until placed. Present, Print set and the thumbnail show a board as arranged. On a phone its figures
are in reading order, and each one's menu moves it earlier or later.

**+ Board**, then **New board**, makes a board of your own: name it in Edit, then add any analysis to
it. A board's menu in Presentation duplicates it as a new board, and deletes a board of your own
(Ctrl+Z brings it back).

## Designing a board

A board is paper space, as an AutoCAD layout is, and what you draw on it is on the project's own layers: the
same layers as the model, in the same Layers tab and Layer Properties Manager.
- **Draw**, on the board's Edit bar: a rectangle, an ellipse, a line, an arrow, a polygon, a star, text, an
  image, or a map frame with its legend, north arrow and scale bar. It goes on the current layer.
- **Selecting:** click an object; Shift or Ctrl adds. Its properties are in the **Properties** panel, and its
  row is under its layer in **Layers**, where a click selects it too. Locked and frozen layers' objects are not
  picked; a layer that is off hides them; a layer set not to plot leaves them off paper.
- **What is drawn over what:** the Layers list, read from the bottom up: a layer higher in the list is drawn
  over those below. Move a layer with the **Up** and **Down** buttons, or drop it on the top or bottom of
  another layer's row (on its middle, it becomes a sub-layer). Within a layer, **Draw order** in Properties:
  To front, Forward, Backward, To back (Ctrl+Shift+], Ctrl+], Ctrl+[, Ctrl+Shift+[).
- **Transparency and blend modes:** **Blend** is a layer property beside Transparency in the Layer Properties
  Manager: the sixteen modes (Multiply, Screen, Overlay and the rest). An object takes its layer's, ByLayer,
  unless it has its own in Properties. They are drawn in the **Presentation** appearance (Pres in the status
  bar) and in Present; the Technical appearance draws every object plain.
- **Masks:** an object set as a mask (Alpha, Vector or Luminance) clips the objects of its own layer drawn
  above it, up to that layer's next mask.
- **Arranging:** Properties' **Arrange** aligns the selection (one object aligns to the page), distributes three
  or more with equal gaps between the outermost two, or tidies them to their most common gap. While you drag,
  **Snap** (F3) catches other objects' edges, centres and equal gaps.
- **Stacks:** a layer's objects on a board can be a **Stack**: a row, a column or rows that wrap, with a gap (or
  Auto), padding and alignment. Each object is Fixed, fills the width or the height, or is out of the stack.
  Drag an object to another place in its stack. On a phone a row is shown as a column.
- **Page:** the first drawing on a board makes it a page, as a Figma frame or a Canva design has a size: the
  smallest standard page that holds what is on it (ISO A, or ANSI in an imperial project). **Page** changes it:
  a size from the standards (ISO A0 to A4, ANSI A to E, Architectural A to E1), landscape or portrait, with an ISO 5457 frame and ISO 7200 title block or a US title strip. A board with a page is that
  page on screen, in Present and on paper, printed at its own size. The title block takes the project's fields
  (Project, Client, Drawn by, Checked by); its number and date of issue are its own, in Properties. **No page**
  lets the board flow again; it then prints in A3 strips, which may cut a figure in two.
- **Map frames:** a plan, an elevation or a saved view at a scale, panned; **Fit** shows it whole. The site's
  shown data layers and the basemap are drawn in it, and its corner credits their sources, always. The legend
  lists the shown data and result layers; the north arrow points to the site's true north (or plan north),
  plus an offset you type for magnetic declination; the scale bar picks a round length for the frame.
- **Images** are kept once in the browser and travel inside the project file (4 MB each at most).

## Live text on a board

Text on a board can follow the project, so a board says what the model says.

- **Field**, in Draw: a value of the project put into a text. Pick it from the menu: the project's name, the
  client, who drew and checked it, today's date, the board's name and number, the gross floor area, the room area,
  the site area, the floor area the zoning allows, the cut and fill volumes. In the text it is written `{{key}}`,
  for example `Site area: {{site.area}}`; `{{site.area|2}}` gives two decimals. With a text selected the field goes
  at its end; with none, a new text is made.
- **Number**, in Draw: one number with its unit, in large type, for a figure that stands alone: the gross floor
  area, a level's gross area, the site area, cut or fill. Its decimals are in Properties.
- **It is drawn from the project** each time the board is, on screen, in Present and on paper. The value is never
  kept in the file, only what it is bound to.
- **Override:** in Properties, the **Shows** row holds what the text shows. Type other words there and the text
  keeps them, marked with a blue corner tick. **Reset** goes back to the source. If the source changes after you
  typed, Properties says so: Reset takes the new value, **Keep** keeps yours. Making a live text bold, larger or
  another colour is not an override.
- **Unlink** leaves what the text shows as plain text; it no longer follows the project.
- **Marks**, in Edit only and never printed: an amber dot where the source has nothing to show yet or is out of
  date (cut and fill after a pad has changed: **Run again** in Properties grades again; a board never reruns an
  analysis by itself), a red square where the source was removed or a key is not a field. A deleted level says
  which level it was; nothing is bound to another by guess. On paper such a value is a dash, and Print says which
  live objects are not up to date.
- A key that is not a field stays as typed. The project's unit (m, cm, mm, feet, feet and inches) and its
  decimals are kept with the project.
- **Layouts:** every drawing sheet and board is a layout, a page of the set, in the Presentation panel at the left, numbered
  in one series (A101, A102 ...). **+ Page**, in that panel, makes a drawing sheet, a blank board, or a site analysis
  board. Double-click a page's name to change it; **Number**, in a board's right-click menu, changes its number. A
  number used twice is said in the panel. There is no row of sheet tabs at the foot of the window. The full screen
  (**Pin all tools**) can have one: View, **User Interface**, **Page and Sheet Tabs**.
- **Snap, Grid and Ortho** are the status bar's, one set for the model, sheets and boards (F3, F9, F8). On a sheet
  they apply when a viewport is moved or sized: Grid keeps whole millimetres, Ortho a straight move, Snap catches the
  paper's and the other viewports' edges and middles. **Technical style** and **Presentation style**, beside them,
  set how the drawing looks; Present, in the Presentation panel, is the slideshow.
- **Schedule**, in Draw: a table of the model, **Rooms** or **Areas by level**, with a total row. In Properties:
  its title, the column it is sorted by, and Descending. It changes as the model does.
- **Indicator**, in Draw: one card taken out of a site board's indicators (climate, zoning, access, people), placed
  alone. The site board must be worked out first, in Site analysis.
- **Result chart**, in Draw: one result layer's chart and what it measured; for Sun hours, how much of the ground
  gets how many hours of sun. Two numbers join **Number** with it: the share of the ground with 6 hours of sun or
  more, and the roofs' solar yield in a year.
- A result that the model has moved on from is marked (the amber dot), and **Run again** in Properties runs that
  analysis again; a board never does so by itself. A removed layer says which one it was.

**New Sheet** chooses its page from the same gallery. Every change is one undo step and is kept with the project.

## Exporting

| Format | Command |
|---|---|
| PDF | `EXPORTPDF` |
| PNG image | `EXPORTPNG` |
| DXF (for AutoCAD and others) | `EXPORTDXF` |
| SVG | `EXPORTSVG` |
| GeoJSON | `GEOEXPORT` |
| CityJSON 2.0 | `CITYJSONOUT` |
| IFC4 (for Revit, ArchiCAD and other BIM programs) | `IFCOUT` |
| the project file (.json) | `SAVE` |

The PDF and the PNG are what the view shows, on a white A3 page. In plan they are a drawing to scale (1:100, 1:200, 1:500 and so on, the
largest that fits), with the project's name, the scale, the date and north; the PDF carries the scale, so PDF readers that
measure read true lengths. In 3D they are the view as you see it, with no scale. **Save image** still saves the screen as it is.

### IFC files

`IFCOUT` (All tools, Export, IFC) writes the model as an IFC4 file through IfcOpenShell, which loads the first time
it is used (about ten seconds; a later save takes a moment). Levels become storeys. Straight walls, floors, doors and
windows (each cutting its wall) and columns are written as IFC's own elements; everything else is written with its
shape and its IFC class, so nothing is left out. Each element carries a `BIM_Personal` property set with its layer.

An element that came from an IFC file keeps its GlobalId when it is saved again. An imported wall or floor can be
turned into one of the app's own: select it, and in Properties, IFC, choose **Make editable**. It is rebuilt where it
stood, with the same name, layer and GlobalId, and can then be edited like any wall or floor; one undo puts the
imported element back. Properties says when an element cannot be made editable, and why: a wall an opening cuts (the
cut is not rebuilt yet), a wall whose plan is not a rectangle, or a shape that is not a straight upward extrusion.

IfcOpenShell is licensed under the LGPL and contains GPL code; it ships as its own unchanged files, run in a separate
worker, and the app opens, edits and saves without it.

## Importing

| Format | Command |
|---|---|
| DXF, DWG, IFC, STEP, IGES, glTF, OBJ, STL | `IMPORTCAD` |
| Revit (.rvt, .rfa) | `IMPORTCAD`: what the file says, and the way to an IFC (below) |
| IFC as a linked model | `LINKIFC` |
| GeoJSON, KML | `GEOIMPORT` |
| CityJSON | `CITYJSONIN` (or `IMPORTCAD` with a `.city.json` file) |
| SketchUp (.skp) | `SKPIN` (or `IMPORTCAD` with a `.skp` file) |
| survey points | `SURVEY` |
| a project file | `OPEN` |

### A link others can open to look

Send someone the design with nothing to install and no account. In the **Present** step press **Send a link to look** (also in **Menu**, **Share**, or `LOOKLINK`).

- **Copy the link** and paste it in a message. On a phone, **Send** opens the phone's own sharing.
- **Save as a page** gives one file to send instead. It opens in any browser, offline too. Use it when the window says that the link is long.
- **See it** shows what the other person will see.

They can turn the design, come nearer, look from above and press a part for its name. They cannot change it.

The design is inside the link itself. No server keeps it, so anyone who has the link can see it, it cannot be taken back, and a later change needs a new link. The place, the costs
and your notes are not in it. **Show the buildings around it** is off at first, as they can show where the design is.

### Revit files

The building in a Revit file (.rvt) is in a format that only Revit can fully read, so it does not open here directly. Drop the file on the app, or choose it in Import. A window shows
what the file says about itself: the Revit release, the project, and the picture saved in it. Then:

1. In Revit: **File**, **Export**, **IFC**. Any of its IFC2x3 or IFC4 setups will do.
2. In the window, press **Choose the IFC file**.

The file is read on your computer and is not sent anywhere. No Revit? Ask whoever sent the file for an IFC export.

### SketchUp files

`SKPIN` (also `IMPORTSKP` or `SKETCHUP`) opens a `.skp` file from any SketchUp, including SketchUp
2021 and later. The file is read by openskp's reader (MIT), which is built into the page, so nothing
is uploaded. The model comes in where it was drawn, in metres:

- **Faces.** Each group or component, in each of its materials, is one locked solid. Faces drawn
  loose in the model are one solid per material, for example "Concrete faces". A face is brought
  in once, even when its back is painted a colour of its own.
- **Tags.** The file has a layer of its own, named after the file. Each tag is a sub-layer of it,
  for example "site_kit - Walls", in the tag's colour. A tag that was off in SketchUp is off here.
  Untagged faces go on the file's layer. Opening the same file again uses the same layers.
- **Materials.** Each solid takes its material's colour. A textured material takes the colour
  SketchUp keeps with the texture (the image's average, which SketchUp's Shaded style shows). The
  texture's file is named in Properties. An unpainted face is SketchUp's white.
- **Glass.** A see-through material goes on a sub-layer of its tag at the material's transparency,
  for example "site_kit - Windows - 65% see-through". This app keeps transparency on layers.
- **Components.** Each component that has a name is kept in **Library** → **Blocks** as a block
  from SketchUp, with what is inside it. It is kept in its own frame, and its insertion point is
  the block's base point. Groups, and components left with SketchUp's own name (Component#1), stay
  in the model only. Opening the same file again replaces its blocks.
- **Properties** → **SketchUp** shows where a selected object came from: the file and the SketchUp
  that saved it, its component or group (and what it is inside), its tag, and its material.
- **Undo.** The whole file is one undo step. The blocks stay in the library, which is kept apart
  from any project.

The library's **Import** also takes a `.skp` file. It keeps the file's components as
blocks and places nothing.

Limits: 250,000 triangles a file; a block of up to 6,000 triangles, and as many blocks as fit in
the library's storage. Each limit says when it is reached. A file the reader cannot read is
refused, with the reader's reason. Some very old files (SketchUp 3) are among these.

## Versions and history

The project keeps its own history, element by element. It works like git, at the grain of a
building element.

**Commit.** Properties → **Project** → **History** (or `HISTORY`) lists what has changed since the
last version. Each element that was added, removed or changed is listed. A changed element is
listed field by field, for example "moved by 1, 0, 2", "name: "Site" → "North Lot"", or "Level 1
added". Type a message and press **Enter** or **Commit** to keep the model as a version. `COMMIT`
puts the cursor in the message.

**What a version stores.** Every object is an element, by its id. So are the project's other
parts: levels, grids, layers, types, sheets, the title block, buildings, the site,
classifications and saved views. Each element is stored once, by a hash of its content. A version
therefore adds only the elements that changed, and identical content is kept once.

**Looking back.**
- **Changes**, on a version, opens what that version changed.
- **Restore** brings the model back as it was at that version. It is an edit like any other: Undo
  takes it back. The history itself is never rewritten. Commit afterwards to keep the restored
  model as the latest version.
- **Discard Changes** goes back to the latest version.

An element's own Properties show its **History**: the versions that added, changed or removed it,
and what changed each time.

The history is saved with the project, in the browser and in the `.acad3d.json` project file.

### Design options: branches

A **branch** is a name at a version: one design option. Every project starts on **main**.

- **New branch.** In History, type a name in *New branch* and press **Enter** or **New Branch**
  (or `BRANCH`). The branch starts at the latest version and you are put on it. Changes not yet
  committed come along. A name is letters, numbers, spaces, dots and dashes, up to 40.
- **Switch.** Pick a branch in the **Branch** list. The model becomes that branch's latest version,
  and Undo takes the switch back. Commit or discard your changes first, so nothing is lost.
- **Commit** moves only the branch you are on. The version list shows that branch's line: its own
  versions and the ones it shares, with each branch's name on its latest version.
- **Compare** (or `COMPAREBRANCHES`) puts each branch's numbers side by side: objects, walls and
  their length, doors and windows, rooms and their area, gross area, levels, cut and fill. Rows
  that differ are in bold. The branch you are on is counted as the model is now, committed or not.
- **Delete** removes the branch picked in the list beside Merge In. It asks once first; the branch
  you are on cannot be deleted.

### Merging

**Merge In** (or `MERGE`) brings the picked branch's work into the one you are on. The app finds
the version both branches share and compares each element three ways: as it was there, as it is
here, and as it is on the other branch.

- If this branch has nothing new, it simply moves up to the other branch.
- If this branch already has everything, nothing happens.
- Otherwise each element that only one side changed is taken from that side. Where both sides
  changed the same element in different fields (one moved a column, the other renamed it), the
  fields are put together.
- A **conflict** is the same field changed both ways, or an element deleted on one side and
  changed on the other. Conflicts are listed in History with the two sides next to each other.
  Choose **Keep** (this branch's) or **Take** (the other's) for each, then **Finish Merge**.
  **Cancel** leaves the model as it was.

A finished merge is a version with two parents, so the next merge between the same branches starts
from it. Branches are saved with the project; a project from before V151 opens with its history
on main. On a phone or a tablet, `HISTORY`, `BRANCH`, `MERGE` and `COMPAREBRANCHES` open the
Properties sheet at History.
