# V375 work orders: from the lot to the money

Spec: `SPEC.md` in this folder (part 4 has every function in full). Research: `docs/research/research-lot-to-money.md`.
**Waiting for the owner's answers to D1 to D8.** Written as D8 recommends, for Claude; if the owner wants Cline to build, WO-01 to WO-08 are ready to be marked `[Cline]` and the phase goes on the queue.
`[ ]` open, `[x]` done (its tests pass). The parts A to C are done in order, each its own pull request.

The tests are in `v375.test.mjs`. They were proven against a reference implementation, not kept: all 28 pass with it, none without.

    node --test --test-name-pattern="WO-01" docs/work-orders/v375/v375.test.mjs

ES5 only. Each function goes into the file named, and changes nothing it is given.

---

## [ ] WO-01 [Claude] `bimZdLimits(T, code, lot)`

- **It must:** give a district's limits for this lot. SPEC 4 WO-01 in full.
- **File:** `src/js/engine/map/zoning-districts.js`
- **Distinguishing case:** a depth of exactly 45 ft is shallow in one district and not in the other. Asserted.
- **Done when:** the cases named `WO-01 ...` pass.

## [ ] WO-02 [Claude] `bimZdHomes(rule, area, height)`

- **It must:** say how many homes the lot may have. SPEC 4 WO-02 in full.
- **File:** `src/js/engine/map/zoning-districts.js`
- **Distinguishing case:** 1,920 sq ft in RM-1 is 5: the parts are added before rounding down. Asserted.
- **Done when:** the cases named `WO-02 ...` pass.

## [ ] WO-03 [Claude] `bimLfOpen(ring, others, reach)`

- **It must:** tell the sides with a street from those with a neighbour. SPEC 4 WO-03 in full.
- **File:** `src/js/engine/map/zoning-districts.js`
- **Distinguishing case:** a lot across a 1.2 m alley closes a side; the ring may run either way. Asserted.
- **Done when:** the cases named `WO-03 ...` pass.

## [ ] WO-04 [Claude] `bimLfFront(ring, open)`

- **It must:** choose the front, and know a corner lot. SPEC 4 WO-04 in full.
- **File:** `src/js/engine/map/zoning-districts.js`
- **Distinguishing case:** two streets that face each other are not a corner; a cut corner of 2 m is not a front. Asserted.
- **Done when:** the cases named `WO-04 ...` pass.

## [ ] C-10 [Claude] Part A: the lot's rules

- **What:** SPEC 6 C-10.
- **Files:** the table of SPEC 5 in a data file that the registry reads; `map/site-lots-run.js`, `site-analysis/zoning-envelope.js`, `ui/path-bar.js`, `history/options.js`
- **Done when:** SPEC 6, points 1, 3, 4 and 5 (zoning). Every table page of the guide not yet looked at by eye (pages 10, 12, 22 to 38) is, before its row goes in.

---

## [ ] WO-05 [Claude] `bimFmFirst(q)`

- **It must:** say the storeys and the floor that use what is allowed. SPEC 4 WO-05 in full.
- **File:** `src/js/engine/site-tools/first-mass.js`
- **Distinguishing case:** a ratio met exactly by four storeys is not five. Asserted.
- **Done when:** the cases named `WO-05 ...` pass.

## [ ] C-11 [Claude] Part B: the first mass

- **What:** SPEC 6 C-11.
- **Files:** `site-tools/mass-numbers-run.js`
- **Done when:** SPEC 6, point 2. V371's own check still passes, or its first line is changed for a reason written here.

---

## [ ] WO-06 [Claude] `bimDlCosts(items, Q)`

- **It must:** price the design by its own measures. SPEC 4 WO-06 in full.
- **File:** `src/js/engine/bim/deal.js`
- **Distinguishing case:** a missing price is never 0; a share does not count itself. Asserted.
- **Done when:** the cases named `WO-06 ...` pass.

## [ ] WO-07 [Claude] `bimDlDeal(W)`

- **It must:** work out the yield, or say what it needs. SPEC 4 WO-07 in full.
- **File:** `src/js/engine/bim/deal.js`
- **Distinguishing case:** no yield while a cost is missing. Asserted.
- **Done when:** the cases named `WO-07 ...` pass.

## [ ] WO-08 [Claude] `bimDlRate(rate, basis, from, to)`

- **It must:** turn a price a square foot into one a square metre. SPEC 4 WO-08 in full.
- **File:** `src/js/engine/bim/deal.js`
- **Distinguishing case:** a price a home does not change. Asserted.
- **Done when:** the cases named `WO-08 ...` pass.

## [ ] C-12 [Claude] Part C: the money

- **What:** SPEC 6 C-12.
- **Files:** `bim/proforma-panel.js`, `bim/deal-card.js`, `ui/path-bar.js`, `sheets/design-options.js`
- **Done when:** SPEC 6, points 5 (pro forma), 6 and 7.

---

## [ ] C-13 [Claude] Close the phase

- The guide (Site, and a page part for the yield), the changelog, the engineering log, `PIPELINE.md`, the module map, `QUEUE.md`, Notion. The tests move to `tests/unit/lot-to-money.test.mjs`, and `v375.test.mjs` goes.
