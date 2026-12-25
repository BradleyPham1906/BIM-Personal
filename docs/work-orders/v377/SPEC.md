# V377 design: the clean screen

Research: `docs/research/research-giraffe-snaptrude.md` (4.3, 4.8, rank 5). The owner, 2026-12-25: "do what's best to, but do not remove any
functions that we have. The goal is to make it clean." **State: a design, waiting for the owner's approval.** A clickable sketch of it is linked from the
Notion page. It changes V349c (the ribbon as the main screen): the ribbon stays, and is no longer what opens first.

## 1. What a person sees

- **One bar on top, 52 px:** Menu, the project's name, the five steps (Site, Mass, Building, Analyze, Present), the option, Undo, Find a tool.
  Today four strips take 203 px of 900.
- **The drawing, to the edges.** The design's numbers sit in its corner.
- **One floating bar of tools,** at most nine, for the step in use, and All tools at its end.
- **A panel on the right only when something is selected.**
- **A thin line at the bottom:** level, snap, unit, the prompt. While a tool is in use, the prompt names the keys that work in it, as Giraffe's does.

## 2. Nothing is removed

| Today | In the clean screen |
|---|---|
| The ribbon: every tab and tool, the sister apps' too | All tools opens it, same names and order. Pinned, it stays, and the screen is today's |
| The strip of views (Building, 2D drawing, Parts, Steel and the rest) | All tools; and under the step that uses each |
| The workspaces and the roles | Menu. A role chooses which nine tools each step shows first |
| The left rail and the Project Browser | Menu, Panels. A panel opened stays open next time |
| Properties, always open | On selection; or Menu, Panels |
| Files, export, workflow, print, project tabs | Menu |
| Keys and typed commands | Unchanged |

**The proof, a unit test:** the list of every action, command and sister app's tool is taken from the build before the change. Each must still be there after it, and be reachable
from All tools, Menu, or Find a tool. One missing fails the test.

## 3. Approaches

| | For | Against |
|---|---|---|
| **1. A new first screen over the same parts (recommended)** | Clean at once; today's screen is one press away; the steps, cards, search and roles exist | Two screens to keep working |
| 2. Hide some of the ribbon | Small | Still four strips; the clutter is in the layers, not in the number of buttons |
| 3. Replace the ribbon | One screen | Loses what people know, against the owner's rule |

## 4. Rules

- The last screen used, clean or full, is what opens next time. A person who has used the app before opens on the clean screen once, with
  one line that says where the ribbon is.
- A sister app's view (CAD, Civil, Parts and the rest) opens with its own ribbon tab, as today: those need their tools.
- Phone: V374's bar along the bottom stays. The steps fold into the one in use.
- Light and dark both stay; the choice is the person's.

**Accepted when** at 1440 by 900 no more than 45 controls are on the first screen (110 now), the height above the drawing is under 8 % (23 % now), the test of section 2
passes, and the path from an address to a report takes no more presses than e01 counted (13 in Philadelphia).

## 5. Decisions

| | Question | Recommended |
|---|---|---|
| D1 | The clean screen first, for everyone? | Yes, with All tools pinned for those who want today's |
| D2 | Before or after V375? | After V376, before V375: the screen is met first |

## 6. Not in this phase

The start window (rank 7), templates (rank 6), light ground and colour by use (rank 3). Tasks are written when the design is approved.
