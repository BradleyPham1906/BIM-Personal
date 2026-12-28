# V412 spec: Building's Properties beside the model

The owner, 2026-12-28: "fix the empty properties tab when a window is selected", after a picture of Building in the split view.

## 1. What it does for the user

With Split on, Building keeps its Properties, its Project Browser and its ribbon. A window pressed in its half shows its properties in the panel at the right.

## 2. What was wrong

Under 761 px BimCraft's page goes over to its layout for a phone, and takes the parts our panels and ribbon copy out of the page. Half of the drawing is 640 px on a 1911 px screen with both panels open. The panel then kept the last copy, made while the parts were going: "Entry units" and nothing under it. The other seven apps keep their Properties in a half.

## 3. How

- `bim/bim-frame-fit.js`: on a computer the frame is never less than 764 px wide for its page; where there is less room it is drawn smaller to fit (0.84 at 1911 px, 0.53 at 1440 px). Presses land where they are seen, as the browser turns them back.
- On a phone or tablet its own small layout stays, since smaller drawing would make its buttons too small for a finger. There the emptied copy is taken away, and our own Properties show.
- When its page goes from one layout to the other, the parts are found again.
- In the Properties tab a row too narrow for its field, button and note puts them under one another. A button was squeezed to one letter a line.

Weighed against it: copying Properties from the phone layout, which would leave the Project Browser and the ribbon empty still.

## 4. Not in this phase

- On a small laptop the labels drawn in Building's half (the view cube, the read-out) are small. The tools, Properties and Project Browser keep their size, as they are in our panels.
