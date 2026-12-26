// V390: drawing on a sheet, the pure part (src/js/engine/sheets/layout-draw.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const near = (a, b, e = 1e-3) => assert.ok(a.length ? a.every((v, i) => Math.abs(v - b[i]) < e) : Math.abs(a - b) < e, JSON.stringify(a) + ' is not ' + JSON.stringify(b));

test('V390 the letters AutoCAD uses start the tools', () => {
  for (const [s, k] of [['l', 'line'], ['PL', 'pline'], ['rec', 'rect'], ['c', 'circle'], ['T', 'text'], ['dim', 'dim'], ['mv', 'map'], ['zz', null]]) assert.equal(E.bimLdrAlias(s), k);
});
test('V390 a typed length: millimetres, or with its unit', () => {
  near(E.bimLdrLen('25'), 25); near(E.bimLdrLen('2.5cm'), 25); near(E.bimLdrLen('1"'), 25.4); near(E.bimLdrLen('1,5'), 1.5); near(E.bimLdrLen('0.5in'), 12.7);
  near(E.bimLdrLen('2', true), 50.8); near(E.bimLdrLen('20mm', true), 20); near(E.bimLdrTyped('line', '2<0', [0, 0], null, true), [50.8, 0]);
  assert.equal(E.bimLdrLen('abc'), null); assert.equal(E.bimLdrLen(''), null);
});
test('V390 what is typed after a point is the next point', () => {
  near(E.bimLdrTyped('line', '50', [10, 10], [110, 10]), [60, 10]);
  near(E.bimLdrTyped('line', '50', [10, 10], [10, 90]), [10, 60]);
  near(E.bimLdrTyped('line', '50<90', [10, 60], [0, 0]), [10, 10]);     // up the page, as angles are read
  near(E.bimLdrTyped('line', '40,20', [10, 60], null), [50, 40]);
  near(E.bimLdrTyped('rect', '60x40', [100, 100], [50, 160]), [40, 140]); // on the pointer's side
  near(E.bimLdrTyped('circle', '12', [10, 10], null), [22, 10]);
  assert.equal(E.bimLdrTyped('line', '50<', [0, 0], null), null);
  assert.equal(E.bimLdrTyped('line', '5', null, null), null);
});
test('V390 ortho, and the nearest point that can be caught', () => {
  assert.deepEqual(E.bimLdrOrtho([0, 0], [30, 8]), [30, 0]); assert.deepEqual(E.bimLdrOrtho([0, 0], [3, 8]), [0, 8]);
  const L = [[10, 10, 'end', null], [10.4, 10, 'mid', 'e3'], [50, 50, 'cen', null]];
  assert.equal(E.bimLdrCatch([10.25, 10], L, 2).kind, 'end', 'an end before a middle as near');
  assert.equal(E.bimLdrCatch([30, 30], L, 2), null);
  const r = E.bimLdrMake('rect', [[0, 0], [20, 10]]), P = E.bimLdrPoints([{ id: 'e1', ...r }]);
  assert.equal(P.length, 8); assert.ok(P.some((p) => p[0] === 10 && p[1] === 0 && p[2] === 'mid'));
});
test('V390 a polyline is its box and its points in it, so it moves and is sized like the rest', () => {
  const n = E.bimLdrMake('pline', [[10, 10], [30, 10], [30, 10], [30, 50]]);
  assert.deepEqual([n.x, n.y, n.w, n.h, n.pts.length], [10, 10, 20, 40, 3]);
  E.bimLdrPlinePts({ ...n, x: 110 }).forEach((p, i) => near(p, [[110, 10], [130, 10], [130, 50]][i]));
  assert.equal(E.bimLdrMake('pline', [[1, 1], [1, 1]]), null);
  assert.equal(E.bimLdrPtsValid([[0, 0], ['a', 1]]), null);
});
test('V390 the paper and a viewport: there and back, panned, and scaled about a point', () => {
  const F = { id: 'e1', t: 'map', x: 20, y: 20, w: 200, h: 100, den: 100, px: 5, py: -2 };
  near(E.bimLdrToView(F, [120, 70]), [5, -2]); near(E.bimLdrToView(F, [130, 60]), [6, -1]);
  near(E.bimLdrToPaper(F, E.bimLdrToView(F, [33, 44])), [33, 44]);
  const q = E.bimLdrToView(F, [60, 40]), S = { ...F, ...E.bimLdrScale(F, 50, [60, 40]) };
  assert.equal(S.den, 50); near(E.bimLdrToView(S, [60, 40]), q);
  near(E.bimLdrToView({ ...F, ...E.bimLdrPan(F, 10, 5) }, [70, 45]), q);
});
test('V390 a dimension goes across, up, or along, by where its line is put', () => {
  assert.deepEqual(E.bimLdrDimAt([0, 0], [100, 40], [50, -10]), { dk: 'h', off: -10 });
  assert.deepEqual(E.bimLdrDimAt([0, 0], [100, 40], [120, 20]), { dk: 'v', off: 120 });
  assert.equal(E.bimLdrDimAt([0, 0], [100, 40], [50, 25]).dk, 'al');
  assert.equal(E.bimLdrDimAt([0, 0], [100, 0], [300, 9]).dk, 'h');
  const n = E.bimLdrMake('dim', [[0, 0], [30, 40], [15, 20.5]]);
  near(E.bimLdrDimVal({ ...n, den: 100 }), 5);
  near(E.bimLdrDimVal({ ...n, dk: 'v', den: 100 }), 4);
  assert.ok(Math.abs(E.bimLdrDimLine({ x: 0, y: 0, w: -10, h: 0, dk: 'h', off: 5 }).deg) < 1e-6, 'its words are never upside down');
});
test('V390 a dimension reads the model, and stays on it when its viewport is panned, scaled or moved', () => {
  const F = { id: 'e1', t: 'map', src: 'plan:a', x: 0, y: 0, w: 200, h: 100, den: 100, px: 0, py: 0 };
  const d = { id: 'e2', ...E.bimLdrMake('dim', [[50, 50], [110, 50], [80, 40]], { frame: F }) };
  const L = E.bimLdrDimSync([F, d]); near(E.bimLdrDimVal(d), 6);
  Object.assign(F, E.bimLdrScale(F, 50, [100, 50])); F.x = 10;
  E.bimLdrDimSync(L);
  near(E.bimLdrDimVal(d), 6); near([d.x, d.w], [10, 120]); assert.equal(d.den, 50);
  d.w = 60; E.bimLdrDimSync(L); near(E.bimLdrDimVal(d), 3);   // dragged itself: it measures its new place
  E.bimLdrDimSync([d]); assert.equal(d.fr, undefined); near(E.bimLdrDimVal(d), 3);
});
test('V390 a view that looks at an angle is not measured; one from above is, its depth put right', () => {
  assert.equal(E.bimLdrFlat({ pitch: 0 }), 1); assert.equal(E.bimLdrFlat({ pitch: 0.6 }), null);
  near(E.bimLdrFlat({ pitch: 1.52 }), 1 / Math.sin(1.52), 1e-5);
});
test('V390 what a tool leaves, and nothing for a point clicked twice', () => {
  assert.deepEqual([E.bimLdrMake('circle', [[10, 10], [15, 10]]).w, E.bimLdrMake('circle', [[10, 10], [15, 10]]).x], [10, 5]);
  assert.equal(E.bimLdrMake('arrow', [[0, 0], [5, 5]]).a0, true);
  assert.equal(E.bimLdrMake('line', [[1, 1], [1, 1]]), null); assert.equal(E.bimLdrMake('map', [[0, 0], [5, 50]]), null);
});
test('V390 grips: an end, a corner, a dimension\'s line, a viewport\'s border with its view kept', () => {
  const l = E.bimLdrGripTo({ t: 'line', x: 0, y: 0, w: 10, h: 0 }, 0, [5, 5]); assert.deepEqual([l.x, l.y, l.w, l.h], [5, 5, 5, -5]);
  const r = E.bimLdrGripTo({ t: 'rect', x: 0, y: 0, w: 10, h: 10 }, 0, [-5, 2]); assert.deepEqual([r.x, r.y, r.w, r.h], [-5, 2, 15, 8]);
  const F = { t: 'map', x: 0, y: 0, w: 100, h: 100, den: 100, px: 0, py: 0 }, G = E.bimLdrGripTo(F, 2, [140, 120]);
  near(E.bimLdrToView(G, [30, 30]), E.bimLdrToView(F, [30, 30])); assert.equal(G.den, 100);
  assert.equal(E.bimLdrGripTo({ t: 'dim', x: 0, y: 0, w: 10, h: 0, dk: 'h', off: 5 }, 2, [3, 9]).off, 9);
  const p = E.bimLdrGripTo(E.bimLdrMake('pline', [[0, 0], [10, 0], [10, 10]]), 2, [10, 30]); near(E.bimLdrPlinePts(p)[1], [10, 0]);
});
test('V390 a box to the right takes what is in it, to the left what it touches', () => {
  const L = [['a', { x: 10, y: 10, w: 5, h: 5 }], ['b', { x: 18, y: 10, w: 20, h: 5 }]];
  assert.deepEqual(E.bimLdrBoxPick(L, [5, 5], [25, 25]), ['a']); assert.deepEqual(E.bimLdrBoxPick(L, [25, 25], [5, 5]), ['a', 'b']);
});
test('V390 a page keeps a polyline and a dimension, and a broken one is dropped', () => {
  const V = E.bimBobValid([{ id: 'e1', ...E.bimLdrMake('pline', [[0, 0], [10, 0], [10, 10]], { closed: true }) }, { id: 'e2', ...E.bimLdrMake('dim', [[10, 0], [0, 0], [5, 5]]) }, { id: 'e3', t: 'pline', x: 0, y: 0, w: 5, h: 5 }], []);
  assert.deepEqual(V.map((n) => n.t), ['pline', 'dim']); assert.equal(V[0].cl, true); assert.equal(V[1].w, -10); assert.equal(V[1].off, 5);
});
