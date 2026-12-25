# V375 for ChatGPT: start here

You build the whole phase "from the lot to the money" from the orders in this folder. Claude wrote the orders and the tests and proved them against
a throwaway build: part A alone, then B on it, then C, with every test passing at each step. That build is not in the repository; the code is yours to write.

## The prompt (the owner pastes this)

First merge the pull request that these orders came in: ChatGPT starts from `main`. In Codex, put `npm ci` in the environment's setup script.

**ChatGPT or Codex with this repository connected.** One part at a time; put B, then C, in place of A once the part before is merged:

```text
Work in the repository BradleyPham1906/BIM-Personal. Read docs/work-orders/v375/START.md first and follow it exactly.
Build part A of docs/work-orders/v375/TASKS.md: every task marked [ChatGPT] in that part, in order, from A-0 to A-9.
Do not ask me to choose between options: the spec decides. Do not change any test. Finish with one pull request for the part, and tell me what passed, what you could not run, and anything you had to decide yourself.
```

**ChatGPT with no repository access.** Attach `START.md`, `SPEC.md`, `TASKS.md`, the part's test file and the source files that the task names, and ask for one task at a time ("Do WO-01. Give me the whole function and say which file it goes in."). A person or a coding tool then puts the
code in and runs the test. The connected way is much safer: the wiring tasks need the real files around them.

## Read, in this order

1. This file. 2. `SPEC.md` here, all of it. 3. Your part of `TASKS.md`. 4. The test file of your part, in `tests/`. 5. Only the source files your task names; find anything else with `grep -rn 'name' src/`.

`CLAUDE.md` at the root holds the project's rules; the ones you need are below. Do not read the whole code base, `canvas_v10.html` or `docs/dev/canvas_v10_STATUS.md`.

## Rules

- **ES5 in `src/`**: `var` and `function`. No `let`, `const`, arrow functions, template strings, classes, spread, `async`, default parameters, `Object.assign`, `includes`, `find`. Promises and `fetch` are used through the helpers that are there. The tests are modern JavaScript; the app is not.
- **Never edit by hand**: `canvas_v10.html` (the build writes it), the `import` and `export` lines of `src/js/engine/` (`npm run modules` writes them), `tests/unit/helpers/engine-symbols.json` (the same), `docs/*.html` (`tools/build_docs.py`).
- **Never change**: a test, `SPEC.md`, a file in `files/` or `tests/` of this folder, `tools/`, `runtime/`, `vendor/`, `.github/`. In `TASKS.md` only tick the box of a task that is done.
  If a test looks wrong, stop at that task, say why in the pull request, and go on with the tasks that do not depend on it.
- **A failed service is not a crash**: every failure is warned with `console.warn('[BIM] ...', e)` and said on the card or in a toast. Escape every text that comes from a service, a file or a person with `bimEsc` before it goes into HTML.
- **One step of Undo for one thing the user did.** Changing the zoning record goes through `bimZnEdit(fn)`; other changes through `pushUndo()` before and `saveSoon()` after.
- No new library, no new outside address but the one the spec names, no key, no emoji, no "coming soon". Free text in the app is plain English, short, as in the spec: use its words exactly, the tests look for them.
- No price, rent or cap rate is ever built in or suggested. The guide's text is not copied into the app: numbers and our own sentences only.
- Mark new code in an old file with a short comment, `/* __acad3dV375: why */`. A file you create starts with a comment of two or three lines that says what it is for. Keep new files under 400 lines.
- Small, targeted changes. Do not reformat, rename or tidy anything else.

## Commands

Node 22 and Python 3 are needed.

```bash
npm ci
```

Once, in a fresh checkout: it fetches TypeScript, which `npm run modules` and `npm run check` read the code with. Without internet, set it up in the environment's setup step, where there is some. The unit tests and the build need nothing.

```bash
npm run modules
```

After adding a file, a function used in another file, or a test: it rewrites the import and export lines and the unit tests' list of names. A new file must be in `src/index.html` first.

```bash
node --test --test-name-pattern="WO-01" tests/unit/lot-rules.test.mjs
```

One task's tests, by its number.

```bash
python3 tools/build_app.py
```

Joins `src/` into `canvas_v10.html`. Commit the result with the change.

```bash
npm run -s check && npm test
```

Before each pull request; CI runs the same two. The unit tests were 1228 before this phase, and are 1266 after part A, 1285 after B, 1307 after C, with none failing. If main has gained tests since, the difference is what counts: 38, 19 and 22 more.

```bash
node tests/e2e/bim_phase375_lot_to_money_check.mjs lot
```

The browser check, one part at a time (`lot`, `mass`, `money`, `phone`), when Playwright and Chromium are there. It needs no internet: the City's answers for eight real lots are recorded in the repository. It prints "Playwright is not installed" when it cannot run. Then **say in the
pull request that it was not run**; Claude or the owner runs it before the merge. Do not install another browser, and do not write "passes" for what you did not run.

If Node runs out of memory in a test of your own, the stand-in page is being searched: set `document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];` after `loadEngine()`, as the three test files do.

## How to work

- One branch and one pull request for each part: `v375-a`, `v375-b`, `v375-c`, each from the newest `main` after the part before is merged. Titles: "V375 part A: the lot's rules", "V375 part B: the first mass", "V375 part C: the money, and the phase closed". Do not merge; the owner does.
- One task at a time, in the order of `TASKS.md`. See its tests fail, write the code, see them pass, tick it, commit ("V375 WO-01: a district's limits for a lot").
- A task's budget is a guide. Twice over it: look for a simpler way.
- **Two failed attempts at the same test: stop.** Leave the task open, write down what you tried and the exact failure, and go on only with what does not depend on it.
- A pull request says: the tasks done; the commands run with their last lines; what was not run; what you decided that the orders did not say; anything found outside the task, not fixed.
- `tools/gate.py` and the queue for Cline are not for this work.

## What is decided, and what is not

The spec rests on Claude's recommendations D1 to D8 (`docs/research/research-lot-to-money.md`, part 5). The owner chose who builds: you (D8). D1 to D7 were not answered one by one; the orders take them as recommended. If the owner says otherwise about one, the owner's word wins; tell them which task changes.
