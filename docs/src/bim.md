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
