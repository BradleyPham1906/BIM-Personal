// V422 (docs/work-orders/v422/SPEC.md): the revisions of a set, the ones a sheet has, their numbers, and the table of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const R = () => ({ l: [{ id: 'r1', d: '2026-01-05', s: 'For permit', by: 'AB' }, { id: 'r2', d: '2026-02-01', s: 'Stair moved', by: '' }, { id: 'r3', d: '', s: 'For construction', by: '' }] });
const set = (rv, extra = []) => {
  const S = (id, num, r) => ({ id, kind: 'custom', name: num, num, drawing: true, page: { key: 'iso-A3', o: 'l' }, figs: [], objs: [{ id: 'e1', t: 'tblock', st: 'iso', x: 230, y: 251, w: 180, h: 36, d: 'tb1', rv: r }, ...extra] });
  X.A3D.pres = X.bimPresValid({ boards: [S('board-c1', 'A1', ['r1', 'r3']), S('board-c2', 'A2', ['r3'])], order: ['board-c1', 'board-c2'], rv, tb: { d: [{ id: 'tb1', nm: 'O', w: 180, h: 36, at: 'br', objs: [{ id: 'e1', t: 'revs', x: 0, y: 0, w: 100, h: 22 }] }], f: [] } });
  X.saveSoon(); return X.A3D.pres.boards;
};
test('what is kept', () => {
  assert.equal(X.bimRvKeepAll(null), null); assert.equal(X.bimRvKeepAll({ l: [] }), null);
  assert.deepEqual(X.bimRvKeepAll({ l: [{ id: 'r1', d: '5 May', s: ' a\n b ', by: 4 }, { id: 'r1' }, { id: 'x' }], per: 's', k: 'Z' }), { l: [{ id: 'r1', d: '', s: 'a b', by: '' }], per: 's' });
  assert.deepEqual(X.bimRvKeepOn(['r1', 'r1', 'q', 3, 'r2']), ['r1', 'r2']); assert.equal(X.bimRvKeepOn('r1'), null);
  const B = set(R()); assert.deepEqual(X.A3D.pres.rv, R()); assert.deepEqual(B[0].objs[0].rv, ['r1', 'r3']); assert.equal(X.A3D.pres.tb.d[0].objs[0].t, 'revs');
});
test('numbers: through the project or on each sheet, figures or letters', () => {
  assert.deepEqual([0, 25, 26, 27, 701, 702].map((i) => X.bimRvNum(i, 'A')), ['A', 'Z', 'AA', 'AB', 'ZZ', 'AAA']); assert.equal(X.bimRvNum(2), '3');
  const o = [{ t: 'tblock', rv: ['r3', 'r1'] }];
  assert.deepEqual(X.bimRvOn(R(), o).map((q) => q.id + q.no), ['r11', 'r33']); assert.deepEqual(X.bimRvOn({ ...R(), per: 's', k: 'A' }, o).map((q) => q.no), ['A', 'B']);
  assert.deepEqual(X.bimRvOn(R(), [{ t: 'mk', k: 'cloud', rv: 'r2' }]).map((q) => [q.id, q.cloud]), [['r2', true]]);
  assert.equal(X.bimRvNew(R()), 'r4');
});
test('the table: the newest at its top end, the oldest left out when full, a place for a new one', () => {
  const n = { t: 'revs', x: 10, y: 20, w: 100, h: 13, fs: 7, up: true }, L = X.bimRvOn(R(), [{ t: 'tblock', rv: ['r1', 'r2', 'r3'] }]), P = X.bimRvLay(n, L);
  assert.equal(P.rows.length, 2); assert.equal(P.more, 1); assert.deepEqual(P.rows.map((r) => r.r.id), ['r2', 'r3']); assert.ok(P.rows[1].y < P.rows[0].y && P.head > P.rows[0].y);
  const D = X.bimRvLay({ ...n, up: false }, L); assert.ok(D.head < D.rows[0].y && D.rows[0].y < D.rows[1].y);
  assert.equal(P.cols.reduce((s, c) => s + c.w, 0), 100);
  const C = X.bimRvCells(n, L.slice(0, 1)); assert.deepEqual(C.map((c) => c.key), ['rv:r1:n', 'rv:r1:s', 'rv:r1:d', 'rv:r1:by', 'rv:new']);
  assert.ok(X.bimRvCells(n, L).some((c) => c.key === 'rv:new'));
  assert.equal(X.bimRvAt(C, [C[1].x + 1, C[1].y + 1]).key, 'rv:r1:s'); assert.equal(X.bimRvAt(C, [0, 0]), null);
});
test('drawn in the title block, the same in print; the fields say the last one', () => {
  const B = set(R()), svg = X.bimTbSvg(B[0].objs[0], B[0], false);
  for (const s of ['For permit', 'For construction', '2026-01-05', 'Description']) assert.ok(svg.includes(s), s); assert.ok(!svg.includes('Stair moved'));
  const v = X.bimLiveCompute('sheet.rev', null, null, B[0]); assert.match(JSON.stringify(v), /"3"/);
});
test('a cloud keeps its revision, and its sheet has it', () => {
  const B = set(R(), [{ id: 'e9', t: 'mk', k: 'cloud', x: 40, y: 40, w: 50, h: 30, rv: 'r2' }]);
  assert.equal(B[1].objs.find((n) => n.t === 'mk').rv, 'r2'); assert.deepEqual(X.bimRvOf(B[1]).map((q) => q.id), ['r2', 'r3']);
  assert.match(X.bimRvMark(B[1].objs.find((n) => n.t === 'mk'), B[1], 0, 0), /<polygon.*>2<\/text>/);
});
test('text turned a quarter keeps its box and reads upwards', () => {
  const n = X.bimBobValid([{ id: 'e1', t: 'text', x: 10, y: 20, w: 5, h: 40, s: 'Scale as shown', fit: 'fixed', fs: 8, ro: 90 }], [])[0];
  assert.equal(n.ro, 90); assert.match(X.bimTsPrint(n, null), /translate\(10 60\) rotate\(-90\)/);
});
