# V364 and V365: one connected path, from mass to building

Date: 2026-12-24. The owner: "i got all the CadCraft apps in here but do they actually live across platform? also i feel the
work flow aint smooth like Giraffe or Snaptrude", then "Write the workflow spec". Plans: `docs/work-orders/v364/` (connect
the data) and `docs/work-orders/v365/` (mass to building).

This is a short engineering note, not the twelve-part study of `research-protocol.md`: the method here is reading this
repository's code and measuring BimCraft's core. No new outside source was read; what Giraffe does is in
`research-giraffe.md`. No second reader has checked it. Only e06 (selection) ran in a browser.

## 1. The question and the answer

**Question.** What stops a design from going Site, Mass, Building, Analyze without being drawn or counted twice, and can the
libraries already in the app close it? **Answer.** Three gaps, all closable with BimCraft's core as already shipped
(`runtime/bimcraft/e3a300e0`): no new library, no rebuild, no change to BimCraft.

## 2. What is connected and what is not (read in the code, 2026-12-24, main at 2def88ae)

| Link | State | Evidence |
|---|---|---|
| Eight sister apps in, one project file, one search, workspaces by stage | works | V309, V337 to V349, `ui/workspaces.js` |
| Building or model to Takeoff and Detail | live | `hub/hub-live.js` (V351) |
| Building to GBA, GFA, NSA, FAR, coverage, pro forma, trips | **missing** | `bimUsageTarget` returns `''` for a building's elements, so `bimUsageSummary` never sees them |
| Building's rooms to anything | **missing** | `bimBldShow` skips `IfcSpace` |
| Selection, model to BIM and back | **missing** | `selection.changed` is announced (`presentation-panel.js`); nothing listens |
| Mass to building | **missing** | nothing in `src/` writes a building from a mass; `bimCraftAppSend` with no building opens BIM empty |

So today a design that moves from masses to a building loses its areas: the zoning check and the pro forma go on counting
the old masses, or nothing.

## 3. Measured (`docs/research/experiments/v364-mass-building/`, Node 22, this container)

| Script | What | Result |
|---|---|---|
| e01 | an L-shaped mass (576 m² a floor), one BimCraft change per level's walls and one per slab | right, but 40 floors take 24.4 s |
| e02 | the same, everything in one change (`modelOps.op`) | 5 floors 0.2 s, 20 floors 1.0 s, 40 floors 3.0 s; one undo takes it all back |
| e03 | the same on the core the app ships | walls' outer faces on the mass's edge, 5 slabs of 576.00 m², 552.16 m² inside the walls on each level (the figure worked by hand) |
| e04 | other shapes | drum of 24 sides, two towers, a third tower added to a saved building: exact. **A courtyard: wrong**, see below |
| e05 | the whole chain through the planned functions: podium and tower, base 12.5 m up | GBA 4400 m² of 4400 m²; box right to 1 mm; 9 levels at the right heights; 0.3 s |

Times are Node's; a phone will be slower and has not been measured.

**What the measurements settle:**

- The wall's `justification` does not move the wall: BimCraft takes the centre line it is given (e02: the box is the same
  for `exterior` and `center`). So the app must move the line in by half the wall (`bimMbInset`).
- A floor of mode `building` follows the outer walls, so when a wall is later moved in BIM the floor follows, and the areas.
- **A courtyard is filled.** BimCraft's `building` floor covers it (900 m² where the mass has 800) and its building outline
  counts it. Cutting it needs `model-floors.js`, which is not in the shipped core. V365 refuses a courtyard mass and says so.
- Gross area per level is BimCraft's own building outline (`modelOps.loopsOf(ed, level).outlines`): to the outside face of
  the outer walls. Net is its rooms. Both came from the saved file in 15 ms for 5 levels.
- An IFC made by another program has no BimCraft walls, so it may give no outline. Such a level measures 0 and the panel
  says it could not be measured, rather than guess.

## 4. Selection (proven in Chromium, 2026-12-24, e06)

BimCraft's add-on interface has `model.selection()`, `model.select(ids)` and `model.read(fn)` with a writer that finds an
element by GlobalId (`addons/bimcraft-api.js`). The frame's page carries the add-on host as `window.ccAddons`, and its
`loader.makeApi(base, addon)` builds that interface from outside, with a base of only `onDeactivate`, `log`, `storage` and `t`.
No add-on is installed and no file of BimCraft's is changed.

On its sample house: a wall asked for by GlobalId was selected and read back as the same GlobalId in 5 ms; two at once and
none work; an unknown GlobalId gives null; a click in its 3D view was read back. It announces model changes only
(`changed('model')`), not selection, so the app reads the selection after a click or key in the frame. e06 ran BimCraft's
page in a plain frame, not yet inside the app's BIM mode; V364's browser check covers that.

## 5. Alternatives

| For | Chosen | Not chosen, and why |
|---|---|---|
| Making the building | BimCraft's core in the page | our own IFC writer (repeats BimCraft); driving the BIM frame (slow, web only, needs the mode open) |
| Usage of a building | per building and per level, kept beside the IFC by the level's GlobalId | on the drawn solids (made again at each change, so lost); inside the IFC (each edit would be a change to the building) |
| Areas | BimCraft's outline | slicing the drawn slabs (floors by room leave out the walls); the convex hull `bimBldFootprint` (wrong for an L) |

## 6. The owner's decisions

The owner, 2026-12-24: "Go as recommended", so all six stand as recommended.

- **D1 (V364)** A building's GFA and NSA use its usage's ratios, as a mass's do, so the numbers do not jump when a mass
  becomes a building. The area measured inside the walls is shown beside them. *Recommended.* Or: use the measured area as NSA.
- **D2 (V364)** Usage is given to the whole building, and any level can have its own (shops below homes). *Recommended.*
- **D3 (V364)** Selection goes both ways between the model and BIM. *Recommended.*
- **D4 (V365)** The mass is kept, hidden and not counted while the building stands, and can be brought back.
  *Recommended.* Or: delete it.
- **D5 (V365)** With a building already there, a mass is added to it, on its levels where they match. *Recommended.*
- **D6 (V365)** Outer walls are BimCraft's Generic 200 mm (its early-design type, changed later in BIM), floors 200 mm
  concrete, no roof. *Recommended.*

## 7. Still open

- Courtyards (section 3): a later phase that adds `model-floors.js` to the core's modules, or an upstream fix.
- Two usages side by side on one level: V364 holds one a level, so V365 refuses it.
- Later steps of the path, not specified here: the workspaces menu as five steps in a row, and a strip with GFA, FAR and
  units always in view. V364 gives that strip its numbers.
