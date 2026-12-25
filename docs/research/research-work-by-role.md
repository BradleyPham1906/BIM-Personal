# V374: work by role

Date: 2026-12-25, main at 032caeaa. The owner: "how the architect, engineers (civil, geo, all aspect of engineers, contruction worker, manager,..)
work", then "Write V374 spec". It starts from part 6 of `research-first-press.md`. Plan: `docs/work-orders/v374/`.

A short engineering note, not the twelve-part study of `research-protocol.md`: the shipped build measured, this repository and the sister
apps' own code read, four web searches. No second reader has checked it, and nobody who does these jobs has been asked. No real phone was used.

## 1. The question and the answer

**Question.** V373 made the first press work. Can each person now find their tool, read it in their units, and use it where they stand?

**Answer.** Mostly the tools are there and cannot be found. And on a phone four of the eight apps are off the edge of the bar, and none of the three opened can be seen.

## 2. Measured (`experiments/v374-work-by-role/`, each script with its result)

### e01: 85 everyday words typed into Find a tool, eight kinds of work

- **27 find nothing**, among them punch list, daily log, daily report, submittal, retaining wall, truss, storm drain, manhole, culvert, borehole, bearing
  capacity, groundwater, traverse, electrical, light fixture, plumbing, hvac, sprinkler, gantt, change order, transmittal, safety, checklist.
- **Others find the wrong tool first.** "duct": Deduct, in Takeoff. "outlet": Detention ponds. "pile": Profile view. "panel schedule": Fences. "rfi": Recover a damaged file.
  Letters inside another word rank above a whole word in the description.
- **BimCraft is not in the index at all.** It holds the app's 335 commands and 986 tools of seven sister apps (`tools/craft_tools.py`, `APPS`). BimCraft's
  ribbon has **207 tools** (e03): Duct, Pipe, Electrical, Foundation, Curtain System, Section box, Sheet, Time against the fee and the rest.

### e02: the unit each app shows

All eight sister apps carry the same file, byte for byte (`unit-prefs.js`), and read one key of the browser: `cc-units`, "one choice for every app in this browser".
**Our app never writes it, and has no feet**: metres, centimetres and millimetres only.

| App | Key not set (US English browser) | `m` | `ft-in` | Hears a change while open |
|---|---|---|---|---|
| BIM | feet and inches | m | feet and inches | yes |
| Civil, a new project | US survey feet | m | US survey feet | an open project keeps its own |
| Markup | feet and inches | m | feet and inches | keeps its own |
| Model | feet and inches | m | feet and inches | keeps its own |
| CAD, a new drawing (read in the code) | none | m | inches | an empty drawing does |
| Takeoff (read in the code) | feet and inches | metric | feet and inches | at its next redraw, by its "follow" setting |
| Parts, Detail | their own | | the key is not used for a default (read in the code) | no |

So today an American architect has a site in metres and a building in feet and inches, in one project. One line written by our app cures six of the eight.

### e03, e04: a phone (390 x 664, an iPhone 13 in Safari's frame)

| What | Found | Cause |
|---|---|---|
| **Takeoff, Markup, Model, Detail, and More** | **off the screen**: past the right edge, and the bar does not slide. Parts is cut at 73 %. Home's card Report and price does not open Takeoff either; Find a tool was not tried | the bar was laid out for five tabs (V149); each sister app added one (V309 to V344). `left-shell.css:65`: a row, no `overflow-x` |
| **BIM, Civil, CAD** | they open, **0 % of the page is seen**: our own empty drawer lies over it until it is shut | `bimShellSetTab` takes `collapsed` off for every tab |
| Home | 416 px wide on a screen of 390; the project's buttons are cut off | `.hm-prow`, `.hm-ptools` do not wrap |
| The first visit | a blank grid, 53 controls, 39 of them under 44 px high | nothing asks who is there |
| A daily log or a punch item | only in Markup, on an open PDF, by hidden buttons; and Markup is off the bar | above |

V373's phone check did not see this: it pressed Wall from the tool palette, which shuts the drawer itself (`bim-press.js:117`).

### What is there already, and is used

- **Workspaces** (V347b): six sets of tabs by stage. A role can be a start on one of them; no second mechanism is needed.
- **Workflow** (V350): tasks, calendar, contacts, issue a set, a report binder, all kept in the project.
- **Field** (V224): steps with a photo from the phone's camera, made small; a compass. Kept in the project, with Undo.
- **Offline**: the served app keeps itself for use with no network (`core/offline.js`).
- **Markup's field records**: RFIs, submittals and daily logs pinned on a PDF sheet, kept inside the PDF. Good for the office. A person on site has no sheet open.

## 3. Outside facts

| Fact | Source | Level |
|---|---|---|
| A foot is 0.3048 m exactly for all uses since the end of 2022; the US survey foot stays only for older data | [NIST](https://www.nist.gov/pml/us-surveyfoot), [Federal Register 2020-21902](https://www.federalregister.gov/documents/2020/10/05/2020-21902/deprecation-of-the-united-states-us-survey-foot) | S: search extract, page not opened. 0.3048 is also in the sister apps' own table (P) |
| Civil's feet are US survey feet (1200/3937 m), and its LandXML says so | CivilCraft `units.js`, read | P |
| A daily log usually holds weather, people on site, notes, deliveries, visitors, inspections, photos | [Procore, Daily Log overview](https://support.procore.com/products/online/user-guide/project-level/daily-log/tutorials/daily-log-overview) | S: search extract |
| A finger's target: 24 CSS px at least (AA), 44 the stronger rule (AAA) | [W3C 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) | S: search extract |
| Asking for a role at the start is common advice, but only from people who sell such tools. One teardown saw 63.9 % leave at the question. | [Appcues](https://www.appcues.com/product-adoption-academy/value-first-onboarding/personalize-the-experience-with-custom-recipes), [Synder teardown](https://dashasyn.github.io/synder-prototypes/onboarding-deep-dive) | U: weak, so the question must never stand in the way |

The survey foot differs from the foot by 2 parts in a million: 0.6 mm in 300 m, but over a metre at a State Plane coordinate of 2,000,000 ft. Our app sends metres, so nothing is mixed.

## 4. The alternatives

| Question | Taken | Not taken, and why |
|---|---|---|
| Finding tools | BimCraft's ribbon in the index, and a table of everyday words to tools | A language model: no key, no network. Longer descriptions only: they make the wrong matches worse |
| Units | write the key the sister apps already read; add feet to ours | A setting of our own passed app by app: eight adapters for what one key does |
| Roles | a start, on the workspaces there are | Hiding tools by role: people do more than one job, and a hidden tool is a missing tool |
| Site records | a small list kept with the project | Markup's records: they need a PDF open. Workflow's tasks: no photo, place or day |
| The role question | a strip that asks once and leaves by itself | Home first, or a dialog: it stands between a person and the drawing |

## 5. The owner's decisions

The owner, 2026-12-25: "Go as recommended", all eight.

- **D1 In five parts, each merged on its own:** A the phone, B words, C units, D roles, E on site. A is a repair and comes first. *Recommended.*
- **D2 The role** is asked once, in a strip that can be passed over; eight roles; changed on Home. It sets where you start and hides nothing. *Recommended.*
- **D3 The unit belongs to the project** and every app follows it. A new project takes feet and inches in a US English browser, else metres. Projects you have now stay as
  they are. *Recommended.*
- **D4 With feet and inches, a bare number is inches** (10 is 10"), as in the sister apps. The field says so as you type. *Recommended.*
- **D5 The analysis boards stay metric for now.** About 200 places write square metres by hand. Lengths, areas and heights in Properties, the path, the lot and the mass
  change; the boards say "metric". *Recommended.*
- **D6 Punch items, daily logs and site photos are kept in the project** (its file, this browser). RFIs and submittals stay in Markup, and Find a tool leads there. *Recommended.*
- **D7 Photos are made 1024 px**, twelve to an item. Sharp enough for a defect; the originals stay on the phone. *Recommended.*
- **D8 Claude builds it all**, as V370, V371 and V373. *Recommended.*

## 6. Not found, or left

- **No tool in any app**: heat load, bearing capacity, change order. Find a tool says so in words and offers the nearest.
- BimCraft makes trusses, sprinklers and panel schedules inside other tools; which tool each word leads to is settled in B, in the app, not from its word list.
- **Sharing.** A site worker's punch list reaches the office only as a file. There is no server, and this phase does not add one.
- From the walk before: prices in Takeoff, Philadelphia's FAR and height from the district's name, a larger first mass, the sister apps' welcome cards.

## 7. Still open

- How much a day of photos adds to the project's file: measured in E, before the limit is final.
- Whether iOS keeps the camera's picture upright when it is redrawn: E's check reads one with a rotation mark. A real phone is still needed.
- Whether eight roles are the right eight. The table is data, and changes in one place.

## 8. Sources

This repository at 032caeaa (P): `commands/command-catalogue.js`, `commands/command-map.js`, `hub/craft-search.js`, `tools/craft_tools.py`, `properties/palette.js`,
`ui/home.js`, `ui/workspaces.js`, `ui/tool-palette.js`, `site/field-panel.js`, `workflow/wf-store.js`, `css/shell/left-shell.css`. The vendored sister apps 0.13, read (P):
`unit-prefs.js`, `unit-table.js`, each app's `units.js`, MarkupCraft `records.js` and `field-ui.js`, BimCraft `workspace-bimcraft.js`. The pages in part 3, by search 2026-12-25.
