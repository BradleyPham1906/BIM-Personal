---
title: Drawing
order: 2
---
# Drawing

The drafting tools work in plan, on the active level.

## Draw

| To draw | Command |
|---|---|
| a line | `LINE` |
| a polyline (with arcs) | `PLINE` |
| a rectangle | `RECTANG` |
| an arc | `ARC` |
| a circle | `CIRCLE` |
| a regular polygon | `POLYGON` |
| a point | `POINT` |
| construction lines and rays | `XLINE`, `RAY` |
| points along a curve | `DIVIDE`, `MEASURE` |
| a closed boundary from what surrounds a point | `BOUNDARY` |
| a hatch | `HATCH` (edit with `HATCHEDIT`) |

**Exact input.** While a tool is running, you can type:
- a length or an angle;
- a coordinate;
- **C** to close.

**A length, then its angle.** Type the length, press **Tab**, type the angle, press **Enter**. Tab again goes back to the length. 0 is to the right and 90 is up.
For a rectangle it is one side, Tab, the other side; the corner goes the way the pointer is.

`OSNAP` turns object snaps on and off, `ORTHO` locks to right angles, and `GRID` shows the grid.

## Constraints

Geometric constraints keep relations as you edit:
- `GCHORIZONTAL`, `GCVERTICAL`, `GCPARALLEL`, `GCPERPENDICULAR`;
- `GCCOINCIDENT`, `GCEQUAL`, `GCMIDPOINT`;
- `GCSYMMETRICLINE`, `GCSYMMETRICPOINT`, `GCPOINTONLINE`.

Dimensional constraints fix a size: `DCDISTANCE`, `DCANGLE`.

## Modify

- **Moving:** drag a selected object to slide it. Type a distance and press Enter while you drag to move it that far, or type `X,Y`.
  Hold **Alt** to lift it, **Ctrl** (Cmd on a Mac) to drag a copy.
- **Lining buildings up:** drag one near another and its corner, or the middle of its side, lands on the other's corner or middle. A square marks
  a corner, a triangle a midpoint. With no corner near, its side comes in line with a neighbour's side, or its middle with the neighbour's middle: a
  dashed line shows it, and it still slides along that line. It works on a roof too, and with a lot's corners, sides and setback line.
- **Equal gaps:** in a row, a building stops where the gap is the same as the next one, or halfway between two. A bar on each gap shows its length.
- **Height:** select one building and drag the round handle over its roof, up or down. Click the handle to type the height. What stands on the building
  goes with its roof. To push one face alone, double-click it.
- **Length:** each side that faces you has a round handle. Drag it and that side moves in or out; click it to type the length across. In a plan every side has one.
- **Storeys:** the bar beside that handle adds or takes away a storey; so do `]` and `[`. In a plan the bar stands over the building.
- **Lining heights up:** push a roof up, or lift a building, and it is pulled level with a neighbour's roof, which is outlined. A roof also stops at the
  height limit, at a level and at whole storeys. A lifted building stops on the ground, or on the roof below it.
- **Lining a wall up:** push a side of a building and it is pulled into line with a neighbour's side, with the lot line or the setback line, or to an equal gap.
- **Among many buildings** it catches only what is close: the smaller it is on the screen, the nearer it has to be. Zoom in to line it up exactly.
- **To move it freely,** hold **Shift**. **Snap** (F3), at the foot, turns all of this off, and `OSNAP` turns off one kind at a time.
- **Turning:** drag the round knob beside it. It turns by 5 degrees; hold **Shift** to turn freely, or type the angle.
- **What can be done to it:** right-click it, or hold a finger on it once it is selected: copy, duplicate, turn, a storey more or less, its use, push a face,
  hide, lock, properties, delete. Shift+F10 opens the same menu. Right-click the ground for **Draw a mass**, **Show all** and **Zoom to fit**.
- **Copy and paste:** `Ctrl+C` copies what is selected and `Ctrl+V` puts it where the pointer is. Over a building it lands on the roof, or on top of what
  already stands there. It works from one project to another. The menu has **Copy** and **Paste here** or **Paste on top**.
- **Select the same** (`SELECTSIMILAR`), in the menu: all of the same kind, use, room name, storey or layer, with how many. **Choose all**, on the ground, picks from the whole project.
- **Show only this** (`ISOLATE`) hides everything else until **Show all**.
- **Again:** the last command is in the menu of an object, and the last three in the menu of the ground.
- **Hide** takes an object off the screen for this visit. It is still counted, printed and exported. **Show all** brings it back.
- **Side lengths:** a selected mass shows the length of its sides and its floor area. **View > Side Lengths** turns them off.
- **Space evenly** (`DISTRIBUTE`): select three or more, right-click, **Space evenly**. The two at the ends stay, and every gap is made the same.
- **Set the gap** (`SETGAP`): select two or more, right-click, **Set the gap**, and type it. The first one you selected stays and the others move.
- **Commands:** `COPY`, `ROTATE`, `SCALE`, `MIRROR`, `ALIGN`.
- **Arrays:** `ARRAYRECT`, `ARRAYPOLAR`.
- **Editing lines:** `OFFSET`, `TRIM`, `EXTEND`, `BREAK`. For walls, `LENGTHEN` changes a length at one end and `BREAKATPOINT` splits a wall at a point.
- **Corners:** `FILLET`, `CHAMFER`.
- **Deleting:** `ERASE`.
- **All handles** (right-click an object, or `GIZMO`): arrows, rings and boxes that move, rotate, tilt and scale a selection in place. The app
  remembers which set you use.
- **Faces:** `PRESSPULL`, or drag a face, to push or pull it.

To select several, click the first, then hold **Ctrl** (Cmd on a Mac) or **Shift** and click the others; click one again to take it out. On a phone,
hold a finger on each. `SELECTALL` selects everything. A window drag selects what is inside it, and a crossing drag (right
to left) what it touches.

## Dimensions and text

- **Dimensions:** `DIMLINEAR`, `DIMANGULAR`, `DIMRADIUS`, `DIMDIAMETER`.
- **Text and leaders:** `TEXT`, `MTEXT`, `LEADER`.

Dimensions and hatches follow what they are attached to.

## Layers

`LAYER` opens the Layers panel. There you can:
- make sub-layers;
- turn layers off;
- freeze or lock them;
- set colour, linetype and lineweight.

An object's row, under its layer, has the same controls:
- **the colour** at its left gives that object its own colour;
- **the eye** hides or shows it. A hidden object is left out of views, sheets and prints, and stays hidden when you save. What the right-click menu's **Hide** put away also comes back here;
- **the lock** keeps it from being moved;
- a double-click on the name renames it.

One thing is picked at a time: the row that is lit. **Delete** in the panel, or the Delete key, takes that alone. A layer with objects on it stays until they are moved or deleted. The dot marks the current layer, where new things are drawn.

Results you keep as layers and the site's data layers are rows of the same list, after the layers.

The layer tree is also the Layers tab on the left rail.
