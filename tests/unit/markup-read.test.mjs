/* V425: a PDF's markups read as ours, what stays in the page, what was answered, a page's scale. docs/work-orders/v425/SPEC.md. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), plain = (o) => JSON.parse(JSON.stringify(o)), K = 25.4 / 72;
const C = { T: [1, 0, 0, -1, 0, 792], rot: 0 };   /* a page 612 by 792 points, as pdf.js turns it */
const rec = (type, o) => ({ v: 1, id: 'm', type, pts: null, rect: null, rot: 0, style: { color: '#D0021B', width: 2, fontSize: 10, opacity: 1 }, text: '', label: '', comment: '', author: 'Ann', created: '2026-12-01T10:00:00Z', status: 'Open', ...o });
const one = (type, o, a = {}) => plain(E.bimMrOne({ sub: 'X', rect: [0, 0, 10, 10], rec: rec(type, o), rp: [], ...a }, C));
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, a + ' is ' + b), P = [[100, 692], [200, 692], [200, 592]];
const good = (L) => L.forEach((n, i) => assert.ok(E.bimBobOne({ ...n, id: 'e' + (i + 2) }, {}), 'a sheet takes it: ' + JSON.stringify(n).slice(0, 200)));

test('each kind becomes its own, in its place', () => {
  const made = { cloudrect: ['cloud', { rect: [72, 648, 144, 720] }], cloud: ['cloud', { pts: P }], callout: ['call', { rect: [72, 648, 144, 720], pts: [[10, 700]], text: 'Look' }], pen: ['pen', { pts: P }], note: ['note', { pts: [[72, 720]], text: 'n' }],
    stamp: ['stamp', { rect: [72, 648, 144, 720], label: 'Approved' }], count: ['cnt', { pts: [[72, 720]], label: 'Doors' }], measure: ['len', { pts: P.slice(0, 2) }], area: ['area', { pts: P }], highlight: ['hi', { pts: [[72, 720], [144, 720]], style: { color: '#ffee00', width: 12 } }] };
  for (const t in made) { const r = one(t, made[t][1]); assert.equal(r.L.length, 1, t); assert.equal(r.L[0].k, made[t][0], t); assert.equal(r.L[0].by, 'Ann'); assert.equal(r.L[0].at, '2026-12-01T10:00:00Z'); assert.equal(r.stay, false); good(r.L); }
  const c = one('cloudrect', { rect: [72, 648, 144, 720], comment: 'why', status: 'Accepted' }).L[0]; near(c.x, 25.4); near(c.y, 25.4); near(c.w, 25.4); near(c.sw, 2 * K); assert.deepEqual([c.col, c.s, c.st], ['#d0021b', 'why', 'acc']);
  const k = one('callout', made.callout[1]).L[0]; near(k.x + k.tx, 10 * K); near(k.y + k.ty, 92 * K);
  const h = one('highlight', made.highlight[1]).L[0]; near(h.w, 25.4); near(h.h, 12 * K); near(h.y + h.h / 2, 25.4);
});
test('shapes are the sheet\'s own, and what was said of one is a note beside it', () => {
  for (const [t, o, k] of [['rect', { rect: [72, 648, 144, 720] }, 'rect'], ['ellipse', { rect: [72, 648, 144, 720] }, 'ellipse'], ['line', { pts: P.slice(0, 2) }, 'line'], ['arrow', { pts: P.slice(0, 2) }, 'line'], ['polyline', { pts: P }, 'pline'], ['polygon', { pts: P }, 'pline'], ['arc', { pts: P }, 'pline']]) {
    const r = one(t, o); assert.equal(r.L[0].t, k, t); assert.equal(r.note, null, t); good(r.L);
    const s = one(t, { ...o, comment: 'move it' }); assert.equal(s.note.s, 'move it'); assert.equal(s.note.by, 'Ann'); good([s.note]);
  }
  assert.equal(one('arrow', { pts: P.slice(0, 2) }).L[0].a1, true); assert.equal(one('polygon', { pts: P }).L[0].cl, true);
  const t = one('text', { rect: [72, 648, 200, 720], text: 'Two\nlines' }); assert.deepEqual(t.L.map((n) => n.t), ['rect', 'text']); assert.equal(t.L[1].s, 'Two\nlines'); good(t.L);
  const a = one('arc', { pts: [[0, 0], [50, 50], [100, 0]] }).L[0], q = plain(E.bimLdrPlinePts(a)); near(Math.min(...q.map((p) => p[1])), (792 - 50) * K); near(q[24][0], 100 * K);
});
test('what has no kind of ours keeps its look, and its words are on a note', () => {
  for (const [t, o] of [['angle', { pts: P }], ['image', { rect: [72, 648, 144, 720] }], ['area', { pts: P, holes: [P] }], ['highlight', { pts: [[72, 720], [144, 600]], style: { width: 12 } }], ['stamp', { rect: [72, 648, 144, 720], rot: 90 }]]) {
    const r = one(t, { ...o, comment: 'see this' }); assert.equal(r.stay, true, t); assert.equal(r.L.length, 0); assert.match(r.note.s, /see this/); good([r.note]); assert.equal(one(t, o).stay, true);
  }
  assert.equal(one('angle', { pts: P }).note, null, 'nothing was said');
  assert.match(one('cloudrect', { rect: [72, 648, 144, 720], punch: { n: 4, assignee: 'Bo', due: '2027-02-01', status: 'In progress' } }).L[0].rp[0].s, /Punch item 4: In progress, for Bo, due 2027-02-01/);
});
test('answers and statuses, a layer that is off, and a page with no room', () => {
  const rp = [{ by: 'Bo', at: "D:20261202093000-05'00'", s: 'Done' }, { by: 'Cy', at: 'D:20261203', s: 'Status set to Accepted by Cy.', st: 'Accepted' }];
  const n = one('cloudrect', { rect: [72, 648, 144, 720], status: 'Accepted' }, { rp }).L[0];
  assert.deepEqual(n.rp, [{ by: 'Bo', at: '2026-12-02T14:30:00Z', s: 'Done' }, { by: 'Cy', at: '2026-12-03T00:00:00Z', s: '', st: 'acc' }]); assert.equal(n.st, 'acc'); good([n]);
  const A = [...Array(5)].map((_, i) => ({ sub: 'X', rect: [], rec: rec('cloudrect', { rect: [72, 648, 144, 720] }), rp: [], off: i === 4 })), r = plain(E.bimMrPage(A, { ...C, most: 3 }));
  assert.deepEqual([r.objs.length, r.made, r.off, r.full, r.took.length], [3, 3, 1, 1, 3]);
});
test('marks counted one by one are one count; one with words of its own stays alone', () => {
  const m = (x, o) => ({ sub: 'Ink', rect: [], rec: rec('count', { pts: [[x, 700]], label: 'Doors', ...o }), rp: [] });
  const r = plain(E.bimMrPage([m(100), m(200), m(300), m(400, { comment: 'broken' }), m(500, { label: 'Windows' })], C));
  assert.deepEqual(r.objs.map((n) => [n.s, n.pts.length]), [['Doors', 3], ['Doors', 1], ['Windows', 1]]); good(r.objs);
  const q = plain(E.bimLdrPlinePts(r.objs[0])); [100, 200, 300].forEach((x, i) => near(q[i][0], x * K));
});
test('a record that is not one, or that another program moved, is not trusted', () => {
  const d = rec('pen', { pts: P, ar: [0, 0, 10, 10] });
  assert.ok(E.bimMrRec(JSON.stringify(d), [0, 0, 10, 10.5])); assert.equal(E.bimMrRec(JSON.stringify(d), [5, 0, 15, 10]), null);
  for (const s of ['', '{', 'null', '{"v":2,"type":"pen"}', '{"v":1,"type":"pen","pts":[[1]]}', '{"v":1,"type":"pen","rect":["a",1,2,3]}']) assert.equal(E.bimMrRec(s, []), null, s);
});
test('marks of another program: notes, clouds, highlights and ink; the rest stays', () => {
  const o = (a) => plain(E.bimMrOne({ rect: [72, 648, 144, 720], rec: null, rp: [], s: 'hey', by: 'Di', at: 'D:20261202', col: '#00ff00', w: 1, ...a }, C));
  assert.equal(o({ sub: 'Text' }).L[0].k, 'note'); assert.equal(o({ sub: 'Square', cloudy: true }).L[0].k, 'cloud');
  const h = o({ sub: 'Highlight', quads: [[[72, 720], [144, 720], [72, 700], [144, 700]], [[72, 690], [100, 690], [72, 670], [100, 670]]] }); assert.deepEqual(h.L.map((n) => [n.k, n.s]), [['hi', 'hey'], ['hi', null]].map((q) => q[1] ? q : [q[0], undefined]));
  assert.equal(o({ sub: 'Ink', ink: [P] }).L[0].k, 'pen'); const s = o({ sub: 'Square' }); assert.ok(s.stay && s.note.s === 'hey'); assert.equal(o({ sub: 'FreeText' }).note, null);
  assert.equal(o({ sub: 'Text', rp: [{ by: 'E', at: '', s: '', st: 'Completed' }] }).L[0].st, 'done'); good([...h.L, s.note]);
});
test('a page\'s scale: kept, true when the page is made larger, and read by what is drawn on it', () => {
  const pg = E.bimBobOne({ id: 'e1', t: 'pdf', x: 0, y: 0, w: 400, h: 300, src: 'd0123456789abcdef', p: 1, rw: 38.4 }, {}), len = E.bimBobOne({ id: 'e2', t: 'mk', k: 'len', x: 0, y: 0, w: 100, h: 0.5, pts: [[0, 0], [1, 0]], pp: 'e1' }, {});
  assert.equal(pg.rw, 38.4); assert.equal(E.bimPdfDen(pg), 96); assert.equal(len.pp, 'e1');
  E.bimMkSync([pg, len]); assert.equal(len.den, 96); near(E.bimMkLong(E.bimLdrPlinePts(len), len.den, 1), 9.6);
  pg.w = 800; E.bimMkSync([pg, len]); assert.equal(len.den, 48); delete pg.rw; E.bimMkSync([pg, len]); assert.equal(len.den, 1);
  E.bimMkSync([len]); assert.equal(len.pp, undefined, 'its page is gone');
  assert.deepEqual(plain(E.bimMrKept({ h0123456789abcdef: 1, hbad: 1, h1123456789abcdef: 0, h2123456789abcdef: 'x' })), { h0123456789abcdef: 1, h1123456789abcdef: 0 }); assert.equal(E.bimMrKept([]), null);
});
test('a page that is first on its sheet is under all that is drawn on it, whatever the layers', () => {
  const A = { layers: [{ id: 'top', name: 'Model' }, { id: 'low', name: 'Markup' }] }, was = E.A3D.layers; E.A3D.layers = A.layers;
  try {
    const pg = { id: 'e1', t: 'pdf', layer: 'top' }, r = { id: 'e2', t: 'rect', layer: 'low' }, m = { id: 'e3', t: 'mk', layer: 'low' }, ids = (L) => plain(E.bimBobPaint(L).map((q) => q.n.id));
    assert.deepEqual(ids([pg, r, m]), ['e1', 'e2', 'e3']); assert.deepEqual(ids([{ id: 'p1', t: 'rect', layer: 'low', pm: 1 }, pg, r]), ['e1', 'p1', 'e2']); assert.deepEqual(ids([r, pg]), ['e2', 'e1'], 'one put over other things stays there');
  } finally { E.A3D.layers = was; }
});
