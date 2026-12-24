/* V364's work-order tests (docs/work-orders/v364/SPEC.md): the building's floor areas by usage (bim/building-areas.js) and one selection (hub/hub-select.js).
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v364/v364.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v364/v364.test.mjs
   A function not built yet fails its own cases and no others. The files are read as text (missing: nothing is built yet).
   Expected numbers are worked by hand or measured on BimCraft's own core (docs/research/experiments/v364-mass-building/),
   not taken from an implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FILES = ['src/js/engine/bim/building-areas.js', 'src/js/engine/hub/hub-select.js'];
const NAMES = ['bimBldLevelAreas', 'bimBldUseOf', 'bimBldUseSet', 'bimBldUseGroups', 'bimSelGuids', 'bimSelIds', 'bimSelSame'];
function load() {
  let src = FILES.map((f) => path.join(ROOT, f)).filter((p) => fs.existsSync(p)).map((p) => fs.readFileSync(p, 'utf8').replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n')).join('\n');
  if (process.env.V364_REF) src += fs.readFileSync(process.env.V364_REF, 'utf8');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet'); return X[n]; };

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
