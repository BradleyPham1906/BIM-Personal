# V404 spec: one place for each thing

Research: `docs/research/research-interface-order.md` (the owner's decisions: D4, open). Mock-up: `docs/research/experiments/v402-interface/mockup.html`.
Implementation target: local `main`. Written by Claude, 2026-12-27. Cline reads this with TASKS.md; keep it exact and plain.
## 1. What it does for the user

You learn a place once. Each thing the app does stands in one zone, chosen by the question it answers:

| Zone | It answers | It holds |
|---|---|---|
| Top bar | what is true of the whole project? | Menu, name, steps, option, undo, redo, find, share |
| Left | what is in the project? | Project, Layers, Library, Analyze, Present; Settings at its foot |
| Toolbar | what can I make or change? | the step's tools, All tools |
| Right | what is selected, and what is the answer? | Properties, Areas, Results, Assistant |
| View | how do I see it? | 2D or 3D, fit, zoom, display |
| Line | what now? | units, what to do next; level, snap, ortho, grid |

**Nothing is removed.** Find a tool and All tools still have everything, and Find says where a thing lives. The Menu goes from 47 entries to 15, because the other 32 have a home elsewhere.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/ui/places.js` | new | the map, and three functions that read it | Claude C-00 (the map), Cline WO-01 to WO-03 |
| `src/js/engine/ui/clean-tools.js` | changed | the Menu's shorter list, the settings' list | Claude |
| `src/js/engine/ui/clean-screen.js`, `rail-utility-stack.js`, `src/js/engine/ui/path-bar.js` | changed | the bar, the rail's foot, the cards | Claude |
| `src/js/shell/` command search | changed | where a thing lives, said in its row | Claude |

## 3. Data

`BIM_PLACES = {exact: {id: zone}, kinds: {prefix: zone}}`. Zones: `'bar' 'left' 'tools' 'right' 'view' 'line' 'menu' 'set'`; anything not named is in `'all'` (All tools and Find). `'card'` is a place a thing can be shown, never its home.
`BIM_PL_TWICE = {id: [zone, ...]}`: the second doors allowed, each with its reason in a comment. To start with, only these: the view a step works in, in that step's card (V349b); Undo's and Redo's keys; Open a file on Home.

Where the Menu's 47 entries of today go:

| Today | Entries | Home |
|---|---|---|
| Project | Home, New project, Open a file, Save, Save as, Versions, Close this project | Menu (7) |
| | Redo | top bar, beside Undo |
| Share | Send a link to look, Export, Print, Workflow, Share and sync, Sharing, Connect Claude | Menu (7) |
| | Assistant | right |
| Panels | Properties, Areas | right |
| | Program, the room table | the Program step |
| | Project Browser, Layers, Presentation, Assets, Analyze | left (Assets is named Library) |
| Views | Project model, Building, Site, 2D drawing, 3D model, Parts, Steel, Quantities, Sheets and markup, Schedules | left, Project, Views |
| | Storeys apart | view, Display |
| Settings | Zoom | view |
| | Light or dark, Snaps, Units, Keyboard shortcuts, User guide | Settings |
| | Save image | Menu (1), as *Save a picture* |
| Screen | Light look | Settings, one entry with *Light or dark*: **Look** |
| | Pin all tools, Panel layouts, Whole bottom line, User interface | Settings |

And from elsewhere: the rail's six small buttons (zoom, appearance, snaps, units, picture, keys) go: each has its home above. The top bar's half-moon goes to Settings, Look. *3D model*, *Open in BIM*, *Civil*, *2D drawing* and *Quantities* leave the toolbar: they are views. *BIM* leaves the rail: it is the view *Building*.

One thing, one name, everywhere: **Use** (not Usage), **Cost** (not Costs or Add prices), **Library** (not Assets), **Look**, **Layers**, **Project** (not Project Browser). The old name still finds it.

## 4. Functions

### `bimPlOf(id, P)` - `src/js/engine/ui/places.js` - WO-01
- **Takes:** an id as in `clean-tools.js` (`'cmd:DIST'`, `'view:model3d'`, `'act:m:exportset'`); `P`, `{exact, kinds}`.
- **Returns:** the zone: `P.exact[id]` if it is there; else `P.kinds[k]`, where `k` is what stands before the first colon; else `'all'`.
- **Edge:** test both with `hasOwnProperty`.

### `bimPlAudit(shown, P, twice)` - `src/js/engine/ui/places.js` - WO-02
- **Takes:** `shown`, `{zone: [id, ...]}`, what is on the screen in each zone; `P`; `twice`, `{id: [zone, ...]}`, the second doors allowed.
- **Returns:** `{away, again}`. Ids are taken in the order they are first met, going through the zones in the object's own order.
  - `away`: `[id, zone, home]` for each zone an id is shown in that is neither its home nor in `twice[id]`.
  - `again`: `[id, zones]`, all the zones it is shown in, for an id shown in more than one zone, those in `twice[id]` not counted.
- **Rules:** an id twice in one zone counts once.
- **Uses:** `bimPlOf`.

### `bimPlLost(before, shown, all)` - `src/js/engine/ui/places.js` - WO-03
- **Takes:** `before`, the ids of the build before; `shown` as above; `all`, the ids in All tools and Find.
- **Returns:** the ids of `before` that are in neither, each once, in the order of `before`.
- **Edge:** an id named `'constructor'` is lost like any other.

## 5. Order of the work

C-00, WO-01 to WO-03, then a unit test over the real lists: `away`, `again` and `bimPlLost(before the change)` all empty. Only then the moves, C-05 to C-07, zone by zone. After each the owner can see one zone finished.

## 6. Not in this phase

How a zone looks inside: the toolbar is V405, the left V406, the right V407, All tools V408. The sister apps' own menus.
