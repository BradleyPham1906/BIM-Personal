# V400: a Revit file dropped here

Rank 15 of `docs/research/research-giraffe-snaptrude.md`, the part that needs no new library. The research and the owner's decision (stay with IFC, 2026-12-27): `docs/research/research-open-revit.md`. State: `TASKS.md`.

## Before

A .rvt dropped on the app opened the Takeoff mode, which then said that it does not read them. A .rfa, .rte or .rft was refused as unknown. Import did not offer any of them.

## What a person sees

Drop a Revit file on the app, or choose it in Import. A window opens:

- its name, the picture saved in it, its kind, the Revit release, and the project's name, number, client, address and status where someone has filled them in. What Revit's templates put there by themselves is left out;
- how many files it links to, as each needs an export of its own;
- in plain words: the building is in a format that only Revit can fully read; in Revit, File, Export, IFC; choose that file here. **Choose the IFC file** brings it in at once;
- a family has its own steps, as it holds one part and no building;
- a file cut short in copying, or one that cannot be read, is said to be so, with the steps all the same.

The file is read on the computer. Nothing is sent. It works on a phone.

## Not in it

The building itself. That needs a library, `rvt`, which the owner decided against on 2026-12-27; the note has the evidence.
