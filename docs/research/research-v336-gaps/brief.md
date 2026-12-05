# V336 research brief (shared by every research agent)

Repository: /home/user/BIM-Personal (a browser CAD/BIM/site app, ES5 source in src/, read CLAUDE.md's module map; do not edit anything in the repo).
Question of V336: what does the app need, for its goals in BIM, CAD and site, that BimCraft (already integrated, the building's owner) lacks; and for each gap, does a getcadcraft sister app or a FreeCAD piece fill it, under the overlap gate (one provider per capability and domain; a newcomer must not repeat what a block already does)? Also the reverse: where a sister app does what the app's OWN code does (the owner replaced the app's building tools with BimCraft's on 2026-12-05: "use BimCraft, remove ours"), list it as an overlap the owner may decide the same way.

Sources available here (no network needed for these):
- BimCraft browser edition 0.11.0, vendored: /home/user/BIM-Personal/runtime/bimcraft-app/0.11.0/assets/apps/bimcraft/0.11/ (its .js files and addons/). The hub's manifest of what the app uses from it: src/js/engine/hub/manifests.js.
- getcadcraft sister apps, blobless clones at /tmp/claude-0/s/898102060378/scratchpad/up/<app>/ (cadcraft, modelcraft, markupcraft, takeoffcraft, civilcraft, detailcraft, partcraft), each with its file list in /tmp/claude-0/s/898102060378/scratchpad/up/<app>.files. Files are NOT checked out: read one with `git -C /tmp/claude-0/s/898102060378/scratchpad/up/<app> show HEAD:<path>` (fetches that blob only). Never check out a whole repo (they are gigabytes). Read README.md, LICENSE, THIRD_PARTY.md, PROVENANCE.md, TRADEMARKS.md, BUILDING.md, docs and the app/ source files' heads first.
- The CadCraft Studio hub (shows how the 8 apps route files and hand off): /tmp/claude-0/s/898102060378/scratchpad/up/studio/ (checked out).
- Earlier notes in the repo: docs/research/duplication-audit.md, research-bimcraft-gap.md, research-cadcraft-gap.md (it read storytold/cadcraft, a DIFFERENT project from getcadcraft/cadcraft), research-freecad-gap.md, plan-block-architecture.md, plan-building-handover.md, reuse-first-integration.md, research-protocol.md (the evidence levels P/S/U).
- Web: you may search and fetch public pages (getcadcraft.com, FreeCAD wiki/source) for facts the code does not settle; mark their level.

Rules: evidence level on every fact (P = read in the primary source here, with path; S = dependable secondary, gap said; U = pointer only). Confidence high/medium/low per finding. Look for counter-evidence (e.g. a gap you think BimCraft lacks: grep its files to be sure). Do not guess module names: cite real paths. No emojis. Plain, short sentences.

Output: write ONE markdown file at the path your task names, with these sections:
1. Scope and method (what you read, a short search log: each grep/fetch, where, what it found).
2. Inventory: for each sister app in your scope: version, licence (and libraries' licences from THIRD_PARTY.md), browser edition yes/no and how it is delivered (release zip? size?), how it hands off to other apps (Studio's route/handoff), what it does, by area, with paths.
3. A table: capability | the app today (file) | BimCraft (file or none) | the sister app / FreeCAD (file) | verdict: GAP filled by X / OVERLAP with the app's own (owner may hand it over) / ALREADY COVERED / NOT NEEDED.
4. Integration cost per candidate: size, delivery (browser edition like BimCraft's in runtime/, or source core), adapter surface, licence fit with the app's rule (CLAUDE.md "Third-party libraries"), trademarks (a fork must rename).
5. Counter-evidence searched and what it showed.
6. Open questions (U) and the owner decisions this suggests, each with a recommendation.
Keep it under about 250 lines. Return a 10-line summary as your final message.
