/* V430: a markup as a PDF says it, and back again; the summary's pages. docs/work-orders/v430/SPEC.md. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const K = 72 / 25.4, plain = (o) => JSON.parse(JSON.stringify(o)), near = (a, b, t = 0.01) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < t);
const O = { h: 200, v: '', key: 'board-c1/e4' };
const keep = (o) => E.bimBobOne({ id: 'e4', t: 'mk', x: 50, y: 40, w: 30, h: 20, ...o }, {});
const of = (o, x) => plain(E.bimAnOf(keep(o), { ...O, ...x }));
const P2 = [[0, 0], [1, 1]], P3 = [[0, 0], [1, 0], [1, 1]];

test('every kind is the kind of its own that the standard has', () => {
  const T = [['cloud', {}, 'Square', undefined], ['cloud', { pts: P3 }, 'Polygon', 'PolygonCloud'], ['call', { s: 'x' }, 'FreeText', 'FreeTextCallout'], ['hi', {}, 'Highlight'], ['pen', { pts: P3 }, 'Ink'], ['note', {}, 'Text'],
    ['stamp', { s: 'Approved' }, 'Stamp'], ['punch', { no: 2 }, 'Stamp'], ['cnt', { pts: P3 }, 'Ink'], ['len', { pts: P2 }, 'Line', 'LineDimension'], ['len', { pts: P3 }, 'PolyLine', 'PolyLineDimension'], ['area', { pts: P3 }, 'Polygon', 'PolygonDimension']];
  for (const [k, o, sub, it] of T) { const q = of({ k, ...o }); assert.deepEqual([q.d.Subtype, q.d.IT, q.d.Subj.t], [sub, it, E.bimMkKind(k)[1]], k); }
  assert.deepEqual(of({ k: 'cloud' }).d.BE, { S: 'C', I: 1 });
  assert.equal(of({ k: 'stamp', s: 'Rejected' }).d.Name, 'NotApproved');
  assert.equal(of({ k: 'cnt', pts: P3 }).d.InkList.length, 3);
});
test('where it is: points from the page\'s lower corner, with the paper round the sheet', () => {
  const q = of({ k: 'cloud' }, { h: 210, e: 5 });
  assert.ok(near(q.box, [55 * K, 145 * K, 85 * K, 165 * K]), q.box);
  const h = of({ k: 'hi' }).d.QuadPoints;
  assert.ok(near(h, [50 * K, 160 * K, 80 * K, 160 * K, 50 * K, 140 * K, 80 * K, 140 * K]), h);
  const c = of({ k: 'call', s: 'x', tx: -10, ty: 30 }).d.CL;
  assert.ok(near(c, [40 * K, 130 * K, 50 * K, 140 * K]), c);
});
test('its words: the value of a measure, and what a PDF has no place for', () => {
  assert.equal(of({ k: 'len', pts: P2, s: 'Hall' }, { v: '12.5 m' }).d.Contents.t, 'Hall: 12.5 m');
  assert.equal(of({ k: 'cnt', pts: P3 }, { v: '3' }).d.Contents.t, 'Count: 3');
  assert.equal(of({ k: 'punch', no: 7, s: 'Paint', to: 'Ann', due: '2027-01-31' }).d.Contents.t, 'Paint\nPunch item 7, for Ann, due 31 Jan 2027');
  assert.equal(of({ k: 'cloud', s: 'New stair' }, { rv: 'B' }).d.Contents.t, 'New stair\nRevision B');
  const c = of({ k: 'call', s: 'Wider', to: 'Ann' });
  assert.equal(c.d.Contents.t, 'Wider', 'nothing but what is drawn in its box');
  assert.deepEqual([c.thread[0].s, c.thread[0].own], ['For Ann', true]);
});
test('a scale another program measures with', () => {
  const m = of({ k: 'len', pts: P2, den: 100 }).d.Measure;
  assert.equal(m.R.l, '1:100');
  assert.ok(Math.abs(m.X[0].C * K * 50 - 5) < 1e-6, '50 mm on the paper are 5 m');
  const f = of({ k: 'area', pts: P3, den: 96 }, { imp: true }).d.Measure;
  assert.ok(f.X[0].U.l === 'ft' && Math.abs(f.X[0].C * 72 - 8) < 1e-6, 'an inch is 8 ft');
  assert.equal(of({ k: 'len', pts: P2, den: 100, ky: 1.05 }).d.Measure, undefined, 'no one scale is right for it');
});
test('answers and status: who said what, a person\'s next status on that person\'s last', () => {
  const at = '2027-01-02T09:30:00Z', T = of({ k: 'cloud', by: 'Ann', st: 'acc', rp: [{ by: 'Bo', at, s: 'Why?', st: 'rej' }, { by: 'Cy', at, st: 'done' }, { by: 'Bo', at, st: 'acc' }] }).thread;
  assert.deepEqual(T.map((q) => [q.by, q.s, q.state || '', q.up]), [['Bo', 'Why?', '', -1], ['Bo', 'Rejected set by Bo', 'Rejected', -1], ['Cy', 'Completed set by Cy', 'Completed', -1], ['Bo', 'Accepted set by Bo', 'Accepted', 1]]);
  const s = of({ k: 'cloud', by: 'Ann', st: 'done' }).thread;
  assert.deepEqual(s.map((q) => [q.by, q.state]), [['Ann', 'Completed']], 'a status nobody signed is the maker\'s');
});
/* as markup-across.js reads it again */
const back = (o, x = {}, c = {}) => {
  const n = keep(o), q = E.bimAnOf(n, { ...O, ...c }), r = [q.box[0] - 2, q.box[1] - 2, q.box[2] + 2, q.box[3] + 2], d = x.move || [0, 0];
  q.rec.r = r; q.rec.k = n.col;
  const a = { sub: q.d.Subtype, rect: [r[0] + d[0], r[1] + d[1], r[2] + d[0], r[3] + d[1]], rec: null, col: n.col, s: q.d.Contents.t, by: n.by || '', at: '', mine: JSON.stringify(plain(q.rec)), rp: q.thread.filter((t) => !t.own).map((t) => ({ by: t.by, at: t.at, s: t.s, st: t.state || '' })), ...x };
  return { n: plain(n), r: plain(E.bimMrPage([a], { T: [1, 0, 0, -1, 0, O.h * K], rot: 0 })).objs };
};
test('one that comes back is the same one', () => {
  const at = '2027-01-02T09:30:00Z';
  for (const o of [{ k: 'cloud', s: 'Here', by: 'Ann', at, no: 3, to: 'Bo', due: '2027-02-01' }, { k: 'call', s: 'Wider', tx: -12, ty: 30, to: 'Bo' }, { k: 'hi' }, { k: 'pen', pts: P3, tr: 40 }, { k: 'punch', no: 4, s: 'Paint' }, { k: 'stamp', s: 'Approved', sub: 'Ann' }, { k: 'cnt', pts: P3, s: 'Trees' }, { k: 'area', pts: P3, den: 50, s: 'Hall' }]) {
    const { n, r } = back(o), g = { ...n }; delete g.id; delete g.layer;
    assert.deepEqual(r, [g], o.k);
  }
  const { r } = back({ k: 'cloud', st: 'rej', rp: [{ by: 'Bo', at, s: 'No' }, { by: 'Bo', at, st: 'rej' }] });
  assert.equal(r[0].st, 'rej'); assert.deepEqual(r[0].rp.map((q) => [q.by, q.at, q.s || '', q.st || '']), [['Bo', at, 'No', ''], ['Bo', at, '', 'rej']]);
});
test('what was done to it in another program is kept', () => {
  assert.equal(back({ k: 'punch', no: 4, s: 'Paint' }, { s: 'Paint twice\rPunch item 4' }).r[0].s, 'Paint twice');
  assert.equal(back({ k: 'cloud' }, { col: '#0000ff' }).r[0].col, '#0000ff');
  const m = back({ k: 'cloud' }, { move: [72, -72] }).r[0]; assert.ok(near([m.x, m.y], [75.4, 65.4]), [m.x, m.y]);
  const big = back({ k: 'cloud' }, { rect: [100, 100, 400, 400], cloudy: true }).r[0]; assert.ok(Math.abs(big.w - 300 / K) < 0.01, 'made larger there: as it is there');
  assert.equal(back({ k: 'area', pts: P3, s: 'Hall' }, { s: 'Hall, check' }).r[0].rp[0].s, 'Hall, check');
});
test('a record that is not good is not used', () => {
  for (const mine of ['{', '{"v":1}', '{"v":1,"h":200,"r":[1,2,3,4],"o":{"t":"mk","k":"nothing"}}', '{"v":1,"h":200,"r":[1,2,3,4],"o":{"t":"text","s":"x"}}']) assert.equal(E.bimAnMine({ mine, rect: [1, 2, 3, 4], s: '' }, { T: [1, 0, 0, -1, 0, 100], rot: 0 }, []), null, mine);
});
const wide = (t, pt) => t.length * pt * 0.18, row = (o) => ({ hd: 'A1', t: 'Cloud', st: 'Open', stc: '#d0021b', s: 'Words', L: ['Ann'], A: [], key: 'b1', W: 400, H: 300, at: { x: 0, y: 0, w: 62, h: 42 }, ...o });
test('the summary: what its pictures show', () => {
  const c = plain(E.bimMuCrop({ x: 200, y: 150, w: 10, h: 10 }, 400, 300)); assert.deepEqual([c.w, c.h, c.x, c.y], [62, 42, 174, 134]);
  const e = plain(E.bimMuCrop({ x: 395, y: 0, w: 5, h: 5 }, 400, 300)); assert.deepEqual([e.x, e.y], [338, 0], 'within the sheet');
  const b = E.bimMuCrop({ x: 10, y: 10, w: 300, h: 100 }, 400, 300); assert.ok(Math.abs(b.w / b.h - 62 / 42) < 1e-9 && b.w >= 324);
  assert.deepEqual(plain(E.bimMuBox(keep({ k: 'call', s: 'x', tx: -20, ty: 50 }))), { x: 30, y: 40, w: 50, h: 50 });
});
test('the summary: pages, groups, and no word lost', () => {
  const o = { x0: 10, x1: 200, y0: 12, y1: 250, title: 'T', sub: ['s'], wide };
  const P = E.bimMuPages(Array.from({ length: 12 }, (_, i) => row({ hd: i < 6 ? 'A1' : 'A2', s: 'Row' + i })), o), all = P.map((p) => p.s).join('');
  assert.ok(P.length > 2 && P.reduce((n, p) => n + p.links.length, 0) === 12);
  for (let i = 0; i < 12; i++) assert.ok(all.includes('>Row' + i + '<'));
  assert.ok(all.includes('>A1, continued<') && all.includes('>A2<'));
  const words = Array.from({ length: 1500 }, (_, i) => 'w' + i), L = E.bimMuPages([row({ s: words.join(' ') })], o), t = L.map((p) => p.s).join(' ').replace(/<[^>]*>/g, ' ').split(/\s+/);
  assert.ok(L.length > 1 && words.every((w) => t.includes(w)), 'a long one goes on over the page');
  for (const p of [...P, ...L]) for (const m of p.s.matchAll(/<text x="[\d.]+" y="([\d.]+)"/g)) assert.ok(+m[1] <= 250, m[0]);
  assert.ok(E.bimMuWrap('x'.repeat(500), 50, 9, false, wide).every((l) => wide(l, 9) <= 50));
  assert.ok(E.bimMuPages([row({ s: '<b>&' })], o)[0].s.includes('&lt;b&gt;&amp;'));
});
