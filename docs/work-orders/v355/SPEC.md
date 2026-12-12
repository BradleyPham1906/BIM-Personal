# V355 spec: Alternatives compared

Research: `docs/research/research-adaptive-layout.md` (part 4.3) and `docs/research/research-adaptive-layout/layout-algorithms.md`; the independent check in `docs/research/research-adaptive-layout/independent-check.md`. The owner's decisions: as the research recommends (part 11 of the note; the owner, 2026-12-12: "as recommended, then write the work orders."; overrule any here). Implementation target: local `main`. Written by Claude, 2026-12-12.

## 1. The decisions this spec follows

- Alternatives come from seeded variants of V236's layout (orders shuffled by a seed) and of V357's grid growth; the same seed always gives the same alternative.
- Each alternative is measured the same way: adjacency score by the chosen method, required pairs met by a door's length of shared wall, forbidden contacts, worst aspect ratio, worst area error.
- Duplicates are dropped by the arrangement's signature (the pairs sharing a door's length of wall); the user sees the Pareto set (no single weighted score: decision 7 of research-program-to-plan, 2026-11-16), as V231 will explore.

## 2. What it does for the user

Layout view: "Alternatives" makes N seeded layouts of the same programme and boundary and shows the ones nothing beats, as a table of their measures with thumbnails; picking one makes it the layout.

## 3. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/bim/layout-alternatives.js` | new, after `js/engine/bim/adjacency-score.js` in `src/index.html` (header done) | 7 pure functions (part 5) | Cline, WO-01 to WO-07 |
| `docs/work-orders/v355/v355.test.mjs` | new | their tests | Claude (done) |
| the app's own files | changed | wiring, the interface, saving and undo | Claude, C-08, C-09 |

## 4. Units

Rectangles {x, y, w, h} in m; a door length in m (1 by default).

## 5. Functions, `src/js/engine/bim/layout-alternatives.js`

ES5. Every function is pure: it never changes what it is given and uses no name from another file. A later function may use an earlier one of this file, as its task says.

- **WO-01 `bimAltRng(seed)`**: a seeded generator (mulberry32) returning numbers in [0, 1): a = seed >>> 0; each call: a = (a + 0x6D2B79F5) >>> 0; t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296. Example: seed 42 gives 0.6011037519201636 first.
- **WO-02 `bimAltShuffle(arr, seed)`**: a Fisher-Yates shuffle of a copy of arr with bimAltRng(seed): for i from the last index down to 1, j = floor(r() (i + 1)), swap. arr is not changed. Example: [0, 1, 2, 3, 4, 5] with seed 7 gives [4, 1, 2, 3, 5, 0].
- **WO-03 `bimRectShared(p, q)`**: the length of wall two rectangles share: when one's right edge meets the other's left (within 1e-6) the overlap of their y ranges (not below 0), plus when one's top meets the other's bottom the overlap of their x ranges. A corner or a gap shares 0.
- **WO-04 `bimAltMetrics(rects, targets, M, values, door)`**: door is 1 unless positive. Over rooms: worstAspect = the largest max(w/h, h/w) (at least 1); maxAreaError = the largest |w h / target - 1| over targets above 0. Over pairs i < j with s = bimRectShared and L = M[i][j]: an 'A' pair counts in required and, when s >= door, in met; an 'X' pair with s above 0 counts in forbidden; when s >= door and values has L as an own property, score += values[L]. Returns {score, required, met, forbidden, worstAspect, maxAreaError}.
- **WO-05 `bimAltSignature(rects, door)`**: door is 1 unless positive: the pairs i < j whose bimRectShared is at least door, as 'i-j', joined by ',' in order of i then j ('' when none).
- **WO-06 `bimAltDominates(a, b, keys, senses)`**: true when a is at least as good as b on every key (senses[k] 'min' means smaller is better, anything else larger) and differs on at least one; false otherwise.
- **WO-07 `bimAltPareto(items, keys, senses)`**: the indexes, in order, of the items no other item dominates (bimAltDominates); equal items both stay.

## 6. Order of the work

WO-01 to WO-07 in order. Then Claude: **C-08** "Alternatives" in the layout view: N seeds through V236's order (shuffled with `bimAltShuffle`) and through V357's seeds, measured with `bimAltMetrics` using V354's values, duplicates dropped by signature, the Pareto set by adjacency score (max), met (max), forbidden (min), worst area error (min); the table with thumbnails; picking one applies it as one undo step keyed by V228; the test to tests/unit/; npm run modules; **C-09** the records.

## 7. Not in this phase

The parallel-coordinates view and pattern search (V231); the exact MILP search (later, with HiGHS); learned layouts.
