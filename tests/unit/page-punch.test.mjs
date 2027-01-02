// V427 (docs/work-orders/v427/SPEC.md): who a markup is for, when it is due, and its number on the punch list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine(), J = (v) => JSON.parse(JSON.stringify(v)), T = '2027-01-10';
const one = (o) => { const L = X.bimBobValid([{ id: 'e2', t: 'mk', k: 'cloud', x: 10, y: 10, w: 40, h: 20, ...o }], []); return L.length ? J(L[0]) : null; };

test('a file\'s punch item is kept, and what is no day, no number and no name is not', () => {
  const n = one({ k: 'punch', to: ' Ann  Lee ', due: '2027-02-28', no: 12 }); assert.deepEqual([n.k, n.to, n.due, n.no], ['punch', 'Ann Lee', '2027-02-28', 12]); assert.deepEqual(one(n), n);
  for (const q of ['2027-02-29', '2027-2-1', 'soon', 5, '0202-01-01', null]) assert.ok(!('due' in one({ due: q })), String(q));
  for (const q of [0, -1, 1.5, '3', 1e6, NaN]) assert.ok(!('no' in one({ no: q })), String(q)); assert.ok(!('to' in one({ to: 7 })) && !('to' in one({ to: '  ' })));
  assert.equal(X.bimPresValid({ boards: [], order: [], pun: 9 }).pun, 9); assert.ok(!('pun' in X.bimPresValid({ boards: [], order: [], pun: 'x' })));
});
test('late is before today and still to do: one accepted or said to be done is not late, one sent back is', () => {
  const l = (due, st) => X.bimPuLate({ due, st }, T); assert.deepEqual([l('2027-01-09'), l('2027-01-10'), l('2027-01-09', 'done'), l('2027-01-09', 'acc'), l('2027-01-09', 'rej'), l(undefined)], [true, false, false, false, true, false]);
  assert.equal(X.bimPuToday(new Date(2027, 0, 5, 23, 50)), '2027-01-05'); assert.equal(X.bimPuDayText('2027-01-05'), '5 Jan 2027');
});
test('a number is given once: a copy takes the next, and one that was deleted is not given again', () => {
  assert.equal(X.bimPuNext([{ no: 3 }, {}], 0), 4); assert.equal(X.bimPuNext([{ no: 3 }], 7), 8); assert.equal(X.bimPuNext([], undefined), 1);
  const A = [{ no: 1 }, { no: 5 }, {}, { no: 5 }]; assert.equal(X.bimPuRenumber(A, [{ no: 1 }], 5), 7); assert.deepEqual(A.map((n) => n.no), [6, 5, undefined, 7]);
});
test('the list: by person, by day, by number, and only some of them', () => {
  const N = [{ id: 1, to: 'bo', due: '2027-01-20' }, { id: 2, due: '2027-01-05', no: 2 }, { id: 3, to: 'Ann', due: '2027-01-30', no: 1 }, { id: 4, to: 'Bo', due: '2027-01-08', st: 'acc' }].map((n) => ({ B: {}, n }));
  const ids = (f) => Array.from(X.bimPuList(N, f, T), (q) => q.n.id); assert.deepEqual(ids({}), [1, 2, 3, 4]); assert.deepEqual(ids({ sort: 'who' }), [3, 4, 1, 2]); assert.deepEqual(ids({ sort: 'due' }), [2, 4, 1, 3]);
  assert.deepEqual(ids({ sort: 'no' }), [3, 2, 1, 4]); assert.deepEqual(ids({ who: 'BO' }), [1, 4]); assert.deepEqual(ids({ who: '-' }), [2]); assert.deepEqual(ids({ late: true }), [2]); assert.deepEqual(ids({ pun: true }), [2, 3]); assert.deepEqual(ids({ st: 'acc' }), [4]);
  assert.deepEqual(Array.from(X.bimPuPeople(N.map((q) => q.n))), ['Ann', 'bo']);
});
test('a pin shows its number, full while it is to do and hollow after; a cloud has it at its corner', () => {
  const a = X.bimMkSvg(one({ k: 'punch', no: 4 }), 0, 0, false), b = X.bimMkSvg(one({ k: 'punch', no: 4, st: 'acc' }), 0, 0, false), c = X.bimMkSvg(one({ no: 128 }), 0, 0, false);
  assert.match(a, /fill="#d0021b"[^]*>4</); assert.match(b, /fill="#ffffff" stroke="#1e8c3a"/); assert.match(c, /A[^]*>128</); assert.ok(!/<circle/.test(X.bimMkSvg(one({}), 0, 0, false)));
});
test('an issue says who and when, where BCF 2.1 has them', () => {
  const f = X.bimMbFiles([{ B: { id: 'b1', num: 'A101', name: 'Plan' }, n: one({ k: 'punch', no: 3, s: 'Paint <this>', to: 'Ann & Co', due: '2027-02-01', by: 'Bo', at: '2027-01-02T10:00:00Z', rp: [{ by: 'C', at: '2027-01-03T10:00:00Z', s: 'ok' }] }) }], 'P')[2].text;
  const at = ['<Title>', '<CreationAuthor>', '<ModifiedAuthor>', '<DueDate>2027-02-01T12:00:00Z', '<AssignedTo>Ann &amp; Co<', '<Description>'].map((s) => f.indexOf(s)); assert.ok(at.every((v, i) => v > 0 && (!i || v > at[i - 1])), String(at));
  assert.match(f, /TopicType="Punch item"/); assert.match(f, /Punch item 3, Paint &lt;this&gt;/);
});
