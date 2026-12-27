/* V405 (docs/work-orders/v405/SPEC.md): the toolbar's groups. Expected values are worked by hand from the spec. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from './helpers/engine.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FROM = {
  'bimTgPick': 'src/js/engine/ui/tool-groups.js',
  'bimTgRow': 'src/js/engine/ui/tool-groups.js',
  'bimTgTip': 'src/js/engine/ui/tool-groups.js'
};   // each function and the file it is written in
function load() {
  const out = {};
  const ref = process.env.WO_REF ? fs.readFileSync(process.env.WO_REF, 'utf8') : '';
  for (const file of new Set(Object.values(FROM))) {
    const p = path.join(ROOT, file);
    const src = fs.existsSync(p) ? fs.readFileSync(p, 'utf8').replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\s*$/, '\n') : '';
    const names = Object.keys(FROM).filter((n) => FROM[n] === file);
    Object.assign(out, new Function(src + '\n' + ref + '\nreturn {' + names.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')());
  }
  return out;
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet'); return X[n]; };

const wall = { name: 'Wall', id: 'cmd:WALL', icon: 'wall' };
const line = { name: 'Line', id: 'cmd:LINE', icon: 'line', more: [{ name: 'Line', id: 'cmd:LINE', icon: 'line' }, { name: 'Arc', id: 'cmd:ARC', icon: 'arc' }] };
const sel = { name: 'Select', id: 'cs:select', icon: 'select' }, dist = { name: 'Measure', id: 'cmd:DIST', icon: 'measure' };
const all = () => true;

test('WO-01 bimTgPick: the variant used last is on the button, and the slot keeps its own name', () => {
  const f = fn('bimTgPick');
  assert.deepEqual(f(line, { 'cmd:LINE': 'cmd:ARC' }), { slot: 'cmd:LINE', name: 'Arc', id: 'cmd:ARC', icon: 'arc', more: 2 });
  assert.deepEqual(f(line, {}), { slot: 'cmd:LINE', name: 'Line', id: 'cmd:LINE', icon: 'line', more: 2 });
});
test('WO-01 bimTgPick: a variant that is gone falls back; a tool with no variants says none', () => {
  const f = fn('bimTgPick');
  assert.equal(f(line, { 'cmd:LINE': 'cmd:SPLINE' }).id, 'cmd:LINE');
  assert.deepEqual(f(wall, { 'cmd:WALL': 'cmd:ARC' }), { slot: 'cmd:WALL', name: 'Wall', id: 'cmd:WALL', icon: 'wall', more: 0 });
});
test('WO-02 bimTgRow: a line between groups, none at the ends', () => {
  const r = fn('bimTgRow')([[sel], [wall, line], [dist]], all, 9);
  assert.deepEqual(r.row, [sel, { line: true }, wall, line, { line: true }, dist]);
  assert.deepEqual(r.more, []);
});
test('WO-02 bimTgRow: a group whose tools are not there leaves no line behind', () => {
  assert.deepEqual(fn('bimTgRow')([[sel], [wall], [dist]], (id) => id !== 'cmd:WALL', 9).row, [sel, { line: true }, dist]);
  assert.deepEqual(fn('bimTgRow')([[wall], [dist]], (id) => id !== 'cmd:WALL', 9).row, [dist]);
});
test('WO-02 bimTgRow: what does not fit goes to More in its order, and a line is not a tool', () => {
  const r = fn('bimTgRow')([[sel], [wall, line], [dist]], all, 2);
  assert.deepEqual(r.row, [sel, { line: true }, wall]);
  assert.deepEqual(r.more, [line, dist]);
  assert.deepEqual(fn('bimTgRow')([[sel]], all, 0), { row: [], more: [sel] });
});
test('WO-03 bimTgTip: name, key, what it does; no empty brackets', () => {
  const f = fn('bimTgTip');
  assert.equal(f('Wall', 'WA', 'draw a wall by its ends'), 'Wall (WA): draw a wall by its ends');
  assert.equal(f('Wall', '', 'draw a wall by its ends'), 'Wall: draw a wall by its ends');
  assert.equal(f('Wall', 'WA', ''), 'Wall (WA)');
  assert.equal(f('Wall', null, undefined), 'Wall');
});

const E = loadEngine(), every = Object.values(E.BIM_TG_STEPS).flat(2).flatMap((t) => t.more || [t]).concat(Object.values(E.BIM_TG_ROLES).flatMap((r) => Object.values(r).flat()).map((t) => ({ name: t[0], id: t[1], icon: t[2] })));
test('every tool and every other way of one has an icon, and a tool of its own words where it is not a command', () => {
  assert.deepEqual(every.filter((t) => !/^<svg aria-hidden="true" /.test(E.bimTgIcon(t.icon))).map((t) => t.name), []);
  assert.deepEqual(every.filter((t) => !/^(cmd|craft):/.test(t.id) && !E.BIM_TG_SAY[t.id]).map((t) => t.id), []);
});
test('a tool with other ways is the first of them, and no step has a tool twice', () => {
  for (const [k, G] of Object.entries(E.BIM_TG_STEPS)) {
    const T = G.flat(), ids = T.flatMap((t) => (t.more || [t]).map((v) => v.id));
    assert.equal(G.length, 4, k); assert.ok(T.length <= 9, k); assert.equal(new Set(ids).size, ids.length, k);
    for (const t of T) if (t.more) assert.deepEqual([t.more[0].id, t.more[0].name], [t.id, t.name]);
  }
});
test('a role\'s own tools go first in Make, and Pan is with Select under a finger', () => {
  const G = E.bimTgGroups('building', 'struct', true);
  assert.deepEqual(G.map((g) => g.map((t) => t.name)), [['Select', 'Pan'], ['Column', 'Beam', 'Footing', 'Wall', 'Door', 'Window', 'Room', 'Stair'], ['Make building'], ['Measure']]);
  assert.deepEqual(E.bimTgGroups('site', 'survey', false)[1].map((t) => t.name), ['Check a survey', 'Open LandXML', 'Lots']);
});
test('as rows: each other way after its tool, the drawing tool with the first', () => {
  assert.deepEqual(E.bimTgFlat([[E.BIM_TG_STEPS.site[3][2]]]), [['Measure', 'cmd:DIST', 'inqdist'], ['Measure area', 'cmd:AREA']]);
});
