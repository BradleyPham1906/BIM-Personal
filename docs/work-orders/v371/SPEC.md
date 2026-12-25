# V371 spec: a mass by its numbers

Research: `docs/research/research-site-mass.md` (decisions D6 to D8 in its part 6, approved as recommended by the owner, 2026-12-25). Needs V370's C-10. Implementation target: local
`main`. Written by Claude, 2026-12-24.

## 1. What it does for the user

- A mass has **storeys**: a minus, a plus, and a number to type. The areas, homes and height follow as you press.
- **Fill to the limit** adds the storeys that still fit and says what stops it: the floor area ratio or the height.
- **Draw a mass** puts one on the lot, on the ground, in metres, with a usage.
- **Generate massing** gives one mass for each run of equal storeys, with its usage, so homes are counted and it is one thing to change.
- A building made from the mass is one press from up to date, as V368 does. The same on phone, tablet and desktop, and from disk.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/site-tools/mass-numbers.js` | new, right before `site-tools/massing.js` in `src/index.html` | WO-01 to WO-03, pure | Claude makes the file (C-00); Cline |
| `src/js/engine/site-tools/mass-numbers-run.js` | new | storeys read and set, fill, a mass on the lot | Claude (C-10, C-11) |
| `src/js/engine/site-tools/massing.js` | changed | stacks, usage, GFA filled | Claude (C-12) |
| `src/js/engine/ui/path-bar.js`, `src/js/engine/properties/usages.js` | changed | the storeys row in the Mass card and in Properties | Claude (C-11) |
| `docs/work-orders/v371/v371.test.mjs` | new | the tests of WO-01 to WO-03 | Claude (done) |
| `tests/e2e/bim_phase371_mass_check.mjs` | new | the one browser check | Claude (C-13) |

## 3. Data

- **A storey to build** (what `bimMassPlan` gives): `{n, ring, area, y, h}`. **A stack**: `{ring, y, h, n, area, sh}`: `n` equal storeys of
  height `sh`, from `y`, `h` high in all, `area` together.
- **A mesh**: `{v:[[x, y, z], ...], f:[[i, ...], ...]}`, metres, y up.
- A mass's storeys are not stored: they are its height over its usage's floor to floor (3 m without one), as the areas already count them.

## 4. Functions

ES5. Pure: a function never changes what it is given. No one uses another's name.

### WO-01 `bimMnStacks(storeys)` -> stacks

- In order. A storey joins the stack below it when its height is within 1 mm of the stack's `sh`, and its ring has as many points, each
  within 1 mm of the stack's in x and in z. Then `n` + 1, and its `h` and `area` are added. Else it starts a new stack, its ring copied.

### WO-02 `bimMnStretch(mesh, h)` -> a mesh, or null

- The base is the least y, the top the greatest. Every vertex within 1 mm of the top goes to base + `h`; the others stay; the faces are the same.
- Null when `h` is not a number above 0, there is no vertex, base and top are within 1 mm, or any vertex is neither at the base nor the top.

### WO-03 `bimMnRoom(o)` -> `{n, by}`

- `o`: `{gfa, ftf, base, others, gfaMax, heightMax}`: one storey's GFA, the floor to floor, how high the mass starts, the GFA of
  everything else, the limits or null.
- By the ratio: `floor((gfaMax - others) / gfa + 1e-6)`. By the height: `floor((heightMax - base) / ftf + 1e-6)`. Neither below 0; each only when its limit is above 0.
- The smaller, `by` `'far'` or `'height'`; equal: `'far'`. No limit, or `gfa` or `ftf` not above 0: `{n: null, by: 'none'}`.
- Example: 1800 m2 storeys at 0.9 are 1620 GFA; 9000 allowed: 5 by the ratio; 25 m at 3.1 m: 8 by the height. So 5, `far`.

## 5. Claude's tasks, and what done means

- **C-10 Storeys of a mass.** Read and set for a box, a pad and any solid WO-02 accepts; what stands on it moves with it, asked when it is
  more than one mass. Another shape shows its storeys but does not set them, and says why. One undo step a press; held presses are one.
- **C-11 The row and the new mass.** The storeys row, Fill to the limit and the usage in the Mass card and in Properties. Draw a mass: one
  on the lot's envelope plate, or 20 x 20 m at the lot's middle without limits, on the ground, 4 storeys or what fits, selected.
- **C-12 Generate massing.** The storey height is the usage's floor to floor, so what is made and what is counted agree at any height; the
  GFA, not the gross, is filled; stacks from WO-01; usage from the residential share (50% or more: Residential, else Office).
- **C-13 The browser check**; **C-14 close the phase** as in `TASKS.md`.

**Done when**, on the 3000 m2 lot with FAR 3 and 25 m: Draw a mass gives metres on the lot; plus and minus change the areas and homes as
the usage's numbers say; Fill stops at 5 storeys by the ratio, and at 8 by the height with FAR 6; Generate gives at most two masses, never
over a limit, with homes; a 40 storey mass counts 40; a press answers in under 100 ms with 40 storeys; a building made before is offered its update; 390 px works.

## 6. Not in this phase

Two usages on one storey. Dragging a storey's edge. A courtyard or a tapering tower by storeys. Generating several designs to choose from
(V355). Parking to a ratio (CivilCraft lays out lots).
