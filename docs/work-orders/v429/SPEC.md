# V429 spec: the markups as a table

The owner, 2027-01-02: the list goes along the bottom, wide, with the Comments tab kept; and "imma go to bed now and need u to auto everything". `docs/research/research-bluebeam-present.md`, section 9.

## What a person sees

- **As a table**, in the Comments tab or a right click on empty paper: every markup of the set in a table under the sheet, as wide as it. Its top edge is dragged to make it higher. It closes with its cross; this browser remembers it.
- Columns: sheet, markup, comment, status, for, due, subject, value, room, by, date; and when asked punch item, answers, layer. **Room** is read from the model: the plan under the markup says where it is.
- A press on a column's name sorts by it. Its small arrow opens its menu: sort, show only the values ticked, move, hide. A column is dragged by its name to another place, and by its edge to another width.
- **Find** looks in every column shown. **Group by** puts the rows under headings, each with its totals: how many, lengths, areas, things counted, and every column of numbers.
- What the table leaves out is faint on the sheet, on the screen only.
- A click on a row goes to the markup, on whatever sheet it is. A click in a row that is chosen changes what was clicked. Enter, Tab and the arrows do the same from the keyboard.
- Several rows (the boxes, Ctrl, Shift): a change in one changes all, on all their sheets, in one step to undo.
- **Columns** adds the project's own: words, a number, a choice, yes or no. **Statuses** adds its own, each counting as one of the four. Both are in the project file, in Properties and in the Comments tab.
- **Export** writes what is shown, in the order shown.

## Rules

- A comment's words are changed one at a time, also when several rows are chosen.
- A length or an area on bare paper is shown, and not added to the building's.
- A PDF knows four statuses: one of the project's own goes out as the one it counts as, with its name in the words; its columns go out in the words.
- A kept tool and a copy carry neither the status nor what stands in the project's columns.
- A column deleted takes what stood in it along; a status deleted leaves its markups with the one it counted as. Each is one undo step.
- Locked markups are not deleted from the table.
- Most: 20 columns and 20 statuses of one's own; 300 rows are drawn at a time, and more when asked.

## Not in it

- Columns that calculate. Filters are not kept when the page is closed: a list that hides something without saying so is worse than one more click.
