/* lot-rules.test.mjs -- V375 part A (docs/work-orders/v375/SPEC.md): what a lot's zoning district allows, worked by hand, then on eight real
   Philadelphia lots as the City's services answered on 2026-12-25. Written by Claude before the code; do not change it to make it pass. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
import { LOTS, serve } from './helpers/philadelphia.mjs';

const X = loadEngine();
/* the names these tests need, for the unit tests' list of them (npm run modules) */
void [X.bimZdLimits, X.bimZdHomes, X.bimLfOpen, X.bimLfFront, X.bimLfDepth, X.bimZdOverlays, X.BIM_ZD_PHL, X.BIM_ZD_SAY, X.A3D, X.A3D_SLT, X.bimSltFrom, X.bimSltAct, X.bimSltFront, X.bimSltHtml, X.bimZn, X.bimZnSet, X.bimZnProperty, X.bimStd, X.bimPaChips, X.bimPbFacts, X.bimOpRows, X.bimStdEdition, X.UNDO_STACK, X.A3D_UNITS];
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not there yet'); return X[n]; };
const plain = (v) => JSON.parse(JSON.stringify(v));
const same = (f, ...a) => { const b = JSON.stringify(a), r = f(...a); assert.equal(JSON.stringify(a), b, 'the input was changed'); return plain(r); };
const near = (a, b, t) => assert.ok(typeof a === 'number' && Math.abs(a - b) <= (t || 1e-6), a + ' is not ' + b);
const SF = 0.09290304;

/* ---- WO-01 ---- */
const T = { A: { h: 38, occ: [75, 80], rear: 9, shallow: { upto: 45, say: ['two'] }, say: ['front'] }, 'M-1': { h: 38, occ: [75, 80], rear: 9, shallow: { under: 45, rear: 7 } }, 'C-2.5': { h: 55, occ: [75, 80], rear: 9, rearPct: 10 },
  F: { far: 5, occ: [100] }, 'R-2': { h: 35, st: 3, occ: [50], front: 8, side: 8, rear: 15 }, N: { say: ['adjacent'] } };
test('WO-01 bimZdLimits: feet become metres, what the table does not say is null, and its remarks come along', () => {
  const r = same(fn('bimZdLimits'), T, 'A', { depth: 30, corner: false });
  assert.deepEqual(r, { district: 'A', far: null, maxH: 11.5824, maxStoreys: null, cover: 75, front: null, side: null, rear: 2.7432, say: ['front'] });
  assert.deepEqual(same(fn('bimZdLimits'), T, 'R-2', {}), { district: 'R-2', far: null, maxH: 10.668, maxStoreys: 3, cover: 50, front: 2.4384, side: 2.4384, rear: 4.572, say: [] });
});
test('WO-01 bimZdLimits: a corner lot has its own coverage, where the table gives one', () => {
  const f = fn('bimZdLimits'); assert.equal(f(T, 'A', { depth: 30, corner: true }).cover, 80); assert.equal(f(T, 'F', { corner: true }).cover, 100); assert.equal(f(T, 'F', null).far, 5);
});
test('WO-01 bimZdLimits: a shallow lot: up to 45 ft in one district, under 45 ft in another', () => {
  const f = fn('bimZdLimits'), at = 45 * 0.3048, less = at - 0.01;
  assert.equal(f(T, 'A', { depth: at }).cover, null); near(f(T, 'A', { depth: at }).rear, 2.7432); assert.equal(f(T, 'A', { depth: at + 0.01 }).cover, 75);
  assert.equal(f(T, 'M-1', { depth: at }).cover, 75); assert.equal(f(T, 'M-1', { depth: less }).cover, null); near(f(T, 'M-1', { depth: less }).rear, 2.1336);
  assert.equal(f(T, 'A', { depth: null }).cover, 75, 'a depth that is not known is not shallow');
});
test('WO-01 bimZdLimits: a rear yard that grows with the lot', () => { const f = fn('bimZdLimits'); near(f(T, 'C-2.5', { depth: 20 }).rear, 2.7432); near(f(T, 'C-2.5', { depth: 40 }).rear, 4); });
test('WO-01 bimZdLimits: the code in any case, with spaces round it; one that is not there is null', () => {
  const f = fn('bimZdLimits'); assert.equal(f(T, ' c-2.5 ', {}).district, 'C-2.5'); assert.equal(f(T, 'B', {}), null); assert.equal(f(T, '', {}), null); assert.equal(f(T, null, {}), null); assert.equal(f(T, 'toString', {}), null);
  assert.deepEqual(plain(f(T, 'N', {}).say), ['adjacent']); assert.deepEqual(plain(f(T, 'A', { depth: 10 }).say), ['front', 'two'], 'a shallow lot has a remark of its own'); assert.deepEqual(plain(T.A.say), ['front']);
});

/* ---- WO-02 ---- */
test('WO-02 bimZdHomes: a number a lot, and an area for each home, rounded down', () => {
  const f = fn('bimZdHomes'); assert.equal(same(f, { one: 1 }, 500, 11), 1); assert.equal(f({ per: 480 }, 2423 * SF, 11), 5); assert.equal(f({ per: 480 }, 480 * SF, 11), 1); assert.equal(f({ per: 480 }, 479 * SF, 11), 0);
});
test('WO-02 bimZdHomes: 360 sq ft each for the first 1,440, then 480: added up before it is rounded', () => {
  const f = fn('bimZdHomes'), r = { per: 360, first: 1440, then: 480 }; assert.equal(f(r, 1440 * SF, 11), 4); assert.equal(f(r, 1919 * SF, 11), 4); assert.equal(f(r, 1920 * SF, 11), 5); assert.equal(f(r, 1000 * SF, 11), 2);
});
test('WO-02 bimZdHomes: a higher building may have more; exactly 45 ft may not', () => {
  const f = fn('bimZdHomes'), r = { per: 360, over: [45, 270] }; assert.equal(f(r, 5375 * SF, 45 * 0.3048), 14); assert.equal(f(r, 5375 * SF, 16.764), 19); assert.equal(f(r, 5375 * SF, null), 14);
});
test('WO-02 bimZdHomes: no rule, or no area: null', () => { const f = fn('bimZdHomes'); assert.equal(f(null, 500, 11), null); assert.equal(f({}, 500, 11), null); assert.equal(f({ per: 480 }, 0, 11), null); assert.equal(f({ per: 480 }, NaN, 11), null); });

/* ---- WO-03 ---- */
const lot = [[0, 0], [6, 0], [6, 24], [0, 24]], left = [[-6, 0], [0, 0], [0, 24], [-6, 24]], right = [[6.05, 0], [12, 0], [12, 24], [6.05, 24]], back = [[-6, 25.2], [12, 25.2], [12, 50], [-6, 50]];
test('WO-03 bimLfOpen: a side with a lot beyond it is closed, also across a hair\'s gap or an alley of 1.2 m; the street side is open', () => {
  assert.deepEqual(same(fn('bimLfOpen'), lot, [left, right, back], 2.5), [true, false, false, false]); assert.deepEqual(plain(fn('bimLfOpen')(lot.slice().reverse(), [left, right, back], 2.5)), [false, false, true, false], 'the other way round');
});
test('WO-03 bimLfOpen: the reach counts, and a lot beside half of a side closes it only when it covers two of its three points', () => {
  const f = fn('bimLfOpen'); assert.deepEqual(plain(f(lot, [left, right, back], 1)), [true, false, true, false]);
  assert.deepEqual(plain(f(lot, [[[6, 0], [12, 0], [12, 10], [6, 10]]], 2.5)), [true, true, true, true]); assert.deepEqual(plain(f(lot, [[[6, 0], [12, 0], [12, 14], [6, 14]]], 2.5)), [true, false, true, true]);
  assert.deepEqual(plain(f(lot, [], 2.5)), [true, true, true, true]);
});

/* ---- WO-04 ---- */
test('WO-04 bimLfFront: one open side is the front', () => { assert.deepEqual(same(fn('bimLfFront'), lot, [true, false, false, false]), { front: 0, run: [0], corner: false, sure: true }); assert.equal(fn('bimLfFront')(lot, [false, false, true, false]).front, 2); });
test('WO-04 bimLfFront: two that meet make a corner lot, its front the shorter; two that face each other do not', () => {
  const f = fn('bimLfFront'); assert.deepEqual(plain(f(lot, [true, true, false, false])), { front: 0, run: [0], corner: true, sure: false }); assert.deepEqual(plain(f(lot, [false, true, true, false])), { front: 2, run: [2], corner: true, sure: false });
  assert.deepEqual(plain(f(lot, [true, false, true, false])), { front: 0, run: [0], corner: false, sure: false });
});
test('WO-04 bimLfFront: a street that bends is one street, its front the longest piece; a cut corner of 2 m is not a front', () => {
  const f = fn('bimLfFront'); assert.deepEqual(plain(f([[0, 0], [5, 0], [10, 0.6], [10, 20], [0, 20]], [true, true, false, false, false])), { front: 1, run: [0, 1], corner: false, sure: true });
  assert.deepEqual(plain(f([[1.4, 0], [10, 0], [10, 20], [0, 20], [0, 1.4]], [true, false, false, true, true])), { front: 0, run: [0], corner: true, sure: false });
});
test('WO-04 bimLfFront: a street edge recorded in short pieces is measured whole, also past the ring\'s start', () => {
  const R = [[2, 0], [4, 0], [4, 30], [-1, 30], [-1, 0], [0, 0]], f = fn('bimLfFront');   /* 5 m of street in three pieces: sides 0, 4 and 5 */
  assert.deepEqual(plain(f(R, [true, false, false, false, true, true])), { front: 5, run: [4, 5, 0], corner: false, sure: true });
});
test('WO-04 bimLfFront: nothing open: the shortest run of 3 m or more, not sure', () => { assert.deepEqual(plain(fn('bimLfFront')(lot, [false, false, false, false])), { front: 0, run: [0], corner: false, sure: false }); });
test('WO-04 bimLfFront: a side that was chosen is the front, with the pieces that run on from it; the corner is still known', () => {
  const f = fn('bimLfFront'); assert.deepEqual(plain(f(lot, [true, true, false, false], 1)), { front: 1, run: [1], corner: true, sure: true });
  assert.deepEqual(plain(f([[0, 0], [5, 0], [10, 0.6], [10, 20], [0, 20]], [true, true, false, false, false], 0)), { front: 1, run: [0, 1], corner: false, sure: true });
});

/* ---- WO-05 ---- */
test('WO-05 bimLfDepth: how far the lot goes back, square to a side, whichever way the ring runs', () => {
  const f = fn('bimLfDepth'); near(same(f, lot, 0), 24); near(f(lot, 1), 6); near(f(lot.slice().reverse(), 1), 6); near(f(lot.slice().reverse(), 0), 24);
  near(f([[0, 0], [10, 10], [0, 20], [-10, 10]], 0), Math.sqrt(200)); assert.equal(f([[1, 1], [1, 1], [2, 5]], 0), null);
});

/* ---- WO-06 ---- */
test('WO-06 bimZdOverlays: each once, trimmed, those about a use, a sign or parking last; only an https link is one', () => {
  const r = same(fn('bimZdOverlays'), [{ overlay_name: '/NIS Narcotics Injection Sites Overlay District', code_section: '14-533', code_section_link: 'https://a.b/1' }, { overlay_name: ' /CTR  Center City ', code_section: '14-502', code_section_link: 'http://a.b/2' },
    { overlay_name: '/CTR Center City', code_section: 'x', code_section_link: null }, { overlay_name: null }, { overlay_name: 'Use-Specific Standards - Child Care - Area 3', code_section: '14-603(5)', code_section_link: 'javascript:alert(1)' }]);
  assert.deepEqual(r, [{ name: '/CTR Center City', section: '14-502', link: '', minor: false }, { name: '/NIS Narcotics Injection Sites Overlay District', section: '14-533', link: 'https://a.b/1', minor: true }, { name: 'Use-Specific Standards - Child Care - Area 3', section: '14-603(5)', link: '', minor: true }]);
  assert.deepEqual(plain(fn('bimZdOverlays')([])), []); assert.deepEqual(plain(fn('bimZdOverlays')(null)), []);
  assert.equal(fn('bimZdOverlays')([{ overlay_name: 'Design District' }])[0].minor, false, 'a design is not a sign');
});

/* ---- the table ---- */
test('T-02 the table: 39 districts, each with numbers that make sense, and a sentence for every remark', () => {
  const T2 = X.BIM_ZD_PHL, S = X.BIM_ZD_SAY; assert.ok(T2 && S, 'the table is not there yet'); assert.equal(Object.keys(T2).length, 39);
  for (const [k, d] of Object.entries(T2)) {
    assert.ok(!d.h || (d.h >= 25 && d.h <= 60), k); assert.ok(!d.far || (d.far >= 0.7 && d.far <= 12), k); (d.occ || []).forEach((v) => assert.ok(v >= 30 && v <= 100, k));
    [...(d.say || []), ...(d.shallow && d.shallow.say || [])].forEach((s) => assert.ok(S[s], k + ' ' + s));
  }
  assert.deepEqual([T2['CMX-3'].far, T2['RSA-5'].h, T2['RM-1'].rear, T2['CMX-2.5'].h], [5, 38, 9, 55]);
});
test('T-02 the standards registry gives the table, with its edition', () => { assert.equal(X.bimStd('zone.phl', 'districts'), X.BIM_ZD_PHL); assert.match(X.bimStdEdition('zone.phl').name, /February 2026/); });

/* ---- on real lots ---- */
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];   /* an empty page */
const wait = () => new Promise((r) => setTimeout(r, 20));
const open = async (code, off) => {
  const l = LOTS.find((q) => q.code === code), asked = serve(globalThis, off);
  X.bimSltAct('close'); X.A3D.objs = []; X.A3D.site = { sun: { lat: l.at[0], lon: l.at[1] } }; X.A3D.bimModel = null; X.A3D_UNITS.key = 'm';
  assert.equal(await X.bimSltFrom(null), 'lots', X.A3D_SLT.err); return { l, asked };
};
const use = async (code, off) => { const r = await open(code, off); assert.equal(X.bimSltAct('use'), true); await wait(); return { ...r, z: X.bimZn(), html: X.bimSltHtml() }; };
const FT = 0.3048, WANT = {
  'RSA-5': { maxH: 38 * FT, far: null, cover: 75, homes: 1, rear: 9 * FT, side: 0 }, 'RM-1': { maxH: 38 * FT, far: null, cover: 75, homes: 4, rear: 9 * FT, side: 0 },
  'CMX-2': { maxH: 38 * FT, far: null, cover: 75, homes: 5, rear: 2.8677, side: 0 }, 'CMX-2.5': { maxH: 55 * FT, far: null, cover: 75, homes: 14, rear: 4.7357, side: 0 },
  'CMX-3': { maxH: null, far: 5, cover: 75, homes: null, rear: 0, side: 0 }, 'RM-4': { maxH: null, far: 3.5, cover: 75, homes: null, rear: 0, side: 5 * FT },
  'CMX-4': { maxH: null, far: 5, cover: 100, homes: null, rear: 0, side: 0 }, ICMX: { maxH: 60 * FT, far: 5, cover: 100, homes: null, rear: 8 * FT, side: 8 * FT } };
for (const code of Object.keys(WANT)) test('T-04 ' + code + ': using the lot fills in what its district allows, and no other limit', async () => {
  const { z } = await use(code), w = WANT[code]; assert.equal(z.district, code);
  for (const k in w) { if (w[k] === null) assert.equal(z[k], null, k); else near(z[k], w[k], 2e-3); }
  assert.equal(z.front, 0); assert.equal(z.maxStoreys, null); assert.match(z.source, /Philadelphia parcels .*Zoning Quick Guide, February 2026$/);
});
test('T-04 the front is the street edge, all its pieces', async () => {
  await use('CMX-4'); assert.deepEqual([...X.bimZn().legRoles.entries()].filter((e) => e[1]).map((e) => e[0]).concat(X.bimZn().frontLeg).sort((a, b) => a - b), [5, 6, 7, 8, 9, 10]); assert.equal(X.A3D_SLT.lim.sure, true);
  await use('RM-1'); assert.equal(X.bimZn().frontLeg, 4); assert.equal(X.bimZn().legRoles[5], 'front'); assert.equal(X.A3D_SLT.lim.sure, false); await use('CMX-2'); assert.equal(X.bimZn().frontLeg, 0);
});
test('T-04 what was typed stays; another lot takes the last one\'s limits away', async () => {
  await use('RSA-5'); X.A3D.site.zoning.cover = 60; X.A3D.site.zoning.source = 'mine'; const keep = X.A3D.site.zoning; X.A3D.objs = [];
  const l = LOTS[4]; X.A3D.site.sun = { lat: l.at[0], lon: l.at[1] }; assert.equal(await X.bimSltFrom(null), 'lots'); X.bimSltAct('use'); await wait(); assert.equal(X.A3D.site.zoning, keep); assert.equal(keep.cover, 60, 'typed by hand, so kept');
  await use('RM-4'); X.A3D.objs = []; X.A3D.site.sun = { lat: LOTS[0].at[0], lon: LOTS[0].at[1] }; await X.bimSltFrom(null); X.bimSltAct('use'); await wait();
  const n = X.bimZn(); assert.equal(n.district, 'RSA-5'); assert.equal(n.far, null, 'the ratio was the last lot\'s'); assert.equal(n.side, 0); assert.equal(n.homes, 1);
});
test('T-04 one undo step for the lot and all its limits', async () => { await open('CMX-2'); const n = X.UNDO_STACK.length; X.bimSltAct('use'); assert.equal(X.UNDO_STACK.length, n + 1); });
test('T-05 the overlays come by name, with their code sections, and none is applied', async () => {
  const { html, asked, z } = await use('CMX-2'), O = X.A3D_SLT.over; assert.equal(O.st, 'ok'); assert.equal(O.list.length, 4); assert.equal(O.list.filter((o) => o.minor).length, 1); assert.equal(asked.filter((u) => /Zoning_Overlays/.test(u)).length, 1);
  assert.match(asked.find((u) => /Zoning_Overlays/.test(u)), /geometryType=esriGeometryPoint/); assert.match(html, /may change these limits/); assert.match(html, /<a href="https:\/\/codelibrary[^"]+" target="_blank" rel="noopener noreferrer">[^<]*Steep Slope/); near(z.maxH, 38 * FT, 1e-3);
});
test('T-05 the overlay service off: the limits are there, and the card says so', async () => { const { z, html } = await use('CMX-2', ['Zoning_Overlays']); near(z.maxH, 38 * FT, 1e-3); assert.equal(X.A3D_SLT.over.st, 'err'); assert.match(html, /overlays could not be read/); });
test('T-05 the zoning service off: the lot can still be used, with its limits to type', async () => { const { z, html } = await use('CMX-2', ['Zoning_BaseDistricts']); assert.equal(z.district, ''); assert.equal(z.maxH, null); assert.match(html, /data-sltf="maxH"/); });
test('T-06 the card: the limits before overlays, the front, the remarks; nothing asked for that the district does not have', async () => {
  const { html } = await use('RM-4'); assert.match(html, /before overlays/); assert.match(html, /FAR 3.5/); assert.match(html, /coverage 75 %/); assert.match(html, /side yard/); assert.match(html, /not sure/); assert.match(html, /Bonuses can add to this/); assert.ok(!/data-sltf=/.test(html), 'RM-4 has no height limit to type');
  await open('CMX-2.5'); assert.match(X.bimSltHtml(), /before overlays: district CMX-2.5, height .*coverage 75 %, 14 homes, rear yard/);
});
test('T-07 bimSltFront: another side as the front: the yards that go with it, one undo; what was typed since stays', async () => {
  const { z } = await use('CMX-2'), n = X.UNDO_STACK.length; near(z.rear, 2.8677, 2e-3); X.A3D.site.zoning.cover = 50;
  assert.equal(X.bimSltFront(4), true); assert.equal(X.UNDO_STACK.length, n + 1); assert.equal(X.bimZn().frontLeg, 4); near(X.bimZn().rear, 9 * FT, 1e-3); assert.equal(X.bimZn().cover, 50); assert.equal(X.A3D_SLT.lim.sure, true);
});

/* ---- homes as a limit ---- */
test('T-03 homes are a limit: kept with the zoning, a whole number, and shown over it', async () => {
  X.A3D.site = {}; assert.equal(X.bimZn().homes, null); assert.equal(X.bimZnSet('homes', '12'), true); assert.equal(X.bimZn().homes, 12); assert.equal(X.bimZnSet('homes', ''), true); assert.equal(X.bimZn().homes, null);
  const c = X.bimPaChips({ units: 5, unitsMax: 4 }, 1e9, () => 1)[0]; assert.equal(c.over, true); assert.equal(c.max, 4); assert.equal(X.bimPaChips({ units: 4, unitsMax: 4 }, 1e9, () => 1)[0].over, false);
  const r = X.bimOpRows([{ f: { units: 5, unitsMax: 4 } }])[0]; assert.equal(r.max, 4); assert.equal(r.vals[0].over, true);
  await use('RSA-5'); assert.equal(X.bimPbFacts().d.unitsMax, 1);
});
