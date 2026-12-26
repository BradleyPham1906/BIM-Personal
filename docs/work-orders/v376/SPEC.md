# V376 design: safe dragging, and answers at the pointer

Research: `docs/research/research-giraffe-snaptrude.md` (4.2, 4.8, 4.9, ranks 1 and 2). The owner, 2026-12-25: "Yeah, I agree on the step 1 and
2." **State: approved 2026-12-25 ("yes, open the part C pull request, then build V376 and V377"), D1 and D2 as recommended, and built (`TASKS.md`).**

## 1. What it does for the user

- **A drag on a building only slides it.** Today three steps out a handle takes 65 of 148 points of the building, and 43 of those drags tilt it.
- **The pointer answers.** A building lights up under it. The selected one shows its side lengths and floor area. A number typed during a
  drag is the distance. Ctrl and drag copies. A right click, or a finger held, opens what can be done to it.
- **Nothing is taken away.** The arrows, rings, squares and scale boxes are one press away, and stay on for a person who wants them.

## 2. Approaches

| | What | For | Against |
|---|---|---|---|
| **1. A simple set and a full set (recommended)** | Simple: one knob, outside the building, turns it. Full: today's gizmo | The fault cannot happen; nothing is lost; the full set's code is untouched | One more press for a person who tilts masses often, once: it is remembered |
| 2. Today's handles, the building wins the press | Handles answer only outside the building | Smallest change | Handles drawn over the building that do nothing when pressed; worse than now |
| 3. Handles sized to the building | Rings always clear of it | All handles stay in view | Up close they leave the screen; still 14 handles |

## 3. Part A: safe dragging

- `A3D.gizSet`: `simple` (new default) or `full`, kept in this browser. The gizmo's own menu, the right-click menu (All handles) and `GIZMO` change it.
- **Simple set.** One knob: under the selection's lowest corner on screen, 34 px clear of its outline; it turns about the vertical, by 5
  degrees, or freely with Shift. It takes a typed angle, and a click opens the value box, as the ring does now. It is not drawn when the
  selection is under 24 px on screen, or in the middle of another drag.
- **The rule that keeps it safe:** in the simple set a press on the selected object's own body is never a handle.
- Lifting stays Alt and drag, as now (`bimBodyDragStart`). A lift, a tilt or a scale by hand: All handles.
- The Parts and Model modes are other apps in a frame, with their own handles: not touched.

**Accepted when** e05's grid, run again on the same block and view, finds 0 of the building's points answered by a handle and 0 drags that tilt it, in 3D and in plan;
and every handle of the full set still answers as in V123.

## 4. Part B: answers at the pointer

- **B1 The light.** The object under the pointer is outlined before it is pressed; its name and storeys in the status bar. Read once a
  frame at most, and painted only when the answer changes (as `onHover` does for handles). Not during a drag or a drawing tool. Not by touch.
- **B2 Lengths and area.** One mass selected: the length of each side facing the viewer, in the project's unit, and its floor area on top. A
  side under 48 px on screen is left out; at most 12 are written. A curved side has none. Hidden while the building moves or turns, since they do not change; while a
  face is pushed they stay and update (both other apps do this: 4.9). A switch in View, on by default.
- **B3 One number.** Dragging the body, one number and Enter moves that far along the way the drag is going. Two, `X,Y`, stay as now. The
  number is read in the project's unit by V374's rules: in feet and inches a bare number is inches; the read-out says what it took.
  On a snap it says what was caught (Midpoint, Endpoint), where it now says SNAP.
- **B4 Copy.** Ctrl (Cmd on a Mac) and drag on the body copies the selection and drags the copy, by the code the handles use
  (`bimGizmoCopySelection`): one undo. Ctrl and click still picks a second object. Box-select by touch
  arrives as a Ctrl press (`ui/touch-input.js:65`): it must not copy.
- **B5 The menu.** Right-click and release without moving; dragging with the right button still pans. By touch: a finger held on a
  selected object. (Held on the ground is the marquee, as now.) On a building: Copy, Turn 90 degrees, One storey more, One storey less, Use, Push
  a face, Zoom to it, Hide, Lock, Properties, All handles, Delete. On the ground: Draw a mass, Show all, Zoom to fit, Undo. On a lot that is showing: Use this lot, first. Every row runs a command the
  app has; one that cannot run now is dimmed and says why. Arrow keys, Enter and Escape work in it; Shift+F10 opens it.

**Accepted when** each of e05's moments that failed passes; hovering over 100 masses keeps 95 % of frames under 33 ms; no page errors; and a phone can open the menu and
use each row.

## 5. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `gizmo/simple-handles.js` | new, pure | where the knob goes; which set answers | Cline |
| `gizmo/side-labels.js` | new, pure | the sides, their lengths, which fit | Cline |
| `editing/object-menu.js` | new, pure | the rows for a selection, and why one is off | Cline |
| `gizmo/pointer-answers.js` | new | the light, the labels, the menu on the page | Claude |
| `gizmo/gizmo-handles.js`, `drawing/drawing-input.js`, `sheets/presentation-panel.js`, `ui/touch-input.js` | small changes | calls to the above; one number; Ctrl on the body | Claude |

Unit tests for the pure files and for one typed number; one browser check in `tests/e2e/`, made from e05.

## 6. Decisions

| | Question | Recommended |
|---|---|---|
| D1 | Which approach? | 1, the simple set by default, the full set one press away and remembered |
| D2 | Lengths on the selected building, always? | Yes, with a switch in View |

## 7. Not in this phase

Floor lines and colour by use (rank 3). Storeys by a handle (rank 9). Typing over a length on the building to change it. The clean screen (V377).
