/* V435: a marked-up PDF of our sheets come back: which markup is which, what was said, what was done. docs/work-orders/v435/SPEC.md. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), plain = (o) => JSON.parse(JSON.stringify(o)), K = 72 / 25.4, H = 297, W = 420;
const C = { T: [1, 0, 0, -1, 0, H * K], rot: 0, apart: true, most: 2000 }, AT = '2027-01-02T09:30:00Z', LATER = '2027-01-03T10:00:00Z';
const mk = (id, k, o) => plain(E.bimBobOne({ id, t: 'mk', layer: 'l1', k, by: 'Ann', at: AT, x: 50, y: 40, w: 30, h: 20, ...o }, {}));
/* a markup as it is in the PDF, as markup-across.js reads it; e: the paper round the sheet */
const sent = (n, e = 0, v = '') => {
  const q = plain(E.bimAnOf(n, { h: H, e, v, key: 'board-c1/' + n.id })), d = q.d, two = (L) => { const o = []; for (let i = 0; L && i < L.length; i += 2) o.push([L[i], L[i + 1]]); return o; };
  return { nm: d.NM.t, sub: d.Subtype, rect: q.box, rec: null, cloudy: !!d.BE, col: n.col, w: d.BS ? d.BS.W : 1, s: d.Contents.t, by: n.by, at: n.at, vert: two(d.Vertices), lin: two(d.L), cl: two(d.CL), ink: d.InkList && d.InkList.map(two),
    quads: d.QuadPoints ? [two(d.QuadPoints)] : undefined, mine: JSON.stringify({ ...q.rec, r: q.box, k: n.col }), rp: q.thread.filter((t) => !t.own).map((t) => ({ by: t.by, at: t.at, s: t.s, st: t.state || '' })) };
};
const key = (L, o = 'me0000') => ({ id: 'board-c1', num: 'A-101', nm: 'Plan', e: 0, k: Object.fromEntries(L.map((n) => [n.id, n.at])), o });
const plan = (objs, A, x = {}) => plain(E.bimBkPlan(plain(objs), x.gone || null, { key: 'key' in x ? x.key : key(objs), any: x.any, A: plain(E.bimMrPage(A, C)).each }, { id: 'board-c1', e: x.e || 0, me: 'me0000' }));
const none = (r) => assert.deepEqual([r.add.length, r.ans.length, r.chg.length, r.out.length], [0, 0, 0, 0], JSON.stringify(r).slice(0, 600));
const P3 = [[0, 0], [1, 0], [1, 1]];
const KINDS = [['cloud', { s: 'a', no: 1, to: 'Bo', due: '2027-02-01' }], ['cloud', { pts: P3 }], ['call', { s: 'wide', tx: -10, ty: 30 }], ['hi', {}], ['pen', { pts: P3 }], ['note', { w: 7, h: 6, s: 'n' }], ['stamp', { s: 'Approved', sub: 'Ann' }], ['cnt', { pts: P3, s: 'Trees' }], ['len', { pts: [[0, 0], [1, 1]], s: 'Hall' }],
  ['len', { pts: P3, cl: true }], ['area', { pts: P3 }], ['box', {}], ['ell', {}], ['line', { pts: [[0, 0], [1, 1]], ar: true }], ['line', { pts: P3 }], ['arc', { pts: P3 }], ['pgn', { pts: P3 }], ['punch', { no: 2, w: 7, h: 7, s: 'Paint' }]];

test('every kind sent and brought back as it was: nothing to do', () => {
  const L = KINDS.map(([k, o], i) => mk('e' + (i + 2), k, { ...o, ...(i % 3 ? {} : { st: 'done' }) }));
  const r = plan(L, L.map((n) => sent(n, 0, '5'))); none(r); assert.equal(r.same, L.length);
  const q = plan(L, L.map((n) => sent(n, 5, '5')), { e: 5 }); none(q);
});
test('moved there, worded there, coloured there', () => {
  const L = KINDS.map(([k, o], i) => mk('e' + (i + 2), k, o)), up = (a) => { const d = 10 * K, m = (q) => q && q.map(([x, y]) => [x + d, y]); a.rect = [a.rect[0] + d, a.rect[1], a.rect[2] + d, a.rect[3]]; a.vert = m(a.vert); a.lin = m(a.lin); a.cl = m(a.cl); a.ink = a.ink && a.ink.map(m); return a; };
  const r = plan(L, L.map((n) => up(sent(n, 0, '5')))); assert.equal(r.chg.length, L.length); r.chg.forEach((c, i) => { assert.deepEqual(c.say, ['moved 10 mm'], L[i].k); assert.ok(Math.abs(c.to.x - L[i].x - 10) < 0.05, L[i].k); });
  const n = mk('e2', 'cloud', { s: 'Old words' }), a = sent(n); a.s = 'New words'; a.col = '#1e48c8'; const q = plan([n], [a]).chg[0]; assert.deepEqual(q.say, ['says \u201cNew words\u201d', 'another colour']); assert.equal(q.to.s, 'New words');
  const t = plain(n); E.bimBkTake(t, q.to, q.also); assert.deepEqual([t.s, t.col, t.id, t.at], ['New words', '#1e48c8', 'e2', AT]);
});
test('made larger there, or a corner of it moved', () => {
  const n = mk('e2', 'box', {}), a = sent(n); a.rect[2] += 30 * K; const c = plan([n], [a]).chg[0]; assert.deepEqual(c.say, ['another shape']); assert.ok(Math.abs(c.to.w / n.w - (a.rect[2] - a.rect[0]) / (a.rect[2] - a.rect[0] - 30 * K)) < 0.01);
  const g = mk('e3', 'pgn', { pts: [[0, 0], [1, 0], [1, 1], [0.5, 0.5]] }), b = sent(g); b.vert[3][0] += 4 * K; assert.deepEqual(plan([g], [b]).chg[0].say, ['another shape']);
});
test('a callout\'s box moved and its point left, or its point alone', () => {
  const n = mk('e2', 'call', { s: 'Wide', tx: -10, ty: 30 }), a = sent(n); a.rd = [10 * K, 10 * K, 0, 0]; a.rect = [a.rect[0] - 10 * K, a.rect[1] - 10 * K, a.rect[2], a.rect[3]]; a.mine = JSON.stringify({ ...JSON.parse(a.mine), r: a.rect }); none(plan([n], [a]));
  const b = plain(a); b.cl[0][0] -= 5 * K; b.rect[0] -= 5 * K; b.rd[0] += 5 * K; const r = plan([n], [b]).chg[0]; assert.deepEqual(r.say, ['points somewhere else']); assert.ok(Math.abs(r.to.tx + 15) < 0.05 && Math.abs(r.to.w - 30) < 0.05);
});
test('what we changed since is not theirs', () => {
  const n = mk('e2', 'cloud', { s: 'As sent' }), a = sent(n), now = { ...n, s: 'Changed here since', x: 90 }; none(plan([now], [a]));
  const r = plan([now], [a], { key: key([n], 'bob000') }); assert.equal(r.chg.length, 1, 'from a colleague\'s own app, it is a difference'); assert.match(r.chg[0].say.join(), /moved 40 mm/);
});
test('answers and statuses, once each', () => {
  const n = mk('e2', 'cloud', { rp: [{ by: 'Bo', at: AT, s: 'Which way?' }] }), a = sent(n); a.rp.push({ by: 'Cy', at: LATER, s: 'To the left', st: '' }, { by: 'Cy', at: LATER, s: '', st: 'Accepted' });
  const r = plan([n], [a]); assert.equal(r.ans.length, 1); assert.deepEqual(r.ans[0].rp.map((q) => q.s || q.st), ['To the left', 'acc']);
  const m = plain(n); E.bimBkSay(m, r.ans[0].rp); assert.deepEqual([m.st, m.rp.length], ['acc', 3]); none(plan([m], [a]));
  const late = plain(n); late.rp.push({ by: 'Ann', at: '2027-01-05T00:00:00Z', st: 'rej' }); late.st = 'rej'; E.bimBkSay(late, r.ans[0].rp); assert.equal(late.st, 'rej', 'the last one given stands'); assert.equal(late.rp[3].st, 'rej');
});
test('new ones, known again the next time, and not again once deleted', () => {
  const A = [{ nm: 'XYZ1', sub: 'Square', rect: [100, 100, 200, 160], col: '#ff0000', w: 2, s: 'Check', by: 'Cy', at: LATER, rp: [] }], r = plan([], A, { key: null }); assert.equal(r.add.length, 1); const n = r.add[0][0]; assert.deepEqual([n.k, n.s, n.by, n.fk, n.col], ['box', 'Check', 'Cy', 'XYZ1', '#ff0000']);
  const on = plain(E.bimBobOne({ ...n, id: 'e9' }, {})); assert.equal(on.fk, 'XYZ1'); none(plan([on], A, { key: null }));
  const gone = plain(E.bimBkGone([on], [], null)); assert.deepEqual(gone, ['XYZ1|' + LATER]); const q = plan([], A, { key: null, gone }); none(q); assert.equal(q.old, 1);
  delete A[0].nm; const u = plain(E.bimBobOne({ ...n, id: 'e9', fk: undefined }, {})); none(plan([u], A, { key: null }));
});
test('another program\'s marks are drawn, not lost', () => {
  const a = (sub, o) => ({ nm: sub, sub, rect: [100, 100, 200, 160], col: '#ff0000', w: 1, s: '', by: 'Cy', at: LATER, rp: [], ...o }), Q = [[100, 160], [200, 160], [100, 100], [200, 100]];
  const T = [[a('Circle'), 'ell'], [a('Line', { lin: [[100, 100], [200, 160]], le: ['None', 'OpenArrow'] }), 'line'], [a('PolyLine', { vert: [[100, 100], [200, 160], [150, 100]] }), 'line'], [a('Polygon', { vert: [[100, 100], [200, 160], [150, 100]] }), 'pgn'], [a('FreeText', { s: 'Wider', cl: [[20, 20], [100, 130]] }), 'call'], [a('FreeText', { s: 'Wider' }), 'call'],
    [a('Stamp', { subj: 'Revise' }), 'stamp'], [a('StrikeOut', { quads: [Q] }), 'line'], [a('Caret', { subj: 'Insert' }), 'note'], [a('Ink', { ink: [[[100, 100], [120, 130], [150, 100]]] }), 'pen'], [a('Highlight', { quads: [Q] }), 'hi'], [a('Text', { s: 'Hm' }), 'note']];
  for (const [x, k] of T) { const r = plan([], [x], { key: null }); assert.equal(r.add.length, 1, x.sub); const n = r.add[0][0]; assert.equal(n.k, k, x.sub); assert.ok(E.bimBobOne({ ...n, id: 'e5' }, {}), x.sub); }
  const l = plan([], [T[1][0]], { key: null }).add[0][0]; assert.equal(l.ar, true); const c = plan([], [T[4][0]], { key: null }).add[0][0]; assert.ok(Math.abs(c.x + c.tx - 20 / K) < 0.05); assert.equal(c.s, 'Wider');
});
test('taken off there, only when the file is ours and it was in it', () => {
  const a = mk('e2', 'cloud', {}), b = mk('e3', 'hi', {}), c = mk('e4', 'box', { at: LATER });
  assert.deepEqual(plan([a, b, c], [sent(a)], { key: key([a, b]) }).out, ['e3'], 'e4 was made after'); assert.deepEqual(plan([a, b], [sent(a)], { key: key([a, b], 'bob000') }).out, []); assert.deepEqual(plan([a, b], []).out, [], 'flattened'); assert.deepEqual(plan([a, b], [], { any: true }).out, ['e2', 'e3']);
  const again = mk('e3', 'hi', { at: LATER }); assert.deepEqual(plan([a, again], [sent(a)], { key: key([a, b]) }).out, [], 'the same number, another markup');
});
test('a colleague\'s new one in this app, whose number we use for another', () => {
  const ours = mk('e5', 'cloud', { at: LATER }), theirs = mk('e5', 'note', { by: 'Bo', s: 'From Bo', w: 7, h: 6 }), r = plan([ours], [sent(theirs)], { key: key([theirs], 'bob000') });
  assert.equal(r.add.length, 1); assert.deepEqual([r.add[0][0].s, r.add[0][0].fk, r.chg.length], ['From Bo', 'board-c1/e5', 0]);
});
test('a program that leaves out what we wrote beside it', () => {
  const n = mk('e2', 'cloud', { s: 'Move it', no: 1, to: 'Bo' }), a = sent(n); a.mine = ''; none(plan([n], [a])); a.rect = a.rect.map((v, i) => i % 2 ? v : v + 20 * K); assert.deepEqual(plan([n], [a]).chg[0].say, ['moved 20 mm']);
});
test('what a page says it is', () => {
  assert.deepEqual(plain(E.bimBkPage(JSON.stringify({ v: 1, ...key([mk('e2', 'hi', {})]), e: 5 }))), { ...key([mk('e2', 'hi', {})]), e: 5 }); assert.equal(E.bimBkPage('no'), null); assert.equal(E.bimBkPage('{"v":2,"id":"x"}'), null);
  assert.deepEqual(plain(E.bimBkName('board-c1/e12')), ['board-c1', 'e12']); assert.equal(E.bimBkName('board-c1/e12/1'), null);
});
