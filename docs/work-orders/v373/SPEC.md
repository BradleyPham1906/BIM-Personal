# V373 spec: the first press works

Research: `docs/research/research-first-press.md` (decisions D1 to D5 in its part 5, approved as recommended by the owner, 2026-12-25). Implementation target: local
`main`. Written by Claude, 2026-12-25.

## 1. What it does for the user

- **An architect** opens a new project, presses Wall and draws a wall. No file, no form.
- **An engineer** presses Column or Structural Analysis and gets it, however early the press. Nothing says "Open an IFC first" when there is a building.
- **Anyone** prints the plan and the building is on it, on white paper, at a scale, and Markup measures it without calibrating.
- **A new site** has its time zone, ground and neighbours a moment after Use this lot, so Analyze runs and Civil has ground to grade.

## 2. The pieces

| File (`src/js/engine/`) | New or changed | What it holds | Built by |
|---|---|---|---|
| `hub/press-wait.js` | new, right before `hub/hub.js` in `src/index.html` | WO-01, pure | Claude makes the file (C-00); Cline |
| `site/site-zone.js` | new, right before `site/sun-position.js` | WO-02, WO-03, pure | the same |
| `sheets/plan-sheet.js` | new, right before `sheets/design-views.js` | WO-04, WO-05, pure | the same |
| `hub/hub.js`, `bim/bimcraft-app.js`, `ui/ribbon.js` | changed | a press that waits; an empty building; the panel a tool opens | Claude (C-10, C-11) |
| `sheets/plan-print.js` | new | the plan's picture and its PDF, for the export and for Markup | Claude (C-12) |
| `annotation/annotation-pick.js`, `markup/markupcraft-app.js` | changed | they call `plan-print.js` | Claude (C-12) |
| `map/site-setup.js` | new | zone, ground, neighbours after Use this lot | Claude (C-13) |
| `map/surroundings-3d.js`, `map/site-lots-run.js`, `ui/path-bar.js` | changed | the ground placed on its own; the lot and Analyze call the set-up | Claude (C-13) |
| `docs/work-orders/v373/v373.test.mjs` | new | the tests of WO-01 to WO-05 | Claude (done) |
| `tests/e2e/bim_phase373_first_press_check.mjs` | new | the one browser check | Claude (C-14) |

Nothing under `runtime/` is changed.

## 3. Data

- **A press that waits**: `{ready, open, building, started, there, off, ms, max}`: BimCraft's page is ready; it has a building open; the project has one;
  an empty one was started for this press; the tool's button is in the page; why it is off, `''` when it is on; how long it has waited and may wait, ms.
- **The site's sun record** (`A3D.site.sun`, as today): `tz` hours from UTC, `tzAuto` true when the app set it, `zone` an IANA name.
- **A plan sheet**: `{den, W, H}`: the scale 1:`den`, the paper in millimetres, an A3 either way up, a 10 mm margin all round.

## 4. Functions

ES5. Pure: a function never changes what it is given. No one uses another's name.

### WO-01 `bimPwNext(s)` -> `'press'`, `'wait'`, `'new'` or `'stop'`

In this order:
- ready, there, and `off` empty: `'press'`, even at the last moment.
- `ms` is `max` or more: `'stop'`.
- not ready: `'wait'`.
- open: `'stop'` when the tool is there (it is off for a reason of its own), `'wait'` when it is not (its tab is being drawn).
- nothing open: `'wait'` when the project has a building or one was started, else `'new'`.

### WO-02 `bimSzRead(js)` -> `{tz, zone}`, or null

- From Open-Meteo's answer. `utc_offset_seconds` must be a finite number (not text) from -43200 to 50400; 0 counts. `tz` is hours to 0.01 (`Math.round(s / 36) / 100`).
- `zone` is `timezone` as text, trimmed, 60 characters at most, `''` when missing. Anything else: null.

### WO-03 `bimSzKeep(sun, got, std)` -> a new sun record

- `sun` the record now, `got` from WO-02 or null, `std` the zone's standard offset or null. Every other field is copied.
- An offset is **typed** when `tz` is a finite number and `tzAuto` is not true. A typed one stays as it is, 0 too.
- Otherwise the old `tz` and `tzAuto` go. With `got`: `tz` is `std` when it is a number, else `got.tz`, and `tzAuto` is true.
- The old `zone` always goes; `got.zone` takes its place when it is not `''`. So a place with no answer never keeps the last place's zone.

### WO-04 `bimPlSheet(w, d)` -> `{den, W, H}`, or null

- `w` metres across and `d` down the sheet. Scales in order: 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000.
- The first scale at which it fits, within 1e-6 mm: 400 x 277 mm on its side (`W` 420, `H` 297), else 277 x 400 upright (297, 420). Both fit: on its side.
- Null when it fits at none, or either is not a finite number above 0.

### WO-05 `bimPlMeasure(o)` -> text for a PDF page, or `''`

- `o`: `{den, W, H, unit}`, `W` and `H` the page in points, `unit` `'ft'` or else metres. `''` when `den` is not above 0.
- One line, for a scale of 1:100 in metres (`C` of X is one point on the site, 25.4 / 72 x `den` / 1000, to 10 decimals; in feet divided by 304.8 in place of 1000):

      /VP [<< /Type /Viewport /BBox [0 0 W H] /Name (Plan) /Measure << /Type /Measure /Subtype /RL /R (1:100) /X [<< /Type /NumberFormat /U (m) /C 0.0352777778 /D 1000 >>] /D [<< /Type /NumberFormat /U (m) /C 1 /D 1000 >>] /A [<< /Type /NumberFormat /U (sq m) /C 1 /D 100 >>] >> >>]

## 5. Claude's tasks, and what done means

- **C-10 A press that waits.** `hubHandOff` asks WO-01 every 100 ms, up to 30 s, with one press waiting at a time (a second replaces the first; Escape or leaving
  Building drops it). The status bar says "Wall: opening the building...". `'new'` writes an empty building with `newBuilding` (the project's
  name and levels; two of 3 m when it has one or none), opens it as `bimCraftAppSend` does, and goes on. It is not committed: leaving with nothing drawn leaves the project as it was,
  no Undo step; what is drawn is applied as today. `'stop'` says the tool's own reason. The Building ribbon's tools, pressed while it opens, wait the same way.
- **C-11 The panel a tool opens.** After a press in Building (ribbon, Find a tool, a hand-off), when BimCraft's right-hand tab changed, the palette shows it
  (`bimCraftAppPalette`), and pressing the same tool again does not close it. On a phone it takes the width.
- **C-12 The plan, printed.** In plan: the building, masses, lot and annotation, and context in grey, in parallel projection on white, on WO-04's sheet, the block being
  the lot, or the design with a tenth to spare when there is none; a line under it says project, level, scale, north and date. 200 dpi, JPEG in the PDF, under 3 MB, with WO-05's scale. In 3D:
  the view as on the screen, on white, no scale. PNG is the same picture. No selection, grips or grid. Markup's sheet is the same file. What does not fit at 1:5000 says so.
- **C-13 The site, set up.** `bimSiteSetup()` after Use this lot: the zone (0.3 s), then the ground placed as soon as it comes, then buildings, roads, rail and water when they
  come. GEM-15 is not asked for. One line in the lot's card and the status bar: what came, what is coming, Stop, and what failed with Try again. Each part is one Undo
  step, and none lands in another project or on a site that has moved. An Overpass server gets 12 s before the next is asked. `bimMapPlace` runs WO-03 with null, then the
  zone alone. **Analyze** with no zone asks for it and then runs; if it does not come, its card has the offset to type. A project saved before works the same way.
- **C-14 The browser check**; **C-15 close the phase** as in `TASKS.md`.

**Done when**, from an empty project and with no fact set by the check beforehand:

1. Wall is ready to draw within 5 s of one press, and "Open an IFC first" is never on the page, there or with a building made.
2. A new project where Wall was pressed and nothing drawn is unchanged: no building, no Undo step.
3. Structural Analysis and Daylight Analysis show their panel within 1 s.
4. The plan PDF of the 20 x 20 m building has at least a fifth of the sheet's picture covered by the building at 1:100, white at its corners, and measures 20 m in MarkupCraft, which says it is calibrated.
5. After Use this lot in Philadelphia: zone and ground within 3 s (services answering), Analyze runs with no more input, and Civil opens with the surface.
6. With every service failing: the lot is still used, each failure is named, and Analyze offers the offset.
7. All of it at 390 px. From disk, where Building cannot open, Wall says so as today, and the plan prints.

## 6. Not in this phase

Everything in part 6 of the research note: a start by role, one unit setting, everyday words in Find a tool, a phone view for the site, the calendar, prices, zoning
limits from a district's name. Several levels as a set of sheets (the boards and BimCraft's sheets do that). Drawing walls in the project model without BimCraft.
