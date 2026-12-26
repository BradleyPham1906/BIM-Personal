# V391: the storeys list, a floor copied up or down, the storey below under the plan

The owner, 2026-12-26: "merge pull request 297, then build the storeys list. make sure u follow these. u said there are more on snaptrude that we didn't cover. make sure u cover them all for me".
The list they follow is in `docs/research/research-giraffe-snaptrude.md`, section 4.11; this phase is its Snaptrude lines 2, 5 and 9. State: `TASKS.md`.

## Why

- Storeys were rows deep in the Project Browser's tree. A mass's storeys were a number on it: no plan of one could be opened.
- Copying was sideways only. A typical floor was drawn once a storey.
- A plan showed everything from above, so a mass hid what was drawn inside it, and nothing showed what the storey below had.

## What Snaptrude does (P, help.snaptrude.com, read 2026-12-26)

- Articles 17761324 (buildings and stories): a Building dropdown; Stories with + and -; + asks how many and how high; basements; a story's height is typed and those over it move; - takes from the top down,
  with what is on them; objects move by a Story field; an eye on a story's plan shows it as an underlay: directly below solid grey, directly above black dashed, snapped to and never selected, no furniture.
- Article 17761325 (copy, array, duplicate): Ctrl and an arrow up or down copies to the story above or below as linked instances; with Alt, as unique copies; Make Unique ends the link.

## What a person sees

- **Storeys** at the top of the left panel: name, floor area, height, highest first. With more than one building or mass, a dropdown says which; choosing a mass in the drawing chooses it here.
- A press on a storey opens its plan with that storey alone: a mass is cut there and shows as an outline to draw in. A mass has no levels until then; the first press makes them, one undo step. **Only this
  storey** off shows the rest; **Back to 3D** goes back.
- **+** asks how many, how high, on top or basement. On a mass, + and - are one storey more or less, as on its handle. **-** takes the top one away and asks what to do with what is on it.
- A height typed moves the storeys over it. Walls and columns that filled the storey fill it still. A basement keeps its ceiling and goes deeper.
- The **eye** shows a storey under the plan: the one below is on from the start, solid grey; the one above dashed. A point snaps to them; they cannot be chosen.
- The three dots, or a right click: open, rename, copy the whole storey up or down, take it away.
- **Ctrl+Up / Ctrl+Down** copies what is chosen to the storey above or below, linked; with Alt, not linked. Also in the right-click menu, in All tools and by Ctrl+K. Over the top storey a new one is made. A mass
  goes on top of what stands on it.
- A change to one **linked copy** changes the others: shape, doors and windows, thickness, use, name, place in plan. Each keeps its storey, the height its storey gives its walls, its room number and its lock.
  **Make unique** (right-click, Properties) ends it.
- **Level** in Properties is a dropdown: what is chosen moves to that storey.
- The arrow keys' move can be undone; it could not.

## Different from Snaptrude, on purpose

- A linked copy follows a move in plan too: it is the same floor. One that should stand elsewhere is made unique first.

## Not in it

- The building made in BIM lists its storeys and opens their plans; their number and heights are changed in BIM.
- Every storey of a mass has the height its use gives; one at another height is a mass of its own.
- Splitting a mass by storey.
