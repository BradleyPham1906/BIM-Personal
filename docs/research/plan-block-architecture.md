# The platform and its blocks: the hub (V326)

The owner, 2026-11-30: "our platform is like a playground, and these repo app (BIMcraft and that open, are like lego
blocks). the playground must be able to accommodate the lego blocks and must not have anything duplicate since the
lego already has them. a router? a pipeline? ... what if i found another cool repo ... parts that works together and
not collide. and communicate with each other too." Then: "can u do execute this efficiently".

## The design

A host with a capability registry, as VS Code hosts extensions (contribution points and commands), QGIS its processing
providers and Revit its add-ins. `src/js/engine/hub/`:

| Part | What it is | Where |
|---|---|---|
| Blocks | The app's own engine (`app`), BimCraft (`bimcraft`), That Open (`thatopen`); a later repo is one more | `hub/manifests.js` |
| Capabilities | A feature by name (`measure.length`, `walk`, `section.plane`), in a domain: `site` (the app's model and map), `building` (the IFC building in the BIM mode), `review` (IFC files in That Open's Review), `any` | `HUB_MANIFESTS` |
| Registry | Who provides what; a collision is two blocks doing one thing in one domain, an overlap two blocks doing it anywhere | `hubCollisions`, `hubOverlaps` |
| Winners | One provider per capability and domain, the owner's choice; kept per browser when changed | `HUB_WINNERS`, `hubChoose` |
| Router | Runs the winner for the domain in use (the BIM mode open: `building`, else `site`); with two providers and no choice it runs nothing rather than guess | `hubRun`, `hubPick` |
| Event bus | Blocks hear each other without calling each other | `hubOn`, `hubEmit` |
| Data spine | One source of truth per domain: the building is IFC (V311), the site the app's model | as built |

One limit: two engines do not draw into one 3D scene. Each view has one owner; the router decides which.

## What the registry finds today

One collision (same domain), with its winner already the app's behaviour: `ifc.read` (That Open's web-ifc first, cc-ifc
when it cannot read a file). The overlaps, the same feature in different domains:

| Capability | Blocks (domain) |
|---|---|
| export.gltf | app (site); bimcraft (building) |
| export.ifc | app (site); bimcraft (building) |
| grid | app (site); bimcraft (building) |
| hide.isolate | bimcraft (building); thatopen (review) |
| import.ifc | app (site); bimcraft (building) |
| measure.length | app (site); bimcraft (building); thatopen (review) |
| pointcloud | bimcraft (building); thatopen (review) |
| render | app (site); bimcraft (building) |
| room, room.tag | app (site); bimcraft (building) |
| section.plane | bimcraft (building); thatopen (review) |
| select.all | app (site); bimcraft (building) |
| sheet | app (site); bimcraft (building) |
| structure | app (site); bimcraft (building) |
| walk | app (site); bimcraft (building) |
| wall | app (site); bimcraft (building) |

## Decisions for the owner

- **D1 (made by default):** `ifc.read`: That Open first, cc-ifc as its fallback, as the app does now.
  The owner, 2026-12-05: cc-ifc retired, That Open alone (`plan-building-handover.md`, V334).
- **D3 (the owner, 2026-12-05):** walls, rooms and grids are BimCraft's in every domain, not only the building; the
  app's own go (`plan-building-handover.md`). IfcOpenShell is removed; BimCraft writes the building's IFC.
- **D2 (the owner, 2026-11-30: "yup that looks good on what u proposed, as long as they not colliding, each has each
  purpose, as they were designed for"):** the building is BimCraft's, the site the app's, Review That Open's. Done in
  V327: the app's building tools (wall, door, window, column, floor, roof, ceiling, stair, room, tag room, level, beam,
  foundations, structural analysis) are in the `building` domain with BimCraft the winner; pressed on the app's ribbon,
  dock or palette, `hubHandOff` opens the BIM mode and starts BimCraft's own tool. The app's site tools stay its own;
  the app's commands typed by name still run its own code. As proposed: keep both, one per domain (one button; the router picks by where you work), or retire one
  (its button leaves the interface; its code stays and can take over again). Proposed default: the building's tools are
  BimCraft's, the site's the app's, Review's That Open's; retire the app's own `wall`, `room`, `room.tag`, `sheet` and
  `structure` for the building once the BIM mode covers your use of them.

## Phases

- **A (done, V326):** the registry, router and event bus, the three blocks' manifests, the collision and overlap
  report; unit-tested.
- **B (done, V327, V328):** the app's ribbon, dock and palette go through the hub: `bimRunAct` asks `hubHandOff` first
  (the building's tools to BimCraft), and a block's own tool that names a place in the app's ribbon (a manifest line's
  `ribbon: {tab, panel}`) is added there by `hubRibbonModel` and run by `hubRun` (That Open's Review IFC, Insert, Review).
- **C (done, V328):** the blocks announce on the bus: `selection.changed` (refreshTree), `model.changed` (saveSoon),
  `level.changed` (refreshLevels), `building.changed` (bimBldCommit), `mode.changed` (the BIM mode opened or left).
- **D (done, V327):** the overlaps the owner retired (D2) leave the interface: the app's building tools hand off.
- **E (the pipeline for a new repo):**
  0. **The overlap read, before its research is approved** (the owner, 2026-12-05: "yes"; `duplication-audit.md`
     section 8): every user-facing capability of the candidate, from its own commands and menus, matched against the
     app and every block already in, at the function level, with evidence; written as manifest lines, all of them;
     a verdict per capability (the newcomer wins, the existing one wins, or not used), the owner's; the size it adds
     and which of its engines repeat ones already shipped (IFC, OpenCASCADE, three.js, geometry). Every way of starting
     a tool (ribbon, typed, palette, dock, touch) goes through the hub. The manifests are to carry the app's CAD, site
     and analysis capabilities too, so `hubOverlaps` sees what a newcomer repeats.
  1. Its licence is one the library rule allows (CLAUDE.md, Third-party libraries); the owner approves it after a
     research note.
  2. Pinned and vendored under `runtime/` (MANIFEST.json, `tools/check_runtime.py`), loaded on demand.
  3. Its manifest lines in `src/js/engine/hub/manifests.js`: block, capability, domain, label, how it runs (`cmd` or
     `press`, or an adapter function), and `ribbon: {tab, panel}` where its tool belongs in the app's ribbon.
  4. `npm run hub` lists what it collides with and overlaps; the owner chooses a winner for each collision in
     `HUB_WINNERS` (`tests/unit/hub.test.mjs` fails until every collision has one).
  5. Its adapter in `src/js/engine/<feature>/`, listening and announcing on the bus (`hubOn`, `hubEmit`).
  6. A browser check of its capabilities in `tests/e2e/`.
  7. Added to `tools/upstream_check.py`, so its releases are watched with BimCraft's and That Open's.
