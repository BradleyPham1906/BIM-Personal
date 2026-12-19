/* takeoff-link.test.mjs -- V351: Takeoff follows the model, as a schedule does (docs/work-orders/v351/SPEC.md). The pure
   link (src/js/engine/takeoff/takeoff-link.js, WO-01 to WO-08) and WO-09's change to takeoffCraftAppQty, the cases of the
   phase's work orders (docs/work-orders/v351/v351.test.mjs, kept there as its record) loaded with the engine; then the
   link as wired into the app (C-11 to C-14): a stand-in for TakeoffCraft's frame whose import is TakeoffCraft's own
   (its fixedqty.js, vendored under runtime/), so what reaches its rows is what the app would see. Expected values come
   from the spec, TakeoffCraft's own import and the research's experiments (docs/research/experiments/v351-sync/). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadEngine } from './helpers/engine.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const X = loadEngine();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not in the engine'); return X[n]; };

// TakeoffCraft's own import, from the edition the app runs (its folder from takeoffcraft-app.js, so an update moves it too)
function takeoffCore() {
  const app = fs.readFileSync(path.join(ROOT, 'src/js/engine/takeoff/takeoffcraft-app.js'), 'utf8');
  const base = path.join(ROOT, 'runtime', /dir:'([^']+)'/.exec(app)[1], 'assets/apps/takeoffcraft');
  return path.join(base, fs.readdirSync(base).find((d) => fs.existsSync(path.join(base, d, 'fixedqty.js'))));
}
const CORE = takeoffCore();
const TC = await import(pathToFileURL(path.join(CORE, 'fixedqty.js')).href);
const APP = 'World BIM Platform';
// a stand-in for TakeoffCraft's model: its state and the two calls importQuantities makes (as e01 does)
function takeoff() {
  const state = { items: [] };
  let n = 0;
  return { state, change(label, f) { return f(state); }, nextId(p) { return p + (++n); } };
}
function importTo(tc, project, items) {
  const r = TC.readQuantities({ format: 'cadcraft-quantities', version: 1, app: APP, project, made: '2026-12-09T10:00:00Z', items });
  assert.ok(r.ok, 'TakeoffCraft refused the file: ' + r.error);
  return TC.importQuantities(tc, r);
}
const numberOf = (it) => (it.type === 'count' ? it.given : it.qty);
const rowsOf = (tc) => Object.fromEntries(tc.state.items.map((it) => [it.origin.key, numberOf(it)]));
const rowOf = (tc, key) => tc.state.items.find((it) => it.origin.key === key);

// what C-11 will do with WO-01 to WO-03: the app's items, the building's (null: it could not be read), one import
function link(tc, project, own, building) {
  const held = fn('bimTakeoffHeld')(tc.state.items, APP, project);
  const zeros = fn('bimTakeoffGone')(held, own.concat(building || []), building === null ? 'mt:' : '');
  const m = fn('bimTakeoffMerge')([own, building || []], zeros, 500);
  importTo(tc, project, m.items);
  return { held, m };
}
// e01's model: two 200 mm walls (4 m and 2 m, 3 m high), two 900 x 2100 doors; e02's building rows (its keys)
const OWN_1 = [
  { key: 'wall:200mm:area', name: 'Walls, 200 mm, area', unit: 'm²', qty: 18 },
  { key: 'wall:200mm:length', name: 'Walls, 200 mm, length', unit: 'm', qty: 6 },
  { key: 'door:900x2100', name: 'Doors, 900 x 2100 mm', unit: 'EA', qty: 2, as: 'count' },
];
const OWN_2 = [   // the walls made 250 mm, both doors deleted
  { key: 'wall:250mm:area', name: 'Walls, 250 mm, area', unit: 'm²', qty: 18 },
  { key: 'wall:250mm:length', name: 'Walls, 250 mm, length', unit: 'm', qty: 6 },
];
const BLD_1 = [
  { key: 'mt:door:single-swing-door:d3e5c6d16d81:count', name: 'Doors: Single swing door: count', unit: 'EA', qty: 4 },
  { key: 'mt:wall:exterior-2-6:766edc08be75:length', name: 'Walls: Exterior 2x6: length', unit: 'm', qty: 52 },
];

test('WO-01 the rows our app made for this project; a count row\'s number is its given', () => {
  const held = fn('bimTakeoffHeld');
  const items = [
    { id: 'i1', name: 'Walls, 200 mm, area', type: 'fixed', unit: 'm²', qty: 18, origin: { app: APP, project: 'House', key: 'wall:200mm:area', at: '2026-12-09T10:00:00Z' } },
    { id: 'i2', name: 'Doors, 900 x 2100 mm', type: 'count', unit: 'EA', given: 2, origin: { app: APP, project: 'House', key: 'door:900x2100' } },
    { id: 'i3', name: 'Slab', type: 'area', unit: 'm²', origin: { app: APP, project: 'House', key: 'slab' } },
    { id: 'i4', name: 'Earthwork', type: 'fixed', unit: 'm³', qty: 3, origin: { app: 'CivilCraft', project: 'House', key: 'cut' } },
    { id: 'i5', name: 'Old', type: 'fixed', unit: 'm', qty: 3, origin: { app: APP, project: 'house', key: 'y' } },
    { id: 'i6', name: 'Drawn on a sheet', type: 'fixed', unit: 'm', qty: 5 },
    { id: 'i7', name: 'Counted by hand', type: 'count', unit: 'EA', origin: { app: APP, project: 'House', key: 'c' } },
    null,
  ];
  assert.deepEqual(held(items, APP, 'House'), [
    { key: 'wall:200mm:area', name: 'Walls, 200 mm, area', unit: 'm²', qty: 18, count: false },
    { key: 'door:900x2100', name: 'Doors, 900 x 2100 mm', unit: 'EA', qty: 2, count: true },
  ], 'another app, another project (case kept), no origin, a count without given: not ours');
  assert.equal(items[1].qty, undefined, 'the rows are not changed');
});

test('WO-01 a missing name, unit or number; not an array', () => {
  const held = fn('bimTakeoffHeld');
  assert.deepEqual(held([
    { type: 'fixed', origin: { app: APP, project: 'P', key: 'k1' } },
    { type: 'count', given: null, name: '', unit: 7, origin: { app: APP, project: 'P', key: 'k2' } },
    { type: 'fixed', qty: 1, origin: { app: APP, project: 'P', key: '' } },
    { type: 'fixed', qty: 1, origin: null },
  ], APP, 'P'), [
    { key: 'k1', name: 'k1', unit: '', qty: 0, count: false },
    { key: 'k2', name: 'k2', unit: '', qty: 0, count: true },
  ]);
  assert.deepEqual(held(null, APP, 'P'), []);
  assert.deepEqual(held({ items: [] }, APP, 'P'), []);
});

test('WO-01 on the rows TakeoffCraft\'s own import made', () => {
  const held = fn('bimTakeoffHeld');
  const tc = takeoff();
  importTo(tc, 'House', OWN_1);
  importTo(tc, 'Barn', [{ key: 'wall:200mm:area', name: 'Walls, 200 mm, area', unit: 'm²', qty: 5 }]);
  assert.deepEqual(held(tc.state.items, APP, 'House'), [
    { key: 'wall:200mm:area', name: 'Walls, 200 mm, area', unit: 'm²', qty: 18, count: false },
    { key: 'wall:200mm:length', name: 'Walls, 200 mm, length', unit: 'm', qty: 6, count: false },
    { key: 'door:900x2100', name: 'Doors, 900 x 2100 mm', unit: 'EA', qty: 2, count: true },
  ]);
});

test('WO-02 a 0 for each held row the model no longer gives; a count row as a count', () => {
  const gone = fn('bimTakeoffGone');
  const held = [
    { key: 'wall:200mm:area', name: 'Walls, 200 mm, area', unit: 'm²', qty: 18, count: false },
    { key: 'door:900x2100', name: 'Doors, 900 x 2100 mm', unit: 'EA', qty: 2, count: true },
    { key: 'wall:250mm:area', name: 'Walls, 250 mm, area', unit: 'm²', qty: 9, count: false },
    { key: 'roof:area', name: 'Roofs, area', unit: 'm²', qty: 0, count: false },
  ];
  const items = [{ key: 'WALL:250MM:AREA', qty: 18 }];
  assert.deepEqual(gone(held, items, ''), [
    { key: 'wall:200mm:area', name: 'Walls, 200 mm, area', unit: 'm²', qty: 0 },
    { key: 'door:900x2100', name: 'Doors, 900 x 2100 mm', unit: 'EA', qty: 0, as: 'count' },
  ], 'a key still given (case ignored) and a row already at 0 are left alone');
  assert.equal(held[0].qty, 18, 'held is not changed');
});

test('WO-02 keep: the building\'s rows stay when it could not be read; each key once; not arrays', () => {
  const gone = fn('bimTakeoffGone');
  const held = [
    { key: 'mt:door:single-swing-door:d3e5c6d16d81:count', name: 'D', unit: 'EA', qty: 4, count: false },
    { key: 'MT:wall:exterior-2-6:766edc08be75:length', name: 'W', unit: 'm', qty: 52, count: false },
    { key: 'door:900x2100', name: 'Doors', unit: 'EA', qty: 2, count: true },
    { key: 'Door:900x2100', name: 'Doors again', unit: 'EA', qty: 2, count: true },
    { key: 'x', name: 'X', unit: 'm', qty: '3', count: false },
    { key: '', name: 'Y', unit: 'm', qty: 3, count: false },
    null,
  ];
  assert.deepEqual(gone(held, [], 'mt:'), [{ key: 'door:900x2100', name: 'Doors', unit: 'EA', qty: 0, as: 'count' }]);
  assert.deepEqual(gone(held, [], 'MT:').length, 1, 'keep is compared with case ignored');
  assert.deepEqual(gone(held, null, '').map((z) => z.key),
    ['mt:door:single-swing-door:d3e5c6d16d81:count', 'MT:wall:exterior-2-6:766edc08be75:length', 'door:900x2100']);
  assert.deepEqual(gone(null, [], ''), []);
});

test('WO-02 with TakeoffCraft\'s own import: the row goes to 0 in place, its rates kept', () => {
  const held = fn('bimTakeoffHeld'), gone = fn('bimTakeoffGone');
  const tc = takeoff();
  importTo(tc, 'House', OWN_1);
  rowOf(tc, 'wall:200mm:area').mat = 5500;   // the estimator's material rate
  const zeros = gone(held(tc.state.items, APP, 'House'), OWN_2, '');
  const r = importTo(tc, 'House', OWN_2.concat(zeros));
  assert.deepEqual({ added: r.added, updated: r.updated, same: r.same }, { added: 2, updated: 3, same: 0 });
  assert.deepEqual(rowsOf(tc), { 'wall:200mm:area': 0, 'wall:200mm:length': 0, 'door:900x2100': 0,
    'wall:250mm:area': 18, 'wall:250mm:length': 6 });
  assert.equal(rowOf(tc, 'wall:200mm:area').mat, 5500, 'the rate stays on the row');
  assert.equal(tc.state.items.length, 5, 'no row made twice');
});

test('WO-03 one file: each key once, the zeros kept first, the rest cut in order', () => {
  const merge = fn('bimTakeoffMerge');
  const a = { key: 'a', qty: 1 }, b = { key: 'b', qty: 2 }, b2 = { key: 'B', qty: 9 }, c = { key: 'c', qty: 3 };
  const z = { key: 'z', qty: 0 }, za = { key: 'A', qty: 0 };
  assert.deepEqual(merge([[a, b], [b2, c]], [z], 500), { items: [a, b, c, z], cut: 0 }, 'a repeated key is not cut');
  const m = merge([[a, b], [c]], [z], 3);
  assert.deepEqual(m, { items: [a, b, z], cut: 1 });
  assert.equal(m.items[0], a, 'the objects given, not copies');
  assert.deepEqual(merge([[a]], [za, z, z], 500), { items: [a, z], cut: 0 }, 'a zero for a real key, or twice: dropped');
  assert.deepEqual(merge([[a, b]], [z, { key: 'y', qty: 0 }], 1), { items: [z], cut: 3 }, 'more zeros than room');
  assert.deepEqual(merge([[a, b], 'x', null], null, 2.7), { items: [a, b], cut: 0 }, 'max floored; not arrays skipped');
  assert.deepEqual(merge([[a, b, c]], [], 0), { items: [a, b, c], cut: 0 }, 'max under 1: 500');
  assert.deepEqual(merge(null, [z], 'x'), { items: [z], cut: 0 });
});

test('WO-03 at TakeoffCraft\'s 500: nothing it would skip', () => {
  const merge = fn('bimTakeoffMerge');
  const real = Array.from({ length: 499 }, (_, i) => ({ key: 'k:' + i, name: 'K' + i, unit: 'm', qty: i + 1 }));
  const zeros = [{ key: 'z:1', name: 'Z1', unit: 'm', qty: 0 }, { key: 'z:2', name: 'Z2', unit: 'm', qty: 0 }];
  const m = merge([real], zeros, 500);
  assert.equal(m.items.length, 500);
  assert.equal(m.cut, 1);
  const r = TC.readQuantities({ format: 'cadcraft-quantities', version: 1, app: APP, project: 'P', items: m.items });
  assert.equal(r.skipped, 0, 'TakeoffCraft keeps every item sent');
  assert.deepEqual(r.items.slice(-2).map((i) => i.key), ['z:1', 'z:2']);
});

test('WO-03 the whole link through TakeoffCraft\'s own import (e01 A to D)', () => {
  const tc = takeoff();
  link(tc, 'House', OWN_1, BLD_1);
  assert.deepEqual(rowsOf(tc), { 'wall:200mm:area': 18, 'wall:200mm:length': 6, 'door:900x2100': 2,
    'mt:door:single-swing-door:d3e5c6d16d81:count': 4, 'mt:wall:exterior-2-6:766edc08be75:length': 52 });
  tc.state.items = tc.state.items.filter((it) => it.origin.key !== 'wall:200mm:length');   // the estimator deleted it
  link(tc, 'House', OWN_2, []);   // the walls made 250 mm, the doors deleted here and in BIM, no building any more
  assert.deepEqual(rowsOf(tc), { 'wall:200mm:area': 0, 'door:900x2100': 0,
    'mt:door:single-swing-door:d3e5c6d16d81:count': 0, 'mt:wall:exterior-2-6:766edc08be75:length': 0,
    'wall:250mm:area': 18, 'wall:250mm:length': 6 }, 'gone rows at 0; a row the estimator deleted is not brought back');
  const tc2 = takeoff();
  link(tc2, 'House', OWN_1, BLD_1);
  link(tc2, 'House', OWN_1, null);   // the building could not be read
  assert.equal(rowsOf(tc2)['mt:door:single-swing-door:d3e5c6d16d81:count'], 4, 'its rows kept as they were');
  assert.equal(tc2.state.items.length, 5);
});

test('WO-04 added, same, gone, changed; a unit change is a change', () => {
  const changes = fn('bimTakeoffChanges');
  const held = [
    { key: 'a', name: 'A', unit: 'm²', qty: 18, count: false },
    { key: 'b', name: 'B', unit: 'EA', qty: 2, count: true },
    { key: 'c', name: 'C', unit: 'm', qty: 5, count: false },
    { key: 'd', name: 'D', unit: 'm', qty: 0, count: false },
    { key: 'e', name: 'E', unit: 'm', qty: 4, count: false },
  ];
  const items = [
    { key: 'A', unit: 'm²', qty: 18 }, { key: 'b', unit: 'EA', qty: 0, as: 'count' }, { key: 'c', unit: 'ft', qty: 5 },
    { key: 'd', unit: 'm', qty: 0 }, { key: 'e', unit: 'm', qty: 6 }, { key: 'f', unit: 'm', qty: 3 },
    { key: 'g', unit: 'm', qty: 0 }, { key: 7, unit: 'm', qty: 1 }, { key: 'h', unit: 'm', qty: '3' }, null,
  ];
  assert.deepEqual(changes(held, items), { added: 1, updated: 2, same: 2, gone: 1, changes: [
    { name: 'B', from: 2, to: 0, unit: 'EA' },
    { name: 'C', from: 5, to: 5, unit: 'ft' },
    { name: 'E', from: 4, to: 6, unit: 'm' },
  ] });
  assert.deepEqual(changes(null, null), { added: 0, updated: 0, same: 0, gone: 0, changes: [] });
  assert.deepEqual(changes([{ key: 'k', name: 'K1', unit: 'm', qty: 1 }, { key: 'K', name: 'K2', unit: 'm', qty: 9 }],
    [{ key: 'k', unit: 'm', qty: 1 }]).same, 1, 'the first held row of a key wins');
});

test('WO-04 on the link: the second send of e01 A', () => {
  const changes = fn('bimTakeoffChanges');
  const tc = takeoff();
  link(tc, 'House', OWN_1, BLD_1);
  const held = fn('bimTakeoffHeld')(tc.state.items, APP, 'House');
  const zeros = fn('bimTakeoffGone')(held, OWN_2, '');
  const ch = changes(held, fn('bimTakeoffMerge')([OWN_2, []], zeros, 500).items);
  assert.deepEqual([ch.added, ch.updated, ch.same, ch.gone], [2, 0, 0, 5]);
});

test('WO-05 the status line', () => {
  const status = fn('bimTakeoffStatus');
  assert.equal(status({ added: 1, updated: 3, same: 10, gone: 4, changes: [] }, 0),
    'Takeoff updated from the model: 1 new, 3 changed, 4 gone (set to 0)');
  assert.equal(status({ added: 0, updated: 0, same: 12, gone: 0, changes: [] }, 0), 'Takeoff is up to date with the model');
  assert.equal(status({ added: 0, updated: 2, same: 0, gone: 0 }, 1),
    'Takeoff updated from the model: 2 changed. 1 quantity did not fit (Takeoff takes 500 at a time)');
  assert.equal(status({ gone: 1 }, 7),
    'Takeoff updated from the model: 1 gone (set to 0). 7 quantities did not fit (Takeoff takes 500 at a time)');
  assert.equal(status({ added: 0, updated: 0, gone: 0 }, 3),
    'Takeoff is up to date with the model. 3 quantities did not fit (Takeoff takes 500 at a time)');
  assert.equal(status(null, 0), 'Takeoff is up to date with the model');
  assert.equal(status(undefined, 'x'), 'Takeoff is up to date with the model');
  assert.equal(status({ added: '2', updated: NaN }, -1), 'Takeoff is up to date with the model');
});

test('WO-06 the project name: the pinned one first, cleaned as TakeoffCraft keeps it', () => {
  const project = fn('bimTakeoffProject');
  assert.equal(project('House', 'House v2'), 'House');
  assert.equal(project('', 'House v2'), 'House v2');
  assert.equal(project('   ', ' House v2 '), 'House v2');
  assert.equal(project(null, undefined), 'Project');
  assert.equal(project(undefined, ''), 'Project');
  assert.equal(project(42, 'A'), 'A');
  assert.equal(project('\u007f', 'B'), 'B');
  assert.equal(project('Ho\tuse\n', 'x'), 'Ho use');
  assert.equal(project('x'.repeat(250), ''), 'x'.repeat(200));
  assert.equal(project(' ' + 'y'.repeat(200) + 'z', ''), 'y'.repeat(200), 'trimmed, then cut');
  assert.equal(project('a'.repeat(199) + ' b', ''), 'a'.repeat(199), 'a cut that ends on a space is trimmed again');
  for (const raw of ['Ho\tuse\n', ' ' + 'y'.repeat(200) + 'z', 'House\u0000v2', 'a'.repeat(199) + ' b']) {
    const r = TC.readQuantities({ format: 'cadcraft-quantities', version: 1, app: APP, project: project(raw, ''),
      items: [{ key: 'k', name: 'K', unit: 'm', qty: 1 }] });
    assert.equal(r.project, project(raw, ''), 'the name sent is the name TakeoffCraft keeps: ' + JSON.stringify(raw));
  }
});

test('WO-07 the folder of TakeoffCraft\'s main script', () => {
  const core = fn('bimTakeoffCore');
  assert.equal(core('./assets/apps/takeoffcraft/0.15.1/takeoffcraft.js'), './assets/apps/takeoffcraft/0.15.1/');
  assert.equal(core('https://example.org/runtime/takeoffcraft-app/0.15.1/assets/apps/takeoffcraft/0.15.1/takeoffcraft.js?v=3#top'),
    'https://example.org/runtime/takeoffcraft-app/0.15.1/assets/apps/takeoffcraft/0.15.1/');
  assert.equal(core('a/b.js?x=/c'), 'a/');
  assert.equal(core('a/b.js#x/y'), 'a/');
  assert.equal(core('/b.js'), '/');
  assert.equal(core('takeoffcraft.js'), '');
  assert.equal(core('./assets/apps/takeoffcraft/0.15.1/'), '');
  assert.equal(core('a/b.css'), '');
  assert.equal(core(42), '');
  assert.equal(core(null), '');
  const page = fs.readFileSync(path.join(path.dirname(path.dirname(path.dirname(path.dirname(CORE)))), 'index.html'), 'utf8');
  const src = /<script type="module" src="([^"]+)">/.exec(page)[1];
  const dir = core(src);
  assert.ok(dir, 'the edition\'s own script has a folder');
  assert.ok(fs.existsSync(path.join(path.dirname(path.dirname(path.dirname(path.dirname(CORE)))), dir, 'modeltakeoff/read.js')),
    'the model-takeoff library is in it');
});

test('WO-08 whether a bus event means the model may have changed', () => {
  const due = fn('bimLinkDue');
  assert.equal(due({}, 'takeoffcraft'), true, 'saveSoon');
  assert.equal(due({ rev: 3 }, 'takeoffcraft'), true, 'building.changed');
  assert.equal(due(undefined, 'takeoffcraft'), true);
  assert.equal(due(null, 'detailcraft'), true);
  assert.equal(due({ block: 'takeoffcraft', what: 'quantities sent', n: 3 }, 'takeoffcraft'), false, 'its own send');
  assert.equal(due({ block: 'detailcraft', what: 'members sent', n: 1 }, 'takeoffcraft'), false, 'another app was sent ours');
  assert.equal(due({ block: 'cadcraft', what: 'drawing brought', ids: [] }, 'takeoffcraft'), true, 'a bring changes ours');
  assert.equal(due({ block: 'takeoffcraft', what: 'quantities sent' }, 'detailcraft'), false);
  assert.equal(due({ block: 'x', what: 'sent' }, 'takeoffcraft'), true, '"sent" alone is not a send');
  assert.equal(due({ block: '' }, ''), true, 'no listener named');
});

// WO-09: the engine as the build joins it (tests/unit/helpers/engine.mjs)
function box(x0, y0, z0, x1, y1, z1) {
  return { v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] };
}
const engine = async () => X;
const WALL = { id: 'w1', mesh: box(0, 0, 0, 4, 3, 0.2), bim: { type: 'wall', thickness: 0.2, height: 3, centerline: [[0, 0.1], [4, 0.1]], closed: false } };
const bld = (cls, kind, mesh) => ({ id: cls, t: 'solid', mesh, locked: true,
  bim: { type: kind, imported: true, building: true, ifcType: cls, guid: 'g-' + cls, storey: 'Level 1', file: 'Building (BIM)', psets: [] } });

test('WO-09 the BIM mode\'s building is left out of the app\'s own rows', async () => {
  const E = await engine();
  const q = E.takeoffCraftAppQty([WALL,
    bld('IFCWALL', 'wall', box(0, 0, 0, 4, 3, 0.2)), bld('IFCDOOR', 'door', box(0, 0, 0, 0.9, 2.1, 0.05)),
    bld('IFCSLAB', 'floor', box(0, -0.2, 0, 5, 0, 4)), bld('IFCCOLUMN', 'column', box(0, 0, 0, 0.3, 3, 0.3))], 'House', '2026-12-09T10:00:00Z');
  assert.deepEqual(q.items.map((i) => [i.key, i.qty]), [['wall:200mm:area', 12], ['wall:200mm:length', 4], ['wall:200mm:volume', 2.4]]);
});

test('WO-09 an imported element with its sizes is still counted', async () => {
  const E = await engine();
  const imported = { id: 'w2', mesh: box(0, 0, 0, 2, 3, 0.2), bim: { type: 'wall', imported: true, thickness: 0.2, height: 3,
    centerline: [[0, 0.1], [2, 0.1]], closed: false } };
  const q = E.takeoffCraftAppQty([WALL, imported], 'House', '2026-12-09T10:00:00Z');
  assert.deepEqual(q.items.map((i) => [i.key, i.qty]), [['wall:200mm:area', 18], ['wall:200mm:length', 6], ['wall:200mm:volume', 3.6]]);
});

// ---- C-11 to C-14: the link wired into the app ----
// a stand-in for TakeoffCraft's frame: its window.takeoffcraft with the model above and its importQuantities, which reads and
// imports a file with TakeoffCraft's own code (project-ui.js importQuantityFile: readQuantities, then importQuantities)
function frameOf(tc) {
  const F = { imports: 0 };
  F.win = { takeoffcraft: { model: tc, importQuantities(json) {
    F.imports++;
    const r = TC.readQuantities(json);
    if (!r.ok) return false;
    try { TC.importQuantities(tc, r); } catch (e) { return false; }
    return true;
  } } };
  return F;
}
const wallOf = (id, x, thk, h) => ({ id, mesh: box(x, 0, 0, x + 4, h || 3, thk), bim: { type: 'wall', thickness: thk, height: h || 3, centerline: [[x, thk / 2], [x + 4, thk / 2]], closed: false } });
const DOOR = { id: 'd1', bim: { type: 'door', width: 0.9, height: 2.1 } };
// the app as it is while Takeoff's frame is loaded; put back after each case
async function withTakeoff(objs, run) {
  const D = X.A3D_TCA, stat = { textContent: '' }, tc = takeoff(), F = frameOf(tc);
  const keep = { D: { frame: D.frame, ready: D.ready, el: D.el, open: D.open, sent: D.sent, project: D.project, busy: D.busy, again: D.again },
    objs: X.A3D.objs, tb: X.A3D.titleBlock, bim: X.A3D.bimModel, applying: X.A3D_BCA.applying };
  Object.assign(D, { frame: { contentWindow: F.win }, ready: true, el: { querySelector: () => stat }, open: false, sent: '', project: '', busy: null, again: 0 });
  X.A3D.titleBlock = { project: 'House' }; X.A3D.bimModel = null; X.A3D_BCA.applying = null; X.A3D.objs = objs;
  try { return await run({ D, tc, F, stat }); }
  finally { Object.assign(D, keep.D); X.A3D.objs = keep.objs; X.A3D.titleBlock = keep.tb; X.A3D.bimModel = keep.bim; X.A3D_BCA.applying = keep.applying; }
}

test('C-11 sent: the rows come in; the same model again sends nothing; walls made 250 mm send their 200 mm rows to 0', async () => {
  await withTakeoff([wallOf('w1', 0, 0.2), DOOR], async ({ D, tc, F, stat }) => {
    assert.equal(await X.takeoffCraftAppSend(), 4);
    assert.deepEqual(rowsOf(tc), { 'wall:200mm:area': 12, 'wall:200mm:length': 4, 'wall:200mm:volume': 2.4, 'door:900x2100': 1 });
    assert.equal(stat.textContent, 'Takeoff updated from the model: 4 new');
    assert.equal(D.project, 'House', 'the name is pinned at the first send (D6)');
    assert.equal(await X.takeoffCraftAppSyncIn(), 0, 'nothing changed: nothing sent');
    assert.equal(F.imports, 1);
    X.A3D.objs = [wallOf('w1', 0, 0.25), DOOR];
    assert.equal(await X.takeoffCraftAppSyncIn(), 7, '4 real items and 3 zeros');
    assert.deepEqual(rowsOf(tc), { 'wall:200mm:area': 0, 'wall:200mm:length': 0, 'wall:200mm:volume': 0, 'door:900x2100': 1,
      'wall:250mm:area': 12, 'wall:250mm:length': 4, 'wall:250mm:volume': 3 });
    assert.equal(stat.textContent, 'Takeoff updated from the model: 3 new, 3 gone (set to 0)');
    assert.equal(tc.state.items.length, 7, 'no row removed: the estimator\'s rates stay on the rows at 0');
    assert.equal(await X.takeoffCraftAppSyncIn(), 0, 'the rows at 0 are not sent again');
  });
});

test('C-11 a door deleted: its count row goes to 0; Send quantities sends even when nothing changed', async () => {
  await withTakeoff([wallOf('w1', 0, 0.2), DOOR], async ({ tc, F, stat }) => {
    await X.takeoffCraftAppSend();
    X.A3D.objs = [wallOf('w1', 0, 0.2)];
    assert.equal(await X.takeoffCraftAppSyncIn(), 4);
    const door = rowOf(tc, 'door:900x2100');
    assert.equal(door.type, 'count');
    assert.equal(door.given, 0);
    assert.equal(stat.textContent, 'Takeoff updated from the model: 1 gone (set to 0)');
    assert.equal(await X.takeoffCraftAppSend(), 3, 'Send quantities: the real items, the door already at 0');
    assert.equal(stat.textContent, 'Takeoff is up to date with the model');
    assert.equal(F.imports, 3);
  });
});

test('C-11 and C-14 the project renamed: the pinned name is kept, so the same rows update and none is made twice', async () => {
  await withTakeoff([wallOf('w1', 0, 0.2)], async ({ D, tc, stat }) => {
    await X.takeoffCraftAppSend();
    X.A3D.titleBlock = { project: 'House, renamed' };
    assert.equal(await X.takeoffCraftAppSyncIn(), 0, 'a new name alone changes no row');
    X.A3D.objs = [wallOf('w1', 0, 0.2, 3.5)];
    assert.equal(await X.takeoffCraftAppSyncIn(), 3);
    assert.equal(tc.state.items.length, 3);
    assert.ok(tc.state.items.every((it) => it.origin.project === 'House'));
    assert.equal(rowOf(tc, 'wall:200mm:area').qty, 14);
    assert.equal(stat.textContent, 'Takeoff updated from the model: 2 changed');
    assert.equal(D.project, 'House');
  });
});

test('C-11 one sending at a time: a Send pressed while one runs is sent once it is done', async () => {
  await withTakeoff([wallOf('w1', 0, 0.2)], async ({ D, F }) => {
    const a = X.takeoffCraftAppSend(), b = X.takeoffCraftAppSend(), c = X.takeoffCraftAppSyncIn();
    assert.equal(b, a, 'the second waits on the first');
    assert.equal(c, a);
    assert.equal(await a, 3);
    assert.equal(F.imports, 2, 'the first, then once more for the Sends asked meanwhile');
    assert.equal(D.busy, null);
    assert.equal(D.again, 0);
  });
});

test('C-11 and C-12 a sending waits for BIM\'s changes in flight, saying so', async () => {
  await withTakeoff([wallOf('w1', 0, 0.2)], async ({ F, stat }) => {
    let go;
    X.A3D_BCA.applying = new Promise((r) => { go = r; });
    assert.equal(X.bimCraftAppPending(), X.A3D_BCA.applying);
    const s = X.takeoffCraftAppSend();
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(stat.textContent, 'Waiting for BIM\'s changes to reach the model...');
    assert.equal(F.imports, 0, 'nothing sent while BIM applies');
    X.A3D.objs = [wallOf('w1', 0, 0.2), wallOf('w2', 5, 0.2)];   /* what the apply brought */
    X.A3D_BCA.applying = null; go(1);
    assert.equal(await s, 3);
    assert.equal(F.imports, 1);
    assert.equal(X.bimCraftAppPending(), null);
  });
});

test('C-11 Takeoff not loaded: nothing is sent, and the auto sync waits', async () => {
  const D = X.A3D_TCA, keep = { ready: D.ready, frame: D.frame };
  try {
    D.ready = false;
    assert.equal(await X.takeoffCraftAppSyncIn(), 0);
    assert.equal(await X.takeoffCraftAppSend(), 0);
  } finally { Object.assign(D, keep); }
});

test('C-13 the bus: a change schedules Takeoff\'s sync 600 ms on, unless it is a sending of its own or of our model elsewhere', () => {
  const T = X.A3D_TCA, Dt = X.A3D_DTC, H = X.A3D_HUBLIVE, keep = { t: T.ready, d: Dt.ready, auto: T.auto };
  const clear = () => { Object.keys(H.t).forEach((k) => { clearTimeout(H.t[k]); H.t[k] = 0; }); };
  try {
    assert.equal(X.bimLinkLive(), false, 'already listening, from the start');
    assert.ok(X.A3D_HUB.on['model.changed'].length >= 1 && X.A3D_HUB.on['building.changed'].length >= 1);
    T.ready = false; Dt.ready = false;
    assert.equal(X.bimLinkHeard({}), 0, 'nothing loaded: nothing waits');
    T.ready = true; T.auto = true;
    assert.equal(H.wait, 600);
    assert.equal(X.bimLinkHeard({}), 1); assert.ok(H.t.takeoff); clear();
    assert.equal(X.bimLinkHeard({ block: 'takeoffcraft', what: 'quantities sent', n: 3 }), 0);
    assert.equal(X.bimLinkHeard({ block: 'cadcraft', what: 'drawing sent' }), 0);
    assert.equal(X.bimLinkHeard({ block: 'cadcraft', what: 'drawing brought', ids: ['a'] }), 1); clear();
    X.hubEmit('building.changed', { rev: 2 });
    assert.ok(H.t.takeoff, 'the building applied is heard too'); clear();
    Dt.ready = true;
    assert.equal(X.bimLinkHeard({ block: 'detailcraft', what: 'members sent' }), 0);
    assert.equal(X.bimLinkHeard({}), 2, 'Takeoff and Detail, each its own timer'); clear();
    T.auto = false;
    assert.equal(X.bimLinkHeard({}), 1, 'Takeoff turned off: Detail alone'); clear();
  } finally { clear(); T.ready = keep.t; Dt.ready = keep.d; T.auto = keep.auto; }
});

test('C-13 and C-14 a sync runs only into a frame that holds this project\'s work, ready and not being restored', () => {
  const T = X.A3D_TCA, C = X.A3D_CRAFTDOC, keep = { ready: T.ready, L: C.loaded.takeoff, busy: C.busy.takeoff };
  try {
    T.ready = true;
    C.loaded.takeoff = { doc: X.A3D_DOCS.active, sig: '' }; C.busy.takeoff = false;
    assert.equal(X.bimCraftDocLive('takeoff'), true);
    C.busy.takeoff = true;
    assert.equal(X.bimCraftDocLive('takeoff'), false, 'being restored or kept');
    C.busy.takeoff = false;
    C.loaded.takeoff = { doc: String(X.A3D_DOCS.active) + '-another', sig: '' };
    assert.equal(X.bimCraftDocLive('takeoff'), false, 'another project\'s work');
    assert.equal(X.bimLinkRun('takeoff'), false, 'so its sync does not run');
    C.loaded.takeoff = { doc: X.A3D_DOCS.active, sig: '' }; T.ready = false;
    assert.equal(X.bimCraftDocLive('takeoff'), false, 'not ready');
    assert.equal(X.bimCraftDocLive('nothing'), false);
  } finally { T.ready = keep.ready; C.loaded.takeoff = keep.L; C.busy.takeoff = keep.busy; }
});

test('C-14 the pinned name is one of the links kept with the project', () => {
  assert.deepEqual(X.bimCraftDocEntry('takeoff').links, ['sent', 'project']);
  assert.deepEqual(X.bimCraftsLinks('takeoff', { sent: '12:345', project: 'House', busy: {}, ready: true }), { sent: '12:345', project: 'House' });
});
