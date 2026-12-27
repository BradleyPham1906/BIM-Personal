# Keeping the vendored upstreams current (V321)

The owner, 2026-11-29: "what if our tool need updates from their repos? how do we sync everytime they update their
codes on their repos? like BIMcraft and that open they work on it all the time".

## How it works

The app never fetches an upstream at run time: each one is a pinned copy under `runtime/`, checked by size and SHA-256
(`runtime/MANIFEST.json`, `tools/check_runtime.py`). So an upstream release changes nothing until someone takes it.
That is on purpose: the app talks to these libraries through adapters (the BIM mode's panel mirror reads BimCraft's
markup, the building is drawn by BimCraft's core, Import IFC calls That Open's API), and a new release can rename any of them.

Since V329 (the owner, 2026-12-05: "i want everything automatic. im too lazy to update and click") all of it is
automatic. Every day `.github/workflows/upstream.yml`:

1. **Watches.** `python3 tools/upstream_update.py --list` names each upstream that is behind (`tools/upstream_check.py`
   is the same comparison, as a report).
2. **Takes each update.** `python3 tools/upstream_update.py <id>` (`thatopen`, `bimcraft-edition`, `bimcraft-core`, `civilcraft-edition`, `cadcraft-edition`, `partcraft-edition`, `takeoffcraft-edition`, `markupcraft-edition`, `modelcraft-edition`, `detailcraft-edition`)
   does the steps below on the branch `upstream/<id>`: pins, rebuild, the loaders' paths and SRIs, the old folder
   removed, the licences read again, BimCraft's commands and add-ons compared.
3. **Proves it.** The checks below, browser suites included, run in the same job.
4. **Merges or stops.** The result is a pull request "Upstream: ..." whose body is the script's report. "ready" (every
   check passed, no licence changed) is merged at once and Pages is redeployed. "blocked" (a LICENSE changed, or a licence
   the library rule does not allow appeared) or "failed" (a check failed) stays open: the owner decides on a licence; fix a failing adapter on a separate branch from main.
   A manual commit at the tip stops the bot from replacing that branch. A lease protects concurrent edits. New BimCraft commands are listed, not blocking: the audit's
   overlap gate (`docs/research/duplication-audit.md`) decides whether the app exposes them.
5. **Reports.** The Actions summary and the "Upstream updates" issue link to the latest run, list PR ages and name failed checks.
   An open PR gets a **Needs attention** flag after 48 hours, measured from creation even if the bot edits it daily.
   A failed check, unreachable registry, refused merge, licence hold or unresolved update keeps the issue open and fails the job.
   Each update has 15 minutes before the job continues to the next one. A later daily run retries from main.

The Craft checks use full headless Chromium. The headless shell can crash when an edition asks whether on-device speech
recognition is available. Keep the full browser installed. For BimCraft the updater builds once to load the new edition,
runs `node tools/bim_tools.mjs`, then rebuilds before validation. A missing Wall command stops the update.
The list is read once a building can be closed there: 0.16 keeps its drawing tools on with nothing open. The first-press check
(`bim_phase373_first_press_check.mjs`) runs with it, since that change made Wall open BimCraft's own window in a new project.
A tool an edition moves or renames is noted in `MOVED` in `tests/unit/clean-screen.test.mjs`, once its new place is known.
For That Open, check the module paths in the report against the installed Three.js package. Keep the last working
bundle until both the import check and the normal build and IFC tests pass.

Run any of it by hand: `python3 tools/upstream_update.py --list`, `python3 tools/upstream_update.py thatopen`, or the
workflow's "Run workflow" button. Pull requests made by the workflow do not start CI (GitHub's rule for its own token);
the workflow runs the same checks itself, and more.

| Upstream | Where pinned | What runs it |
|---|---|---|
| That Open (`@thatopen/components`, `-front`, `fragments`), web-ifc, camera-controls, potree-core | `tools/thatopen/package.json` and `PINS` in `build_thatopen.mjs` | IFC import (Review retired in V334) |
| three.js | the same two places, and `tools/three/package.json` | the rendered view |
| BimCraft browser edition | `TAG`, `ZIP_SHA256`, `VERSION` in `tools/bimcraft/copy_edition.py` | the BIM mode |
| BimCraft source core | `REV` in `tools/bimcraft/roots.mjs` | Design's tools on the building |
| CivilCraft browser edition (V337) | `TAG`, `ZIP_SHA256`, `VERSION` in `tools/civilcraft/copy_edition.py` | the Civil mode |
| CadCraft browser edition (V338) | `TAG`, `ZIP_SHA256`, `VERSION` in `tools/cadcraft/copy_edition.py` | the CAD mode |
| PartCraft browser edition (V339) | `TAG`, `ZIP_SHA256`, `VERSION` in `tools/partcraft/copy_edition.py` | the Parts mode |
| TakeoffCraft browser edition (V341) | `TAG`, `ZIP_SHA256`, `VERSION` in `tools/takeoffcraft/copy_edition.py` | the Takeoff mode |
| MarkupCraft browser edition (V342) | `TAG`, `ZIP_SHA256`, `VERSION`, `OCR_KEEP` in `tools/markupcraft/copy_edition.py` | the Markup mode |
| ModelCraft browser edition (V343) | `TAG`, `ZIP_SHA256`, `VERSION` in `tools/modelcraft/copy_edition.py` | the Model mode |
| DetailCraft browser edition (V344) | `TAG`, `ZIP_SHA256`, `VERSION` in `tools/detailcraft/copy_edition.py` | the Detail mode |

## Steps (what `tools/upstream_update.py` does)

**That Open, web-ifc, three.js**

1. Set the new versions in `tools/thatopen/package.json` and in `PINS` in `tools/thatopen/build_thatopen.mjs` (and
   `tools/three/package.json` for three.js).
2. `cd tools/thatopen && npm install --ignore-scripts && node build_thatopen.mjs`. That writes `runtime/thatopen/<ver>/`,
   the licences and the manifest entries. For three.js, also `node tools/three/build_three.mjs`.
3. Point the loader at the new folder if the version is part of the path (`src/js/engine/io/thatopen-runtime.js`).

**BimCraft browser edition (a new release)**

1. Download the release zip from `github.com/getcadcraft/bimcraft/releases`, note its SHA-256.
2. Set `VERSION`, `TAG`, `ZIP_NAME`, `ZIP_SHA256`, `TOP` in `tools/bimcraft/copy_edition.py`.
3. `python3 tools/bimcraft/copy_edition.py <zip>`; then re-pin the `FILES.json` tree entry in `runtime/MANIFEST.json`.
4. Point `BIM_CRAFT_APP` in `src/js/engine/bim/bimcraft-app.js` at the new folder. Remove the old folder in the same PR.

**CivilCraft browser edition (V337, a new release)**

The same steps as BimCraft's edition, with `tools/civilcraft/copy_edition.py` (it runs BimCraft's script with CivilCraft's
pins, so the languages, the two edits to `index.html` and the app's name and look are the same), the folder
`runtime/civilcraft-app/<version>/` and `CIVIL_CRAFT_APP` in `src/js/engine/civil/civilcraft-app.js`.

**CadCraft browser edition (V338, a new release)**

The same again, with `tools/cadcraft/copy_edition.py`, the folder `runtime/cadcraft-app/<version>/` and `CAD_CRAFT_APP` in
`src/js/engine/cad/cadcraft-app.js`.

**PartCraft browser edition (V339, a new release)**

The same again, with `tools/partcraft/copy_edition.py`, the folder `runtime/partcraft-app/<version>/` and `PART_CRAFT_APP`
in `src/js/engine/parts/partcraft-app.js`. Read h5wasm's licence again: the owner approved it by name at 0.10.3.

**TakeoffCraft browser edition (V341, a new release)**

The same again, with `tools/takeoffcraft/copy_edition.py`, the folder `runtime/takeoffcraft-app/<version>/` and
`TAKEOFF_CRAFT_APP` in `src/js/engine/takeoff/takeoffcraft-app.js`. Check `fixedqty.js` still reads the
`cadcraft-quantities` file at version 1 and `units.js` still lists the units the model's quantities use (the unit test does).

**MarkupCraft browser edition (V342, a new release)**

The same again, with `tools/markupcraft/copy_edition.py`, the folder `runtime/markupcraft-app/<version>/` and
`MARKUP_CRAFT_APP` in `src/js/engine/markup/markupcraft-app.js`. The copy keeps English OCR data only (`OCR_KEEP`);
check `window.markupcraft` still has `openFiles`, `files`, `sheets` and `store` (the browser check does).

**ModelCraft browser edition (V343, a new release)**

The same again, with `tools/modelcraft/copy_edition.py`, the folder `runtime/modelcraft-app/<version>/` and
`MODEL_CRAFT_APP` in `src/js/engine/model/modelcraft-app.js` (its `stl` path too). Check `io/stl.js` still exports
`readStl` and `exportStl` in millimetres, Z up (the unit test reads it) and that `window.modelcraft.model` is still there.

**DetailCraft browser edition (V344, a new release)**

The same again, with `tools/detailcraft/copy_edition.py`, the folder `runtime/detailcraft-app/<version>/` and
`DETAIL_CRAFT_APP` in `src/js/engine/detail/detailcraft-app.js` (its `profiles` path too). The unit test applies our
members through the new `model.js` and checks our profiles with the new `profiles.js` `cleanCustom`.

**BimCraft source core (a new commit)**

1. `git clone https://github.com/getcadcraft/bimcraft <dir> && git -C <dir> checkout <rev>`.
2. Set `REV` in `tools/bimcraft/roots.mjs`; `node tools/bimcraft/copy_upstream.mjs <dir>`;
   `node tools/bimcraft/build_bimcraft.mjs`.
3. Re-pin `BIM_CRAFT.sri` in `src/js/engine/bim/bimcraft-core.js` to the new bundle's SHA-256.

## Checks for every update

- `python3 tools/check_runtime.py`, `npm run check`, `npm test`, `python3 tools/build_app.py`.
- The browser suites of what the upstream runs, each started on the full screen since V377 (`node --import ./tests/e2e/full_screen/full_screen.mjs <file>`): That Open: `tests/e2e/bim_phase334_ifc_check.mjs` (Import IFC; V334 removed Review's check); BimCraft:
  `bim_phase309_bimcraft_check.mjs`, `bim_phase327_handoff_check.mjs`, `bim_phase329_fixes_check.mjs`,
  `bim_phase331_building_tools_check.mjs`, `bim_phase332_design_gone_check.mjs`; CivilCraft: `bim_phase337_civilcraft_check.mjs`; CadCraft:
  `bim_phase338_cadcraft_check.mjs`; PartCraft: `bim_phase339_partcraft_check.mjs`; TakeoffCraft: `bim_phase341_takeoffcraft_check.mjs`; MarkupCraft: `bim_phase342_markupcraft_check.mjs`; ModelCraft: `bim_phase343_modelcraft_check.mjs`; DetailCraft: `bim_phase344_detailcraft_check.mjs`.
- When a BimCraft suite fails on a panel or ribbon, the likely cause is a renamed selector in its AutoRev markup
  (`.ws-ribbon`, `.ws-tool[data-ws-command]`, `aside.bc-panel`): fix `ribbon.js`, `bim-mirror.js` or `brand.css`, never
  BimCraft's files.
- When the CivilCraft suite fails on the ribbon's Civil tab, the likely cause is a renamed selector in its toolbar
  (`.cv-tools`, `.cv-tool-group`, `.cv-tool-row`, `[data-cmd]`): fix `civil/civilcraft-app.js`, never CivilCraft's files.
  CadCraft's is the same with `.cc-tools` (`cad/cadcraft-app.js`), PartCraft's with `.pc-tools` (`parts/partcraft-app.js`), TakeoffCraft's with `.tc-tools` and `data-act` or `data-tool` (`takeoff/takeoffcraft-app.js`), MarkupCraft's with `.mc-tools` the same way (`markup/markupcraft-app.js`), ModelCraft's with `.mc-tools` and `data-export` too (`model/modelcraft-app.js`), and DetailCraft's with `.dc-tools` and `data-act` (`detail/detailcraft-app.js`).
- The licence of each upstream is read again. A changed LICENSE file, or a licence the library rule does not allow
  (`LIC_OK` in `tools/upstream_update.py`, CLAUDE.md's list), stops the update until the owner decides. A new licence
  the rule already allows is listed in the report and does not stop it (2026-12-06: 0BSD, BSD-2-Clause and PSF-2.0
  held all eight 0.13.0 editions).
- An edition's core folder, `assets/apps/<app>/<name>/`, is named by the edition: 0.12.1 used the full version, 0.13.0
  uses major.minor (`0.13`). Never build that path from the version: write it out (`apps/<app>/<name>/`, as
  `craft-docs.js`, `modelcraft-app.js`, `detailcraft-app.js`, `civilcraft-app.js` do) and the updater rewrites it when
  the folder is renamed; unit tests read it from the folder (`fs.readdirSync`).
- These browser checks also run on main whenever the app changes (`.github/workflows/upstream-checks.yml`), so a
  change that breaks them opens the issue "Upstream checks failing on main" the day it lands, not at the next release.
  A phase that renames a ribbon tab or moves a panel updates these checks with it; they find a tab by its
  `data-ribtab` id, not its label.
