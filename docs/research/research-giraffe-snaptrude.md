# Giraffe, Snaptrude and this app: features, screens and how smooth each one is

Date: 2026-12-25, main at 9887dc67. The owner: "Lets evaluate to see how our app compare to giraffe, snaptrude. Whats our gap? Can we
improve our UI to be like them since they are very smooth on their app in term of user experience", then "yes start the in-depth
comparison now", then "I felt like this is not enough. For both of these apps please check their docs and videos on youtube to compare
their UI/UX and features". The question and hypotheses were written first: `research-giraffe-snaptrude/00-question.md`. Scripts and raw results:
`experiments/giraffe-snaptrude/`. Nothing in the app was changed.

Levels: **M** measured here; **P** read in the maker's own page; **S** a dependable second-hand source; **U** a search summary, a pointer
only. A maker's claim about itself is P for what it says, not for whether it is true.

## 1. Abstract

**Question.** Where is this app behind Giraffe and Snaptrude, and can its interface be made as smooth?

**Answer.** Yes, and most of the work is in the interface. The app is not slow: with 100 plain boxes, 95 % of the frames of a drag take 17 ms
or less. It has 25 of the 36 feature lines compared and part of 5. What makes it feel rough is what the hand meets. At site scale a rotate
ring or another handle takes the drag on 65 of 148 points of the building itself, and 43 of those drags tilt it, by up to 38 degrees. Nothing
lights up before a press. No length or area is written on the building. One number typed during a plain drag is not used. A right click opens nothing. In
Giraffe's and Snaptrude's own recordings those moments are where the smoothness is (4.8). The first screen also shows 110
controls, against about 57 to 63 on Snaptrude's, with 23 % of the height above the drawing against 6 %. The app lacks two large things the
others have: people working together live, and an assistant that reads a brief or the zoning.

**Recommendation.** First the moments of the hand: safe dragging, a light under the pointer, lengths on the building, one typed number, a right-click
menu. Then V375 (already specified: limits filled in and a first building that uses them), a simple first screen, a clearer drawing, and
ready-made templates. Live sharing and AI are separate decisions: each needs a service with a running cost.

## 2. The hypotheses

| | Hypothesis | Outcome |
|---|---|---|
| H1 | Not slow: under 33 ms a frame with 100 masses | **Held, just.** 95 % of frames: 17 ms dragging, 33 ms orbiting; no task over 50 ms. Plain boxes (M, e03) |
| H2 | At least three times the controls of their screens | **Failed.** 110 against about 63 for Snaptrude: 1.7 times. No whole working screen of Giraffe's was found to count |
| H3 | Over 10 % of presses on a selected mass do something other than move it | **Held at site scale, failed close up.** Three steps out, a handle takes 65 of 148 points of the building itself (44 %) and 43 drags (29 %) tilt it over 1 degree (M, e05). Close up 6 of 74, in plan 4 of 63, counting handles beside the building (M, e02) |
| H4 | Address to report with no dead end | **Failed, but the path can be finished.** Both cities reached six boards in 12 to 13 presses. Analyze stopped to ask for the hours from UTC in both. Austin has no lot, and the Site step stays "not started" (M, e01) |
| H5 | We have or partly have at least 70 % of the lines that matter | **Held.** 30 of 36, 83 %. The lines were chosen by us, which favours us |
| H6 | Users praise ease of use most | **Not decided.** Too few reviews exist |
| H7 | Both moved toward fewer things on screen | **Half.** Giraffe did in part, and also added floating panels. Snaptrude's 2026 releases show no such move |

## 3. Method

- **Our app:** the shipped `canvas_v10.html` in Chromium, by mouse and keyboard, no graphics card: e01 the whole path in two cities, e02
  drags sampled on a 13 by 11 grid, e03 frame times with 1, 100 and 500 masses, e04 the first screen at four sizes, e05 the small moments of 4.8.
- **Their apps:** not used signed in. Claude opens no accounts for the owner. About 420 of their help, release and blog pages were
  collected on 2026-12-25; about 40 were read in full or in the part that matters, and the rest searched by word. The titles of all of them were read as a list of features.
- **Their recordings:** about 180 of the short screen recordings in their help pages and Giraffe's changelog were downloaded; 48 were looked at as
  stills, for viewing only, none committed. Some of Giraffe's show versions before 6.
- **YouTube:** both channels' lists of videos were read. YouTube refused downloads here, asking for a sign-in, and that was not worked round.
  With the owner's own key, Google's Gemini then watched 30 of the videos (4.9). Five would not open for it. The long webinars were left out.
- **Others' opinions:** seven searches (level U), then the pages themselves where they opened. G2 and Software Advice refused (403),
  Canadian Architect refused (403), and Capterra's page for Giraffe opened with no reviews found on it.
- **Second reader:** see part 13.

Searches: Giraffe and Snaptrude reviews, three ways; "Giraffe Technology urban design software review ... limitations"; "Snaptrude review
... limitations slow curved geometry Revit export problems"; "Canadian Architect AI tools review Snaptrude ..."; "Giraffe.build or
Snaptrude vs TestFit vs Autodesk Forma user opinion forum ...".

## 4. Findings

### 4.1 Speed: we are fine (M, high confidence for the comparison between our own sizes)

| Masses | Drag, median / 95 % | Orbit, median / 95 % |
|---|---|---|
| 1 | 17 / 17 ms | 17 / 17 ms |
| 100 | 17 / 17 ms | 17 / 33 ms |
| 500 | 17 / 33 ms | 33 / 33 ms |

The browser caps at 60 frames a second, so 17 ms is as good as it can show. Plain eight-corner boxes, one of them dragged; no map or
terrain. The pointer moved in about a third of the frames, so the median flatters; read the 95 % figure. Neither maker publishes
frame times, so "faster than them" cannot be said. Snaptrude asks for Chrome, 16 GB of memory and 4 GB of graphics memory [S1]; Giraffe
caps a project at 10,000 shapes [G1].

### 4.2 Dragging is the largest fault (M, high)

Selecting a building draws every handle at once: three arrows, three flat squares, three rotation rings, a screen ring, scale boxes and a
centre square (`gizmo/transform-gizmo.js`, `gizmo/gizmo-handles.js:36`). They stay the same size on screen while the building shrinks.

| View (e02) | Points on the mass or a handle | Slid flat | Tilted | Other |
|---|---|---|---|---|
| 3D, as it opens | 74 | 66 | 5 | 1 lifted, 2 nothing |
| 3D, three steps out (site scale) | 21 | 11 | **8** | 2 lifted |
| Plan | 63 | 59 | 0 | 3 turned, 1 resized |

Those counts include handles beside the building, and "tilted" there means by any amount. e05 asks the stricter question, three steps out, on a finer grid: **of
148 points on the building itself, a handle answers at 65 (44 %). 43 of those drags, 29 % of the building, tilt it more than one degree:
half of them by over 11 degrees, the worst by 38,** for a drag of 42 pixels. The rings do what they are made for; the fault is that they lie over the
building and answer first. No undo was seen to fail, though undo was not tried where nothing earlier was left to undo.

What the others do (P):
- **Giraffe:** drag moves; rotating starts just outside a corner of a box drawn around the shape [G2]. Editing points used to be the
  default and accidental clicks changed shapes ("more than a dozen conversations"); 6.0 made move and scale the default [G3].
- **Snaptrude:** drag moves on the ground in a 3D view, or upright when the view is almost edge-on [S2]. Rotating is its own tool, and Spacebar turns a quarter [S3].

Neither help page describes tipping a building over by an ordinary drag.

### 4.3 The first screen (M for ours; an estimate for Snaptrude's)

| Screen | Controls | Under 24 px | Drawing's share | Height above the drawing |
|---|---|---|---|---|
| Large desktop, 1920 x 1080 | 124 | 67 | 66 % | 203 px |
| Laptop, 1440 x 900 | 110 | 53 | 58 % | 203 px |
| Tablet, 820 x 1180 | 103 | 5 | 66 % | 256 px |
| Phone, 390 x 664 | 38 | 7 | 61 % | 105 px |

On the laptop five rows sit above the drawing: menu, project tabs with the path, ribbon tabs, ribbon tools, views. "Site" is written seven
times and "Project model" five. Text comes in eight sizes from 9 to 15 px. The phone is the calmest of the four. A new project opens on an empty
dark grid, in plan.

**Snaptrude** [S4, and its home page picture, counted by eye: about 63]: four modes at the top, one row of 16 tools, views at the left,
areas at the right, a search box at the bottom. **Giraffe** [G4, G5]: a menu bar, saved layouts as tabs, one drawing toolbar over the map,
a command search (Space or Ctrl+K). 6.5 removed the bottom bar for "more room for the map" [G6].

**Measured the same way from a recording of its working screen** (help page 11114145): about 57 controls, 64 % of the picture is drawing, and 6 % of
the height is above it. Ours at laptop size: 110, 58 % and 23 %. The two shares of drawing are close; the weight at the top is not.

So the difference is less the number than the order: theirs has one row of tools and one place to change stage. Ours has three rows of tabs that
overlap (ribbon tabs, views, the path).

### 4.4 The same job, address to report

Ours is measured. Theirs is the order their help gives, not timed.

| Step | Ours (M) | Giraffe (P) | Snaptrude (P) |
|---|---|---|---|
| Start | An empty grid, or the Site step | Home: a template, units, then location [G7] | Import Site, or draw [S5] |
| Address | Found in 0.3 s | Search in the same window [G7] | Search in the import window [S5] |
| Lot | One press in Philadelphia; none in Austin | Pick a parcel, draw, or drop a pin [G7]; needs a parcel layer | Up to 30 parcels, US and Canada [S5] |
| Limits | District CMX-4 found; ratio and height left blank | AI can research a US site's zoning [G8] | AI table with a confidence for each value [S6] |
| First building | No limits known, so the fallback: a 20 m square of 4 storeys | Draw with a usage; areas and homes at once [G9] | Draw, raise, split into storeys [S6] |
| Model for construction | One press, about a second: 5 floors, 20 walls, a roof | IFC out [G10] | Sketch to BIM (paid) [S7] |
| Sun | Stopped for the hours from UTC, then done | Shadows, compare, sun hours [G11] | Sun hours, shadow, daylight [S8] |
| Report | Six boards in 0.3 s; 2 still missing data | Paper: sheets linked to the model [G12] | Present mode: sheets, PDF [S4] |

Philadelphia: 13 presses, 34 keys, 45 s, most of it the test's own fixed waits. Austin: 12 presses, 21 s. The time zone service answered "busy" (429) both
times. This test machine shares its address with others, so the owner may not see it; the app then let the hours be typed and went on.

The first building uses the limits when they are known (`site-tools/mass-numbers-run.js:181-206`). Here none were, so on a very large civic lot (the
Parkway Central Library's) it covered 2.3 %. That is one unusual lot, not the rule.

**Seen on the way (M):** the save notice covers the ribbon; "The lot is drawn" stayed open over the drawing through the Mass and Building
steps; street lines are drawn with every corner point showing, which hides the map; the new building is small and grey among them; the
floor grid shows through the building in 3D; an Explode button floats with nothing selected; two report boards open mostly empty.

### 4.5 Features, line by line

Ours: **yes**, **part** or **no**. "Not found" means not in the pages read, which is not proof that it is missing.

| # | Line | Ours | Giraffe | Snaptrude |
|---|---|---|---|---|
| 1 | Find an address | yes (e01) | yes [G7] | yes [S5] |
| 2 | Pick the lot | part: Philadelphia, New York City, the Netherlands (`map/site-lots-run.js:36-43`) | yes, from its parcel layers [G7] | yes, US and Canada [S5] |
| 3 | Zoning limits found for you | part: where the city's service publishes them | yes, by AI, US [G8] | yes, by AI [S6] |
| 4 | The shape you may build in | yes (`site-analysis/zoning-envelope.js:480`) | yes [G13] | yes [S9] |
| 5 | Ground and neighbours in 3D | yes (`map/terrain-3d.js`, `surroundings-3d.js`) | yes [G14] | yes [S5] |
| 6 | Cut and fill | yes (`map/site-bar.js:64`) | yes [G14] | yes [S5] |
| 7 | Draw a mass, live areas and homes | yes (e01) | yes [G9] | yes, areas [S10] |
| 8 | Push and pull a face | yes (`editing/`) | yes [G15] | yes [S11] |
| 9 | Type a distance while dragging | yes (`gizmo/gizmo-handles.js:755`) | yes [G2] | yes [S2] |
| 10 | Set height by storeys on the drawing | part: in the card and Properties | yes, handles [G6b] | part: by story [S4] |
| 11 | Floors and use shown on the mass at once | part: colour by use is a choice; no floor lines | yes [G9, pictures] | yes [picture] |
| 12 | Ready-made templates | part: saved by you, none ready (`assets/templates.js:21`) | yes: three kinds [G16] | part: templates you make [S12] |
| 13 | Parking laid out | yes, in the Civil mode (`hub/craft-tools.js:71`); the step path only counts it. **Built: V396** | yes [G17] | yes, by an app and its agent [S22, S23] |
| 14 | Cut land into lots | no automatic split; lots can be drawn one by one (`site/property.js:225`). **Built: V397** | yes [G6] | not found |
| 15 | Room list with target areas | yes (`bim/program-io.js`) | part: usages and a spreadsheet [G18] | yes [S10] |
| 16 | What must be near what | yes (`bim/interiors-model.js:164`; scoring under way, v354) | not found | yes, paid [S13] |
| 17 | Rooms laid out for you | yes (`bim/program-layout.js`) | part: apartments on a floor, beta [G29] | yes, paid [S13] |
| 18 | A mass turned into a building | yes (e01) | part: IFC out [G10] | yes, paid [S7] |
| 19 | Walls, doors, stairs, roofs edited | yes | no; apartments and facades by app, beta [G29] | yes, paid [S7] |
| 20 | Structure, steel, civil | yes (the sister apps) | part: terrain | part: columns and beams, paid [S24] |
| 21 | Quantities | yes (Takeoff mode) | yes, areas [G18] | yes, paid [S14] |
| 22 | Costs and returns | yes (`bim/proforma.js`) | yes [G18] | yes: cost, and a pro forma app [S14, S22] |
| 23 | Sun hours and shadows | yes (e01) | yes [G11] | yes [S8] |
| 24 | Wind, energy, climate | yes (`analysis/wind-panel.js:87`, Ladybug) | not found built in | **no**, its maker says so [S15] |
| 25 | Options in one project, compared | yes (`history/options.js`, `ui/path-bar.js:142`) | yes [G19] | yes [S16] |
| 26 | Sheets to scale, PDF | yes | yes [G12] | yes [S4] |
| 27 | A report made in one press | yes (e01) | not found | part: diagrams and a documentation app [S22, S25] |
| 28 | Pictures made by AI | no | yes [G8] | yes [S4b] |
| 29 | Several people editing live | **no** in the web edition; the sister apps describe sessions on an office network, by the desktop Studio | yes, last save wins [G20] | yes, its maker says [S15] |
| 30 | Send a view link | yes, a copy inside the link itself (V401) | yes [G21] | yes, viewers only [S17] |
| 31 | An assistant that works on the model | **no** in the web edition; the sister apps describe one by MCP, by the desktop Studio | yes, and by MCP on Teams and Enterprise [G8, G30] | yes [S6] |
| 32 | IFC and DWG | yes (`bim/bimcraft-app.js:144`, `io/dwg-io.js:13`) | DWG and DXF in; IFC and DXF out [G10, G22, G28] | yes, paid [S18] |
| 33 | Open a Revit file | **no** model, IFC only; a window about the file, with the way to an IFC (V400) | no, through glTF [G23] | yes, to 150 MB, paid [S19] |
| 34 | Go back to an earlier version | yes (`history/`, `workflow/wf-store.js:103`) | yes, Team plans [G24] | not found |
| 35 | Works with no connection | yes, drawing and saving (`core/offline.js:42`); not maps or address search | not found; warns when it cannot save [G20] | not found |
| 36 | Full app on a phone | yes (e04) | part: a look and save app, Enterprise [G25]; the full app refuses phones | not found; Chrome on a computer is what it tests [S1] |

Ours: 25 yes, 5 part, 6 no. "Not found" means searched by word in all the pages saved; five earlier "not found" entries for Snaptrude were
wrong and were corrected by the second reader.

**In their help and not among the 36.** Giraffe: finding parcels across a county from a sentence, with a pipeline board; a public page for a
proposal; rules drawn as a flow or a script; rent comparisons; Excel workbooks inside the project; saved layouts of panels. Snaptrude: an agent that is sent
a brief, an RFP or a marked-up view; answers from a firm's past projects; a store of small apps and a builder for them; a plug-in that takes a model to Revit
and back. Its YouTube titles also claim services routing and occupant counts by the agent (U, titles only).

**Price (P, 2026-12-25).** Ours is free, with no account. Snaptrude's price page says Free (one project, no exports), $60 a month and $125 a
seat a month when billed monthly [S20]; its help names five plans and a $25 Starter [S21], so the two pages disagree. Giraffe: $45 and
$125 a month in September 2025 [A2]; today its page gives no public price for Teams or Enterprise [G30].

### 4.6 What Giraffe learned from its users (P for what it says; the numbers are its own)

- Close to half of those who opened the usage editor left without saving, and about 7 in 10 who browsed the library imported nothing. The
  answer was templates for the three commonest jobs [G26]. **Ours opens on an empty grid with no ready template.**
- Close to 180 conversations were people looking for their own projects [G27]. Our Home already lists them.
- Over 150 messages asked how to set storeys or storey height [G3]. **Ours sets storeys in a card, not on the building.**

This is the most useful evidence found: a maker reporting against itself, about the same kind of screen.

### 4.7 What others say (S and U, low confidence)

There is little. Neither product had a useful set of user reviews on the sites that opened.

- AEC Magazine on Giraffe: a tool for "block and stack" decisions, good in front of a client [A1]. On Snaptrude: "the original and probably
  the most advanced" of its group, though architects often say the new tools are "not comparable to mature desktop BIM tools" [A3].
- Its figures for Snaptrude, 60 to 70 % less concept time and over three hours of use a day, are from the CEO [A4].
- Hektar, **a competitor**, says Giraffe is stronger on data than on generating designs [A5].
- Slantis, a design firm, describes both as light, browser-first and collaborative, with speed that depends on the connection [A6].
- **Snaptrude on itself:** no energy, carbon, wind, noise or microclimate analysis [S15].

"They are very smooth" is therefore the owner's own experience, supported by their published design work, not by independent tests.

### 4.8 The small moments, from their own recordings

What their recordings show the hand doing (P), and the same tried in ours (M, e05). This is the closest thing here to using them.

| Moment | Giraffe | Snaptrude | Ours |
|---|---|---|---|
| The pointer passes over a building | The face to be pushed fills with dots | The face or object is outlined in yellow | **Nothing changes** |
| It is selected | Every side's length and the area, written on the shape | The panel shows sizes; name and area are written on each space in plan | 14 handles around it; **no length or area on it** |
| Which handles | A box and one knob to turn it; an angle at the corner while turning | None: turning is a tool, with a protractor | Three arrows, squares, rings, scale boxes, a screen ring |
| A plain drag, then a number | One number: it moves exactly that far [G31] | One number [S2] | **One number is not used**; only a pair such as 10',0 is |
| Push a face | The distance rides on the pointer in a blue tag | The value sits in a box at the pointer, ready to type | Double-click the face first, then drag |
| Floors of a building | A line for every floor, always | The split into stories shows | **None**; the ground grid shows through |
| One more storey | A and Q keys; handles on the building [G31, G6b] | Split into stories, by number | A card's plus and minus |
| Copy | Alt and drag [G31] | Ctrl while moving, or Copy [S2] | Ctrl and drag on a **handle**; not on the building (Alt and drag lifts) |
| Right click | A menu: use, colour, layer, isolate, group [G32] | A menu [help page "Right-click menus"] | **No menu** |
| Tools in view while drawing | One bar of about 19, movable to any edge [G33] | One row of 14 | Ribbon of 16 tabs, a second strip of 9, a side rail |
| Start | One small window: address, units, pin or boundary, name | Name and units, then a site import window | An empty dark grid, with the steps at the top right |
| Colour | Light ground, buildings by use | Light ground, spaces by department | Dark ground, one orange (a light theme exists). By use, V384; a light ground by one press, **Built: V394** |

**What this says.** The smoothness is not one large thing. It is about eight small answers given at the pointer: what am I on, how long is it,
how far have I moved it, what else can I do here. Ours has the machinery for most of them, on the handles, not on the building.

### 4.9 The YouTube videos (S: watched by a machine, medium confidence)

30 videos, 112 minutes, 15 from each maker, watched whole by Google's Gemini models with the same seven questions (`e06-videos.py`), on
2026-12-25. One was checked here against its captions: same tools, same order, same times. Press counts and tool counts are the model's
estimates. What two or more videos show, or a video and the help pages of 4.8, is marked *.

| What the hand meets | Giraffe | Snaptrude | For us |
|---|---|---|---|
| Numbers while drawing | Length and area ride on the shape and change as it is dragged * | Length, angle and area at the pointer, in boxes that take a typed value * | V376 B2 hid the lengths in every drag. **Changed:** they stay and update while a face is pushed |
| The project's figures | Floor area, ratio, open space and homes change during the drag * | A ring shows the area reached against the target; it changed during a drag in two videos, and only after the action in one | Our numbers bar exists; a target beside it is a later step |
| Snapping | Hold S to snap; Shift keeps the angle * | On by itself; the pointer says what it caught (Midpoint, On Face); hold Alt to stop it | Ours said only SNAP. **Corners and midpoints, named, are V378; sides in line and equal gaps V379; roofs and bases level V380** |
| Changing a height | A handle on top of the selected building | Push/pull, on the face | Ours needed a double-click on the roof. **A handle over the roof, V381** |
| Pushing a side | Handles on the sides | A pushed face lines up with the same object's faces | Ours caught corners only. **In line with neighbours, itself and the lot, and equal gaps, V382; handles on the sides, V393** |
| Floors | Q and A add or take one *; pasting a copy stacks it on top * | Type a height or a count; dashed lines show every floor before Apply *; Ctrl and Up copies a floor above | Rank 9 should show the floors before they are made. A paste on a building stands on its roof: **Built: V393** |
| Which keys work now | A line at the bottom names them while a tool is in use * | A card appears on hovering over a tool | **Added to V377** |
| Selecting | The left panel changes from Layers to Properties * | The right panel fills; with nothing selected it may stay open and say so | V377's panel on selection only agrees with Giraffe's |
| Choosing several | Shift and click | Ctrl and click | Ours kept two at most, except with a box. **Both keys, V380** |
| Right click | On a lot: set as the boundary, merge with the next, create a shape from it * | On a room: hide, isolate, duplicate above, flip, group * | A lot's row **added to V376's menu**. The next lot and the shape: **Built: V393** |
| Finding a tool | Space opens one search over every action * | A search box always at the bottom * | V377 keeps Find a tool on the bar |
| Tools in view | Estimates of 15 to 40 | Estimates of 15 to 45 | V377's limit of 45 is not extreme; its aim of nine tools in the bar matters more |
| The assistant | A chat at the side; reads a site's PDF and fills in the limits *; builds without asking first in one video, and only explains in another | A chat at the side; asks questions first, then shows a list of steps to approve * | Snaptrude's way is the safer one: `plan-live-and-ai.md` |

**Not smooth everywhere.** Snaptrude's agent took about seven and a half minutes on one job, cut in the video. Its "Autosave in progress" notice shows in
four videos. Giraffe shows a spinner after a save, a pause when stacking changes, a drawing refused because its layer was
hidden, and an eyedropper that had to be used twice. Most demonstrations are cut or speeded up, so **they do not prove speed**.

### 4.10 Snaptrude's interface, page by page (P for what its help says; neither app was used by hand)

Added 2026-12-26, after the owner asked for the interface as well as the features: 37 of Snaptrude's help pages (S28 to S33).

| Part of the screen | Snaptrude | Ours |
|---|---|---|
| The top | Four tabs: Program, Design, BIM, Present. A menu of proposals beside them | Five steps and the option menu. Program, a page of its own: **Built: V392** |
| The left | A tree that stays: building, storeys, site plans, 3D, sections, elevations | Hidden on our clean screen until V389; it now stays. The list of storeys: **Built: V391** |
| The right | Tabs: comments, properties, areas, sustainability, adjacency, take-off | Properties on selection, and Areas beside it: **Built: V392** |
| The foot | One search box for tools and actions | Find a tool, in the bar. The row of sheet tabs went out in V389 |
| Storeys | A copy to the floor above or below with Ctrl and an arrow; the floor below shows faintly under a plan, the one above as a dashed line | Storeys are added on the mass (V388). The copies, linked, and the faint floors: **Built: V391** |
| Rooms | The program sheet and the model change each other; each room type has a target and what is achieved | Rooms and a schedule. The table, both ways, with targets: **Built: V392** |
| Areas | A ring chart, orange when under and red when over the target, with a tolerance of 5%, and the floor area ratio | The numbers bar. The ring, the list and the targets: **Built: V392** |
| Right click | Select the same type, label or tag; the last three commands; isolate, hide, lock | V376's menu. Select the same, show only this, the last commands: **Built: V393** |
| Present | Views dragged from a list onto a sheet; scale, crop, arrows, text, notes, shapes; one button to update every view | V390 draws on the sheet and follows the model by itself. Views dragged from a list, and updated in one press: **Built: V394** |
| Comments | Pinned to the model, answered in place | Field reports; live comments wait for a server |

Everything on this list but the comments is built, the last of it in V394: views dragged onto sheets and updated together, a light look in reach with a light ground, a toolbar that can be moved, panel layouts that are kept.
The side handles, a typed length then its angle, lots merged and the right-click choices were built in V393.

### 4.11 The same tests on the app after the work (M, 2026-12-27)

The tests of 4.2, 4.3 and 4.8 run again on main at a71c26e1 (`experiments/giraffe-snaptrude/rerun-2026-12-27.txt`). Only ours was run: neither
of the other apps has been used by hand.

| | 2026-12-25 | 2026-12-27 |
|---|---|---|
| Controls on the first screen, 1440 by 900 | 110, 53 of them under 24 px | 61, none under 24 px |
| Height above the drawing | 203 px | 52 px |
| Points on a building where a handle took the drag, three steps out | 65 of 148 | 0 of 95 |
| Drags that tilted it | 43 | 0 |
| Pointer over a building; one typed number; Ctrl and drag; right click | nothing; not used; no copy; no menu | lights; moves by it; copies; its menu, at 72 of 72 points (e10) |
| Speed, both builds on one machine | | no clear change; the turn figures only, see the file |

**Still rough on the day, and all five put right the same day (V402 and V410, `docs/work-orders/`).**

- **Snapping in a crowd.** Dragged among 100 buildings, a building was held off the pointer's own place in 92 to 100 % of the steps, by 3 to 5 px in the
  middle case (e11). It moves in small jumps. Snaptrude lets go while Alt is held, and Giraffe catches only while S is held (4.9);
  ours lets go while Shift is held (V379) and has a switch. An earlier version of this line left out Shift. **Since V410:** held in 19 to 47 % of the steps,
  95 % of them within 2.8 to 4.7 px.
- **Mixed units.** In a project in feet, Properties gives volume in cubic metres, mass in kilograms and a wall as 200 mm. A new storey is 10'-2 1/16". **Since V402 and V410** these are in feet and pounds, and a new storey is 10'-0".
- **The left list** shows "Project model" six times on a new project. **Since V402** once.
- **At 1440 px with Properties open** the tool bar runs under the zoom buttons. **Since V402** it stays clear of them.
- **The first message** speaks of the browser's database. **Since V402** it says in plain words where the work is saved.

## 5. The ways forward, compared

| | A. Copy one of them | B. A simple screen over what we have | C. Tidy the ribbon |
|---|---|---|---|
| What a person sees | A new app | The five steps, a few tools for each, numbers; everything else under All tools | The same, fewer duplicates |
| Fixes 4.2 | yes | yes, done first | yes, done first |
| Fixes 4.3 | yes | yes | in part |
| Keeps CAD, steel, civil and the rest | at risk | yes | yes |
| Size | very large | medium: the steps, cards and roles exist (`ui/path-bar.js`, `ui/roles.js`) | small |
| Undoes a past decision | many | V349c, the ribbon as the main screen | none |

**Recommended: B.**

## 6. The gaps, ranked

Value and size are judgements, from the evidence above. Small: about one work order; medium: a phase; large: several phases or a service.

| Rank | Gap | Value | Size | Evidence |
|---|---|---|---|---|
| 1 | A plain drag on a building only slides it. The rings show when Rotate is chosen, never over the building | high | small | 4.2. **Built: V376** |
| 2 | Answers at the pointer: light under it, side lengths and area on the selected building, one typed number, Ctrl-drag copies, a right-click menu | high | medium | 4.8. **Built: V376** |
| 3 | A clearer drawing: floor lines, colour by use, quiet streets, zoom to the new building, one card at a time | high | medium | 4.4, 4.8. **Built: V384** |
| 4 | The limits filled in from the district, and a first building that uses them | high | medium | 4.4. **Already specified for Philadelphia: V375 parts A and B** (pull request 276). **Built: V375** |
| 5 | A simple first screen: the five steps, one row of tools for the step in use, one number bar | high | medium | 4.3. **Built: V377** |
| 6 | Three ready templates: homes, mixed use, industrial | high | medium | 4.6. **Built: V385** |
| 7 | Start with one small window: address, units, lot | medium | small | 4.8. **Built: V387** |
| 8 | Lots in more places, or draw a lot by clicking on the map | high | medium | 4.4: Austin. **Built: V386** |
| 9 | Storeys changed on the building, by handle or key | medium | small | 4.8. **Built: V388** |
| 10 | A time zone that does not depend on one busy service | medium | small | e01. **Built: V395** |
| 11 | The Civil mode's parking layout reached from the step path | medium | medium | line 13. **Built: V396** |
| 12 | A link others can open to look | high for a team | large, needs a server. **Built without one: V401** (the design is inside the link, so it cannot be taken back or follow later changes) | line 30 |
| 13 | People editing together | high for a team | large; a server, or the office-network way the desktop Studio describes. **Researched, waiting for the owner:** `research-live-editing.md` | line 29 |
| 14 | An assistant for the brief and the zoning | high | large, a cost per use; MCP by the Studio is another way. **Built for the Site and Mass steps: V398; for Program, Building, Analyze and Present: V399** (the zoning test: `research-ai-zoning.md`) | lines 3, 31 |
| 15 | Open a Revit model directly | medium | large. A young free library reads part of it: `research-open-revit.md`. **The owner dropped it, 2026-12-27, and stays with IFC. Built without it: V400** (the file's own details, and the way to an IFC) | line 33 |

Keep, because they are better here: offline use, no account, wind and energy, the full phone app, civil and steel, and boards made in one press.

## 7. Edges

- **A large screen** gives the drawing more room, but adds 14 controls instead of using the space.
- **A new person and a daily drafter want different things.** B hides nothing for good: the last screen used should be remembered.
- **Safe dragging must not remove the rings**: turning a part in 3D is normal in the Parts and Model modes. The change is for buildings.
- **In plan** the handles did little harm (4 of 63), so the change matters most in 3D.

## 8. What the app already has to build on

`ui/path-steps.js` and `ui/path-bar.js` (steps and cards), `ui/roles.js` (eight roles), `site-tools/mass-numbers-run.js:99,123` (storeys, and
the most the limits allow), `map/colour-lens.js:69` (colour by use), `assets/templates.js`, `core/storage-theme.js` (a light theme),
`gizmo/gizmo-handles.js:36,77` (what a press picks), `history/options.js` (options).

## 9. Risks and threats to validity

- Their apps were never used here. Every line about them is what they publish.
- We chose the 36 lines. Counting only what they advertise would lower our share.
- e02 and e05 are one block, one starting view and one drag direction.
- A recording made for a help page shows the best case, and stills of it miss timing. Some are of older versions.
- Snaptrude's 57 and 63 were counted by eye, from one help recording and one marketing picture.
- e01's rows of time hold fixed waits, and a person would be slower.
- Part of the first look came before the hypotheses were written.
- The videos of 4.9 were watched by a machine, once each, and one was checked. Two models were used. Makers choose what a video shows.

## 10. Still open

- How both feel in use, timed on the same lot: **the owner's own screen recording of each would settle it.**
- User reviews of both; the pages at G2 and Canadian Architect that refused.
- Speed with a real map, terrain and neighbours, on the owner's computer.
- Five videos Google's model could not open, among them Snaptrude's on its Program and Present modes; the webinars of 40 to 60 minutes.
- A dropped .rvt may be offered to the Takeoff mode (`io/file-route.js:23`), whose own help says it does not read them. Tried and put right in V400.

## 11. The owner's decisions

| | Question | Recommended | Answer, 2026-12-25 |
|---|---|---|---|
| D1 | What should people see first? | The simple screen, with the full ribbon under All tools. This changes V349c | "do what's best to, but do not remove any functions that we have. The goal is to make it clean." Design: `docs/work-orders/v377/SPEC.md` |
| D2 | Which first? | Safe dragging and the answers at the pointer (ranks 1 and 2); then the others | "I agree on the step 1 and 2." Design: `docs/work-orders/v376/SPEC.md` |
| D3 | Sharing and live editing, which need a server and break "no account, nothing sent"? | Not now | Wait; plan it, "most likely this will be a live app". `plan-live-and-ai.md` |
| D4 | An AI assistant, with a cost for each use? | Not now; decide after the simple screen | Wait; start from CadCraft's connector. `plan-live-and-ai.md` |

Nothing is built until the two designs are approved. The YouTube videos were covered the same day (4.9), and changed four details of the designs.

## 12. References

All read 2026-12-25. Giraffe help pages are at `https://help.giraffe.build/en/articles/` followed by the name; Snaptrude's at
`https://help.snaptrude.com/en/articles/`.

| | Source | Read | Level |
|---|---|---|---|
| G1 | 17104002-improve-project-performance | size limits | P |
| G2 | 17219759-move-rotate-geometries | move, rotate | P |
| G3 | https://changelog.giraffe.build | "Drawing That Finally Feels Right", 2026-08-17 | P |
| G4 | 17012259-user-interface-overview | whole | P |
| G5 | 18425976-drawing-toolbar-ui | tool groups | P |
| G6 | https://changelog.giraffe.build | release 6.5, 2026-12-21 | P |
| G6b | https://changelog.giraffe.build | version 6.4, 2026-12-07 | P |
| G7 | 16974638-create-a-project | from Home; location | P |
| G8 | 19008604-ai-in-giraffe | what AI does | P |
| G9 | 12037808-drawing-overview | first half | P |
| G10 | 18939946-export-ifc-for-bim-with-the-ifc-exporter-app | first half | P |
| G11 | 18410228-solar-overview | whole | P |
| G12 | 18939665-paper-overview | opening | P |
| G13 | 12551802-envelope | inputs, outputs | P |
| G14 | 18410248-terrain-overview | opening | P |
| G15 | 17219557-extruding-push-pull | handles | P |
| G16 | 17107455-residential-template | first half | P |
| G17 | 12314095-calculating-parking | whole (2026-12-27) | P |
| G18 | 18939802-spreadsheet-overview | opening | P |
| G19 | 18939622-manage-design-options-with-scenarios | first half | P |
| G20 | 18939340-troubleshoot-projects | editing together; not saved | P |
| G21 | 18939574-share-projects | first half | P |
| G22 | 18939806-file-types-you-can-import | the CAD line | P |
| G23 | 19219709-interoperability-with-revit-and-other-bim-software | whole | P |
| G24 | 19078465-snapshots-and-backups | whole | P |
| G25 | 19095955-mobile-app-overview | whole | P |
| G26 | https://changelog.giraffe.build | "Stop Starting From a Blank Canvas", 2026-09-01 | P |
| G27 | https://changelog.giraffe.build | "Find Your Work the Moment You Log In", 2026-08-25 | P |
| G28 | 18940150-export-cad-dxf | whole | P |
| G29 | 16596959-squeeze-beta | opening | P |
| G30 | https://www.giraffe.build/pricing/ | plans | P |
| G31 | 17602220-shortcuts-hotkeys | whole | P |
| G32 | 14419269-the-pet-menu | first half | P |
| G33 | 16994668-command-line | opening | P |
| G34 | 18939562 (Align and Distribute), 17680380 (the Distribute node), 18939834 | whole, 2026-12-26: three or more, the outside two stay; equal gaps or middles; lining up is in plan only | P |
| G35 | 18939558, 17104158, 12117935 | on heights, 2026-12-26: a handle on top, by whole levels; Shift, half a metre | P |
| G37 | 16974638 | again, on starting a project, 2026-12-26: template, address, units (guessed from where the person is), then a place, which is required: a parcel, a boundary or a pin; the name is filled in from the address; no word on closing the window | P |
| G36 | 16974638, 16975878 | on drawing a boundary, 2026-12-26: click to place each point; the first point again, or Space or Enter from 4 points; Esc stops; its points are dragged afterwards, straight edges only | P |
| G38 | 17602220; changelog.giraffe.build 6.4 | again, on storeys, 2026-12-26: `]` adds a level to what is selected and `[` takes one (two-letter mode), A and Q (single-key mode); handles set the height or the levels, and the base; a number typed while dragging | P |
| S1 | 17761357-system-requirements-and-supported-browsers | recommended setup | P |
| S2 | 17764792-move-and-align-objects | whole | P |
| S3 | 17764952-rotate-and-flip-mirror-objects | opening | P |
| S4 | 17761284-the-snaptrude-interface-modes-panels-and-toolbars | most | P |
| S4b | 17764915-ai-inspiration-ai-renders-images-and-videos | opening | P |
| S5 | 17761330-import-a-site-parcels-terrain-and-context | first half | P |
| S6 | https://www.snaptrude.com/blog/first-hour-in-snaptrude | whole | P |
| S7 | 17761332-sketch-to-bim | first half | P |
| S8 | 17765012-sustainability-analysis-sun-hours-shadows-and-illuminance | most | P |
| S9 | 17764883-setbacks-and-the-buildable-envelope | first half | P |
| S10 | 17764903-the-area-panel-net-gross-far-and-targets | first half | P |
| S11 | 17764799-push-pull-edit-and-edit-length | whole | P |
| S12 | 17765046-project-templates | opening | P |
| S13 | 17764786-adjacencies-arrange-and-pack | opening | P |
| S14 | 17765019-take-off-boq-and-project-cost | opening | P |
| S15 | https://www.snaptrude.com/blog/snaptrude-vs-autodesk-forma-which-early-stage-design-tool-fits-your-firm | table, 2026-10-20 | P |
| S16 | 17764782-design-proposals-compare-options-in-one-project | first half | P |
| S17 | 17764767-share-a-project-and-viewer-access | whole | P |
| S18 | 17765044-export-models-and-drawings-dwg-pdf-ifc-obj-fbx | summary | P |
| S19 | 17761351-import-a-revit-model-into-snaptrude | first half | P |
| S20 | https://www.snaptrude.com/pricing | plans | P |
| S21 | 17761287-snaptrude-plans-free-starter-pro-organization-and-enterprise | table | P |
| S22 | 17764768-snaptrude-apps-explore-run-and-favorite | whole | P |
| S23 | 17765831-agent-workflow-designing-a-multifamily-residential-building | first half | P |
| S24 | 17764988-columns-and-beams | most | P |
| S25 | 17764913-auto-diagrams-program-adjacency-and-site-diagrams | first half | P |
| S26 | 17764790, 8556304, 17764835, 17764799 | on selecting, snapping and push/pull, 2026-12-26: Ctrl and click adds; a pushed face lines up with the same object's faces. No command that spaces evenly was found | P |
| S27 | 17761330 | again, on drawing a site by hand, 2026-12-26: click each corner; Enter, a double click or the first corner ends it; exact lengths cannot be typed; corners and edges are dragged afterwards; a notice when the boundary crosses itself | P |
| S28 | 11009841, 17761283, 17761284, 17761288, 17761362 | the interface, its tabs, shortcuts and moving about, 2026-12-26 | P |
| S29 | 17761293, 17761321, 17761324, 17761325, 17764778, 17764782 | dashboard, spaces, buildings and storeys, copies, space types, proposals, 2026-12-26 | P |
| S30 | 17761308, 17764772, 17764773, 17764774, 17764786, 17764903, 17764944 | program, adjacency, the areas panel, area and height lock, 2026-12-26 | P |
| S31 | 17761349, 17764781, 17764904, 17764913, 17764932, 17765023, 17765048 | sheets in Present, layers, saved views, diagrams, comments, walkthroughs, 2026-12-26 | P |
| S32 | 17764790, 17764799, 17764835, 17764856, 17764880, 17764945, 17764947 | selecting, push/pull, snapping, reference lines, measuring, right-click menus, hide and lock, 2026-12-26 | P |
| S33 | 17761299, 17761305, 17764888, 17764897, 17765046 | the agent, BIM mode, smart layouts, templates, 2026-12-26 | P |
| A1 | https://aecmag.com/technology/giraffe-for-urban-planning/ | AEC Magazine on Giraffe | S |
| A2 | https://architosh.com/2025/09/tooltalk-giraffe-reimagines-urban-design-and-development/ | Architosh on Giraffe, 2025-09, prices | S |
| A3 | https://aecmag.com/bim/snaptrude-reimagined/ | AEC Magazine on Snaptrude, 2025 | S |
| A4 | https://aecmag.com/bim/snaptrude-ai-conceptual-design-and-beyond/ | AEC Magazine on Snaptrude AI, 2026 | S |
| A5 | https://www.hektar.ai/post/comparing-early-stage-feasibility-tools-2026-forma-giraffe-finch-testfit-hektar | Hektar, a competitor | S |
| A6 | https://slantis.com/blog/flood-of-feasibility-what-web-based-tools-mean-for-the-future-of-design | Slantis | S |

**Recordings** (in these help pages, looked at as stills): Giraffe 17219759, 17219557, 17012259, 17116490, 16974638, 12117935, 12551900,
12551979, 17219558, 17219758, 11870660 and the changelog; Snaptrude 11059926, 11060065, 11059545, 9091017, 11009841, 10319139, 10855362, 10855000,
11114145, 9739306, 11087173, 12780498, 9799303, 11046569, 11176702, 12149531, 11646324.

**YouTube videos** (youtube.com/watch?v= and the id), level S. Giraffe: Getting Started in Giraffe With our AI Chat (0cqjZ-H9_H4); One-Minute Skills: Select your Boundary (2RMSoeIp0xU); Drawing: Advanced Skills (73zhKkb3zB8); One-Minute Skills: Basic Navigation (9r5JiPyIdf4); 04 - Navigating the Drawing Toolbar (FSu5GMnHVxE); Introducing Giraffe Design - AI-Native Strategic Design (Jx527MoNYkA); One-Minute Skills: Draw Precisely with Grid (QPlCYqixLXc); Site selection to site plan and pro forma (iMHbl9pFi-U); 05 - Design options, Annotating & Creating Views (nXFiW9G9KJc); Drawing: Learn the basics (pF2FrQYR4Qc); 06 - How to Draw (rLQrGZ6I0Wg); Sculpting with Giraffe #Shorts (tql2a3tqAjM); One-Minute Skills: Site Search (uBBo7FVdc1M); Introducing Giraffe Developer - One System from Site to Feasibility (uNXSe-52aUo); Giraffe Developer Walkthrough  - Turn Weeks of Feasibility Analysis into Hours (v0EJ9iaspjw).
Snaptrude: Split Any Mass into Floors in Seconds (2tEioFg_KrU); About BIM Mode (40NJeIwDnFw); Meet Snaptrude Agent: From Massing to LOD 400 BIM, MEP and Construction Sets (6d1Gyad98zI); Introducing App Builder: Turn Your Workflows Into Software (7Av8UNBM8io); Boolean Tools (EJ7mYJAdv3Q); Magnetic Snaps (G0_-l8J8DQM); Split Volumes (KKxi8zu08Hk); Parametric Copy (LbDMgYL66tQ); About Design Mode (Rghup1zY3MM); Massing with Area Targets (W5UYT1-ijt4); Align Objects (aCyszGiHni8); Create a Massing with the Snaptrude Agent and by Hand (Tutorial) (fwOmmLEXA4o); Set Up Your Site in Snaptrude: Import Terrain, Parcels and Context (Tutorial) (r3BVVb5Gex8); Site Setup to Space Planning with Snaptrude (wQCqYwAA3HI); Revit to Snaptrude Round Trip: Edit Anywhere, Lose Nothing (xiIbrGTJLSM).

## 13. The second reader

A separate reader, given the note, the raw results and the saved pages and asked to prove the note wrong, reported 23 points on
2026-12-25. All were taken in except where e05 replaced the question. The main ones: five Snaptrude features marked "not found" were in pages
already saved; our own parking layout was missed; the first building is a fallback square only when no limits are known; the drag counts mixed
the building with handles beside it, which e05 now separates; the frame times rest on the 95 % figure. It confirmed the raw numbers and
the arithmetic. It did not check A1 to A3, A5 and A6, or sections 4.8 and 4.9, which were written after it.
