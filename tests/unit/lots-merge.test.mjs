// V393 (docs/work-orders/v393/SPEC.md part 4): two lots side by side as one, and a shape from a lot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
import { LOTS, serve } from './helpers/philadelphia.mjs';
const E = loadEngine(), box = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], area = (R) => Math.abs(E.bimLjSize(R));
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];   /* an empty page */

test('two with a whole side in common: one, with no corner left in the middle of a side', () => {
  const m = E.bimLjMerge(box(0, 0, 10, 30), box(10, 0, 8, 30)); assert.equal(m.ring.length, 4); assert.equal(area(m.ring), 540); assert.equal(m.share, 30); assert.equal(m.holes.length, 0);
});
test('either way round, and what is given is not changed', () => {
  const a = box(0, 0, 10, 30).reverse(), b = box(10, 0, 8, 30), was = JSON.stringify([a, b]); assert.equal(area(E.bimLjMerge(a, b).ring), 540); assert.equal(area(E.bimLjMerge(b, a).ring), 540); assert.equal(JSON.stringify([a, b]), was);
});
test('one side runs past the other: an L', () => { const m = E.bimLjMerge(box(0, 0, 10, 30), box(10, 5, 8, 12)); assert.equal(m.ring.length, 8); assert.equal(area(m.ring), 396); assert.equal(m.share, 12); });
test('a hand apart, as cities draw them: still one', () => { const m = E.bimLjMerge(box(0, 0, 10, 30), box(10.12, 0.05, 8, 30)); assert.ok(m); assert.ok(Math.abs(area(m.ring) - 540) < 4, String(area(m.ring))); assert.equal(m.holes.length, 0); });
test('not side by side: across a street, only a corner in common, the same place far off', () => {
  assert.equal(E.bimLjMerge(box(0, 0, 10, 30), box(16, 0, 8, 30)), null); assert.equal(E.bimLjMerge(box(0, 0, 10, 10), box(10, 10, 8, 8)), null); assert.equal(E.bimLjMerge(box(0, 0, 10, 10), [[0, 0], [1, 1]]), null);
});
test('a U and the lot that closes it: the yard inside is a hole', () => {
  const m = E.bimLjMerge([[0, 0], [30, 0], [30, 20], [20, 20], [20, 10], [10, 10], [10, 20], [0, 20]], box(0, 20, 30, 10)); assert.equal(area(m.ring), 900); assert.equal(m.holes.length, 1); assert.equal(area(m.holes[0]), 100);
});
test('real lots in Philadelphia: every pair that merges has the area of the two, but for a strip no wider than the lines are apart', () => {
  let n = 0;
  for (const l of LOTS) {
    const kx = 111320 * Math.cos(l.at[0] * Math.PI / 180), R = l.PWD_PARCELS.features.filter((f) => f.geometry && f.geometry.type === 'Polygon' && f.geometry.coordinates.length === 1).map((f) => f.geometry.coordinates[0].map(([x, y]) => [(x - l.at[1]) * kx, -(y - l.at[0]) * 111132]));
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const m = E.bimLjMerge(R[i], R[j]); if (!m) continue; n++; const s = area(R[i]) + area(R[j]), t = area(m.ring) - m.holes.reduce((q, h) => q + area(h), 0); assert.ok(Math.abs(s - t) <= Math.max(1, m.share * E.BIM_LJ.near, s * 0.001), `${s} ${t} ${m.share}`); }
  }
  assert.ok(n > 20, 'pairs merged: ' + n);
});
test('on the page: joined, chosen, summed, and taken apart again', () => {
  const S = E.A3D_SLT; S.st = 'lots'; S.svc = { keep: { id: 'pid', address: 'addr', area: 'sqm' }, id: 'x', credit: '' }; S.zones = null; S.sel = 1;
  S.lots = [{ i: 1, rings: [{ pts: box(0, 0, 10, 30), hole: false }], p: { pid: '7', addr: '1 A St', sqm: 300 } }, { i: 2, rings: [{ pts: box(10, 0, 20, 30), hole: false }], p: { pid: '8', addr: '3 A St', sqm: 600 } }, { i: 3, rings: [{ pts: box(60, 0, 5, 5), hole: false }], p: {} }];
  assert.equal(E.bimLjJoin(1, 3), null); assert.equal(S.lots.length, 3); assert.equal(E.bimLjAsk(true), true); assert.equal(E.bimLjPress(1), true, 'the same one: nothing'); assert.equal(S.lots.length, 3); assert.equal(E.bimLjPress(2), true);
  const l = S.lots.find((x) => x.parts); assert.equal(S.lots.length, 2); assert.equal(S.sel, l.i); assert.equal(l.p.addr, '3 A St and 1 A St', 'the larger one first'); assert.equal(l.p.sqm, 900); assert.equal(l.lead.i, 2); assert.equal(E.bimLjPress(3), false, 'not asked for any more');
  assert.equal(E.bimLjApart(l.i), true); assert.deepEqual([...S.lots.map((x) => x.i)].sort(), [1, 2, 3]); assert.equal(E.bimLjApart(1), false); S.st = ''; S.lots = []; S.sel = -1;
});
test('two districts in one: said', () => { assert.match(E.bimLjMixHtml({ mix: ['RM-1', 'CMX-2'] }), /RM-1 and CMX-2/); assert.equal(E.bimLjMixHtml({}), ''); assert.equal(E.bimLjMixHtml(null), ''); });
test('a shape from a lot: closed, on the ground, chosen, one step to undo', () => {
  E.A3D.objs = []; const n = E.UNDO_STACK.length, id = E.bimLjShape(box(0, 0, 10, 30)), o = E.objById(id); assert.equal(o.t, 'sketch'); assert.equal(o.closed, true); assert.equal(o.pts.length, 4); assert.equal(E.A3D.sel, id); assert.equal(E.UNDO_STACK.length, n + 1); assert.equal(o.name, 'Lot shape 1'); assert.equal(E.bimLjShape(null), null);
});
test('two real lots in the middle of a block, merged: not a corner lot, the same coverage', async () => {
  const l = LOTS.find((q) => q.code === 'RSA-5'), S = E.A3D_SLT; serve(globalThis); E.A3D.objs = []; E.A3D.site = { sun: { lat: l.at[0], lon: l.at[1] } }; E.A3D.bimModel = null; assert.equal(await E.bimSltFrom(null), 'lots', S.err);
  const a = S.lots.find((x) => x.i === S.sel), was = E.bimSltLimits(a), all = S.lots.slice(); let n = 0; assert.equal(was.corner, false); assert.equal(was.cover, 75);
  for (const b of all) { if (b === a || E.bimSltLimits(b).corner || !E.bimLjMerge(E.bimSltOuter(a), E.bimSltOuter(b))) continue; const m = E.bimLjJoin(a.i, b.i), L = E.bimSltLimits(m); n++; assert.equal(L.corner, false); assert.equal(L.cover, 75); assert.equal(L.district, 'RSA-5'); S.lots = all.slice(); }
  assert.ok(n >= 2, 'pairs: ' + n); E.bimSltAct('close');
});
