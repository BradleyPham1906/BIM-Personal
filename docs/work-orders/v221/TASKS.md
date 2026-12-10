# V221 work orders: Wind around buildings, on BimCraft's lattice Boltzmann solver

Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.
Rewritten 2026-12-05: the solver is BimCraft's (`addons/roomair/lib/lbm3d.js`); these tasks are the site's side of it.

Every `[Cline]` task: add one function to `src/js/engine/analysis/lbm-ref.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `tests/unit/lbm-ref.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" tests/unit/lbm-ref.test.mjs
    node --check src/js/engine/analysis/lbm-ref.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [x] WO-01 [Cline] `bimWindFrame(p, dirDeg)`

- **It must:** SPEC 5 WO-01: the plan point [x, z] in the wind frame [u, v]; t = [-sin d, cos d], s = [cos d, sin d], d = dirDeg in radians, the direction the wind comes from, clockwise from north.
- **May use:** Math only.
- **Files:** `src/js/engine/analysis/lbm-ref.js`, `tests/unit/lbm-ref.test.mjs`
- **Budget:** 16
- **Test:** the cases named `WO-01 ...` in `tests/unit/lbm-ref.test.mjs`. **Score:** 0.

- Done 2026-12-10: built by Claude in `src/js/engine/analysis/lbm-ref.js`; its cases pass in `tests/unit/lbm-ref.test.mjs`.

---

## [x] WO-02 [Cline] `bimWindDomain(ext, H, m, dx, maxCells)`

- **It must:** SPEC 5 WO-02: the lattice's cells and spacing for the buildings' extent and height with the margins m (multiples of H); dx grows by 1.25 until the cells fit maxCells; null for a bad H, dx or maxCells.
- **May use:** Math only.
- **Files:** `src/js/engine/analysis/lbm-ref.js`, `tests/unit/lbm-ref.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-02 ...` in `tests/unit/lbm-ref.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

- Done 2026-12-10: built by Claude in `src/js/engine/analysis/lbm-ref.js`; its cases pass in `tests/unit/lbm-ref.test.mjs`.

---

## [x] WO-03 [Cline] `bimWindSolids(dom, blocks)`

- **It must:** SPEC 5 WO-03: a Uint8Array, 1 where a block's ring (even-odd) holds the cell's centre in plan and y0 <= its height < y1; cells indexed i + nx (j + ny k).
- **May use:** Math only.
- **Files:** `src/js/engine/analysis/lbm-ref.js`, `tests/unit/lbm-ref.test.mjs`
- **Budget:** 36
- **Test:** the cases named `WO-03 ...` in `tests/unit/lbm-ref.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

- Done 2026-12-10: built by Claude in `src/js/engine/analysis/lbm-ref.js`; its cases pass in `tests/unit/lbm-ref.test.mjs`.

---

## [x] WO-04 [Cline] `bimWindSpeeds(ux, uy, uz, nx, ny, k, scale)`

- **It must:** SPEC 5 WO-04: the speeds of the layer k, times scale, as a Float32Array of nx ny.
- **May use:** Math only.
- **Files:** `src/js/engine/analysis/lbm-ref.js`, `tests/unit/lbm-ref.test.mjs`
- **Budget:** 16
- **Test:** the cases named `WO-04 ...` in `tests/unit/lbm-ref.test.mjs`. **Score:** 0.

- Done 2026-12-10: built by Claude in `src/js/engine/analysis/lbm-ref.js`; its cases pass in `tests/unit/lbm-ref.test.mjs`.

---

## [x] WO-05 [Cline] `bimLbmBytes(n, q, bytes, buffers)`

- **It must:** SPEC 5 WO-05: n^3 q bytes buffers (buffers 1 unless positive).
- **May use:** nothing.
- **Files:** `src/js/engine/analysis/lbm-ref.js`, `tests/unit/lbm-ref.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-05 ...` in `tests/unit/lbm-ref.test.mjs`. **Score:** 0.

- Done 2026-12-10: built by Claude in `src/js/engine/analysis/lbm-ref.js`; its cases pass in `tests/unit/lbm-ref.test.mjs`.

---

## [x] WO-06 [Claude] The wind analysis

Claude's: a module worker that imports BimCraft's `lbm3d.js` from the edition's path (as `bimCoreManifold` imports its
Manifold) and runs it; the margins, the effective nu and Cs read in their sources and recorded (SPEC part 3); the site's
buildings and terrain as cells (WO-01 to WO-03), the ground a wall, the inlet at u = 0, the outlet at the far end, the top
and sides open; the plane at 1.5 m drawn in Analyze (WO-04), with its label; a unit test of the wiring in tests/unit/;
npm run modules; one browser check.

- Done 2026-12-10: `src/js/engine/analysis/wind-panel.js`. A module worker made at run time imports BimCraft's
  `lbm3d.js` by its address in the edition (`runtime/bimcraft-app/0.13.0/.../addons/roomair/lib/lbm3d.js`) and runs it
  unchanged. Margins 5 H up, 15 H down, 5 H to the sides and above: the work order's figures, commonly given for COST 732
  (Franke et al. 2007), whose text was not read here, so they are recorded as the work order's. The lattice speed 0.1, the
  relaxation floor 0.52 (lattice nu (0.52 - 0.5) / 3) and Cs 0.1 are BimCraft's room-air DEFAULTS (`room.js`, read 2026-12-10).
  The inlet is a uniform wind; the ground and the buildings are walls; the top is held at the free wind; the sides wrap; the
  far end is an outlet. Each building is its mesh's convex plan outline, from its lowest to its highest point, on flat ground
  at the lowest base. Terrain is not cells yet. The plane at 1.5 m is drawn over the plan with the label. Wind (qualitative)
  is a row in Analyze, Climate; the ribbon is Massing & Site, Site, Wind; the command is WIND. Tests:
  `tests/unit/wind-panel.test.mjs` (the set-up, and lbm3d.js run on it as the worker runs it: stable, with a slower wake);
  browser check `tests/e2e/bim_phase221_wind_check.mjs` 13/13.

---

## [x] WO-07 [Claude] The records

PIPELINE row 221, Notion.
- Done 2026-12-10: PIPELINE row 221, the STATUS log, QUEUE, Notion.
