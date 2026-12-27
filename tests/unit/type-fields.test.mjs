// V393 (docs/work-orders/v393/SPEC.md part 2): a length, Tab, its angle; one side of a rectangle, Tab, the other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), T = (buf, at = '', other = '') => ({ active: true, buf, at, other }), wall = { tool: 'wall', pts: [[2, 3]], liveDir: [0, 1] }, rect = { tool: 'rect', pts: [[2, 3]] };
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];   /* an empty page */
const eq = (a, b) => assert.deepEqual({ ...a }, b), near = (a, b) => { assert.ok(a, 'nothing'); assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9, `${a} is not ${b}`); };
E.bimSetUnits ? E.bimSetUnits('m') : (E.A3D_UNITS.key = 'm');

test('Tab goes from the length to the angle and back, and keeps both', () => {
  let t = E.bimTyTab(T('5'), wall); eq(t, T('', 'ang', '5')); t.buf = '30'; t = E.bimTyTab(t, wall); eq(t, T('5', 'len', '30')); eq(E.bimTyTab(t, wall), T('30', 'ang', '5'));
});
test('Tab does nothing to a coordinate, before the first point, or for a tool with no second part', () => {
  for (const b of ['3,4', '@3,4', '5<45', '#1']) eq(E.bimTyTab(T(b), wall), T(b));
  eq(E.bimTyTab(T('5'), { tool: 'wall', pts: [] }), T('5')); eq(E.bimTyTab(T('5'), { tool: 'circle', pts: [[0, 0]] }), T('5'));
});
test('the point: counter-clockwise from the right, as AutoCAD reads it', () => {
  near(E.bimTyPoint(T('0', 'ang', '5'), wall), [7, 3]); near(E.bimTyPoint(T('90', 'ang', '5'), wall), [2, -2]); near(E.bimTyPoint(T('5', 'len', '180'), wall), [-3, 3]); near(E.bimTyPoint(T('-90', 'ang', '5'), wall), [2, 8]);
  near(E.bimTyPoint(T('30', 'ang', '5'), wall), E.bimParseCoordInput('@5<30', wall));
  near(E.bimTyPoint(T('', 'ang', '5'), wall), [2, 8]); assert.equal(E.bimTyPoint(T('-', 'ang', '5'), wall), null); assert.equal(E.bimTyPoint(T('', 'len', '30'), wall), null);
});
test('a rectangle: two sides, the way the pointer is', () => {
  let t = E.bimTyTab(T('5'), rect); eq(t, T('', 'd', '5')); t.buf = '4'; near(E.bimTyPoint(t, rect, { x: 9, z: 9 }), [7, 7]); near(E.bimTyPoint(t, rect, { x: 0, z: 0 }), [-3, -1]);
  t = E.bimTyTab(t, rect); eq(t, T('5', 'w', '4')); near(E.bimTyPoint(t, rect, { x: 9, z: 0 }), [7, -1]); assert.equal(E.bimTyPoint(T('', 'd', '5'), rect, null), null);
});
test('feet and inches in either field', () => {
  const k = E.A3D_UNITS.key; E.A3D_UNITS.key = 'ft-in';
  try { near(E.bimTyPoint(T('0', 'ang', "10'-6\""), wall), [2 + 10.5 * 0.3048, 3]); near(E.bimTyPoint(T("8'", 'd', '10'), rect, { x: 9, z: 9 }), [2 + 0.254, 3 + 8 * 0.3048]); } finally { E.A3D_UNITS.key = k; }
});
test('which keys go in, and Backspace out of an empty field', () => {
  assert.ok(E.bimTyTakes(T('', 'ang', '5'), '-') && E.bimTyTakes(T('', 'ang', '5'), '.')); assert.ok(!E.bimTyTakes(T('', 'ang', '5'), '<') && !E.bimTyTakes(T('', 'ang', '5'), "'") && !E.bimTyTakes(T('', 'd', '5'), ',')); assert.ok(E.bimTyTakes(T('5', 'd', '5'), "'"));
  eq(E.bimTyBack(T('45', 'ang', '5')), T('4', 'ang', '5')); eq(E.bimTyBack(T('4', 'ang', '5')), T('', 'ang', '5')); eq(E.bimTyBack(T('', 'ang', '5')), T('5')); assert.equal(E.bimTyBack(T('5')).active, false); eq(E.bimTyBack(T('52')), T('5'));
});
test('the words by the pointer and in the prompt', () => {
  assert.equal(E.bimTySay(T('4', 'ang', '5')), '5 < 4_\u00b0'); assert.equal(E.bimTySay(T('5', 'len', '45')), '5_ < 45\u00b0'); assert.equal(E.bimTySay(T('', 'd', '5')), '5 \u00d7 _');
  assert.match(E.bimTyNext(T('5'), wall), /Tab: the angle/); assert.match(E.bimTyNext(T('4', 'ang', '5'), wall), /the length/); assert.match(E.bimTyNext(T('5'), rect), /the other side/); assert.equal(E.bimTyNext(T('3,4'), wall), '');
});
test('the keys place the point and leave nothing typed', () => {
  E.A3D.on = true; E.A3D.objs = []; E.A3D.sk = { tool: 'poly', pts: [[0, 0]], y: 0, hover: { x: 3, z: 0 }, liveDir: [1, 0] }; E.bimTySet({ active: true, buf: '5' });
  const key = (key, m = {}) => E.bimTyKey({ key, ...m }); assert.equal(key('Tab'), true); key('9'); key('0'); assert.equal(key('x'), true); assert.equal(E.A3D_TYPING.buf, '90'); assert.equal(key('Enter'), true);
  near(E.A3D.sk.pts[1], [0, -5]); assert.equal(E.A3D_TYPING.active, false); assert.equal(E.A3D_TYPING.at, ''); assert.equal(key('Tab'), false, 'Tab is the page\'s when nothing is typed'); E.A3D.sk = null;
});
