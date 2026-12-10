# Adaptive layout, landscape automation and a plug-in scripting path: the question

2026-12-10. The owner: "back in school, we study very complex algorithm that comparing alternatives for the
layout. So it can be adapt based ... if the clients give me a certain square footage ... or just give me a
rectangle, and as I change that rectangle, the layout changes and adapt based on the criteria that's set forth
in the beginning. But it must follow a very specific calculation. The adjacency matrix is what we studied ...
we also need to think about architectural tools ... For architectural or landscape architecture, things change
and requirement change, and we can't just do everything manually. So the algorithm we must build or research
has to help the user do it ... Another path ... is Grasshopper, where Grasshopper is like a Python module we
can plug and play and let the user determine the input and the variance that can connect to the model."

## What exists (read 2026-12-10)

- V234 built: the programme graph, the adjacency matrix, the bubble diagram (`bim/program-graph.js`,
  `program-panel.js`, `program-io.js`).
- V228, V229 built: generated elements keyed by how they were made (`generated-elements.js`), the facade split
  grammar (`split-grammar.js`).
- V235 (graph analysis) and V236 (layout v1: spine and bands, ordered slicing, pair swaps, a scorecard;
  `program-layout.js`) queued. Research: `research-program-to-plan/layout-methods.md` left out duals, solvers,
  stochastic and learned methods, non-rectangular boundaries and multiple storeys.
- V230 (model graph), V231 (design-space exploration), V232 (our own node canvas) researched, not built.
- BimCraft (Apache-2.0, the BIM mode, `runtime/bimcraft-app/0.13.0`) ships a visual-script add-on (node editor,
  sliders, Replace and Auto re-runs that change the building) and a Python add-on (CPython for WASI in a sealed
  worker, scripts with declared inputs, a `cadcraft` module generated from the app's tools). Both act on the
  building inside BimCraft's frame, not on the app's site, programme or layout.

## The question

What should the app build so that a programme (areas and an adjacency matrix with weights) is laid out
automatically inside a boundary that the user changes (a rectangle, an irregular site, an existing building
for adaptive reuse, several storeys), with alternatives generated and compared by an exact, stated
calculation; so that landscape and site design get the same kind of automation; and so that users can plug
in their own Python or node logic that drives the model, as Grasshopper does for Rhino?

A good answer decides: the layout methods (which calculation, which solver), how re-solving stays stable as
the boundary is dragged, how alternatives are compared, what landscape tasks are automated and how, and whether
the scripting path is our own (V232), BimCraft's add-ons brought to the design side, or both.

## Hypotheses (each can be proved wrong)

- H1. The adjacency-matrix methods taught in architecture and facility-planning courses (Muther's SLP and REL
  chart, CRAFT, CORELAP, ALDEP, the quadratic assignment problem) can be stated exactly enough to be built and
  tested against published worked examples.
- H2. An exact solver (LP/MILP) that is MIT or BSD licensed, runs in the browser, and fits the app's rules
  exists (for example HiGHS compiled to WebAssembly), and solves a 15 to 25 room layout MILP in seconds.
- H3. Re-solving with the previous layout as a warm start (or a penalty on moving) keeps a layout stable while
  the boundary is dragged, where a fresh solve jumps.
- H4. Adaptive reuse (fixed walls, columns, cores and windows of an existing building) can be expressed as
  blocked cells or fixed rectangles in the same formulation, without a separate method.
- H5. Landscape architecture has automatable tasks with stated rules (planting spacing, path networks, parking,
  stormwater measures, grading) that free data and published standards can drive.
- H6. BimCraft's visual-script and Python add-ons can drive the app's design side (programme, layout, site)
  through tools the app offers, so the app does not need to build V232's canvas and a Python runtime of its
  own.
