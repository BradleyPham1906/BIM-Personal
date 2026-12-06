# V349: the whole user interface, with a reference studio's layout as the measure

Date: 2026-12-06. The owner, with ten screenshots of a commercial reference studio built on the same eight open apps:
"this is their layout and set up. we can use this as reference since we have the base already. make sure u inspect
every single part of their UI and i dont want u to leave out anything." Before that: "Is everything unified system yet
... We need to then think about the UI as a whole big picture."

## 1. Question

- What does each part of the reference layout do, screen by screen, and which of those parts does the app have, have
  in part, have only inside one sister app's frame, or not have?
- What order of phases turns the app's eight tabs into one interface?

**Limits.** The reference is a paid, closed product. Its name, logo and look belong to its maker (`TRADEMARKS.md` in
every getcadcraft repository, read for V309). This note takes its *layout and behaviour* as the measure: a home
screen, workspaces by stage, docked panels, a status bar. These patterns are common to Revit, AutoCAD and Fusion.
The app keeps its own name, colours, icons and words. Nothing is copied from the product's pages. The screenshots
stay out of the repository, because it is public.

## 2. Hypotheses (falsifiable)

- **H1.** Most of what the reference shows is already in the eight open apps. The reference adds a shell around them
  and a small workflow layer of its own.
- **H2.** getcadcraft's open Studio repository (Apache-2.0) holds reusable parts of that shell.
- **H3.** The app already has the frame the reference uses: ribbon, left dock, status bar, project tabs and
  workspaces. What differs is mostly where things are put and what they are called, not new machinery.

## 3. Method

- **The ten screenshots**, read element by element. Each element is listed in section 4 with what it does.
  - Home, three scrolls.
  - The Build workspace.
  - The Workflow menu, two scrolls.
  - Report and price.
  - Layout and landscape.
  - The tab row.
  - Finalize and export.
- **The app's own code**, searched for each element:
  - `src/js/shell/shell.js`
  - `src/js/engine/ui/*.js`: the ribbon, the dock, workspaces and project tabs
  - `src/js/engine/hub/*`
- **The vendored editions** (`runtime/*-app/0.12.1/`), searched for each workflow item's words in their `lang/en.json`,
  to see which app already has it.
- **getcadcraft/studio at `bd9cfdc`** (2026-11-29, Apache-2.0), cloned outside the repository. Read: `README.md`, the
  `hub/` file list, and `hub/index.html`'s sections.

## 4. The inventory

Status:
- **Have:** the app has it, in its own shell.
- **Part:** the app has some of it.
- **Frame:** one sister app has it inside its own page, but the shell does not offer it.
- **Studio:** getcadcraft's open Studio has code for it.
- **None:** neither the app nor the open apps have it.

### 4.1 Home (screens 1 to 3)

| # | Element | What it does | Status here |
|---|---|---|---|
| H1 | Left navigation rail | Home, Projects, Communications, Notes and tasks, Calendar, Teams; then Help, Options and Settings at the foot | None. The app's Start tab is one page with no rail. |
| H2 | Footer note | Everything stays on this computer; projects are files and folders the person owns | None. The app works this way, but does not say so. |
| H3 | Greeting and date | "Good morning, <name>" and today's date | None. |
| H4 | "Open the drawing space" | Goes from Home to the working window, keeping the project open | Part. The Start tab and the project tabs switch between the two. |
| H5 | Quick actions | Three large cards: New project, Open project, Open file | Part. The Start tab has new and open. Open file is V347a's router, but it is not on the Start tab. |
| H6 | Start in a workspace | Five numbered cards: (1) Layout and landscape, (2) Build, (3) Model, (4) Report and price, (5) Finalize and export. Each has a sentence on the work, and a coloured chip for each app it draws on. The last-used card is marked. | Part. V347b's workspaces exist, but only as a menu in the ribbon, with no Finalize and export workspace. |
| H7 | Workflow tools | Ten cards, each the top actions of one workflow area (4.4), with "Show all n" to unfold | None. |
| H8 | Quick Kits | One click sets up a profession: lessons, calculation sheets, library items and the project's discipline. Cards: Architecture, Interior design and millwork, Landscape architecture, Electrical (building) engineering. | Frame. CadCraft's and BimCraft's `libitem.js` and `lang/en.json` hold the kits. |
| H9 | Office and help | Office: standards, Brief, personal and admin information. Help: ask how to do something, find a tool, report a problem. | Part. Find a tool is V346's Ctrl+K. Office standards are in CadCraft's frame. The rest: None. |
| H10 | Recent projects | A list; empty, it says what to do | Part. The Start tab lists saved projects. |
| H11 | This project card | The project's name; counts of drawings, documentation and data; rows for tasks, time, events, report binder, teams and office standard, each "none yet" until used; a Project options link | None. |
| H12 | Sections fold | Each section folds with a chevron, and is kept folded | None. |

### 4.2 The working window: frame (screens 4, 7, 8, 9, 10)

| # | Element | What it does | Status here |
|---|---|---|---|
| W1 | Title bar | Logo and name; Home, Open and Save icons; the active workspace's name centred (or "Starting up..." while an app loads); full screen, help and settings at the right | Part. The app's top bar has the name, a menu and the command palette. It has no centred workspace name and no loading state. |
| W2 | Ribbon tab row | Grip; File, coloured as a button; Core and Architecture; one tab per workspace opened (screen 9 shows four); Add-ons, a menu | Part. The app shows one ribbon tab per discipline and per sister app (sixteen). V347b filters them, but a workspace is not a tab. |
| W3 | One ribbon tab per workspace, mixing apps | The tab holds groups from several apps, each named "<view>: <group>": "2D drawing: Draw", "Quantities: Export", "3D model: Export", "Parts: Export", "Site: Export". Tools the active view cannot run are greyed out, not hidden. | None. The app's tabs are each one app's. V346's Ctrl+K already greys out and explains tools the view cannot run. |
| W4 | Ribbon scroll arrows | Left and right arrows when the groups pass the window's width | Part. Check the ribbon CSS. |
| W5 | Large and small tools | Large icons for the main elements (Wall, Door, Window, Floor); small rows of three elsewhere | Have. ribbon.js has large and small tools. |
| W6 | Prompt line | Under the ribbon: the workspace's name, then a hint ("Pick something in a view, or choose a tool from the ribbon"). It changes with the tool. | Part. The app's hints appear in the status bar and in toasts. |
| W7 | File toolbar over the views | Home, +, More tools; then New, Open, Save project, Close, Save as folder, Open folder, Export, Links, Workflow, Find any tool | Part. The app has new, open, save, the V347c export set and Ctrl+K, in its menu and ribbon. It has none of Save as folder, Open folder, a Links view or a Workflow menu. |
| W8 | View tabs | One tab per open view, named by what it shows: Site, 2D drawing, Building, 3D model, Sheets and markup, Quantities. Each tab has a grip and a menu. The sister apps' names never show. | None. The app's tabs are named by app (Civil, CAD, Parts, Takeoff and the rest). Project tabs are per project, not per view. |
| W9 | Project summary chips | Over Report and price's views: Tasks, Time, Events, Report binder, Teams and Office standard, each "none yet" until used | None. |
| W10 | Split view | Plan and 3D side by side. The view bar has Plan, Split and 3D. | None across apps. BimCraft has its own split inside its frame. |
| W11 | View bar | Level, view type (Floor plan), Plan/Split/3D, annotation filters, snaps (grid, ortho, magnet, object snap), line mode (Center line), print, export, sheet, calculator, full screen | Part. ribbon.js's view control bar, for the app's own views. Each sister app keeps its own bar (for example Markup's sheet bar). |
| W12 | Page tabs | Under the view: Model, Sheets, Schedules, Takeoff, Markup. Each opens the same project in another kind of view. | Part. The app's layouts have sheet tabs (layout-tabs.js). Takeoff and Markup are ribbon tabs. |
| W13 | Status bar | Grip; a command line; what is selected; the active view; a timer with start; time; team sync state; activity; the page; the ribbon's name | Part. The app's `#a3d-statusbar` has the level, selection filters and animation. The command line is in the palette. There is no active view, timer or sync state. |
| W14 | In-view chips | Toasts ("Wall ended."); a level chip ("Level 1 (floor at 0)"); "Point at the model to read where it is"; a mark at the project origin and survey point; north, south, east and west markers | Frame. BimCraft's, inside its view. |
| W15 | 3D view furniture | View cube with compass ring; home; an element badge; display style (shaded, hidden line, wireframe) | Have and Frame. The app's view cube (V322), and BimCraft's own. |

### 4.3 Docked panels (screens 4, 7, 8, 10)

| # | Element | What it does | Status here |
|---|---|---|---|
| D1 | Left dock: "Properties · Project browser" | Grip and a menu. The upper pane follows the active view: storeys with show boxes, Project information and element counts (Building); Find text, Bookmarks, Spaces, Layers and Sheets, sorted by size, with search (Sheets and markup); "Opening Site..." while loading. Then Properties: "Nothing is selected. Pick a wall in any panel." | Part. V322's dock has Properties over the Project Browser for the app's own model. The sister apps' trees stay inside their frames. |
| D2 | Project browser | Grouped by workspace: Layout and landscape (Site, 2D drawing, Building, 3D model), Build (Building, 2D drawing), Report and price (Sheets and markup, Quantities). Each line opens that view. Its own words: "Open any view or tool set, or switch workspace". Has a Panels tab. | Part. The app's browser lists its own model's views, not the workspaces and every app's views. |
| D3 | Right dock: Properties with tabs | Building: Properties, Design checks, Color, Issues, Library, Analysis, Points, Assets, Daylight, Calculations, Energy/Cost. Sheets: Properties, Markups, Punch list, Tasks. The tabs scroll, and each pane has collapsible sections (Assets: COBie spreadsheet, Handover documents, Sensor values, Live feed). | Frame. These are BimCraft's and MarkupCraft's own palettes. V322 opens BimCraft's palettes on demand. |
| D4 | Docks move | Every pane has a grip and a menu, so it can be dragged, docked and hidden | Part. V322: a splitter, and View > User Interface to show or hide. Panes cannot be dragged to another side. |
| D5 | One selection message | "Pick a wall in any panel": a pick in any view drives the one Properties panel | None across apps. |

### 4.4 Workflow layer (screens 2, 5, 6: the Workflow menu)

| # | Area | Items | Status here |
|---|---|---|---|
| F1 | Communications | Email..., Communications..., Log a call or note... | None. |
| F2 | Notes and tasks | Notes..., Tasks..., New note..., New task... | None. (MarkupCraft has a Tasks tab for markups: Frame.) |
| F3 | Timer | Timer..., Start, Pause or resume, Stop, Add time... | None. |
| F4 | Calendar | Events..., New event... | None. |
| F5 | Project report binder | One document that gathers the project's reports | None. |
| F6 | Teams | Teams..., Team members..., New team..., Sync teams with account, Sync status... | None. Studio's `cloud.js` and `live/` are for getcadcraft's own account and server. |
| F7 | Clash detection | Clash detection..., make tasks for open clashes, download clashes as BCF | Frame. BimCraft's "Clash check". |
| F8 | Office | Office standards; update this project from the office standard; save this project's standard back to the office; Brief; personal and admin information | Frame and Studio. CadCraft has office standards; Studio has `standards-card.js`. |
| F9 | History | Project history, Make a restore point | Part and Studio. The app has element history and branches (`engine/history/`). Studio has `undo-journal.js`, a spike, not mounted. |
| F10 | Issue and record | Issue and record, Issue a set, Site instructions, Topics (BCF), Client review link, Other firms, Team in this project | Frame. BimCraft has site instructions; MarkupCraft has BCF topics and the review link. V347c's export set is a first issue. |

### 4.5 What each workspace's ribbon holds (screens 4, 7, 8, 10)

| Workspace | Groups seen | From |
|---|---|---|
| Build | Modify (chamfer, array, erase, split, rejoin, join, offset wall, edit by dimension, box stretch, align and lock, join style, disallow join); Annotate (linear, aligned, angular, radius and diameter dimensions, multileader, revision cloud); Blocks (make, insert, library, edit, link a drawing, count); Layers (isolate, undo isolate, off, freeze, make current, rename); elements (Wall, Door, Window, Floor, Select, Ceiling, Roof, Stair, Railing, Foundation) | CadCraft and BimCraft in one tab |
| Report and price | Annotate (text box, sticky note, stamp, freeform cloud, revision cloud); Measure (length, angle, area, count, calibrate); Review (markups as CSV, summary as PDF, markups as BCF, add to punch list, compare two sheets); Takeoff (linear run, area outline, count, select marks, circular area, room fill, arc mode, deduct mode, cut-out, auto count, measure and count from the drawing); Scale (calibrate, check); Items (new item, price library) | MarkupCraft and TakeoffCraft |
| Layout and landscape | Landscape (planting bed, hedge, path, wall, curb, ramp, platform, berm, swale, grading area, spot elevation, edit a contour, slope analysis, flow arrows and ponding, irrigation check, planting size, plant labels and schedule, landscape sheets); Surfaces (scan, breakline, boundary, feature line, cross sections, masses, grades); GIS (coordinate system, import, map layers); View (select, fit, 3D); "2D drawing: Draw" (line, polyline, circle, arc, rectangle, hatch, text: greyed out until a drawing is the view) | CivilCraft, CadCraft and ModelCraft |
| Finalize and export | "Quantities: Export" (estimate, marked PDF, material list, bid summary, spot elevations, bid packages, PDF with the takeoff inside); "3D model: Export" (glTF, OBJ, STL, IFC for the building app, DWG, image, PDF, render picture and video); "Parts: Export" (STEP AP242, STL, 3MF, IFC4, DXF, bill of materials); Drawing (sheet, as PDF); "Site: Export" (LandXML, DXF, DWG, plot to PDF); Output (IFC, NC files, shop drawing, general-arrangement drawings, bill of materials, weight report by phase) | Six apps: every app's export in one tab |

## 5. Findings

- **H1 holds (high).**
  - Every drawing tool, panel tab and in-view item in sections 4.2 to 4.5 is an open app's own.
  - Of the workflow layer, F7, F8 and F10 and the Quick Kits are in the open apps.
  - What is the reference's own:
    - the home screen;
    - the shell, as one frame;
    - workspaces as mixed ribbon tabs;
    - views named by content;
    - the project browser over all apps;
    - the communications, notes and tasks, timer, calendar, report binder and teams items.
- **H2 holds in part (high).** Studio's open repository has:
  - routing, the window channel and the hand-off (reused in V347a);
  - drag between apps;
  - an Undo journal across windows (a spike);
  - a standards card, an activity card and recent files.

  It has no workspace ribbon, docks or workflow layer; those are the paid product's.
- **H3 holds (medium).** The app has a ribbon, a two-pane dock, a status bar, project tabs, workspaces, Ctrl+K and
  the routing. What differs:
  - **The unit of the interface.** The reference's unit is the *view* (Building, Site, Quantities). The app's is the
    *app* (BIM, Civil, Takeoff).
  - **Workspaces.** The reference's are ribbon tabs that mix several apps' groups. The app's filter whole app tabs.
  - **The docks.** The reference's follow the active view, whatever app draws it. The app's follow its own model.
- **What reaching parity needs most:** each sister app's tree, palettes and selection read from its page into the
  shell's docks, as V337c to V346 already read each app's toolbar into the ribbon.

## 6. Experiments

None run for this note. The inventory is read from the screenshots and the code. Each phase below measures its own
part in the built app.

## 7. Alternatives

| Way | For | Against |
|---|---|---|
| **Views as the unit, workspaces as mixed tabs, docks fed by each app (recommended)** | One interface whatever app draws the view; builds on the ribbon reading (V337c to V346) and the dock (V322) | Each app's tree and palettes must be read from its page, which is not a documented interface (the same risk as V337c) |
| Keep app tabs; restyle each frame to one look | Small | Still eight programs side by side; the owner's question stays open |
| Rebuild the docks' contents in the app's own code | Full control | Years; against reuse first |

## 8. Plan (each phase merged on green, the owner's "YES TO BOTH")

| Phase | What | Elements |
|---|---|---|
| V349a | **Home.** A full home page in place of the Start tab: a rail, quick actions, workspace cards with each app's chip, recent projects, the This project card, Office and help, sections that fold, and the local-files note. | H1 to H6, H9 to H12 |
| V349b | **Views, not apps.** Tabs and the browser name the view (Site, 2D drawing, Building, 3D model, Sheets and markup, Quantities, Parts, Steel). The browser groups the views by workspace. The title bar shows the workspace and "Starting up..." while an app loads. | W1, W8, D2 |
| V349c | **Workspaces as ribbon tabs.** File, Core, one tab per workspace opened, and Add-ons. Each workspace tab is made of named groups from several apps ("2D drawing: Draw"), with tools that cannot run greyed out, using V346's reason. Adds Finalize and export, every app's export in one tab, beside V347c's set. Adds the prompt line and the file toolbar. | W2 to W4, W6, W7, H6 |
| V349d | **Docks fed by every app.** The left dock's upper pane shows the active view's tree, read from that app's page. The right dock shows that app's palettes as tabs, which scroll. "Pick in any panel" selects in one Properties panel. | D1, D3, D5 |
| V349e | **Split view and page tabs.** Two views side by side (plan with 3D, or model with sheet), and the page tabs: Model, Sheets, Schedules, Takeoff, Markup. | W10, W12 |
| V349f | **One status bar.** Command line, selection, active view and activity; panes that move (grip, dock left or right). | W13, D4 |
| V350 | **Workflow layer, local only.** Notes and tasks; timer; calendar events; report binder; restore points (the app's history); issue a set (V347c); clash detection, office standards, Quick Kits, site instructions, BCF topics and the review link opened from their apps. Shown as the Workflow menu, the Home cards, the project summary chips and the This project card. | F1 to F10, H7, H8, W9 |

## 9. Risks

- **Reading each app's page.**
  - V349d reads trees and palettes the apps do not publish as an interface.
  - The upstream watch (V337) flags a changed page.
  - Each read falls back to the app's own panel inside its frame.
- **Accounts.**
  - Teams sync, email and the client review link need a server.
  - The owner's rule is free, keyless data, with no proxy.
  - So V350 keeps teams and communications local: a contact list, a call log, and email through the person's own mail
    program (`mailto:`).
- **Trademarks.**
  - No getcadcraft name, logo or look in the shell.
  - The apps' names appear only in credits and in the workspace cards' "draws on" chips, as "works with" allows. The
    chips are an owner decision, D3.

## 10. The owner's decisions (asked together)

1. **D1, Home.** Replace the Start tab with a full home page (V349a)? Recommended: yes.
2. **D2, Views.** Name tabs and the browser by view rather than by app? Recommended: yes.
3. **D3, App chips.** On the workspace cards, show which open app each workspace draws on? Recommended: yes, small and
   in plain text, as "works with".
4. **D4, Workspaces.** Make workspaces mixed ribbon tabs, and add Finalize and export? Recommended: yes.
5. **D5, Workflow.** Which items should V350 build? Recommended: all local ones. Teams sync, email sending and other
   firms stay out until a free, keyless way exists.
6. **D6, Order.** V349a to V349f, then V350? Recommended: yes. V349d, the docks, is the largest and the riskiest.

## 11. Second reader

Each phase re-reads its rows of section 4 against the screenshots the owner gave in the conversation, and checks them
in its browser check.

## 12. References

- The owner's ten screenshots of the reference studio, 2026-12-06 (P for the layout; not committed: third-party).
- getcadcraft/studio at `bd9cfdc`, Apache-2.0 (P): `README.md`, the `hub/` file list, `hub/index.html`'s sections.
- `runtime/*-app/0.12.1/assets/apps/*/0.12.1/lang/en.json` (P): searched for "Office standard", "Quick Kit", "Site
  instructions", "Client review link" and "Clash".
- The app: `src/js/shell/shell.js` (the Start page, V115), `src/js/engine/ui/revit-dock.js` (V322), `ribbon.js`
  (V318), `workspaces.js` (V347b), `hub/craft-search.js` (V346).
- `docs/research/research-eight-apps.md` (V340): the limits on the reference product.

## 13. The owner's answers (2026-12-06)

- **D1, D2, D4:** all three. The Home page, views named by content, and workspaces as mixed ribbon tabs with
  Finalize and export (V349a to V349c).
- **D3:** yes. Small, plain chips on the workspace cards ("works with"), in the app's own colours.
- **D5:** all four groups.
  - Notes, tasks, timer and calendar.
  - Report binder, restore points and issue a set.
  - Opening the apps' own items.
  - Contacts and a call log, with email through the person's own mail program and no team sync.
- **D6:** the order as planned, V349a to V349f, then V350.

## 14. As built

- **V349a** (PR 177): the Home page. H1 to H6 and H9 to H12, without the rail's workflow entries, which come in V350.
- **V349b** (PR 178): the views row under the ribbon, views named by content, and the browser's Workspaces group.
  "Project model" is the app's own modeller.
- **V349c:**
  - Workspaces as ribbon tabs, mixing groups: own groups by title, sister apps' groups as "<view>: <group>", their
    File and Edit menus left out.
  - Finalize and export: everything that writes something out.
  - A sister app's tool runs as Ctrl+K runs it.
  - Fixed on the way: a sister app that finished loading after its view was left took the ribbon back to its tab.
  - **Moved:** W6, the prompt line, and W7, the file toolbar, to V349f. They sit with the status bar's prompt and the
    quick-access bar; another row would take more height from the drawing.
- **V349d:** the docks fed by every app (`ui/craft-docks.js`).
  - On a computer, a sister app's view puts its own left panel (its tree: Site, Layers and drawing, Feature history,
    Sheets, Outliner, Model) in the left dock and its right panel (Properties, Items, Markup panels, Entity info) in the
    dock's Properties pane, in place of ours. Each is a live copy through V319's mirror, so a click, a value or Enter in
    it is done in the app's page. The app's own panels give way in its page, and the left panel opens for them.
  - D5, "pick in any panel": picking in the app's tree shows in the one Properties pane, since that pane is the app's.
  - The copies draw their icons with the app's own copy of Bootstrap Icons (MIT).
  - Leaving the view, or another view, gives the docks back. A phone or tablet, with no dock, keeps the app's panels in
    its page.
- **V349e:** split view and page tabs (`ui/view-split.js`).
  - Split (W10): beside another app's view, "Split" in the views row gives the project model the drawing area's left
    half and the other view the right half, both live. The model view alone ends it; there is no Split with the model
    alone. Across apps the split is the model with one other view; BimCraft keeps its own plan-and-3D split inside its
    frame. At half width a sister app may switch to its own narrow layout.
  - Page tabs (W12): Model, Sheets, Schedules, Takeoff and Markup, before the layout tabs. Sheets opens the first sheet,
    or makes one; Schedules opens the first schedule; Takeoff and Markup open the Quantities and Sheets and markup views.
- **V349f:** one status bar, the prompt line and the file toolbar (`ui/studio-bar.js`).
  - Status bar (W13): the view on screen (both, with Split), what is selected in the model, and what is going on
    ("Starting up..." while an app loads, else "Ready"), whatever app draws the view. A sister app's own selection is
    not read here. The timer is V350's (F3); there is no team sync to show (D5, local only).
  - Prompt line (W6), at the end of the views row: the model's own prompt while a tool runs, else "Pick something in a
    view, or choose a tool from the ribbon"; for another view, where its tools and panels are.
  - File toolbar (W7): Home, Export (V347c's set) and Find a tool join the top bar's Save, Open, Undo, Redo and Plot.
    Save as folder, Open folder, Links and Workflow are V350's.
  - **Not done:** D4's panes dragged to the other side. The left dock's width and place are read across the app's
    layout (`--a3d-left-w`), so a dock on the right is a layout change of its own; the panes keep V322's splitter and
    View > User Interface.
- **V350**, built in four parts, one pull request each: V350a notes, tasks, timer and calendar; V350b report binder,
  restore points and issue a set; V350c the apps' own items; V350d contacts and a call log.
- **V350a:** the workflow layer's first group (`workflow/wf-store.js`, `workflow/wf-panel.js`).
  - The project keeps a `workflow` record (notes, tasks, time entries, the timer, events) in its record and its file,
    checked on load like the sister apps' work (V345). Nothing leaves the browser.
  - The Workflow panel (F2 to F4): a palette at the right of the drawing, so the timer runs while one works, with
    Notes, Tasks, Timer and Calendar tabs under the summary chips (W9), each "none yet" until used. Opened from the top
    bar's Workflow (W7), from Home, and by the WORKFLOW command (WF, NOTES, TASKS, TIMER).
  - The calendar writes its events as an iCalendar file (RFC 5545: text escaped, lines folded at 75 octets, all-day
    events as DATE values) for the person's own calendar program, in place of a calendar account.
  - Home's Workflow tools (H7): Tasks, Time, Events and Notes, each with what the project holds and its first action.
- **V350b:** the workflow's records (`workflow/wf-records.js`), the Workflow panel's fifth tab, Records.
  - Restore points (F9): a named version in the project's own history (V151's commits), listed newest first along the
    current branch, each restored with Undo to go back; Project history opens the full history with its branches.
  - Issue a set (F10): every file V347c's export set can write now, in one zip named `<project> issue NN.zip`, its
    README saying who wrote each file and why any was left out. The model is kept as the restore point "Issue N: ..."
    at that moment, and the issue (number, what for, to whom, date, files, how many left out, the point) goes into the
    project's issue log, checked on load with the rest of the workflow record.
  - The report binder (F5): one HTML page with a contents list: the model's elements by kind, every registered
    schedule, the restore points, the issue log, tasks, time, events and notes; read in the browser or printed to PDF.
  - A fifth summary chip, Issued, and a fifth Home card, Issue a set; the ISSUESET command (ISSUE, RESTOREPOINT, BINDER).
- **V350c:** the apps' own items (`workflow/wf-apps.js`), the Workflow panel's sixth tab, Apps. Each item stays in the
  app that owns it; Open opens that app's tab and, once its page has the control, goes to the item there. The controls
  were read from the apps' own pages (0.12.1), by a probe of the running frames:
  - Clash check: BimCraft's `[data-ws-command="clash"]`; Steel clashes: DetailCraft's Clashes report
    (`[data-tab="clashes"]`); Parts interference: PartCraft's `cmd:asm-check`.
  - Office standard: CadCraft's OFFICESTANDARD command, run through its own engine (`cadcraft.engine.run`); it has no
    toolbar button.
  - Quick Kits: BimCraft's Library (`[data-lib-tool="library"]`); its Kits source lists them when the Library is reachable.
  - Site instructions: TakeoffCraft's issue history (`details[data-issues-details]`), where an issue, a site instruction
    or a shop drawing is recorded.
  - BCF topics: MarkupCraft's Markups list (`[data-tab="list"]`), with BCF in and out; Client review link: its
    `act:client-review`.
  - Greyed with the reason where an app cannot open (a page from a file, an app that failed to start). The WFAPPS command
    (CLASHCHECK, QUICKKITS, BCFTOPICS).
- **V350d:** contacts and a call log (`workflow/wf-people.js`), the Workflow panel's Contacts tab (F1), local only.
  - A contact: name, role, firm, email and phone; only a plain address (for a `mailto:` link, RFC 6068) and a plain
    number (for a `tel:` link, RFC 3966) are kept. Email opens the person's own mail program with the project's name in
    the subject; Call their own phone program. Nothing is sent from the app and there is no team sync (D5).
  - A call logged with a contact: who called, minutes, what was said; the contact's name is kept with the call, so the
    log reads the same if the contact is removed. Contacts and calls go with the project, checked on load.
  - The Contacts chip and Home card (New contact); the CONTACTS command (CALLLOG, PEOPLE). The panel's seven tabs stay
    on one line, scrolled sideways on a narrow panel.
- **V350 done:** the workflow layer, local only, in four pull requests (183, 184, 185 and this one).
