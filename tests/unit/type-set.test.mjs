// V418: a text's settings, its styles and its lines (src/js/engine/sheets/type-set.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const PT = 0.352778, S = () => E.bimTsFirst();
/* every letter is as wide as it is high; 0.8 above the line, 0.2 below */
const wide = (t, k) => t.length * k.fs * PT, high = (k) => [0.8 * k.fs * PT, 0.2 * k.fs * PT];
/* measured in letters: a letter of 10 points is one wide and one high */
const U = 10 * PT, lay = (n, st = S(), s) => {
  n = { t: 'text', x: 0, y: 0, w: 100, h: 50, fit: 'auto-h', fs: 10, lh: 1, ...n };
  for (const k of ['w', 'h', 'gut', 'ti']) if (n[k] !== undefined) n[k] *= U;
  const r = E.bimTsLay(n, st, wide, high, s);
  r.w /= U; r.h /= U; r.lines.forEach((l) => { l.x /= U; l.y /= U; l.w /= U; l.ws /= U; l.runs.forEach((q) => { q.x /= U; }); });
  return r;
};
const words = (r) => r.lines.map((l) => l.runs.map((q) => q.t).join(''));
const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) < e, a + ' is not ' + b);
const one = (o) => E.bimBobValid([{ id: 'e1', t: 'text', x: 1, y: 2, w: 80, h: 10, s: 'Words', ...o }], [])[0];

test('V418 an old text opens as it was, and is drawn as it was', () => {
  const n = one({ fs: 12, fw: 700, al: 'center', col: '#112233', fit: 'auto-h' });
  assert.deepEqual([n.fs, n.fw, n.al, n.col, n.fit, 'ps' in n, 'lh' in n], [12, 700, 'center', '#112233', 'auto-h', false, false]);
  assert.equal(E.bimTsIs(n), false);
  const d = one({}); assert.deepEqual([d.fs, d.fw, d.al, d.col], [14, 400, 'left', '#0b0b0b']);
});
test('V418 a styled text keeps only what is its own', () => {
  const n = one({ ps: 'heading', fs: 20 });
  assert.equal(n.fw, undefined); assert.equal(E.bimTsIs(n), true); assert.deepEqual(E.bimTsOwn(n), ['fs']);
  const k = E.bimTsOf(n, 0, S()); assert.equal(k.fs, 20); assert.equal(k.fw, 700); assert.equal(k.al, 'left');
});
test('V418 a file cannot put markup in a font, a style or a run', () => {
  const n = one({ ff: 'x";}</style>', ps: 'A b', it: 'yes', cols: 99, rr: [[0, 3, 'strong'], [2, 4, 'strong'], [3, 900, 'emphasis'], [1, 1, 'x'], 'no'], pp: ['heading', 'title'] });
  assert.deepEqual([n.ff, n.ps, n.it, n.cols], [undefined, undefined, undefined, 6]); assert.deepEqual(n.rr, [[0, 3, 'strong'], [3, 5, 'emphasis']]); assert.deepEqual(n.pp, ['heading']);
  assert.equal(E.bimTsFont("O'Neil"), null); assert.equal(E.bimTsFont('  Source  Sans 3 '), 'Source Sans 3'); assert.equal(E.bimTsStack('Source Sans 3'), "'Source Sans 3',Inter,system-ui,sans-serif");
});
test('V418 the styles are kept with the set', () => {
  assert.equal('styles' in E.bimPresValid({ boards: [], order: [] }), false);
  const p = E.bimPresValid({ boards: [], order: [], styles: { p: [{ id: 'title', nm: ' Big  one ', fs: 9999, sa: 3 }, { id: 'title', nm: 'Twice' }, { id: '<b>' }], c: [{ id: 'strong', nm: '', fw: 700, sa: 9 }] } });
  assert.deepEqual(p.styles, { p: [{ id: 'title', nm: 'Big one', fs: 400, sa: 3 }], c: [{ id: 'strong', nm: 'Style', fw: 700 }] });
});
test('V418 lines break at spaces, after dashes, and in a word too long for a line', () => {
  assert.deepEqual(words(lay({ s: 'aaa bbb ccc', w: 7 })), ['aaa bbb', 'ccc']);
  assert.deepEqual(words(lay({ s: 'well-known fact', w: 6 })), ['well-', 'known', 'fact']);
  assert.deepEqual(words(lay({ s: 'to abcdefghij', w: 4 })), ['to', 'abcd', 'efgh', 'ij']);
  assert.deepEqual(words(lay({ s: 'a\n\nb', w: 9 })), ['a', '', 'b']); near(lay({ s: 'a\n\nb' }).h, 3);
  assert.deepEqual(words(lay({ s: 'one line however long', w: 3, fit: 'auto-w' })), ['one line however long']);
  assert.equal(lay({ s: '' }).lines.length, 1);
});
test('V418 a line stands by its align; justified, all but the last fill the width', () => {
  near(lay({ s: 'ab', w: 10, al: 'right' }).lines[0].x, 8); near(lay({ s: 'ab', w: 10, al: 'center' }).lines[0].x, 4);
  const r = lay({ s: 'aa bb cc dd', w: 9, al: 'justify' }); near(r.lines[0].w, 9); near(r.lines[0].ws, 0.5); near(r.lines[1].ws, 0); assert.deepEqual(words(r), ['aa bb cc', 'dd']);
  near(lay({ s: 'aaaa bb', w: 6, ti: 2 }).lines[0].x, 2); near(lay({ s: 'aaaa bb', w: 6, ti: 2 }).lines[1].x, 0);
});
test('V418 space before and after stands between paragraphs, not at the top', () => {
  const r = lay({ s: 'a\nb', sb: 20, sa: 30 }); near(r.lines[0].y, 0.8); near(r.lines[1].y, 6.8); near(r.h, 7);
});
test('V418 columns: level in a frame that grows, filled in turn in one that does not, and what is over is counted', () => {
  let r = lay({ s: 'a\nb\nc\nd\ne', w: 21, cols: 2, gut: 1 }); near(r.h, 3, 0.02); near(r.lines[3].x, 11); near(r.lines[3].y, 0.8); assert.equal(r.over, 0);
  r = lay({ s: 'a\nb\nc\nd\ne', w: 21, h: 2, fit: 'fixed', cols: 2, gut: 1 }); assert.equal(r.lines.length, 4); assert.equal(r.over, 1); near(r.h, 2);
  assert.equal(lay({ s: 'a\nb', h: 0.5, fit: 'fixed' }).lines.length, 1);   // the first line is always shown
});
test('V418 a paragraph has its own style, words have theirs', () => {
  const r = lay({ s: 'Head\nsome bold word', pp: ['heading'], rr: [[10, 14, 'strong']] });
  assert.equal(r.lines[0].runs[0].k.fs, 16); assert.deepEqual(r.lines[1].runs.map((q) => [q.t, q.k.fw]), [['some ', 400], ['bold', 700], [' word', 400]]);
  near(r.lines[1].runs[1].x, 5); assert.equal(lay({ s: 'abc', up: true }).lines[0].runs[0].t, 'ABC');
  assert.deepEqual(words(lay({ s: '{{x}} long', rr: [[0, 3, 'strong']] }, S(), 'Live')), ['Live']);
});
test('V418 words typed do not slide a style off what it was on', () => {
  const n = { s: 'a bold word', rr: [[2, 6, 'strong']] }, at = (s) => { const r = E.bimTsEdit(n, s); return r.rr && r.rr.map((q) => s.slice(q[0], q[1])).join('|'); };
  assert.equal(at('now a bold word'), 'bold'); assert.equal(at('a bold word now'), 'bold'); assert.equal(at('a very bold word'), 'bold');
  assert.equal(at('a boXld word'), 'boXld'); assert.equal(at('a new word'), 'new'); assert.equal(at('a  word'), null); assert.equal(at('a bold'), 'bold');
  const p = { s: 'T\nx\ny', pp: ['title', '', 'caption'] };
  assert.deepEqual(E.bimTsEdit(p, 'T\nx\nnew\ny').pp, ['title', '', '', 'caption']); assert.deepEqual(E.bimTsEdit(p, 'Top\nx\ny').pp, ['title', '', 'caption']); assert.deepEqual(E.bimTsEdit(p, 'T\ny').pp, ['title', 'caption']);
});
test('V418 a character style is put on words and taken off', () => {
  assert.deepEqual(E.bimTsMark(null, 2, 5, 'strong'), [[2, 5, 'strong']]); assert.deepEqual(E.bimTsMark([[0, 9, 'strong']], 2, 5, ''), [[0, 2, 'strong'], [5, 9, 'strong']]);
  assert.deepEqual(E.bimTsMark([[0, 4, 'strong']], 4, 6, 'strong'), [[0, 6, 'strong']]); assert.equal(E.bimTsMark([[2, 5, 'strong']], 0, 9, ''), null);
});
test('V418 a paragraph style: all of a text, or some paragraphs', () => {
  const n = { s: 'a\nb\nc', fs: 9 }; assert.deepEqual(E.bimTsParas(n.s, 2, 4), [1, 2]);
  const o = E.bimTsGive(n, 'body'); assert.equal(o.ps, 'body'); assert.equal(o.fs, null); assert.equal(o.pp, null); assert.deepEqual(E.bimTsGive(n, 'title', 1, 1), { pp: ['', 'title', ''] });
});
test('V418 a style deleted leaves the text looking as it did', () => {
  const n = one({ ps: 'heading', col: '#ff0000', s: 'Hi you', rr: [[0, 2, 'strong']] }), st = S(), was = E.bimTsOf(n, 0, st), c = E.bimTsLose(n, 'p', 'heading', st);
  st.p = st.p.filter((q) => q.id !== 'heading'); assert.equal(c.ps, undefined); assert.deepEqual(E.bimTsOf(E.bimBobValid([c], [])[0], 0, st), was); assert.equal(E.bimTsLose(n, 'c', 'strong', st).rr, undefined);
  assert.equal(E.bimTsLose(n, 'p', 'title', st), n);
});
