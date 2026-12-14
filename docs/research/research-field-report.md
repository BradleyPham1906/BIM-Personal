# Research: field reports with a live model (V363)

The owner, 2026-12-10: field reports, used on an iPad, with a live and interactive model and FEM view, pins, and
communication with teammates. Second of three phases chosen then (after V362, the hand; before the hand tool ring).
The owner, 2026-12-14: "go ahead". Research started 2026-12-14 by Claude, per `research-protocol.md`.

Readers' notes, in `research-field-report/`: `practice.md` (field reporting practice, BCF, the bridge inspector's
needs), `inventory.md` (what the app and its sister apps already have), `teammates.md` (exchange between teammates
without a server of our own), `live-model.md` (the model and FEM results on an iPad). The independent check:
`second-reader.md`. Experiments: `docs/research/experiments/field-report/`.

## 1. Abstract

(Written when the findings are in.)

## 2. The question and the hypotheses, written before the findings

**Question.** What is the smallest field-report feature that lets a person on site, with an iPad, record what they see
against the live model (pins on elements, photos, notes, the structure's results beside them) and get it to their
teammates, within the owner's standing choices (free and keyless, offline first, vetted libraries only, the app's
code in ES5)?

- **H1** BimCraft's vendored edition already has most of the issue record and BCF; the field report should reuse it
  through the host, not add a second issue store. Falsified if its issues cannot be reached from the host or cannot hold
  photos and a pin.
- **H2** BCF (buildingSMART) can carry a field report's items, pins included, so teammates' other tools can read them.
  Falsified if BCF has no way to hold a 3D pin point that common tools read.
- **H3** Teammates can exchange reports with no server of ours: a file through the iPad's share sheet. Falsified if
  iPadOS Safari cannot share a file from a web page.
- **H4** A live re-solve of a frame on site is fast enough on an iPad (under 1 s for a bridge span or a small
  building's frame). Falsified if BimCraft's solve, measured here and scaled, takes longer.
- **H5** A pin tied to an element id and a local offset survives a model change; a pin stored only as a world point
  does not. Falsified if the element ids are not stable across a re-send of the model.
- **H6** A field team needs fewer fields than the issue trackers offer: a short daily report (weather, crew, work,
  delays, safety, photos) and items on elements. Falsified if practice sources show a required set much larger.
