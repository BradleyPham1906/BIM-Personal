# V347b: workspaces by stage

Date: 2026-12-06. The owner, on all eight getcadcraft apps: "a unified system architecture where everything talks,
understand, no colliding, run smoothly transition". `research-eight-apps.md` D4, step 3b of the unified layer.

## 1. Question

- With the seven sister apps' tabs (V337 to V344), the app's ribbon has 16 tabs. A stage of the work uses a few of them.
- Can the ribbon show the tabs one stage needs, and the panels it needs, without losing a tool?

## 2. Hypotheses (falsifiable)

- **H1.** Every ribbon tab belongs to at least one stage, so no tool is out of reach in every workspace.
- **H2.** A workspace can be a filter on the ribbon's model: the tabs keep the ribbon's order and their tools, and
  nothing else in the ribbon changes.
- **H3.** The panels a workspace shows (Properties, Project Browser, Navigation Bar, Status Bar) can be kept with it
  through the User Interface items V322 already has.
- **H4.** A person's change to a workspace (a tab added or taken away, a panel shown or hidden) survives a reload.

## 3. Method

- **Prior art, read as practice.** Revit's and AutoCAD's workspaces are named sets of ribbon tabs, palettes and
  menus, switched from the status bar or quick access, and changed by the user. The stages are ours.
- **The app's own code.** `ui/ribbon.js` (`bimRibRender`, `bimRibTab`, `hubRibbonModel`'s sister-app tabs),
  `ui/revit-dock.js` (`BIM_UI_ITEMS`, `bimUiSet`), `ui/discipline-tabs.js` (`A3DR_TABS`).
- **Unit test.** `tests/unit/workspaces.test.mjs`. **Browser check.** `tests/e2e/bim_phase347b_workspaces_check.mjs`.

## 4. The stages

| Workspace | Tabs | Opens on | Panels |
|---|---|---|---|
| All tools | every tab (as before) | | as they are |
| Site | Massing & Site, Civil, Insert, View, Manage | Massing & Site | Properties, Browser |
| Design and build | Architecture, Structure, Modify, Drafting, Annotate, Insert, View, Detail | Architecture | Properties, Browser |
| Model and make | Model, Parts, Modify, Insert, View | Model | Properties |
| Report and price | Takeoff, Annotate, View, Manage | Takeoff | Browser |
| Issue | CAD, Markup, Annotate, Insert, View | Markup | Browser |

## 5. Results (measured here)

| Measure | Value |
|---|---|
| Ribbon tabs | 16; each in at least one stage (unit test) |
| Site's tabs, in the ribbon's order | Insert, View, Massing & Site, Manage, Civil |
| Report and price | Properties hidden, Browser kept; back in Site, Properties again |
| CAD added to Site, then a reload | kept; Reset Site takes it away |
| The build | +9 KB |
| V347b browser check | 12 of 12; `npm test` 574 |

## 6. Findings

- **H1 holds (high).** The unit test checks every tab of the live ribbon model against the stages.
- **H2 holds (high).** `bimWsFilter` takes tabs out of the model `bimRibRender` builds and changes nothing else. The tab on
  screen is kept when it is an open sister app, so leaving its workspace never strands it.
- **H3 holds (high).** Each workspace's panels are set through `bimUiSet`. The panels in use when one leaves a workspace
  are kept with it.
- **H4 holds (high).** Kept in localStorage (`a3d-workspace-v1`), checked on read (`bimWsParse`).

## 7. What was built

- **`src/js/engine/ui/workspaces.js`** (new): the stages, the filter, the person's own sets, the menu.
- **`ui/ribbon.js`**: the workspace button at the tab row's end, before User Interface. The ribbon shows the
  workspace's tabs. When the page opens on a tab the workspace does not have, it opens on the workspace's own first
  tab of the app, so no sister app loads unasked.

## 8. Alternatives

| Option | For | Against |
|---|---|---|
| A filter on the one ribbon, per person (chosen) | every tool still one choice away; no second ribbon | the stages are our guess until the owner changes them |
| Disciplines (V167's Architecture / Structure switch) | already there | they choose the first tab only, not the sister apps |
| Per project | travels with the file | a workspace is how a person works, not what the project is |

## 9. Risks and limits

- **Phones** keep the dock (no ribbon), so they have no workspaces.
- **The BIM mode** shows BimCraft's own ribbon, which the workspaces do not filter.

## 10. Still open

- V347c: one export set.

## 11. Second reader

The unit test checks the stages against the live ribbon model. The browser check runs the menu, a stage, the panels,
a person's own change across a reload, a reset and All tools in the built app.

## 12. References

- The app's own code (P, read 2026-12-06): `ui/ribbon.js`, `ui/revit-dock.js`, `ui/discipline-tabs.js`, `hub/hub.js`.
- Autodesk's workspaces in AutoCAD and Revit's user interface settings (S: as practice, from the product's help, not
  used as data).
- `docs/research/research-eight-apps.md` (D4).
