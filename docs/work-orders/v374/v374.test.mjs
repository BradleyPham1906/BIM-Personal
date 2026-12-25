/* v374.test.mjs -- V374: work by role. WO-01 to WO-07 of SPEC.md part 4 (commands/words.js, properties/units-text.js, ui/roles.js,
   workflow/wf-site.js), worked by hand. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../../../tests/unit/helpers/engine.mjs';

const X = loadEngine();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not there yet'); return X[n]; };
const same = (f, ...a) => { const b = JSON.stringify(a), r = f(...a); assert.equal(JSON.stringify(a), b, 'the input was changed'); return r; };
const list = (a) => Array.from(a);

/* ---- WO-01 ---- */
const T = [[['punch list', 'snag'], ['P']], [['rebar', 'reinforcement'], ['F', 'W']], [['wall'], ['A']], [['retaining wall'], ['R', 'A']], [['cut and fill'], ['C']], [['truss'], ['S']]];
test('WO-01 bimWdFind: a phrase as it is typed, in any case and spacing', () => {
  const f = fn('bimWdFind');
  assert.deepEqual(list(same(f, 'punch list', T)), ['P']);
  assert.deepEqual(list(f('  Punch-List ', T)), ['P']);
  assert.deepEqual(list(f('rebar', T)), ['F', 'W']);
});
test('WO-01 bimWdFind: the exact phrase first, then the one that begins so, then the one inside; no id twice', () => {
  const f = fn('bimWdFind');
  assert.deepEqual(list(f('retaining wall', T)), ['R', 'A'], 'exact R, A; wall inside gives A, there already');
  assert.deepEqual(list(f('retaining wall drainage', T)), ['A', 'R'], 'both inside: the table\'s order');
  assert.deepEqual(list(f('punch', T)), ['P']);
});
test('WO-01 bimWdFind: a plural is the same word, a part of a word is not', () => {
  const f = fn('bimWdFind');
  assert.deepEqual(list(f('snags', T)), ['P']); assert.deepEqual(list(f('punch lists', T)), ['P']); assert.deepEqual(list(f('truss', T)), ['S']);
  assert.deepEqual(list(f('wallpaper', T)), []); assert.deepEqual(list(f('drywall', T)), []);
});
test('WO-01 bimWdFind: a beginning needs three letters, and nothing typed is nothing found', () => {
  const f = fn('bimWdFind');
  assert.deepEqual(list(f('re', T)), []); assert.deepEqual(list(f('reb', T)), ['F', 'W']);
  assert.deepEqual(list(f('', T)), []); assert.deepEqual(list(f(null, T)), []); assert.deepEqual(list(f('and', T)), [], 'a word inside a phrase does not find it');
});

/* ---- WO-05 ---- */
const R = [{ id: 'a', name: 'Architect', ws: 'build', tab: 'arch', does: [['Draw a wall', 'cad:WALL'], ['Print', 'cad:EXPORTPDF']] }, { id: 's', name: 'On site', ws: 'issue', tab: 'markup', does: [['Punch item', 'site:punch']] }];
test('WO-05 bimRoStart: a role\'s start, without a tool that is not there', () => {
  const f = fn('bimRoStart'), r = same((L, id) => f(L, id, (x) => x !== 'cad:EXPORTPDF'), R, 'a');
  assert.equal(r.id, 'a'); assert.equal(r.ws, 'build'); assert.equal(r.tab, 'arch'); assert.equal(JSON.stringify(r.does), '[["Draw a wall","cad:WALL"]]');
});
test('WO-05 bimRoStart: six at most, and a role it does not know is no role', () => {
  const f = fn('bimRoStart'), L = [{ id: 'x', name: 'X', ws: 'site', tab: 't', does: Array.from({ length: 9 }, (_, i) => ['n' + i, 'k' + i]) }];
  assert.equal(f(L, 'x', () => true).does.length, 6); assert.equal(f(L, 'x', (k) => k !== 'k0').does[0][1], 'k1', 'the missing one leaves room for the next'); assert.equal(f(L, 'zz', () => true), null); assert.equal(f(L, null, () => true), null);
});

/* ---- WO-06 ---- */
const J = 'data:image/jpeg;base64,/9j/AA==';
test('WO-06 bimSiClean: what was kept comes back, what is not an item goes', () => {
  const f = fn('bimSiClean'), a = { id: 's1', type: 'punch', title: 'Door 12 sticks', text: '', who: 'Joiner', due: '2027-01-08', done: true, day: '2026-12-28', doneDay: '2026-12-30', crew: 0, weather: '', at: [3, -4, 'Level 1'], photos: [J] };
  assert.equal(JSON.stringify(same(f, [a])), JSON.stringify([a]));
  assert.equal(f([null, 7, {}, { id: 's2', type: 'memo', day: '2026-12-28' }, { id: 's3', type: 'log' }, { id: 'x"y', type: 'log', day: '2026-12-28' }]).length, 0, 'no type, no day, an id that is not one'); assert.equal(f([a, a]).length, 1, 'an id once'); assert.equal(f('no').length, 0);
});
test('WO-06 bimSiClean: each field made safe', () => {
  const f = fn('bimSiClean'), r = f([{ id: 's4', type: 'log', day: '2026-12-28', title: 'x'.repeat(400), due: 'soon', done: 'yes', doneDay: '2026-12-30', crew: -3, at: [1, 'a'], photos: ['javascript:1', J, 'data:image/svg+xml;base64,AA'] }])[0];
  assert.equal(r.title.length, 300); assert.equal(r.due, ''); assert.equal(r.done, false, 'only true is done'); assert.equal(r.doneDay, '', 'not done has no day'); assert.equal(r.crew, 0); assert.equal(r.at, null); assert.deepEqual(list(r.photos), [J]); assert.equal(r.who, '');
  assert.equal(f([{ id: 's5', type: 'log', day: '2026-12-28', crew: 14.6 }])[0].crew, 14); assert.equal(f([{ id: 's6', type: 'photo', day: '2026-12-28', photos: Array(20).fill(J) }])[0].photos.length, 12);
});

/* ---- WO-07 ---- */
test('WO-07 bimSiDay: one day on site, added up', () => {
  const f = fn('bimSiDay'), i = (o) => Object.assign({ id: 'i', type: 'punch', title: '', done: false, day: '2026-12-28', doneDay: '', crew: 0, photos: [] }, o);
  const L = [i({ id: 'a' }), i({ id: 'b', day: '2026-12-20', done: true, doneDay: '2026-12-28', photos: [J] }), i({ id: 'c', day: '2026-12-29' }), i({ id: 'd', type: 'log', crew: 8, photos: [J, J] }), i({ id: 'e', type: 'log', crew: 6 }), i({ id: 'f', type: 'photo', photos: [J] }), i({ id: 'g', day: '2026-12-01', due: '2026-12-27' })];
  assert.equal(JSON.stringify(same(f, L, '2026-12-28')), JSON.stringify({ day: '2026-12-28', logs: ['d', 'e'], added: ['a'], closed: ['b'], open: 2, late: 1, crew: 14, photos: 3 }));
});
test('WO-07 bimSiDay: what was still open on that day, not what is open now', () => {
  const f = fn('bimSiDay'), p = { id: 'a', type: 'punch', day: '2026-12-01', done: true, doneDay: '2026-12-30', due: '2026-12-10', crew: 0, photos: [] };
  assert.equal(f([p], '2026-12-28').open, 1, 'closed two days later'); assert.equal(f([p], '2026-12-28').late, 1); assert.equal(f([p], '2026-12-10').late, 0, 'due that day is not late'); assert.equal(f([p], '2026-12-30').open, 0); assert.equal(f([p], '2026-11-30').open, 0, 'not yet there');
});
