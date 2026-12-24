/* V365's work-order tests (docs/work-orders/v365/SPEC.md): the pure functions of src/js/engine/site-tools/mass-building.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v365/v365.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v365/v365.test.mjs
   A function not built yet fails its own cases and no others. The files are read as text (missing: nothing is built yet).
   Expected numbers are worked by hand or measured on BimCraft's own core (docs/research/experiments/v364-mass-building/),
   not taken from an implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FILES = ['src/js/engine/site-tools/mass-building.js'];
const NAMES = ['bimMbRing', 'bimMbInset', 'bimMbSeed', 'bimMbStack', 'bimMbFit', 'bimMbSaid'];
function load() {
  let src = FILES.map((f) => path.join(ROOT, f)).filter((p) => fs.existsSync(p)).map((p) => fs.readFileSync(p, 'utf8').replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n')).join('\n');
  if (process.env.V365_REF) src += fs.readFileSync(process.env.V365_REF, 'utf8');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet'); return X[n]; };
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
  for (const k of ['none', 'courtyard', 'usages', 'levels', 'many', 'shape']) assert.ok(f({ error: k }).length > 30 && !/undefined|could not/.test(f({ error: k })), k);
  assert.equal(f({ error: 'x' }), 'The building could not be made: x');
});
