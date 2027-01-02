# V427 spec: punch items on the sheets

The owner, 2027-01-02, asked whether to bring punch items into Present first: "yes". They are the first of what only the Markup tab had (`../v426/SPEC.md`).

## What a person sees

- **Punch item** in the Markup row: click where it is, type what has to be done. A numbered pin is left.
- **For** and **Due** under every markup's comment, not only a pin's. For offers the project's contacts and the names used before. A day that has passed is said to be late.
- **On the punch list** gives any other markup, a cloud say, a number at its corner.
- A pin's colour is its status: red to do (Open, Rejected), orange Completed, green Accepted. It is full while there is something to do and hollow after, so it reads in black and white.
- **Comments** is filtered by person, punch items and late ones, and sorted by sheet, person, day or number. The table (CSV) and the issues (BCF) have who and when.

## How it is kept

- On the markup: `to`, `due` (`2027-01-31`), `no`. The pin is the kind `punch`. `sheets/page-punch.js` has the rules, `page-punch-run.js` the fields and the list.
- `pres.pun` is the highest number given: the number of a deleted item is not used again. A copy takes the next number, as does an item that comes in with a number already in use.
- MarkupCraft's punch items and tasks come in with their person, day and number: Ready for review is Completed, Closed is Accepted, and In progress stays as an answer.

## Not in it

Photos on a pin, and a punch list drawn as a table on a sheet. What else Bluebeam has is the research that follows.
