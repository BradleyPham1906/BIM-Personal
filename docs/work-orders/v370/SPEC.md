# V370 spec: a site from an address

Research: `docs/research/research-site-mass.md` (decisions D1 to D5 and D8 in its part 6, approved as recommended by the owner, 2026-12-25). Implementation target: local `main`.
Written by Claude, 2026-12-24.

## 1. What it does for the user

- Type an address. The lots around it are drawn and the one it is in is marked. Press **Use this lot**, or another lot first.
- The property line is made, and the limits the city publishes are filled in, each with its source. What is missing is listed, to fill.
- Where no free service covers the place, it says so and offers a property line by hand, a file, or a data layer, as today.
- Areas are right after Generate massing: nothing counted twice, nothing left out, nothing of yours deleted unasked.
- The same on phone, tablet and desktop. A file opened from disk works as before; the search needs the internet.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/site-tools/massing.js`, `src/js/engine/sheets/design-views.js`, `src/js/engine/ui/touch-input.js` | changed | C-10: the four faults | Claude |
| `src/js/engine/map/site-lots.js` | new, right after `map/find-open-data.js` in `src/index.html` | WO-01 to WO-04, pure | Claude makes the file (C-00); Cline |
| `src/js/engine/map/site-lots-run.js`, `src/css/shell/site-lots.css` | new | the table of services, the request, the lots drawn, the card | Claude (C-11 to C-13) |
| `src/js/engine/map/data-layers.js`, `src/js/engine/map/find-open-data.js` | changed | C-12: no owners' names kept | Claude |
| `src/js/engine/ui/path-steps.js`, `src/js/engine/ui/path-bar.js` | changed | the Site step's words and buttons | Claude (C-13) |
| `docs/work-orders/v370/v370.test.mjs` | new | the tests of WO-01 to WO-04 | Claude (done) |
| `tests/e2e/bim_phase370_site_check.mjs` | new | the one browser check | Claude (C-14) |

## 3. Data

- **A service** (the table, as data): `{id, name, credit, terms, box:[west, south, east, north], url, kind, keep:{id, address, area}, limits:{district, farRes, far, maxH, feet}}`.
  `keep` and `limits` name the service's own fields; each is optional. `kind` is `arcgis` or `ogc`.

| id | Place | keep | limits |
|---|---|---|---|
| phl | Philadelphia, PWD_PARCELS | `parcelid`, `address`, `gross_area` | from Zoning_BaseDistricts under the lot: `long_code` |
| nyc | New York City, MAPPLUTO | `BBL`, `Address`, `LotArea` | `ZoneDist1`, `ResidFAR`, `CommFAR` |
| nl | Netherlands, PDOK `perceel` | `identificatie_lokaal_id`, none, `kadastrale_grootte_waarde` | none |

- **A lot around the site**: `{i, rings:[{pts:[[x, z], ...], hole}]}`, in the plan's metres.
- **What the property line keeps**: `dataSource = {layer, credit, date, props}`, `props` only what WO-03 gives.

## 4. Functions

ES5. Pure: a function never changes what it is given. No one uses another's name.

### WO-01 `bimSlFor(table, lat, lon)` -> the services for a place

- Those whose `box` holds the point, its edges counted, the smallest box (width x height, in degrees) first. A `lat` or `lon` that is not a number: `[]`.

### WO-02 `bimSlPick(lots, p, reach)` -> `{i, d}` or null

- The lots that hold `p = [x, z]`: inside an odd number of its rings. The one of least area (outer rings less holes), with `d` 0.
- None: the lot whose nearest edge, of any ring, is nearest, when that is within `reach` metres; `d` is the distance. Else null.

### WO-03 `bimSlKeep(props, service)` -> `{id, address, area}`

- Each from the field `service.keep` names, as text, runs of white space made one space, trimmed, at most 120 characters. An empty or
  missing one is left out; 0 is not empty. **Nothing else is ever in the answer.** No `props` or no `keep`: `{}`.

### WO-04 `bimSlLimits(props, service, res)` -> `{district, far, maxH, missing}`

- A number is a finite one above 0, thousands commas allowed; anything else is none.
- `district`: the field's text, or `''`. `far`: with `res` (the residential share, %) at 50 or more, the `farRes` field, else the `far`
  field; under 50 the other way round; null when neither. `maxH`: metres to two decimals; x 0.3048 when `limits.feet`; else null.
- `missing`: those of `district`, `far`, `maxH`, in that order, that were not found.

## 5. Claude's tasks, and what done means

- **C-10 The faults, first and on their own.** (a) Generate massing with a building that masses made goes through V368's update: one
  building, 9000 m2. (b) A generated storey that has been changed is not replaced without asking. (c) Masses with no usage count in
  the floor area beside those with one, at GFA = gross, and the card says how much has no usage. (d) The box dialog and the other
  primitives' are in metres and say so. (e) The cause of V329's "Failed to fetch", found and cured, not hidden.
- **C-11 The lots.** One request around the place (120 m), to the first service of WO-01; a failure says which server and why, with Try again.
  Lots drawn over the map; the one WO-02 gives (reach 30 m) marked. Credit shown.
- **C-12 No owners' names.** Only WO-03's fields are kept with a lot. A parcel layer loaded by hand loses fields whose names say owner,
  mail or value, when it arrives and when an old project is saved.
- **C-13 The Site card.** Find address; the lots; Use this lot; then the limits: those found with their source, those missing as fields. Pressing Use this lot is one undo step.
  With a lot and no limits, Site is done and says `No zoning limits yet`. A lot already there is replaced only when asked.
- **C-14 The browser check**; **C-15 close the phase** as in `TASKS.md`.

**Done when**: from an empty project, a Philadelphia address gives a lot and its district in at most 4 presses after typing, and a New
York one its floor area ratio too; the lot's area is within 1% of the service's; no owner's name is in the saved file; a place with no
service, a server that fails and a page with no internet each say so and leave today's ways; Undo takes the lot and limits back
together; 390 px works by touch. The check answers from recorded replies with made-up owners, so it needs no network.

## 6. Not in this phase

A lot made of several parcels. Limits worked out from a district's name. Other services (one row each, once their terms are read). Any
paid or keyed service. A statement that a design complies: the limits are the city's data, to be checked with the city.
