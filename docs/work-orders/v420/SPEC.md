# V420 spec: the layers a view on a sheet shows

The owner, 2026-12-28: "How does layer system work in here? Do they share with model ? Like in somecases, if i want to change the way i want to present things by hiding certain info by accessing the
layers". The design below was shown in chat; the answer: "Y". State: `TASKS.md`. The page-layout tool as a whole is `../v418/SPEC.md`.

## What others do, and what is kept of it

| There | Here |
|---|---|
| AutoCAD: VP Freeze hides a layer in the current viewport of a layout; other viewports and model space keep it | The eye of a layer in **Layers in this view**, in the Properties of a selected view. No need to go into the viewport first |
| AutoCAD: a layer off or frozen in the drawing is off in every viewport | The same: the row says "Off in the model" |
| Revit: a view template holds the visibility of categories; the views that use it follow it | **Save as** keeps a view's layers under a name; **Use** gives them to a view. Replacing it changes every view that uses it, and says how many first |
| Revit: a setting its template holds is greyed out in the view | Not kept: hiding a layer in such a view gives it its own layers, and leaves the named ones as they are |

Autodesk's help, as a search quoted it on 2026-12-28 (S: the pages themselves were not opened): To Freeze or Thaw Layers in the Current Layout Viewport (AutoCAD 2021, 2024); About Freezing Specified
Layers in Layout Viewports (2022); Revit 2021 and 2024 on view templates. No number or format in the code comes from them.

## What a person sees

- Select a view on a sheet. **Layers in this view** lists the layers that hold something, the data and result layers shown, and the map underneath. An eye hides one in this view alone, on the screen,
  in Present and in print. The model and the other views stay.
- Several views selected: one list, and a press changes all of them.
- **Show all**, **Save as**, **Copy to** (the views of every sheet, ticked), **Use** and **Delete** for the named ones. Deleting one leaves the views that used it looking the same.
- A legend leaves out what its view hides; so does the credit line, and drawing on the sheet does not catch what is hidden.
- On a phone a sheet now has a **Properties** button. There was no way to them before.

## How it is kept

A view (`t:'map'`) has `vh`, the ids it hides, or `vs`, the id of a named set in `A3D.pres.ls` (`{id, nm, hide}`). What is hidden is kept, not what is shown, so a layer made later is seen. While a view
is drawn, `bimWithViewLayers` puts its ids in `A3D_PLOT.vh`, and `bimLayerEff`, the one place that says whether a layer is on, reads them.

## The phases after it

V421 markup on the pages (the owner put it first). V422 title blocks from a file, and the revision table. V423 parent pages, page numbers, margins, guides, bleed, linked frames, text around pictures. V424 PDF.
