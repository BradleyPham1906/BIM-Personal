# V409 spec: the proof: measured again, and tried by people

Research: `docs/research/research-interface-order.md` (the owner's decisions: none of its own). Mock-up: `docs/research/experiments/v402-interface/mockup.html`.
Implementation target: local `main`. Written by Claude, 2026-12-27. Cline reads this with TASKS.md; keep it exact and plain.
## 1. What it does for the user

It says whether the seven phases worked, in numbers and by watching people, and puts right what did not. The guide shows the new screen.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `docs/research/experiments/v402-interface/` | the scripts run again | after beside before | Claude |
| `docs/research/experiments/v409-first-click/` | new | the five tasks, the sheet for the watcher, the results with no names | Claude writes, the owner runs |
| `docs/` | changed | the guide | Claude |

## 3. Data

| What | Before (2026-12-27) | Target |
|---|---|---|
| Names in two places or more | 36 | only those in `BIM_PL_TWICE` |
| Buttons with an icon and its name, of the toolbar and the rail | 0 | all |
| Menu entries | 47 | 15 |
| Tabs in All tools | 16 | 7, and one while a sister app is open |
| Text sizes on the first screen | 10 | 5 |
| Corners on the first screen | 6 | 3 |
| Tools covered or cut, 1024 to 1920 px | 3 at 1280 | 0 |
| The drawing's share of the first screen | 68 % | 68 % or more |
| Functions lost | | 0 |

**The first-click tasks.** Five people who have not seen the app, one at a time, today's build and the new one, the order changed from one person to the next. The watcher reads the task, says nothing more, and writes the first thing pressed and the seconds.

1. Make this block two storeys taller. 2. See it from straight above. 3. Find how much floor area there is. 4. Change it to the light look. 5. Print a sheet.

It passes when the first press is in the right zone in 20 of 25, and no task is worse than on today's build. Five people find big faults; they do not prove a small difference, and the note says so.

## 4. Functions

None.

## 5. Order of the work

After V402 to V408, or after whichever of them the owner chose.

## 6. Not in this phase

Telemetry: nothing about a person's use leaves their browser.

## 7. Measured (2026-12-27, after V408)

The same scripts, the same project, the same sizes; e04 and e05 are new and were run on both builds. Output beside them in `docs/research/experiments/v402-interface/`, `after-` before the name.

| What | Before | Target | Now | |
|---|---|---|---|---|
| Names in two places or more, All tools left out | 26 | only `BIM_PL_TWICE` | 17 | **missed**, below |
| Buttons with an icon and its name: the toolbar, the rail | 0 of 10, 0 of 12 | all | 7 of 7, 6 of 6 | met |
| Menu entries | 47 | 15 | 15 | met |
| Tabs in All tools, clean screen | 16 | 7, and one | 7, and one | met |
| Text sizes on the first screen | 10 | 5 | 5 | met |
| Corners on the first screen | 6 | 3 | 2 | met |
| Text colours on the first screen | 16 | | 3 | |
| Tool buttons covered or cut: five steps, 1024 to 1920 px, the right side shut and open | 59 | 0 | 0 | met |
| The drawing's share of the first screen, 1440 by 900 | 68 % | 68 % or more | 68 % | met |
| Commands in Find that are gone | | 0 | 0 of 1,640; 25 new | met |

- **The names.** The 36 in part 3 was e03's count of whole labels. A tool's label now says what it does as well, which would hide a repeat, so e04 counts bare names on both sides, with
  the steps' toolbars as one place. Thirteen of the 17 are the doors `BIM_PL_TWICE` allows. Four are one word for two things: **Building** (a step, a view), **Analyze** and **Present**
  (a step, a panel) and **Sheets** (a tool, a list). They are left as they are until the first-press test says whether people trip on them.
- **What it cost.** With something selected the drawing has 47 % of the window; it had 68 %, with Properties lying over it. That is D2, the owner's choice: beside the drawing, not on it.
- A tool that does not fit is under More at 1100 px and less; it is counted as neither covered nor cut.
- **Not measured yet:** whether people find things faster. That is the first-press test (`docs/research/experiments/v409-first-click/`), five people, the owner's to run.
