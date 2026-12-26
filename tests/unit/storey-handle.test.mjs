// V388 (docs/work-orders/v388/SPEC.md): the storeys bar beside the height handle, and the keys [ and ].
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), W = 1160, H = 800;
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];   /* an empty page */
E.el.cv = { width: W, height: H, clientWidth: W, clientHeight: H, getBoundingClientRect: () => ({ width: W, height: H, left: 0, top: 0 }) };
E.A3D.cam = { yaw: 0.7, pitch: 0.5, dist: 90, tx: 0, ty: 5, tz: 0 };
const V = () => E.camVecs(E.A3D.cam), B = { x0: 0, y0: 0, x1: W, y1: H }, ctx = { save() {}, restore() {}, measureText: (t) => ({ width: t.length * 7 }) };
const prism = (x, z, w, d, y0, y1) => { const R = [[x, z], [x, z + d], [x + w, z + d], [x + w, z]], n = 4; return { v: [...R.map((p) => [p[0], y0, p[1]]), ...R.map((p) => [p[0], y1, p[1]])], f: [R.map((_, i) => n - 1 - i), R.map((_, i) => n + i), ...R.map((_, i) => [i, (i + 1) % n, n + (i + 1) % n, n + i])] }; };
const solid = (id, m, more = {}) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], mesh: m, layer: 'model', ...more });
const only = (...L) => { E.A3D.objs = L; E.A3D.sel = L[0].id; E.A3D.selSet = [L[0].id]; E.A3D.face = null; };
const top = (id) => E.objBBox(E.objById(id)).mx[1], base = (id) => E.objBBox(E.objById(id)).mn[1], later = () => new Promise((r) => setTimeout(r, 0));
const gizmo = () => { const o = E.objById(E.A3D.sel), P = E.bimObjScreenPoints(o, V(), W, H), g = { ids: [o.id], knob: E.bimShKnob(P, B) }; g.roof = E.bimRhPlace(g, { P, B }, V(), W, H); g.storeys = E.bimSyAt(ctx, g, { P, B }); g.P = P; return g; };
const key = (k, more = {}) => E.bimSyKey({ key: k, ...more });

test('it stands beside the height handle, never on the building, its handle or the turn knob', () => {
  only(solid('a', prism(-10, -6, 20, 12, 0, 12))); let n = 0, right = 0;
  for (let yaw = 0; yaw < 6.3; yaw += 0.3) for (const pitch of [0.05, 0.3, 0.6, 0.9, 1.2]) for (const dist of [70, 150]) {
    E.A3D.cam = { yaw, pitch, dist, tx: 0, ty: 5, tz: 0 }; const g = gizmo(), s = g.storeys, at = `${yaw} ${pitch} ${dist}`; n++;
    assert.ok(s, at); const h = E.bimShHull(g.P);
    for (let x = 0; x <= s.w; x += 6) for (const y of [0, s.h]) assert.ok(E.bimShOff(h, s.x + x, s.y + y) >= E.BIM_SY.clear - 1e-6, 'clear of the building ' + at);
    assert.ok(!E.bimSyNear(s, g.knob.x, g.knob.y, E.BIM_SH.pick), 'clear of the knob ' + at); assert.ok(!E.bimSyNear(s, g.roof.x, g.roof.y, E.BIM_SH.pick), 'clear of the handle ' + at);
    if (s.x > g.roof.x) right++;
  }
  assert.ok(right > n / 2, 'most often on its right'); E.A3D.cam = { yaw: 0.7, pitch: 0.5, dist: 90, tx: 0, ty: 5, tz: 0 };
});
test('no room on one side, it goes to the other; with no handle, over the outline, past its side lengths; no room at all, nowhere', () => {
  const P = [[100, 200, 5], [300, 200, 5], [300, 400, 5], [100, 400, 5]], b = { x0: 0, y0: 0, x1: 500, y1: 500 }, k = { x: 200, y: 166, ax: 200, ay: 230, stem: true };
  assert.ok(E.bimSyPlace(P, k, null, b, null, 130).x > 200); assert.ok(E.bimSyPlace(P, k, null, { ...b, x1: 310 }, null, 130).x < 60);
  let s = E.bimSyPlace(P, k, null, { ...b, x0: 95, x1: 305 }, null, 130); assert.ok(s.y + s.h < 166 - E.BIM_SH.pick, 'over the handle');
  s = E.bimSyPlace(P, null, [200, 200], b, null, 130); assert.equal(s.x, 135); assert.ok(s.y + s.h <= 200 - E.BIM_SY.alone && s.y + s.h > 165, 'just over the outline');
  s = E.bimSyPlace(P.map((p) => [p[0], p[1] - 195, 5]), null, [200, 5], b, null, 130); assert.ok(s && s.x >= 300 + E.BIM_SY.alone, 'beside it');
  const kn = { x: 200, y: 434 }; s = E.bimSyPlace(P, k, null, b, kn, 130, (q) => q.y > 400); assert.ok(s.y > 400 && !E.bimSyNear(s, 200, 434, 20), 'something lies over the drawing there: by the turn knob');
  s = E.bimSyPlace(P, k, null, b, { x: 200, y: 160 }, 130, (q) => q.y > 400); assert.ok(s.y >= 410 && s.y < 440, 'the knob is up there too: under the building');
  assert.equal(E.bimSyPlace(P, k, null, b, kn, 130, () => false), null);
  assert.equal(E.bimSyPlace(P, null, [200, 200], { x0: 90, y0: 190, x1: 310, y1: 410 }, null, 130), null); assert.equal(E.bimSyPlace([[100, 200, 5], [300, 200, -1], [300, 400, 5]], k, null, b, null, 130), null, 'a corner behind the eye');
});
test('its parts take a finger, and end where it ends', () => {
  const s = { x: 100, y: 50, w: 130, h: 26 }; assert.deepEqual([102, 165, 228, 97, 233].map((x) => E.bimSyPart(s, x, 60)), ['less', 'n', 'more', null, null]);
  assert.equal(E.bimSyPart(s, 110, 42), 'less'); assert.equal(E.bimSyPart(s, 110, 40), null); assert.ok(E.BIM_SY.h + 2 * E.BIM_SY.padY >= 44);
  assert.deepEqual(['7', ' 12 ', '0', '3.5', '201', 'x', ''].map((t) => E.bimSyTyped(t, 200).n || 0), [7, 12, 0, 0, 0, 0, 0]);
});
test('a mass that goes straight up has it; one that is locked, tapered, a map building or a wall has not', () => {
  const box = prism(-5, -5, 10, 10, 0, 9), cone = prism(-5, -5, 10, 10, 0, 9); cone.v = cone.v.map((p) => p[1] ? [p[0] / 2, p[1], p[2] / 2] : p); const has = (o) => { only(o); return gizmo().storeys; };
  assert.equal(has(solid('m1', box)).n, 3); assert.equal(has(solid('m2', cone)), null); assert.equal(has(solid('m3', box, { locked: true })), null); assert.equal(has(solid('m4', box, { context: { kind: 'building' } })), null);
});
test('the hand finds each part, before the handles, and is told what it does', () => {
  only(solid('a', prism(-10, -6, 20, 12, 0, 12))); E.A3D.on = true; const g = E.A3D.gizmo = gizmo(), s = g.storeys, h = E.bimPickGizmo(s.x + s.w - 5, s.y + 5);
  assert.deepEqual([h.kind, h.part, E.bimGizmoHoverKey(h), E.bimGizmoHandleName(h)], ['storeys', 'more', 'storeys:more', '']); assert.match(E.bimGizmoHandleHint(h), /One storey more.*key is \]/); assert.equal(E.bimPickGizmo(g.roof.x, g.roof.y).kind, 'height');
});
test('a press counts when it is let go on it; the bar then waits where it is, until the pointer or the view goes', async () => {
  only(solid('a', prism(-10, -6, 20, 12, 0, 12))); const n = E.UNDO_STACK.length; let s = gizmo().storeys; const xy = [s.x + s.w - 10, s.y + 10], press = () => { const d = E.bimSyPress(gizmo().storeys, 'more', xy, null); E.setDrag(d); return d; }, up = (d) => { E.setDrag(null); E.bimSyUp(d); };
  let d = press(); assert.equal(top('a'), 12); up(d); assert.equal(top('a'), 15); assert.equal(base('a'), 0); up(press()); assert.equal(top('a'), 18); assert.equal(E.UNDO_STACK.length, n + 1, 'a run of presses is one undo step');
  let t = gizmo().storeys; assert.deepEqual([t.x, t.y, t.n], [s.x, s.y, 6]); E.bimSyLet(xy); assert.equal(gizmo().storeys.y, s.y, 'still under the pointer'); E.bimSyLet([5, 5]); assert.ok(gizmo().storeys.y < s.y - 5, 'it goes up with the roof');
  up(press()); E.A3D.cam.yaw += 0.1; assert.notEqual(gizmo().storeys.y, s.y, 'the view has turned'); E.A3D.cam.yaw -= 0.1; const h = top('a');
  d = press(); E.bimSyMove(d, [5, 5]); up(d); assert.equal(top('a'), h, 'let go beside it: nothing'); await later();
});
test('] adds a storey and [ takes one away, on one or on several in one undo step', async () => {
  only(solid('a', prism(-10, -6, 20, 12, 0, 12)), solid('b', prism(30, -6, 10, 10, 0, 6))); E.A3D_MN.id = ''; const n = E.UNDO_STACK.length;
  assert.equal(key(']'), true); await later(); assert.deepEqual([top('a'), top('b')], [15, 6]); key('['); key('['); await later(); assert.equal(top('a'), 9); assert.equal(E.UNDO_STACK.length, n + 1);
  E.A3D.selSet = ['a', 'b']; key(']'); await later(); assert.deepEqual([top('a'), top('b')], [12, 9]); assert.equal(E.UNDO_STACK.length, n + 2);
  key('['); key('['); key('['); await later(); assert.deepEqual([top('a'), top('b')], [3, 3], 'the lower one stops at one storey'); assert.equal(E.UNDO_STACK.length, n + 2);
});
test('a bracket by AltGr is one; with Ctrl, while drawing, or with nothing chosen it is not ours', async () => {
  only(solid('a', prism(-10, -6, 20, 12, 0, 12))); assert.equal(key(']', { ctrlKey: true }), false); assert.equal(key(']', { ctrlKey: true, altKey: true, getModifierState: () => true }), true); await later(); assert.equal(top('a'), 15);
  E.A3D.sk = { tool: 'wall', pts: [] }; assert.equal(key(']'), false); E.A3D.sk = null; assert.equal(key('a'), false); E.A3D.sel = null; E.A3D.selSet = []; assert.equal(key(']'), false); assert.equal(E.bimSyHas(), false);
});
test('what stands on it goes with it', async () => {
  only(solid('pod', prism(-10, -6, 20, 12, 0, 6)), solid('tow', prism(-5, -5, 8, 8, 6, 30))); key(']'); await later();
  assert.deepEqual([top('pod'), base('tow'), top('tow')], [9, 9, 33]); E.A3D.selSet = ['pod', 'tow']; key('['); await later(); assert.deepEqual([top('pod'), base('tow'), top('tow')], [6, 6, 27]);
});
