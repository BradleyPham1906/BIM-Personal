/* V424: a PDF's pages on the sheets: the record, the pages typed, the words and where they are, two versions compared, a sheet's SVG as the marks of a PDF
   page, the search, the page's own size, and the markups as issues. docs/work-orders/v424/SPEC.md. */
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const H = 'd0123456789abcdef';
const plain = (o) => JSON.parse(JSON.stringify(o));
const X = { font: (s, t) => [{ res: 'L1', hex: 'AA', em: t.length * 0.5, t }], wide: (s, t) => t.length * 0.5, pic: () => ({ res: 'I0', w: 20, h: 10 }), page: () => ({ res: 'Q0', w: 200, h: 100 }) };
const draw = (svg, w = 100, h = 50, x = X) => E.bimPdDraw(E.bimPdTree(svg), w, h, x);
const K = 72 / 25.4;

test('a page on a sheet: what its record keeps, and what is not one', () => {
  const b = E.bimBobOne({ id: 'e1', t: 'pdf', x: 0, y: 0, w: 100, h: 50, src: H, p: 3, fn: ' Site  plan.pdf ', cv: true, was: { src: H, p: 2, fn: 'old.pdf' }, dx: 1.5, layer: 'L' }, {});
  assert.deepEqual([b.t, b.src, b.p, b.fn, b.cv, b.dx, plain(b.was)], ['pdf', H, 3, 'Site plan.pdf', true, 1.5, { src: H, p: 2, fn: 'old.pdf' }]);
  assert.equal(E.bimBobOne({ id: 'e1', t: 'pdf', x: 0, y: 0, w: 100, h: 50, src: '"><img', p: 1 }, {}), null);
  assert.equal(E.bimBobOne({ id: 'e1', t: 'pdf', x: 0, y: 0, w: 100, h: 50, src: H, p: 0 }, {}), null);
  assert.equal(E.bimBobOne({ id: 'e1', t: 'pdf', x: 0, y: 0, w: 100, h: 50, src: H, p: 1, cv: true }, {}).cv, undefined, 'nothing to compare with');
});
test('which pages: typed as people type them', () => {
  const p = (s, n) => { const r = E.bimPdfPages(s, n); return r && plain(r); };
  assert.deepEqual(p('1-3, 7', 9), [1, 2, 3, 7]);
  assert.deepEqual(p('5-', 7), [5, 6, 7]);
  assert.deepEqual(p('2;2;1', 7), [2, 1]);
  for (const bad of ['', '0', '8', '3-1', 'all', '1-20']) assert.equal(p(bad, 7), null, bad);
});
test('a file is a PDF by its first bytes, and named by all of them', () => {
  const u = new TextEncoder().encode('%PDF-1.7 and the rest');
  assert.equal(E.bimPdfIs(u), true);
  assert.equal(E.bimPdfIs(new TextEncoder().encode('PK zip file here')), false);
  assert.ok(E.bimPdfHashIs(E.bimPdfHash(u)));
  assert.notEqual(E.bimPdfHash(u), E.bimPdfHash(u.slice(0, 20)));
});
test('a page size of its own: any size a PDF has, turned as it is', () => {
  assert.deepEqual(plain(E.bimPgCustom(610, 914.4)), { key: 'mm-610x914.4', o: 'p' });
  assert.deepEqual(plain(E.bimPgDims('mm-610x914.4', 'l')), { w: 914.4, h: 610 });
  assert.equal(E.bimPgSize('mm-9999x1'), null);
  assert.equal(E.bimPgSize('mm-900x100'), null, 'the short side is first');
  assert.match(E.bimPgLabel('mm-100x200', 'p'), /portrait \(100 x 200 mm\)/);
  assert.deepEqual(plain(E.bimPgValid({ key: 'mm-100x200', o: 'p' })), { key: 'mm-100x200', o: 'p' });
});
test('where a PDF says its words are, and what a scan is read as', () => {
  const w = E.bimPwItem({ str: 'PLAN', width: 40 }, [10, 0, 0, -10, 100, 200], 1, 400, 400);
  assert.equal(w[0], 'PLAN');
  assert.ok(Math.abs(w[1] - 0.25) < 1e-6 && Math.abs(w[2] - 192 / 400) < 1e-6 && Math.abs(w[3] - 0.1) < 1e-6 && Math.abs(w[4] - 0.0255) < 1e-6);
  const up = E.bimPwItem({ str: 'UP', width: 40 }, [0, -10, -10, 0, 100, 200], 1, 400, 400);
  assert.ok(up[4] > up[3], 'words read upwards stand in a tall box');
  const B = [{ paragraphs: [{ lines: [{ words: [{ text: 'STAIR', confidence: 90, bbox: { x0: 10, y0: 20, x1: 60, y1: 30 } }, { text: '|', confidence: 4, bbox: { x0: 0, y0: 0, x1: 1, y1: 9 } }] }] }] }];
  assert.deepEqual(plain(E.bimPwBlocks(B, 100, 100)), [['STAIR', 0.1, 0.2, 0.5, 0.1]]);
});
test('two versions: the same stays grey, the old is red, the new is blue', () => {
  const k = [0, 0, 0, 255], w = [255, 255, 255, 255], out = new Uint8ClampedArray(16);
  const c = E.bimCvMix(Uint8ClampedArray.from([...k, ...k, ...w, ...w]), Uint8ClampedArray.from([...k, ...w, ...k, ...w]), out);
  assert.deepEqual(plain(c), { gone: 1, added: 1, same: 1 });
  assert.ok(out[0] === out[1] && out[0] < 140);
  assert.ok(out[4] > 180 && out[5] < 60, 'red');
  assert.ok(out[10] > 180 && out[8] < 60, 'blue');
  assert.deepEqual([...out.slice(12)], [255, 255, 255, 255]);
});
test('a sheet as a PDF page: points, y up, lines as lines', () => {
  const d = draw('<svg viewBox="0 0 100 50"><line x1="0" y1="0" x2="100" y2="50" stroke="#ff0000" stroke-width="1"/><rect x="0" y="40" width="10" height="10" fill="#00ff00"/></svg>');
  assert.ok(d.ops.includes(`0 ${(50 * K).toFixed(3)} m`), d.ops);
  assert.ok(/1 0 0 RG/.test(d.ops) && /0 1 0 rg/.test(d.ops) && /2\.835 w/.test(d.ops));
  assert.ok(/\bf Q/.test(d.ops) && /\bS Q/.test(d.ops));
});
test('the parts of a path: relative, short, smooth and round ones', () => {
  assert.deepEqual(plain(E.bimPdPath('M10 10l5 0 5 5h-5V0z')), [['M', 10, 10], ['L', 15, 10], ['L', 20, 15], ['L', 15, 15], ['L', 15, 0], ['Z']]);
  assert.deepEqual(plain(E.bimPdPath('M0 0C1 1 2 1 3 0S5-1 6 0')[2]), ['C', 4, -1, 5, -1, 6, 0]);
  const a = E.bimPdPath('M0 0A10 10 0 0 1 20 0');
  assert.equal(a.length, 3);
  const e = a[2];
  assert.ok(Math.abs(e[5] - 20) < 1e-9 && Math.abs(e[6]) < 1e-9);
  assert.ok(Math.abs(a[1][5] - 10) < 1e-9 && Math.abs(a[1][6] + 10) < 1e-9, 'over the top');
  assert.equal(E.bimPdPath('M0 0L').length, 1, 'a broken end is left off');
});
test('views in their frames: a nested drawing, its clip, its hatch once, a group seen through', () => {
  const d = draw('<svg viewBox="0 0 100 50"><defs><clipPath id="c"><rect x="0" y="0" width="50" height="50"/></clipPath><pattern id="p" patternUnits="userSpaceOnUse" width="4" height="4"><line x1="0" y1="0" x2="4" y2="4" stroke="#000"/></pattern></defs>' +
    '<g clip-path="url(#c)"><svg x="10" y="10" width="20" height="20" viewBox="0 0 10 10"><rect x="0" y="0" width="10" height="10" fill="url(#p)"/><rect x="1" y="1" width="2" height="2" fill="url(#p)"/></svg></g><g style="opacity:0.5;mix-blend-mode:multiply"><rect x="0" y="0" width="5" height="5"/></g></svg>');
  assert.equal((d.ops.match(/\bW n/g) || []).length, 2);
  assert.equal(d.res.tiles.length, 1);
  assert.ok(Math.abs(d.res.tiles[0].m[0] - 2 * K) < 1e-6, 'as large as its view is on the paper');
  assert.equal(d.res.forms.length, 1);
  assert.ok(Object.values(d.res.gs).some((g) => g.ca === 0.5 && g.BM === 'Multiply'));
});
test('words: as wide as on the screen, found where they stand, and a markup apart', () => {
  const d = draw('<svg viewBox="0 0 100 50"><text x="50" y="20" font-size="4" text-anchor="middle" fill="#000000">North stair</text><g data-mk="e9"><rect x="1" y="1" width="8" height="8" fill="none" stroke="#f00"/></g></svg>');
  assert.equal(d.words.length, 1);
  assert.equal(d.words[0].s, 'North stair');
  assert.ok(Math.abs(d.words[0].x - 39) < 1e-6 && Math.abs(d.words[0].w - 22) < 1e-6);
  assert.equal((d.ops.match(/ Tj/g) || []).length, 2, 'word by word');
  assert.equal(d.marks.length, 1);
  assert.equal(d.marks[0].id, 'e9');
  assert.ok(!/1 0 0 RG/.test(d.ops));
});
test('a page of a PDF goes in as itself, in its shape; a picture as a square of one', () => {
  const d = draw('<svg viewBox="0 0 100 50"><image data-pdfpage="x/1" href="" x="0" y="0" width="50" height="50"/></svg>');
  const m = /([-\d. ]+) cm \/Q0 Do/.exec(d.ops)[1].trim().split(' ').map(Number);
  assert.ok(Math.abs(m[0] - 0.25 * K) < 1e-4 && Math.abs(m[3] - 0.25 * K) < 1e-4, 'one measure both ways');
  assert.ok(Math.abs(m[5] - 12.5 * K) < 1e-3, 'in the middle');
  assert.equal(draw('<svg viewBox="0 0 9 9"><image href="data:image/png;base64,AA==" x="0" y="0" width="9" height="9"/></svg>').ops.includes('/I0 Do'), true);
});
test('a word found: across two pieces, with where it stands', () => {
  const W = [{ s: 'FIRE ST', x: 0, y: 0, w: 70, h: 10 }, { s: 'AIR 2', x: 70, y: 0, w: 50, h: 10 }, { s: 'fire door', x: 0, y: 20, w: 90, h: 10 }];
  const h = plain(E.bimPfHits(W, 'fire stair'));
  assert.equal(h.length, 1);
  assert.deepEqual(h[0].b.map((b) => b.map((v) => Math.round(v * 100) / 100)), [[0, 0, 70, 10], [70, 0, 30, 10]]);
  assert.equal(E.bimPfHits(W, 'FIRE').length, 2);
  assert.equal(E.bimPfHits(W, '  ').length, 0);
});
test('markups as issues: one topic each, the same one every time, its answers with it', () => {
  const L = [{ B: { id: 'board-c1', num: 'A-101', name: 'Plan', kind: 'custom' }, n: { id: 'e4', t: 'mk', k: 'cloud', s: 'Move <this> door', st: 'done', by: 'Ann', at: '2026-12-01T10:00:00Z', rp: [{ by: 'Lee', at: '2026-12-02T10:00:00Z', s: 'Moved' }] } }];
  const f = E.bimMbFiles(L, 'House');
  assert.deepEqual(f.map((x) => x.name.replace(/^[0-9a-f-]{36}/, 'ID')), ['bcf.version', 'project.bcfp', 'ID/markup.bcf']);
  assert.ok(f[2].text.includes('Move &lt;this&gt; door') && f[2].text.includes('A-101') && f[2].text.includes('<Comment>Moved</Comment>'));
  assert.equal(E.bimMbFiles(L, 'House')[2].name, f[2].name);
  assert.doesNotThrow(() => E.frXmlParse(f[2].text));
});
test('every file a PDF is made with is in runtime/, whichever version of an app is there', () => {
  for (const f of E.bimPmFiles()) assert.ok(existsSync(new URL('../../runtime/' + f, import.meta.url)), f);
});
test('V426: what reads a scan is in runtime/tesseract, in a folder of its own', () => {
  const src = readFileSync(new URL('../../src/js/engine/sheets/pdf-words.js', import.meta.url), 'utf8'), L = [...src.matchAll(/at\('([^']+)'\)/g)].map((m) => m[1]);
  assert.equal(L.length, 4); assert.ok(src.includes("+'tesseract/'+f"));
  for (const f of L) assert.ok(existsSync(new URL('../../runtime/tesseract/' + f, import.meta.url)), f);
});
test('V430: words with paper round them are filled after the paper, not outlined again', () => {
  const o = draw('<svg viewBox="0 0 100 50"><text x="10" y="10" fill="#1e48c8" stroke="#ffffff" stroke-width="0.9" paint-order="stroke">Hall</text></svg>').ops, t = [...o.matchAll(/BT( \d Tr)?/g)].map((m) => m[1]);
  assert.deepEqual(t, [' 1 Tr', ' 0 Tr'], o);
});
