/* building-areas.test.mjs -- V364 (docs/work-orders/v364/SPEC.md): the building's floor areas by usage and the pure part of one
   selection, the cases of the phase's work orders (docs/work-orders/v364/v364.test.mjs, kept there as its record) loaded with
   the engine; then the building in the project's areas as wired (C-10 to C-13). */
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

// e03's building: an L of 576 m2 a floor, 552.16 m2 inside its 200 mm walls, levels 3.6 m apart (BimCraft gives mm and mm2)
const LV = [{ guid: 'g2', name: 'Level 2', elevation: 3600, height: 3600 }, { guid: 'g1', name: 'Level 1', elevation: 0, height: 3600 }];
const LP = [{ outlines: [{ area: 576e6 }], rooms: [{ area: 500e6 }, { area: 52.16e6 }] }, { outlines: [{ area: 400e6 }, { area: 176e6 }], rooms: [{ area: 552.16e6 }] }];
const AR = [{ guid: 'g1', name: 'Level 1', elev: 0, h: 4.5, gross: 600, net: 560, rooms: 1 }, { guid: 'g2', name: 'Level 2', elev: 4.5, h: 3.6, gross: 576, net: 552, rooms: 2 }, { guid: 'g3', name: 'Level 3', elev: 8.1, h: 3.6, gross: 576, net: 552, rooms: 2 }];

test('WO-01 bimBldLevelAreas: square metres and metres, lowest level first, its own loops kept with it', () => {
  assert.deepEqual(fn('bimBldLevelAreas')(LV, LP), [
    { guid: 'g1', name: 'Level 1', elev: 0, h: 3.6, gross: 576, net: 552.16, rooms: 1 },
    { guid: 'g2', name: 'Level 2', elev: 3.6, h: 3.6, gross: 576, net: 552.16, rooms: 2 }]);
});
test('WO-01 bimBldLevelAreas: a level with no walls is 0, bad areas and levels with no GlobalId are left out, nothing given is changed', () => {
  const f = fn('bimBldLevelAreas'), before = JSON.stringify([LV, LP]);
  f(LV, LP);
  assert.equal(JSON.stringify([LV, LP]), before);
  assert.deepEqual(f([{ guid: '', elevation: 0 }, null, { guid: 'a', elevation: 'x' }], [LP[0], null, { outlines: [{ area: NaN }, { area: -5e6 }, null, { area: 12345678 }] }]),
    [{ guid: 'a', name: '', elev: 0, h: 0, gross: 12.3457, net: 0, rooms: 0 }]);
  assert.deepEqual(f([{ guid: 'a', name: 'A', elevation: 0, height: 3000 }], null), [{ guid: 'a', name: 'A', elev: 0, h: 3, gross: 0, net: 0, rooms: 0 }]);
  assert.deepEqual(f(null, null), []);
});
test("WO-02 bimBldUseOf: a level's own usage, else the building's; '' of its own means none", () => {
  const f = fn('bimBldUseOf'), use = { all: 'use-res', lv: { g1: 'use-ret', g2: '' } };
  assert.equal(f(use, 'g1'), 'use-ret');
  assert.equal(f(use, 'g2'), '');
  assert.equal(f(use, 'g3'), 'use-res');
  assert.equal(f(use, 'constructor'), 'use-res');
  assert.equal(f(null, 'g1'), '');
  assert.equal(f({ lv: { g1: 7 } }, 'g1'), '');
});
test('WO-03 bimBldUseSet: one level set, one level given back to the building, the whole building set', () => {
  const f = fn('bimBldUseSet'), use = { all: 'use-res', lv: { g1: 'use-ret' } }, before = JSON.stringify(use);
  assert.deepEqual(f(use, 'g2', ''), { all: 'use-res', lv: { g1: 'use-ret', g2: '' } });
  assert.deepEqual(f(use, 'g1', null), { all: 'use-res', lv: {} });
  assert.deepEqual(f(use, '', 'use-off'), { all: 'use-off', lv: {} });
  assert.deepEqual(f(use, '', null), { all: '', lv: {} });
  assert.deepEqual(f(null, 'g1', 'use-ret'), { all: '', lv: { g1: 'use-ret' } });
  assert.equal(JSON.stringify(use), before, 'the record given is not changed');
});
test('WO-04 bimBldUseGroups: shops below homes: one group a usage, so units are counted once over the whole usage', () => {
  assert.deepEqual(fn('bimBldUseGroups')(AR, { all: 'use-res', lv: { g1: 'use-ret' } }), [
    { usage: 'use-ret', floors: [{ guid: 'g1', name: 'Level 1', elev: 0, gba: 600 }], GBA: 600, net: 560, levels: 1, height: 4.5, footprint: 600 },
    { usage: 'use-res', floors: [{ guid: 'g2', name: 'Level 2', elev: 4.5, gba: 576 }, { guid: 'g3', name: 'Level 3', elev: 8.1, gba: 576 }], GBA: 1152, net: 1104, levels: 2, height: 7.2, footprint: 576 }]);
});
test('WO-04 bimBldUseGroups: no usage, no area or nothing measured counts nothing', () => {
  const f = fn('bimBldUseGroups');
  assert.deepEqual(f(AR, null), []);
  assert.deepEqual(f(AR, { all: 'use-res', lv: { g1: '', g2: '', g3: '' } }), []);
  assert.deepEqual(f([{ guid: 'g1', name: '', elev: 0, h: 3, gross: 0, net: 0, rooms: 0 }], { all: 'use-res', lv: {} }), []);
  assert.deepEqual(f(undefined, { all: 'use-res' }), []);
});
const OB = [{ id: 'm1', t: 'solid' }, { id: 'w1', bim: { building: true, guid: 'G1' } }, { id: 'w1b', bim: { building: true, guid: 'G1' } }, { id: 'w2', bim: { building: true, guid: 'G2' } }, { id: 'i1', bim: { guid: 'G2' } }, { id: 'n', bim: { building: true, guid: '' } }];
test("WO-05 bimSelGuids: the building's elements only, each GlobalId once, in the selection's order", () => {
  const f = fn('bimSelGuids');
  assert.deepEqual(f(OB, ['w2', 'm1', 'w1', 'w1b', 'i1', 'n', 'gone']), ['G2', 'G1']);
  assert.deepEqual(f(OB, null), []);
  assert.deepEqual(f(null, ['w1']), []);
});
test('WO-06 bimSelIds: every piece of an element, never an imported object with the same GlobalId', () => {
  const f = fn('bimSelIds');
  assert.deepEqual(f(OB, ['G2', 'G1']), ['w1', 'w1b', 'w2']);
  assert.deepEqual(f(OB, ['', 'none', null]), []);
  assert.deepEqual(f(OB, undefined), []);
});
test('WO-07 bimSelSame: the same set, whatever the order or repeats', () => {
  const f = fn('bimSelSame');
  assert.equal(f(['a', 'b'], ['b', 'a', 'a']), true);
  assert.equal(f(['a'], ['a', 'b']), false);
  assert.equal(f(['a', 'b'], ['a']), false);
  assert.equal(f([], null), true);
  assert.equal(f(['constructor'], []), false);
});

/* ---- the wiring ---- */
const IFC = 'ISO-10303-21;\nEND-ISO-10303-21;\n';
const slab = (id, x, z, w, d, y, h, usage) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], mesh: X.padMesh(X.sketchCCW([[x, z], [x + w, z], [x + w, z + d], [x, z + d]]), y, h), usage });
const level = (n, gross, net) => ({ guid: 'g' + n, name: 'Level ' + n, elev: (n - 1) * 3.1, h: 3.1, gross, net, rooms: 1 });
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), (m || '') + ' ' + a + ' is not ' + b);
function project(objs, bld) { X.A3D.objs = objs; X.A3D.meshes = {}; X.A3D.bimModel = bld; X.A3D.sel = null; X.A3D.selSet = []; }

test('C-10 a change keeps the usage and the levels; a first building has neither', () => {
  const a = X.bimBldNext(null, IFC, 'House');
  assert.deepEqual(Object.keys(a), ['ifc', 'name', 'rev']);
  a.use = { all: 'use-res', lv: {} }; a.levels = [level(1, 100, 90)];
  const b = X.bimBldNext(a, IFC, '');
  assert.deepEqual(b.use, a.use); assert.deepEqual(b.levels, a.levels); assert.equal(b.rev, 2);
});
test('C-11 a building counts as a mass of the same floors does; a selection is as before', () => {
  project([slab('m', 0, 0, 20, 20, 0, 31, 'use-res')], null);
  const m = X.bimUsageSummary(null).rows[0];
  project([], { ifc: IFC, name: 'B', rev: 1, use: { all: 'use-res', lv: {} }, levels: Array.from({ length: 10 }, (_, i) => level(i + 1, 400, 384)) });
  const S = X.bimUsageSummary(null), b = S.rows[0];
  near(b.GBA, 4000); near(m.GBA, b.GBA); near(m.GFA, b.GFA); near(m.NSA, b.NSA);
  assert.equal(b.values.units, m.values.units); assert.equal(b.values.units, 38);   // floor(4000 x 0.9 x 0.8 / 75)
  assert.equal(S.total.count, 1);
  assert.equal(X.bimUsageSummary([]).rows.length, 0);
});
test('C-11 no usage: nothing counts; a level of its own usage makes two rows', () => {
  const L = [level(1, 600, 560), level(2, 400, 380)];
  project([], { ifc: IFC, name: 'B', rev: 1, levels: L });
  assert.equal(X.bimUsageSummary(null).rows.length, 0);
  X.A3D.bimModel.use = X.bimBldUseSet({ all: 'use-res', lv: {} }, 'g1', 'use-ret');
  assert.deepEqual(X.bimUsageSummary(null).rows.map((r) => [r.usage, r.GBA]), [['use-res', 400], ['use-ret', 600]]);
});
test('C-12 a usage chosen for the building is kept with it, and one removed from the library leaves it', () => {
  project([], { ifc: IFC, name: 'B', rev: 1, levels: [level(1, 600, 560), level(2, 400, 380)] });
  const set = (g, v) => { X.A3D.bimModel.use = X.bimBldUseSet(X.A3D.bimModel.use, g, v); };   // what the menu does; its redraw is the browser check's
  set('', 'use-res'); set('g1', 'use-ret');
  assert.deepEqual(X.A3D.bimModel.use, { all: 'use-res', lv: { g1: 'use-ret' } });
  assert.match(X.bimBldUsageHtml(), /Level 1[\s\S]*560(\.00)? m² inside the walls/);
  assert.equal(X.bimBldUseDrop('use-ret'), true);
  assert.deepEqual(X.A3D.bimModel.use, { all: 'use-res', lv: {} });
  set('g1', ''); assert.equal(X.bimUsageSummary(null).total.GBA, 400);
  set('g1', null); assert.equal(X.bimUsageSummary(null).total.GBA, 1000);
});
test('C-13 a branch is measured with its own building, and the open one is put back', () => {
  const open = { ifc: IFC, name: 'B', rev: 1, use: { all: 'use-res', lv: {} }, levels: [level(1, 1000, 900)] };
  project([], open);
  const r = X.bimHistMetricsOf({ objs: [], levels: [], bimModel: { ifc: IFC, name: 'B', rev: 3, use: { all: 'use-res', lv: {} }, levels: [level(1, 250, 240)] } });
  assert.equal(r.gba, 250); assert.equal(X.A3D.bimModel, open);
  assert.equal(X.bimHistMetricsOf({ objs: [], levels: [] }).gba, 0);
  project([], null);
});
test('C-13 zoning: the design\'s GFA has the building, and its coverage is the lowest level on or above the lot', () => {
  const L = [{ ...level(1, 900, 860), elev: -3.1 }, { ...level(2, 600, 560), elev: 0 }, { ...level(3, 400, 380), elev: 3.1 }];
  project([], { ifc: IFC, name: 'B', rev: 1, use: { all: 'use-res', lv: {} }, levels: L });
  const p = X.bimZnProposed({ legs: { y0: 0 } });
  near(p.coverArea, 600); near(p.gfa, 1900 * 0.9);
  project([], null);
});
