# V416 spec: the fifteen faults the old browser checks found, in one update

The owner, 2026-12-28: "yes, fix all 10 bugs in one update", and before it "why not just give the full bugs list or do careful analytics then fix at once?". V413 was those ten. Bringing the old browser checks up to date after it (pull requests 334 to 339) showed fifteen more that were the app's, not the checks'. They are put right here together.

| | What a person met | Cause | Now |
|---|---|---|---|
| 1 | A project from an older version, opened in the newest: its drawing came back, its name, levels and sheets did not | It was read in the middle of the page's start (`core/state.js`), where a reader that needs a value of a later file throws, and the rest was dropped | It is read once every file is ready, by the same road as today's projects (`bimStoreOld`). One that still cannot be read is kept as it was, under a key of its own, and the person is told |
| 2 | A line half drawn, then one of Building's tools: the points were lost | The hand-off to Building came before the running command was ended | `hubHandOff` ends it first, which keeps what was drawn |
| 3 | The search put a sister app's tool before our own; a mistyped name of ours gave only an app's far match | Every app's tools ranked as ours do | Ours first where both fit as well; a far match of an app's comes after a slip of the keys in one of our names (`bimCmdRank`, `bimCmdDirect`) |
| 4 | Building's browser: a choice in the right-click menu did nothing | The list is drawn again within a moment of the press, and the menu held the old buttons | The row and its button are found again when a choice is made |
| 5 | DONUT twice in the list of commands | Two entries | One |
| 6 | The guide named TRIBAREA, LOAD, SUPPORT and ANALYZEOFF | They went to Building in V333 | The guide says where loads and supports are |
| 7 | The sun panel's formula had Y up; its figures are X east, Y north, Z up | Text from before | The text matches the figures |
| 8 | Pins and "names on the dock" changed nothing on the full screen | The dock gave way to the ribbon in V318 | A Pinned panel at the end of the ribbon once a person has pinned something; the words say Pinned |
| 9 | Three buttons answered twice or not at all beside the shell's own | Not claimed in `A3D_SHELL_CLAIMS` | Claimed |
| 10 | The tool palette, opened by a tap, started the tool that came under the finger | It opens as the finger lifts, and the click that follows landed on it | That click is let go |
| 11 | A project file opened in the first moment after start: refused | The browser's own projects were still being read | It waits for them, says so, then opens |
| 12 | A sheet or board open: the tab, the page tab and the name over the drawing still said Model | A sheet has its own screen since V390, which they did not ask about | They ask, and Model leads back |
| 13 | Undo after finding a place: the first press did nothing to see | The time zone, which comes later, was an undo step of its own | It is part of the place; after an undo it is put back |
| 14 | All tools > User Interface opened below the window's edge | It hung from a row that is no longer drawn | Under the top bar, at the right, inside the window |
| 15 | The full screen's bottom bar ran past the right edge from 1366 to 1920 wide: Pan, Orbit and 2D out of sight | What it says of the selection kept its width | That gives way first, then the words beside the icons, then the pointer's place |

## Not in this phase

The list of polish (grey browser windows, notices over notices, small touch targets, unused functions and styles) stays its own update.
