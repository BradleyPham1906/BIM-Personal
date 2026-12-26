/* V384: a mass's floor lines and edges, its use's colour, the key, the quiet streets and the lot's card */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const near = (a, b) => Math.abs(a - b) < 1e-6;
const slab = (w, d, h) => E.padMesh([[0, 0], [w, 0], [w, d], [0, d]], 0, h);
const ell = (h) => E.padMesh(E.sketchCCW([[0, 0], [20, 0], [20, 8], [8, 8], [8, 20], [0, 20]]), 0, h);
const mass = (id, use, more) => Object.assign({ id, t: 'solid', name: id, pos: [0, 0, 0], mesh: slab(10, 10, 9), col: '#9fb7d6', layer: E.A3D.activeLayer }, use ? { usage: use } : {}, more || {});
const clear = () => { E.A3D.objs = []; E.A3D.bimModel = null; E.A3D.site = { name: 'Site' }; };

test('a floor at every storey above the ground, and one under a rest', () => {
  assert.deepEqual(E.bimFlLevels(0, 9, 3), [3, 6]);
  assert.deepEqual(E.bimFlLevels(0, 10, 3), [3, 6, 9]);
  assert.deepEqual(E.bimFlLevels(5, 8, 3), []);
  assert.deepEqual(E.bimFlLevels(0, 2, 3), []);
  assert.equal(E.bimFlLevels(0, 9, 0).length, 0);
  assert.ok(E.bimFlLevels(0, 5000, 1).length <= 200);
});
test('a floor line goes round the outline, no more and no less', () => {
  for (const [m, round] of [[slab(10, 6, 9), 32], [ell(9), 80]]) {
    const L = E.bimFlLines(m, 3); let len = 0;
    for (let i = 0; i < L.length; i += 6) { assert.ok(near(L[i + 1], L[i + 4]) && (near(L[i + 1], 3) || near(L[i + 1], 6))); len += Math.hypot(L[i] - L[i + 3], L[i + 2] - L[i + 5]); }
    assert.ok(near(len, 2 * round), String(len));
  }
});
test('a face with a notch is cut into its two parts', () => {
  const U = [[0, 0, 0], [9, 0, 0], [9, 6, 0], [6, 6, 0], [6, 2, 0], [3, 2, 0], [3, 6, 0], [0, 6, 0]];
  assert.deepEqual(E.bimFlCut(U, 4).map((s) => s.map((p) => p[0])), [[0, 3], [6, 9]]);
  assert.equal(E.bimFlCut(U, 1).length, 1);
  assert.equal(E.bimFlCut([[0, 3, 0], [1, 3, 0], [1, 3, 1]], 3).length, 0);
});
test('the edges once each, none across a flat face', () => {
  assert.equal(E.bimFlEdges(slab(10, 6, 9)).e.length / 6, 12);
  assert.equal(E.bimFlEdges(ell(9)).e.length / 6, 18);
});
test('what is kept beside a shape is not saved, and a new shape is worked out again', () => {
  const m = slab(10, 6, 9), s = JSON.stringify(m); E.bimFlLines(m, 3); E.bimFlEdges(m);
  assert.equal(JSON.stringify(m), s); assert.deepEqual(Object.keys(m).sort(), Object.keys(JSON.parse(s)).sort());
  const n = E.bimFlLines(m, 3).length; assert.equal(E.bimFlLines(m, 1.5).length, n / 2 * 5);
  m.v = slab(10, 6, 3).v; assert.equal(E.bimFlLines(m, 3).length, 0);
});
test('floors for a mass with a use; edges only without one; nothing for what is no mass', () => {
  clear(); const u = E.bimUsageById('use-res');
  assert.equal(E.bimFlFtf(mass('a', 'use-res')), u.ftf);
  assert.equal(E.bimFlFtf(mass('a')), 0);
  assert.equal(E.bimFlFtf(mass('a', 'use-res', { context: { kind: 'buildings' } })), -1);
  assert.equal(E.bimFlFtf(mass('a', 'use-res', { bim: { type: 'wall' } })), -1);
  assert.equal(E.bimFlFtf({ t: 'sketch', pts: [] }), -1);
});
test('a mass takes its use\'s colour, and again when it changes; a chosen colour stays', () => {
  clear(); const o = mass('a', 'use-res'), res = E.bimUsageById('use-res').color, off = E.bimUsageById('use-off').color;
  assert.ok(E.bimCdUse(o)); assert.equal(o.col, res);
  o.usage = 'use-off'; assert.ok(E.bimCdUse(o)); assert.equal(o.col, off);
  delete o.usage; E.bimCdUse(o); assert.equal(o.col, '#9fb7d6');
  o.col = '#123456'; o.usage = 'use-res'; assert.equal(E.bimCdUse(o), false); assert.equal(o.col, '#123456');
});
test('a use\'s new colour goes to its masses, not to one with its own', () => {
  clear(); const a = mass('a', 'use-res', { col: '#aa0000' }), b = mass('b', 'use-res', { col: '#123456' }); E.A3D.objs = [a, b];
  E.bimCdUseColour({ id: 'use-res', color: '#00bb00' }, '#AA0000');
  assert.deepEqual([a.col, b.col], ['#00bb00', '#123456']);
});
test('the key comes with the second use', () => {
  clear(); E.A3D.objs = [mass('a', 'use-res'), mass('b', 'use-res')]; assert.equal(E.bimCdKey().length, 0);
  E.A3D.objs.push(mass('c', 'use-off')); assert.deepEqual(E.bimCdKey().map((r) => r.n), [2, 1]);
  E.A3D.site.useColours = false; assert.equal(E.bimCdKey().length, 0);
});
test('a building part in a paler tone of its level\'s use; doors, windows and other objects as they were', () => {
  clear(); E.A3D.bimModel = { use: { all: 'use-res' }, levels: [{ guid: 'g1', name: 'L1' }] };
  const wall = { t: 'solid', bim: { building: true, ifcType: 'IFCWALL', level: 'g1' } }, use = E.bimUsageById('use-res').color;
  assert.equal(E.bimCdPart(wall, {}), E.bimCdPale(use, 0.3));
  assert.equal(E.bimCdPart({ t: 'solid', bim: { building: true, ifcType: 'IFCWINDOW', level: 'g1' } }, {}), null);
  assert.equal(E.bimCdPart(mass('a', 'use-res'), {}), null);
  E.A3D.site.useColours = false; assert.equal(E.bimCdPart(wall, {}), null); clear();
  assert.equal(E.bimCdPale('#000000', 0.5), '#808080');
});
test('streets are quiet over a map only, and never the one selected', () => {
  clear(); const s = { t: 'sketch', context: { kind: 'roads' } };
  assert.equal(E.bimCdStreet(s, 0), 1);
  E.A3D.site = { name: 'Site', sun: { lat: 39.95, lon: -75.16 }, map: { style: 'street' } };
  assert.ok(E.bimCdMapOn()); assert.ok(E.bimCdStreet(s, 0) < 1); assert.equal(E.bimCdStreet(s, 1), 1); assert.equal(E.bimCdStreet({ t: 'solid', context: { kind: 'buildings' } }, 0), 1);
  clear();
});
