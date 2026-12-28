# V417 spec: polish, in one update

The owner, 2026-12-28: "Yes", to "Do you want me to build the polish update next, all in one go?". These are the small things the full regression and the two updates after it (V413, V416) left on a list.

| | Before | Now |
|---|---|---|
| 1 | Shadows were drawn in plan alone; pressed in 3D, nothing showed | Drawn in the 3D view too, on the ground, behind the buildings that cast them. Not in an elevation, a section or from below (`bimShadowView`, `bimShadowNear`) |
| 2 | Saving a view, copying a link, deleting a project and seven more asked in the browser's grey box | The app's own box (`ui/ask.js`): Enter answers, Escape cancels, Tab stays in it |
| 3 | A mass drawn from the right-click menu left the step on Program | The step is Mass |
| 4 | On the full screen a message covered the ribbon, or a sheet's tools; the clean screen's note stopped a drag | Under both; the note lets a drag through |
| 5 | Small targets on a phone and a tablet: the line at the foot, a tool's other ways, the panel's two buttons, the toolbar's grip | 36 to 44 px |
| 6 | An old sheet with a schedule that is gone showed an empty box | It says so, and what to do |
| 7 | Analyze's Overview row and one button ran out of the panel | They fit |
| 8 | Building's New sheet window: Add was cut off beside a long name | The name takes a second line (`tools/bimcraft/brand.css`, our stylesheet in its edition) |
| 9 | The full screen kept an Explode button over the drawing | It shows while on; Storeys Apart is on the View tab |
| 10 | Six functions, and the rules of eight classes, that nothing used | Removed |
| 11 | "This browser may clear its copy" replaced the message a person was reading | It stands under it |
| 12 | The arrow keys did nothing in a length field | Up and Down step it: an inch or 0.01 m, with Shift a foot or 0.1 m; Enter applies |
| 13 | A latitude and longitude typed by hand left the time zone to be set by hand | It is found |
| 14 | On a phone, one letter of a cut-off hint | Gone |

"Back to the model" on a phone, on the list as missing in one sister app, is there in all eight.

## The old checks

84, 115, 119, 122, 124, 304, 394 and 406 answered the browser's box; they answer the app's (`tests/e2e/helpers/asks.py`). 120, 121, 147, 148, 275, 376 and 410 expected what V333, V390, V403 and V415 replaced; each amendment says which.

## Left open

- 116 is about sheet tabs whose plus makes a plain sheet. Since V390 it makes a sheet to draw on, which check 390 covers. 116 still fails, as it did before this phase.
- 376 on the full screen: one or two points near the top of a building seen close up do not start a slide. The same on the build before this one; not on the clean screen.
- The node graph's Rename asks in the browser's box: it is in a window of its own.
- Not tried on a real phone or tablet.
