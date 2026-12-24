# V366 and V367: from the building to its analysis and its report

Date: 2026-12-24, main at 7cf2e2b3. The owner: "the work flow aint smooth like Giraffe or Snaptrude", then "Write next spec",
the last two steps of Site, Mass, Building, Analyze, Present. Plans: `docs/work-orders/v366/` (Analyze) and `v367/` (Present).

A short engineering note, not the twelve-part study of `research-protocol.md`: the method is reading this repository's code
and measuring it. No new outside source was read. What a DA report holds is in `research-da-report-reference.md`, read from
pictures (level U). No second reader has checked this note.

## 1. The question and the answer

**Question.** Once a mass is a building, do the analyses and the report still describe the same design?

**Answer.** No. The areas, FAR and coverage do (V364). The sun, solar and wind results do not, and the report cannot see the
building. The worst is a wrong number shown as good: a board's "roofs' solar yield". Both have a small cause and a small cure.

## 2. Measured (e01, e03: Chromium, the shipped build; one design, as masses and then as the building made of them)

A 40 x 30 x 4.5 m podium and a 20 x 20 x 24.8 m tower on a 60 x 50 m lot at 40 N, 75 W. By hand: facade 2614 m², roof 1200 m².

| What | Masses | Building | Right |
|---|---|---|---|
| GBA, GFA, height, coverage | 4400, 4020, 29.3, 1200 | the same | the same |
| Solar: facade studied | 2614 m² | 5403 m² | 2614 m² |
| Solar: roof studied | 1600 m² | 4555 m² | 1200 m² |
| Solar: the roofs' year | 1171 MWh | 2848 MWh | about 2031 MWh (e02) |
| Board: the roofs' solar yield | 1171 MWh | **4019 MWh, not marked out of date** | about 2031 MWh |
| Sun hours: plan covered by buildings | 1184 m² | 438 m² | 1200 m² |
| Ground with 6 h of sun | 99.3 % | 96.7 % | not worked out |
| Colour by usage | both coloured | none of its 45 parts | by level |
| Board: gross floor area | Not available | Not available | 4020 m² |
| Board: levels, rooms | 1, 0 | 1, 0 | 9 |

With a 40-storey tower the board's yield goes from 1165 to 9340 MWh a year: eight times too much.

The report made from that building: DA-04 "Buildings and schedule" reads "Gross floor area not available, Levels 1, Rooms 0"
and has no picture; DA-06 "Perspectives" is an empty page; DA-03 "Model and shadow studies" has no model and no shadow. Only
the zoning diagrams show anything of the design. DA-01 waits for climate data and does not say so in one place.

## 3. Why (read in the code)

- `bimSolarTargets` and `bimSolarOccluders` (`analysis/simulation.js`) take every solid. A building is 45 parts, so the inside
  faces of its walls count as facade and every floor counts as roof.
- `bimSolarFace` takes one point at a face's centre. The podium's roof has its centre under the tower, so all of it reads
  as shaded. That is wrong for masses too.
- `bimLiveSolar` (`sheets/live-sources.js`) adds `o.solar.roofKwh` over all objects, the hidden masses' old values included,
  and never asks whether the study is out of date.
- MAKEBUILDING makes no roof, so the sun falls through the top.
- `bimLiveGfa` reads the app's own walls (`bimLevelAreas`), not the usages or the building.
- `bimLensValue` reads `o.usage`, which a building part does not have.
- `BIM_RPT_CONTENT` gives DA-04 and DA-06 no figure. `paint()` draws no shadow in a captured view
  (`map/terrain-3d.js`, `if(!capMode)drawSunShadows`), and `bimResolveViewportSource` refuses a perspective.
- Wind: the grid is coarsened to 60,000 cells. For the 124 m tower a cell is 39.4 m and **no cell is solid**: the wind blows
  through (e02). Each part is also taken as its convex outline, so an L is filled in.

## 4. The cure for Analyze, measured (e02, Node 22, the shipped core)

One closed body for each run of levels with the same outline, from BimCraft's own level outlines; faces cut into cells; a
cell that touches another body left out.

| Design | Bodies | Cells of 3 m | Facade | Roof | The roofs' year | Time |
|---|---|---|---|---|---|---|
| Podium and tower, bodies | 2 | 3152 | 2614 m² | 1206 m² | 2037 MWh | 44 ms |
| The same, masses cut the same way | 2 | 3152 | 2614 m² | 1206 m² | 2037 MWh | 99 ms |
| 40 storeys | 1 | 7936 | 11,904 m² | 576 m² | 1165 MWh | 32 ms |
| L of 8 storeys | 1 | 2576 | 2976 m² | 576 m² | 1165 MWh | 112 ms |

Mass and building agree exactly. From 3 m to 0.75 m cells the year changes by 0.3 % (2037 to 2031) and the time from 44 to
586 ms, so 3 m is enough. (Times are one run each.) The bodies add 56 to 114 characters to the project.

**A roof (e04).** The core's roof refuses a pitch of 0. A concrete floor with an offset, at the top of the walls, works: its top
is at 29.3 m and every level's area is unchanged. Under the tower the podium's roof and the tower's first floor lie in one
place, so BIM's own takeoff counts that 400 m² of slab twice.

## 5. Alternatives

| Choice | For | Against |
|---|---|---|
| Study the parts, leave out inside faces by rays | no new data | 200 to 8000 parts; a window or a gap lets rays in |
| Keep the hidden mass and study that | nothing to build | wrong after the first change in BIM |
| **Bodies from the level outlines** | follows BIM; same numbers as the mass; 0.03 to 0.1 s | no windows, balconies or pitched roof in the body |
| Report pictures taken by hand | exists | each change means taking them again |
| **Report figures drawn from the model** | always current; one press | needs shadows and perspective in captured views |

## 6. The owner's decisions (2026-12-24: "Go as recommended", all seven)

| | Question | Recommended |
|---|---|---|
| D1 | What do the sun, solar and wind studies read of the building? | Its closed bodies, not its parts |
| D2 | Cut faces into 3 m cells, for masses too? Solar numbers of today's projects will change, some a lot | Yes: today's are wrong |
| D3 | Does Make building add flat roofs? | Yes: a 200 mm slab, not counted as floor area. This reverses V365's D6 ("no roof"): the sun studies need a closed top |
| D4 | Which gross floor area does a board show? | GFA as zoning counts it (4020), with GBA (4400) as its own field |
| D5 | Shadow studies on DA-03 | 9:00, 12:00 and 15:00 on the project's sun date, both changeable |
| D6 | Perspectives on DA-06 | Two street views made by the app, marked "not to scale"; each can be changed to a saved view |
| D7 | Who builds it? | Claude, both phases, as V364 and V365 |

## 7. Still open

- Answered by V366 (C-13): Ladybug's yearly radiation takes 1.0 to 1.2 s on 1792 cells (the first run) and 0.3 s on 3152; sun hours on
  3152 cells 0.06 s. (One run each, in the container's browser, with the engine and the weather file already loaded.) No coarser cell is needed.
- A finer wind grid has not been timed on a real graphics card. Until then a building too slim for the grid is refused.
- A building drawn by hand in BIM with open walls has no outline: it is studied by its parts, and the study says so.
- Making the five stages the app's main navigation is not in either phase: it would change the ribbon the owner chose.
