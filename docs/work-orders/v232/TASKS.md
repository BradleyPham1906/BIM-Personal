# V232 work orders: The graph canvas
Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/ui/node-canvas.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `docs/work-orders/v232/v232.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v232/v232.test.mjs
    node --check src/js/engine/ui/node-canvas.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [ ] WO-01 [Cline] `bimNcBox(pos, def)`

- **It must:** SPEC 5 WO-01: With the table BIM_NC just above it: a node's box, {x: pos.x, y: pos.y, w: BIM_NC.w, h: BIM_NC.head + rows * BIM_NC.row + BIM_NC.pad}, rows the larger of the input and output counts and at least 1. Example: two inputs and one output at (10, 20) give {x: 10, y: 20, w: 160, h: 124}.
- **May use:** the table BIM_NC (added with this task).
- **Files:** `src/js/engine/ui/node-canvas.js`, `docs/work-orders/v232/v232.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v232/v232.test.mjs`. **Score:** 0.

---

## [ ] WO-02 [Cline] `bimNcPort(pos, def, key, side)`

- **It must:** SPEC 5 WO-02: where a port sits, [x, y]: side 'out' looks among the outputs, any other side among the inputs; for the key at index i, x is pos.x + BIM_NC.w for an output, pos.x for an input, and y is pos.y + BIM_NC.head + BIM_NC.row / 2 + i * BIM_NC.row. null when the key is not there.
- **May use:** BIM_NC (WO-01).
- **Files:** `src/js/engine/ui/node-canvas.js`, `docs/work-orders/v232/v232.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v232/v232.test.mjs`. **Score:** 0.

---

## [ ] WO-03 [Cline] `bimNcHit(graph, types, layout, view, sx, sy)`

- **It must:** SPEC 5 WO-03: what the screen point is over. The canvas point is ((sx - view.x) / view.scale, (sy - view.y) / view.scale) and the port reach BIM_NC.port / view.scale. Nodes are tried last first (the last is drawn on top), skipping a node whose type is not in types or that has no layout; for each, its output ports, then its input ports: the first whose centre is within the reach (distance squared <= reach squared) gives {node: id, port: key, side: 'out' or 'in'}; then its box, edges included, gives {node: id}. null when nothing is hit.
- **May use:** BIM_NC, bimNcBox (WO-01), bimNcPort (WO-02).
- **Files:** `src/js/engine/ui/node-canvas.js`, `docs/work-orders/v232/v232.test.mjs`
- **Budget:** 50
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v232/v232.test.mjs`. **Score:** 0+1+0+0+1+0 = 2.

---

## [ ] WO-04 [Cline] `bimNcWire(a, b)`

- **It must:** SPEC 5 WO-04: an SVG path from an output at a to an input at b: d = max(40, |b[0] - a[0]| / 2), 'M ax ay C (ax + d) ay, (bx - d) by, bx by', each number rounded to one decimal (Math.round(v * 10) / 10) and written with String. Example: [0, 0] to [200, 100] gives 'M 0 0 C 100 0, 100 100, 200 100'.
- **May use:** nothing.
- **Files:** `src/js/engine/ui/node-canvas.js`, `docs/work-orders/v232/v232.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v232/v232.test.mjs`. **Score:** 0.

---

## [ ] WO-05 [Cline] `bimNcZoomAt(view, factor, sx, sy)`

- **It must:** SPEC 5 WO-05: the view after zooming by factor about the screen point, so the canvas point under it stays put: a factor that is not above 0 gives a copy of view. Otherwise s = view.scale * factor kept within BIM_NC.minScale and maxScale; the canvas point w = ((sx - view.x) / view.scale, (sy - view.y) / view.scale); the result {x: sx - wx * s, y: sy - wy * s, scale: s}.
- **May use:** BIM_NC (WO-01).
- **Files:** `src/js/engine/ui/node-canvas.js`, `docs/work-orders/v232/v232.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v232/v232.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-06 [Cline] `bimNcPinch(view, a0, b0, a1, b1)`

- **It must:** SPEC 5 WO-06: two fingers moved from a0, b0 to a1, b1: d0 and d1 their distances, m0 and m1 their midpoints; zoom by d1 / d0 about m0 with bimNcZoomAt (no zoom when d0 is 0), then add m1 - m0 to x and y. Example: fingers 100 apart moved to 50 apart, one staying at the origin, give {x: 0, y: 0, scale: 0.5}.
- **May use:** bimNcZoomAt (WO-05).
- **Files:** `src/js/engine/ui/node-canvas.js`, `docs/work-orders/v232/v232.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-06 ...` in `docs/work-orders/v232/v232.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-07 [Cline] `bimNcFromBimcraft(g, map)`

- **It must:** SPEC 5 WO-07: a BimCraft visual script ({format: 'bimcraft-visual-script', version: 1, nodes: [{id, type, x, y, v}], links}) as {graph, layout, unknown}; any other format or version {error: 'not a BimCraft visual script, version 1'}. map takes a BimCraft type to ours. A node whose type is an own property of map comes across as {id, type: map[type], v: a copy of its v's own properties ({} when none)}, its position {x: Number(x) || 0, y: Number(y) || 0} in layout; the others are left out, each type named once in unknown, in the order met. A link comes across, as {from, out, to, in}, only when both its nodes did. graph is {format: 'model-graph', version: 1, nodes, links}. g is not changed. Missing nodes or links lists count as empty.
- **May use:** nothing.
- **Files:** `src/js/engine/ui/node-canvas.js`, `docs/work-orders/v232/v232.test.mjs`
- **Budget:** 70
- **Test:** the cases named `WO-07 ...` in `docs/work-orders/v232/v232.test.mjs`. **Score:** 0+1+0+0+0+0 = 1.

---

## [ ] WO-08 [Cline] `bimNcAutoLayout(graph)`

- **It must:** SPEC 5 WO-08: a first layout by depth: every node starts at depth 0; repeat, over the links in order, raising a link's target to its source's depth + 1 when lower, until a pass changes nothing; when passes go on beyond the node count, {error: 'the links loop'}. Then, in graph.nodes order, a node of depth d is put at {x: d * 220, y: r * 160}, r the number of nodes already put at that depth. Links to or from a missing node are ignored.
- **May use:** nothing.
- **Files:** `src/js/engine/ui/node-canvas.js`, `docs/work-orders/v232/v232.test.mjs`
- **Budget:** 55
- **Test:** the cases named `WO-08 ...` in `docs/work-orders/v232/v232.test.mjs`. **Score:** 0+1+0+0+1+0 = 2.

---

## [ ] WO-09 [Cline] `bimNcSnap(v, step)`

- **It must:** SPEC 5 WO-09: v to the nearest multiple of step (Math.round(v / step) * step), never -0; v itself when step is not above 0 or missing.
- **May use:** nothing.
- **Files:** `src/js/engine/ui/node-canvas.js`, `docs/work-orders/v232/v232.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-09 ...` in `docs/work-orders/v232/v232.test.mjs`. **Score:** 0.

---

## [ ] C-10 [Claude] The canvas

The SVG canvas in a dock tab, its pointer handling (drag, link, pan, wheel, pinch, long press), the palette, values typed in, results shown, BimCraft graphs imported, undo (SPEC 6). The test to tests/unit/; npm run modules; the browser check on desktop and a phone size.

---

## [ ] C-11 [Claude] The records

PIPELINE row 232, the engineering log, the queue, the user guide, Notion.
