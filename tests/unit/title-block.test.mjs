// V419 (docs/work-orders/v419/SPEC.md): title blocks as designs: what is kept, the fields, a design at a sheet's size, and what a page draws.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, a + ' is not ' + b);
const words = (n, B) => [...X.bimTbSvg(n, B, false).matchAll(/<text[^>]*>(.*?)<\/text>/g)].map((m) => m[1].replace(/<[^>]*>/g, '')).join('|');
/* a set of two sheets with the one design */
const set = (tb) => {
  const S = (id, num, x) => ({ id, kind: 'custom', name: 'Plan ' + num, num, drawing: true, page: { key: 'iso-A3', o: 'l' }, figs: [], objs: [Object.assign({ id: 'e2', t: 'tblock', st: 'iso', x: 230, y: 251, w: 180, h: 36, d: 'tb1' }, x)] });
  X.A3D.titleBlock = { project: 'Garden house', client: '', drawnBy: '', checkedBy: '', x: { x1: '24-07' } };
  X.A3D.pres = X.bimPresValid({ boards: [S('board-c1', 'A101', { f: { x2: 'For tender' } }), S('board-c2', 'A102')], order: ['board-c1', 'board-c2'], tb });
  X.saveSoon();   // the live values are read again
  return X.A3D.pres.boards;
};
const design = (objs, w, h) => ({ id: 'tb1', nm: 'Office', w: w || 180, h: h || 36, at: 'br', objs });
const text = (id, x, y, s) => ({ id, t: 'text', x, y, w: 60, h: 4, s, fit: 'fixed', fs: 8, bind: { k: 'tok' } });
const F = [{ k: 'x1', nm: 'Job number', sc: 'p' }, { k: 'x2', nm: 'Status', sc: 's' }];

test('what is kept of a set\'s title blocks', () => {
  assert.equal(X.bimTbKeepAll(null), null); assert.equal(X.bimTbKeepAll({ d: [], f: [] }), null);
  const r = X.bimTbKeepAll({ d: [design([{ id: 'e1', t: 'rect', x: 0, y: 0, w: 9, h: 9, layer: 'l9' }, { id: 'e2', t: 'map', x: 0, y: 0, w: 9, h: 9 }]), { id: 'tb1', w: 9, h: 9 }, { id: '../x', w: 9, h: 9 }, { id: 'tb2', w: 'a', h: 9 }],
    f: [{ k: 'x1', nm: ' Job [number] {{a}} ', sc: 'p' }, { k: 'x1', nm: 'Twice' }, { k: 'gfa', nm: 'No' }, { k: 'x2', nm: 'Status', sc: 'other' }], def: 'tb7' });
  assert.deepEqual(r.d.map((d) => d.id), ['tb1']); assert.deepEqual(r.d[0].objs.map((n) => n.t), ['rect']); assert.equal(r.d[0].objs[0].layer, undefined);
  assert.deepEqual(r.f, [{ k: 'x1', nm: 'Job number a', sc: 'p' }, { k: 'x2', nm: 'Status', sc: 's' }]); assert.equal(r.def, undefined);
  assert.equal(X.bimTbKeepAll({ def: 'us' }).def, 'us');
});
test('a sheet keeps its design and its fields; one from before is as it was', () => {
  const one = (n) => X.bimBobValid([Object.assign({ id: 'e1', t: 'tblock', x: 1, y: 2, w: 180, h: 36, st: 'iso', num: 'A1' }, n)], [])[0];
  assert.deepEqual(Object.keys(one({})).sort(), ['h', 'id', 'num', 'st', 't', 'w', 'x', 'y'].concat(one({}).layer ? ['layer'] : []).sort());
  const r = one({ d: 'tb3', f: { x1: ' a\n b ', gfa: 'no', x2: 7, x3: '' } }); assert.equal(r.d, 'tb3'); assert.deepEqual(r.f, { x1: 'a b' });
  assert.equal(one({ d: 'tb1"><b>' }).d, undefined);
});
test('a field is written by its name, in any capitals; another bracket stays', () => {
  set({ d: [], f: F }); const A = X.bimTbAll();
  assert.equal(X.bimTbTokens('No. [job  Number] for [Client] [sic]', A), 'No. {{tb.x1}} for {{project.client}} [sic]');
  assert.equal(X.bimTbTokens('[Site area|1]', A), '{{site.area|1}}');
  for (const s of ['No. {{tb.x1}} for {{project.client}} [sic]', '{{site.area|1}}', 'plain', '{{nothing}}']) assert.equal(X.bimTbTokens(X.bimTbWords(s, A), A), s);
  assert.equal(X.bimTbSwap('{{tb.x1}} of {{gfa|1}}', (k) => (k === 'gfa' ? null : 'tb.x9')), '{{tb.x9}} of ');
});
test('a design at a sheet\'s size: places stretch, type does not, and it comes back the same', () => {
  const d = X.bimTbStart('us'), b = { x: 300, y: 10, w: 38, h: 508 }, L = X.bimTbFit(d, b);
  const last = (M) => M.filter((n) => n.t === 'line').pop(); near(last(L).y - 10, last(d.objs).y * 2);
  assert.deepEqual(L.filter((n) => n.t === 'text').map((n) => n.fs), d.objs.filter((n) => n.t === 'text').map((n) => n.fs));
  const back = X.bimTbBack(L, b), again = X.bimTbFit({ w: 38, h: 508, objs: back }, b); again.forEach((n, i) => { near(n.x, L[i].x); near(n.y, L[i].y); });
});
test('where each stands in the frame', () => {
  const pg = { w: 420, h: 297 }, fr = { x: 20, y: 10, w: 390, h: 277 };
  assert.deepEqual(X.bimTbPlace(X.bimTbStart('iso'), pg, fr), { x: 230, y: 251, w: 180, h: 36 });
  assert.deepEqual(X.bimTbPlace(X.bimTbStart('side'), pg, fr), { x: 346, y: 10, w: 64, h: 277 });
  assert.deepEqual(X.bimTbPlace(X.bimTbStart('band'), { w: 210, h: 297 }, null), { x: 10, y: 269, w: 190, h: 18 });
});
test('each one to start from is whole, and has the sheet\'s number', () => {
  for (const [k] of X.bimTbStarts()) {
    const d = X.bimTbStart(k), r = X.bimTbDesignValid(Object.assign({ id: 'tb1' }, d)); assert.equal(r.objs.length, d.objs.length, k);
    d.objs.forEach((n) => assert.ok(n.x >= 0 && n.y >= 0 && n.x + n.w <= d.w + 0.01 && n.y + n.h <= d.h + 0.01, k + ' ' + JSON.stringify(n)));
    assert.ok(X.bimTbSpots(d.objs).some((s) => s.key === 'sheet.number'), k);
  }
});
test('the page shows the project\'s fields on every sheet and a sheet\'s on its own', () => {
  const [A, B] = set({ d: [design([text('e1', 2, 2, '{{project.name}} {{tb.x1}}'), text('e2', 2, 10, '{{sheet.number}}'), text('e3', 2, 18, 'Status {{tb.x2}}'), text('e4', 2, 26, '{{project.client}}')])], f: F });
  const a = words(A.objs[0], A), b = words(B.objs[0], B);
  assert.match(a, /Garden.*house.*24-07/); assert.match(a, /A101/); assert.match(a, /For.*tender/); assert.doesNotMatch(a, /\u2014|\{\{/);
  assert.match(b, /24-07/); assert.match(b, /A102/); assert.doesNotMatch(b, /tender/);
});
test('markup in a field\'s value or a name stays text', () => {
  const bad = '<img src=x onerror=1>', [A] = set({ d: [design([text('e1', 2, 2, '{{tb.x1}}')])], f: [{ k: 'x1', nm: bad, sc: 'p' }] });
  X.A3D.titleBlock.x.x1 = bad; X.saveSoon();
  assert.doesNotMatch(X.bimTbSvg(A.objs[0], A, false), /<img/); assert.doesNotMatch(X.bimTbPic(X.A3D.pres.tb.d[0], X.A3D.pres.tb.f, false), /<img/);
});
test('a picture in a title block goes into the project file, and is printed', () => {
  const src = 'h0123456789abcdef', [A] = set({ d: [design([{ id: 'e1', t: 'image', x: 1, y: 1, w: 20, h: 10, src, fit: 'fit' }])], f: [] });
  assert.deepEqual(X.bimBimgUsed(), [src]);
  X.A3D_BIMG.data[src] = 'data:image/png;base64,AAAA'; X.A3D_BIMG.url[src] = 'blob:x';
  assert.match(X.bimTbSvg(A.objs[0], A, false), /<image href="data:image\/png;base64,AAAA"[^>]*meet/); assert.match(X.bimTbSvg(A.objs[0], A, true), /href="blob:x"/);
});
test('one from the library uses this project\'s fields by name, and makes the rest', () => {
  const r = X.bimTbBring({ objs: [text('e1', 0, 0, '{{tb.x1}} {{tb.x2}} {{project.name}}')] }, [{ k: 'x1', nm: 'Status', sc: 's' }, { k: 'x2', nm: 'Office', sc: 'p' }], F);
  assert.equal(r.objs[0].s, '{{tb.x2}} {{tb.x3}} {{project.name}}'); assert.deepEqual(r.add, [{ k: 'x3', nm: 'Office', sc: 'p' }]);
});
test('the text a double click fills in: the one under it, or the nearest', () => {
  const L = [text('e1', 0, 0, '{{project.name}}'), text('e2', 0, 20, '{{sheet.number}}'), Object.assign(text('e3', 0, 9, 'Just words'), { bind: undefined })];
  assert.equal(X.bimTbHit(L, [5, 22]).id, 'e2'); assert.equal(X.bimTbHit(L, [5, 6]).id, 'e1'); assert.equal(X.bimTbHit(L, [150, 100]), null);
});
test('given to a sheet, it keeps what was filled in', () => {
  const objs = [{ id: 'e1', t: 'border', x: 20, y: 10, w: 390, h: 277 }, { id: 'e2', t: 'tblock', st: 'iso', x: 0, y: 0, w: 9, h: 9, num: 'X9', dt: '2026-01-02', f: { x1: 'a' }, layer: 'l3' }];
  X.bimTbOnto(objs, { w: 420, h: 297 }, Object.assign({ id: 'tb4' }, X.bimTbStart('side')), 'iso', 'l0');
  assert.deepEqual(objs[1], { id: 'e2', t: 'tblock', st: 'iso', x: 346, y: 10, w: 64, h: 277, layer: 'l3', d: 'tb4', num: 'X9', dt: '2026-01-02', f: { x1: 'a' } });
});
test('one click opens the value it is on, and nothing from further off', () => {
  const [A] = set({ d: [design([text('e1', 2, 2, '{{sheet.number}}'), text('e2', 2, 20, '{{sheet.of}}'), text('e3', 100, 20, 'Tel {{tb.x1}}')])], f: F }), n = A.objs[0];
  assert.equal(X.bimTbFieldAt(n, [n.x + 5, n.y + 3]), 'sheet.number'); assert.equal(X.bimTbFieldAt(n, [n.x + 5, n.y + 12]), null);
  assert.equal(X.bimTbFieldAt(n, [n.x + 5, n.y + 21]), null, 'what the app counts'); assert.equal(X.bimTbFieldAt(n, [n.x + 110, n.y + 21]), 'tb.x1');
});
