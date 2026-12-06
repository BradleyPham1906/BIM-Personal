# V343: ModelCraft as a block (the model domain), beside the app's own modeller

Date: 2026-12-06. The owner, on all eight getcadcraft apps: "a unified system architecture where everything talks,
understand, no colliding". `research-eight-apps.md` D1 puts ModelCraft (getcadcraft/modelcraft, Apache-2.0) third of
the four. D3: it is a tab beside the app's own modeller, both kept, and the hub's winners choose where the two do one
thing.

## 1. Question

- Can ModelCraft's browser edition be a tab of the app's ribbon, as the other sister apps are?
- Can our solids go to it and come back, as Parts' do (V339), without its user saving or opening a file?
- Can two modellers live in one app without colliding?

## 2. Hypotheses (falsifiable)

- **H1.** The edition runs from a sub-folder with plain headers and no request off the site.
- **H2.** ModelCraft's own Import takes our STL without a question, in the units and axes we write.
- **H3.** ModelCraft's own STL writer can be called from the app: what is modelled there comes back as one mesh in place of
  what was sent, in one Undo step.
- **H4.** ModelCraft's tools sit in a hub domain of their own, so none collides with the app's design tools.

## 3. Method

- **Pinned zip.** `modelcraft-browser-edition-v0.12.1.zip`, tag `modelcraft-v0.12.1`, SHA-256 `a9f9611f...d4691`.
  It is copied by `tools/modelcraft/copy_edition.py` (BimCraft's script with ModelCraft's pins), English only.
- **Reading its code.**
  - `modelcraft.js`: `window.modelcraft` (`model`, `tools`, `fileName`).
  - `import-ui.js`: `importFile`. An STL is read with `unit: 'mm'` and no question asked (DXF and DWG do ask).
  - `io/stl.js`: `readStl`, `importStl` and `exportStl`. Binary STL, in millimetres, Z up; its header names the app.
  - `tools.js`: `Tools.name`, the active tool.
  - Its `index.html` toolbar: `.mc-tools`, `.mc-tool-group` (File, Edit, Camera, Draw, Modify, Organize), and
    `button.mc-tool` with `data-act`, `data-tool` or, in the menus, `data-export`.
- **Unit test.** `tests/unit/modelcraft-app.test.mjs`. It imports ModelCraft's own `io/stl.js` in Node and reads the STL
  the app writes.
- **Browser check.** `tests/e2e/bim_phase343_modelcraft_check.mjs`.

## 4. Results (measured here)

| Measure | Value |
|---|---|
| Vendored, English only | 1,547 files, 46,512,294 bytes; 6.9 MB new to the repository (V340) |
| Ready in Chromium | about 0.9 s after the tab is pressed |
| Requests off the site | none |
| A selected 2 x 3 x 1 m box, the tab shown | in ModelCraft by itself: 12 triangles; its own STL writer gives back 2 x 1 x 3 (Z up) |
| A mirrored copy made there, the tab left | one solid of 24 triangles in our model, in place of the box; the other solid kept |
| Shown and left again with nothing changed | nothing more comes back |
| ModelCraft's toolbar on the ribbon | 6 groups, 106 tools (19 exports), 43 with icons |
| V343 browser check | 15 of 15; `npm test` 551 |

## 5. Findings

- **H1 holds (high).**
- **H2 holds (high).** `importFile` reads an STL in millimetres with no question asked. The app writes millimetres,
  Z up (Parts' writer, `partCraftAppStl`), and ModelCraft's reader takes the file as written.
- **H3 holds (high).** `exportStl(model)` is an export of `io/stl.js`. The mode loads that module in ModelCraft's own page
  through a dynamic import, so the bytes are ModelCraft's own. Parts' reader (`partCraftAppFromStl`) turns them back into
  our metres, Y up.
- **H4 holds (high).** The `model` domain is ModelCraft's alone (15 lines). The app's own push/pull and components stay
  in its own tools; the unit test finds no collision in the domain.
- **The two modellers.** They do not share one model. ModelCraft works on what was sent to it, and the result comes back
  as one mesh. The app's elements (walls, slabs) keep their own data only when they are not sent.

## 6. What was built

- **The mode.** `src/js/engine/model/modelcraft-app.js` holds ModelCraft in a frame over the drawing area. It is the rail's
  Model tab (hidden under the ribbon), opened by the `MODELCRAFT` command (aliases `MODELMODE`, `FREEFORM`,
  `SKETCHMODEL`). `MODEL` was already the command for the drawing's Model tab.
- **One app.** Model is a ribbon tab after Markup (`HUB_CRAFTS`). The tab is ModelCraft's own toolbar, its export menu
  included (`export:` ids), read from its page and redrawn when it changes. Send model, Bring back, Help and Settings sit
  at the tab row's end.
- **Kept in step.** When the tab is shown, the selected solids go there if ModelCraft has nothing of its own. When it is
  left, a model that changed there comes back in their place.
- **The hub.** A new domain, `model`, with 15 ModelCraft lines across File, Modify and Organize.
- **The upstream watch.** It now tracks `modelcraft-edition`.

## 7. Alternatives

| Option | For | Against |
|---|---|---|
| STL both ways, ModelCraft's own reader and writer (chosen) | the same path as Parts; no question asked; the bytes are ModelCraft's own | one mesh back: no groups, components or colours |
| glTF both ways | groups, materials | the app reads no glTF yet; more code on our side |
| ModelCraft's own `.modelcraft` file | everything it knows | the app cannot read it; ModelCraft is the only reader |
| Replace the app's modeller with ModelCraft | one modeller | the owner chose both (D3) |

## 8. Risks

- **`window.modelcraft.model` and `io/stl.js`** are not a documented interface. The unit test imports `io/stl.js` and the
  browser check reads `model` and `tools.name`.
- **One mesh back.** Components and groups made in ModelCraft become one solid. Its session keeps them, so a later
  bring back has them again.
- **Elements sent lose their data.** A wall sent and brought back is a plain solid. The status line says what was
  replaced, and Undo brings the wall back.

## 9. Still open

- Groups and components back as separate solids (glTF, once the app reads it).
- The model kept with the project file (V345).

## 10. Prior art

- The Parts mode (V339): the same STL both ways, the same send, bring back and keep-in-step rules.
- The Civil, CAD, Takeoff and Markup modes (V337 to V342).

## 11. Second reader

The browser check re-measures H1 to H3 in the built app, through ModelCraft's own STL writer and its tool state, not
through our code's view of them.

## 12. References

- getcadcraft/modelcraft release `modelcraft-v0.12.1` (P, read 2026-12-06): the zip; `index.html`; and from
  `assets/apps/modelcraft/0.12.1/`: `modelcraft.js`, `import-ui.js`, `io/stl.js`, `tools.js`. Also `LICENSE`,
  `THIRD_PARTY.md` and `TRADEMARKS.md`.
- `docs/research/research-eight-apps.md` (D1 to D4); `docs/research/research-partcraft.md` (the STL path).
