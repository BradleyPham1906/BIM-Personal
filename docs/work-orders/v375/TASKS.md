# V375 work orders for ChatGPT: from the lot to the money

Read `START.md`, then `SPEC.md`, then your part here. `[ ]` open, `[x]` done (its tests pass). Three parts, in order, each its own pull request.
Paths without a folder are under `src/js/engine/`. Names and code in quotes are today's; if one is not there, search for the name and make the same change. `T`, `P` and so on are as in SPEC part 4.
To run a task's tests, put its number in: `node --test --test-name-pattern="WO-01" tests/unit/lot-rules.test.mjs`.

---

# Part A: the lot's rules

Branch `v375-a`. Tests: `lot-rules.test.mjs`, 38.

## [x] A-0 [ChatGPT] Put the given files in place

- Copy `docs/work-orders/v375/files/zoning-table.js` to `src/js/engine/map/zoning-table.js`, and `docs/work-orders/v375/tests/lot-rules.test.mjs` to `tests/unit/lot-rules.test.mjs`. Do not change either.
- Append `docs/work-orders/v375/files/part-a.css` to the end of `src/css/shell/path-bar.css`.
- Create `map/zoning-districts.js` and `map/site-lots-rules.js`, each with its opening comment only.
- In `src/index.html` add three lines: `map/zoning-table.js` just before `standards/registry.js` (the registry reads it as it loads); `map/zoning-districts.js` just after `map/site-lots.js`; `map/site-lots-rules.js` just after `map/site-lots-run.js`.
- `npm run modules`. **Done when** `python3 tools/build_app.py` builds and `npm test` fails only in `lot-rules.test.mjs`: 35 of its 38, the other three being true already. A function not written yet reads as undefined there; that is meant.

## [x] WO-01 [ChatGPT] `bimZdLimits(T, code, lot)`

- **It must:** give a district's limits for this lot. SPEC 4 WO-01 in full.
- **File:** `map/zoning-districts.js`. **Budget:** 15 lines.
- **Distinguishing case:** a depth of exactly 45 ft is shallow in one district (`upto`) and not in the other (`under`). A district named `toString` is not a district.
- **Do not** return the table's own `say` list: a copy.

## [x] WO-02 [ChatGPT] `bimZdHomes(rule, area, height)`

- **It must:** say how many homes the lot may have. SPEC 4 WO-02 in full.
- **File:** `map/zoning-districts.js`. **Budget:** 12 lines.
- **Distinguishing case:** 1,920 sq ft in RM-1 is 5: the parts are added before rounding down. An area worked back from square metres may fall a hair short of a whole number: allow 1e-6.

## [x] WO-03 [ChatGPT] `bimLfOpen(ring, others, reach)`

- **It must:** tell the sides with a street from those with a neighbour. SPEC 4 WO-03 in full. Try the way out at a tenth, a quarter, a half, three quarters and all of `reach`, so that a thin sliver of a lot is met.
- **File:** `map/zoning-districts.js`. **Budget:** 22 lines.
- **Distinguishing case:** a lot across a 1.2 m alley closes a side; the ring may run either way.

## [x] WO-04 [ChatGPT] `bimLfFront(ring, open, chosen)`

- **It must:** choose the front, all its pieces, and know a corner lot. SPEC 4 WO-04 in full.
- **File:** `map/zoning-districts.js`. **Budget:** 22 lines.
- **Distinguishing case:** a street edge recorded as pieces of 2, 1 and 2 m, across the ring's start, is one front of 5 m. A real lot (RM-1 in the recording) has no street side of 3 m in one piece. Two streets that face each other are not a corner.
- **Do not** drop short sides before joining them.

## [x] WO-05 [ChatGPT] `bimLfDepth(ring, i)`

- **It must:** give how deep the lot is, square to a side. SPEC 4 WO-05. **File:** `map/zoning-districts.js`. **Budget:** 7 lines.
- **Distinguishing case:** a ring that runs the other way has the same depth.

## [x] WO-06 [ChatGPT] `bimZdOverlays(rows)`

- **It must:** list the overlays a service answered with. SPEC 4 WO-06 in full. **File:** `map/zoning-districts.js`. **Budget:** 14 lines.
- **Distinguishing case:** a `javascript:` or `http:` address is not a link. "Design District" is not about signs.

## [ ] T-02 [ChatGPT] The table in the standards registry

- **File:** `standards/registry.js`. Add this topic just before the comment that begins `/* ---- __acad3dV202c: the vertical datums`:

```js
    /* ---- __acad3dV375: a city's base zoning districts (map/zoning-table.js) ---- */
    {id:'zone.phl',title:'Philadelphia: base zoning districts',pub:'Philadelphia City Planning Commission',kind:'data',area:'Site context',use:'Use this lot: the height, ratio, coverage, yards and homes of the lot\'s district, before overlays and bonuses',anywhere:true,
      eds:[{id:'zone.phl.2026-02',name:'Zoning Code Base Districts Quick Guide, February 2026',pub:'2026-02',st:'current',where:'Philadelphia; the guide is a summary, the code decides',adopt:[{at:'*'}],
        src:{t:'City of Philadelphia, Zoning Code Base Districts Quick Guide, February 2026',w:'tables 14-701-1 to 14-701-4, pages 6 to 44, each looked at by eye (research-lot-to-money.md)',u:'https://www.phila.gov/media/20260213170558/ZONING-QUICK-GUIDE_feb-2026.pdf',lv:'P',read:'2026-12-25'},
        v:[{n:'districts',t:1,say:'each district\'s height, ratio, coverage, yards and homes, in feet and per cent',v:BIM_ZD_PHL}]}]},
```

- The app reads it with `bimStd('zone.phl','districts')`.

## [ ] T-03 [ChatGPT] Homes are a limit

- `site-analysis/zoning-envelope.js`: `homes:null` in `BIM_ZN_DEF` after `cover:null`; `homes:['int',1,100000]` in `BIM_ZN_FIELDS` after `cover:['num',1,100]`; `bimZnInput('homes','Homes limit')` after `bimZnInput('cover','Coverage limit (%)')`. Nothing else in that file.
- `sheets/design-views.js`, `bimDvFacts`: `F.unitsMax=z.homes>0?z.homes:null;` beside `F.coverMax`.
- `ui/path-steps.js`, `BIM_PA_NUMS`: the row `['units','Homes','']` becomes `['units','Homes','unitsMax']`. `history/options.js`, `bimOpRows`: `['units','Homes','','']` becomes `['units','Homes','','unitsMax']`.
- `ui/path-bar.js` (`bimPbFacts`) and `sheets/design-options.js` (`bimOcFacts`): pass `unitsMax:d.unitsMax` on after `units:d.units`.
- **Distinguishing case:** 5 homes where 4 are allowed is over; 4 is not. A project without the field opens as it was.

## [ ] T-04 [ChatGPT] Using a lot fills in its limits

New functions in `map/site-lots-rules.js`, called by `map/site-lots-run.js`. They read and write the lots' state `A3D_SLT`, which gets two new fields, `own` and `over`, null at first, on a new search (`bimSltGet`) and on closing (`bimSltClose`).

- The Philadelphia service in `BIM_SL_SERVICES` gets `table:'zone.phl'`, `guide:'Zoning Quick Guide, February 2026'` and `over:'https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Zoning_Overlays/FeatureServer/0'`. No other service changes.
- `bimSltNear(l)`: the outlines (`bimSltOuter`) of the other lots of `A3D_SLT.lots`, without one that holds this lot's own middle (`bimMbSeed` gives a point inside a ring, `bimPointInPoly(p,ring)` tests it): that is the same ground recorded twice. When `l` is the lot in use (`A3D_SLT.own.lot`): `own.near`.
- `bimSltRules(L, ring, area, near, front)`: `L` is what `bimSlLimits` gave. Without a table for the service, or without a ring: `L` as it is. Else `bimLfFront` on `bimLfOpen(ring, near, 2.5)` with `front`; not sure when no front was chosen and a corner of the ring is within 2.5 m of the edge of the square that was asked for (`BIM_SL_HALF` from the middle, on either axis).
  Set `L.frontLeg`, `L.run`, `L.corner`, `L.sure`. Then `bimZdLimits` for the depth from that front; a district not in the table: `L`. Else `L.base=true`, `L.missing=[]`, `L.say`; `far` and `maxH` only where null; `maxStoreys`, `cover`, `front`, `side`, `rear`; `L.homes` by `bimZdHomes` with the lot's area and no height (the lower figure).
- `bimSltLimits(l, front)`: its last line becomes `return bimSltRules(bimSlLimits(...as now...), bimSltOuter(l), bimSltSize(l), bimSltNear(l), front);`
- `bimSltFace(z, L)`: `z.frontLeg=L.frontLeg`; `z.legRoles=[]`, or, when the front has several pieces, `'front'` at each of the others and `''` at the numbers between.
- `bimSltUse`: work out `near` with `L`, while the lots are still there. Where another lot's district, ratio and height are cleared today, also clear `maxStoreys`, `cover`, `homes` (null) and `front`, `side`, `rear` (0).
  In the same edit, when `L.base`: fill `maxStoreys`, `cover`, `homes` where null and `front`, `side`, `rear` where 0; count each as a change (`any`), as the lines above do. When `L.frontLeg` is a number and `z.legRoles` is empty: `bimSltFace(z, L)`. After it: `S.own={lot:l,near:near}` before `S.lots=[]`.
- `bimSltSource(L)`: name a service's own fields only when it has them (`l.far`, `l.maxH`), and end with `; ` and the guide when `L.base`. It then reads `Philadelphia parcels (City of Philadelphia (OpenDataPhilly)), long_code, 2026-12-25; Zoning Quick Guide, February 2026`.
- **Distinguishing case:** a ratio left from the last lot must not stay on a lot whose district has none; a coverage the user typed must stay. One step of Undo takes back the lot and all its limits.
- **Do not** apply anything in New York or the Netherlands: they have no table.

## [ ] T-05 [ChatGPT] The overlays

- `bimSltOver(l)` in `map/site-lots-rules.js`, called at the end of `bimSltUse`, after `st` is `'used'` and before the card is drawn. One request, through `bimSltAsk`, at a point inside the lot (`bimMbSeed`, then `bimModelToGeo(x, z, bimMapOrigin())` gives `[lon, lat]`):
  `<over>/query?where=1%3D1&geometry=<lon,lat to 7 decimals, encoded>&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=<overlay_name,code_section,code_section_link, encoded>&returnGeometry=false&f=json`
- `A3D_SLT.over` is `{st:'busy', list:[], why:''}`, then `{st:'ok', list:bimZdOverlays(the features' attributes), why:''}` or `{st:'err', list:[], why:bimCtxErr(bimMapHost(over), e)}`; an answer without a list of features is an error (`throw {bad:true}`). Then `bimSltDraw()`.
  An answer that comes when another search has begun (`A3D_SLT.seq` changed) or the card is closed is dropped. A service without `over`: nothing is asked.
- `bimSltOverHtml()`:
  - busy: `Looking for overlays ...`; error: `The overlays could not be read: <why>. They may change these limits.`; none: `No overlay was found here.`
  - else `Overlays here may change these limits:` and a list, each a link `<a href="..." target="_blank" rel="noopener noreferrer">name</a>` (attributes in that order; no link: the name alone) and `<span>` with the section; then the minor ones in one line, `About uses or signs: ` and their names, joined by `; `.
- **Distinguishing case:** with the overlay service off, the limits are all there. Everything from the service is escaped.

## [ ] T-06 [ChatGPT] The words on the lot's card

- `bimSltFound(L)`, in `map/site-lots-run.js`, goes on after the height: `<n> storeys`, `coverage <n> %`, `1 home` or `<n> homes`, `front yard <length>`, `side yard <length>`, `rear yard <length>` (`bimFmtLen`), each only when there is one. It may be called with an `L` that has none of the new fields.
- `bimSltHtml`, before a lot is used: `Zoning: ` becomes `Zoning, before overlays: ` when `L.base`. In use: `Filled in from <service> and the City's <guide>, for the base district, before overlays: <found>.` when `L.base`, and then the fields for a missing district, ratio and height are not shown: what the district does not have is not missing.
  After that paragraph, and before the fields: `bimSltFrontHtml()+bimSltSayHtml(S.lim)+bimSltOverHtml()`.
- `bimSltFrontHtml()`: `Front: the thick side, <length of the whole run>, a corner lot (not sure). Press another side on the plan to change it.`, with `, a corner lot` and ` (not sure)` only when so. The lengths come from `bimZnLegs(P, bimZn().frontLeg, []).legs[i].len`. No limits or no property line: `''`.
- `bimSltSayHtml(L)`: a `<ul>` with `BIM_ZD_SAY[k]` for each remark; none: `''`.
- Drawing the card anew must not scroll it: in `bimSltDraw` the focus is given with `focus({preventScroll:true})`; at the end of `bimSltUse` the card (`#a3d-lots`) is scrolled to its top.

## [ ] T-07 [ChatGPT] The front on the plan

- `bimSltDrawFront(ctx, V, W, H, y)`: a line of 6 px, `#1f7ae0`, round ends, along every side of `A3D_SLT.lim.run`, from `toScreen([l.a[0], y, l.a[1]], V, W, H)` to `l.b`. Only for the property line that was just drawn (`bimZnProperty().id===A3D_SLT.id`). `drawSiteLots` calls it when `st` is `'used'`, after its test for a sheet or a plot and before its test `bimSltOn()`.
- `bimSltPressSide(sx, sy)`: the side nearest the press, within 14 px (`bimPointSegDist(px,py,ax,ay,bx,by)`, `cvW()`, `cvH()`, `camVecs(A3D.cam)`, ground `bimShadowGround()`); when it is not in the front run already, `bimSltFront(i)`. True only when it changed the front. `bimSltPress` returns it when `st` is `'used'`, before its other tests: a press elsewhere is not eaten.
- `bimSltFront(i)`: the limits for that front (`bimSltLimits(own.lot, i)`), and in one `bimZnEdit`: `bimSltFace`, and each of `far`, `maxH`, `maxStoreys`, `cover`, `homes`, `front`, `side`, `rear` that still is what the last limits filled in (a yard of null was filled in as 0) takes the new value. Then `A3D_SLT.lim`, the card and the plan again. True; without a lot in use, false.
- **Distinguishing case:** coverage typed by hand after the lot was used stays when the front changes; the rear yard follows.

## [ ] A-9 [ChatGPT] Close part A

- `git apply docs/work-orders/v375/files/old-checks-a.patch`: the older browser checks of the lot and the path say "limits missing" where they are now known, and are set to metres. Copy `docs/work-orders/v375/tests/bim_phase375_lot_to_money_check.mjs` to `tests/e2e/`.
- `npm run modules`, the build, `npm run -s check && npm test` (1266 pass), and, where a browser is there, `node tests/e2e/bim_phase375_lot_to_money_check.mjs lot`, `node tests/e2e/bim_phase370_site_check.mjs desktop` and `phone`, `node tests/e2e/bim_phase368_path_check.mjs desktop`.
- Tick the tasks; the pull request, as `START.md` says.

---

# Part B: the first mass

Branch `v375-b`, from `main` with part A in it. Tests: `first-mass.test.mjs`, 19.

## [ ] B-0 [ChatGPT] Put the given file in place

- Copy `docs/work-orders/v375/tests/first-mass.test.mjs` to `tests/unit/`. Create `site-tools/first-mass.js` with its opening comment; its line in `src/index.html` goes just after `site-tools/mass-numbers.js`. `npm run modules`.

## [ ] WO-07 [ChatGPT] `bimFmFirst(q)`

- **It must:** say the storeys and the floor that use what is allowed. SPEC 4 WO-07 in full. **File:** `site-tools/first-mass.js`. **Budget:** 15 lines.
- **Distinguishing case:** a ratio met exactly by four storeys is not five: allow 1e-6 in each rounding.

## [ ] WO-08 [ChatGPT] `bimFmCut(ring, p, n, area)`

- **It must:** give the part of a convex ring nearest its front, with an area. SPEC 4 WO-08 in full. Halving the depth 60 times is exact enough. **File:** `site-tools/first-mass.js`. **Budget:** 24 lines.
- **Distinguishing case:** a slanted lot; the area of the whole lot or more gives the whole lot, not null.

## [ ] T-10 [ChatGPT] Draw a mass

- **File:** `site-tools/mass-numbers-run.js`. In `bimMnNewPlan` the branch for an empty lot (`if(C&&C.ok&&!bimMnList().length&&!F.gfa)`) becomes: with a property line, no mass and no GFA, `bimMnFirst(P, z, C, ftf, g)`; when it gives something, return it with `u`, `ftf` and `y` as the other returns have, and `by`. Everything after that branch stays.
- `bimMnFirst(P, z, C, ftf, g)` -> `{ring, n, by}`, or null:
  - `bimZnCalc` (`C`) needs a height. When it is not `ok`, the yards are still known: with `G=bimZnLegs(P,z.frontLeg,z.legRoles)`, `{legs:G, zoning:z, rules:bimZnRules(z), convex:bimZnConvex(G.ring), split:null}` serves `bimZnPlate` in its place, and there is no top.
  - The plate depends on the height, the storeys on the plate: begin with one storey, take `bimZnPlate(L, height of n storeys but at most C.hTop, -1)` (its corners are `.p`), ask `bimFmFirst` with its area, the lot, `z.far`, `z.cover`, the top or null, `z.maxStoreys`, `ftf`, `g` and `BIM_MN_MAX`; go again with its storeys until they stay the same, four times at most.
  - The ring: `bimFmCut(plate, front.a, front.n, foot)`, `front` being `G.legs[G.front]` (`.a` its first corner, `.n` its inward normal), when the lot is convex; else `bimMassShrink(plate, its area, foot)`. A floor under 1 m2: null.
  - No height and no ratio known: on a lot over 1,000 m2 null, so today's square of 20 m follows; else four storeys on 60 % of the lot, at most the plate, `by` `''`.
- `bimMnNew`: once the mass is drawn, when `p.by` is set, a toast: `<n> storeys: <BIM_MN_BY[by]> stops it there` (`1 storey`), with the words Fill uses.
- **Distinguishing case:** 7 storeys at a ratio of 3.5 on RM-4's lot fill the ratio exactly; one storey more, or a floor of the full plate, breaks it. A second mass is what it was before this phase.

## [ ] B-9 [ChatGPT] Close part B

- `git apply docs/work-orders/v375/files/old-checks-b.patch`: V371's check drew 4 storeys and filled to 5; the first mass is now 6, all that its ratio of 3 and coverage of 60 % allow.
- `npm run modules`, the build, `npm run -s check && npm test` (1285 pass); with a browser, `node tests/e2e/bim_phase375_lot_to_money_check.mjs lot mass`, `node tests/e2e/bim_phase371_mass_check.mjs desktop` and `phone`. Tick; the pull request.

---

# Part C: the money

Branch `v375-c`, from `main` with part B in it. Tests: `deal.test.mjs`, 22.

## [ ] C-0 [ChatGPT] Put the given files in place

- Copy `docs/work-orders/v375/tests/deal.test.mjs` to `tests/unit/`; append `docs/work-orders/v375/files/part-c.css` to `src/css/shell/path-bar.css`. Create `bim/deal.js` and `bim/deal-card.js` with their opening comments; their lines in `src/index.html` go just after `bim/proforma.js`, `deal.js` first. `npm run modules`.

## [ ] WO-09 [ChatGPT] `bimDlCosts(items, Q)`

- **It must:** price the design by its own measures. SPEC 4 WO-09 in full. **File:** `bim/deal.js`. **Budget:** 18 lines.
- **Distinguishing case:** a missing price is never 0; a share does not count itself, and is missing when what it is a share of is.

## [ ] WO-10 [ChatGPT] `bimDlDeal(W)`

- **It must:** work out the yield, or say what it needs. SPEC 4 WO-10 in full. **File:** `bim/deal.js`. **Budget:** 12 lines.
- **Distinguishing case:** no yield while a cost is missing, though the income is known.

## [ ] WO-11 [ChatGPT] `bimDlRate(rate, basis, from, to)`

- **It must:** turn a price a square foot into one a square metre. SPEC 4 WO-11. A square foot is 0.09290304 m2. **File:** `bim/deal.js`. **Budget:** 5 lines.
- **Distinguishing case:** a price a home does not change. `'NSA'` and `'nsa'` are the same.

## [ ] WO-12 [ChatGPT] `bimDlRead(P)`

- **It must:** read the card's entries from the Pro forma. SPEC 4 WO-12 in full. **File:** `bim/deal.js`. **Budget:** 12 lines.
- **Distinguishing case:** 0.07 is 7, not 7.000000000000001. A cost line whose id is `toString` gets in nowhere.

## [ ] WO-13 [ChatGPT] `bimDlWrite(P, k, v, use)`

- **It must:** write one entry as an ordinary line. SPEC 4 WO-13 in full. **File:** `bim/deal.js`. **Budget:** 24 lines.
- **Distinguishing case:** the user's own lines and `opex` do not change. Reading gives back what was written, for all nine.

## [ ] T-12 [ChatGPT] The Pro forma: costs by a measure

**File:** `bim/proforma-panel.js`; `bim/proforma.js` stays as it is.

- `BIM_PFM_BASES={sum:'a sum',lot:'by lot area',gba:'by gross area (GBA)',gfa:'by GFA',nsa:'by net area (NSA)',home:'by home',pct:'% of the building work'}`.
- `bimPfmClean`: an income line's basis may be `'HOME'` too, and it keeps `id` when that is `'rent'`. A cost line whose basis is one of the seven (its own key, not inherited) is `{name, kind, basis, rate}` with kind `land`, `hard` or `soft` (else `hard`) and rate a number or null, and keeps `id` when that is `land`, `build` or `soft`. Any other cost line is `{name, amount}`, as today.
  `opexPct` is kept when it is a number from 0 to 99, and is otherwise **not there**: a saved project must come out field for field as it went in.
- The quantity of an income line: by `'HOME'`, the homes of its usage (`values.units` of its row, or 0).
- `bimPfmWork`: costs by `bimDlCosts(P.costs, {lot:F.site, gba:F.gba, gfa:F.gfa, nsa:F.nsa, homes:F.units})`, `F=bimDvFacts()`. What it returns today stays, `cost` being the total, and it gets:
  - `costs`, the rows; `missing`, the names (or the basis's words when it has none) of the lines with a basis and no amount. A blank line with no basis is nothing, as today. When some line has a basis but no line is a sum of its own or a `hard` one that is not a share, `missing` also has `'Building'`: land alone is not a design.
  - `opexPct` per cent of the effective income is added to `opex` in the totals.
  - `deal`, by `bimDlDeal`: `income` the effective income when an income line has a rate and a quantity above 0, else null.
  - with something missing, `metrics.yieldOnCost`, `profit` and `marginOnCost` are null.
- `bimPfmSet`: `opexPct` is a path of its own, as `opex` is. An `amount` set on a cost line takes its basis and rate away: it is a sum of its own.
- `bimPfmAdd('cost')` adds `{name:'', kind:'hard', basis:'sum', rate:null}`.
- **Distinguishing case:** the older project in the tests gives the same income, cost, yield, value and profit to the cent.

## [ ] T-13 [ChatGPT] The Pro forma's panel: by the project's unit

**File:** `bim/proforma-panel.js`.

- `bimPfmRateOut(v, basis)`: a price kept a square metre, as it is shown: by `bimDlRate`, to `'ft2'` when `bimUnFeet()`, rounded to four decimals; null stays null. `bimPfmRateIn(path, v)`: the other way for `lines.N.rate` (only a line with a usage) and `costs.N.rate`, by that line's basis; any other path: `v`.
- The panel: rates go through `bimPfmRateOut` and what is typed through `bimPfmRateIn`; `kind` joins `name`, `usage` and `basis` as fields that are not numbers. An income line's basis has a third choice, `HOME`, shown as `Homes`; its quantity reads `12 homes`, or the area by `bimUnAreaOr(q, q.toFixed(1)+' m²')`.
  After `Operating costs a year [ ]`: ` and [ ] % of the income` (`opexPct`). A cost row: name; for a line with a basis, a choice of kind (`Land`, `Building work`, `Soft cost`), of basis (`BIM_PFM_BASES`), its rate and its amount, or `Price needed`; for a sum, `a sum`, its amount typed and shown; Remove.
  The total cost ends with ` so far` while something is missing. The note says `Prices by area are a square foot` or `a square metre`. The words "a calculator, not a valuation" stay.
- **Distinguishing case:** 250 typed in a project in feet is kept as 2,690.98 and shown as 250. A sum never changes.

## [ ] T-14 [ChatGPT] The Yield card

**File:** `bim/deal-card.js`. `E` is `bimDlRead(bimPfmData())`.

- `bimDcSet(k, text)` -> true, or false when it is not one. `use` and `by` are taken as they are. For the rest take away `$`, `,`, `%` and spaces; empty is null; not a number, below 0, vacancy or running costs over 99, cap rate 0 or over 50, soft costs over 500: toast `Check that number`, the fields as they were (`bimDcFill`), false.
  Rent by area (basis `nsa`) and building (`gba`) are typed by the project's unit and kept a square metre. The same value again: true, and nothing is written. Else `bimDlWrite`, then one `pushUndo`, `A3D.proforma=bimPfmClean(...)`, `saveSoon`, `bimPfmRender`. A change of `by` empties the rent in the same step.
- The usage of a new rent line: the one with the most net area in `bimUsageSummary(null).rows` (`usage`, `name`, `NSA`).
- `bimDcChip(D)`: `Yield 5.24 %`, or `Add prices` when `D.yield` is null.
- `bimDcResults()`, HTML: a table with `Total cost`, `Income after running costs, a year`, `Yield on cost` (bold, two decimals and ` %`), and with a cap rate and a cost `Value at the cap rate` and `Profit`; a dash (`\u2014`) for what is not known; money by `bimPfmMoney`. Below, only when so:
  `Land is not counted yet.` (there are costs, none of them a land line with a price, and no sum of its own); `Still needed: the rent; the costs.`, where the costs that lack a price are named, `the price of Building, Soft costs`, and the cap rate is never asked for; `1 other line of the Pro forma is counted too.` or `<n> other lines of the Pro forma are counted too.` for lines without an `id`.
- `bimDcHtml()`: `<div class="a3d-dc"><b>Yield on cost</b>`; without a usage row: `Draw a mass first: the prices are for its areas.` Else a `<label><span>words</span><input type="text" inputmode="decimal" autocomplete="off" data-dc="key" value="..."></label>` for each of
  `rent` `Rent, a month`; `vacancy` `Vacancy, %`; `opex` `Running costs, % of income`; `land` `Land, $`; `build` `Building, $ a ft² of gross area` (or `m²`); `soft` `Soft costs, % of building`; `cap` `Cap rate, %`.
  The rent's label also holds `<select data-dc="by" aria-label="The rent is">` with `area` (`$ a ft²` or `$ a m²`) and `home` (`$ a home`). When there is more than one usage, or the rent's is not the largest, a label `The rent is for` with `<select data-dc="use">`. Then `<div data-dcres="1" aria-live="polite">` with the results;
  `<div class="a3d-pacb">` with the button `All lines` (`class="a3d-btn" data-paact="dc:lines"`); and `<small>A calculator, not a valuation: no loan and no tax. The prices are yours; none comes with the app.</small>`.
- `bimDcFill()` puts the kept values back into `#a3d-pacard input[data-dc]`. `bimDcLive()` writes the results again into `#a3d-pacard [data-dcres]` when they changed (keep the last on the element), so that a field being typed in is not touched; false when the card is not open. `bimDcSet` ends with it.
- **Distinguishing case:** four storeys more raise income and cost both. A rent a square foot is not a rent a home: changing it empties it.

## [ ] T-15 [ChatGPT] The prices of last time

**File:** `bim/deal-card.js`.

- After every entry, `localStorage['a3d-deal-v1']` is `{at: bimSaToday(), v: the entries without use}`. A browser that keeps nothing: a warning in the console, no more.
- `bimDcLast()`: that, when it is an object with `v` an object and `at` a day (`2026-12-25`); else null, a broken one with a warning.
- When no price is typed in this project and there is one kept, the card's first button is `Use my prices of 2026-12-25` (`class="a3d-btn a3d-btn-pri" data-paact="dc:last"`).
- `bimDcUseLast()`: fills every entry that is empty, `by` first and only when there is no rent, in one step of Undo. False without any.
- **Do not** put a price in the app, or a project's name or usage in what is kept.

## [ ] T-16 [ChatGPT] The yield on the path

**File:** `ui/path-bar.js`.

- `bimPbFacts`: `P.f.deal` is `bimPfmWork().deal` when the design has a GFA, else null.
- `bimPbHtml`: when `F.deal`, a button like the one for the options, just before the numbers, `<button type="button" class="a3d-pa opt" data-pa="deal" aria-haspopup="dialog" title="What it costs and earns">` with `bimDcChip(F.deal)`; it takes its room (`bimPbOptW`) before the numbers do, and is left out when it does not fit.
- `bimPbNumsHtml` ends, when `F.deal`, with a button `data-paact="deal"`: `Add prices`, or the yield. It is the way in on a phone, where the bar has no room.
- The card (`bimPbCardHtml`) is `bimDcHtml()` for `deal`, or when `A3D_PA.more==='deal'`; its label is `Yield on cost`. One `change` listener on the card gives `data-dc` fields to `bimDcSet`.
- `bimPbAct`: `deal` opens it, from the button when it is on the bar, else in the card that is open (`A3D_PA.more='deal'`); `dc:last` calls `bimDcUseLast` and draws the card again; `dc:lines` calls `bimPfmOpen`.
- `bimPbDraw` must not draw this card anew when the model changes (a field may be half typed); it calls `bimDcLive()`.
- **Distinguishing case:** with the card open, storeys added on the plan change the yield on the button and the results in the card, and the cursor stays where it was.

## [ ] T-17 [ChatGPT] Options compared by their yield

- `history/options.js`, `bimOpRows`: after `cover`, the rows `['cost','Total cost','$','']`, `['noi','Income after running costs','$ a year','']`, `['yield','Yield on cost','%','']`. A value of 0 or less is no value, except for `noi` and `yield`: a loss is shown.
- `sheets/design-options.js`: `bimOcFacts` gives `cost` (only when nothing is missing), `noi` and `yield` (in per cent) from `bimPfmWork()` when there is a GFA, else null. `bimOcVal`: two decimals for `yield`. `bimOcCards`: these three rows only when `open`, the comparison on screen: the report shows no prices.

## [ ] C-9 [ChatGPT] Close part C and the phase

- `git apply docs/work-orders/v375/files/old-checks-c.patch`: a rate typed in a project in feet is now a price a square foot.
- `npm run modules`, the build, `npm run -s check && npm test` (1307 pass); with a browser, the whole of `node tests/e2e/bim_phase375_lot_to_money_check.mjs`, `node tests/e2e/bim_phase214_proforma_check.mjs`, `node tests/e2e/bim_phase369_options_check.mjs`.
- The guide: `docs/src/site.md` (what Use this lot fills in, the front, the overlays, the first mass) and `docs/src/site-tools.md` (the yield, beside the Pro forma), a few plain sentences each, then `python3 tools/build_docs.py`.
- The records, a few lines each, in the form of the entries for V374: `docs/dev/canvas_v10_STATUS.md` (search for V374, add after it), `docs/dev/PIPELINE.md`, the module map in `CLAUDE.md` (the new files), `docs/work-orders/QUEUE.md` (the row under "For ChatGPT" goes).
- Tick the tasks; the pull request. Notion is Claude's.
