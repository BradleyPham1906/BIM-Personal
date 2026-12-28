# V415 spec: Properties, short

The owner, 2026-12-28: "clean up property panel since too much easily overcrowded by info. dont remove we must find a way"; of Graphics - Technical and Graphics - Presentation: "i dont know the use of these 2"; and, of the mock-up, "Build Properties".

## 1. What it does for the user

- Each group is one line, its name and what it says now. The first group and Dimensions are open for a thing; Project details, Location and View for the project. What a person opens or shuts is remembered in the browser.
- What is rarely changed is under More, at the end of its group.
- A search at the top finds any property, on every tab and in shut groups.
- The two Graphics groups are one, Look in drawings, with a switch and a line saying when each look is used.
- A thing's colour is beside its name, and a cross lets go of it.

## 2. Decided

- Nothing is left out. The browser check compares every field of the full screen's panel with this one.
- The clean screen only. The full screen keeps its panel as it was.
- A group keeps its own name in `data-a3dpgrp`; only the shown name is plainer (Constraints is Position). A search knows both.
- A row that still needs an answer (an empty UTC offset) or that differs from its type is never under More. One row alone is not put there.
- A command that asks for a group opens all of it.
- A board's, a grid's and an analysis's groups open as they did, all of them.

## 3. Not in this phase

- One button that puts every value of a look back to its type: each value has its own.
