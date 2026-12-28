// V421 (docs/work-orders/v421/SPEC.md): marking up a page: what is kept, outlines, what is measured, and what follows its view.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine(), J = (v) => JSON.parse(JSON.stringify(v));
const mk = (o) => ({ id: 'e2', t: 'mk', k: 'cloud', x: 10, y: 10, w: 40, h: 20, ...o });
const one = (o) => { const L = X.bimBobValid([mk(o)], []); return L.length ? J(L[0]) : null; };

test('a markup is kept with its words, who and when, its status and its answers', () => {
  const n = one({ s: 'Move this wall', by: ' A  B ', at: '2026-12-28T20:00:00Z', st: 'acc', rp: [{ by: 'C', at: '2026-12-28T21:00:00Z', s: 'Done' }, { s: '  ' }, { st: 'rej' }, 4] });
  assert.equal(n.s, 'Move this wall'); assert.equal(n.by, 'A B'); assert.equal(n.st, 'acc'); assert.equal(n.col, '#d0021b');
  assert.deepEqual(n.rp, [{ by: 'C', at: '2026-12-28T21:00:00Z', s: 'Done' }, { by: '', at: '', st: 'rej' }]);
  assert.deepEqual(one(n), n);
});
test('what is not a markup is left out, and a bad part of one goes back to its kind', () => {
  assert.equal(one({ k: 'x' }), null); assert.equal(one({ k: 'pen' }), null); assert.equal(one({ k: 'area', pts: [[0, 0], [1, 1]] }), null);
  const n = one({ col: 'red"', at: 'today', st: 'open', by: 3, sw: 'x' }); assert.equal(n.col, '#d0021b'); assert.ok(!('at' in n) && !('st' in n) && !('by' in n)); assert.equal(n.sw, 0.5);
  assert.deepEqual(one({ k: 'cnt', pts: [[0, 0]] }).pts, [[0, 0]]);
});
test('markups are painted over everything, and the set keeps whether they print', () => {
  const L = X.bimBobPaint([mk({ id: 'e1' }), { id: 'e3', t: 'rect', x: 0, y: 0, w: 5, h: 5 }]); assert.deepEqual(J(L.map((q) => q.n.id)), ['e3', 'e1']);
  assert.equal(X.bimPresValid({ boards: [], order: [], mkoff: true }).mkoff, true); assert.ok(!('mkoff' in X.bimPresValid({ boards: [], order: [] })));
});
test('a cloud stands outwards whichever way it was drawn, in arcs of about the size asked', () => {
  const P = [[0, 0], [30, 0], [30, 12], [0, 12]], a = X.bimMkCloud(P, 6), b = X.bimMkCloud(P.slice().reverse(), 6);
  assert.equal((a.match(/A/g) || []).length, 14); assert.equal((b.match(/A/g) || []).length, 14); assert.ok(!/ 0 0 0 /.test(a + b));
});
test('a hand\'s line keeps its corners and loses the points between them', () => {
  const P = []; for (let i = 0; i <= 50; i++) P.push([i, 0]); for (let i = 1; i <= 50; i++) P.push([50, i]);
  assert.deepEqual(J(X.bimMkThin(P, 0.1)), [[0, 0], [50, 0], [50, 50]]); assert.ok(X.bimMkThin(Array.from({ length: 3000 }, (_, i) => [i, i % 2 * 5]), 0.1).length <= 400);
});
test('lengths and areas are the model\'s at the view\'s scale', () => {
  assert.equal(X.bimMkLong([[0, 0], [30, 0], [30, 40]], 100, 1), 7); assert.equal(X.bimMkWide([[0, 0], [30, 0], [30, 40], [0, 40]], 100, 1), 12); assert.ok(Math.abs(X.bimMkLong([[0, 0], [0, 40]], 100, 1.01) - 4.04) < 1e-9);
  assert.deepEqual(J(X.bimMkHalf([[0, 0], [10, 0], [10, 10]])), [10, 0]); assert.deepEqual(J(X.bimMkMid([[0, 0], [10, 0], [10, 4], [0, 4]])), [5, 2]);
});
test('what was measured through a view stays on it when the view is panned or takes another scale', () => {
  const F = { id: 'e1', t: 'map', x: 0, y: 0, w: 200, h: 100, src: 'plan:a', den: 100, px: 0, py: 0 };
  const n = X.bimMkMake('mklen', [[100, 50], [130, 50]], { frame: F, ky: 1 }); n.id = 'e2'; const L = [F, n]; X.bimMkSync(L);
  assert.equal(X.bimMkLong(X.bimLdrPlinePts(n), n.den, 1), 3); F.den = 50; X.bimMkSync(L);
  assert.ok(Math.abs(n.w - 60) < 1e-6 && n.den === 50 && Math.abs(X.bimMkLong(X.bimLdrPlinePts(n), n.den, 1) - 3) < 1e-6);
  F.px = 1; X.bimMkSync(L); assert.ok(Math.abs(n.x - 80) < 1e-6);
  n.x += 5; X.bimMkSync(L); const m = n.m.slice(); F.py = 1; X.bimMkSync(L); assert.ok(Math.abs(n.x - 85) < 1e-6 && Math.abs(n.m[0] - m[0]) < 1e-6);
  X.bimMkSync([n]); assert.ok(!n.fr && n.den === 50);
});
test('a callout\'s corner is dragged and what it points at stays; its point can be dragged alone', () => {
  const n = J(X.bimMkMake('mkcall', [[10, 60], [40, 20]], { s: 'x' })), g = X.bimLdrGrips(n); assert.equal(g.length, 5); assert.deepEqual(J(g[4]), [10, 60]);
  assert.deepEqual(J(X.bimLdrGrips(X.bimLdrGripTo(n, 0, [30, 10]))[4]), [10, 60]); assert.deepEqual(J(X.bimLdrGrips(X.bimLdrGripTo(n, 4, [5, 5]))[4]), [5, 5]);
});
test('the letters typed take the tools, and those that take many points say so', () => {
  assert.equal(X.bimLdrAlias('revcloud'), 'mkcloud'); assert.equal(X.bimLdrAlias('l'), 'line'); assert.ok(X.bimLdrMany('mkarea') && X.bimLdrMany('line') && !X.bimLdrMany('select') && !X.bimLdrMany('mknote'));
  const seen = {}; X.BIM_LDR_TOOLS.concat(X.BIM_MK_TOOLS).forEach((t) => t[2].forEach((a) => { assert.ok(!seen[a], a); seen[a] = 1; }));
});
test('the list as a table: quoted, and nothing in it a spreadsheet would run', () => {
  assert.equal(X.bimMkCsv([['a,b', 'say "x"', '=1+1', '-3.5', null]]), '"a,b","say ""x""",\'=1+1,-3.5,');
});
test('Comments is a tab beside a sheet, and not beside the model', () => {
  assert.ok(X.bimRpTabs({ sheet: true }).tabs.some((t) => t.id === 'comments')); assert.ok(!X.bimRpTabs({}).tabs.some((t) => t.id === 'comments'));
});
