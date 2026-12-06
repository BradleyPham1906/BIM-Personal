# V344: DetailCraft as a block (the detail domain), the model's steel members linked

Date: 2026-12-06. The owner, on all eight getcadcraft apps: "a unified system architecture where everything talks,
understand, no colliding". `research-eight-apps.md` D1 puts DetailCraft (getcadcraft/detailcraft, Apache-2.0) last of the
four: steel connections, shop drawings and NC1 files from the building's steel.

## 1. Question

- Can DetailCraft's browser edition be a tab of the app's ribbon, as the other sister apps are?
- Can our steel columns and beams reach it as its own members, and stay linked? A changed model should change the same
  members, and the connections detailed on them should stay.

## 2. Hypotheses (falsifiable)

- **H1.** The edition runs from a sub-folder with plain headers and no request off the site.
- **H2.** DetailCraft's own model takes members and profiles through its one edit path (`model.change`), so our members
  are checked by its own rules and are one step of its Undo.
- **H3.** Updating a member in place (`updateMember`) keeps the connections on it. Removing a member removes its
  connections, as DetailCraft's own Delete does.
- **H4.** Our sections are profiles DetailCraft takes. A type of ours its catalogue holds (W8x31, HSS6x6x3/8, Pipe 6 STD)
  goes by its catalogue name; any other steel section becomes a profile of its own (`cleanCustom`).

## 3. Method

- **Pinned zip.** `detailcraft-browser-edition-v0.12.1.zip`, tag `detailcraft-v0.12.1`, SHA-256 `671a73b0...115d`.
  It is copied by `tools/detailcraft/copy_edition.py` (BimCraft's script with DetailCraft's pins), English only.
- **Reading its code.**
  - `detailcraft.js`: `window.detailcraft` (`model`, `tool`, `act`).
  - `model.js`: the state's format in its header; `Model.change`, `addMember`, `updateMember`, `removeMembers`,
    `addProfile` and `addConnection`.
  - `profiles.js`: `getProfile`, `cleanCustom`, `CUSTOM_KINDS`. Its catalogue is AISC v16.0, EN 10365:2017 and the
    Blue Book.
  - Its `index.html` toolbar: `.dc-tools`, `.dc-tool-group` (File, Edit, Place, Connect, Output), `button.dc-tool` with
    `data-act`. The placing tools are acts named `tool:<kind>`.
- **An experiment in Node.** DetailCraft's `model.js` and `profiles.js` run in Node unchanged. The unit test
  (`tests/unit/detailcraft-app.test.mjs`) applies our members through them.
- **Browser check.** `tests/e2e/bim_phase344_detailcraft_check.mjs`.

## 4. Results (measured here)

| Measure | Value |
|---|---|
| Vendored, English only | 712 files, 15,792,249 bytes; 3.3 MB new to the repository (V340) |
| Ready in Chromium | about 1.1 s after the tab is pressed |
| Requests off the site | none |
| A W8x31 column (our type), an HSS column, a steel beam, a concrete column | 3 members: `W8x31` (catalogue), `WBP RHS 250x200x10` (its own), `WBP I 300x150x7x10`; the concrete column left out |
| A base plate detailed there; the beam made 7 m here; the HSS column deleted here | the same beam member, end at 7000 mm; the column gone; the base plate kept |
| Shown again with nothing changed | nothing sent (the model's version unchanged) |
| DetailCraft's toolbar on the ribbon | 5 groups, 45 tools, 27 with icons |
| V344 browser check | 13 of 13; `npm test` 556 |

## 5. Findings

- **H1 holds (high).**
- **H2 holds (high).** `model.change(label, fn)` gives `fn` a transaction with `addProfile`, `addMember`, `updateMember`
  and `removeMembers`. Each one runs DetailCraft's own checks (`checkMember`, `cleanCustom`). One sending is one step of
  its Undo.
- **H3 holds (high).** `updateMember` patches the member and keeps its id, so connections that name it stay.
  `removeMembers` takes the connections of the members it removes, as DetailCraft's Delete does.
- **H4 holds (high).** `getProfile` finds `W8x31` and `HSS6x6x3/8` as given. It finds `Pipe 6 STD` once the spaces are
  taken out (`PIPE6STD`). A section of ours that no catalogue holds becomes a custom profile named `WBP <kind> <sizes>`,
  in millimetres, which `cleanCustom` accepts.
- **Axes.** DetailCraft's model is in millimetres, Z up. Our (x, y, z) in metres, Y up, is its (x, -z, y), as in the STL
  of the Parts and Model modes. A column runs from its base to its top. A beam is hung by its top (`position: 'top'`),
  as the app hangs it.

## 6. What was built

- **The mode.** `src/js/engine/detail/detailcraft-app.js` holds DetailCraft in a frame over the drawing area. It is the
  rail's Detail tab (hidden under the ribbon), opened by the `DETAIL` command (aliases `DETAILMODE`, `DETAILCRAFT`,
  `STEELDETAIL`, `CONNECTIONS`).
- **One app.** Detail is a ribbon tab after Model (`HUB_CRAFTS`). The tab is DetailCraft's own toolbar, read from its page
  and redrawn when it changes. Send members, Help and Settings sit at the tab row's end.
- **Linked.** Each of our members keeps the member it made there (`A3D_DTC.map`). Each time the tab is shown, if our
  steel changed, the members are updated in place, new ones added and deleted ones removed: one step of DetailCraft's
  Undo. There is nothing to bring back: connections, drawings and NC1 belong to the detailer.
- **The hub.** A new domain, `detail`, with 16 DetailCraft lines across File, Place, Connect and Output.
- **The upstream watch.** It now tracks `detailcraft-edition`.

## 7. Alternatives

| Option | For | Against |
|---|---|---|
| Members through DetailCraft's own model (chosen) | updated in place; connections kept; its own checks | `window.detailcraft.model` is not a documented interface |
| An IFC file through its IFC import | a published format | the app's own model is not IFC until exported; an import replaces the model, so connections are lost on each change |
| A `.detailcraft` file through its Open | its own format | Open replaces the model: no link |

## 8. Risks

- **`window.detailcraft.model`, `profiles.js` and `model.js`** are not a documented interface. The unit test runs the
  vendored `model.js` and `profiles.js`, and the browser check runs the built app.
- **The link lasts for the session.** The map from our members to its members is not saved yet (V345, one project file).
- **A column's rotation.** It is sent as the negative of our rotation, in degrees. This was not checked against a
  rotated W column by eye.
- **Concrete is left out.** DetailCraft's reinforced concrete detailing (`rc`) is not fed from our concrete members yet.

## 9. Still open

- The link kept with the project file (V345).
- Our concrete members to DetailCraft's reinforced concrete detailing.
- BimCraft's steel, from the BIM mode's building, by IFC.

## 10. Prior art

- The Takeoff mode (V341): the same "linked, updated in place" rule, by key.
- The Civil, CAD, Parts, Markup and Model modes (V337 to V343).

## 11. Second reader

The unit test re-checks H2 to H4 against DetailCraft's own `model.js` and `profiles.js`, not our view of them. The
browser check re-measures H1 to H3 in the built app.

## 12. References

- getcadcraft/detailcraft release `detailcraft-v0.12.1` (P, read 2026-12-06): the zip; `index.html`; and from
  `assets/apps/detailcraft/0.12.1/`: `detailcraft.js`, `model.js`, `profiles.js`, `connections.js`. Also `LICENSE`,
  `THIRD_PARTY.md` and `TRADEMARKS.md`.
- `docs/research/research-eight-apps.md` (D1 to D4).
