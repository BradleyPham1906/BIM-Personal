// V376 (docs/work-orders/v376/SPEC.md): the simple handles, the side lengths, the menu's rows, one typed number.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const box = { x0: 0, y0: 0, x1: 1000, y1: 700 };

test('the kept choice: only "full" is the full set', () => {
  assert.equal(E.bimShRead('full'), 'full');
  for (const v of [null, undefined, '', 'simple', 'x']) assert.equal(E.bimShRead(v), 'simple');
});
test('the knob hangs under the lowest corner, clear of it, and never on the building', () => {
  const P = [[400, 300], [600, 300], [600, 400], [500, 450]], k = E.bimShKnob(P, box);
  assert.deepEqual([k.x, k.y], [500, 450 + E.BIM_SH.gap]);
  assert.ok(E.BIM_SH.gap > E.BIM_SH.pick, 'a press on the outline is not a press on the knob');
  assert.equal(E.bimShHit(k, 500, 450), false);
  assert.equal(E.bimShHit(k, k.x + 5, k.y - 5), true);
  assert.equal(E.bimShHit(null, 1, 1), false);
});
test('a level lowest side: the knob is under its middle', () => {
  assert.equal(E.bimShKnob([[400, 300], [600, 300], [600, 400], [400, 400]], box).x, 500);
});
test('no room below: above, then beside; none for a speck, or a selection that fills the drawing', () => {
  assert.equal(E.bimShKnob([[400, 500], [600, 500], [600, 690], [400, 690]], box).y, 500 - E.BIM_SH.gap);
  assert.equal(E.bimShKnob([[400, 5], [600, 5], [600, 690], [400, 690]], box).x, 600 + E.BIM_SH.gap);
  assert.equal(E.bimShKnob([[0, 0], [1000, 0], [1000, 700], [0, 700]], box), null);
  assert.equal(E.bimShKnob([[100, 100], [110, 110]], box), null);
  assert.equal(E.bimShKnob([], box), null);
});
test('it turns by 5 degrees, and freely with Shift', () => {
  const d = Math.PI / 180;
  assert.ok(Math.abs(E.bimShAngle(12 * d, false) - 10 * d) < 1e-9);
  assert.equal(E.bimShAngle(12 * d, true), 12 * d);
});
test('one typed number goes that far the way the drag is going', () => {
  const v = E.bimShAlong(3, -4, 10);
  assert.ok(Math.abs(v[0] - 6) < 1e-9 && Math.abs(v[1] + 8) < 1e-9);
  assert.equal(E.bimShAlong(0, 0, 10), null);
});
test('a body drag takes one number or two; a handle in a plane still takes two', () => {
  assert.equal(E.bimGizmoValueKind({ giz: true, gk: 'plane', body: true }), 'lenb');
  assert.equal(E.bimGizmoValueKind({ giz: true, gk: 'plane' }), 'len2');
  assert.equal(E.bimGizmoParseValue('lenb', '12').v.length, 1);
  assert.equal(E.bimGizmoParseValue('lenb', '12,5').v.length, 2);
  assert.ok(E.bimGizmoParseValue('len2', '12').error);
});

const rect = [[0, 0], [20, 0], [20, 10], [0, 10]];
test('sides: points along a straight one are joined', () => {
  assert.deepEqual(E.bimSdSides([[0, 0], [10, 0], [20, 0], [20, 10], [0, 10]]).map((s) => s.len).sort((a, b) => a - b), [10, 10, 20, 20]);
});
test('sides: the pieces of a circle are a curve; a rectangle and a hexagon have none', () => {
  const ring = (n) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 2 * Math.PI) * 10, Math.sin(i / n * 2 * Math.PI) * 10]);
  assert.ok(E.bimSdSides(ring(24)).every((s) => s.arc));
  assert.ok(E.bimSdSides(ring(6)).every((s) => !s.arc));
  assert.ok(E.bimSdSides(rect).every((s) => !s.arc));
});
const to = (p) => [p[0] * 10 + 100, p[1] * 10 + 100];
test('labels: from above every side has one, outside it, whichever way the ring runs', () => {
  for (const R of [rect, rect.slice().reverse()]) {
    const L = E.bimSdLabels(R, to, () => [0, 100, 0]);
    assert.equal(L.length, 4);
    for (const q of L) assert.ok(q.x < 100 || q.x > 300 || q.y < 100 || q.y > 200, `${q.x},${q.y} is off the building`);
  }
});
test('labels: from the side only the sides turned to the viewer; none for a short one; 12 at most', () => {
  const L = E.bimSdLabels(rect, to, (m) => [10 - m[0], 20, 100 - m[1]]);
  assert.deepEqual(L.map((q) => q.len), [20]);
  assert.equal(E.bimSdLabels(rect, (p) => [p[0], p[1]], () => [0, 1, 0]).length, 0);
  const comb = [];
  for (let i = 0; i < 10; i++) comb.push([i * 20, 0], [i * 20, 30], [i * 20 + 10, 30], [i * 20 + 10, 0]);
  comb.push([200, 0], [200, -40], [-10, -40], [-10, 0]);
  assert.equal(E.bimSdLabels(comb, to, () => [0, 1, 0]).length, 12);
});

const mass = { n: 1, locked: 0, mass: true, straight: true, storeys: 5, most: 200, face: true };
const row = (R, k) => R.find((r) => r.k === k);
test('the menu on a building has every row the design names', () => {
  assert.deepEqual(E.bimOmRows(mass).map((r) => r.k), ['clip', 'copy', 'turn', 'more', 'less', 'use', 'push', 'zoom', 'same', 'only', 'hide', 'lock', 'props', 'handles', 'delete']);
  assert.ok(E.bimOmRows(mass).every((r) => !r.off));
});
test('a row that cannot run says why', () => {
  assert.equal(row(E.bimOmRows({ ...mass, storeys: 1 }), 'less').off, 'It has one storey');
  assert.ok(row(E.bimOmRows({ ...mass, storeys: 200 }), 'more').off);
  assert.ok(row(E.bimOmRows({ ...mass, straight: false }), 'more').off);
  const L = E.bimOmRows({ ...mass, locked: 1 });
  for (const k of ['turn', 'more', 'less', 'use', 'push', 'delete']) assert.equal(row(L, k).off, 'It is locked', k);
  assert.equal(row(L, 'lock').t, 'Unlock');
  assert.equal(row(L, 'lock').off, '');
  assert.ok(row(E.bimOmRows({ ...mass, n: 2, mass: false }), 'push').off);
});
test('the menu on the ground: the lot first when one is there', () => {
  assert.deepEqual(E.bimOmRows({ n: 0, any: true, undo: true, hidden: 2 }).map((r) => r.k), ['mass', 'showall', 'fit', 'choose', 'undo']);
  assert.equal(E.bimOmRows({ n: 0, lot: true })[0].k, 'lot');
  assert.ok(row(E.bimOmRows({ n: 0 }), 'showall').off);
});
test('the arrow keys pass over a row that is off, and go round', () => {
  const R = [{ off: 'x' }, { off: '' }, { off: 'x' }, { off: '' }];
  assert.equal(E.bimOmStep(R, -1, 1), 1);
  assert.equal(E.bimOmStep(R, -1, -1), 3);
  assert.equal(E.bimOmStep(R, 1, 1), 3);
  assert.equal(E.bimOmStep(R, 3, 1), 1);
  assert.equal(E.bimOmStep([{ off: 'x' }], -1, 1), -1);
});
test('hidden is on screen only: the object is still in the model', () => {
  E.A3D.objs = [{ id: 'h1', t: 'box', name: 'B', pos: [0, 0, 0] }];
  E.A3D_HID.ids = { h1: 1 }; E.A3D_HID.n = 1;
  assert.equal(E.bimObjectVisibleOnLevel(E.A3D.objs[0]), false);
  assert.equal(E.A3D.objs.length, 1);
  assert.equal(E.bimOnLevel(E.A3D.objs[0]), true, 'a study and a print still have it');
  E.A3D_HID.ids = {}; E.A3D_HID.n = 0;
  assert.equal(E.bimObjectVisibleOnLevel(E.A3D.objs[0]), true);
  E.A3D.objs = [];
});
