# V221 spec: Wind around buildings, on BimCraft's lattice Boltzmann solver

Notion: Later: Structural and wind analysis. Research: `docs/research/research-wind-lbm.md`,
`docs/research/research-field-autonomy-supplement.md`, `docs/research/plan-building-handover.md` (v221). Implementation target:
local `main`. First written by Claude, 2026-11-14 (a D2Q9 reference of our own); rewritten 2026-12-05 on BimCraft's solver.

## 1. The decisions this spec follows

- The owner, 2026-11-14: all as the research recommends. Results are labelled qualitative until a published benchmark
  (a cube in a channel) is reproduced and an expert reviews it; never a design wind, a comfort verdict or a load.
- The owner, 2026-12-05 (`duplication-audit.md`): reuse BimCraft before writing our own. BimCraft's browser edition, committed
  in `runtime/bimcraft-app/0.11.0` (Apache-2.0), ships `addons/roomair/lib/lbm3d.js`: a D3Q19 BGK lattice Boltzmann core
  with a Smagorinsky closure, walls, velocity inlets, pressure outlets, open or periodic edges, and `latticeFor` (physical to
  lattice units, with a stability flag). It is DOM-free and its own code. So the app writes no solver: only the site's side of
  it (the domain, the buildings as cells, the inflow, the result read back), and runs BimCraft's file unchanged in a worker.
- Kept from the first spec: the memory estimate (WO-05, the research's figures).

## 2. What it does for the user

Analyze, Wind (qualitative): for a wind direction and speed (typed, or the live weather's), the wind around the site's
buildings, as a speed colour on a plane at a height above the ground (1.5 m by default), drawn over the plan, with the
label "Qualitative: not a design wind or a comfort assessment".

## 3. What was measured here (2026-12-05)

- `lbm3d.js` is an ES module (`export class Lbm3D`, `export const FLAG`, `export function latticeFor`), 319 lines, at
  `runtime/bimcraft-app/0.11.0/assets/apps/bimcraft/0.11/addons/roomair/lib/lbm3d.js`. Cells are indexed `x + nx (y + ny z)`;
  `z` is up (its Boussinesq force is along +z).
- With air's own viscosity (1.516e-5 m2/s, `latticeFor`'s default) at site scale the relaxation time is below the stable limit:
  2 m cells, 5 m/s, a lattice speed of 0.1 give tau0 = 0.5000005 against the 0.505 `latticeFor` asks for. A site run therefore
  uses an effective viscosity (a lattice nu that keeps tau0 at 0.505 or more) with the Smagorinsky closure on, and stays
  qualitative. Which nu and Cs is a specialist's question (the research's part 20); WO-06 records the values it uses.

## 4. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/analysis/lbm-ref.js` | changed: its header rewritten for this spec, its body empty | 5 pure functions (part 5) | Cline, WO-01 to WO-05 |
| `docs/work-orders/v221/v221.test.mjs` | rewritten | their tests | Claude (done) |
| the app's own files | changed | the worker that runs `lbm3d.js`, the Analyze card, the drawing | Claude, WO-06, WO-07 |

## 5. Functions, `src/js/engine/analysis/lbm-ref.js`

ES5. Every function is pure: it never changes what it is given and uses no name from another file. Plan points are the
app's: x east, z south (north is -z), metres. The wind frame: u along the wind (downwind), v across it, y up.

- **WO-01 `bimWindFrame(p, dirDeg)`**: the plan point p = [x, z] in the wind frame, [u, v]. dirDeg is where the wind comes
  FROM, clockwise from north (0 north, 90 east). The direction of travel in the app's plan is t = [-sin d, cos d]; the
  across axis is s = [cos d, sin d]; u = x t0 + z t1, v = x s0 + z s1 (d in radians).
- **WO-02 `bimWindDomain(ext, H, m, dx, maxCells)`**: the lattice for buildings spanning ext = {u0, u1, v0, v1} (wind
  frame, metres) up to the height H (metres), with margins m = {up, down, side, top} in multiples of H. Lengths:
  Lu = (u1 - u0) + (m.up + m.down) H, Lv = (v1 - v0) + 2 m.side H, Lz = H (1 + m.top). Cells: n = max(3, ceil(L / dx)) on each
  axis. While nx ny nz > maxCells, dx becomes dx 1.25 and the cells are counted again. Returns
  {dx, nx, ny, nz, u0: ext.u0 - m.up H, v0: ext.v0 - m.side H}. Null when H or dx is not a positive number, or maxCells < 27.
- **WO-03 `bimWindSolids(dom, blocks)`**: a Uint8Array of dom.nx dom.ny dom.nz cells, 1 where a block fills the cell's
  centre, else 0. The cell (i, j, k), index i + nx (j + ny k), has its centre at u = dom.u0 + (i + 0.5) dx,
  v = dom.v0 + (j + 0.5) dx, y = (k + 0.5) dx. A block is {ring: [[u, v], ...] (a closed outline, not repeated at the end),
  y0, y1}: it fills a centre inside the ring (the even-odd rule) with y0 <= y < y1.
- **WO-04 `bimWindSpeeds(ux, uy, uz, nx, ny, k, scale)`**: a Float32Array of nx ny speeds on the layer k:
  sqrt(ux^2 + uy^2 + uz^2) scale at each cell i + nx j of the layer (the cell i + nx (j + ny k) of the arrays).
- **WO-05 `bimLbmBytes(n, q, bytes, buffers)`**: n^3 q bytes buffers (buffers 1 unless positive).

## 6. Order of the work

WO-01 to WO-05 in order. Then Claude: **WO-06** the wind analysis (the module worker that imports BimCraft's `lbm3d.js`
from the edition's own path, the margins and the nu and Cs read in their sources and recorded, the buildings and the
terrain as cells, the inlet, outlet, top and sides, the plane drawn in Analyze with its label, a unit test of the wiring and
one browser check); **WO-07** the records.

## 7. Not in this phase

A design wind, comfort criteria (Lawson and the like), structural wind loads, the benchmark itself (it decides when the
label can change), the GPU.
