# V390: draw on a sheet

The owner, 2026-12-26, with a picture of an empty sheet whose title block was cut off: "the sheet is weird, and i cant draw on it like how autocad has? if we want to copy then do it
properly". State: `TASKS.md`.

## Why

- A new sheet was a page that could hold viewports and nothing else. The drawing tools were on boards, behind Open as layout and Edit, Draw.
- The page was larger than the window, so its title block was cut off. The New Sheet window's button was below the edge of a 900-pixel screen.

## What AutoCAD does (P, Autodesk AutoCAD 2025 help, read 2026-12-26)

- A layout holds the title block, scaled viewports, notes and dimensions. One paper unit is the real distance on paper (GUID-990538B6-DDA1-4190-BCC0-BB5BA94C9879,
  GUID-93E88E2A-3BA8-40C1-8BF5-9A50B716EB34).
- A viewport is drawn by two corners. Stretching its border does not change its scale. Display Locked stops an accidental pan or zoom (GUID-2B5D404A-DCAB-4AF6-A5C1-51593B38F519,
  GUID-A576A246-5D21-45C8-8C12-F1FA2F9E373D, GUID-88080625-C6E0-4FC3-A8FD-226D10DA780D).
- A double-click in a viewport works in the model, a double-click outside goes back to the paper (GUID-EF13A95F-380E-4276-B668-C98C9719BB75). With it locked, a zoom is the whole
  layout's (GUID-F9A37755-68A8-489D-B508-253EDD88F356).
- A dimension on the layout can measure the model through a viewport (GUID-8B7E8C96-C30D-409E-881E-7942871E80DA).

The owner's earlier decisions stand (`docs/research/research-one-paper-space.md`, D1 to D8): one Layout, on the board's objects, with the viewport as an object.

## What a person sees

- **New sheet** opens the paper whole, its frame and title block on it, with a row of tools: Select, Line, Polyline, Rectangle, Circle, Arrow, Text, Dimension, Viewport, More.
- The tools work as in AutoCAD: click the points, type a length, Enter ends, Enter again repeats, Esc leaves. L, PL, REC, C, T, DIM and MV start them. Snap and Ortho are the status bar's. The
  line at the foot says what to do next.
- **Viewport**: two corners, then which view. It takes a scale that fits. Double-click it to pan and zoom inside; double-click the paper to go back. Its scale and lock are in Properties.
- **Dimension**: on the paper it is the paper's length; over a viewport in plan or elevation it is the building's.
- Drag a corner grip to change a shape. Drag a box from left to right to take what is inside, right to left to take what it touches.
- The wheel zooms, the middle button or two fingers pan, Fit shows it all.
- Print, Print set, Present, the page's picture in the panel and the exports show the same sheet.
- An older sheet fits the window. **Draw on this sheet**, on its bar, makes it one of these. Undo brings the old one back.

## Not in it

- A dimension follows its viewport's pan and scale. It does not follow a wall that is moved afterwards.
- No dimension of the building in a viewport at an angle: the length would be wrong, and the line at the foot says so.
- Older sheets with viewports are changed only when asked.
- Dragging a view from the list onto the sheet: a later step.
