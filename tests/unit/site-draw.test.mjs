/* V386: a lot drawn on the map (docs/work-orders/v386/SPEC.md). */
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), SQ = [[0, 0], [30, 0], [30, 20], [0, 20]], near = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t, a + ' is not ' + b);
const plain = (x) => JSON.parse(JSON.stringify(x));

test('a corner pressed twice, or the first again, is one corner', () => {
  assert.deepEqual(plain(E.bimDlRing([...SQ.slice(0, 2), [30, 0.01], ...SQ.slice(2), [0.02, 0]])), SQ);
  assert.deepEqual(plain(E.bimDlRing([])), []); assert.deepEqual(plain(E.bimDlRing([[1, 1], [1, 1]])), [[1, 1]]);
});
test('what is not a lot, and why', () => {
  assert.equal(E.bimDlWhy(SQ), ''); assert.equal(E.bimDlWhy([...SQ].reverse()), '');
  assert.equal(E.bimDlWhy([[0, 0], [20, 0], [20, 20], [10, 5], [0, 20]]), '', 'a lot can have a corner that points in');
  assert.equal(E.bimDlWhy(SQ.slice(0, 2)), 'few'); assert.equal(E.bimDlWhy([[0, 0], [30, 20], [30, 0], [0, 20]]), 'cross');
  assert.equal(E.bimDlWhy([[0, 0], [30, 0], [10, 0]]), 'cross', 'a side back over the one before'); assert.equal(E.bimDlWhy([[0, 0], [30, 0], [30, 20], [15, 0], [0, 20]]), 'cross', 'a corner on another side');
  assert.equal(E.bimDlWhy([[0, 0], [1, 0], [0, 1]]), 'small');
});
test('the next side: crossing one that is there, or closing', () => {
  const U = [[0, 0], [30, 0], [30, 20], [10, 20]];
  assert.equal(E.bimDlHits(U, [0, 20], false), false); assert.equal(E.bimDlHits(U, [15, -5], false), true);
  assert.equal(E.bimDlHits(U, [0, 0], true), false, 'closing on the first corner is not a crossing'); assert.equal(E.bimDlHits(U, [20, 20], false), true, 'back over itself');
  assert.equal(E.bimDlHits([[0, 0]], [5, 5], false), false);
});
test('the area does not depend on the way round', () => { near(E.bimDlArea(SQ), 600); near(E.bimDlArea([...SQ].reverse()), 600); });
test('a corner dragged keeps the others, whatever true north is', () => {
  for (const tn of [0, 17.5]) {
    E.A3D.site = { name: 'S', trueNorth: tn, sun: { trueNorth: tn } };
    const o = E.bimNewProperty(SQ[0], E.bimLegsFromRing(SQ)); o.drawn = true;
    assert.equal(E.bimDlDrag(o, 2, [35, 25]), true); const R = E.bimPropertyGeometry(o).ring;
    [[0, 0], [30, 0], [35, 25], [0, 20]].forEach((p, i) => { near(R[i][0], p[0], 1e-6); near(R[i][1], p[1], 1e-6); });
    assert.equal(E.bimDlDrag(o, 0, [2, 1]), true); near(E.bimPropertyGeometry(o).ring[0][0], 2, 1e-6); near(E.bimPropertyGeometry(o).ring[2][0], 35, 1e-6);
    const was = JSON.stringify(o); assert.equal(E.bimDlDrag(o, 0, [40, 60]), false, 'sides that would cross'); assert.equal(JSON.stringify(o), was, 'changes nothing');
  }
  E.A3D.site = { name: 'S' };
});
test('only a drawn lot has corners to drag', () => {
  const o = E.bimNewProperty(SQ[0], E.bimLegsFromRing(SQ)); assert.equal(E.bimDlCorners(o), null); assert.equal(E.bimDlDrag(o, 0, [1, 1]), false);
  o.drawn = true; assert.equal(E.bimDlCorners(o).length, 4); assert.equal(E.bimGetEditablePoints(o).kind, 'lot'); assert.equal(E.bimDlCorners({ t: 'solid' }), null);
});
test('the first side drawn is the front, and another can be chosen', () => {
  E.A3D_SLT.svc = E.BIM_SL_OWN; const L = E.bimSltRules({}, SQ, 600, [], null); assert.deepEqual([L.frontLeg, plain(L.run), L.sure], [0, [0], true]);
  assert.equal(E.bimSltRules({}, SQ, 600, [], 2).frontLeg, 2); E.A3D_SLT.svc = null;
});
test('the lots a drawn one is made of are not its neighbours', () => {
  const lot = (i, x, z, w = 15) => ({ i, p: {}, rings: [{ pts: [[x, z], [x + w, z], [x + w, z + 20], [x, z + 20]], hole: false }] }), mine = { i: 'drawn', drawn: true, p: {}, rings: [{ pts: SQ, hole: false }] };
  E.A3D_SLT.own = null; E.A3D_SLT.lots = [lot(1, 0, 0), lot(2, 15, 0), lot(3, 30, 0), mine]; assert.equal(E.bimSltNear(mine).length, 1); E.A3D_SLT.lots = [];
});
test('the picture is there only while a lot is drawn', () => {
  E.A3D.site = { name: 'S' }; assert.equal(E.bimMapSettings().style, 'off'); E.A3D_SLT.st = 'draw'; assert.equal(E.bimMapSettings().style, 'satellite');
  E.A3D.site.map = { style: 'street' }; assert.equal(E.bimMapSettings().style, 'satellite', 'the street map an address turns on shows no fences'); E.A3D.site.map = { style: 'custom', url: 'x' }; assert.equal(E.bimMapSettings().style, 'custom', 'a map of their own stays'); E.A3D.site.map = { style: 'street' }; E.A3D_SLT.st = ''; assert.equal(E.bimMapSettings().style, 'street'); E.A3D.site = { name: 'S' };
});
test('the prompt and the keys follow the corners', () => {
  const sk = (n) => ({ tool: 'lot', pts: SQ.slice(0, n), y: 0 });
  assert.match(E.bimPromptFor(sk(0)), /first corner, at the street/); assert.match(E.bimPromptFor(sk(2)), /type a length/); assert.match(E.bimPromptFor(sk(3)), /first one to close/);
  assert.equal(E.bimCanClose(sk(2)), false); assert.equal(E.bimCanClose(sk(3)), true);
});
