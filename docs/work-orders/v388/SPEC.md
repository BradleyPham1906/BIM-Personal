# V388: storeys on the building

Rank 9 of the list in `docs/research/research-giraffe-snaptrude.md` (part 6): "Storeys changed on the building, by handle or key". The owner: "then build the
storeys handle". State: `TASKS.md`.

## Why

A mass's storeys were changed in a card, in Properties or in the right-click menu, never where the person is looking. Over 150 messages on Giraffe's forum ask how
storeys are set (G3). Read again 2026-12-26: help.giraffe.build 17602220 (G31) and the 6.4 entry of changelog.giraffe.build (G6b).

| | Giraffe | Snaptrude | Ours, now |
|---|---|---|---|
| By key | `]` one level more, `[` one less, on what is selected (two-letter mode); A and Q (single-key mode) | none found | `]` and `[`, on all that is selected |
| On the building | Handles for the height or the levels, and the base | Split into stories, by number | minus, the number, plus; and the height handle (V381) |
| The number | Typed while dragging | Typed | Click it and type |

A and Q are not taken: a letter typed on the drawing opens the search for a command here (V128). The brackets did nothing.

## What a person sees

- Select a mass. A small bar stands beside its height handle: a minus, "4 storeys", a plus. In a plan, where there is no height handle, it stands by itself.
- Press plus: one storey more. Hold it: one after another. Click the number and type another.
- Or press `]` and `[`. Hold them, or select several masses and change them all at once.

## The rules

- **Never on the building** (V376): a press on the building only slides it. The bar goes right of the height handle, else left, else over or under it, else the nearest
  place by it, by the turn knob or under the building. It also keeps clear of what lies over the drawing: Properties, the compass, the cards. No room: none.
- **It waits under the pointer.** The building grows, so the bar would move from under the next press. It stays where it was until the pointer leaves it, or on a phone for a second
  and a half; turning the view lets it go too.
- **A press counts when it is let go** on the same button. Moved off it, nothing happens. Two quick presses are two storeys, never a double-click on what is behind.
- **Everything else is V371's** (`bimMnSet`): the floor to floor, what stands on it goes along (asked with two or more), 1 to 200, one undo step for a run of presses. Several masses
  by key are one undo step too.
- **Which have one:** one selected mass that goes straight up and is not pinned, with the simple handles. The keys also work with All handles.
- A button that cannot go on is pale, and says why when pressed.
- On a phone each button takes a finger: 34 by 44 pixels.

## Not in it

The height handle's own drag by whole levels only: it stays free between storeys, which pull (V381). A handle on the base. Storeys of a shape that is not straight up.
