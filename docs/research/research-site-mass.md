# V370 and V371: a site from an address, and a mass by its numbers

Date: 2026-12-24, main at 2790382d. The owner: "the work flow aint smooth like Giraffe or Snaptrude. the workflow and UI", then, with
the path from Site to Present in one bar and design options built (V364 to V369), "Write next spec". Plans: `docs/work-orders/v370/` and
`v371/`.

A short engineering note, not the twelve-part study of `research-protocol.md`: the method is reading this repository's code, measuring
the shipped build, and asking the open data services from here. Other apps' practice comes from search summaries (level U): it guided
the choice of topic, and no fact in the code rests on it. No second reader has checked this note.

## 1. The question and the answer

**Question.** The path's last three steps are one press each. How far is a new project from its first building?

**Answer.** Far, and in places it goes wrong. The lot must be typed as bearings, or dug out of data layers. The limits stay blank even
where a service publishes them. A mass has no storeys to set. And **Generate massing**, the quickest way to a first mass, can count the
building twice, delete work, or not be counted at all.

## 2. Measured (Chromium, the shipped build; scripts and results in `experiments/v370-site-mass/`)

The lot of e02 is 3000 m2 with FAR 3, 25 m and 60% coverage: 9000 m2 allowed.

| What | Found | Right |
|---|---|---|
| **e02: Generate massing with the building already made** | **18 000 m2: the building and the new storeys are both counted** | 9000 |
| **e02: Generate massing again after changing a storey** | **the changed storey is deleted, without a word** (Undo brings it back) | asked first |
| **e02: Generate massing beside a mass that has a usage** | **the 9000 m2 generated are not in the GFA: it stays 1080** | both counted |
| **e03: Draw a mass, the box dialog, 10 x 10 x 10, OK** | **a cube of 3.5 m**: the dialog's numbers are not metres, and it does not say so | 10 m |
| e02: what is generated | one solid a storey, with no usage: no homes | one mass, homes counted |
| e03: Properties of a mass | length, width, height | storeys too |
| e01: Draw the property line | a dialog for a start point, and a bearing and a distance for each side | the lot picked from a map |
| e01: Philadelphia's lots and zoning, already in the app as layers | 94 lots in 492 ms, 12 districts in 214 ms; then select one, Make property line, open Zoning, Edit, Use | offered by itself |
| e01: the district read from Philadelphia's zoning | `Commercial/Commercial Mixed-Use` (the group) | `CMX-5` (the code): the layer has it as `long_code` |
| code: what a loaded parcel layer keeps in the project file | every field, so **the owners' names** (`owner1`, `owner2`) | the lot's number, address and area |

**The causes, in the code.** `bimMassGenerate` removes every object marked `massing` and never looks at `A3D.bimModel`; it sets
`massing.usage`, a word, not `usage`, which is what counts. `bimDvFacts` takes the untagged area only when nothing at all has a usage.
`openDlg` hands its numbers to a primitive that is drawn at `SCALE=0.35`. These are faults in the shipped app whether or not these phases
are built.

### Does an address find its lot? (e04)

Nine public buildings, five in New York and four in Philadelphia, found by Nominatim (the app's address search): all nine points land
inside a lot. Three of the lots carry another street address (350 5th Avenue is in lot `338 5 AVENUE`). Public buildings on large lots are
the easy case; a small house's point may be in the street. So the app can offer the lot, and the person must confirm it.

### Which services can be used from a browser? (one point each, with an `Origin` header, 2026-12-24)

| Service | Answers | Limits it holds | Terms read | Use |
|---|---|---|---|---|
| Philadelphia, PWD parcels and zoning base districts | 342 and 414 ms | the district's code only | on the item: as is, no warranty (P). Already in the app | yes |
| New York City, MapPLUTO (26v3) | 243 ms | district, residential and commercial FAR | on the item: for information only, no warranty of completeness or accuracy; no licence named (P) | yes, D2 |
| Netherlands, Kadaster through PDOK | 377 ms | none | CC BY 4.0, linked from the service itself (P) | yes, credited |
| New South Wales, cadastre and planning layers | 1.0 to 1.2 s | FSR and zone; the height layer had nothing at the point asked | not found on the services | later |
| New Jersey, North Carolina, statewide parcels | 167 to 403 ms | none | not found | later |
| France, IGN's cadastre | 761 ms | none | the page could not be read from here | later |
| Massachusetts, Pennsylvania, Florida | the addresses tried were wrong or empty | | | not judged |

## 3. How others do it (level U: search summaries, the pages not opened)

- **TestFit:** parcel data and setbacks in one model with the massing, checked against the site's zoning; zoning from a paid service.
- **Snaptrude:** from an empty site to a massing with zoning read and storeys assigned; its massing agent reports the floor count.
- **Giraffe:** areas follow the layout as it changes. Nothing found on how a site is started.

## 4. The cure

**V370, a site from an address.** Type an address. Where a free service covers the place, the lots around it are drawn and the one the
address is in is marked; press it, or another, and confirm. The property line is made, the limits the service publishes are filled in with their source, and
the rest are shown as blanks to fill. Elsewhere, the app says so and offers what it has today. The four faults of part 2 go first.

**V371, a mass by its numbers.** A mass has a number of storeys, with a minus, a plus and Fill to the limit, which says what stops it
(the floor area ratio or the height). Draw a mass puts one on the lot in metres. Generate massing makes one mass for each run of equal storeys, with a
usage, and asks before it replaces work.

## 5. The alternatives

| Way | For | Against |
|---|---|---|
| The lots offered on the map, one confirmed (chosen) | seen before it is used; the wrong lot is one press away from the right one | one press more |
| The address's lot made the site by itself | no press | 3 of 9 lots had another address: a wrong site looks right |
| Zoning limits worked out from the district's name | fuller | each city's code is a table of exceptions; a wrong limit is worse than a blank |
| A paid parcel or zoning service | the whole country | against the owner's rule: free and keyless only |
| Storeys as a field on the mass (chosen) | what people think in; the height follows the usage's floor to floor | a shape that is not straight up is refused |
| Storeys as separate solids (today) | each can be moved | 20 storeys are 20 things to change |

## 6. Decisions for the owner

- **D1** Two phases: V370 the site, V371 the mass. The four counting and size faults are fixed first of all, on their own. *Recommended.*
- **D2 (V370)** Start with Philadelphia, New York City and the Netherlands. Others join as one row of a table, once their terms are
  read. New York names no licence and gives its data for information only; the app would credit it and say so. *Recommended.*
- **D3 (V370)** The lot found is offered and marked; you confirm it with one press. *Recommended.*
- **D4 (V370)** Owners' names and values in public parcel records are never kept: only the lot's number, address and area. In projects
  already saved, they are dropped when the project is next saved. *Recommended.*
- **D5 (V370)** Only limits a service publishes are filled in, each with its source. The rest stay blank, and Site still counts as
  done: its card says what is missing. *Recommended.*
- **D6 (V371)** Generate massing fills the GFA allowed, with the usage from the zoning's residential share, as one mass for each run of
  equal storeys. If you have changed the last ones, it asks first. *Recommended.*
- **D7 (V371)** Storeys are set in the Mass card and in Properties; a mass that is not straight up keeps its height only. *Recommended.*
- **D8** Claude builds both, V370 first. *Recommended.*

## 7. Still open

The owner, 2026-12-25: "Go." D1 to D8 as recommended.

- The height limit where only a map of heights exists (New South Wales): the layer answered with nothing at the one point asked.
- A lot made of several parcels: the first release takes one; joining them comes later.
- The check of V329 that fails now and then on main ("wasm streaming compile failed: Failed to fetch"; the page then loads it another
  way). Seen on main before V368 too. Likely, not proven: the check sends the building to
  the BIM page a second time while that page is still loading, which cancels the download. V370's C-10 finds out.

## 8. Sources

- This repository at 2790382d: `site-tools/massing.js`, `site-analysis/zoning-envelope.js`, `map/data-layers.js`, `map/find-open-data.js`,
  `properties/map-address-site-data.js`, `bim/usages-live-areas.js`, `sheets/design-views.js`, `ui/touch-input.js`, `core/objects-save.js` (P).
- The services themselves, asked on 2026-12-24 (P): [Philadelphia parcels](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/PWD_PARCELS/FeatureServer/0),
  [Philadelphia zoning](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Zoning_BaseDistricts/FeatureServer/0),
  [MapPLUTO](https://services5.arcgis.com/GfwWNkhOj9bNBqoJ/arcgis/rest/services/MAPPLUTO/FeatureServer/0),
  [PDOK Kadastrale Kaart](https://api.pdok.nl/kadaster/brk-kadastrale-kaart/ogc/v1).
- Search summaries, 2026-12-24 (U): [TestFit Urban Planner](https://testfit.io/product/urban-planner), [Snaptrude, the first hour](https://www.snaptrude.com/blog/first-hour-in-snaptrude).
