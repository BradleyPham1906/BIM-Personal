# V401: a link others can open to look

Rank 12 of `docs/research/research-giraffe-snaptrude.md`, built without a server. State: `TASKS.md`.

## The question

Can someone without the app see a design from a link, with no server, no account and no cost? A design is small once only its shapes are kept, and a browser never sends the part of an address after the `#`. So the design can be in the link itself. Measured here (2026-12-27): the mixed-use template and the building made from it are links of 800 letters or fewer; forty masses take under 2,500.

## What a person sees

**Send a link to look**, in the Present step, in Menu, Share, and in Ctrl+K (`LOOKLINK`):

- **Copy the link**, **Send...** where the browser has its own sharing (phones), **Save as a page**, **See it**;
- a tick for the numbers (on), and one for the buildings around, where there are any (off);
- plain words: anyone with the link can see it, it cannot be taken back, a later change needs a new link.

Whoever opens it sees the design in 3D on a page of its own: turn, move, come nearer, from above, a press for a part's name; the project's name, the date of the copy, the numbers with their limits and the uses. It works with a mouse, a finger or the keys, light or dark. It is not the app, so it cannot change anything.

## What is in the link

Shapes, colours, the parts' names and uses, the lot's outline, the project's name, the date, and the numbers if ticked. Lengths are whole centimetres from the design's middle, so the place on earth is not in it. Nor are the costs, the notes or the land's surface. The buildings around can show where a design is: the window says so when they are ticked. They carry OpenStreetMap's credit.

## Lengths

- to 8,000 letters: ready. RFC 9110, 4.1, asks servers and clients to take addresses at least that long;
- to 60,000: the window warns that some mail and message apps cut long links, and puts the file first;
- longer: only the file. Chrome stops at 2 MB (`docs/security/url_display_guidelines`), Firefox at 1,048,576 letters (`network.standard-url.max-length`); 60,000 is our own, well inside both;
- over 400,000 triangles: refused, with the advice to hide layers.

## The page

`src/look/look.html`: one file, no library, about 24 KB. Published as `look.html` on Pages and kept in the app (`tools/embed_py.py`), so a design saved as a page opens offline. Its policy lets it reach nothing. A link can be written by anybody, so everything read from one is checked, limited in size and shown as words, never as markup. The form's number comes first (`1.`): a page that meets a newer one says so, and old links must stay readable.

## Not in it

Editing together, comments on the link, a list of links sent, taking one back: these need a server (rank 13), which is the owner's decision.
