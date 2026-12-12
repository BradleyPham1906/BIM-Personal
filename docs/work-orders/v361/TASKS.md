# V361 work orders: Water quality volume and bioretention

Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/site-tools/bioretention.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `docs/work-orders/v361/v361.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v361/v361.test.mjs
    node --check src/js/engine/site-tools/bioretention.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [ ] WO-01 [Cline] `bimWqv(P, I, A, minP)`

- **It must:** SPEC 5 WO-01: {error: 'bad input'} unless P >= 0, 0 <= I <= 100 and A >= 0. p = max(P, minP) when minP is finite, else P; Rv = 0.05 + 0.009 I; acreFeet = p Rv A / 12. Returns {P: p, Rv, acreFeet, cubicFeet: acreFeet times 43560}. Example: (1.2, 60, 2.5) gives Rv 0.59, 0.1475 acre-feet.
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/bioretention.js`, `docs/work-orders/v361/v361.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v361/v361.test.mjs`. **Score:** 0.

---

## [ ] WO-02 [Cline] `bimBioArea(wqvCf, df, hf, edition)`

- **It must:** SPEC 5 WO-02: with BIM_NYS_BIO just above it ({'2015': {k: 0.5, tf: 2, minP: 0}, '2024': {k: 1, tf: 2, minP: 1.0, hfMax: 0.5}}): {error: 'unknown edition'} when the edition is not in it; {error: 'bad input'} unless wqvCf >= 0, df > 0, hf >= 0; {error: 'hf above ' + hfMax + ' ft in this edition'} when the edition has hfMax and hf exceeds it by more than 1e-12. Returns {area: wqvCf df / (k (hf + df) tf), k, tf}.
- **May use:** BIM_NYS_BIO (this task).
- **Files:** `src/js/engine/site-tools/bioretention.js`, `docs/work-orders/v361/v361.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v361/v361.test.mjs`. **Score:** 0.

---

## [ ] C-03 [Claude] The wiring

The calculator in the Site panel. The test to tests/unit/; npm run modules; the browser check.

---

## [ ] C-04 [Claude] The records

PIPELINE row 361, the engineering log, Notion.
