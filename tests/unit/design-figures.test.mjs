/* design-figures.test.mjs -- V367 (docs/work-orders/v367/SPEC.md): the figures of the design. The cases of the phase's work
   orders (docs/work-orders/v367/v367.test.mjs, kept there as its record) loaded with the engine; then what the boards read
   from a podium and tower as masses and as a building, and what each sheet of the report holds (C-10 to C-14). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not in the engine'); return X[n]; };

const near = (a, b, e) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= (e || 0.005), JSON.stringify(a) + ' is not ' + JSON.stringify(b)));

test('WO-01 bimDfKpis: the podium and tower on 3000 m2: FAR 1.34, coverage 40 %', () => {
  const r = fn('bimDfKpis')({ gfa: 4020, units: 30, storeys: 9, height: 29.3, site: 3000, cover: 1200, farMax: 4, coverMax: 70, heightMax: 25 });
  assert.deepEqual(r.map((x) => [x.k, x.v]), [['gfa', 4020], ['units', 30], ['storeys', 9], ['height', 29.3], ['far', 1.34], ['cover', 40]]);
  assert.deepEqual(r.map((x) => x.over), [false, false, false, true, false, false]); assert.equal(r[4].max, 4); assert.equal(r[1].max, null);
  assert.deepEqual(r.map((x) => x.label), ['Gross floor area', 'Homes', 'Storeys', 'Height', 'Floor area ratio', 'Site coverage']);
});
test('WO-01 bimDfKpis: what is not known is null, never 0', () => {
  const r = fn('bimDfKpis')({ gfa: 4020, cover: 1200, site: 0, units: NaN, farMax: 4 });
  assert.deepEqual(r.map((x) => x.v), [4020, null, null, null, null, null]); assert.ok(r.every((x) => x.over === false)); assert.equal(fn('bimDfKpis')(null).length, 6);
});
test('WO-02 bimDfRows: the shares are whole and add up to 100; the total sums', () => {
  const f = fn('bimDfRows'), a = f([{ name: 'Residential', col: '#e8a33d', GBA: 3200, GFA: 2880, NSA: 2400, units: 30 }, { name: 'Retail', col: '#d6584e', GBA: 1200, GFA: 1140, NSA: 1000 }]);
  assert.deepEqual(a.rows.map((r) => [r.name, r.share, r.units]), [['Residential', 73, 30], ['Retail', 27, null]]);
  assert.deepEqual(a.total, { GBA: 4400, GFA: 4020, NSA: 3400, units: 30 });
  assert.deepEqual(f([1, 1, 1].map((GBA, i) => ({ name: 'u' + i, GBA }))).rows.map((r) => r.share), [34, 33, 33]);
  assert.deepEqual(Object.keys(a.rows[0]).sort(), ['GBA', 'GFA', 'NSA', 'col', 'name', 'share', 'units']);
});
test('WO-02 bimDfRows: a usage with no area is left out; no homes at all is null', () => {
  const a = fn('bimDfRows')([{ name: 'x', GBA: 0 }, { name: 'Office', GBA: 500, GFA: 450, NSA: 400 }, null]);
  assert.deepEqual(a.rows.map((r) => [r.name, r.share]), [['Office', 100]]); assert.equal(a.total.units, null); assert.deepEqual(fn('bimDfRows')(null).rows, []);
});
test('WO-03 bimDfStack: the podium as wide as the drawing, the tower a third of it, both to one height scale', () => {
  const L = [{ name: 'Level 2', elev: 4.5, h: 24.8, gross: 400, col: '#aaa' }, { name: 'Level 1', elev: 0, h: 4.5, gross: 1200, col: '#bbb' }], was = JSON.stringify(L);
  assert.deepEqual(fn('bimDfStack')(L, 300, 293), [{ name: 'Level 1', col: '#bbb', gross: 1200, x: 0, y: 248, w: 300, h: 45 }, { name: 'Level 2', col: '#aaa', gross: 400, x: 100, y: 0, w: 100, h: 248 }]);
  assert.equal(JSON.stringify(L), was);
});
test('WO-03 bimDfStack: a basement is under the ground floor; levels with no area are left out', () => {
  const r = fn('bimDfStack')([{ name: 'B1', elev: -3, h: 3, gross: 100 }, { name: 'G', elev: 0, h: 3, gross: 100 }, { name: 'none', elev: 3, h: 3, gross: 0 }], 10, 60);
  assert.deepEqual(r.map((b) => [b.name, b.y, b.h, b.col]), [['B1', 30, 30, ''], ['G', 0, 30, '']]); assert.deepEqual(fn('bimDfStack')([], 10, 10), []);
});
test('WO-04 bimDfViews: an axonometric from the south-east at 35 degrees, and two views from the street at eye height', () => {
  const r = fn('bimDfViews')({ x0: 0, x1: 40, y0: 0, y1: 29.3, z0: 0, z1: 30 }), [a, e, w] = r;
  assert.deepEqual(r.map((v) => [v.k, v.flat]), [['axo', true], ['street-se', false], ['street-sw', false]]);
  near(a.at, [20, 14.65, 15]); const d = a.eye.map((v, i) => v - a.at[i]); near([Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180 / Math.PI], [35]); assert.ok(d[0] > 0); near([d[0]], [d[2]]);
  near([Math.hypot(...d)], [3 * Math.hypot(25, 14.65)]);
  near(e.eye, [62.54, 1.6, 57.54]); near(w.eye, [-22.54, 1.6, 57.54]); near(e.at, [20, 11.72, 15]);
});
test('WO-04 bimDfViews: a low building is still seen from 10 m off its corner; nothing to see gives no view', () => {
  const f = fn('bimDfViews'), e = f({ x0: 0, x1: 6, y0: 2, y1: 5, z0: 0, z1: 8 })[1];
  near(e.eye, [3 + 15 * Math.SQRT1_2, 3.6, 4 + 15 * Math.SQRT1_2]); assert.deepEqual(f(null), []); assert.deepEqual(f({ x0: 0, x1: 0, y0: 0, y1: 1, z0: 0, z1: 1 }), []);
});
test('WO-05 bimDfNeeds: each missing thing once, with the sheets that wait for it', () => {
  const f = fn('bimDfNeeds');
  assert.deepEqual(f([{ id: 'DA-01', figs: [{ ok: false, say: 'Get climate' }, { ok: false, say: 'Get climate' }] }, { id: 'DA-02', figs: [{ ok: true, say: 'Enter zoning' }] }, { id: 'DA-03', figs: [{ ok: false, say: 'Set the place' }, { ok: false, say: 'Get climate' }, { ok: false }] }]),
    [{ say: 'Get climate', sheets: ['DA-01', 'DA-03'] }, { say: 'Set the place', sheets: ['DA-03'] }]);
  assert.deepEqual(f([{ id: 'x' }]), []); assert.deepEqual(f(null), []); assert.deepEqual(f([{ id: 'a', figs: [{ ok: false, say: 'constructor' }] }]), [{ say: 'constructor', sheets: ['a'] }]);
});

const A = X.A3D;
const box = (id, x, z, w, d, y, h, usage, more) => Object.assign({ id, t: 'solid', name: id, pos: [0, 0, 0], col: '#9fb7d6', layer: '0', usage,
  mesh: { v: [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d], [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]],
    f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] } }, more);
const lot = { id: 'lot', t: 'property', name: 'Lot', layer: '0', pos: [0, 0, 0], y: 0, start: [-10, -10], legs: [{ az: 90, d: 60 }, { az: 180, d: 50 }, { az: 270, d: 60 }, { az: 0, d: 50 }], setbacks: [] };
const set = (objs, model) => { A.objs = objs; A.meshes = {}; A.levels = []; A.bimModel = model || null; A.site = {}; };
const pt = () => [box('Podium', 0, 0, 40, 30, 0, 4.5, 'use-ret'), box('Tower', 5, 5, 20, 20, 4.5, 24.8, 'use-res')];
const LV = [{ guid: 'g0', name: 'Ground', elev: 0, h: 4.5, gross: 1200, net: 1140, rooms: 0, rings: [] }];
for (let i = 0; i < 8; i++) LV.push({ guid: 'g' + (i + 1), name: 'Level ' + (i + 1), elev: 4.5 + 3.1 * i, h: 3.1, gross: 400, net: 360, rooms: 0, rings: [] });
const live = (k) => { const r = X.bimLiveCompute(k); return r.v === null ? r.why : Math.round(r.v * 100) / 100; };

test('C-10 the boards read 4020, 4400, 30, 9, 1.34 and 40 %, as masses and as a building', () => {
  const want = { gfa: 4020, gba: 4400, units: 30, storeys: 9, far: 1.34, cover: 40 };
  set([...pt(), lot]); Object.keys(want).forEach((k) => assert.equal(live(k), want[k], 'masses: ' + k)); assert.equal(live('height'), 29.3);
  set([...pt().map((o) => Object.assign(o, { made: { layer: '0' } })), lot], { ifc: 'ISO-10303-21;', name: 'B', rev: 1, use: { all: 'use-res', lv: { g0: 'use-ret' } }, levels: LV });
  Object.keys(want).forEach((k) => assert.equal(live(k), want[k], 'building: ' + k)); assert.equal(live('levels'), 9);
  assert.equal(X.bimLiveLevelArea('g0').v, 1200, 'a building\'s level by its own id');
});
test('C-10 a number that is not known says why, never 0; with no usage the building\'s gross is the floor area', () => {
  set([]); ['gba', 'nsa', 'units', 'height', 'storeys', 'far', 'cover'].forEach((k) => assert.match(live(k), /^Not computed: /));
  set(pt()); assert.match(live('far'), /property line/);
  set([], { ifc: 'ISO-10303-21;', name: 'B', rev: 1, levels: LV }); assert.equal(live('gfa'), 4400);
});
test('two towers side by side with other floor heights: the storeys of the taller stack, all the area', () => {
  set([box('a', 0, 0, 10, 10, 0, 31, 'use-res'), box('b', 30, 0, 10, 10, 0, 28.8, 'use-off')]);
  const L = X.bimDvLevels(); assert.equal(L.length, 10); assert.equal(Math.round(L.reduce((t, l) => t + l.gross, 0)), 1800);
});
test('the zoning envelope, a neighbour and a tree are not the design', () => {
  set([...pt(), box('env', -5, -5, 90, 90, 0, 90, undefined, { envelope: { volume: 1 } }), box('next', 90, 0, 9, 9, 0, 60, undefined, { context: { kind: 'building' } }), box('tree', 0, 60, 2, 2, 0, 80, undefined, { asset: { cf: 1 } })]);
  const b = X.bimDvBox(); assert.deepEqual([b.x0, b.x1, b.z0, b.z1, Math.round(b.y1 * 10) / 10], [0, 40, 0, 30, 29.3]);
  assert.ok(!X.bimDsSolids().some((o) => o.envelope), 'the envelope casts no shade and is not studied');
});
test('a street view steps back until the whole design is in the picture, its eye still 1.6 m up', () => {
  const b = { x0: 0, x1: 20, y0: 0, y1: 150, z0: 0, z1: 20 }, v = X.bimDfViews(b)[1], c = X.bimDvStand(v, b, 680, 460), V = X.camVecs(c);
  assert.ok(Math.abs(V.eye[1] - 1.6) < 1e-6);
  [[0, 0], [20, 0], [20, 20], [0, 20]].forEach(([x, z]) => { const p = [x - V.eye[0], 150 - V.eye[1], z - V.eye[2]], q = [V.u, V.d].map((a) => p[0] * a[0] + p[1] * a[1] + p[2] * a[2]); assert.ok(1.2 * q[0] / -q[1] < 0.5, 'its top is in'); });
});
test('C-13 no DA sheet is without a figure; every figure is in the catalogue and none overlaps', () => {
  X.BIM_RPT_DA.forEach((e) => { const F = X.bimRptFigs(e, 'H'); assert.ok(F.some((f) => f.f !== 'text'), e.id);
    F.forEach((f) => assert.ok(f.f === 'text' || X.bimFigEntry(f.f), f.f)); assert.equal(X.bimBrdOverlaps(F.map((f, i) => Object.assign({ k: 'f' + i }, f))).n, 0, e.id); });
});
test('C-13 Fill the empty sheets: only a sheet with no figure; the DA sheets are added to a report without them', () => {
  const q = document.querySelector; document.querySelector = () => null;   // the stand-in page's panels never end (design-bodies.test.mjs)
  try {
    set([...pt(), lot]); const R = X.bimRptNew({ sa: true, da: true }), of = (e) => X.bimBoardById(R.boards.filter((b) => R.entries[b] === e)[0]);
    of('DA-06').figs.length = 1; of('DA-04').figs = of('DA-04').figs.filter((f) => f.f !== 'mdl.areas'); of('DA-06').figs[0].o.t = 'My own words';
    assert.equal(X.bimRptFill(true), 1); assert.deepEqual(of('DA-06').figs.map((f) => f.f), ['text', 'mdl.street']); assert.equal(of('DA-06').figs[0].o.t, 'My own words');
    assert.deepEqual(of('DA-04').figs.filter((f) => f.f !== 'text').map((f) => f.f), ['mdl.stack']); assert.equal(X.bimRptFill(true), 0);
    X.bimRptNew({ sa: true }); assert.equal(X.bimRptFill(true), 6); assert.equal(X.bimRptGet().families.da, true);
  } finally { document.querySelector = q; }
});
test('the shadow study\'s day and times are kept with the report when they are good', () => {
  const r = (study) => X.bimRptValid({ boards: ['board-c1'], study }).study;
  assert.deepEqual(r({ date: '2026-06-21', times: ['9:00', '12:00', '15:30'], bad: 1 }), { date: '2026-06-21', times: ['09:00', '12:00', '15:30'] });
  assert.equal(r({ date: '2026-06-21', times: ['9:00', '25:00', '15:00'] }), undefined); assert.equal(r('x'), undefined);
});
test('C-12 the saved views chosen for the street figure are kept with it; what a figure lacks is said', () => {
  assert.deepEqual(X.bimBrdOpts({ va: 'view-abc-12', vb: '<b>' }), { va: 'view-abc-12' });
  set([]); assert.match(X.bimDbWhy('mdl.axo').hint, /draw a mass/); set([box('m', 0, 0, 9, 9, 0, 9)]);
  assert.equal(X.bimDbWhy('mdl.axo'), null); assert.equal(X.bimDbWhy('mdl.areas').act, 'usage'); assert.equal(X.bimDbWhy('mdl.shadow').act, 'location');
});
