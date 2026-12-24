# V367 spec: present the design in one press

Research: `docs/research/research-analyze-present.md` (decisions D4 to D6 in its part 6, all as recommended) and
`research-da-report-reference.md` (R3 to R15). Needs V366. Implementation target: local `main`. Written by Claude, 2026-12-24.

## 1. What it does for the user

- **Present design**: one press makes the report, or brings the one there up to date, and shows it full screen.
- The sheets show the design: its key numbers, areas by usage, a drawing of its storeys, an axonometric coloured by usage,
  shadows at three times, elevations and two street views. All drawn from the model, so they follow it.
- What is missing is said once, with the button that gets it: "Get climate and risk: DA-01, SA-04, SA-06".
- The same figures can be put on any board. The same on phone, tablet and desktop, and in a file opened from disk.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/sheets/design-figures.js` | new, right before `sheets/live-sources.js` in `src/index.html` | WO-01 to WO-05, pure | Claude makes the file (C-00); Cline |
| `src/js/engine/sheets/live-sources.js` | changed | the design's fields | Claude (C-10) |
| `src/js/engine/sheets/design-views.js` | new | the pictures and the figures' markup | Claude (C-11, C-12) |
| `src/js/engine/map/terrain-3d.js`, `src/js/engine/sheets/sheets.js` | changed | shadows and perspective in a captured view | Claude (C-11) |
| `src/js/engine/sheets/board-figures.js`, `src/js/engine/sheets/report-build.js` | changed | the figures in the list; the sheets' content | Claude (C-12, C-13) |
| `src/js/engine/sheets/presentation-panel.js` | changed | Present design, what is missing, the shadow day | Claude (C-14) |
| `docs/work-orders/v367/v367.test.mjs` | new | the tests of WO-01 to WO-05 | Claude (done) |
| `tests/e2e/bim_phase367_present_check.mjs` | new | the one browser check | Claude (C-15) |

## 3. Data

- **Nothing new is saved but** `report.study = {date, times}`, the shadow day and its three times. Without it: the project's sun
  date and 9:00, 12:00, 15:00. Every number and picture is worked out when it is shown.
- **The figures**, in the boards' own list, category "The design": `mdl.kpis`, `mdl.areas`, `mdl.stack`, `mdl.axo`, `mdl.shadow`,
  `mdl.elev`, `mdl.street`.

## 4. Functions

ES5. Every function is pure: it never changes what it is given and uses no name from another file. "A number" means
`typeof v === 'number'` and finite.

- **WO-01** `bimDfKpis(d)`: the key numbers, always these six, in this order: `gfa` 'Gross floor area', `units` 'Homes', `storeys`
  'Storeys', `height` 'Height', `far` 'Floor area ratio', `cover` 'Site coverage'. Each `{k, label, v, max, over}`.
  - `d`: `{gfa, units, storeys, height, site, cover, gfaMax, heightMax, farMax, coverMax}`; cover and site in m². d null: all null.
  - A value that is not a number above 0 is null, never 0. far: gfa / site, 2 decimals. cover: % of the site, 1 decimal.
  - `max`: the limit when it is a number above 0, else null. `over`: v above max, both known.
- **WO-02** `bimDfRows(rows)`: the areas by usage: `{rows, total}`.
  - `rows`: `[{name, col, GBA, GFA, NSA, units}]`. Leave out one whose GBA is not above 0. A missing GFA or NSA counts 0.
  - Each row out has those six and `share`, its whole % of GBA. The shares add up to 100: round each down, then give one more to
    the rows that lost the most, the first of equals first.
  - `total`: `{GBA, GFA, NSA, units}`. units is null when no row has a number, a row's too.
- **WO-03** `bimDfStack(levels, W, H)`: the storeys as boxes in a drawing W by H, y down.
  - `levels`: `[{name, elev, h, gross, col}]`. Leave out one whose gross or h is not above 0. None left: `[]`.
  - Widths: the largest gross is W wide, the others in proportion, centred. Heights: the lowest elev is at H, the highest top at 0.
  - `[{name, col, gross, x, y, w, h}]`, lowest first, 2 decimals; col `''` when missing.
- **WO-04** `bimDfViews(b)`: where to look from. `b`: `{x0, x1, y0, y1, z0, z1}`, z growing south. No size in any direction: `[]`.
  - Three of `{k, flat, eye, at}`. H is the height, p half the plan's diagonal, both ways of the diagonal at 45 degrees.
  - `axo`, flat: at the middle; from the south-east, 35 degrees up, 3 * sqrt(p² + H²/4) away.
  - `street-se` and `street-sw`, not flat: at the plan's middle, 0.4 H up. The eye is 1.6 m above y0, p + max(10, 1.2 H) from the
    middle in plan, to the south-east and the south-west.
- **WO-05** `bimDfNeeds(sheets)`: what the report waits for. `sheets`: `[{id, figs: [{ok, say}]}]`.
  - `[{say, sheets: [ids]}]`, each say once, in the order first met, each sheet once. Leave out figures that are ok or have no say.

### Claude's wiring

- **C-10** Fields: `gfa` is the design's GFA by usage, as zoning counts it (D4); with no usage, the building's or the walls' gross. New:
  `gba`, `nsa`, `units`, `height`, `storeys`, `far`, `cover`. `levels`, `level.area` and the Areas by level table read the building's
  levels when there is one. The old alias `gba` of `gfa` goes: a board using it shows GBA from then on.
- **C-11** `bimDvPicture(view, w, h, opts)`: a captured view with shadows at a given date and time (plan), or a perspective, both only
  where asked: no sheet of today changes. Kept per model revision, as map frames are. A time with the sun down says so.
- **C-12** The seven figures, with `bimUsageSummary`, `bimZnCalc` and V366's bodies. The key numbers name what is over its limit.
- **C-13** The report's sheets: DA-01 adds the site plan; DA-02 `mdl.kpis` and `mdl.areas`; DA-03 `mdl.shadow` and `mdl.axo`; DA-04
  `mdl.stack`, `mdl.areas` and the numbers; DA-05 `mdl.elev`; DA-06 `mdl.street`. A report made before keeps what the user arranged;
  **Fill the empty sheets** adds figures only to a sheet that has none.
- **C-14** Present design, in Presentation, in Properties, Building and after Make building; PRESENTDESIGN in the catalogue. It makes the
  report if there is none, runs Analyze design when its result is missing or out of date and the place is set, lists what is
  missing (WO-05), and opens the slide show at DA-01. On a phone the pictures are drawn one at a time.

## 5. Order of the work

V366 first: its bodies, roof and colours are what the pictures show. C-00, WO-01 to WO-05 in any order, then C-10 to C-16.

**Done when:** one press on the podium and tower gives six DA sheets, none empty; DA-02 says 4020 m², FAR 1.34, 30 homes, 40 %; a wall
moved in BIM changes the sheets; the PDF has the same pictures; Undo takes the report away; a 40-storey report opens in under
10 s here.

## 6. Not in this phase

New sheet layouts or title blocks (V174, V175c, V178 have them). The rendered view in the report. Shadows in the axonometric. A
landscape and deep soil table (R11). PowerPoint. The five stages as the app's navigation.
