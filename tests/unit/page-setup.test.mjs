// V423 (docs/work-orders/v423/SPEC.md): parent pages, page numbers, margins, columns, guides and bleed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine(), A3 = { w: 420, h: 297 }, A1 = { w: 841, h: 594 };
const rect = (id, x, y, w, h, o = {}) => ({ id, t: 'rect', x, y, w, h, ...o });
const set = (o = {}) => {
  const B = (id, q) => ({ id, kind: 'custom', name: id, num: id, drawing: true, page: { key: 'iso-A3', o: 'l' }, figs: [], objs: [], ...q });
  X.A3D.pres = X.bimPresValid({ boards: [B('board-c1', { mp: 'board-m1', objs: [rect('e1', 5, 5, 10, 10)] }), B('board-c2', { mp: 'board-m1', page: { key: 'iso-A1', o: 'l' }, mpx: ['e2'], pn: { at: 1, st: 'i' } }), B('board-c3', { mp: 'board-m9' })], order: ['board-c1', 'board-c2', 'board-c3'],
    mp: [{ id: 'board-m1', name: 'Plain', pf: 'A', page: { key: 'iso-A3', o: 'l' }, mg: { t: 10, r: 10, b: 20, l: 20 }, gc: { n: 3, g: 5 }, gd: [['v', 400], ['h', 20], ['x', 3]], objs: [rect('e1', 10, 280, 400, 10), rect('e2', 200, 5, 20, 5), { id: 'e3', t: 'tblock', x: 0, y: 0, w: 9, h: 9 }] }, { id: 'nope' }], mpd: 'board-m1', bl: { o: 3, m: true }, ...o });
  X.saveSoon(); return X.A3D.pres;
};
test('what a file keeps', () => {
  const P = set(); assert.equal(P.mp.length, 1); assert.deepEqual(P.mp[0].objs.map((n) => n.id), ['e1', 'e2']); assert.deepEqual(P.mp[0].gd, [['v', 400], ['h', 20]]);
  assert.equal(P.mpd, 'board-m1'); assert.deepEqual(P.bl, { o: 3, m: true }); assert.deepEqual(P.boards[1].mpx, ['e2']); assert.deepEqual(P.boards[1].pn, { at: 1, st: 'i' });
  assert.deepEqual(X.bimPresValid(JSON.parse(JSON.stringify(P))), P); assert.equal(X.bimPresValid({ boards: [], mpd: 'board-m1' }).mpd, undefined); assert.equal(X.bimPxBleedKeep({ o: 0 }), null);
});
test('a sheet shows its parent under its own, fitted to its size', () => {
  const P = set(), L = X.bimPxObjs(P.boards[0]); assert.deepEqual(L.map((n) => n.id), ['pe1', 'pe2', 'e1']); assert.ok(L[0].pm && !L[2].pm); assert.equal(L[2], P.boards[0].objs[0]);
  const M = X.bimPxObjs(P.boards[1]); assert.deepEqual(M.map((n) => n.id), ['pe1']); assert.deepEqual([M[0].x, M[0].y, M[0].w, M[0].h], [10, 594 - 17, 821, 10]);
  assert.equal(X.bimPxObjs(P.boards[2]).length, 0); assert.equal(X.bimPxObjs(P.boards[0]), L, 'kept until something changes');
  assert.equal(X.bimBoardById('board-m1'), P.mp[0]); assert.ok(!X.bimPresSeq().some((e) => e.id === 'board-m1'));
});
test('from one size to another: the near edge, the middle, both edges', () => {
  assert.deepEqual(X.bimPxSpan(10, 20, 420, 841, true), [10, 20]); assert.deepEqual(X.bimPxSpan(390, 20, 420, 841, true), [811, 20]);
  assert.deepEqual(X.bimPxSpan(200, 20, 420, 841, true), [410.5, 20]); assert.deepEqual(X.bimPxSpan(10, 400, 420, 841, true), [10, 821]); assert.deepEqual(X.bimPxSpan(10, 400, 420, 841, false), [220.5, 400]);
  const l = X.bimPxFit({ t: 'line', x: 410, y: 20, w: -400, h: 0 }, A3, A1); assert.deepEqual([l.x, l.w], [831, -821]);
});
test('page numbers: through the set, started again, in letters', () => {
  assert.deepEqual([4, 9, 14, 1990].map((n) => X.bimPxNumText(n, 'i')), ['iv', 'ix', 'xiv', 'mcmxc']); assert.deepEqual([1, 26, 27, 703].map((n) => X.bimPxNumText(n, 'A')), ['A', 'Z', 'AA', 'AAA']);
  assert.deepEqual(X.bimPxNumbers([{ id: 'a', pn: { at: 1, st: 'i' } }, { id: 'b' }, { id: 'c', pn: { at: 5, st: '1' } }, { id: 'd' }]), { a: 'i', b: 'ii', c: '5', d: '6' });
  const P = set(); assert.deepEqual(P.boards.map(X.bimPxNumberOf), ['1', 'i', 'ii']); assert.equal(X.bimPxNumberOf(P.mp[0]), 'A');
  assert.equal(X.bimLiveShow({ t: 'text', s: 'p {{board.page}}', bind: { k: 'tok' } }, P.boards[2], false).s, 'p ii'); assert.equal(X.bimPxNextPrefix([{ pf: 'A' }, { pf: 'C' }]), 'B');
});
test('margins, columns and guides: the parent\'s until the sheet has its own; caught', () => {
  const P = set(), B = P.boards[0], S = X.bimPxSetOf(B, P.mp[0], A3, A3), C = X.bimPxCols(S, A3); assert.deepEqual(C[0], [20, 146.667]); assert.equal(C[2][1], 410);
  const Q = X.bimPxSetOf({ mg: { t: 1, r: 1, b: 1, l: 1 }, gd: [['h', 50]] }, P.mp[0], A1, A3); assert.equal(Q.mg.t, 1); assert.deepEqual(Q.gd, [['v', 821, 'parent', 0], ['h', 20, 'parent', 1], ['h', 50, 'own', 0]]);
  const L = X.bimPxLines(S, A3, { o: 3 }); assert.ok([0, 420, 20, 410, 400, -3, 423].every((v) => L.v.includes(v))); assert.ok(L.h.includes(277));
  assert.deepEqual(X.bimPxCatch([21, 100], L, 2), { p: [20, 100], v: 20, h: null }); assert.deepEqual(X.bimPxCols({ mg: { t: 0, r: 200, b: 0, l: 220 }, gc: { n: 3, g: 5 } }, A3), []);
});
test('ruler marks stay apart; the bleed makes the paper larger and marks where it is cut', () => {
  assert.equal(X.bimPxTicks(1, false, 46).big, 50); assert.equal(X.bimPxTicks(4, false, 46).big, 20); assert.equal(X.bimPxTicks(1, true, 44).big, 50.8);
  const svg = '<svg xmlns="a" viewBox="0 0 420 297" width="420mm" height="297mm" font-family="x"><g/></svg>', R = X.bimPxBleedSvg(svg, 420, 297, { o: 3, m: true });
  assert.equal(R.w, 420 + 2 * 9); assert.match(R.svg, /^<svg [^>]*viewBox="-9 -9 438 315"/); assert.match(R.svg, /<rect x="-3" y="-3" width="426" height="303"/); assert.match(R.svg, /M0 -3.5V-8.5/); assert.match(R.svg, /overflow="visible"[^>]*width="420" height="297"/);
  assert.deepEqual(X.bimPxBleedSvg(svg, 420, 297, null), { svg, w: 420, h: 297 }); assert.equal(X.bimPxBleedSvg(svg, 420, 297, { o: 3, m: false }).w, 426);
});
test('pictures, stars and north arrows are on the vector page; a tiled one is not', () => {
  const P = set(); P.boards[0].objs.push({ id: 'e5', t: 'star', x: 0, y: 0, w: 10, h: 10, n: 5, ri: 0.4, fill: '#ff0000', fop: 1 }); X.saveSoon();
  const r = X.bimLoLayoutSvg(P.boards[0], 'technical'); assert.ok(r.svg, r.why); assert.match(r.svg, /<polygon points="5,0/); assert.match(r.svg, /<rect x="10" y="280" width="400"/);
  P.boards[0].objs.push({ id: 'e6', t: 'image', x: 0, y: 0, w: 10, h: 10, fit: 'tile' }); X.saveSoon(); assert.match(X.bimLoLayoutSvg(P.boards[0], 'technical').why, /tiled/);
});
