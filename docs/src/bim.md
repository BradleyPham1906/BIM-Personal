---
title: Building model
order: 3
---
# Building model

## Levels and grids

- `LEVEL` adds a level.
- `GRIDLINE` draws a grid line, with its bubble.

The active level is in the status bar and in **Properties > View**.

## Walls, openings, floors and roofs

| To place | Command |
|---|---|
| walls (A for arc segments) | `WALL` (`JOINWALLS` joins two at a corner, `JOIN` two in line) |
| doors and windows, in a wall | `DOOR`, `WINDOW` |
| a floor or a ceiling | `FLOOR`, `CEILING` |
| a roof: shed, hipped or gabled, over any footprint | `ROOF` |
| a stair | `STAIR` |
| a column | `COLUMN` |
| a model from the library | `COMPONENT` (or drag it from Assets) |

**Types.** Walls, floors and roofs carry a type with its layers and thickness. **Edit Type** in
Properties changes the type, and with it every instance.

## Rooms and areas

- **Rooms:**
  - `ROOM` places a room in the space you click.
  - `ROOMTAG` and `TAGALLROOMS` tag them.
  - `ROOMCOLOR` fills rooms by department or occupancy.
- **Area plans:** `AREAPLAN` shows or hides the gross area inside the exterior walls on a level.
- **Program**, the first tab at the top, is the table of the rooms: what is asked for beside what is in the model.
  - Type a name, an area and how many on the last row, then Enter. Rows copied from a spreadsheet can be pasted there.
  - **Make** draws the rooms still missing, beside the building. Drag them into place.
  - The arrow opens a row into its rooms. A typed area keeps the room's width; a typed width keeps its area.
  - **Beside the model** puts the table under the drawing. A room you choose lights its row, and **Show** finds a row's rooms.
  - Orange is under what is asked for, red is over, outside the allowed difference.
- **Areas**, beside Properties, adds the areas up by department, name, storey or use, as a ring or bars.
  - It shows net or gross area, what is not counted, the floor area ratio, or the number of rooms.
  - A room counts as net area until **Counts as**, in Properties, says otherwise.
- **Usages:** `USAGE` gives rooms, floors or masses a use (residential, office...). `USAGES`
  edits the library of uses, each with its colour, area ratios and formulas. **Analysis > Areas
  by Usage** totals them live.

## Structure

- **Members:** `COLUMN` and `BEAM`, with sections from the steel and concrete section library.
- **Foundations:** `FOOTING`, `WALLFOUNDATION`, `FOUNDATIONSLAB`. `FOOTINGSALL` puts a footing
  under every column.
- **Loads:**
  - Floor loads are set per level (**Analyze > Frame analysis**, for the active level).
  - `TRIBAREA` shows the tributary areas.
  - `LOAD` adds a load to a member.
  - `SUPPORT` sets a column's support.
- **The frame:** `ANALYZE` solves it and shows forces and deflection over the model.
  `ANALYZEOFF` hides them.

## Massing

- **Conceptual solids:** `BOX`, `CYLINDER`, `CONE`, `SPHERE`, `TORUS`, `WEDGE`, `PRISM`, `TUBE`,
  `ELLIPSOID`.
- **From a sketch:** `PAD` and `POCKET` extrude and cut.
- **Combining:** `UNION`, `SUBTRACT`, `INTERSECT`.
- Masses take usages, so the massing gives its areas as you shape it.

### The first wall

Press **Wall**, or any building tool, in a new project. The Building workspace opens with an empty building that has the project's levels, and
the tool is ready to draw. There is no file to open and no form to fill in. The building becomes part of the project once something is drawn.
Press a tool while a building is still opening and it starts when the building is there; Esc calls it off. A tool with a panel of its own,
such as **Structural Analysis**, opens it. Building runs in the web version of the app, not in the file opened from disk.

### Start from a template

Three templates draw a first design: **Homes**, **Mixed use** and **Industrial**. Pick one on **Home**, under **Start from a template**: it makes
a new project and asks for its address, name and unit. Or, in any project with nothing drawn, press **Mass** in the path; they are under **Draw a mass**.

- **Homes:** storeys of homes, as many as the lot's limits leave.
- **Mixed use:** one storey of shops at the street, homes above it.
- **Industrial:** a one-storey warehouse 9 m (29.5 ft) high, and a truck yard 41 m (135 ft) deep between it and the street. On a lot too
  short for the yard, or one it would cut in pieces, the warehouse is drawn without one, and a message says so.

One Undo takes it back, and everything in it can be changed. A template does not check that the zoning allows the use, and brings no prices.
It never replaces a design: to try another, make a new option with an empty site. Templates you saved from your own projects are on Home too.

### The storeys list

At the top of **Project** in the left panel, highest first, with each storey's floor area and its height to the inch (hold the pointer over it for the whole figure). With several buildings or masses, choose one there or in the drawing.

- **Press a storey** to open its plan with that storey alone. A mass shows as its outline, to draw rooms in. **Only this storey** shows or hides the rest;
  **Back to 3D** goes back.
- **The eye** shows another storey faintly under the plan, and points snap to it. The storey below is on from the start; the one above is dashed.
- **Plus** adds storeys on top, or basements: how many, how high. **Minus** takes the top one away and asks what to do with what is on it.
- **Type a height,** and the storeys over it move. Walls and columns that filled the storey still do.
- **The three dots,** or a right click: rename it, copy all of it up or down, take it away.

### Copy a floor up or down

Choose what to copy and press Ctrl (Cmd on a Mac) and the up or down arrow, or right-click it. Over the top storey a new one is made. A mass goes on top.

- The copies are **linked:** change one, and the others change with it, doors and windows included. Each keeps its own storey and room number.
- With Alt as well, the copy is not linked. **Make unique,** in the right-click menu or Properties, ends a link.
- **Level** in Properties moves what is chosen to another storey.

### A mass by its storeys

Press **Mass** in the path at the top, then **Draw a mass**. It puts one on the lot, inside the setbacks, with 4 storeys or as many as fit.
With a mass there already, the next one goes in the free part of the lot. **Another shape** opens the box by its sizes.

- **Storeys:** press minus or plus, hold them, or type a number, in the Mass card or under Usage in Properties. The areas, homes and height
  follow. A storey is as high as the usage's floor to floor, or 3 m without a usage.
- **On the building:** select one mass, and a small bar stands beside it: minus, its storeys, plus. Press or hold a button, or click the number and
  type. The keys `[` and `]` take one storey away or add one, on every selected mass.
- **On the drawing:** a mass takes its usage's colour and shows a line at every storey. A colour you gave it stays. Grey means no usage yet.
  With two usages or more, a key names them. **Uses on the building**, under View in Properties, turns off the paler colours of a finished building.
- **Fill to the limit** gives the mass every storey that fits, and says what stops it: the floor area ratio, the height or the storeys
  limit. It does not check setbacks that start higher up; the zoning table shows those.
- **What stands on it** moves up or down with it. With more than one mass above, it asks first.
- **A shape that is not straight up,** such as a cone, shows its storeys but takes its height only.
- **Generate massing** (Site analysis, Zoning) gives one mass for each run of equal storeys, with its usage, up to the floor area the ratio
  allows.
- One Undo takes back a press, or a run of quick presses.

### Parking on the lot

With a mass or a building on the lot, press **Mass** in the path, then **Lay out parking** (or type PARKING). It fills the open ground with rows of
spaces: paving, lines, accessible spaces, islands and the way in from the street. It keeps clear of the buildings, and draws only rows a car can reach.

- **How many.** It draws what is needed and no more: one space for each home until you change it in **Settings**. The card says how many are to spare
  or short. **All that fit** fills the lot.
- **It follows the design.** Move the building or add a storey, and it is laid out again. One Undo takes back both.
- **Settings:** spaces a home and for other floor, the size of a space, the aisle, the strip kept clear along the edges, the accessible spaces.
- **In a yard of its own:** choose a closed shape first. Without one, other closed shapes on the lot are kept clear.
- **Under a building** that starts 2.5 m or more above the lot, parking goes on underneath.
- **Take it out** removes it.

The numbers asked for are yours, not the city's. The accessible spaces follow the United States' rule (2010 ADA Standards, 208.2) unless you type a
number: elsewhere, check the local one. It is a layout to study, flat on the lot. Angled rows, grading and changes by hand are in the Civil mode.

### From a mass to a building

Select one or more masses and press **Make building** in Properties (also on the Massing & Site tab, or type
MAKEBUILDING). They become one building in BIM: a level at every floor, joined 200 mm outer walls, a 200 mm floor slab on
each level and flat roofs. A podium with a tower on it works, and so do the storeys **Generate massing** makes.

- The areas and usages stay as they were. Each level takes its mass's usage, and the mass stops counting.
- The mass is hidden, not deleted: **Use the mass again**, under Building in Properties, brings it back and takes the building out,
  so nothing is counted twice.
- Change a mass and the building is out of date. **Update the building**, under Building in Properties and in the path at the top,
  makes it again in its place. A level you gave a usage of its own keeps it.
- A building you drew on in BIM is never replaced without asking: replacing it would lose that work.
- With a building already in the project, the masses are added to it. Floors within 50 mm of a level use that level.
- One Undo takes all of it back.
- A mass with a courtyard, floors of different usages at one height, and more than 60 floors are refused, with the reason.
- Each part of the top gets a flat roof, a 200 mm slab on its walls. It is no floor area. Draw a pitched roof in BIM.

### The building's areas

With nothing selected, or an element of the building selected, Properties has a **Building** group. Give the whole building a
usage, or any level its own. Its floors then count in the areas by usage, FAR, coverage and the pro forma, and follow the
building when it is changed in BIM. GFA and NSA use the usage's ratios, as for a mass; the area measured inside the walls is
beside each level.

A selection is shared: what you select in the model is selected in BIM, and what you select in BIM is selected in the model.

## Quantities

The **Quantities** tab is Takeoff, the takeoff and estimate app, inside this one (in the web version). The model's
quantities come into it by themselves and stay linked to the model, as a schedule does:

- Walls, floors, roofs, ceilings, columns, beams, footings, doors, windows, stairs and families, by kind and size: an
  area, a length, a volume or a count.
- The building made in the BIM mode, by type ("Exterior 2×6"), with each type's count, length, areas and volume,
  measured from its IFC file.
- A change to the model reaches Takeoff a moment after you stop, its tab shown or not, once it has been opened since the
  app started. **Send quantities** sends them at once.
- A row the model no longer gives is set to 0, never removed, so the rates and notes given to it stay.
- The rows keep the project's name from their first sending: renaming the project makes no row twice.
- Steel columns and beams reach the **Steel** tab the same way.

## Checking the model

- `CHECKMODEL` lists problems.
- `CLASSIFY` manages the classification systems objects are classified by.
