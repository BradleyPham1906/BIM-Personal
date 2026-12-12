# V361 spec: Water quality volume and bioretention

Research: `docs/research/research-adaptive-layout.md` (part 4.4) and `docs/research/research-adaptive-layout/landscape-automation.md`; the independent check in `docs/research/research-adaptive-layout/independent-check.md`. The owner's decisions: as the research recommends (part 11 of the note; the owner, 2026-12-12: "as recommended, then write the work orders."; overrule any here). Implementation target: local `main`. Written by Claude, 2026-12-12.

## 1. The decisions this spec follows

- New York State's Stormwater Management Design Manual by edition: 2015 (k 0.5 ft/day, tf 2 days) and 2024-07-31 (k 1 ft/day, hf at most 0.5 ft, P at least 1.0 in): an edition change that halves the bioretention area, kept as data.
- The calculator is an app tool in the registry (V353), fed from the site's areas and impervious share (decision 12).
- Maryland's 2025 draft (runoff depths in place of Rv) recorded, not used.

## 2. What it does for the user

Site, Stormwater: the water quality volume for a drainage area and the bioretention filter area it needs, by the chosen edition, beside V247's runoff.

## 3. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/site-tools/bioretention.js` | new, after `js/engine/site-tools/site-paths.js` in `src/index.html` (header done) | 2 pure functions and the table BIM_NYS_BIO (part 5) | Cline, WO-01 to WO-02 |
| `docs/work-orders/v361/v361.test.mjs` | new | their tests | Claude (done) |
| the app's own files | changed | wiring, the interface, saving and undo | Claude, C-03, C-04 |

## 4. Units

US units, as the manual writes them: P in inches, A in acres, WQv in acre-feet and cubic feet, depths in feet, areas in square feet.

## 5. Functions, `src/js/engine/site-tools/bioretention.js`

ES5. Every function is pure: it never changes what it is given and uses no name from another file. A later function may use an earlier one of this file, as its task says.

- **WO-01 `bimWqv(P, I, A, minP)`**: {error: 'bad input'} unless P >= 0, 0 <= I <= 100 and A >= 0. p = max(P, minP) when minP is finite, else P; Rv = 0.05 + 0.009 I; acreFeet = p Rv A / 12. Returns {P: p, Rv, acreFeet, cubicFeet: acreFeet times 43560}. Example: (1.2, 60, 2.5) gives Rv 0.59, 0.1475 acre-feet.
- **WO-02 `bimBioArea(wqvCf, df, hf, edition)`**: with BIM_NYS_BIO just above it ({'2015': {k: 0.5, tf: 2, minP: 0}, '2024': {k: 1, tf: 2, minP: 1.0, hfMax: 0.5}}): {error: 'unknown edition'} when the edition is not in it; {error: 'bad input'} unless wqvCf >= 0, df > 0, hf >= 0; {error: 'hf above ' + hfMax + ' ft in this edition'} when the edition has hfMax and hf exceeds it by more than 1e-12. Returns {area: wqvCf df / (k (hf + df) tf), k, tf}.

## 6. Order of the work

WO-01 to WO-02 in order. Then Claude: **C-03** the calculator as a tool, its inputs from the site (drainage area, impervious share from surfaces, P typed with the manual's figure named), the edition chosen in the registry, results beside V247; the test to tests/unit/; npm run modules; **C-04** the records.

## 7. Not in this phase

Other states' manuals; sand filters beyond the table's values; hydrographs; the 50 % ponding rule's geometry.
