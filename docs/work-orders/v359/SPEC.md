# V359 spec: Parking-lot landscape

Research: `docs/research/research-adaptive-layout.md` (part 4.4) and `docs/research/research-adaptive-layout/landscape-automation.md`; the independent check in `docs/research/research-adaptive-layout/independent-check.md`. The owner's decisions: as the research recommends (part 11 of the note; the owner, 2026-12-12: "as recommended, then write the work orders."; overrule any here). Implementation target: local `main`. Written by Claude, 2026-12-12.

## 1. The decisions this spec follows

- Ordinances as registry editions by place, first NYC ZR 37-922 (one tree per 8 spaces, a half or more counting as one; islands at both ends of a row of 5 or more, at most 15 spaces between) and Henderson County NC 42-171 (one per 5, no stated rounding: up by default); the owner's own jurisdictions added when named (decision 11).
- The check and the island solver are app tools in the registry (V353), applied to CivilCraft's lot layout (decision 12).
- Stall geometry by angle from L sin a + W cos a and W / sin a; tested against a table built from it, not claimed to reproduce a city's table exactly (the independent check).

## 2. What it does for the user

Site, Parking: for a lot (CivilCraft's or drawn), the trees the chosen ordinance requires, the islands it forces, and the islands added until the trees fit, each change shown.

## 3. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/site-tools/parking-landscape.js` | new, after `js/engine/site-tools/massing.js` in `src/index.html` (header done) | 5 pure functions (part 5) | Cline, WO-01 to WO-05 |
| `docs/work-orders/v359/v359.test.mjs` | new | their tests | Claude (done) |
| the app's own files | changed | wiring, the interface, saving and undo | Claude, C-06, C-07 |

## 4. Units

Feet for the stall geometry (as the ordinances write it); stall positions along a row.

## 5. Functions, `src/js/engine/site-tools/parking-landscape.js`

ES5. Every function is pure: it never changes what it is given and uses no name from another file. A later function may use an earlier one of this file, as its task says.

- **WO-01 `bimStallDepth(L, W, deg)`**: the stall's depth across the aisle: NaN unless L and W are positive and 0 < deg <= 90; L at exactly 90; else L sin a + W cos a (a in radians from deg). Example: (19, 9, 45) gives 19.80.
- **WO-02 `bimStallAlongAisle(W, deg)`**: the stall's width along the aisle: NaN unless W is positive and 0 < deg <= 90; W at 90; else W / sin a. Example: (9, 45) gives 12.73.
- **WO-03 `bimTreesRequired(spaces, rule)`**: NaN unless spaces >= 0 and rule.perSpaces is positive; 0 when rule.minSpaces is finite and spaces is below it; r = spaces / perSpaces; rule.round 'half-up': floor(r + 0.5); 'down': floor(r); otherwise up: 0 when r <= 0, else ceil(r - 1e-9) (never -0). Example: 84 spaces at one per 8, half-up, gives 11.
- **WO-04 `bimRowIslands(positions, maxRun, minRow)`**: the islands of one row of stall positions: {error: 'bad input'} unless positions >= 0. When positions >= minRow, islands at 0 and positions - 1 (only 0 when there is one position); then walking k from 1 (or 0 without end islands) up to but not including positions - 1 (or positions): when the run so far equals maxRun, k becomes an island and the run restarts at 0, else the run grows by 1. Returns {stalls: positions - islands, islands: sorted}. Example: (24, 15, 7) gives {stalls: 21, islands: [0, 16, 23]}.
- **WO-05 `bimIslandSolve(rows, rule, treesPerIsland)`**: rows [{positions, islands}] (copied; not changed); treesPerIsland 1 unless positive. Repeat: stalls = positions minus islands over all rows, need = bimTreesRequired(stalls, rule); when islands times treesPerIsland >= need, return {stalls, islands, trees: need, added}. Else find the longest run of stall positions between islands (or a row's ends) over all rows, the first found on ties (rows in order, runs left to right); none longer than 0: {error: 'no stall left to make an island'}; put an island at the run's start + floor((length - 1) / 2) and count it in added. Example: NYC on four rows of 40 positions adds 2 islands (142 stalls, 18 trees).

## 6. Order of the work

WO-01 to WO-05 in order. Then Claude: **C-06** the ordinance records (NYC 37-922 and 37-921 with its 18-space or 6,000 sq ft threshold, Henderson County 42-171 to 174) in the registry with their editions; the check and the solver registered as tools (V353) and run on CivilCraft's lot layout read through the Civil mode's exchange; the findings and added islands drawn; the test to tests/unit/; npm run modules; **C-07** the records.

## 7. Not in this phase

Perimeter strips and shrubs (37-921) beyond the threshold check; tree species and spacing inside islands; the coverage radius (Henderson's 60 ft) beyond a later task; parking layout itself (CivilCraft's).
