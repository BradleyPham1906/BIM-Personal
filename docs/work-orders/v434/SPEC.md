# V434 spec: sheets that look right from the start

The owner, 2027-01-02: "We need to improve this present mode still"; the plan of steps, "Y".

## What a person sees

- **A view fills the sheet.** The first one takes the whole page, clear of the title block. One more shares the page with it, in rows, each fitted again. One dropped
  on the sheet takes the place it is dropped on and the others keep their order. One undo step.
- **A sheet laid out by hand is left alone.** Once a frame is moved, sized or locked, or something is drawn on it, a new view goes to the first free place. When there is
  none, the message says so.
- **A title under each view:** its number in a circle, its name over a line, its scale below. The number stays with the view and can be typed in Properties; a number
  another view has changes places with it.
- **A detail mark leads to a view.** The list offers every view by number and sheet; the mark then shows that view's number, whatever it becomes.
- **A sheet is named after its views** until someone types a name: one view's name, or "Floor Plan and Elevations".
- **Sizes on a sheet** are in inches in a project in feet, and a view's pan is in feet. Line thickness stays in mm, as CAD lists it.
- Beside an open panel every drawing tool is in sight, and the panel's tabs fit whole. The Assistant is at the top of the page.

## Faults found and put right

- A sheet's name could not be typed in the bar: the drawing tools took the keys.
- What was chosen on one sheet stayed chosen on the next when their ids were the same, so Properties showed the wrong object.

## In the file

A view: `vno`, its number; `ar`, the frame it was laid out with. A sheet: `an`, the name it took. A mark: `vw`, the view it leads to. Files from before have none of
them: numbers are then given in the order of the views, and the sheets stay as they are laid out.

## Left out

One scale for all the plans of a sheet; frames that close up when a view is deleted.
