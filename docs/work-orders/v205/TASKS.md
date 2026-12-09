# V205 work orders: LOD-G, Gaussian splats as a backdrop

Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/render/splats.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `docs/work-orders/v205/v205.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v205/v205.test.mjs
    node --check src/js/engine/render/splats.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [x] WO-01 [Cline] `bimSplatParse(buf)`

- **It must:** SPEC 5 WO-01: an ArrayBuffer of 32-byte splats, little-endian: position float32 x3 at 0, scale float32 x3 at 12, colour uint8 x4 at 24, rotation uint8 x4 at 28 read as (b - 128) / 128. {n, pos, scale (Float32Array n*3), rgba (Uint8Array n*4), rot (Float32Array n*4)}; a length not a multiple of 32 gives {error: 'not a .splat file (its length is not a multiple of 32)'}.
- **May use:** nothing.
- **Files:** `src/js/engine/render/splats.js`, `docs/work-orders/v205/v205.test.mjs`
- **Budget:** 60
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v205/v205.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Cline] `bimSplatBounds(pos)`

- **It must:** SPEC 5 WO-02: {min, max, centre} of the [x, y, z] triples; null for none.
- **May use:** nothing.
- **Files:** `src/js/engine/render/splats.js`, `docs/work-orders/v205/v205.test.mjs`
- **Budget:** 24
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v205/v205.test.mjs`. **Score:** 0.

---

## [x] WO-03 [Cline] `bimSplatFit2(a0, a1, b0, b1)`

- **It must:** SPEC 5 WO-03: in plan (x, z): s = |b1 - b0| / |a1 - a0|, rot = the difference of their headings (atan2(dz, dx)), t = b0 - s R a0 in plan and b0[1] - s a0[1] in height. {s, rot, t}; null when either pair's plan length is under 1e-9.
- **May use:** nothing.
- **Files:** `src/js/engine/render/splats.js`, `docs/work-orders/v205/v205.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v205/v205.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-04 [Cline] `bimSplatApply(T, p)`

- **It must:** SPEC 5 WO-04: [s (cos x - sin z) + t0, s y + t1, s (sin x + cos z) + t2].
- **May use:** nothing.
- **Files:** `src/js/engine/render/splats.js`, `docs/work-orders/v205/v205.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v205/v205.test.mjs`. **Score:** 0.

---

## [x] WO-05 [Cline] `bimSplatOrder(pos, eye)`

- **It must:** SPEC 5 WO-05: the indices sorted by squared distance from the eye, farthest first, ties by index; [] for none.
- **May use:** nothing.
- **Files:** `src/js/engine/render/splats.js`, `docs/work-orders/v205/v205.test.mjs`
- **Budget:** 24
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v205/v205.test.mjs`. **Score:** 0.

Audit 2026-12-09:
- WO-01, WO-02 and WO-05 are right. WO-05 now breaks ties by index itself rather than relying on the sort.
- WO-03's move used `a1 - a0` in place of `a0`.
- WO-04 ignored the turn.
- Both were fitted to their one test, and both are rewritten to the spec.
- The tests are in `tests/unit/splats.test.mjs`, with the general case.

---

## [x] WO-06 [Claude] Splats in the rendered view

Reopened 2026-12-09 (audit). A batch commit on 2026-11-26 (`572ba9cb`, V226 WO-01) ticked WO-06 and WO-07, but nothing
in the engine called the splat functions: neither was built.

Done 2026-12-09 (Claude). `render/splat-layer.js`: a .splat opened from Open or Insert (`io/import-entry.js`) becomes a
record in `A3D.splats` (saved with the project and in undo; the bytes in this browser's database under `splat:<id>`, put
back when the same file is opened again), on the layer Splat backdrop (made, not made current), never an object, so
never selected, measured, snapped to or exported. Properties, View (no selection): each capture with Place, Upside down
and Remove. Place: four clicks (a capture point, the model point, twice), `bimSplatFit2`, the error said
(`bimSplatFitError`). `render/splat-draw.js`: one instanced square a splat, its spread projected through the camera,
faded as a Gaussian, back to front (`bimSplatOrderFast`, a 16-bit counting sort, in a worker over 300,000 splats),
depth tested over the model, no shadow; `rendered-core.js` and `rendered-scene.js` take it as a part. Over 1,000,000
splats a capture is thinned to every k-th (`bimSplatThin`). Pure additions in `render/splats.js`, tested in
`tests/unit/splats.test.mjs` (7 more). Browser check `tests/e2e/bim_phase205_splats_check.mjs`: 29 of 29 (drawn in plan
and 3D, the layer off and on, the tool's clicks and Esc, placement, upside down, a 400,000-splat capture through the
worker, reload, remove and undo, a bad file, no console errors). Not built: the tick that would put a capture in an
export (the decision's "unless ticked"); the size limit is still 1,000,000 until it is measured on the owner's phone.

---

## [x] WO-07 [Claude] The records

PIPELINE row 205 (the old row 200), Notion.

Done 2026-12-09: PIPELINE row 205, `docs/dev/canvas_v10_STATUS.md`. Notion: see the PR.
