// V393 (docs/work-orders/v393/SPEC.md parts 3 and 5): the right-click quick picks, and a paste that stacks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), A = E.A3D, W = 1160, H = 800;
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];   /* an empty page */
E.el.cv = { width: W, height: H, clientWidth: W, clientHeight: H, getBoundingClientRect: () => ({ width: W, height: H, left: 0, top: 0 }) };
A.on = false; A.cam = { yaw: 0.7, pitch: 0.6, dist: 120, tx: 0, ty: 0, tz: 0 };
const mesh = (x, z, w, d, y0, y1) => { const R = [[x, z], [x, z + d], [x + w, z + d], [x + w, z]]; return { v: [...R.map((p) => [p[0], y0, p[1]]), ...R.map((p) => [p[0], y1, p[1]])], f: [[0, 1, 2, 3], [7, 6, 5, 4], ...R.map((_, i) => [i, i + 4, (i + 1) % 4 + 4, (i + 1) % 4])] }; };
const mass = (id, x, z, w, d, y0, y1, more = {}) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], mesh: mesh(x, z, w, d, y0, y1), layer: A.activeLayer, ...more });
const set = (L, ...sel) => { A.objs = L; A.selSet = sel; A.sel = sel[0] || null; A.meshes = {}; E.A3D_HID.ids = {}; E.A3D_HID.n = 0; };
const box = (id) => { const b = E.objBBox(E.objById(id)); return [b.mn, b.mx].map((p) => p.map((v) => Math.round(v * 1000) / 1000)); };
const at = (p) => E.toScreen(p, E.camVecs(A.cam), W, H);
const room = (id, name, lv) => ({ id, t: 'room', name, pos: [0, 0, 0], pts: [[0, 0], [4, 0], [4, 4], [0, 4]], y: 0, levelId: lv, layer: A.activeLayer });

test('Select the same: only the ways that find one more, with their counts', () => {
  const L = [mass('Mass 1', 0, 0, 5, 5, 0, 9), mass('Mass 2', 9, 0, 5, 5, 0, 9), room('r1', 'Office_1', 'x'), room('r2', 'Office_2', 'x'), room('r3', 'Lobby', 'x')]; set(L);
  const R = E.bimSmLike([L[2]], L), g = (k) => R.find((r) => r.k === k); assert.equal(g('type').n, 3); assert.equal(g('room').n, 2); assert.deepEqual([...g('room').ids], ['r1', 'r2']); assert.match(g('room').t, /Office/); assert.equal(g('use'), undefined);
  assert.equal(E.bimSmLike([L[0]], L).find((r) => r.k === 'type').t, 'Kind: Masses'); assert.equal(E.bimSmLike(L, L).length, 0);
});
test('Choose all: a list for each way that tells them apart', () => {
  const L = [mass('a', 0, 0, 5, 5, 0, 9), mass('b', 9, 0, 5, 5, 0, 9), room('r1', 'Office_1', 'x')]; set(L); const R = E.bimSmGroups(L); assert.deepEqual([...R.map((r) => r.n)], [2, 1]); assert.equal(R[0].sep, true); assert.equal(E.bimSmGroups([L[0], L[1]]).length, 0);
});
test('Show only this: a wall keeps its openings, a door its wall, a room its tag', () => {
  const L = [{ id: 'w', bim: { type: 'wall' } }, { id: 'd', t: 'opening', bim: { hostWallId: 'w' } }, { id: 'r', t: 'room' }, { id: 't', t: 'roomtag', roomId: 'r' }, { id: 'x' }], k = (...i) => Object.keys(E.bimSmKeep(i, L)).sort().join(); assert.equal(k('w'), 'd,w'); assert.equal(k('d'), 'd,w'); assert.equal(k('r'), 'r,t'); assert.equal(k('x'), 'x');
});
test('Show only this, then Show all', () => { set([mass('a', 0, 0, 5, 5, 0, 9), mass('b', 9, 0, 5, 5, 0, 9), mass('c', 20, 0, 5, 5, 0, 9)], 'a'); assert.equal(E.bimSmOnly(['a']), 2); assert.equal(E.bimHidden(E.objById('b')), true); assert.equal(E.bimHidden(E.objById('a')), false); assert.equal(E.bimSmAll().length, 1); E.bimOmShowAll(); assert.equal(E.bimHidden(E.objById('b')), false); });
test('the menu: what is copied can be pasted, on a building on top; the last commands; the lot', () => {
  const k = (F) => E.bimOmRows(F).map((r) => r.k), t = (F, q) => (E.bimOmRows(F).find((r) => r.k === q) || {}).t, one = { n: 1, locked: 0, clip: true };
  assert.equal(t({ ...one, roof: true }, 'paste'), 'Paste on top'); assert.equal(t(one, 'paste'), 'Paste here'); assert.ok(!k({ n: 1, locked: 0 }).includes('paste')); assert.ok(k({ n: 0, clip: true }).includes('paste'));
  const last = [{ k: 'run:a', t: 'Again: A' }, { k: 'run:b', t: 'Again: B' }]; assert.deepEqual(k({ n: 0, last }).slice(-2), ['run:a', 'run:b']); assert.deepEqual(k({ ...one, last }).slice(-2), ['run:a', 'delete']);
  assert.deepEqual(k({ n: 0, lot: true }).slice(0, 4), ['lot', 'join', 'shape', 'mass']); assert.deepEqual(k({ n: 0, own: true }).slice(0, 3), ['shape', 'split', 'mass']); assert.ok(k({ n: 1, locked: 0, prop: true }).includes('shape')); assert.ok(k({ ...one, hidden: 3 }).includes('showall'));
});
test('where a paste lands: in the middle of the pointer; on a roof inside it, or over its middle when it is larger', () => {
  const b = (x, z, w, d) => ({ mn: [x, 0, z], mx: [x + w, 9, z + d] }), r = b(100, 0, 20, 20), f = (...a) => [...E.bimCbLand(...a)]; assert.deepEqual(f(b(0, 0, 10, 10), [50, 50], null), [45, 45]); assert.deepEqual(f(b(0, 0, 10, 10), [101, 10], r), [100, 5]);
  assert.deepEqual(f(b(0, 0, 20, 20), [117, 3], r), [100, 0], 'one as large is right over it'); assert.deepEqual(f(b(0, 0, 40, 10), [101, 10], r), [90, 5]);
  assert.equal(E.bimCbTop(b(100, 0, 10, 10), 9, [{ mn: [105, 9, 5], mx: [112, 30, 12] }]), 30); assert.equal(E.bimCbTop(b(100, 0, 5, 5), 9, [{ mn: [105, 9, 5], mx: [112, 30, 12] }]), 9);
});
test('Ctrl+C and Ctrl+V: on the ground, then on the building below, then on both', () => {
  set([mass('Mass 1', -10, -10, 20, 20, 0, 9)], 'Mass 1'); assert.equal(E.bimCbCopy(), 1); const n = E.UNDO_STACK.length;
  let p = at([40, 0, 16]), id = E.bimCbPaste(p[0], p[1])[0]; assert.deepEqual(box(id), [[30, 0, 6], [50, 9, 26]]); assert.equal(E.UNDO_STACK.length, n + 1); assert.equal(A.sel, id); assert.equal(E.objById(id).name, 'Mass 2');
});
test('a tower copied from its podium comes down to the ground on the ground', () => {
  set([mass('tow', -5, -5, 10, 10, 6, 30), mass('pod', -10, -10, 20, 20, 0, 6)], 'tow'); E.bimCbCopy(); const p = at([60, 0, -20]), id = E.bimCbPaste(p[0], p[1])[0]; assert.deepEqual(box(id), [[55, 0, -25], [65, 24, -15]]); assert.equal(E.objById('tow').mesh.v[0][1], 6);
});
test('a use the project does not have comes along, or finds the one of its name', () => {
  E.A3D_CB.uses = [{ id: 'zz', name: 'Observatory', color: '#123456' }]; assert.equal(E.bimCbUse('zz'), 'zz'); assert.ok(E.bimUsageById('zz')); const u = E.bimUsages()[0]; E.A3D_CB.uses = [{ id: 'yy', name: u.name }]; assert.equal(E.bimCbUse('yy'), u.id);
});
test('the keys: only plain Ctrl+C with something chosen, Ctrl+V with something copied', () => {
  set([mass('a', 0, 0, 5, 5, 0, 9)]); E.A3D_CB.L = []; const key = (key, m = {}) => E.bimCbKey({ key, ctrlKey: true, ...m }); assert.equal(key('c'), false); assert.equal(key('v'), false); A.sel = 'a'; A.selSet = ['a']; assert.equal(key('c', { shiftKey: true }), false); assert.equal(key('c', { ctrlKey: false }), false); assert.equal(key('c'), true); assert.equal(E.bimCbHas(), true); assert.equal(key('d'), false);
});
