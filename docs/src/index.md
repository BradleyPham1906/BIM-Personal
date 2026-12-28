---
title: User Guide
order: 0
---
# User guide

A BIM and CAD app that runs in a browser, in one file, with no account and no install. It draws
like AutoCAD, models buildings like Revit, and brings the site in from free public data:
- the map and the terrain;
- the buildings around the site, at LOD1 and LOD2;
- parcels, zoning and flood zones;
- your own survey, checked every time you load it.

Open it at **https://bradleypham1906.github.io/BIM-Personal/**, or open `canvas_v10.html` from
the repository on your own computer. It works offline: it only goes to the network when you ask it
to (a map, an address, the site's context, a data layer).

## The screen

![The app with a block selected: the bar on top, the panel at the left, the tools at the foot, the view buttons, the panel at the right and the line at the foot, numbered one to six](screen.webp)

Six places, and each thing the app does has its home in one of them:

1. **The bar on top:** the whole project. Its Menu, the steps from Program to Present, undo, the search.
2. **The left:** what is in the project. Its storeys, views, sheets, layers and library; Settings at the foot.
3. **The tools:** what you make and change in this step. **All tools** has the rest.
4. **The view buttons:** how you see it. 2D or 3D, closer, further.
5. **The right:** what you have selected, and what it gives. It opens when you select something.
6. **The line at the foot:** what to do now, the level, snap.

Not sure where something is? **Find a tool** (Ctrl K) says where it lives. [Getting started](getting-started.html) goes through each.

## Where to start

| If you want to | Read |
|---|---|
| find your way around the window | [Getting started](getting-started.html) |
| draw lines, shapes, dimensions and text | [Drawing](drawing.html) |
| model walls, floors, roofs, rooms and structure | [Building model](bim.html) |
| put the project on the map, with what is around it | [Site and context](site.html) |
| bring in a survey, and trust it | [Survey and terrain](survey-terrain.html) |
| model neighbouring buildings from LOD1 to LOD2, and exchange CityJSON | [Buildings and LOD](buildings-lod.html) |
| run the analyses | [Analysis](analysis.html) |
| buffer, measure distance, exclude, find the best place to build, and work out the buildable area | [Site analysis tools](site-tools.html) |
| make sheets, and import and export files | [Sheets and files](sheets-files.html) |
| look up one command | [Command reference](commands.html) |
| see what changed | [Release notes](changelog.html), [Versions](versions.html) |

## Help inside the app

- **Ctrl K**, or start typing on the drawing, opens the command search. **F1** on a highlighted
  command opens its page in the [command reference](commands.html).
- `DOCS` opens this guide; `RELEASENOTES` opens the notes for the version you are running.
- **?** opens the keyboard shortcuts.
- With nothing selected, **Properties > Project > Counts > More** says which version you have.
