// V381 (docs/work-orders/v381/SPEC.md): the height handle over the chosen building's roof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), W = 1160, H = 800;
E.el.cv = { width: W, height: H, clientWidth: W, clientHeight: H, getBoundingClientRect: () => ({ width: W, height: H, left: 0, top: 0 }) };
E.A3D.on = false; E.A3D.cam = { yaw: 0.7, pitch: 0.5, dist: 90, tx: 0, ty: 5, tz: 0 };
const V = () => E.camVecs(E.A3D.cam), B = { x0: 0, y0: 0, x1: W, y1: H };
const prism = (x, z, w, d, y0, y1) => { const R = [[x, z], [x, z + d], [x + w, z + d], [x + w, z]], n = 4; return { v: [...R.map((p) => [p[0], y0, p[1]]), ...R.map((p) => [p[0], y1, p[1]])], f: [R.map((_, i) => i), R.map((_, i) => 7 - i), ...R.map((_, i) => [i, n + i, n + (i + 1) % n, (i + 1) % n])] }; };
const solid = (id, m, more = {}) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], mesh: m, layer: 'model', ...more });
const join = (a, b) => ({ v: [...a.v, ...b.v], f: [...a.f, ...b.f.map((f) => f.map((i) => i + a.v.length))] });
const only = (...L) => { E.A3D.objs = L; E.A3D.sel = L[0].id; E.A3D.selSet = [L[0].id]; E.A3D.face = null; };
const top = (id) => E.objBBox(E.objById(id)).mx[1], base = (id) => E.objBBox(E.objById(id)).mn[1];
const place = (o) => { const P = E.bimObjScreenPoints(o, V(), W, H); return { P, k: E.bimRhPlace({ ids: [o.id], knob: E.bimShKnob(P, B) }, { P, B }, V(), W, H) }; };
/* presses the handle and drags it by dy pixels, Shift held so that nothing pulls */
const drag = (dy) => { const o = E.objById(E.A3D.sel), { k } = place(o), d = E.bimRhPress(k, [k.x, k.y], null); d.moved = true; E.setDrag(d); assert.ok(E.bimPushBegin(d, true)); d.free = true; E.bimPushApply([k.x, k.y + dy]); return d; };

test('it stands over the roof, clear of the building and of the turn knob, whichever way it is looked at', () => {
  const o = solid('a', prism(-10, -6, 20, 12, 0, 12)); only(o);
  for (let yaw = 0; yaw < 6.3; yaw += 0.3) for (const pitch of [0.05, 0.3, 0.6, 0.9, 1.2]) for (const dist of [70, 150]) {
    E.A3D.cam = { yaw, pitch, dist, tx: 0, ty: 5, tz: 0 }; const { P, k } = place(o), at = `${yaw} ${pitch} ${dist}`;
    assert.ok(k, at); const n = E.bimShKnob(P, B); assert.ok(E.bimShOff(E.bimShHull(P), k.x, k.y) > E.BIM_SH.pick, 'clear of the building ' + at); assert.ok(Math.hypot(k.x - n.x, k.y - n.y) > 2 * E.BIM_SH.pick, 'clear of the knob ' + at);
  }
  E.A3D.cam = { yaw: 0.7, pitch: 0.5, dist: 90, tx: 0, ty: 5, tz: 0 };
});
test('where there is no room over it, it stands beside it; where there is none at all, nowhere', () => {
  const P = [[100, 20, 5], [300, 20, 5], [300, 200, 5], [100, 200, 5]], b = { x0: 0, y0: 0, x1: 400, y1: 400 };
  let k = E.bimShTop(P, [200, 60], [0, -1], b, null); assert.deepEqual([k.x, k.y, k.stem], [334, 60, false]);
  k = E.bimShTop(P, [200, 60], [0, -1], { ...b, x1: 310 }, null); assert.deepEqual([k.x, k.stem], [66, false]);
  assert.equal(E.bimShTop(P, [200, 60], [0, -1], { x0: 90, y0: 0, x1: 310, y1: 400 }, null), null);
  k = E.bimShTop(P.map((p) => [p[0], p[1] + 100, 5]), [200, 160], [0, -1], b, { x: 200, y: 90 }); assert.equal(k.stem, false, 'the knob is there already');
  assert.equal(E.bimShTop([[100, 20, 5], [300, 20, -1], [300, 200, 5]], [200, 60], [0, -1], b, null), null, 'a corner behind the eye');
  assert.equal(E.bimShTop([[100, 20, 5], [105, 20, 5], [105, 30, 5]], [102, 22], [0, -1], b, null), null, 'too small');
});
test('what has one: a mass, a box; what has none: a ridge, two towers as high in one shape, a map building, a limit, a pinned one, a sketch', () => {
  const box = prism(-5, -5, 10, 10, 0, 9), ridge = { v: [[-5, 0, -5], [5, 0, -5], [5, 0, 5], [-5, 0, 5], [-5, 6, 0], [5, 6, 0]], f: [[0, 1, 2, 3], [0, 4, 5, 1], [2, 5, 4, 3], [0, 3, 4], [1, 5, 2]] };
  const has = (o) => { only(o); return E.bimRhTop(o); };
  const T = has(solid('m1', box)); assert.deepEqual([T.C[1], T.y0, T.y1], [9, 0, 9]);
  assert.ok(has({ id: 'b1', t: 'box', name: 'b1', pos: [0, 0, 0], prm: { Length: 10000, Width: 8000, Height: 6000 }, layer: 'model' }));
  assert.equal(has(solid('m2', ridge)), null); assert.equal(has(solid('m3', join(box, prism(20, -5, 10, 10, 0, 9)))), null);
  assert.ok(has(solid('m4', join(box, prism(20, -5, 10, 10, 0, 7)))), 'the higher of two');
  assert.equal(has(solid('m5', box, { context: { kind: 'building' } })), null); assert.equal(has(solid('m6', box, { envelope: true })), null); assert.equal(has(solid('m7', box, { locked: true })), null);
  assert.equal(has({ id: 's', t: 'sketch', name: 's', pos: [0, 0, 0], y: 0, closed: true, pts: [[0, 0], [5, 0], [5, 5]], layer: 'model' }), null);
});
test('dragged up, the roof goes with the pointer, and the base stays', () => {
  only(solid('a', prism(-10, -6, 20, 12, 0, 12))); const n = E.UNDO_STACK.length, d = drag(-60);
  assert.ok(top('a') > 13, String(top('a'))); assert.equal(base('a'), 0); assert.match(E.bimPushReadout(d), /^HEIGHT .*\+.* storeys?$/);
  const c = E.toScreen([0, top('a'), 0], V(), W, H), k = E.bimRhMoved(d.roof, c); assert.ok(Math.abs(k.y - (d.y0 - 60)) < 14, 'the handle is still under the pointer');
  E.setDrag(null); assert.equal(E.A3D.sel, 'a'); assert.equal(E.UNDO_STACK.length, n + 1);
});
test('what stands on it goes with it, and Escape puts both back', () => {
  only(solid('pod', prism(-10, -6, 20, 12, 0, 6)), solid('tow', prism(-5, -5, 8, 8, 6, 30)), solid('by', prism(30, -5, 8, 8, 0, 10))); const n = E.UNDO_STACK.length; let d = drag(-40);
  assert.ok(top('pod') > 6.5); assert.ok(Math.abs(base('tow') - top('pod')) < 1e-9); assert.ok(Math.abs(top('tow') - base('tow') - 24) < 1e-9); assert.equal(base('by'), 0);
  E.setDrag(null); E.bimPushBack(d); assert.deepEqual([top('pod'), base('tow'), E.A3D.face, E.UNDO_STACK.length], [6, 6, null, n]);
  d = drag(-40); const was = top('pod'); E.bimPushApply([d.x0, d.y0 + 5000]); assert.ok(top('pod') > 0 && top('pod') < was, 'never through its base'); assert.ok(Math.abs(base('tow') - top('pod')) < 1e-9, 'and the tower with it'); E.setDrag(null); E.bimPushBack(d);
});
test('it is not pulled level with what stands on it', () => {
  only(solid('pod', prism(-10, -6, 20, 12, 0, 6)), solid('tow', prism(-5, -5, 8, 8, 6, 30))); const d = drag(-10);
  assert.deepEqual([...d.upIds], ['tow']); assert.ok(!d.snaps.ht.T.some((t) => t.X && t.X.o.id === 'tow')); assert.ok(!d.snaps.pts.some((p) => p.P[1] === 30)); E.setDrag(null); E.bimPushBack(d);
});
test('the hand finds it, and it says what it does', () => {
  const o = solid('a', prism(-10, -6, 20, 12, 0, 12)); only(o); E.A3D.on = true; const { k } = place(o); E.A3D.gizmo = { ids: ['a'], knob: null, roof: k };
  const h = E.bimPickGizmo(k.x + 4, k.y - 4); assert.equal(h && h.kind, 'height'); assert.equal(E.bimPickGizmo(k.x + 30, k.y), null);
  assert.equal(E.bimGizmoHandleName(h), 'the height handle'); assert.match(E.bimGizmoHandleHint(h), /drag to make it taller or lower, click to type its height/); E.A3D.on = false;
});
