# V405 work orders: the toolbar

Spec: `SPEC.md` in this folder. Research: `docs/research/research-interface-order.md`. D1 answered as recommended (the owner, 2026-12-27). After V402 and V404.
Implementation target: local `main`. One task at a time, top to bottom. `[ ]` open, `[x]` done, `[skipped]` left for Claude.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `tests/unit/v405.test.mjs` since it was built (2026-12-27). They were proven
against a reference implementation, not kept: all pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v405/v405.test.mjs
    npm test

Scores are from `../ROUTING.md`.

---

## [x] C-00 [Claude] The groups

- Make `src/js/engine/ui/tool-groups.js` with its header comment and `BIM_TG_STEPS` as SPEC 3, each id looked up in the command catalogue; its line in `src/index.html` before `clean-screen.js`; `npm run modules`, the build.

---

## [x] WO-01 [Claude] `bimTgPick(tool, used)`

- **Implement:** SPEC part 4, WO-01, in full.
- **It must:** put the variant used last on the button, and keep the button's own id as its slot.
- **Example:** Line, with Arc used last: the name Arc, the slot still Line's.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/tool-groups.js`, `docs/work-orders/v405/v405.test.mjs`
- **Budget:** 14
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v405/v405.test.mjs`.
- **Distinguishing case:** a variant that no longer exists falls back to the tool itself. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v405 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Claude] `bimTgRow(groups, has, n)`

- **Implement:** SPEC part 4, WO-02, in full.
- **It must:** lay the groups in one row with a line between them, and give back what does not fit.
- **Example:** Select, then Wall and Line, then Measure, two fit: Select, a line, Wall; the rest in `more`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/tool-groups.js`, `docs/work-orders/v405/v405.test.mjs`
- **Budget:** 24
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v405/v405.test.mjs`.
- **Distinguishing case:** a group with nothing to show leaves no line behind. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v405 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-03 [Claude] `bimTgTip(name, key, hint)`

- **Implement:** SPEC part 4, WO-03, in full.
- **It must:** write a tool's tooltip.
- **Example:** `'Wall (WA): draw a wall by its ends'`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/tool-groups.js`, `docs/work-orders/v405/v405.test.mjs`
- **Budget:** 6
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v405/v405.test.mjs`.
- **Distinguishing case:** no key gives no empty brackets. Asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v405 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+0+0 = 0.

---

## [x] C-04 [Claude] The icons

- One look: 24 grid, 1.6 line, round ends, no fill, as `A3DR_ICONS`. Reuse what is there; draw the rest. Each shown to the owner in one sheet, 20 px, dark and light.

---

## [x] C-05 [Claude] The bar drawn, the variants, the keys

- SPEC 4, Claude's. `bimCsReach()` reads the groups and their variants, so V377's test still proves nothing was lost.

---

## [x] C-06 [Claude] The check, once, before the phase closes

- `tests/e2e/bim_phase405_toolbar_check.mjs`: every step, by mouse, keys and finger, at each of the four edges; a variant is chosen, used, and still on top after a reload. Six widths: nothing cut.
- Tests to `tests/unit/`. The guide, PIPELINE, Notion.

---

Done, 2026-12-27. As built, where it differs from the lines above:

- The bar is drawn in a file of its own, `src/js/engine/ui/tool-bar.js`; `clean-screen.js` is 60 lines shorter.
- **Names kept** where a thing already has one in the cards and in Find: Draw a mass, Push a face, Make building, Analyze design, Present design. One name each (V404) comes first.
- **Left out, for want of a command of their own:** two lots merged (it is in the Lots card), and *make it again* (Make building does it, once there is a building).
- **Program** has Select, Room, Relations, Areas and Measure, shown while the table is beside the drawing. *Rooms* is the table itself, already open.
- **The grip** is a Tab stop of its own beside the tools' one, because the arrow keys move the bar on it (V394).
- **More** has the other ways of each tool it holds, so none is lost on a phone.
- **Found and mended:** Enter or Space on a button reached with the keyboard ran the last command again instead of the button, everywhere in the app; and with something selected
  the arrow keys would have moved it instead of going along the bar (`bimTgOwn`, first in the key chain).
- The icons on one sheet, dark and light, at 20 px: `docs/research/experiments/v405-toolbar/icons.html`, written by `icons.mjs` there.
