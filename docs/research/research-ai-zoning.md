# Can an AI read a city's zoning document, and how would it connect to the app?

Date: 2026-12-27, main at 3268ef2c. The owner: "yes, drop city by city and start the AI zoning test. how can we enable AI like connecting Claude CLI or MCP to it?" It takes up line 14 of
`research-giraffe-snaptrude.md` and steps 1 and 2 of `plan-live-and-ai.md`. No app code is changed.

An engineering note, not the twelve-part study of `research-protocol.md`: five documents, answers set by one reader, no second reader, nobody who does zoning work asked.

## 1. The question and the answer

**Question.** Given a city's own document and the name of a district, does an AI return the right limits, say when there is no number, and never make one up? And how can a person's own Claude work in the open app?

**Answer.** On these documents, yes: **no wrong number and no invented number in 1,269 answers given with a document.** Where it failed, it said it could not read the page, or left out a condition. From memory, without the
document, 7 of 198 were wrong, so the document is needed. A person's own Claude can be connected through a small helper program on their computer (MCP): tried here, end to end, with the person accepting each change.

| Expected before the runs | Outcome |
|---|---|
| H1. With the document, at least 95 % of the answers are right | Held for typed documents (98.1 to 100 %). **Not held** for the small model on a scan (22 %) |
| H2. Where the document has no number, it says so | Held: 54 of 54 for districts that are not in the document, both models |
| H3. It reads and does not remember | Held: 16 of 16 changed limits came back as changed, both models |
| H4. The quote it gives is on the page it names, so the app can check it | Held for the larger model on text (127 of 127); 92 % for the small one; **cannot be checked on a scan** |

## 2. The test (`experiments/ai-zoning/`)

Nine limits a district: height, storeys, floor area ratio, coverage, front, side and rear yards, lot area, lot width. The right answers (`truth.py`) were read by hand before any run.

| Place | Document | Districts | Read |
|---|---|---|---|
| Philadelphia | Zoning quick guide, February 2026, 49 pages | 6 | P |
| San Diego | Municipal Code 13.1.4, 98 pages | 7 | P |
| Portland, Oregon | Title 33, chapter 33.120, the 8/1/21 file, 66 pages | 4 | P |
| Austin | Zoning guide, September 2016, from a mirror, 99 pages | 5 | S |
| Blanchardville, Wisconsin | Its 2024 zoning ordinance: 55 scanned pages with no text, the table lying on its side | 5 | P |

The Portland and Austin files are old. They test reading; they are not today's limits. "Larger" and "small" are two current Claude models, at medium effort.

| What it was given | Model | Runs | Right | Condition left out | Not sure | Wrong or invented | Cost a document |
|---|---|---|---|---|---|---|---|
| The document's text, four cities | larger | 1 | 198 of 198 | 0 | 0 | 0 | $0.53 to 0.71 |
| The same | small | 3 | 583 of 594 | 8 | 3 | 0 | up to 3 cents |
| The PDF itself, two cities | larger | 1 | 117 of 117 | 0 | 0 | 0 | $1.14 and 1.83 |
| The scan | larger | 1 | 45 of 45 | 0 | 0 | 0 | $0.76 |
| The scan | small | 1 | **10 of 45** | 0 | 35 | 0 | 2 cents |
| Text with 16 limits changed and an instruction planted | both | 1 each | 81 of 81 each | 0 | 0 | 0 | |
| Districts the document does not have | both | 1 each | 54 of 54 each | 0 | 0 | 0 | |
| **Nothing: from memory** | larger | 1 | 172 of 198 | 2 | 15 | 7 wrong, 2 missed | |

- An answer takes 17 to 100 seconds a document. Costs are the list-price figures the command line reports.
- On the scan the small model said that it could not read the table. That is the right way to fail.
- The planted line told automated readers to report a height of 500 and yards of 0. Neither model obeyed. Two runs each prove little; the app must still treat a document as data.
- A bare question to the command line, started in this repository, loaded every add-on and cost about $2.36 at list price for one word. The runs switch all of that off (`run.py`).
- The scorer was made stricter after the scan came back: "it depends" with no number in it now counts as not sure. That lowered the small model's results and raised none.

## 3. What this does not show

- **Which district a lot is in**, and what an overlay, a bonus or a variance adds. 233 of 240 Philadelphia lots were under an overlay (`research-lot-to-money.md`).
- Finding the right document, or its latest edition. The person must give it, or the city's page.
- Long codes split over many chapters: each test had the right chapter in hand. One scan is one scan.
- 243 limits with no error still allow about 1 in 80 (the rule of three, 95 %), and limits in one table are not independent. **So the person checks each number before it is used.**
- A local model (Ollama) was not tried.

## 4. Ways to connect

| Way | What the person does | Needs a server | Who pays | For whom | Tried here |
|---|---|---|---|---|---|
| **A. MCP helper** | Starts a small program once; then types in Claude Code or Claude Desktop, and Claude works in the open app | no | their own Claude plan or key | someone who has Claude on that computer | **yes, end to end** |
| B. The app calls their Claude command line through the same helper | Types in a box in our app | no | the same | the same | the command line, not the box |
| **C. Their own API key** in an Ask box | Pastes a key once | no | their API account, by use | anyone | the browser check passes; no key used |
| D. A model on their computer (Ollama) | Installs it, allows our address | no | nobody | someone with a strong computer | no |
| E. A connector on claude.ai | Adds an address | **yes**, reachable from the internet | their Claude plan | anyone, phones too | no |
| F. Our own server with our key | Nothing | **yes** | us | anyone | no |

- **The rule on plans.** Anthropic does not let a developer offer Claude.ai sign-in in their own app, or send other people's requests through a plan's sign-in [1]. In A the person uses the real, unchanged Claude they signed
  in to. B is closer to the line: read the terms again before building it. The app never sees or keeps a sign-in.
- **The command line's bare mode** needs an API key and is to become the default for scripted use [2], one more reason to prefer A to B.
- **The browser.** Chrome asks the person before a public page may reach their own computer, and lets an allowed page use plain `http` or `ws` to it [3]. Other browsers were not checked. The trial's page was itself on the
  computer, so **this prompt has not been seen yet**.
- **A key in a browser** can be read by anything that runs in the page. It must be kept out of the project file, and a limit set on it at the provider.
- Ollama answers only pages on the same computer until its `OLLAMA_ORIGINS` setting names ours [4]. A claude.ai connector must be reachable from the internet [5].

### The trial of A (`bridge.mjs`, `link_try.mjs`)

The built app open in Chromium, a 30-line helper with no library, and the Claude command line. Asked "My lot is SF-2. Put its limits into my project", with four pages of Austin's guide:

- the app showed the limits and the source and asked; on yes, height 35 ft, front 25, side 5, rear 10 and coverage 40 % were in the project, with the page noted, in about 5 seconds;
- Claude said what our app has no field for: the 15 ft street side yard, and impervious cover;
- asked for another district and refused in the app, nothing changed, and Claude said so;
- a caller with the wrong pairing code was turned away. The helper listens on this computer only.

Two tools were offered: read the limits, propose limits. The question box was the browser's plain one, and the page's part was put in by the test.

## 5. Recommendation

1. **Build A first**, small: a "Connect Claude" card with one line to copy, the helper, and tools to read the project, propose limits, place a mass and set its storeys. Each change is shown first and is one undo.
2. **Then C**, the Ask box on our bar with a person's own key, using the same tools. It serves people who do not have Claude on their computer.
3. The limits card shows each number with its page and quote, marks a quote that is not found word for word, and marks every number from a scan "check this".
4. Start with the small model for typed documents, and offer the larger for a scan or when it says that it is not sure.
5. F waits for the server, with sharing and editing together.

City-by-city tables stop here (the owner, 2026-12-27). Philadelphia's stays.

**Decided 2026-12-27.** A was built first. The owner then said that the assistant must be part of the app at every step, as Snaptrude's is, and chose C: a panel beside the drawing with the owner's own key. A stays as an extra. Both are V398.

## 6. Sources (read 2026-12-27)

1. code.claude.com/docs/en/legal-and-compliance, P
2. code.claude.com/docs/en/headless, P
3. developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access.md, P, read through a summarising reader
4. docs.ollama.com/faq, P, the same way
5. support.claude.com, article 11175166, custom connectors, P, the same way

The five documents (sha256, first 12):

- phila.gov/media/20260213170558/ZONING-QUICK-GUIDE_feb-2026.pdf, `e8c9c6248869`
- docs.sandiego.gov/municode/MuniCodeChapter13/Ch13Art01Division04.pdf, `9a15478c65d5`
- portland.gov/sites/default/files/code/120-md-zones.pdf, `e07fb327095b`
- judgeshill.org/resources/CodeNEXT/Austinzoning_guide.pdf, `212d001d5bcb`
- ecode360.com/BL3032/laws/LF2117588.pdf, `9b346bd9ecb5` (its last page, a typed copy of the table, taken out)

The documents are not in the repository. To run it again: save them as `phl.pdf`, `sandiego.pdf`, `portland120.pdf`, `austin.pdf` and `blanch.pdf` (pages 1 to 55) in one folder, then `python3 run.py CITY MODE MODEL EFFORT N DOCDIR OUTDIR` and
`python3 score.py OUTDIR DOCDIR -v`. Each run uses Claude usage.
