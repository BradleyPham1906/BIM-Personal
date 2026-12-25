/* v374.test.mjs -- V374: work by role. WO-01 to WO-07 of SPEC.md part 4 (commands/words.js, properties/units-text.js, ui/roles.js,
   workflow/wf-site.js), worked by hand. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../../../tests/unit/helpers/engine.mjs';

const X = loadEngine();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not there yet'); return X[n]; };
const same = (f, ...a) => { const b = JSON.stringify(a), r = f(...a); assert.equal(JSON.stringify(a), b, 'the input was changed'); return r; };
const list = (a) => Array.from(a);
const near = (a, b, m) => assert.ok(typeof a === 'number' && Math.abs(a - b) < 1e-9, (m || '') + ' ' + a + ' is not ' + b);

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

/* ---- WO-02 ---- */
test('WO-02 bimUnRead: a bare number is in the unit set, inches for feet and inches', () => {
  const f = fn('bimUnRead');
  near(f('3.5', 'm'), 3.5); near(f('350', 'cm'), 3.5); near(f('3500', 'mm'), 3.5); near(f('10', 'ft'), 3.048); near(f('10', 'ft-in'), 0.254); near(f('-2', 'm'), -2); near(f(' .5 ', 'm'), 0.5);
});
test('WO-02 bimUnRead: a unit that is written wins over the one that is set', () => {
  const f = fn('bimUnRead');
  near(f('3 m', 'ft-in'), 3); near(f('3000mm', 'ft'), 3); near(f('30 CM', 'm'), 0.3); near(f('10 ft', 'm'), 3.048); near(f("10'", 'mm'), 3.048); near(f('6"', 'm'), 0.1524); near(f('6 in', 'm'), 0.1524);
});
test('WO-02 bimUnRead: feet, inches and fractions, as a drawing writes them', () => {
  const f = fn('bimUnRead');
  near(f("12'-6 1/2\"", 'ft-in'), 3.8227); near(f("12' 6", 'ft-in'), 3.81); near(f("12'6", 'm'), 3.81); near(f("12.5'", 'ft-in'), 3.81); near(f('6 1/2"', 'ft-in'), 0.1651); near(f('1/2"', 'ft-in'), 0.0127); near(f('6 1/2', 'ft-in'), 0.1651);
  near(f("-2'-3\"", 'ft-in'), -0.6858, 'the minus is of the whole length'); near(f("12' 1/2\"", 'ft'), 3.6703);
});
test('WO-02 bimUnRead: what is not a length is null, never half read', () => {
  const f = fn('bimUnRead');
  for (const s of ['', '  ', 'abc', '12abc', "12'6'", '1/0"', '3 4', '3 km', '--2', '1e3', null, undefined]) assert.equal(f(s, 'm'), null, JSON.stringify(s));
  assert.equal(f('6 1/2', 'm'), null, 'a fraction with no unit is only of inches');
});

/* ---- WO-03 ---- */
test('WO-03 bimUnText: feet and inches to a sixteenth, as the sister apps write them', () => {
  const f = fn('bimUnText');
  assert.equal(f(3.8227, 'ft-in'), "12'-6 1/2\""); assert.equal(f(3.048, 'ft-in'), "10'-0\""); assert.equal(f(0.1524, 'ft-in'), "0'-6\""); assert.equal(f(0.0127, 'ft-in'), "0'-0 1/2\""); assert.equal(f(-1, 'ft-in'), "-3'-3 3/8\"");
  assert.equal(f(3.0479, 'ft-in'), "10'-0\"", '11 15.99/16 in is carried to the next foot'); assert.equal(f(-0.0001, 'ft-in'), "0'-0\"", 'no minus on nothing');
});
test('WO-03 bimUnText: the other units with their decimals, no needless zeros', () => {
  const f = fn('bimUnText');
  assert.equal(f(3.048, 'ft', 2), '10 ft'); assert.equal(f(3.5, 'ft', 2), '11.48 ft'); assert.equal(f(3.5, 'm', 3), '3.5 m'); assert.equal(f(0.3, 'mm', 0), '300 mm'); assert.equal(f(100, 'm', 0), '100 m', 'the zeros of 100 stay'); assert.equal(f(-0.0001, 'm', 2), '0 m');
  assert.equal(f(NaN, 'm', 2), '\u2014'); assert.equal(f(null, 'ft-in'), '\u2014');
});
test('WO-03 and WO-02: what is written is read back, within a thirty-second of an inch', () => {
  const t = fn('bimUnText'), r = fn('bimUnRead');
  for (let i = -40; i < 400; i++) { const m = i * 0.0371; assert.ok(Math.abs(r(t(m, 'ft-in'), 'ft-in') - m) <= 0.0254 / 32 + 1e-9, String(m)); }
});

/* ---- WO-04 ---- */
test('WO-04 bimUnStar: the length unit is set and everything else a person chose is kept', () => {
  const f = fn('bimUnStar');
  assert.deepEqual(JSON.parse(f(null, 'm')), { v: 1, on: {}, star: { length: 'm' } });
  assert.deepEqual(JSON.parse(f('{"v":1,"on":{"area":["m2"]},"star":{"length":"mm","temperature":"degc"}}', 'ft-in')), { v: 1, on: { area: ['m2'] }, star: { length: 'ft-in', temperature: 'degc' } });
});
test('WO-04 bimUnStar: a broken entry starts again; a unit we do not know changes nothing', () => {
  const f = fn('bimUnStar');
  for (const s of ['{', '[]', '7', '"m"', '{"on":3,"star":[]}']) assert.deepEqual(JSON.parse(f(s, 'ft')), { v: 1, on: {}, star: { length: 'ft' } }, s);
  assert.equal(f('{"v":1}', 'cubit'), '{"v":1}'); assert.equal(f(null, 'cubit'), null);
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
