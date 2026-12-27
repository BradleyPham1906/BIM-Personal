/* V399: a client's brief as Claude sends it (src/js/engine/ai/claude-rooms.js): what is taken, what is refused, and the card's words. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), plain = (o) => JSON.parse(JSON.stringify(o)), esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const FT2 = 0.3048 * 0.3048, brief = (rooms, more) => ({ units: 'sq ft', source: 'Brief of 3 May', rooms, ...more }), room = (name, count, area, more) => ({ name, count, area, basis: 'given', ...more });

test('a brief is read as the table keeps it: one room\'s area, in square metres', () => {
  const A = plain(E.bimClReadRooms(brief([room('Classroom', 12, 900, { department: 'Teaching', where: 'p. 2' }), room('Store', 2, undefined, { basis: 'assumed', check: true })], { take_out: ['Old hall'], left_out: 'Total of 20,000 sq ft' })));
  assert.equal(A.rows.length, 3); assert.ok(Math.abs(A.rows[0].area - 900 * FT2) < 1e-9); assert.deepEqual([A.rows[0].count, A.rows[0].dept, A.rows[0].own], [12, 'Teaching', false]);
  assert.deepEqual([A.rows[1].area, A.rows[1].own, A.rows[1].check], [null, true, true]); assert.equal(A.rows[2].out, true); assert.equal(A.note, 'Total of 20,000 sq ft');
  assert.ok(Math.abs(E.bimClReadRooms({ units: 'm2', source: 'x', rooms: [room('Hall', 1, 200)] }).rows[0].area - 200) < 1e-9);
});
test('what cannot be is refused, with the reason', () => {
  const bad = (a, re) => assert.match(E.bimClReadRooms(a).error || '', re);
  bad({ source: 'x', rooms: [room('A', 1, 1)] }, /units/); bad({ units: 'm2', rooms: [room('A', 1, 1)] }, /source/); bad(brief([]), /at least one/); bad(brief([room('', 1, 10)]), /needs a name/);
  bad(brief([room('Office', 1, 100), room(' OFFICE ', 2, 100)]), /twice/); bad(brief([room('Office', 0, 100)]), /whole number/); bad(brief([room('Office', 1.5, 100)]), /whole number/); bad(brief([room('Office', 501, 100)]), /1 to 500/);
  bad(brief([room('Office', 1, -4)]), /area/); bad(brief([room('Office', 1, 1e9)]), /area/); bad(brief([room('Office', 1, '100')]), /area/); bad(brief([room('Office', 1, 100)], { take_out: ['office'] }), /both/);
  bad(brief(Array.from({ length: 121 }, (_, i) => room('R' + i, 1, 100))), /120/);
});
test('what the ticked lines come to', () => {
  const rows = [{ count: 3, area: 10 }, { count: 2, area: null }, { count: 5, area: 7, off: true }, { out: true }];
  assert.deepEqual(plain(E.bimClRoomsSum(rows)), { n: 5, area: 30, some: true });
});
test('the card: departments once, now and next, whose figure it is, and never markup', () => {
  const A = E.bimClReadRooms(brief([room('<img src=x>', 2, 100, { department: 'A<b>', where: '"p. 1"' }), room('Lab', 1, 200, { department: 'A<b>', basis: 'assumed' }), room('Store', 1)], { take_out: ['Hall'] })), area = (v) => Math.round(v / FT2) + ' sq ft';
  A.rows[1].now = { count: 1, area: 200 * FT2, dept: 'A<b>' }; A.rows[3].now = { count: 1, area: 50, dept: '' };
  const h = E.bimClRoomsHtml(A, area, esc);
  assert.ok(!/<img|<b>A|A<b>/.test(h)); assert.equal(h.split('class="dept"').length - 1, 3); assert.match(h, /2 \u00d7 100 sq ft/); assert.match(h, /The same as now/); assert.match(h, /own figure/); assert.match(h, /no area/); assert.match(h, /take out/); assert.match(h, /4 rooms, 400 sq ft in all, not counting/);
  assert.equal(h.split('type="checkbox"').length - 1, 4);
});
