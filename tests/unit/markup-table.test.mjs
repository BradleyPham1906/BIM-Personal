// V429 (docs/work-orders/v429/SPEC.md): the markups as a table: columns, filters, order, groups, totals, and what a project adds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine(), J = (v) => JSON.parse(JSON.stringify(v));
const C = X.bimMlCols([{ id: 'c1', nm: 'Cost', t: 'num' }]), K = (o) => X.bimMlLook(o || {});
const row = (key, c, v, m) => ({ key, q: {}, c, v: v || {}, m: m || {} });
const R = [row('a', { s: 'Move the door', to: 'Ann', c1: '1200' }, { val: 2 }, { len: 2 }), row('b', { s: 'Paint', to: '', c1: '' }, { val: '' }, { cnt: 3 }), row('c', { s: 'door 10', to: 'Bo', c1: '50.5' }, { val: 10 }, { len: 10, area: 4 }), row('d', { s: 'Door 9', to: 'ann', c1: 'x' }, { val: 1 })];
const ids = (V) => J(V.R.map((r) => r.key)).join('');
const view = (o) => X.bimMlView(R, C, { F: { find: '', c: {} }, sort: '', down: false, by: '', ...o });

test('what a browser keeps of the table is read carefully', () => {
  assert.deepEqual(J(K(null)), { o: [], h: {}, n: {}, w: {}, by: '', ht: 0, on: false });
  const q = J(K({ o: ['s', 's', '<b>', 'c12'], h: { st: 1, 'x y': 1 }, w: { s: 9999, st: 'a', to: 3 }, by: '"', ht: 5, on: 'yes' }));
  assert.deepEqual(q, { o: ['s', 'c12'], h: { st: 1 }, n: {}, w: { s: 900, to: 50 }, by: '', ht: 120, on: false });
});
test('columns are hidden, shown and moved, and a new one stands where it belongs', () => {
  const k = K({ h: { sheet: 1 }, n: { no: 1 } }), L = () => J(X.bimMlShown(C, k).map((c) => c.id));
  assert.ok(!L().includes('sheet') && L().includes('no') && L().includes('c1') && !L().includes('lay'));
  assert.ok(X.bimMlMove(C, k, 's', -1)); let l = L(); assert.equal(l.indexOf('s'), l.indexOf('kind') - 1);
  assert.ok(X.bimMlMove(C, k, 's', 'st')); l = L(); assert.equal(l.indexOf('s'), l.indexOf('st') + 1); assert.equal(X.bimMlMove(C, k, L()[0], -1), false);
  assert.equal(X.bimMlOrder(C, K({ o: ['st', 'gone', 'kind'] })).length, C.length);
});
test('sorted: 2 before 10, capitals do not matter, what is empty is last either way round', () => {
  assert.equal(ids(view({ sort: 's' })), 'dcab'); assert.equal(ids(view({ sort: 'val' })), 'dacb'); assert.equal(ids(view({ sort: 'val', down: true })), 'cadb'); assert.equal(ids(view({ sort: 'to', down: true })), 'cadb');
});
test('filtered by words in any column, and by the values let through', () => {
  assert.equal(ids(view({ F: { find: 'DOOR ann', c: {} } })), 'ad'); assert.equal(ids(view({ F: { find: '', c: { to: ['', 'Bo'] } } })), 'bc');
  const F = { find: 'door', c: { to: ['Bo'] } }; assert.deepEqual(J(X.bimMlChoices(R, F, C, 'to')), [['Ann', 1], ['ann', 1], ['Bo', 1]]);
  assert.deepEqual(J(X.bimMlChoices(R, { find: 'paint', c: { to: ['Gone'] } }, C, 'to')).map((q) => q[1]).sort(), [0, 1], 'one ticked stays in the list, though nothing has it');
});
test('grouped, with what each group comes to', () => {
  const V = view({ by: 'to', sort: 's' }); assert.deepEqual(J(V.G.map((g) => [g.hd, g.R.map((r) => r.key).join('')])), [['ann', 'd'], ['Ann', 'a'], ['Bo', 'c'], ['', 'b']]);
  assert.deepEqual(J(V.T), { n: 4, cnt: 3, len: 12, area: 4, vol: 0, c: { c1: 1250.5 } });
});
test('a project\'s own columns and statuses, as a file has them', () => {
  assert.equal(X.bimMoKeep({ c: [{ id: 'x1', nm: 'A' }], s: 'no' }), null);
  assert.deepEqual(J(X.bimMoKeep({ c: [{ id: 'c1', nm: ' Cost ', t: 'num', o: ['a'] }, { id: 'c1', nm: 'Twice' }, { id: 'c2', nm: 'Trade', t: 'pick', o: ['Plumbing', '', 'Plumbing', 3] }, { id: 'c3', nm: '' }], s: [{ id: 's1', nm: 'With the engineer', as: 'boss' }] })),
    { c: [{ id: 'c1', nm: 'Cost', t: 'num' }, { id: 'c2', nm: 'Trade', t: 'pick', o: ['Plumbing'] }], s: [{ id: 's1', nm: 'With the engineer', as: 'open' }] });
  assert.equal(X.bimMoNext([{ id: 'c2' }, { id: 'c7' }], 'c'), 'c8');
});
test('what may stand in a column', () => {
  const t = (c, v) => J(X.bimMoTake({ nm: 'It', ...c }, v));
  assert.deepEqual(t({ t: 'num' }, '$1,200.50'), { v: '1200.5' }); assert.ok(t({ t: 'num' }, 'twelve').bad); assert.deepEqual(t({ t: 'num' }, ''), { v: '' });
  assert.ok(t({ t: 'pick', o: ['A'] }, 'B').bad); assert.deepEqual(t({ t: 'pick', o: ['A'] }, 'A'), { v: 'A' }); assert.deepEqual(t({ t: 'tick' }, 'x'), { v: '' });
});
test('a status of one\'s own counts as one of the four, and a markup keeps it and its columns through a file', () => {
  X.A3D.pres = X.bimPresValid({ v: 1, boards: [], order: [], ml: { s: [{ id: 's1', nm: 'With the engineer', as: 'open' }, { id: 's2', nm: 'Checked on site', as: 'acc' }], c: [{ id: 'c1', nm: 'Cost', t: 'num' }, { id: 'c2', nm: 'Urgent', t: 'tick' }] } });
  assert.equal(X.A3D.pres.ml.s.length, 2); assert.equal(X.bimMkStat('s2'), 'Checked on site'); assert.equal(X.bimMkStat('s9'), 'Open');
  assert.equal(X.bimPuToDo({ st: 's1' }), true); assert.equal(X.bimPuToDo({ st: 's2' }), false); assert.equal(X.bimPuCol({ st: 's2' }), X.bimPuCol({ st: 'acc' })); assert.equal(X.bimPuLate({ st: 's1', due: '2026-01-01' }, '2027-01-01'), true);
  const n = J(X.bimBobValid([{ id: 'e1', t: 'mk', k: 'cloud', x: 1, y: 1, w: 9, h: 9, st: 's2', cv: { c1: '1200', c2: '1', zz: 'no', c3: '' }, rp: [{ st: 's2', by: 'Ann' }] }], []))[0];
  assert.equal(n.st, 's2'); assert.deepEqual(n.cv, { c1: '1200', c2: '1' }); assert.equal(n.rp[0].st, 's2'); assert.equal(X.bimMoSays(n), 'Cost 1200, Urgent');
  const T = J(X.bimAnThread({ ...n, rp: [] }, 'x')).pop(); assert.equal(T.state, 'Accepted', 'a PDF knows four'); assert.match(T.s, /^Checked on site/);
  assert.equal(X.bimMtBare({ ...n }).cv, undefined);
});
