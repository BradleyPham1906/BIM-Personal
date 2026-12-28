# V413 spec: the ten faults of the full regression, in one update

The owner, 2026-12-28: "yes, fix all 10 bugs in one update", after the full regression they asked for ("why not just give the full bugs list or do careful analytics then fix at once?").

## 1. The ten, their causes and what was done

| | What a person met | Cause | Now |
|---|---|---|---|
| 1 | A distance or angle typed while dragging, then Enter: nothing, and the number stayed for the next drag. A click on the turning knob did not ask for the angle | V405 gives Enter to a toolbar button reached with the keyboard, told by `:focus-visible`. A browser turns that on for a button pressed with the mouse as soon as any key is pressed | `bimTgOwn` keeps the button last pressed, and leaves the keys to a drag that takes typed values |
| 2 | Front, Back, Left, Right, Top, 3D: the building off to the side, partly behind the right panel | V411 looks aside when the panel opens; `bimAimPreset` and `toggleFlat` kept that aside in a new view | Both set `A3D.cam.sh` to 0 |
| 3 | A phone, drawing a lot: the card grew after the first corner and took the next tap | Its text and buttons came with the corners | One height from the first corner: the count is in the title, Finish and Corner back are there from the start, switched off until they can be used |
| 4 | Neighbours' gabled, hipped, pyramid and other shaped roofs were flat blocks | Two engine files declared `bimRoofPlane`; joined into one function, the later one won (V208) | `bimRoofRise` in `map/lod2-roofs.js`, and `npm run check` fails on a name declared in two files |
| 5 | Join with two lines selected opened Building | The hub gives `wall.join` to Building whatever is selected | Lines are joined here (`bimJoinOurs`); one line says what it needs; walls, and Join with nothing selected, still go to Building |
| 6 | An upright tablet: the open right panel covered half of the toolbar, All tools with it | `bimTgFit` made room for the Assistant only | It keeps to what is left beside a panel that lies over the drawing, whoever opens it |
| 7 | "Client review link" asked for an open sheet with one open | Markup keeps the button off for the half second it takes to open its sheet, and we asked once | A page just started has 8 s before we say what is missing |
| 8 | "Clear empty projects" kept them | An untouched project has the name it was given (`Project3`) and an empty drainage record, and both counted as work | Neither counts. The sister apps' work, notes, costs and site reports, which did not count and could have been cleared, now do |
| 9 | Headings ran over each other on a printed schedule | Every column had the same width | Each is as wide as its own text (`sheets/schedule-columns.js`), smaller when the sheet's box is narrow |
| 10 | The app said V304, 2026-12-04 | `BIM_APP_VERSION` was set by hand and forgotten | V413, and a unit test holds it to the newest phase of the engineering log |

## 2. Not in this phase

- The regression's list of polish: grey browser windows, two steps lit at once, notices over notices, small touch targets.
- The older browser checks that still describe the screen before V377 to V407 are brought up to date after this.
