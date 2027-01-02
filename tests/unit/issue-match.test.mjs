/* issue-match.test.mjs -- V432: which page is which sheet, where two pages differ, and the words that name a sheet. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const X = loadEngine(), J = (v) => JSON.parse(JSON.stringify(v));
test('a number is the same with a dash, a space or neither, and a dot is part of it', () => {
  assert.equal(X.bimIsNum('a-101'), 'A101'); assert.equal(X.bimIsNum('A 101'), 'A101'); assert.notEqual(X.bimIsNum('A1.1'), X.bimIsNum('A11'));
});
test('a page tells its number in the corner of its title block, not in its drawing', () => {
  const W = [['A-501', 0.3, 0.3, 0.1, 0.05], ['SEE', 0.9, 0.9, 0.02, 0.01], ['A-900', 0.8, 0.9, 0.02, 0.01], ['A-102', 0.9, 0.95, 0.06, 0.03]];
  assert.equal(X.bimIsGuess(W), 'A-102'); assert.equal(X.bimIsGuess([['PLAN', 0.9, 0.9, 0.1, 0.1]]), ''); assert.equal(X.bimIsGuess(null), '');
});
test('pages go to their sheets by number, whatever their order', () => {
  const M = X.bimIsMatch([{ id: 'a', nums: ['X1', 'A-101'], p: 1 }, { id: 'b', nums: ['A-102', ''], p: 2 }, { id: 'c', nums: ['A-103', ''], p: 3 }], [{ p: 1, nums: ['', 'A102'] }, { p: 2, nums: ['', 'A-101'] }, { p: 3, nums: ['', 'A-501'] }]);
  assert.deepEqual(J(M), { on: { 1: 'b', 2: 'a' }, new: [3], gone: ['c'], how: 'num' });
});
test('a number two pages have is no one\'s, and with no numbers page 1 is page 1', () => {
  let M = X.bimIsMatch([{ id: 'a', nums: ['A1', ''], p: 1 }, { id: 'b', nums: ['A2', ''], p: 2 }], [{ p: 1, nums: ['', 'A1'] }, { p: 2, nums: ['', 'A1'] }, { p: 3, nums: ['', 'A2'] }]);
  assert.deepEqual(J(M.on), { 3: 'b' }); assert.deepEqual(J(M.gone), ['a']);
  M = X.bimIsMatch([{ id: 'a', nums: ['', ''], p: 1 }, { id: 'b', nums: ['', ''], p: 2 }], [{ p: 1, nums: ['', ''] }, { p: 2, nums: ['', ''] }, { p: 3, nums: ['', ''] }]);
  assert.deepEqual(J(M), { on: { 1: 'a', 2: 'b' }, new: [3], gone: [], how: 'order' });
});
const W = 300, H = 200, pic = (L) => { const a = new Uint8ClampedArray(W * H * 4).fill(255); L.forEach(([x, y, w, h, c = 0]) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) a.set([c, c, c, 255], (j * W + i) * 4); }); return a; };
const O = { near: 2, cell: 8, most: 30 };
test('what moved is found where it was and where it is', () => {
  const same = pic([[10, 10, 100, 3]]); assert.deepEqual(J(X.bimIsSpots(same, same, W, H, O)), []);
  const R = X.bimIsSpots(pic([[10, 10, 100, 3], [40, 120, 20, 20]]), pic([[10, 10, 100, 3], [200, 120, 20, 20]]), W, H, O);
  assert.equal(R.length, 2); assert.ok(R[0][0] <= 40 && R[0][0] + R[0][2] >= 60 && R[1][0] <= 200 && R[1][0] + R[1][2] >= 220, JSON.stringify(R));
});
test('a line a dot away is the same line, and a part not compared is not', () => {
  assert.deepEqual(J(X.bimIsSpots(pic([[10, 10, 100, 3]]), pic([[11, 11, 100, 3]]), W, H, O)), []);
  assert.deepEqual(J(X.bimIsSpots(pic([]), pic([[200, 120, 20, 20]]), W, H, { ...O, skip: [[195, 115, 30, 30]] })), []);
});
test('many small changes become a few boxes', () => {
  const L = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) L.push([4 + i * 25, 4 + j * 28, 6, 6]);
  const R = X.bimIsSpots(pic([]), pic(L), W, H, { near: 2, cell: 4, most: 30 }); assert.ok(R.length >= 1 && R.length <= 30, String(R.length));
});
test('words that name a sheet, and only those', () => {
  const M = X.bimIsNums([{ id: 's1', num: 'A-101' }, { id: 's2', num: 'A-501' }, { id: 's3', num: 'B1' }, { id: 's4', num: 'B 1' }, { id: 's5', num: '7' }]);
  assert.deepEqual(J(M), { A101: 's1', A501: 's2' });
  const q = J(X.bimIsNamed([{ s: 'SEE 3/A-501.', x: 10, y: 5, w: 120, h: 4 }, { s: 'A-101 and 7 and A-5012', x: 0, y: 0, w: 10, h: 2 }], M, 's1', (s) => s.length));
  assert.equal(q.length, 1); assert.equal(q[0].to, 's2'); assert.ok(Math.abs(q[0].x - 70) < 1e-9 && Math.abs(q[0].w - 50) < 1e-9);
});
test('what was issued is kept, and what is not an issue is not', () => {
  const ok = { id: 'i1', no: 2, nm: 'Permit', d: '2027-01-02', src: 'd0123456789abcdef', pg: [{ id: 'board-c1', num: 'A101', nm: 'Plan', e: 0 }] };
  assert.deepEqual(J(X.bimIsKeepAll([ok, { ...ok }, { id: 'x' }, { ...ok, id: 'i2', src: 'no' }])), [ok]); assert.equal(X.bimIsKeepAll([]), null);
  assert.deepEqual(J(X.bimPresValid({ boards: [], order: [], is: [ok] }).is), [ok]);
});
test('a mark keeps its sheet, its number and the way it looks', () => {
  const k = J(X.bimBobValid([{ id: 'e1', t: 'smk', st: 'sec', to: 'board-c2', vn: ' 3 ', dir: 90, x: 1, y: 2, w: 12, h: 12 }, { id: 'e2', t: 'smk', st: '?', dir: 45, x: 0, y: 0, w: 1, h: 90 }], []));
  assert.equal(k[0].st, 'sec'); assert.equal(k[0].vn, '3'); assert.equal(k[0].dir, 90); assert.equal(k[0].to, 'board-c2'); assert.equal(k[1].st, 'det'); assert.equal(k[1].dir, 0); assert.equal(k[1].w, k[1].h);
});
