# V426 spec: the Markup tab goes

Planned with V425: see `../v425/SPEC.md`, "V426: the tab goes". The owner, 2027-01-02: "start V426", and one place to mark up, all of it in Present.

- **Gone:** the Markup tab, its view, page tab, ribbon, dock, Workflow items and search entries; `src/js/engine/markup/`, `tools/markupcraft/`, `runtime/markupcraft-app/`.
- **Old ways in:** MARKUP and the tab's old ids open the sheet in hand (the last one, or a new one) with its row of markup tools.
- **Files:** a PDF goes to Present, Civil or Takeoff. A BCF goes to the Field report. The export set has the sheets as one PDF and their markups as BCF; PDFs kept from the tab are copied as they are.
- **Old projects:** the record `crafts.apps.markup` stays valid, and is saved again with its files. The question of V425 has **Save the PDF** beside **Bring it**.
- **Never saved:** MarkupCraft kept its recovery copies in `cadcraft-autosave`, a database the other apps share. `markup-lost.js` reads it, never writes to it, asks once, and brings the marks to the sheets in one undo step.
- **Reading scans:** Tesseract is in `runtime/tesseract/`.
- **Not in Present, and so not in the app now:** the client review link, requests for information and submittals, punch items on a PDF, measuring an angle, a legend of the markups, and changing a PDF's own words and form fields.
