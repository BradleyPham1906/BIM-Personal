# V435 spec: a marked-up PDF back onto its sheets

The owner, 2027-01-02: "People should review together by file for now and on this app"; the plan of steps, "ok".

## What a person sees

- **Comments, Bring in a marked-up PDF.** One file or several, marked up in this app, Bluebeam, Acrobat or another program. A question says what came back, from
  whom and for which sheets. Then, in one undo step, new markups go onto their sheets and answers go under what they answer.
- **What was changed or taken off there is not done here by itself.** A list at the top of the Comments tab shows each: **Take theirs** or **Keep ours**.
  Previous and Next step through what is new.
- **The same file again** brings nothing twice, and a markup deleted here stays away.
- The set added through **Pages of a PDF** is known for what it is, and the question offers both ways.
- It says so when a page is no sheet here, has another size, or when the markups were flattened into the page.

## How one is known

- A page of our PDF carries `BIMPage`: the sheet's id, number and name, the paper round it, its markups with when they were made, and a random word for the browser
  that made it. Without it: the names of the markups (`NM`, sheet/id), then the page's number.
- A markup is known by its name and when it was made; one from elsewhere by its `NM`, kept as `fk`; else by being the same in the same place.
- `BIMSheet` beside a markup is how it went out. What came back is compared with that, so what we changed since is not taken for theirs. In a PDF from another
  browser of this app it is compared with ours.
- A later status stands over an earlier one, by date.

## In the file

A markup: `fk`, its name in the PDF it came in. A sheet: `mx`, markups taken off it (at most 300). The browser: `acad3dMarkMaker`, ten random letters.

## Left out

Attached files and sounds; the picture in a stamp (its name comes, as our stamp); a page turned or printed at another size. Not yet tried with files saved by
Bluebeam or Acrobat themselves: the check uses pypdf as the other program.
