# The order of the interface: how the big products arrange tools, icons and bars, and what ours is missing

Date: 2026-12-27, main at V401. The owner: "I need u to establish structured workorders for us to design a better UI/UX for the app. By studying
how big company and professionals do it. I already comparing it with snaptrude and giraffe but something still missing. The interface is not very
organized. Look how they organize the tools, icons, bar, ..."

Scripts and raw results: `experiments/v402-interface/`. A clickable mock-up of the result: `experiments/v402-interface/mockup.html`.
The work orders: `docs/work-orders/v402/` to `v409/`. Nothing in the app was changed.

Levels: **M** measured here; **P** read in the maker's own page; **S** a dependable second-hand source; **U** a search summary only. A maker's account
of its own product is P for what it says, not for whether it is true.

## 1. Abstract

**Question.** Compared with Giraffe and Snaptrude the app now has the same moments of the hand, a clean first screen and most of the features. What is still
missing, and what would put it right?

**Answer.** One place for each thing. Those comparisons asked *what* the others have, and each phase since added one more good thing where there was room. None asked
*where a thing belongs*. So 36 names stand in two places or more, four of them the same view in the card, the toolbar, the Menu and the ribbon (M). A
bar of words stands beside a rail of icons. Three things open on the right in three different ways. And nothing holds the look together: 26 text sizes, 27 corner radii and
437 written-out colours in the stylesheet (M). The big products differ in much, but share four habits: a fixed area for each *kind* of thing; few groups with the rest one press
away; an icon with its name; one set of sizes and colours behind every part.

**Recommendation.** Six zones, each answering one question, and a rule kept by a test: every function has one home. Then one look, one toolbar pattern, one left list, one right panel
and seven tabs in place of sixteen. No function is removed. Eight phases, V402 to V409, each useful alone. The first puts right seven faults found while measuring.

## 2. The question and the hypotheses

| | Hypothesis, written before measuring | Outcome |
|---|---|---|
| H1 | The first screen is still too full after V377 | **Refuted.** 63 controls, 110 before V377, and Snaptrude's 57 to 63 (`research-giraffe-snaptrude.md` 4.3). The count is no longer the trouble |
| H2 | The same function stands in several places | **Held.** 36 names in two or more; 3D model, 2D drawing and Quantities in four (e03) |
| H3 | Icons and words are used without a rule | **Held.** 21 buttons are an icon alone, 32 a word alone, 3 both (e01) |
| H4 | There is no shared scale of sizes and colours | **Held.** e02, part 6 |
| H5 | Professional products keep each kind of thing in a fixed area | **Held** in the seven products compared (4.1) |
| H6 | Floating panels are the modern choice | **Refuted.** Figma shipped them, measured, and went back to docked ones (4.4) |
| H7 | Nothing overlaps at common sizes | **Refuted.** At 1280 px with Analyze open the zoom buttons cover the toolbar's last three tools (e03) |

## 3. Method

- **Sources by kind:** guidelines (Microsoft's ribbon, toolbar and commanding pages, Apple's toolbars and sidebars, VS Code's, Blender's, Carbon's), the makers' own help (Forma, Revit, SketchUp,
  Onshape, Rhino, Snaptrude), the makers' own accounts of a redesign (Figma's UI3, Shapr3D's refresh), and usability research (Nielsen Norman Group on icons and on progressive disclosure).
- **Search for the contrary:** accounts of redesigns that were undone (Figma's floating panels and its icon-only blend mode), and guidelines against our own habits (tabs, second doors).
- **Experiments:** e01, e02, e03 (part 6). They took pictures and measurements of our own app; that is research, not a test of a change.
- **Independent check: not done.** The protocol asks for a second research agent; none was started. In its place each claim in part 4 was searched for again in the
  saved page text by the same reader, and found. That is weaker, and is said here for that reason.

## 4. Findings

### 4.1 A fixed area for each kind of thing (P, high)

| Product | What the whole project has | What is in it | Make and change | What is selected, answers | How it is seen | Now |
|---|---|---|---|---|---|---|
| Autodesk Forma | top bar: apps, share | sidebar and left panel: proposals, library, extensions, data | design toolbar | right panel: analyses, the selected element | visibility and orientation toolbar | |
| Revit | quick access bar | Project Browser, one tree | ribbon by task; a tab for the selected element | Properties palette | View Control Bar, view cube | status bar: what to do next |
| Snaptrude | share, top right | views, left | draw and edit, top | areas, object type, sustainability, right | navigation and settings, foot | |
| Onshape | undo, redo | feature list | toolbar by kind of work | | | |
| SketchUp for Web | menu bar: name, undo, redo, save state | | Getting Started set, larger set on request | panels | | status bar: about the tool in use |
| Rhino | menus | containers | sidebar that follows the open tab | containers | | command line: what it waits for |
| VS Code | activity bar | primary side bar | editor actions | secondary side bar | | status bar: the workspace on the left, the context on the right |

An empty cell means the page read does not say. Read across a row and the products differ. Read down a column and they agree: **how it is seen is never mixed with what is made, and the selected thing always answers in the same place.** Ours mixes them: the toolbar
holds *3D model* and *2D drawing* (views) among *Push a face* and *Copy* (tools); zoom is on the rail and at the lower right.

### 4.2 One way to a command (P, high; the reason given is Microsoft's own)

Microsoft's ribbon guideline says to present each command on one tab only. Its reason: people stop looking at the first path they find and take it for the only one, so a poor path hides the good one. VS Code's guideline tells
extension writers not to repeat what is there already. Search is the accepted second door: Figma, VS Code and our own Find a tool all have it.
*The limit:* the same Microsoft page lets a contextual tab repeat a few commands when that saves changing tabs. So a second door is a decision to write down, not a sin.

### 4.3 Few groups, the rest one press away (P, high)

- Microsoft: seven core tabs at most, four or fewer for most programs. We have sixteen.
- Figma's toolbar: a handful of groups (move, frame, shape, pen, text), each with a small menu for its variants. Onshape: vertical lines between groups, a small arrow for the variants, and the one last used comes to the top.
- Nielsen Norman Group: more than two levels of disclosure usually fail, because people get lost between them. Apple: no more than two levels in a sidebar. VS Code: three to five views in a side bar.

### 4.4 Docked, not floating (P, high)

Figma's UI3 beta floated its panels. People liked the look and were slowed down; for the full release the panels were fixed again, and can be resized. The toolbar stayed at the foot. This is the
strongest finding here, because it is a large company reversing itself on evidence. Our Properties float; our Assistant is docked.

### 4.5 An icon with its name (P, high)

Nielsen Norman Group: outside a few universal ones, an icon needs its name visible at all times, not on hover. Blender: the default is a label, an icon helps it to be found. Microsoft: every ribbon command has a label, except
those extremely well known where room is short. Figma went back on an icon-only blend mode because people had to wait for the tooltip. *The other side:* Microsoft and Blender let a well-known icon
stand alone where room is short; Nielsen Norman Group names only home, print and the search glass as near universal. Undo, zoom and close alone are our judgment, and keep a tooltip.
So: names on the toolbar and the rail; icons alone for undo, redo, zoom, fit, close.

### 4.6 The tools follow the work (P, high)

Revit's ribbon adds a tab for what is selected. Rhino's sidebar follows the open tab. Onshape's toolbar changes with the kind of work. Shapr3D says the parts that adapt must be *visibly* marked off from the fixed parts,
so people keep something to hold on to. Our toolbar follows the step (V377), which is right; it does not follow the open panel, so *Push a face* stays under an open Analyze.

### 4.7 One set of sizes and colours (P for Carbon, high)

Carbon gives one spacing scale, in multiples of 2, 4 and 8, for every product. Ours has never had one: each phase wrote its own numbers (e02). This is why the parts, each good, do not look like one app.

## 5. The alternatives compared

Criteria, stated first: does each thing have one home; does the drawing keep its room; can a first-time user name what a button does; does everything stay reachable; the cost here.

| | One home | Drawing | Named | Reachable | Cost | |
|---|---|---|---|---|---|---|
| A. Leave the layout, tidy the look only | no | same | no | yes | low | The complaint is order, not colour |
| B. Back to the full ribbon, as Revit | partly | loses about 100 px | yes | yes | low | Undoes V377, which the owner asked for |
| C. Everything in the command search | yes | most | no | yes | low | Works only for who knows the name |
| **D. Six zones, one home each, today's bar and foot toolbar kept** | **yes** | same (68 %) | yes | yes | eight phases | **Recommended** |
| E. A wholly new layout | yes | open | yes | at risk | very high | Throws away V368, V377, V389, V394 |

What would change the choice: the first-click test in V409. If people miss a tool more often than today, that zone is wrong.

### The six zones

    +--------------------------------------------------------------------------------+
    | Menu  Project   Program Site Mass Building Analyze Present   Undo Redo  Find   |  the whole project
    +------+-----------+--------------------------------------------+----------------+
    | rail | Project   | numbers                             [cube] | Properties     |
    | five | Storeys   |                                     [view] | Areas          |
    | names| Views     |              the drawing                   | Results        |
    |      | Sheets    |                                            | Assistant      |
    | Set- | Families  |     [Select | Make | Change | Measure]     |                |
    | tings|           |                                            |                |
    +------+-----------+--------------------------------------------+----------------+
    | units, what to do now                               Level  Snap  Ortho  Grid   |  now
    +--------------------------------------------------------------------------------+
      what is in it                make and change                   what is selected

## 6. The experiments

All in this container, Playwright's Chromium, one run a state, our own app at main. Raw output beside each script.

**e01, what the screen shows** (`e01-look.mjs`; 1440 by 900 dark and light, 1280 dark).

| State | Controls | Note |
|---|---|---|
| First screen | 63 | 68 % of the page is drawing; 10 text sizes from 9 to 16 px, 5 weights, 6 corner radii, 8 button heights |
| Menu open | 89 | 47 entries of its own |
| All tools open | 106 | 45 under 24 px |
| The full screen of before | 116 | 58 under 24 px |

**e02, the stylesheet** (`e02-style.py`): 41 files. Text sizes 26, corner radii 27, z-index 51, gaps 31, shadows 73, weights 11. 437 different hex colours written 1,889 times, against 71 named colours used 456 times.

**e03, doors and overlaps** (`e03-doors.mjs`): 36 names in two or more places. In four: 3D model, 2D drawing, Quantities. In three: Units, Measure, Building, Steel, Parts, Sheets and markup. Light or dark has four doors under three names.
With Analyze open the toolbar runs 28 px under the zoom buttons at 1280 px (3D model, Measure and All tools are covered in part) and 9 px at 1440; none at 1920.

**The faults found on the way** (V402): 1. the overlap above. 2. Beside the Assistant the toolbar is cut mid-word ("3D r"). 3. Ctrl+A selects 2,621 letters of the page and nothing in the model.
4. The step's card lies over the numbers. 5. Properties gives m³ and kg in a feet-and-inches project. 6. The toolbar keeps the Mass tools while Analyze is open. 7. The left panel is a
neutral grey, everything else a blue grey.

## 7. Edges

- **Phone:** no room for six zones. The rail becomes the row at the foot, the right panel a sheet, the toolbar shows what fits. Names stay.
- **A sister app open** (Civil, Parts): it brings its own tools. The top bar, the rail and the status line stay ours; its tab shows in All tools only while it is open.
- **People who know today's screen:** Figma and Autodesk both let people go back for a while. V377's pinned full screen is ours, and stays.
- **The toolbar at another edge** (V394): left or right, names go under icons in a column; the same data draws it.
- **A role's own tools** (V377): a role still puts its tools first, in the same groups.

## 8. What the app already has

- `src/js/engine/ui/clean-tools.js`: the steps' tools, the Menu, the roles, and `bimCsReach()`, by which a test proves nothing was lost. The place map of V404 grows from it.
- `src/js/engine/ui/clean-screen.js` and `src/css/shell/clean-screen.css`: the bar, toolbar, numbers, line; `--cs-*`, the only shared colours.
- `src/js/engine/ui/discipline-tabs.js`, `a3drIcon()`: an icon for most ribbon tools already, never used on the toolbar.
- `src/js/engine/ui/tool-place.js` (V394), `kept-layouts.js` (V394), `src/css/workspace/light-look.css` (V394): all kept.
- `src/js/engine/ui/view-tabs.js`: the tree that lists Project model under every workspace.
- `src/js/engine/ui/left-shell.js`: `A3D_SHELL_CLAIMS`, where each new control of the shell must be named.

## 9. Risks

- **Old habits.** A moved button is a lost button for a while. Mitigation: V404 moves each thing once and never again; Find a tool says where a thing now lives.
- **The stylesheet change (V403) touches every panel.** It is one mechanical pass, picture compared with picture, before anything moves.
- **The counts are of names and boxes, not of people.** No person was timed. V409's five tasks are the first evidence of that kind.
- **One browser.** Safari and Firefox were not measured.
- **Survivorship:** the products read are successful for many reasons; their layout is one.

## 10. Still open (U)

- How Fusion chose its toolbar groups: autodesk.com's blog refuses a script (403); only search summaries were seen, and nothing here rests on them.
- Giraffe's current screen: its help pages gave little text; `research-giraffe-snaptrude.md` has what its recordings show.
- WCAG 2.2's target size: w3.org refused (403). The 24 px used here is the app's own earlier rule.
- Also refused or empty: helpx.adobe.com, support.shapr3d.com, Rhino's containers page, Spectrum's action bar, weave.autodesk.com.

## 11. The owner's decisions

| | Question | Recommended | Why |
|---|---|---|---|
| D1 | The toolbar: icon and name, icon alone, or word alone as now? | **Icon and name** | 4.5; the room is there: eight tools take 592 px in the mock-up |
| D2 | The right side: docked, or floating as now? | **Docked, one panel with tabs, can be resized and shut** | 4.4; Figma's reversal |
| D3 | Names under the rail's icons? | **Yes** | 4.5; costs 12 px of width |
| D4 | One home for each function, with Find and All tools as the only general second doors? | **Yes** | 4.2; nothing is removed, a test proves it |
| D5 | All tools: seven tabs in place of sixteen? | **Yes** | 4.3; a sister app's tab shows while it is open |
| D6 | One family of blue greys for every panel, dark and light? | **Yes** | 4.7; it is what most of the screen has now |
| D7 | The order, and who builds? | **V402 first, then in number order. Cline 17 pure functions with tests; Claude the rest** | V402 is useful whatever is decided for the others |

Answers (the owner, 2026-12-27): all seven **as recommended**, and V402 started with the extra fixes of `research-giraffe-snaptrude.md` 4.11.

**Outcome (2026-12-27).** V402 to V408 are built and measured again: `docs/work-orders/v409/SPEC.md`, part 7. Tool buttons covered or cut went from 59 to 0, text sizes on the first screen
from 10 to 5, the Menu from 47 entries to 15, and no command was lost. Not yet known: whether people find things faster, which only the first-press test can say. The independent second
reader the protocol asks for has not read this note.

## 12. References

All read 2026-12-27.

| Source | Read | Level |
|---|---|---|
| Microsoft, Ribbons: https://learn.microsoft.com/en-us/windows/win32/uxguide/cmd-ribbons | tabs, labels, multiple paths | P |
| Microsoft, Toolbars: https://learn.microsoft.com/en-us/windows/win32/uxguide/cmd-toolbars | labels, order | P |
| Microsoft, Commanding basics: https://learn.microsoft.com/en-us/windows/apps/design/basics/commanding-basics | surfaces | P |
| VS Code, UX guidelines: https://code.visualstudio.com/api/ux-guidelines/overview, /activity-bar, /sidebars, /status-bar | all four | P |
| Apple, Toolbars and Sidebars: https://developer.apple.com/design/human-interface-guidelines/toolbars, /sidebars | best practices | P |
| Blender, Human interface guidelines: https://developer.blender.org/docs/features/interface/human_interface_guidelines/ | icons, layouts, paradigms | P |
| Carbon, Spacing: https://carbondesignsystem.com/elements/spacing/overview/ | the scale | P |
| Nielsen Norman Group, Icon usability: https://www.nngroup.com/articles/icon-usability/ | all | P |
| Nielsen Norman Group, Progressive disclosure: https://www.nngroup.com/articles/progressive-disclosure/ | all | P |
| Figma, Our approach to designing UI3: https://www.figma.com/blog/our-approach-to-designing-ui3/ | docked panels, labels | P |
| Figma, the toolbar: https://help.figma.com/hc/en-us/articles/360041064174 | groups | P |
| Autodesk, Forma get started: https://help.autodesk.com/cloudhelp/ENU/Forma-SD-Get-Started/files/Getting_Started_SD.html | the areas | P |
| Autodesk, Revit 2025 user interface: https://help.autodesk.com/cloudhelp/2025/ENU/Revit-GetStarted/files/GUID-3197A4ED-323F-4D32-91C0-BA79E794B806.htm | the parts | P |
| Shapr3D, Behind the interface refresh: https://www.shapr3d.com/blog/behind-the-shapr3d-user-interface-refresh | fixed and adaptive | P |
| SketchUp, Navigating SketchUp for Web: https://help.sketchup.com/en/sketchup-web/navigating-sketchup-web | toolbars, panels | P |
| Onshape, UI basics: https://cad.onshape.com/help/Content/ui-basics.htm | toolbar groups | P |
| Rhino 8, The Rhino window: https://docs.mcneel.com/rhino/8/help/en-us/user_interface/rhino_window.htm | containers, sidebar | P |
| Snaptrude, Design mode overview: https://help.snaptrude.com/en/articles/11009841-design-mode-overview | the areas | P |
