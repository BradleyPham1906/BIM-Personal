/* design-bodies.test.mjs -- V366 (docs/work-orders/v366/SPEC.md): the design's bodies. The cases of the phase's work orders
   (docs/work-orders/v366/v366.test.mjs, kept there as its record) loaded with the engine; then one podium and tower as masses
   and as the building BimCraft's own core makes of them: the same sun, wind and shadows, a roof that is no floor area, the
   kept results and the colours (C-10 to C-16). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { loadEngine } from './helpers/engine.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const X = loadEngine();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not in the engine'); return X[n]; };

const box = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], P = box(0, 0, 40, 30), T = box(5, 5, 20, 20);
const L9 = [{ elev: 0, h: 4.5, rings: [P] }, ...Array.from({ length: 8 }, (_, i) => ({ elev: 4.5 + 3.1 * i, h: 3.1, rings: [T] }))];
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= (e || 1e-6), a + ' is not ' + b);
const prism = (r, y0, y1) => { const n = r.length; return { v: [...r.map((p) => [p[0], y0, p[1]]), ...r.map((p) => [p[0], y1, p[1]])], f: [r.map((_, i) => i), r.map((_, i) => 2 * n - 1 - i), ...r.map((_, i) => [i, n + i, n + (i + 1) % n, (i + 1) % n])] }; };
const triArea = (v, t) => { const [a, b, c] = t.map((i) => v[i]), u = [0, 1, 2].map((k) => b[k] - a[k]), w = [0, 1, 2].map((k) => c[k] - a[k]); return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; };

test('WO-01 bimDbSame: one outline from any first corner and either way round', () => {
  const f = fn('bimDbSame'), turned = [T[2], T[3], T[0], T[1]];
  assert.equal(f(T, turned, 0.005), true); assert.equal(f(T, turned.slice().reverse(), 0.005), true);
  assert.equal(f(T, T.map((p) => [p[0] + 0.004, p[1]]), 0.005), true); assert.equal(f(T, T.map((p) => [p[0] + 0.02, p[1]]), 0.005), false);
});
test('WO-01 bimDbSame: same corners in another order, other counts and bad input are not the same', () => {
  const f = fn('bimDbSame');
  assert.equal(f(T, [T[0], T[2], T[1], T[3]], 0.005), false, 'a bow tie has the same corners');
  assert.equal(f(T, T.slice(0, 3), 0.005), false); assert.equal(f(null, T, 0.005), false); assert.equal(f([], [], 0.005), false);
});
test('WO-02 bimDbBodies: the podium and tower are two bodies, not nine', () => {
  const B = fn('bimDbBodies')(L9);
  assert.equal(B.length, 2); assert.deepEqual(B[0].ring, P); assert.deepEqual(B[1].ring, T);
  near(B[0].y0, 0); near(B[0].y1, 4.5); near(B[1].y0, 4.5); near(B[1].y1, 29.3);
});
test('WO-02 bimDbBodies: two towers side by side; one stops lower; a level with no outline does not cut a body', () => {
  const f = fn('bimDbBodies'), U = box(30, 5, 8, 8);
  const B = f([{ elev: 6, h: 3, rings: [T] }, { elev: 0, h: 3, rings: [T, U] }, { elev: 3, h: 3, rings: [U, T] }]);
  assert.deepEqual(B.map((b) => [b.ring[0][0], b.y0, b.y1]), [[5, 0, 9], [30, 0, 6]]);
  assert.deepEqual(f([{ elev: 0, h: 1, rings: [T] }, { elev: 1, h: 2, rings: [] }, { elev: 3, h: 3, rings: [T] }]).map((b) => [b.y0, b.y1]), [[0, 6]]);
});
test('WO-02 bimDbBodies: an outline that goes and comes back is two bodies; nothing bad is a body; the levels are not changed', () => {
  const f = fn('bimDbBodies'), L = [{ elev: 0, h: 3, rings: [T] }, { elev: 3, h: 3, rings: [P] }, { elev: 6, h: 3, rings: [T] }], was = JSON.stringify(L);
  assert.deepEqual(f(L).map((b) => [b.ring.length, b.y0, b.y1]), [[4, 0, 3], [4, 3, 6], [4, 6, 9]]); assert.equal(JSON.stringify(L), was);
  assert.deepEqual(f(null), []); assert.deepEqual(f([{ elev: NaN, h: 3, rings: [T] }, { elev: 0, h: 0, rings: [T] }, { elev: 0, h: 3 }, null]), []);
});
test('WO-03 bimDbCut: the area is kept, no edge is over the size, and each cell knows its face', () => {
  const m = prism(P, 0, 4.5), was = JSON.stringify(m), r = fn('bimDbCut')(m, 3, 20000);
  near(r.f.reduce((s, t) => s + triArea(r.v, t), 0), 2 * 1200 + 140 * 4.5, 1e-6);
  for (const t of r.f) for (let k = 0; k < 3; k++) assert.ok(Math.hypot(...[0, 1, 2].map((i) => r.v[t[k]][i] - r.v[t[(k + 1) % 3]][i])) <= 3 + 1e-9);
  assert.equal(r.from.length, r.f.length); near(r.f.reduce((s, t, i) => s + (r.from[i] === 1 ? triArea(r.v, t) : 0), 0), 1200, 1e-6);
  assert.equal(r.size, 3); assert.equal(JSON.stringify(m), was, 'the mesh it was given is not changed');
});
test('WO-03 bimDbCut: a cell faces the way its face does; the size doubles until it fits; bad input is null', () => {
  const f = fn('bimDbCut'), r = f(prism(P, 0, 4.5), 3, 20000);
  const ny = (t) => { const [a, b, c] = t.map((i) => r.v[i]); return (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); };
  const top = r.f.filter((_, i) => r.from[i] === 1).map(ny), s = Math.sign(top[0]); assert.ok(s !== 0 && top.every((v) => Math.sign(v) === s));
  const q = f(prism(P, 0, 4.5), 1, 500); assert.ok(q.f.length <= 500); assert.ok([2, 4, 8, 16].includes(q.size), 'size ' + q.size);
  assert.equal(f(null, 3, 10), null); assert.equal(f(prism(P, 0, 1), 0, 10), null);
});
test('WO-04 bimDbOpen: the podium\'s roof under the tower is not open; the roof beside it, the walls and the top are', () => {
  const B = [{ ring: P, y0: 0, y1: 4.5 }, { ring: T, y0: 4.5, y1: 29.3 }], up = [0, 1, 0], f = fn('bimDbOpen');
  assert.deepEqual(f([{ c: [15, 4.5, 15], n: up }, { c: [35, 4.5, 15], n: up }, { c: [40, 2, 15], n: [1, 0, 0] }, { c: [20, 2, 30], n: [0, 0, 1] }], B, 0), [false, true, true, true]);
  assert.deepEqual(f([{ c: [15, 29.3, 15], n: up }, { c: [15, 4.5, 15], n: [0, -1, 0] }], B, 1), [true, false]);
});
test('WO-04 bimDbOpen: a wall against the neighbour is not open; a body does not hide itself', () => {
  const f = fn('bimDbOpen'), A = { ring: box(0, 0, 10, 10), y0: 0, y1: 9 }, N = { ring: box(10, 0, 10, 10), y0: 0, y1: 6 };
  assert.deepEqual(f([{ c: [10, 3, 5], n: [1, 0, 0] }, { c: [10, 8, 5], n: [1, 0, 0] }], [A, N], 0), [false, true]);
  assert.deepEqual(f([{ c: [5, 5, 5], n: [0, 1, 0] }], [A], 0), [true]); assert.deepEqual(f(null, [A], 0), []);
});
test('WO-05 bimDbRoofs: the podium and the tower\'s top floor get a roof, no floor between them does', () => {
  const f = fn('bimDbRoofs'), S = L9.map((l) => ({ y: l.elev, h: l.h, parts: l.rings.map((ring) => ({ id: 'm', ring, h: l.h })) }));
  assert.deepEqual(f(S), [{ level: 0, part: 0, h: 4.5 }, { level: 8, part: 0, h: 3.1 }]);
  const U = box(30, 5, 8, 8), two = [{ y: 0, h: 3, parts: [{ ring: T, h: 3 }, { ring: U, h: 2.8 }] }, { y: 3, h: 3, parts: [{ ring: T.slice().reverse(), h: 3 }] }];
  assert.deepEqual(f(two), [{ level: 0, part: 1, h: 2.8 }, { level: 1, part: 0, h: 3 }]); assert.deepEqual(f(null), []);
});
test('WO-06 bimDbWindFit: a 24 m tower on a 39.4 m grid is refused, not blown through', () => {
  const f = fn('bimDbWindFit'), a = f(39.4, 124, 24), b = f(9.3, 29.3, 30), c = f(5, 29.3, 30);
  assert.equal(a.ok, false); assert.equal(a.n, 0.6); assert.match(a.say, /0\.6 cells/); assert.match(a.say, /not run/);
  assert.equal(b.ok, true); assert.equal(b.n, 3.1); assert.match(b.say, /3\.1 cells/);
  assert.deepEqual(c, { ok: true, n: 5.8, say: '' }); assert.equal(f(0, 10, 10).ok, false); assert.equal(f(1, NaN, 10).ok, false);
});

/* ---- the wiring ---- */
const solid = (id, ring, y, h, usage) => ({ id, t: 'solid', name: id, layer: 'l0', pos: [0, 0, 0], mesh: X.padMesh(X.sketchCCW(ring), y, h), usage });
const near2 = (a, b, r) => assert.ok(Math.abs(a - b) <= r * b, a + ' is not ' + b);
let C;
function core() {
  const R = path.join(ROOT, 'runtime/bimcraft'), f = fs.readdirSync(R).map((d) => path.join(R, d, 'bim-craft.min.js')).find((p) => fs.existsSync(p));
  if (!globalThis.BIMCRAFT) vm.runInThisContext(fs.readFileSync(f, 'utf8') + '\n;globalThis.BIMCRAFT=typeof BIMCRAFT!=="undefined"?BIMCRAFT:globalThis.BIMCRAFT;', { filename: f });
  return globalThis.BIMCRAFT;
}
/* the masses made a building by the app's own steps, drawn into the project; the masses kept, hidden from the studies */
async function made(masses) {
  C = C || core();
  masses = masses.slice(); X.A3D.objs = masses.slice(); X.A3D.meshes = {}; X.A3D.bimModel = null;
  const W = await X.bimMbWrite(C, null, 'B', masses.map(X.bimMbFloors), null);
  assert.equal(W.error, undefined);
  const b = X.A3D.bimModel = { ifc: W.text, name: 'B', rev: 1, use: X.bimMbUse(null, W.guids, W.levels, true) };
  const eng = await C.ifcModel.IfcModel.create(C.ifc), m = await eng.load(new TextEncoder().encode(W.text), () => {}, { worker: false });
  assert.equal(X.bimBldMeasure(b, C, eng), true);
  const q = document.querySelector; document.querySelector = () => null;   // the stand-in page's Layers panel never ends (board-objects.test.mjs)
  X.bimBldShow(C.resViews.modelTriangles(m, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), X.bimBldShift(eng.api.GetCoordinationMatrix(m.modelID)), m, eng);
  document.querySelector = q;
  masses.forEach((o) => { o.made = { layer: o.layer }; });
  return W;
}
const place = () => { for (const [k, v] of [['lat', '40'], ['lon', '-75'], ['tz', '-5'], ['date', '2026-03-21'], ['time', '12:00']]) window.__a3dSetSun(k, v); };
const design = () => [solid('p', P, 0, 4.5, 'use-ret'), solid('t', T, 4.5, 24.8, 'use-res')];
const sums = (r) => Object.values(r.objects).reduce((s, o) => ({ roof: s.roof + o.roof.area, facade: s.facade + o.facade.area, kwh: s.kwh + o.roof.kwh }), { roof: 0, facade: 0, kwh: 0 });

test('C-11, C-12 the podium and tower have one sun, as masses and as the building made of them', async () => {
  X.A3D.levels = []; X.A3D.selSet = []; X.A3D.bimModel = null; X.A3D.site = X.A3D.site || {}; X.A3D.objs = design(); X.A3D.meshes = {}; place();
  const a = await X.bimSolarRun({}), A = sums(a), sa = X.bimSunHours(), sha = X.bimShadowCasters(0).length;
  assert.equal(a.error, undefined); near2(A.facade, 2614, 1e-6); near2(A.roof, 1200, 0.01);
  assert.equal(X.bimDesignRec('solar').why, ''); assert.equal(X.bimLiveSolar().v, Math.round(A.kwh));
  const W = await made(X.A3D.objs), parts = X.A3D.objs.filter((o) => o.bim && o.bim.building);
  assert.equal(W.roofs, 2); assert.equal(X.A3D.bimModel.levels[0].rings.length, 1);
  assert.deepEqual(X.A3D.bimModel.levels.map((l) => l.gross), [1200, 400, 400, 400, 400, 400, 400, 400, 400], 'the roofs are no floor area');
  assert.equal(parts.length, 47); assert.equal(Math.max(...parts.flatMap((o) => o.mesh.v.map((v) => v[1]))).toFixed(2), '29.30');
  assert.equal(X.bimLiveSolar().st, 'stale', 'the board says the design changed');
  assert.deepEqual(X.bimDsAll().out.map((o) => o.name), [], 'nothing stands outside the blocks');
  const b = await X.bimSolarRun({}), B = sums(b), sb = X.bimSunHours();
  assert.deepEqual(Object.keys(b.objects), ['bld:0', 'bld:1']);
  near2(B.facade, A.facade, 1e-6); near2(B.roof, A.roof, 1e-6); near2(B.kwh, A.kwh, 1e-6);
  assert.equal(X.bimLiveSolar().st, 'ok'); near2(X.bimLiveSolar().v, A.kwh, 1e-6); assert.ok(X.A3D.objs.every((o) => !o.solar), 'no old number is left on a mass or a part');
  assert.equal(X.bimShadowCasters(0).length, sha); assert.equal(sb.sixPlus, sa.sixPlus); assert.equal(sb.roof.reduce((s, v) => s + v, 0), sa.roof.reduce((s, v) => s + v, 0));
  // one part selected is the building; a neighbour is not the design's
  assert.deepEqual(X.bimSolarTargets([parts[0].id]).map((o) => o.id), ['bld:0', 'bld:1']);
  X.A3D.objs.push(Object.assign(solid('next', box(100, 0, 10, 10), 0, 9), { context: { kind: 'building' } }));
  const n = await X.bimSolarRun({}); assert.equal(n.count, 3); near2(X.bimLiveSolar().v, A.kwh, 0.01);
  // colours (C-16)
  const lv = X.A3D.bimModel.levels, wall = parts.find((o) => o.bim.type === 'wall' && o.bim.level === lv[0].guid), up = parts.find((o) => o.bim.type === 'wall' && o.bim.level === lv[3].guid);
  assert.equal(X.bimLensValue(wall, { by: 'usage' }).v, 'u:use-ret'); assert.equal(X.bimLensValue(up, { by: 'usage' }).v, 'u:use-res');
  delete up.bim.level; assert.equal(X.bimLensValue(up, { by: 'usage' }).v, 'u:use-res', 'a part drawn before V366');
  assert.ok(X.bimLensProps(wall)['Solar on roof (kWh/m2 a year)'] > 1000);
  // Ladybug (C-13)
  const G = X.bimLbsGeometry(null); assert.ok(G.faces > 3000 && G.faces < 4200, G.faces + ' points'); assert.deepEqual(G.map.map((r) => r.id), ['next', 'bld:0', 'bld:1']);
});
test('C-11 what stands outside the blocks casts shade; a pitched roof is studied and the block under it is not', async () => {
  await made(design()); place();
  const part = (id, ring, y, h, type) => Object.assign(solid(id, ring, y, h), { bim: { building: true, type } });
  X.A3D.objs.push(part('balcony', box(40, 5, 1.5, 4), 3, 0.2, 'floor'), part('door', box(39.9, 10, 0.3, 1), 0, 2.1, 'door'), part('roof', box(4.5, 4.5, 21, 21), 30, 0.3, 'roof'));
  const A = X.bimDsAll(); assert.deepEqual(A.out.map((o) => o.id), ['balcony', 'roof']); assert.deepEqual(A.roofs.map((o) => o.id), ['roof']);
  assert.deepEqual(X.bimDsTargets(null).map((o) => o.id), ['bld:0', 'bld:1', 'roof']);
  const R = X.bimDsStudy(null).T, top = R[1].cells.filter((c) => c.k === 'roof'); assert.equal(top.length, 0, 'the tower\'s top is under the roof');
  X.A3D.bimModel.levels.forEach((l) => { l.rings = []; });
  X.A3D.bimModel.levels = X.A3D.bimModel.levels.slice();
  assert.equal(X.bimDsAll().by, 'parts', 'no outline: studied by its parts');
});
test('C-14 the wind: an L is not filled in; a 24 m tower of 40 storeys is refused with its reason', () => {
  X.A3D.bimModel = null;
  const EL = [[0, 0], [36, 0], [36, 12], [12, 12], [12, 36], [0, 36]], at = (J, x, z) => { const p = X.bimWindFrame([x, z], 270), D = J.dom; return J.solids[Math.floor((p[0] - D.u0) / D.dx) + D.nx * Math.floor((p[1] - D.v0) / D.dx)]; };
  const J = X.bimWindSetup([solid('L', EL, 0, 9)], 270, 5, 1.5, 200000, 2); assert.equal(J.error, undefined);
  assert.equal(at(J, 6, 6), 1); assert.equal(at(J, 30, 6), 1); assert.equal(at(J, 27, 27), 0, 'the open corner');
  assert.match(X.bimWindSetup([solid('tower', box(0, 0, 24, 24), 0, 124)], 270, 5, 1.5).error, /too slim .* 0\.6 cells/);
  assert.match(X.bimWindSetup(design(), 270, 5, 1.5).say, /coarse grid/);
});
test('C-11 bimDsPrism: a block by any mesh, not a wedge, a pyramid or a block with a hole', () => {
  const f = fn('bimDsPrism'), b = f(X.padMesh(X.sketchCCW(T), 3, 2)); assert.equal(X.bimDbSame(b.ring, T, 0.001), true); assert.deepEqual([b.y0, b.y1], [3, 5]);
  assert.equal(f({ v: [[0, 0, 0], [4, 0, 0], [4, 0, 4], [0, 0, 4], [2, 3, 2]], f: [[0, 1, 2, 3], [0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]] }), null);
  const O = box(0, 0, 9, 9), I = box(3, 3, 3, 3), v = [...O, ...I].flatMap((p) => [[p[0], 0, p[1]], [p[0], 3, p[1]]]), q = [];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q.push([2 * i, 2 * j, 8 + 2 * j, 8 + 2 * i]); }
  assert.equal(f({ v, f: q }), null); assert.equal(f(null), null); assert.equal(f({ v: [], f: [] }), null);
});
