# V232 spec: The graph canvas

Research: `docs/research/research-adaptive-layout.md` (part 4.5, decisions 15 to 17) and `docs/research/research-adaptive-layout/scripting-path.md` (part 5, "What V230 and V232 should become"); the independent check in `docs/research/research-adaptive-layout/independent-check.md`. The owner's decisions: as the research recommends (the owner, 2026-12-12: "as recommended, then write the work orders."; 2026-12-25: "write the work orders for V230 and V232"). This replaces PIPELINE row 232's first plan. Implementation target: local `main`.

## 1. The decisions this spec follows

- Our own node editor in ES5 with pointer events and SVG, no library (PIPELINE row 232; the research's alternatives table, S1 to S4: BimCraft's editor is a module of its frame, building-only, and not callable from the app).
- It edits V230's model graph; positions are kept beside the graph as a layout `{id: {x, y}}`, so the graph runs without the canvas (V230 part 1).
- It imports BimCraft's visual-script graphs (decision 17): their nodes whose type has a counterpart here come across with their values and positions; building nodes (walls, floor, opening, grid, levels, describe) are listed as not brought in and stay in the BIM mode.
- Everything on phone, tablet and desktop (standing choice): a port is reached within 22 px of its centre, a 44 px target; two fingers pan and zoom; a long press opens a node's menu.

## 2. What it does for the user

A Graph tab in the docks (or popped out): nodes as boxes with input ports on the left and outputs on the right, wires as curves, a palette of every registered tool and built-in to drop in, values typed into unwired inputs, each node's result or error shown under it, and the model updating as a slider moves. A BimCraft visual script opened from a file or the BIM mode comes in as a graph. A new or imported graph without positions is laid out by depth.

## 3. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/ui/node-canvas.js` | new, after `js/engine/ui/path-bar.js` in `src/index.html` (header done) | 9 pure functions (part 5) and one table | Cline, WO-01 to WO-09 |
| `docs/work-orders/v232/v232.test.mjs` | new | their tests | Claude (done) |
| the app's own files | changed | the SVG canvas, its pointer handling, the dock tab, the palette, import | Claude, C-10, C-11 |

## 4. Units

Canvas units: a node's position and size are in canvas units; the view `{x, y, scale}` maps them to screen pixels (screen = canvas * scale + offset). Sizes, in the table `BIM_NC = {w: 160, head: 28, row: 44, pad: 8, port: 22, minScale: 0.25, maxScale: 4}`.

## 5. Functions, `src/js/engine/ui/node-canvas.js`

ES5. Every function is pure: it never changes what it is given and uses no name from another file. A later function may use an earlier one of this file, as its task says. A node type here needs only `{inputs: [{key}], outputs: [{key}]}`.

- **WO-01 `bimNcBox(pos, def)`**, with the table BIM_NC just above it: a node's box, {x: pos.x, y: pos.y, w: BIM_NC.w, h: BIM_NC.head + rows * BIM_NC.row + BIM_NC.pad}, rows the larger of the input and output counts and at least 1. Example: two inputs and one output at (10, 20) give {x: 10, y: 20, w: 160, h: 124}.
- **WO-02 `bimNcPort(pos, def, key, side)`**: where a port sits, [x, y]: side 'out' looks among the outputs, any other side among the inputs; for the key at index i, x is pos.x + BIM_NC.w for an output, pos.x for an input, and y is pos.y + BIM_NC.head + BIM_NC.row / 2 + i * BIM_NC.row. null when the key is not there.
- **WO-03 `bimNcHit(graph, types, layout, view, sx, sy)`**: what the screen point is over. The canvas point is ((sx - view.x) / view.scale, (sy - view.y) / view.scale) and the port reach BIM_NC.port / view.scale. Nodes are tried last first (the last is drawn on top), skipping a node whose type is not in types or that has no layout; for each, its output ports, then its input ports: the first whose centre is within the reach (distance squared <= reach squared) gives {node: id, port: key, side: 'out' or 'in'}; then its box, edges included, gives {node: id}. null when nothing is hit.
- **WO-04 `bimNcWire(a, b)`**: an SVG path from an output at a to an input at b: d = max(40, |b[0] - a[0]| / 2), 'M ax ay C (ax + d) ay, (bx - d) by, bx by', each number rounded to one decimal (Math.round(v * 10) / 10) and written with String. Example: [0, 0] to [200, 100] gives 'M 0 0 C 100 0, 100 100, 200 100'.
- **WO-05 `bimNcZoomAt(view, factor, sx, sy)`**: the view after zooming by factor about the screen point, so the canvas point under it stays put: a factor that is not above 0 gives a copy of view. Otherwise s = view.scale * factor kept within BIM_NC.minScale and maxScale; the canvas point w = ((sx - view.x) / view.scale, (sy - view.y) / view.scale); the result {x: sx - wx * s, y: sy - wy * s, scale: s}.
- **WO-06 `bimNcPinch(view, a0, b0, a1, b1)`**: two fingers moved from a0, b0 to a1, b1: d0 and d1 their distances, m0 and m1 their midpoints; zoom by d1 / d0 about m0 with bimNcZoomAt (no zoom when d0 is 0), then add m1 - m0 to x and y. Example: fingers 100 apart moved to 50 apart, one staying at the origin, give {x: 0, y: 0, scale: 0.5}.
- **WO-07 `bimNcFromBimcraft(g, map)`**: a BimCraft visual script ({format: 'bimcraft-visual-script', version: 1, nodes: [{id, type, x, y, v}], links}) as {graph, layout, unknown}; any other format or version {error: 'not a BimCraft visual script, version 1'}. map takes a BimCraft type to ours. A node whose type is an own property of map comes across as {id, type: map[type], v: a copy of its v's own properties ({} when none)}, its position {x: Number(x) || 0, y: Number(y) || 0} in layout; the others are left out, each type named once in unknown, in the order met. A link comes across, as {from, out, to, in}, only when both its nodes did. graph is {format: 'model-graph', version: 1, nodes, links}. g is not changed. Missing nodes or links lists count as empty.
- **WO-08 `bimNcAutoLayout(graph)`**: a first layout by depth: every node starts at depth 0; repeat, over the links in order, raising a link's target to its source's depth + 1 when lower, until a pass changes nothing; when passes go on beyond the node count, {error: 'the links loop'}. Then, in graph.nodes order, a node of depth d is put at {x: d * 220, y: r * 160}, r the number of nodes already put at that depth. Links to or from a missing node are ignored.
- **WO-09 `bimNcSnap(v, step)`**: v to the nearest multiple of step (Math.round(v / step) * step), never -0; v itself when step is not above 0 or missing.

## 6. Order of the work

WO-01 to WO-09 in order; they need nothing from V230 and can be built any time. Then Claude, after V230's C-12: **C-10** the canvas: an SVG in a dock tab (ui/craft-docks.js) that can pop out; nodes drawn from the graph, the layout and bimNcBox, wires with bimNcPort and bimNcWire; pointer events: drag a node (bimNcSnap to 20), drag from an output port to an input port to link (refused with a toast when V230's bimMgWouldCycle says so; a link into a linked input replaces it), drag on empty canvas to pan, the wheel with bimNcZoomAt, two pointers with bimNcPinch, a long press or right click for a node's menu (rename, delete, run, open its definition); a palette of the registry's tools and the built-ins, searched by name; values typed into unwired inputs; each node's output or error from bimMgRun shown under it; the graph rerun after each change; BimCraft visual scripts imported with bimNcFromBimcraft and the map number, text, toggle, expression, series, range, watch (range as series; point, item, rectangle, polygon, move and line once registered as tools), the unknown types named in a toast; bimNcAutoLayout for a graph with no layout; undo for every edit of the graph; the test to tests/unit/; npm run modules; the browser check of the interface (Rule #1's table: a phase's new interface, once) on desktop and a phone size, its script in `tests/e2e/`; **C-11** the records.

## 7. Not in this phase

The graph and how it runs (V230); exploring a design space from the canvas's sliders (V231); sending a graph to BimCraft's editor (one way, BimCraft to here, in this phase); groups, comments and wire reroute points on the canvas (later, when asked).
