# V374 spec: work by role

Research: `docs/research/research-work-by-role.md` (decisions D1 to D8 in its part 5; the owner, 2026-12-25: "Go as recommended"). Implementation target: local `main`.
Written by Claude, 2026-12-25. Built: all five parts, 2026-12-25. Part E is on the Field report (V363), not a list of its own:
the owner, 2026-12-25, "Use the Field report". So the site item of part 3, WO-06 and WO-07 below are the plan as it was written; `TASKS.md` C-14 says what stands in their place.

## 1. What it does for the user

- **On a phone** every app opens, and is seen.
- **Anyone** types the word they use at work, "punch list", "duct", "rebar", and gets the tool.
- **An American office** sets feet and inches once. The site, the building, the drawings and the takeoff all follow.
- **An architect, an engineer, a builder, a manager** says so once, and starts with the five or six things they do most.
- **On site**, one thumb: a defect with a photo, today's log, the drawing.

## 2. The parts, each a pull request of its own

| Part | File (`src/js/engine/` unless said) | What it holds | By |
|---|---|---|---|
| A | `src/css/shell/left-shell.css`, `src/css/shell/top-bar-start.css`, `ui/tool-palette.js` | the phone's bar, the drawer, Home's width | Claude (C-10) |
| B | `commands/words.js`, new | WO-01 and the table of words | WO-01; Claude (C-11) |
| B | `tools/craft_tools.py`, `hub/craft-search.js`, `commands/command-catalogue.js` | BimCraft in the index; the order of the answers | Claude (C-11) |
| C | `properties/units-text.js`, new | WO-02, WO-03, WO-04 | WO-02 to 04 |
| C | `properties/palette.js` and the headline numbers | feet, feet and inches; the key | Claude (C-12) |
| D | `ui/roles.js`, new | WO-05 and the table of roles | WO-05; Claude (C-13) |
| D | `ui/home.js`, `ui/path-bar.js` | the strip, the start on Home | Claude (C-13) |
| E | `field/fr-site.js`, new; `src/css/panels/field-site.css`, new; `field/fr-panel.js`, `fr-day.js`, `fr-model.js`, `fr-pins.js` | the Field report on site | Claude (C-14) |
| all | `tests/e2e/bim_phase374_work_by_role_check.mjs`, new | the browser check, a part at a time | Claude |

Nothing under `runtime/` is changed.

## 3. Data

- **Words** `BIM_WORDS`: rows `[phrases, ids]`; an id is a row of the search (`cad:WALL`, `craft:civil:cmd:utilities`, `craft:bim:...`, `site:punch`). A unit test proves that every id exists.
- **Unit**: `A3D.units = {key, dp}` as now, `key` also `'ft'` (0.3048 m) or `'ft-in'`; `own: true` once a person, or a new project's default, has set it.
- **Role** `BIM_ROLES`: `{id, name, ws, tab, does: [[name, id], ...]}`: a workspace of V347b, the ribbon tab it opens on, what it starts with. The choice is kept in this browser (`a3d-role-v1`), not in the project.
- **Site item** (`A3D.workflow.site`, a list): `{id, type, title, text, who, due, done, day, doneDay, crew, weather, at, photos}`. `type` `'punch'`, `'log'` or `'photo'`; days `YYYY-MM-DD`;
  `at` `[x, z, level name]` or null; `photos` data addresses. An older build drops the list when it reads the file: the guide says so.

## 4. Functions

ES5. Pure: a function never changes what it is given. No one uses another's name.

### WO-01 `bimWdFind(q, T)` -> ids, in order, none twice

- Both sides are made plain first: lower case, a hyphen is a space, spaces single and trimmed. In each word longer than three letters an `s` at the end goes, unless it is `ss`.
- Three passes over the table, each in its order: a phrase that **is** `q`; one that **begins** with `q`, when `q` has three letters or more; one that stands in `q` as **whole words**.
- Nothing typed: `[]`.

### WO-02 `bimUnRead(s, key)` -> metres, or null

- `key`: `m`, `cm`, `mm`, `ft`, `ft-in`. A number: digits with one point at most. One minus in front is of the whole length. Case and spaces at the ends do not matter.
- A number with a unit (`m`, `cm`, `mm`, `ft`, `in`, `'`, `"`, one space before it or none): in that unit. With none: in `key`; for `ft-in`, inches.
- Feet and inches: feet marked `'` or `ft`, then a dash or not, then inches: a number, a fraction, or both with a space (`6 1/2`), the `"` or `in` left out or not.
- Inches with a fraction and no feet: with `"` or `in`, or with none when `key` is `ft-in`.
- Anything else, also a fraction over 0: null. Never half a reading.

### WO-03 `bimUnText(m, key, dp)` -> text

- `ft-in`: to the nearest 1/16 inch, the fraction in its lowest terms, carried up into inches and feet: `12'-6 1/2"`, `0'-6"`. `dp` is not used.
- The others: `dp` decimals, needless zeros after the point taken off, a space and the unit: `3.5 m`, `11.48 ft`.
- No minus on nothing. Not a finite number: `\u2014`.

### WO-04 `bimUnStar(raw, key)` -> the text to keep under `cc-units`

- `raw` is what is there now, or null. `{v: 1, on, star}` with `star.length` set to `key`. `on` and the other stars are kept when they are plain objects, else `{}`.
- A `key` not in WO-02's list: `raw` as it is.

### WO-05 `bimRoStart(R, id, has)` -> `{id, name, ws, tab, does}`, or null

- The role `id` of `R`; `does` only where `has(tool id)` is true, six at most. A role that is not there: null.

### WO-06 `bimSiClean(L)` -> a new list

- Kept: an object with an id of 1 to 20 small letters and digits, not seen before; a `type` of the three; a real `day`. The fields in part 3's order, and no others.
- Text is cut: `title` 300, `text` 5000, `who` 200, `weather` 200, the level 100. Not text: `''`. `due` is a day or `''`. `done` only when true. `doneDay` a day, and only when done.
- `crew` a whole number, down, 0 or more. `at` null unless both numbers are finite. `photos`: JPEG or PNG data addresses of 600 000 characters at most, twelve at most.

### WO-07 `bimSiDay(L, day)` -> `{day, logs, added, closed, open, late, crew, photos}`

- `logs`: ids of that day's logs, `crew` their people added up. `added`: punch items of that day. `closed`: punch items done that day. `photos`: photos in all items of that day.
- `open`: punch items there by the end of that day and not done by then. `late`: of those, the ones due before that day.

## 5. The tables

**Roles** (the ids are settled when D is built; a tool that is not there leaves its place to the next):

| Role | Workspace, tab | Starts with |
|---|---|---|
| Architect | Design and build, Architecture | Address of the site; Draw a mass; Wall; Room; Section; Print the plan |
| Structural engineer | Design and build, Structure | Open the building; Column; Beam; Footing; Structural Analysis; Steel connections |
| Civil engineer | Site, Civil | Open LandXML; Ground of the site; Alignment; Pipes and utilities; Parking lot; Cut and fill |
| Geotechnical engineer | Site, Civil | Soils and slopes; Survey points; Contours; Slope map; Retaining wall |
| Surveyor | Site, Massing and site | Open a point file; Survey check; Survey adjustment; Property line; Export LandXML |
| MEP engineer | Design and build, Architecture | Open the building; Duct; Pipe; Electrical; Equipment; Clash check |
| On site | Issue, Markup | Punch item; Daily log; Photo; Drawings; Measure |
| Manager | Report and price, Takeoff | Quantities from the model; Prices; Tasks and dates; Issue a set; Punch list; Report binder |

**Words** (the 85 of e01, plus their near ones; each row names a tool seen in the app on 2026-12-25, or says there is none):

| Words | Lead to |
|---|---|
| punch list, punch item, snag, snag list, defect, deficiency | Punch item (On site) |
| daily log, daily report, site diary, site report | Daily log (On site) |
| photo, progress photo | Photo (On site), then the photo tools there are today |
| checklist, safety, inspection | Field, its steps |
| rfi, submittal, shop drawing | Markup's records; Site instructions |
| task, to do, deadline, meeting, calendar | Workflow: tasks, calendar |
| transmittal, issue drawings | Issue a set |
| schedule, gantt, programme | Tasks and dates; BIM's Time against the fee |
| price, cost, estimate, budget | Prices; Takeoff |
| compare revisions, revision, slip sheet | Slip-sheet a revised set; Compare drawings |
| duct, hvac, ductwork | Duct; Equipment |
| pipe, plumbing | Pipe (BIM); Pipes (Civil) |
| electrical, outlet, light fixture, panel schedule | Electrical Devices; Electrical; Schedules |
| sprinkler | Equipment; Load Family |
| rebar, reinforcement | Footing (Detail); Weight report by phase |
| truss, joist, framing | Framing |
| steel connection, base plate, shear tab | Base plate and the Detail tab |
| retaining wall | Wall; Pad; Soils and slopes |
| pile, foundation | Foundation; Footing |
| load, moment, deflection | Structural Analysis |
| storm drain, sewer, manhole, culvert, inlet | Pipes; Utility networks |
| boring, borehole, soil, groundwater, settlement, slope stability | Soils and slopes |
| traverse, control survey | Survey adjustment; Survey check |
| earthwork, cut and fill | Earthwork balancer; Cut and fill |
| floor plan, print plan, north arrow | Top view; Print the plan (it carries the north) |
| elevation | Elevation (BIM); Spot elevations |
| as-built | Model Checks; Export for GIS |
| heat load, bearing capacity, change order | **None.** One line: "No tool here works this out", then the nearest: Climate; Soils and slopes; Takeoff |

## 6. Claude's tasks, and what done means

- **C-10 (A) The phone.** Home's workspace cards open their app on a phone too. The bar slides sideways, the tab in use is brought into view, and its edge shows that there is more. **More** stays fixed at the right. Opening a sister app on a phone or an upright
  tablet leaves the drawer shut; the button of the app that is open still opens it. Home fits its screen. The bar and Home have targets of 44 px.
- **C-11 (B) Words.** BimCraft's ribbon joins the index, read from its running page by a script that writes the file, with its version, so an update of BimCraft that is not read again fails the check.
  A tool runs through V373's press that waits. WO-01's answers come first, then today's. Letters inside another word rank last but one, before spelling mistakes.
  A tool in two places is one row. When nothing is found, the last row is "Tell us the word", which opens the report page with it; nothing is sent by itself.
- **C-12 (C) Units.** Project Units gets Feet, and Feet and inches. Setting it, or opening a project that has set it, writes WO-04 and tells the open frames. Length fields take text: `12' 6"`, `3 m`, `350`.
  Lengths in Properties, dimensions, the prompt line, the gizmo, coordinates, the lot, the mass and the path go through WO-02 and WO-03; their areas are in square feet, whole. Elevations stay with their
  datum's name. The boards say "metric". The model is in metres throughout, and an unchanged field is never rewritten. A new project: the starred unit if there is one, else D3.
- **C-13 (D) Roles.** On the first visit a strip under the top bar: "What do you do?", eight names, Not now. It takes no click from the drawing, and goes for good at an answer, at Not now, or at the first thing drawn.
  A role opens its workspace and tab, and Home shows "Start as an architect" with its buttons above the workspaces, and "Change". A button does what it says from an empty project (V373). Every tab is still under All tools.
- **C-14 (E) On site.** One page, from Find a tool, Workflow (a tab, On site) and Home. At the top three large buttons: Punch item, Daily log, Photo; then what is open, late ones first; then the days.
  An item: photo (the camera), a few words, who, due, and where: tap the plan. A log: people, work done, deliveries, visitors, delays, and Weather, which asks Open-Meteo for the site's day when pressed, credited.
  "Close" on an item asks for nothing. Each change is one Undo step. Late items are on Home's Coming up, and dated tasks in the calendar. A day prints on A4 or Letter, and the list saves as CSV; both are in the report binder. With no network
  all but Weather works.
- **C-15 Close the phase** as in `TASKS.md`.

**Done when**, in a browser, from an empty project:

1. At 390 px all eight apps open by a finger's tap after sliding the bar; at least 95 % of each app's page is uncovered; Home is no wider than the screen.
2. Each of the 85 words has the right tool in the first three answers, or the line that there is none. "duct" is Duct. No answer that was right in e01 is lost.
3. Duct from Find a tool, in a project with no building, is ready to draw within 6 s.
4. With feet and inches set once: Properties, the lot, a dimension, and BIM, Civil, Model, Takeoff and Markup opened after it, all read in feet. Back to metres, all follow. A 3.8227 m wall reads `12'-6 1/2"`; the field left alone, the model has not moved.
5. A project saved by today's build opens in metres as before, and leaves `cc-units` alone.
6. Each role's every button works from an empty project. The strip never stands over the point where a wall is drawn, and does not come back.
7. At 390 px, a punch item with a photo and a place in five taps and the typing, with the network off. It is there after a reload and after Save and Open. 60 photos: the file's size is written down.

## 7. Not in this phase

Accounts, sharing and messages between people. Prices. Metric boards in feet. Offline maps. Position by GPS. Voice. RFIs outside Markup. Hiding tools by role. A calculation for the three words that have none.
