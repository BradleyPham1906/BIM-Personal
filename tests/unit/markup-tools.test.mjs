// V428 (docs/work-orders/v428/SPEC.md): tools kept ready, symbols, the new shapes, what is pasted, and what is locked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine(), J = (v) => JSON.parse(JSON.stringify(v));
const mk = (o) => ({ id: 'e2', t: 'mk', k: 'cloud', x: 10, y: 10, w: 40, h: 20, ...o });
const one = (o) => { const L = X.bimBobValid([mk(o)], []); return L.length ? J(L[0]) : null; };

test('a markup keeps its subject, line style, fill, lock, and the cloud a callout points at', () => {
  const n = one({ sj: ' Doors ', ls: 'dash', fi: 'diag', fx: true }); assert.deepEqual([n.sj, n.ls, n.fi, n.fx], ['Doors', 'dash', 'diag', true]); assert.deepEqual(one(n), n);
  const c = one({ k: 'call', tx: -20, ty: 15, cw: 30, ch: 12 }); assert.deepEqual([c.cw, c.ch], [30, 12]);
  const b = one({ k: 'note', ls: 'dash', fi: 'solid', sj: '' }); assert.ok(!('ls' in b) && !('fi' in b) && !('sj' in b));
  assert.equal(one({ ls: 'wavy' }).ls, undefined); assert.equal(one({ k: 'sym', sy: 'nothing' }), null); assert.equal(one({ k: 'sym', sy: 'tick' }).sy, 'tick');
  assert.equal(one({ k: 'arc', pts: [[0, 0], [1, 1]] }), null); assert.equal(one({ k: 'pgn', pts: [[0, 0], [1, 1]] }), null);
});
test('each shape of the row is made from its clicks', () => {
  const a = J(X.bimMkMake('mkarrow', [[10, 10], [40, 10]], {})); assert.equal(a.k, 'line'); assert.equal(a.ar, true);
  assert.deepEqual(J(X.bimLdrPlinePts(a)).pop(), [10, 10], 'its head is at what was clicked first');
  const c = X.bimMkMake('mkarc', [[0, 0], [20, 0], [10, 10]], {}), r = X.bimMkReach(c, X.bimLdrPlinePts(c)); assert.equal(c.k, 'arc'); assert.ok(Math.abs(r.h - 10) < 0.1 && Math.abs(r.w - 20) < 0.1);
  const p = X.bimMkMake('mkplus', [[10, 10], [50, 30], [90, 60]], { objs: [] }); assert.equal(p.k, 'call'); assert.deepEqual(J(X.bimMkCallBox(p)), { x: 10, y: 10, w: 40, h: 20 });
  assert.equal(X.bimMkMake('mkbox', [[0, 0], [20, 10]], {}).k, 'box'); assert.equal(X.bimMkMake('mkpgn', [[0, 0], [20, 10]], {}), null);
});
test('a hatch stays inside its outline, and an outline with a hole in its side gets two lines there', () => {
  const sq = [[0, 0], [20, 0], [20, 10], [0, 10]], L = X.bimMkHatch(sq, 45, 2.5); assert.ok(L.length > 5);
  L.forEach((l) => l.forEach((p) => assert.ok(p[0] > -1e-6 && p[0] < 20 + 1e-6 && p[1] > -1e-6 && p[1] < 10 + 1e-6)));
  const u = [[0, 0], [30, 0], [30, 10], [20, 10], [20, 2], [10, 2], [10, 10], [0, 10]]; assert.equal(X.bimMkHatch(u, 0, 4).filter((l) => Math.abs(l[0][1] - 6) < 1e-6).length, 2);
  assert.ok(X.bimMkHatch([[0, 0], [1e4, 0], [1e4, 1e4], [0, 1e4]], 0, 0.5).length <= 401);
});
test('every symbol is drawn, and every drawing is well formed', () => {
  const S = X.bimMsAll(); assert.equal(new Set(S.map((s) => s[0])).size, S.length);
  S.forEach((s) => { const h = X.bimMsSvg(s[0], { x: 1, y: 2, w: 8, h: 8 }, '#1e48c8', 0.35); assert.ok(/<(path|circle)/.test(h) && !/NaN|undefined/.test(h), s[0]); });
});
test('a tool keeps how a thing looks and nothing of whose it was or where', () => {
  const t = J(X.bimMtOf([mk({ k: 'call', s: 'Move', sj: 'Doors', by: 'A', at: '2027-01-01T00:00:00Z', st: 'acc', to: 'B', no: 4, layer: 'L1', fr: 'e9', fx: true, rp: [{ by: 'A', at: '', s: 'x' }], tx: -10, ty: 5 })], 'look'));
  const n = t.o[0]; assert.equal(t.nm, 'Doors'); assert.deepEqual([n.x, n.y, n.s], [0, 0, 'Move']); ['by', 'at', 'st', 'to', 'no', 'layer', 'fr', 'fx', 'rp'].forEach((k) => assert.ok(!(k in n), k));
  assert.equal(X.bimMtOf([{ id: 'e1', t: 'map', x: 0, y: 0, w: 9, h: 9 }], 'copy'), null);
  assert.equal(X.bimMtOf([mk({ k: 'sym', sy: 'tick' })], 'look').m, 'copy'); assert.equal(X.bimMtOf([mk({ k: 'area', pts: [[0, 0], [1, 0], [1, 1]] })], 'copy').m, 'look');
  assert.equal(X.bimMtOf([mk({}), mk({ id: 'e3', x: 60 })], 'look').m, 'copy');
});
test('the starting sets are all good, every one of them can be used, and a set goes through a file and a project', () => {
  const S = X.bimMtStart(); assert.deepEqual(J(S.map((s) => s.L.length)), [7, 10, X.bimMsAll().length]);
  S.forEach((s) => s.L.forEach((t) => assert.ok(t.m === 'copy' || X.bimLdrToolOf(X.bimMtTool(t.o[0])), t.nm)));
  const d = X.bimMtRead(X.bimMtFile('Ours', S[0].L)); assert.equal(d.nm, 'Ours'); assert.deepEqual(J(d.L), J(S[0].L));
  assert.deepEqual(J(X.bimPresValid({ boards: [], order: [], mt: S[1].L }).mt), J(S[1].L)); assert.ok(!('mt' in X.bimPresValid({ boards: [], order: [], mt: [{ o: 4 }, null] })));
  assert.equal(X.bimMtRead('{"tools":[]}'), null); assert.equal(X.bimMtRead('no'), null);
});
test('the one used last comes first, once', () => {
  const S = X.bimMtStart()[0].L; let L = []; [0, 1, 0, 2].forEach((i) => { L = X.bimMtFirst(L, S[i], 3); }); assert.deepEqual(J(L.map((t) => t.nm)), [S[2].nm, S[0].nm, S[1].nm]);
});
test('what is pasted has new ids, keeps what belongs together and leaves the views of its sheet', () => {
  const L = [{ id: 'e1', t: 'map', x: 0, y: 0, w: 100, h: 80 }, mk({ id: 'e2', k: 'len', fr: 'e1', m: [1], pp: 'e7', by: 'A', st: 'acc', rv: 'r1' }), mk({ id: 'e3', k: 'len', fr: 'e8' })];
  const away = J(X.bimMtFresh(L, [{ id: 'e1' }, { id: 'e2' }], 5, 0, false, { by: 'Me', at: '2027-01-02T00:00:00Z' }));
  assert.equal(new Set(away.map((n) => n.id).concat(['e1', 'e2'])).size, 5); assert.equal(away[1].fr, away[0].id); assert.ok(!('fr' in away[2]) && !('pp' in away[1]) && !('st' in away[1]));
  assert.equal(away[1].by, 'Me'); assert.equal(away[1].x, 15); assert.equal(X.bimMtFresh(L, [], 0, 0, true, null)[2].fr, 'e8');
});
test('what is locked stays where it is, can still be answered, and can be unlocked', () => {
  const was = [mk({ id: 'e1', fx: true }), mk({ id: 'e2' })], W = (objs) => ({ B: { objs: was }, objs });
  let w = W([mk({ id: 'e1', fx: true, x: 50, st: 'acc' }), mk({ id: 'e2', x: 50 })]); X.bimShGuard(w); assert.deepEqual([w.objs[0].x, w.objs[0].st, w.objs[1].x], [10, 'acc', 50]);
  w = W([mk({ id: 'e2' })]); X.bimShGuard(w); assert.deepEqual(w.objs.map((n) => n.id), ['e1', 'e2']);
  w = W([mk({ id: 'e1', x: 50 })]); X.bimShGuard(w); assert.equal(w.objs[0].x, 50);
});
test('the menu offers what can be done to what was pressed', () => {
  const keys = (S, c, t) => X.bimShRows({ B: { tbed: t } }, S, c).filter((r) => r !== '-').map((r) => r[1]);
  assert.deepEqual(J(keys([], false)), ['all', 'table', 'leg', 'punch', 'fit']); assert.ok(keys([], true).includes('every'));
  const m = keys([mk({})], false); ['st:done', 'c', 'front', 'lock', 'look', 'copy', 'del'].forEach((k) => assert.ok(m.includes(k), k));
  assert.ok(!keys([{ id: 'e1', t: 'rect', x: 0, y: 0, w: 5, h: 5 }], false).some((k) => /^st/.test(k))); assert.ok(!keys([mk({ k: 'sym', sy: 'tick' })], false).includes('look'));
});
test('a PDF lists the new kinds as it lists its own, with their subject and dashes', () => {
  const O = { h: 297, e: 0, v: '', rv: '', key: 'k' }, an = (o) => J(X.bimAnOf(one(o), O)).d;
  const b = an({ k: 'box', sj: 'Leave out', ls: 'dash' }); assert.equal(b.Subtype, 'Square'); assert.equal(b.Subj.t, 'Leave out'); assert.equal(b.BS.S, 'D'); assert.equal(b.BS.D.length, 2);
  assert.equal(an({ k: 'ell' }).Subtype, 'Circle'); assert.equal(an({ k: 'pgn', pts: [[0, 0], [1, 0], [1, 1]] }).Subtype, 'Polygon');
  const l = an({ k: 'line', ar: true, pts: [[0, 0], [1, 1]] }); assert.deepEqual([l.Subtype, l.LE[1]], ['Line', 'ClosedArrow']); assert.equal(an({ k: 'sym', sy: 'sock' }).Contents.t, 'Socket');
  const q = X.bimAnOf(one({ k: 'box', sj: 'Leave out', fi: 'cross', fx: true }), O); assert.deepEqual([q.rec.o.fi, 'fx' in q.rec.o], ['cross', false]);
});
