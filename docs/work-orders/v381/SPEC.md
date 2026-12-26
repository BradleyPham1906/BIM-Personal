# V381 design: a height handle on the roof

The owner, 2026-12-26, asked "Do you want me to build the height handle next, so you can select a building and drag its roof straight away, without double-clicking
first?": "ok". It is what V380 left out. **State: built (`TASKS.md`).** The choices below are Claude's.

## What a person sees

- Select a building. A round handle with two small arrows stands over its roof, on a thin line. Drag it: the roof goes up or down with the pointer. Let go: the building is still
  selected, whole.
- The roof is pulled level with what is near, as in V380. Shift held lets go. The read-out has the height, how far it went, what holds it, and the storeys.
- Click the handle and type the height. Or type how far, in the middle of a drag.
- What stands on the building goes up and down with its roof.
- The same by finger on a phone.

## What the others do

| | Giraffe | Snaptrude | Here |
|---|---|---|---|
| Change the height of a selected building | A handle on top, by whole levels; Shift, by half a metre | Push/pull: take the tool, then the face | A handle over the roof; whole storeys and neighbours pull, and between them it is free |

Sources: `docs/research/research-giraffe-snaptrude.md`, G35 and S26.

## The rules

- **It is never on the building.** V376's rule stays: a press on the building itself only slides it. The handle goes straight up from the middle of the roof until it is 28 pixels or more clear
  of the building's outline. No room there, or the turn knob is there: beside the building, right, then left. No room there either: none, and a double-click on the roof still works.
- **Which have one:** one selected mass, box, cylinder, wall or column, with one level top. Not: several selected, a ridge, two tops of the same height in one shape, a pinned
  thing, the map's buildings, the zoning limit. Not in a plan, where up points at the viewer. Not on what is under 24 pixels on the screen, as with the turn knob.
- **Only with the simple handles.** All handles has its own up arrow and stretch box.
- **The push is V123's,** with V380's pulls, limits and one undo step. Escape puts it back. A stepped building's highest roof moves; its lower ones stay.
- **What stands on a mass** goes with the handle, as it does with the storeys buttons (V371). A roof pushed after a double-click still moves that face alone.
- **On a phone,** the read-out is under the middle of the roof, clear of the compass.

## Not in it

A typed gap. A pushed side that lines up with a neighbour's side or the lot line: built in V382. One handle for several buildings at once.
