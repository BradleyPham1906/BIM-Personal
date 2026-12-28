// V422 (docs/work-orders/v422/SPEC.md): a title block read out of a DWG or DXF: the layouts and blocks in it, its size, lines, words and fields.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const near = (a, b, e = 0.05) => assert.ok(Math.abs(a - b) <= e, a + ' is not ' + b);
const open = (e, b) => X.dxfExpandInserts(e, b, 0);
const read = () => X.dxfParse(fs.readFileSync('tests/fixtures/title-block/sheet-a3.dxf', 'utf8'), true);

test('a drawing read for a title block; read for a plan it is as before', () => {
  const r = read();
  assert.deepEqual(r.layouts.map((q) => [q.name, q.block, q.w, q.h, q.mx]), [['A3', '*Paper_Space', 420, 297, 5]]);
  assert.equal(r.model.length, 1); assert.ok(r.paper.length >= 6);
  const p = X.dxfParse(fs.readFileSync('tests/fixtures/title-block/sheet-a3.dxf', 'utf8'));
  assert.equal(p.layouts, undefined); assert.ok(!JSON.stringify(p).includes('Office job code'));
});
test('a layout is the page itself, at its size, with its lines, words and fields', () => {
  const r = read(), S = X.bimTfSpaces(r, open);
  assert.deepEqual(S.map((s) => [s.kind, s.nm]), [['layout', 'A3'], ['block', 'A3 FRAME']]);
  const d = X.bimTfDesign(S[0], r.layers), T = d.objs.filter((o) => o.t === 'text');
  assert.deepEqual([d.w, d.h, d.at, d.guessed], [420, 297, 'p', false]);
  const f = d.objs.find((o) => o.t === 'pline'); near(f.x, 10); near(f.y, 10); near(f.w, 400); near(f.h, 277); near(f.sw, 0.7); assert.equal(f.cl, true);
  assert.deepEqual(T.filter((o) => o.bind).map((o) => o.s).sort(), ['{{board.name}}', '{{project.name}}', '{{sheet.number}}', '{{sheet.rev}}', '{{tb.x1}}']);
  assert.deepEqual(d.f, [{ k: 'x1', nm: 'Job code', sc: 'p' }]); assert.equal(d.found, 5);
  assert.deepEqual(T.filter((o) => !o.bind).map((o) => o.s).sort(), ['DO NOT SCALE', 'JOB CODE']);
  assert.equal(d.objs.filter((o) => o.t === 'line').length, 5);   // the layers that are off or not plotted stay out
  assert.ok(d.objs.every((o) => (o.col || o.stroke) !== '#00ff00'));   // black, whatever the screen's colour
  const n = T.find((o) => o.s === '{{sheet.number}}'); assert.equal(n.al, 'center'); near(n.x + n.w / 2, 365); near(n.y + n.fs * 0.352778 * 0.9465, 297 - 16, 0.1); near(n.fs * 0.352778 * 0.716, 6);
  const v = T.find((o) => o.s === 'DO NOT SCALE'); assert.equal(v.ro, 90); assert.ok(v.h > v.w); near(v.y + v.h, 297 - 110);
});
test('a block is one by itself: what is always the same stays words, what is hidden is left', () => {
  const r = read(), d = X.bimTfDesign(X.bimTfSpaces(r, open)[1], r.layers);
  assert.deepEqual([d.w, d.h, d.at], [400, 277, 'p']);
  assert.ok(d.objs.some((o) => o.s === 'Made up office' && !o.bind)); assert.ok(!JSON.stringify(d).includes('Secret'));
});
test('the DWG in the fixtures gives the same way, in inches', () => {
  globalThis.window = globalThis.window || globalThis;
  (0, eval)(fs.readFileSync('runtime/cc-dwg/cadcraft-v0.12.1/bim-dwg.min.js', 'utf8'));
  const D = globalThis.BIMDWG || globalThis.window.BIMDWG, r = X.bimDwgToParsed(D.readDwg(new Uint8Array(fs.readFileSync('tests/fixtures/dwg/kitchen-equipment.dwg'))), true);
  const S = X.bimTfSpaces(r, open), d = X.bimTfDesign(S[0], r.layers);
  assert.equal(S.filter((s) => s.kind === 'layout').length, 3); near(d.w, 914.4); near(d.h, 609.6);
  assert.equal(d.found, 3); assert.deepEqual(d.f.map((f) => f.nm), ['Scale']);
});
test('the names of fields', () => {
  for (const [s, k] of [['SHEETNO', 'sheet.number'], ['Sheet No.:', 'sheet.number'], ['DWG_NUM', 'sheet.number'], ['SHEET #', 'sheet.number'], ['SheetTitle', 'board.name'], ['PROJECT', 'project.name'], ['Owner', 'project.client'],
    ['DRAWN BY:', 'project.drawnBy'], ['CHK', 'project.checkedBy'], ['Date', 'sheet.issued'], ['TOTAL SHEETS', 'board.count'], ['REV', 'sheet.rev'], ['REVISION DATE', 'sheet.revdate'], ['SCALE', null], ['PROJECT ADDRESS', null], ['', null]]) assert.equal(X.bimTfKey(s), k, s);
  assert.deepEqual(X.bimTfOwn('PROJECT_ADDRESS'), ['Project address', 'p']); assert.deepEqual(X.bimTfOwn('SCALE'), ['Scale', 's']);
});
test('its size, when the file does not say', () => {
  assert.deepEqual(X.bimTfScale(420, 297, 1), [1, false]); assert.deepEqual(X.bimTfScale(36, 24, null), [25.4, true]); assert.deepEqual(X.bimTfScale(36, 24, 25.4), [25.4, false]);
  assert.deepEqual(X.bimTfScale(42000, 29700, 1), [0.01, true]);
  assert.deepEqual([[841, 594], [80, 500], [600, 40], [180, 40], [297, 420]].map((q) => X.bimTfAt(...q)), ['p', 'r', 'b', 'br', 'p']);
});
test('words that are labels: beside, below, and in a table of revisions', () => {
  const t = (text, x, y, h = 2) => ({ type: 'TEXT', text, p: [x, y], h, rot: 0 });
  const d = X.bimTfPage('P', 420, 297, [t('DRAWN BY:', 10, 100), t('AB', 26, 100), t('SHEET TITLE', 10, 120), t('Ground floor', 10, 126, 3), t('SHEET NO.', 200, 200), t('DATE', 300, 50), t('DESCRIPTION', 320, 50)]);
  assert.deepEqual(d.objs.filter((o) => o.t === 'text').map((o) => o.s), ['{{project.drawnBy}}', '{{board.name}}', '{{sheet.number}}']);
  assert.equal(d.objs.filter((o) => o.t === 'rect').length, 2);   // the two values that are there are covered
  const n = d.objs[d.objs.length - 1]; near(n.x, 200, 1); assert.ok(n.y > 198 && n.y < 205);
});
test('many lines: joined, then a picture', () => {
  const L = (n) => Array.from({ length: n }, (_, i) => ({ type: 'LINE', layer: '0', color: null, p1: [i % 40, Math.floor(i / 40), 0], p2: [(i % 40) + 1, Math.floor(i / 40), 0] }));
  const sp = (ents) => ({ nm: 'A', kind: 'model', ents, k: 10, page: null });
  const a = X.bimTfDesign(sp(L(1200)), {}); assert.equal(a.art, undefined); assert.equal(a.objs.length, 30);
  const loose = L(900).map((e, i) => ({ ...e, p2: [e.p1[0] + 0.5, e.p1[1], 0] })), b = X.bimTfDesign(sp(loose), {}); assert.equal(b.art.length, 900); assert.equal(b.objs.length, 0);
  assert.match(X.bimTfSay(b, 'A'), /^A is in\. No fields found.*picture/);
  near(X.bimTfArcs([[0, 0], [2, 0]], [1, 0], false).reduce((m, p) => Math.min(m, p[1]), 0), -1, 0.01);   // a bulge of 1 is half a circle, below a line going right
});
test('a title block of the whole page: under all, no frame beside it, as large as the sheet, room left between its lines', () => {
  const d = X.bimTbDesignValid({ id: 'tb1', nm: 'W', w: 420, h: 297, at: 'p', objs: [{ id: 'e1', t: 'line', x: 10, y: 10, w: 400, h: 0, sw: 0.5, stroke: '#0b0b0b' }, { id: 'e2', t: 'text', x: 300, y: 260, w: 60, h: 6, s: 'A', fit: 'fixed', fs: 10, ro: 90 }] });
  assert.equal(d.at, 'p'); assert.equal(d.objs[1].ro, 90);
  assert.deepEqual(X.bimTbPlace(d, { w: 841, h: 594 }, null), { x: 0, y: 0, w: 841, h: 594 });
  const F = X.bimTbFit(d, { x: 0, y: 0, w: 840, h: 594 }); near(F[1].fs, 20); near(F[0].sw, 1);
  const R = X.bimTbTaken(d, { x: 0, y: 0, w: 420, h: 297 }); assert.equal(R.length, 2);
  const P = X.bimTfDesign(X.bimTfSpaces(read(), open)[0], read().layers), c = X.bimTbClear({ w: 420, h: 297, at: 'p', objs: P.objs }, 110, 21);
  assert.ok(c[0] + 110 < 410 && c[0] > 280 && c[1] + 21 < 247 && c[1] > 215, 'a revision table goes above the title: ' + c);
});
