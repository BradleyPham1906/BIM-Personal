# V355 work orders: Alternatives compared

Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/bim/layout-alternatives.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `docs/work-orders/v355/v355.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v355/v355.test.mjs
    node --check src/js/engine/bim/layout-alternatives.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [ ] WO-01 [Cline] `bimAltRng(seed)`

- **It must:** SPEC 5 WO-01: a seeded generator (mulberry32) returning numbers in [0, 1): a = seed >>> 0; each call: a = (a + 0x6D2B79F5) >>> 0; t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296. Example: seed 42 gives 0.6011037519201636 first.
- **May use:** nothing.
- **Files:** `src/js/engine/bim/layout-alternatives.js`, `docs/work-orders/v355/v355.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v355/v355.test.mjs`. **Score:** 0.

---

## [ ] WO-02 [Cline] `bimAltShuffle(arr, seed)`

- **It must:** SPEC 5 WO-02: a Fisher-Yates shuffle of a copy of arr with bimAltRng(seed): for i from the last index down to 1, j = floor(r() (i + 1)), swap. arr is not changed. Example: [0, 1, 2, 3, 4, 5] with seed 7 gives [4, 1, 2, 3, 5, 0].
- **May use:** bimAltRng (WO-01).
- **Files:** `src/js/engine/bim/layout-alternatives.js`, `docs/work-orders/v355/v355.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v355/v355.test.mjs`. **Score:** 0.

---

## [ ] WO-03 [Cline] `bimRectShared(p, q)`

- **It must:** SPEC 5 WO-03: the length of wall two rectangles share: when one's right edge meets the other's left (within 1e-6) the overlap of their y ranges (not below 0), plus when one's top meets the other's bottom the overlap of their x ranges. A corner or a gap shares 0.
- **May use:** nothing.
- **Files:** `src/js/engine/bim/layout-alternatives.js`, `docs/work-orders/v355/v355.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v355/v355.test.mjs`. **Score:** 0.

---

## [ ] WO-04 [Cline] `bimAltMetrics(rects, targets, M, values, door)`

- **It must:** SPEC 5 WO-04: door is 1 unless positive. Over rooms: worstAspect = the largest max(w/h, h/w) (at least 1); maxAreaError = the largest |w h / target - 1| over targets above 0. Over pairs i < j with s = bimRectShared and L = M[i][j]: an 'A' pair counts in required and, when s >= door, in met; an 'X' pair with s above 0 counts in forbidden; when s >= door and values has L as an own property, score += values[L]. Returns {score, required, met, forbidden, worstAspect, maxAreaError}.
- **May use:** bimRectShared (WO-03).
- **Files:** `src/js/engine/bim/layout-alternatives.js`, `docs/work-orders/v355/v355.test.mjs`
- **Budget:** 33
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v355/v355.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-05 [Cline] `bimAltSignature(rects, door)`

- **It must:** SPEC 5 WO-05: door is 1 unless positive: the pairs i < j whose bimRectShared is at least door, as 'i-j', joined by ',' in order of i then j ('' when none).
- **May use:** bimRectShared (WO-03).
- **Files:** `src/js/engine/bim/layout-alternatives.js`, `docs/work-orders/v355/v355.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v355/v355.test.mjs`. **Score:** 0.

---

## [ ] WO-06 [Cline] `bimAltDominates(a, b, keys, senses)`

- **It must:** SPEC 5 WO-06: true when a is at least as good as b on every key (senses[k] 'min' means smaller is better, anything else larger) and differs on at least one; false otherwise.
- **May use:** nothing.
- **Files:** `src/js/engine/bim/layout-alternatives.js`, `docs/work-orders/v355/v355.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-06 ...` in `docs/work-orders/v355/v355.test.mjs`. **Score:** 0.

---

## [ ] WO-07 [Cline] `bimAltPareto(items, keys, senses)`

- **It must:** SPEC 5 WO-07: the indexes, in order, of the items no other item dominates (bimAltDominates); equal items both stay.
- **May use:** bimAltDominates (WO-06).
- **Files:** `src/js/engine/bim/layout-alternatives.js`, `docs/work-orders/v355/v355.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-07 ...` in `docs/work-orders/v355/v355.test.mjs`. **Score:** 0.

---

## [ ] C-08 [Claude] The wiring

Alternatives made, measured, filtered and shown. The test to tests/unit/; npm run modules; the browser check.

---

## [ ] C-09 [Claude] The records

PIPELINE row 355, the engineering log, Notion.
