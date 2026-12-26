# V384 design: a clearer drawing

Rank 3 of `docs/research/research-giraffe-snaptrude.md` part 6. The owner, 2026-12-26: "just stick to the plan and do not drift off. now go built it". The choices below are Claude's. Built 2026-12-26: `TASKS.md`.

## What a person sees

1. **Floor lines.** A mass with a use shows a line round it at every storey, hidden where something stands in front. No line crosses a flat face. Seen from so far that the lines would run together, or from straight above, they are left out.
2. **Colour by use, at once.** A mass takes its use's colour when the use is given, and again when it changes. A colour a person chose stays. A building made from masses shows each level's use in a paler tone of the same colour. With two uses or more, a key names them. **Uses on the building** in Properties, View, turns that off.
3. **Quiet streets.** Over a map, the streets around the site are see-through, so the map's own streets and names read. Their centre lines are thin. Nothing around the site has a square at every corner. One that is selected is drawn as before. The small grid at the origin is left out over a map, and on the clean screen once there is a mass: it showed through the building.
4. **Zoom to the new building.** Draw a mass, and Make building, bring what was made into view when it is off the drawing or small on it. When it is seen well already, the view does not move.
5. **One card at a time.** "The lot is drawn" folds away when another step's card opens, or something is selected. **About this lot** in the Site step brings it back. While a step's card is open, Properties waits. Messages come above the tools, not over the card.

Nothing is removed.

## The rules

- **Storeys** are those the areas count: the mass's height over its use's floor to floor. A mass with no use has no floor lines and stays grey: grey means no use yet.
- **The graphics card** draws the lines with the solids' edges, so what stands in front hides them. The 2D drawing cuts them with each face. The rendered view and plotted sheets stay as they are.
- **Edges near a city.** Edges used to be dropped when the whole scene passed 20,000 faces, streets and neighbours counted. Those draw no edges, so they no longer count.
- **A colour is a person's own** when it is not the plain mass colour and not a use's colour.
- **The paler tone** is drawn, not stored: the building's own colours stay in the file.

## Not in it

Colours for the neighbours. Floor lines in the rendered view.
