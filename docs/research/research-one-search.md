# V346: one search over every tool (Ctrl+K), with why a tool cannot run

Date: 2026-12-06. The owner, on all eight getcadcraft apps: "a unified system architecture where everything talks,
understand, no colliding, run smoothly transition". `research-eight-apps.md` D4, step 3 of the unified layer: Ctrl+K over
the app's commands and every app's toolbar, which says why a tool cannot run now.

## 1. Question

- Ctrl+K (the shell's command palette, V113 to V142) searched the app's own commands only.
- The seven sister apps' tools were reachable only from their ribbon tabs, and only once a tab was open.
- Can one search find every tool, start it where it lives, and say why when it cannot run?

## 2. Hypotheses (falsifiable)

- **H1.** Every sister app's toolbar can be read from its vendored page without loading it. The tools read this way are
  the ones the ribbon shows from the live page.
- **H2.** A tool chosen in the search can run as its ribbon button runs: its tab opened if need be, then its own control
  pressed in its page.
- **H3.** The reasons a tool cannot run can be told before it is tried:
  - the app's edition cannot open from a file;
  - the app did not start;
  - the tool is greyed out or not shown in the app now.
- **H4.** The app's own commands keep their place: a search that matches both lists the app's command first.

## 3. Method

- **Reading the palette and the catalogue.**
  - `src/js/shell/shell.js`: the palette shows a row's `off` reason and does not run that row.
  - `commands/command-catalogue.js`: `bimCmdCatalog`, `bimCmdSearch` (tiers, then use, then catalogue order), `bimCmdOff`
    and `bimCmdRun`.
- **Reading each mode's toolbar reader** (`...AppModel`, V337 to V344). Each app's toolbar is `.<p>-tools`, grouped by
  `.<p>-tool-group` (its `aria-label`). Its tools are buttons in `.<p>-tool-row` and menu items, each with a
  `data-cmd`, `data-act`, `data-tool` or `data-export` attribute.
- **Reading the hub.** `hubCraftPress` opens an app's tab and presses a control when its page is ready.
- **Unit test.** `tests/unit/craft-search.test.mjs`. **Browser check.** `tests/e2e/bim_phase346_one_search_check.mjs`.

## 4. Results (measured here)

| Measure | Value |
|---|---|
| Tools in the index | 862 places, 859 tools: three are in two groups of one app (Civil's Measure; CAD's Erase and Wall) |
| By app | CAD 304, Parts 219, Model 106, Civil 80, Markup 61, Takeoff 47, Detail 45 |
| Detail and Model, against their ribbon tabs (V344, V343) | 45 and 106: the same |
| "fillet" | the app's FILLET first, then CAD's Fillet, then Parts' two |
| "detail beam" chosen in the palette | the Detail tab opened, Beam started in DetailCraft |
| A tool DetailCraft greys out (New, on an empty model) | "greyed out in Detail now (New model)"; it does not run |
| The app opened from a file | "Detail opens only when the app is served over the web (http or https), not from a file" |
| The build | +90 KB (the index) |
| V346 browser check | 9 of 9; `npm test` 566 |

## 5. Findings

- **H1 holds (high).** `tools/craft_tools.py` reads each page as the modes read the live one. The unit test finds each
  tool's control in its page. The counts for Detail and Model match their ribbon tabs.
- **H2 holds (high).** A tool's control is `.<p>-tools [data-<kind>="<value>"]`, the same selector its ribbon button
  presses (the unit test compares it with each mode's own selector).
- **H3 holds (high).** All three reasons come from what the app already knows:
  - the mode's URL rule (no edition from `file:`);
  - the mode's state (`failed`);
  - the live control (`disabled`, `aria-disabled`, not in the toolbar).
- **H4 holds (high).** The sister apps' tools come after the app's own in the catalogue, and the search's last
  tie-break is catalogue order.

## 6. What was built

- **`tools/craft_tools.py`** writes `src/js/engine/hub/craft-tools.js` (`HUB_CRAFT_TOOLS`: tab, group, id, label, title).
  `--check`, in `npm run check`, fails when a vendored page changed and the index did not. The upstream update writes
  the index before it builds.
- **`src/js/engine/hub/craft-search.js`**:
  - `hubCraftToolItems`: the catalogue's entries, one per tool, with every place it is in.
  - `hubCraftToolSel`: the tool's control in its app's page.
  - `hubCraftToolOff`: why it cannot run now.
  - `hubCraftToolRun`: run it as its ribbon button runs.
- **`commands/command-catalogue.js`**:
  - the catalogue ends with the sister apps' tools;
  - `bimCmdOff` gives their reason;
  - `bimCmdRun` runs them;
  - each row's kind is `craft`.
- **Nothing in the palette changed.** It already lists rows with where they are, greys a row that cannot run and says
  why, and keeps the recently used.

## 7. Alternatives

| Option | For | Against |
|---|---|---|
| An index written from each vendored page, checked in `npm run check` (chosen) | every tool, before any app loads; searched at once | a page that builds its toolbar in code would be missed (none of the seven does) |
| Each app's page loaded to read its toolbar | the live toolbar | seven pages loaded for a search; the palette searches as one types |
| Only the hub's curated lines (about 15 per app) | already there | "every tool" was asked for: 859 |
| A search of its own beside the palette | none | two searches; the owner asked for one |

## 8. Risks

- **Labels are the page's English.** The apps are copied English only (V340), so the index and the live labels agree.
- **A tool that needs a state in its app** (a selection, an open file) runs and lets the app say so, as its own button
  does. Only a control the app itself greys out is called out beforehand, and only once its page is loaded.
- **The build is 90 KB larger.** The index is data the search needs at once.

## 9. Still open

- V347: open any file (routing), workspaces by stage, one export set.

## 10. Prior art

- The palette (V113, V128, V142): search tiers, recent commands, "not available here" with the reason.
- The hub (V326 to V337c): `hubCraftPress`, the apps' tabs.

## 11. Second reader

The unit test re-checks each of the 862 entries against its app's own page and each selector against the mode's own. The
browser check runs the search, the palette, a run, a greyed-out tool and the page from a file in the built app.

## 12. References

- The app's own code (P, read 2026-12-06): `src/js/shell/shell.js` (the palette), `commands/command-catalogue.js`,
  `hub/hub.js`, `hub/manifests.js`, and each mode's `...AppModel` and `...AppSel`.
- Each sister app's vendored page, edition 0.12.1: `runtime/<app>-app/0.12.1/index.html`.
- `docs/research/research-eight-apps.md` (D4).
