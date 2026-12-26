// V378 (docs/work-orders/v378/SPEC.md): what a dragged building catches, the corners and midpoints of the others.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
/* an upright shape on a ring of [x, z], from y0 to y1; tops[i] lifts one corner of the roof */
const prism = (R, y0, y1, tops = {}) => {
  const n = R.length, v = [...R.map((p) => [p[0], y0, p[1]]), ...R.map((p, i) => [p[0], tops[i] ?? y1, p[1]])];
  return { v, f: [R.map((_, i) => n - 1 - i), R.map((_, i) => n + i), ...R.map((_, i) => [i, (i + 1) % n, n + (i + 1) % n, n + i])] };
};
const rect = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
const solid = (id, mesh, pos = [0, 0, 0], more = {}) => ({ id, t: 'solid', name: id, pos, mesh, layer: 'model', ...more });
const at = (L, kind, y) => L.filter((p) => p[3] === kind && Math.abs(p[1] - y) < 1e-9).map((p) => [+p[0].toFixed(6), +p[2].toFixed(6)].join()).sort();
const setup = (objs, ids) => { E.A3D.objs = objs; return E.bimGizmoSnapSetup(ids); };

test('a block has four corners and four midpoints, at its base and its roof, where it stands', () => {
  const L = E.bimDgPoints(solid('a', prism(rect(0, 0, 10, 6), 0, 12), [100, 3, -50]));
  assert.equal(L.length, 16);
  for (const y of [3, 15]) {
    assert.deepEqual(at(L, 'end', y), ['100,-44', '100,-50', '110,-44', '110,-50']);
    assert.deepEqual(at(L, 'mid', y), ['100,-47', '105,-44', '105,-50', '110,-47']);
  }
  assert.deepEqual([...new Set(L.map((p) => p[4]))].sort(), ['Corner', 'Midpoint']);
});
test('an L has six of each; points along a straight side are not corners', () => {
  const ring = [[0, 0], [5, 0], [10, 0], [10, 4], [4, 4], [4, 9], [0, 9]], L = E.bimDgPoints(solid('l', prism(ring, 0, 9)));
  assert.equal(at(L, 'end', 0).length, 6);
  assert.deepEqual(at(L, 'mid', 0), ['0,4.5', '10,2', '2,9', '4,6.5', '5,0', '7,4']);
});
test('a round tower has none: its sides are pieces of one curve', () => {
  const ring = Array.from({ length: 36 }, (_, i) => [10 * Math.cos(i * Math.PI / 18), 10 * Math.sin(i * Math.PI / 18)]);
  assert.equal(E.bimDgPoints(solid('c', prism(ring, 0, 9))).length, 0);
});
test('a sloped roof gives its own corners, not a cut a centimetre lower', () => {
  const L = E.bimDgPoints(solid('s', prism(rect(0, 0, 10, 6), 0, 12, { 0: 9, 3: 9 })));   /* 9 m at x = 0, 12 m at x = 10 */
  assert.equal(at(L, 'end', 0).length, 4);
  assert.deepEqual(at(L, 'end', 12), ['10,0', '10,6']);
  assert.deepEqual(at(L, 'mid', 12), ['10,3']);
});
test('a mesh of many faces, and a flat one, are left alone', () => {
  const many = prism(rect(0, 0, 1, 1), 0, 3); many.f = Array(E.BIM_DG.faces + 1).fill(many.f[0]);
  assert.equal(E.bimDgPoints(solid('m', many)).length, 0);
  assert.equal(E.bimDgPoints(solid('f', prism(rect(0, 0, 1, 1), 0, 0.01))).length, 0);
});
test('a drag looks for the others, never for itself; the nearest first', () => {
  const box = () => prism(rect(0, 0, 10, 6), 0, 12), s = setup([solid('far', box(), [500, 0, 0]), solid('me', box()), solid('near', box(), [20, 0, 0])], ['me']);
  assert.equal(s.src.length, 16);
  assert.equal(s.tgt.length, 32);
  assert.ok(s.tgt.slice(0, 16).every((p) => p[0] >= 20 && p[0] <= 30), 'near before far');
  assert.ok(!s.tgt.some((p) => p[0] < 20));
});
test('a wall is still taken by its line, and a column by its middle', () => {
  const s = setup([solid('w', prism(rect(0, 0, 10, 0.3), 0, 3), [0, 0, 0], { bim: { centerline: [[0, 0.15], [10, 0.15]], baseY: 0 } }), solid('b', prism(rect(20, 0, 10, 6), 0, 12))], ['w']);
  assert.deepEqual(s.src.map((p) => [p[0], p[2]]), [[0, 0.15], [10, 0.15]]);
  const c = setup([solid('k', prism(rect(0, 0, 0.4, 0.4), 0, 3), [0, 0, 0], { bim: { center: [0.2, 0.2], baseY: 0 } }), solid('b', prism(rect(20, 0, 10, 6), 0, 12))], ['k']);
  assert.deepEqual(c.src.map((p) => [p[0], p[2]]), [[0.2, 0.2]]);
});
test("a lot's corners and the middles of its sides are caught too, not the middle of an arc", () => {
  const lot = { id: 'lot', t: 'sketch', name: 'Lot', y: 0, closed: true, layer: 'model', pts: rect(-5, -5, 40, 30), bulges: [0, 0.4, 0, 0] };
  const s = setup([solid('me', prism(rect(0, 0, 10, 6), 0, 12)), lot], ['me']);
  assert.deepEqual(at(s.tgt, 'end', 0), ['-5,-5', '-5,25', '35,-5', '35,25']);
  assert.deepEqual(at(s.tgt, 'mid', 0), ['-5,10', '15,-5', '15,25']);
});
test('OSNAP says which are looked for', () => {
  const O = [solid('me', prism(rect(0, 0, 10, 6), 0, 12)), solid('b', prism(rect(20, 0, 10, 6), 0, 12))];
  E.A3D_OSNAP.mid = false;
  try { const s = setup(O, ['me']); assert.equal(s.tgt.length, 8); assert.ok(s.tgt.every((p) => p[3] === 'end')); } finally { E.A3D_OSNAP.mid = true; }
});
test('buildings in line meet at several points: a corner is said before a middle, then the nearest to the eye, then to the pointer', () => {
  const c = (kind, x, deep = 50, v = [1, 0, 0]) => ({ kind, at: [x, 0, deep], v }), to = (p) => [p[0], 0, p[2]];
  const mid = c('mid', 5), near = c('end', 8), far = c('end', 0), other = c('end', 5, 50, [2, 0, 0]), behind = c('end', 6, 70);
  assert.equal(E.bimDgSay(mid, [mid, far, near, other], [6, 0], to), near);
  assert.equal(E.bimDgSay(mid, [mid, other], [6, 0], to), mid, 'another move is another catch');
  assert.equal(E.bimDgSay(behind, [behind, far], [6, 0], to), far, 'not the one the building hides, though the pointer is nearer to it');
  assert.equal(E.bimDgSay(far, [near, far], null, to), far, 'with no pointer, the closest catch');
  assert.equal(E.bimDgSay(mid, [mid, near], null, to), near);
});
test('a line with no points, and an object with nothing to catch, do not stop a drag', () => {
  const s = setup([solid('me', prism(rect(0, 0, 10, 6), 0, 12)), { id: 'e', t: 'sketch', name: 'Empty', layer: 'model', pts: [] }, { id: 'n', t: 'note', name: 'Note', layer: 'model' },
    solid('hollow', { v: [], f: [] }), solid('b', prism(rect(20, 0, 10, 6), 0, 12))], ['me']);
  assert.equal(s.tgt.length, 16);
});
test('among thousands, the nearest are kept, and streets drawn on the map do not crowd the buildings out', () => {
  const box = () => prism(rect(0, 0, 10, 6), 0, 12), cap = E.A3D_GIZ.snapTgt;
  const street = { id: 'st', t: 'sketch', name: 'Streets', y: 0, closed: false, layer: 'model', pts: Array.from({ length: cap + 500 }, (_, i) => [i, 40]) };
  const s = setup([street, ...Array.from({ length: 900 }, (_, i) => solid('b' + i, box(), [(900 - i) * 20, 0, 0])), solid('me', box())], ['me']);
  assert.equal(s.tgt.length, cap);
  const roofs = s.tgt.filter((p) => p[1] === 12).map((p) => p[0]);
  assert.ok(roofs.includes(20), 'the building next to it');
  assert.ok(Math.max(...roofs) < 900 * 20, 'not the farthest');
});
