# V373: the first press works

Date: 2026-12-25, main at 65a4ea92. The owner: "i want u to going through this app like a real user. how the architect, engineers (civil,
geo, all aspect of engineers, contruction worker, manager,..) work", then, of the faults found, "Write the spec first". Plan:
`docs/work-orders/v373/`.

A short engineering note, not the twelve-part study of `research-protocol.md`: the method is using the shipped build as each role would,
measuring where a press fails, and reading this repository's code and the two sister apps' own. No second reader has checked it, and
Claude played the roles: a real architect or site worker would find more.

## 1. The question and the answer

**Question.** Seven people open the app to do one job each. What stops them?

**Answer.** Not missing tools. Five places where a tool that is there refuses, hides, or hands on an empty page. Each has one cause.

## 2. Measured (Chromium with software graphics; `experiments/v373-first-press/`, script and result)

| What | Found | Cause |
|---|---|---|
| **Wall in a new project** | after 2.3 s: "Open an IFC first." | a new project has no building file, and Building has nothing open to draw in |
| **Any building tool while Building opens** | greyed, "Open an IFC first", until 2.2 s after the press, with a building in the project. A tool pressed from the project model shows that message | `hubHandOff` presses as soon as the page is ready (`A3D_BCA.ready`); the building opens 0.7 s later |
| **Structural Analysis** | nothing is seen, for 12 s | it does open: BimCraft's Analysis tab, in its right column, which our app hides. `bimCraftAppPalette` shows it, and nothing calls it. The same holds for every tool that opens a tab there (Daylight Analysis too) |
| **Plan as PDF, and the sheet sent to Markup** | 468 light pixels of 874 984: the grid, no building; 96 % black | `bimExportPDF`, `bimExportPNG` and `markupCraftAppPlanPdf` copy the drawing canvas; the model is on the graphics canvas under it. Save image joins the two and has 275 954 |
| ... and its scale | none: Markup says "Not calibrated" | the page is a picture of the screen, in perspective |
| **Analyze after Use this lot** | "Set the site UTC offset first"; Site stays "Start with the address" | the address gives latitude and longitude (`bimMapPlace`); the time zone comes only with the climate data |
| **The site after Use this lot** | no ground, no neighbours, and nothing says so. Civil then has no surface; the sun study has no shadows from next door | they are one command (CONTEXT) that nobody is offered |

### The surroundings, timed (the same lot, four runs)

| Part | Service | Answered after | Size |
|---|---|---|---|
| Ground, 3DEP | elevation.nationalmap.gov | 0.2 s | 67 KB |
| Measured heights, bridges | services.arcgis.com | 0.2 to 0.5 s | 25 KB |
| Canopy and surface heights (GEM-15), with its datum grids | storage.googleapis.com, cdn.proj.org | 0.3 to 1.5 s | **5.1 MB** |
| Buildings, roads and rail, OpenStreetMap | three public Overpass servers, one after another | 9.4 s once, later or never otherwise | 72 KB |
| **All placed** | | **15.2 s, 32.9 s, over 45 s, over 45 s** | 5.3 MB |

The ground is here in a fifth of a second and waits for the slowest server in the list. Of the 173 building heights, 137 came measured from the
city and 1 from the 4.8 MB surface file.

### What works (tried, not assumed)

- An empty building of one level, written by BimCraft's own `newBuilding` (2 KB; the app already loads it for Make building), opens with
  Wall on after 0.5 to 0.6 s.
- Open-Meteo gives a place's time zone in 0.3 s and 184 bytes, with no key, and allows browser use (Philadelphia, Amsterdam; a third call
  was cut off by the network here). It is the service the climate data already comes from.
- MarkupCraft reads a PDF page's own scale (`pdf-read.js`, `calFromMeasure`: the page's `/VP` with a `/Measure`), and writes the same.
- The boards already draw the model in parallel projection on white (`bimDvPicture`, V367), the building with it.
- Civil's code takes the site's ground by itself when it opens (`civilCraftAppSyncIn`). Not seen here with real ground: C-14 checks it.

## 3. The cure

1. A building tool waits for the building. With none, it starts an empty one with the project's levels and carries on.
2. A tool that opens a panel in Building shows that panel.
3. A plan is printed as a plan: parallel, on white, at a standard scale on an A3, with the building, and Markup knows the scale.
4. Use this lot brings the time zone, then the ground, then the neighbours, each as it arrives, and says what it is doing.

## 4. The alternatives

| Way | For | Against |
|---|---|---|
| An empty building started by the tool (chosen) | one press and you draw | the wall type and units are the defaults; both change later |
| BimCraft's New building form, opened by itself | the person chooses | the form is what stopped the architect |
| The project model's own walls again | no wait | the owner gave the building to BimCraft (2026-12-05) |
| The plan at a scale (chosen) | a drawing one can measure | no longer the exact picture on the screen; Save image still is |
| Joining the two canvases, as Save image does | smallest change | black paper, perspective, no scale |
| The surroundings by themselves, without GEM-15 (chosen) | about 0.2 MB in place of 5.3 | 1 height in 173 is assumed; CONTEXT still brings it |
| A button for the surroundings | nothing unasked | the step everyone missed stays a step to know about |
| All Overpass servers asked at once | the fastest wins | three times the load on free public servers |

## 5. Decisions for the owner

The owner, 2026-12-25: "Build V373". D1 to D5 as recommended.

- **D1** Wall, or any building tool, in a project with no building starts an empty one with the project's levels, without a form. It becomes
  part of the project only once something is drawn. *Recommended.*
- **D2** In plan, the PDF and the sheet for Markup are a true-scale plan on a white A3. In 3D they are the view as you see it, on white, with
  no scale. PNG is the same. *Recommended.*
- **D3** Use this lot brings the time zone, the ground and the neighbours by itself (about 0.2 MB), with a Stop. The site's position goes to
  the services in the table above and to Open-Meteo, as CONTEXT and the climate data send it today. *Recommended.*
- **D4** An offset you typed yourself is never replaced. A zone the app found is, when the site moves. *Recommended.*
- **D5** Claude builds it all, as with V370 and V371. *Recommended.*

## 6. Found on the walk, and left for V374 or later

A start by role; one unit setting across the apps (metres, feet and inches, US feet today); everyday words in Find a tool (punch list, daily
log, submittal, retaining wall and electrical find nothing); a simple phone view for the site; dated tasks missing from the Workflow calendar; prices in
Takeoff; Philadelphia's FAR and height from the district's name; a larger first mass on a lot with no limits; the climate panel empty on the
first board; the sister apps' welcome cards over linked work.

## 7. Still open

- How a tool in Building is known to be off for its own reason and not because nothing is open: C-10 reads BimCraft's Close button.
- Where neither 3DEP nor Overpass answers: what came is kept, the rest is named with a Try again.

## 8. Sources

- This repository at 65a4ea92 (P): `hub/hub.js`, `bim/bimcraft-app.js`, `ui/ribbon.js`, `annotation/annotation-pick.js`,
  `markup/markupcraft-app.js`, `ui/zoom-window-save-image.js`, `sheets/design-views.js`, `map/surroundings-3d.js`, `map/site-lots-run.js`,
  `properties/map-address-site-data.js`, `site/sun-position.js`, `civil/civilcraft-app.js`.
- The vendored sister apps, read (P): BimCraft 0.13 `workspace/engine.js`, `workspace/commands.js`, `new-model.js`; MarkupCraft 0.13
  `pdf-read.js`, `pdf-write.js`.
- The services themselves, asked 2026-12-25 (P): [Open-Meteo](https://api.open-meteo.com/v1/forecast?latitude=39.95&longitude=-75.16&timezone=auto)
  and those in part 2.
- The PDF standard's measure dictionary was not opened. The dictionary written is the one MarkupCraft writes and reads.
