/* mass-building.test.mjs -- V365 (docs/work-orders/v365/SPEC.md): mass to building. The cases of the phase's work orders
   (docs/work-orders/v365/v365.test.mjs, kept there as its record) loaded with the engine; then a mass's floors, the building
   written by BimCraft's own core as the app ships it, and the mass not counted twice (C-10 to C-12). */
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
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const inside = (P, q) => { let c = false; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }); return c; };
const EL = [[100000, 50000], [130000, 50000], [130000, 62000], [112000, 62000], [112000, 80000], [100000, 80000]];

test("WO-01 bimMbRing: the app's metres (z south) to the plan's millimetres (y north), counter-clockwise either way round", () => {
  const f = fn('bimMbRing'), app = [[0, 0], [10, 0], [10, -5], [0, -5]];
  for (const r of [app, app.slice().reverse()]) { const p = f(r); assert.equal(area(p), 50e6); assert.ok(p.some((q) => q[0] === 10000 && q[1] === 5000)); }
  assert.equal(app.length, 4);
});
test('WO-01 bimMbRing: repeated and in-line points go; a sliver or a bad number gives null', () => {
  const f = fn('bimMbRing');
  assert.equal(f([[0, 0], [5, 0], [5, 0], [10, 0], [10, -5], [0, -5], [0, -2], [0, 0]]).length, 4);
  assert.equal(f([[0, 0], [10, 0], [10, -0.05]]), null, 'under 1 m2');
  assert.equal(f([[0, 0], [10, 0]]), null);
  assert.equal(f([[0, 0], [10, NaN], [10, -5]]), null);
  assert.equal(f(null), null);
});
test('WO-02 bimMbInset: the walls\' centre lines inside the edge: the L of e03, whose rooms then measure 552.16 m2', () => {
  const f = fn('bimMbInset'), p = f(EL, 100);
  assert.deepEqual(p[0].map(Math.round), [100100, 50100]);
  assert.deepEqual(p[3].map(Math.round), [111900, 61900], 'the inner corner moves into the building');
  assert.ok(Math.abs(area(f(EL, 200)) / 1e6 - 552.16) < 1e-6);
  assert.deepEqual(f(EL, 0), EL);
});
test('WO-02 bimMbInset: null where the walls do not fit, not a turned-over outline', () => {
  const f = fn('bimMbInset');
  assert.equal(f([[0, 0], [10000, 0], [10000, 150], [0, 150]], 100), null, 'narrower than its walls');
  assert.equal(f([[0, 0], [10000, 0], [10000, 250], [0, 250]], 100), null, 'under 100 mm left');
  assert.equal(f([[0, 0], [50000, 0], [50000, 1000]], 100), null, 'a needle corner');
  assert.equal(f(EL, -5), null);
  assert.equal(f([[0, 0], [1, 1]], 100), null);
});
test('WO-03 bimMbSeed: a point well inside, where the corners\' average is outside', () => {
  const f = fn('bimMbSeed'), U = [[0, 0], [30000, 0], [30000, 20000], [27000, 20000], [27000, 3000], [3000, 3000], [3000, 20000], [0, 20000]];
  const c = [0, 1].map((k) => U.reduce((s, p) => s + p[k], 0) / U.length);
  assert.equal(inside(U, c), false, 'the average is in the open side of the U');
  for (const P of [U, EL, [[0, 0], [9000, 0], [0, 9000]]]) assert.equal(inside(P, f(P)), true);
  assert.deepEqual(f([[0, 0], [10000, 0], [10000, 5000], [0, 5000]]), [5000, 2500]);
  assert.equal(f([]), null);
});
const R1 = [[0, 0], [30, 0], [30, 20], [0, 20]], R2 = [[0, 0], [15, 0], [15, 20], [0, 20]];
const mass = (id, usage, y, h, n, ring) => ({ id, usage, floors: Array.from({ length: n }, (_, i) => ({ y: y + i * h, h, ring, holes: 0 })) });
test('WO-04 bimMbStack: a shop podium with homes over it: levels from the ground, each with its usage and height', () => {
  const r = fn('bimMbStack')([mass('t', 'use-res', 4.5, 3, 2, R2), mass('p', 'use-ret', 0, 4.5, 1, R1)]);
  assert.deepEqual(r, { levels: [
    { y: 0, h: 4.5, usage: 'use-ret', parts: [{ id: 'p', ring: R1, h: 4.5 }] },
    { y: 4.5, h: 3, usage: 'use-res', parts: [{ id: 't', ring: R2, h: 3 }] },
    { y: 7.5, h: 3, usage: 'use-res', parts: [{ id: 't', ring: R2, h: 3 }] }] });
});
test('WO-04 bimMbStack: two towers share levels within 50 mm; floors that do not line up are refused', () => {
  const f = fn('bimMbStack'), r = f([mass('a', '', 0, 3, 3, R1), mass('b', '', 0.04, 3, 2, R2)]);
  assert.deepEqual(r.levels.map((l) => l.parts.map((p) => p.id).join('')), ['ab', 'ab', 'a']);
  assert.deepEqual(f([mass('a', '', 0, 3, 2, R1), mass('b', '', 1.5, 3, 2, R2)]), { error: 'levels' });
  assert.deepEqual(f([mass('a', '', 0, 5, 1, R1), mass('b', '', 3, 3, 1, R2)]), { error: 'levels' }, 'a floor through the next level');
});
test('WO-04 bimMbStack: a courtyard, two usages on a level, no floors and too many are each refused by name', () => {
  const f = fn('bimMbStack'), c = mass('c', '', 0, 3, 1, R1);
  c.floors[0].holes = 1;
  assert.deepEqual(f([c]), { error: 'courtyard', id: 'c' });
  assert.deepEqual(f([mass('a', 'use-res', 0, 3, 1, R1), mass('b', 'use-off', 0, 3, 1, R2)]), { error: 'usages', id: 'b' });
  assert.deepEqual(f([]), { error: 'none' });
  assert.deepEqual(f([mass('a', '', 0, 3, 61, R1)]), { error: 'many', n: 61 });
  assert.equal(f([mass('a', '', 0, 3, 60, R1)]).levels.length, 60);
});
test('WO-05 bimMbFit: the building\'s own levels used where they are, new ones named where there are none', () => {
  const f = fn('bimMbFit'), have = [{ guid: 'g1', name: 'Level 1', elevation: 0, height: 3600 }, { guid: 'g2', name: 'Level 3', elevation: 3620, height: 3600 }];
  assert.deepEqual(f(have, [{ y: 0, h: 3.6 }, { y: 3.6, h: 3.6 }, { y: 7.2, h: 3.6 }, { y: 10.8, h: 3 }]), { guids: ['g1', 'g2', '', ''],
    add: [{ i: 2, name: 'Level 2', elevation: 7200, height: 3600 }, { i: 3, name: 'Level 4', elevation: 10800, height: 3000 }] });
  assert.deepEqual(f([], [{ y: 12.5, h: 3 }]), { guids: [''], add: [{ i: 0, name: 'Level 1', elevation: 12500, height: 3000 }] });
});
test('WO-05 bimMbFit: a level under 2 m from one of the building\'s is refused, and says which', () => {
  assert.deepEqual(fn('bimMbFit')([{ guid: 'g', name: 'Ground', elevation: 0, height: 3000 }], [{ y: 1, h: 3 }]), { error: 'levels', y: 1, name: 'Ground' });
});
test('WO-06 bimMbSaid: what was made, or why not, in words', () => {
  const f = fn('bimMbSaid');
  assert.equal(f({ floors: 5, walls: 30, area: 2880.2, over: 0 }), 'Building made: 5 floors, 30 walls, 2880 m\u00b2');
  assert.equal(f({ floors: 1, walls: 4, area: 100, added: true, over: 1.4 }), 'Added to the building: 1 floor, 4 walls, 100 m\u00b2. The top 1.4 m of the mass is less than a floor and was left out');
  assert.match(f({ floors: 1, walls: 4, area: 100, over: 1.4 }, (v) => v * 10 + ' ft\u00b2', (v) => v + ' ft'), /1000 ft\u00b2\. The top 1\.4 ft/);
  for (const k of ['none', 'courtyard', 'usages', 'levels', 'many', 'shape']) assert.ok(f({ error: k }).length > 30 && !/undefined|could not/.test(f({ error: k })), k);
  assert.equal(f({ error: 'x' }), 'The building could not be made: x');
});

/* ---- the wiring ---- */
const solid = (id, ring, y, h, usage, pos) => ({ id, t: 'solid', name: id, layer: 'l0', pos: pos || [0, 0, 0], mesh: X.padMesh(X.sketchCCW(ring), y, h), usage });
const box = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
const ringArea = (r) => Math.abs(r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
function core() {
  const R = path.join(ROOT, 'runtime/bimcraft'), f = fs.readdirSync(R).map((d) => path.join(R, d, 'bim-craft.min.js')).find((p) => fs.existsSync(p));
  if (!globalThis.BIMCRAFT) vm.runInThisContext(fs.readFileSync(f, 'utf8') + '\n;globalThis.BIMCRAFT=typeof BIMCRAFT!=="undefined"?BIMCRAFT:globalThis.BIMCRAFT;', { filename: f });
  return globalThis.BIMCRAFT;
}
test('C-10 a mass\'s floors have the area it is counted with, where it stands', () => {
  X.A3D.bimModel = null; X.A3D.meshes = {};
  const drum = Array.from({ length: 48 }, (_, i) => [10 * Math.cos(i * Math.PI / 24), 10 * Math.sin(i * Math.PI / 24)]);
  for (const o of [solid('box', box(0, 0, 40, 30), 0, 13, 'use-off', [100, 2, 50]), solid('drum', drum, 0, 31, 'use-res'), solid('none', box(0, 0, 10, 10), 0, 7)]) {
    X.A3D.objs = [o]; X.A3D.meshes = {};
    const F = X.bimMbFloors(o), g = F.floors.reduce((s, f) => s + ringArea(f.ring), 0), M = X.bimUsageMeasure(o);
    assert.ok(Math.abs(g - M.GBA) < 0.01, o.id + ': ' + g + ' and ' + M.GBA);
    assert.equal(F.floors.length, M.levels);
  }
  const b = solid('box', box(0, 0, 40, 30), 0, 13, 'use-off', [100, 2, 50]); X.A3D.meshes = {};
  const F = X.bimMbFloors(b);
  assert.deepEqual([Math.min(...F.floors[0].ring.map((p) => p[0])), Math.min(...F.floors[0].ring.map((p) => p[1])), F.floors[0].y], [100, 50, 2]);
  assert.ok(Math.abs(F.over - 2.2) < 1e-9);   // 13 m at 3.6: three floors and 2.2 m
  const s = solid('storey', box(0, 0, 10, 10), 0, 4); s.massing = { storey: 1 };
  assert.deepEqual(X.bimMbFloors(s).floors.map((f) => f.h), [4]);
});
test('C-11 the podium and tower written by BimCraft: 4400 m² on 9 levels; a second mass added; a refusal writes nothing', async () => {
  const C = core(), P = solid('podium', box(0, 0, 40, 30), 12.5, 4.5, 'use-ret'), T = solid('tower', box(5, 5, 20, 20), 17, 24.8, 'use-res');
  X.A3D.objs = [P, T]; X.A3D.meshes = {}; X.A3D.bimModel = null;
  const read = async (text) => { const eng = await C.ifcModel.IfcModel.create(C.ifc); await eng.load(new TextEncoder().encode(text), () => {}, { worker: false });
    const ed = new C.ifcEdit.IfcEditor(C.ifc, eng), lv = C.modelOps.snapshotModel(ed).levels; return X.bimBldLevelAreas(lv, lv.map((l) => C.modelOps.loopsOf(ed, l.id))); };
  const W = await X.bimMbWrite(C, null, 'B', [P, T].map(X.bimMbFloors), null);
  assert.equal(W.error, undefined); assert.equal(W.walls, 36); assert.equal(W.floors, 9);
  const A = await read(W.text), use = X.bimMbUse(null, W.guids, W.levels, true);
  assert.deepEqual(A.map((a) => a.gross), [1200, 400, 400, 400, 400, 400, 400, 400, 400]);
  assert.deepEqual(X.bimBldUseGroups(A, use).map((g) => [g.usage, g.GBA]), [['use-ret', 1200], ['use-res', 3200]]);
  const N = solid('new', box(60, 0, 10, 10), 12.5, 4.5, 'use-ret'); X.A3D.objs.push(N); X.A3D.meshes = {};
  const W2 = await X.bimMbWrite(C, new TextEncoder().encode(W.text), 'B', [X.bimMbFloors(N)], use), A2 = await read(W2.text);
  assert.equal(A2.length, 9); assert.equal(A2[0].gross, 1300); assert.equal(W2.guids[0], A[0].guid);
  N.usage = 'use-off'; N.mesh = X.padMesh(X.sketchCCW(box(60, 0, 10, 10)), 12.5, 3.6); X.A3D.meshes = {};
  assert.deepEqual(await X.bimMbWrite(C, new TextEncoder().encode(W.text), 'B', [X.bimMbFloors(N)], use), { error: 'usages' });
});
test('C-12 a mass made into the building does not count while there is one', () => {
  const M = solid('m', box(0, 0, 20, 20), 0, 31, 'use-res');
  X.A3D.objs = [M]; X.A3D.meshes = {}; X.A3D.bimModel = null;
  assert.equal(Math.round(X.bimUsageSummary(null).total.GBA), 4000);
  M.made = { layer: 'l0' };
  X.A3D.bimModel = { ifc: 'ISO-10303-21;', name: 'B', rev: 1, use: { all: 'use-res', lv: {} }, levels: [{ guid: 'a', name: 'L', elev: 0, h: 31, gross: 4000, net: 3900, rooms: 1 }] };
  assert.equal(X.bimUsageSummary(null).total.GBA, 4000); assert.equal(X.bimUsageTarget(M), '');
  X.A3D.bimModel = null; assert.equal(X.bimUsageTarget(M), 'mass');
  X.A3D.objs = [];
});
