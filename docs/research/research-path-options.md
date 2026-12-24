# V368 and V369: the path always in view, and design options

Date: 2026-12-24, main at 892abcd4. The owner: "the work flow aint smooth like Giraffe or Snaptrude. the workflow and UI", then, with
Site, Mass, Building, Analyze and Present built (V364 to V367), "Write next spec". Plans: `docs/work-orders/v368/` and `v369/`.

A short engineering note, not the twelve-part study of `research-protocol.md`: the method is reading this repository's code and
measuring the shipped build. Other apps' practice comes from search summaries (level U): it guided the choice of topic, and no fact
in the code rests on it. No second reader has checked this note.

## 1. The question and the answer

**Question.** The five steps work one by one. What still stops a person moving along them, back, and round again with another idea?

**Answer.** Three things. Nothing on screen says which step the project is on or what the design's numbers are. A mass changed after
Make building cannot be made again cleanly. Options exist only as branches in History, do not share the site, and opening one takes
the boards away.

## 2. Measured (Chromium, the shipped build; scripts and results in `experiments/v368-path-options/`)

The design is the podium and tower of V366: 4400 m2 built, 4020 m2 GFA, 30 homes, 9 storeys, 29.3 m, on a 3000 m2 lot.

| What | Found | Right |
|---|---|---|
| e02: "Use the mass again" on both masses | 8800 m2, 60 homes: the masses and the building are both counted | 4400, 30 |
| e02: the tower made two floors higher, Make building again | the areas are right (5200 m2), but the building has 80 walls: the new ones stand on the old | 44 walls |
| e01: a new branch before the first version | refused: "Commit a version first" | one press |
| e01: opening another branch with work not kept | refused: "Commit or discard the changes first" | the work is kept and the branch opens |
| e01: what Compare shows | objects, walls, rooms, GBA, levels | also GFA, FAR, homes, height, coverage, sun, a picture |
| e04: a zoning limit set in one branch, read in the other | 2 in one, 4 in the other | one site, one limit |
| **e05: a version restored, or another branch opened** | **every board and the report are gone.** Restoring the newer version does not bring them back. Undo does, until the page is closed | the boards stay |
| e04: opening a branch, reading its numbers, drawing its picture | 45 to 93 ms, 1 to 4 ms, 310 to 374 ms | fast enough |
| e04: the store with two versions of the building | 289 thousand characters; a second version adds only what changed | fits |
| e03: free width in the project tabs' row (one project open) | 1057 px of 1280, 801 of 1024, 167 of 390 | room for a bar with no new row |

**e05's cause.** `bimRestoreState` (`drawing/plan-mode-sketch.js`) reads `A3D.pres=bimPresValid(st.pres)`. A version from History holds
no `pres`, so the boards become null. Every other field a version lacks is guarded (`if(st.hasOwnProperty(...))`). The cure is that guard.
It is a fault in the shipped app whether or not these phases are built.

## 3. How others do it (level U: search summaries, the pages not opened)

- **Autodesk Forma:** the design options of a site are proposals; Compare shows up to six together, with area metrics.
- **Giraffe:** scenarios in one project, each one possible development of the site; analytics show their metrics side by side.
- **Snaptrude:** Design Options in one project on the same site, each with its own live areas, compared side by side.

All three agree on two things: options share one site, and they are compared side by side with their numbers.

## 4. The cure

**V368.** A bar at the right of the project tabs' row: the five steps with their state, and the numbers that fit, a number over its
limit always first to stay. Pressing a step opens a small card: what is done, what is next, one button. A building remembers the
masses it was made from, so a changed mass is one press to bring up to date, and going back to the mass counts nothing twice.

**V369.** Options on top of the branches History already has. New option is one press; what is on screen is kept as a version by
itself. The site, saved views, sheets, title block and boards are the project's; the design is the option's. A Compare board shows each
option's picture and numbers, and can go in the report.

## 5. The alternatives

| Way | For | Against |
|---|---|---|
| The bar in the project tabs' row (chosen) | always in view, no height taken | many open projects narrow it: numbers go first, then it is one chip |
| A new row under the ribbon | more room | 24 px off the drawing on every screen |
| The five steps in place of the ribbon's tabs | the clearest | changes the ribbon the owner chose (V349c) |
| Options as branches (chosen) | versions, merge and undo exist and are tested | a branch copies the site: V369 shares it on opening |
| Options as layers or a mark on each object (Giraffe) | seen over each other | one BIM building a project: two options cannot each have one |
| An option as a copy of the project | simple | the site is edited twice; nothing to compare with |

## 6. The owner's decisions (2026-12-24: "Go as recommended", D1 to D8 all as recommended)

- **D1 (V368)** The bar goes in the project tabs' row; on a phone it is one chip that opens the steps and numbers. *Recommended.*
- **D2 (V368)** Pressing a step opens its card with one button. It never runs anything by itself. *Recommended.*
- **D3 (V368)** The ribbon and the workspaces stay as they are. *Recommended.*
- **D4 (V368)** A mass changed after Make building: an untouched building is replaced in one press; one drawn on in BIM asks first,
  since replacing it loses that work. *Recommended.*
- **D5 (V369)** Options share the site (place, property line, neighbours, terrain, zoning), the saved views and the title block. *Recommended.*
- **D6 (V369)** Boards and sheets are the project's and follow the option on screen. *Recommended.*
- **D7 (V369)** Opening another option keeps the work on screen as a version by itself, with no question. *Recommended.*
- **D8** Claude builds both, V368 first. The lost boards (e05) are fixed first of all, on their own. *Recommended.*

## 7. Still open

- Reading another option without opening it swaps the model for a moment, as Compare does today for GBA. Drawing a picture that way is
  not proven: V369's C-12 proves it first. If it fails, the picture is taken when an option is left.
- Two options drawn over each other in one view.
- Merging two options that each have a BIM building: History takes one or the other, not parts of both.

## 8. Sources

- This repository at 892abcd4: `history/branches-merge.js`, `history/element-history.js`, `drawing/plan-mode-sketch.js`,
  `site-tools/mass-building-run.js`, `ui/workspaces.js`, `ui/studio-bar.js`, `sheets/design-views.js` (P).
- Search summaries, 2026-12-24 (U): [Forma, compare and optimize your proposals](https://blogs.autodesk.com/forma/2024/05/17/compare-and-optimize-your-proposals-for-better-living-qualities/);
  [Giraffe, what is a scenario](https://intercom.help/giraffe-knowledgebase/en/articles/14418824-what-is-a-scenario);
  [Snaptrude, design options](https://www.snaptrude.com/blog/architecture-design-software-design-options).
