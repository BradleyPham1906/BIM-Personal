// V423 (docs/work-orders/v423/SPEC.md): one story through several frames, and lines that go round what is in their way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine(), S = { p: [], c: [{ id: 'strong', nm: 'Strong', fw: 700 }] };
const pt = X.bimTsPt(), wide = (t, k) => t.length * k.fs * pt * 0.5, high = (k) => [0.9 * k.fs * pt, 0.25 * k.fs * pt];
const T = (s, o = {}) => ({ id: 'e1', t: 'text', s, fs: 10, lh: 1, fit: 'fixed', ...o });
const F = (o = {}) => ({ w: 40, h: 20, cols: 1, gut: 5, fit: 'fixed', obs: [], ...o });
const lay = (n, f) => X.bimFwLay(n, f, S, wide, high);
const words = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty';
const text = (f) => f.lines.map((l) => l.runs.map((r) => r.t).join('')).join(' ').replace(/\s+/g, ' ').trim();

test('one frame with nothing in its way is set as it was before', () => {
  for (const o of [{}, { al: 'justify' }, { al: 'right', ti: 5, sb: 4, sa: 6 }, { rr: [[4, 7, 'strong']] }, { cols: 2, gut: 5, w: 90 }]) {
    for (const fit of ['fixed', 'auto-h']) {
      const n = T(words + '\n' + words, { x: 0, y: 0, w: 60, h: 40, ...o, fit });
      const a = X.bimTsLay(n, S, wide, high), b = lay(n, [F({ w: n.w, h: n.h, cols: n.cols || 1, fit })]);
      const flat = (L) => L.map((l) => [l.runs.map((r) => r.t).join('').trimEnd(), l.x, l.y].map((v) => (typeof v === 'number' ? Math.round(v * 50) / 50 : v)));
      assert.deepEqual(flat(b.f[0].lines), flat(a.lines), JSON.stringify([o, fit])); assert.equal(b.over > 0, a.over > 0);
    }
  }
});
test('a story goes on in the next frame, whatever its width, and none of it is lost', () => {
  const R = lay(T(words), [F(), F({ w: 30, h: 5 }), F({ h: 200 })]);
  assert.equal(R.over, 0); assert.equal(R.f.map(text).join(' ').replace(/\s+/g, ' ').trim(), words);
  assert.equal(R.f[0].from, 0); assert.equal(R.f[1].from, R.f[0].to); assert.equal(R.f[2].to, words.length); R.f[0].lines.forEach((l) => assert.ok(l.y < 20));
  const Q = lay(T(words), [F(), F({ w: 30, h: 5 })]); assert.ok(Q.over > 0);
  const E = lay(T('one'), [F(), F()]); assert.equal(E.f[1].from, null); assert.equal(E.f[1].lines.length, 0);
  const Z = lay(T(words), [F({ h: 1 }), F({ h: 100 })]); assert.equal(Z.f[0].lines.length, 0); assert.equal(text(Z.f[1]), words);
});
test('text stands on both sides of a box, on one line, and never over it', () => {
  const o = { x: 40, y: 8, w: 20, h: 10, k: 'box', o: 2, s: 'both' }, R = lay(T(words + ' ' + words), [F({ w: 100, h: 90, obs: [o] })]);
  const by = {}; R.f[0].lines.forEach((l) => { (by[l.y.toFixed(3)] = by[l.y.toFixed(3)] || []).push(l); });
  assert.ok(Object.values(by).some((L) => L.length === 2)); assert.equal(text(R.f[0]), words + ' ' + words);
  R.f[0].lines.forEach((l) => { if (l.y > 6 && l.y - 3 < 20) assert.ok(l.x + l.w <= 38.01 || l.x >= 61.99, JSON.stringify([l.x, l.w, l.y])); });
  for (const [s, ok] of [['left', (l) => l.x + l.w <= 38.01], ['right', (l) => l.x >= 61.99]]) {
    const L = lay(T(words), [F({ w: 100, h: 90, obs: [{ ...o, s }] })]).f[0].lines.filter((l) => l.y > 7 && l.y < 19); assert.ok(L.length && L.every(ok), s);
  }
  assert.deepEqual(X.bimFwRoom([{ ...o, x: 60, s: 'large' }], 0, 100, 10, 12, 5), [[0, 58]]);
  assert.deepEqual(X.bimFwRoom([{ ...o, k: 'jump' }], 0, 100, 10, 12, 5), []);
  const J = lay(T(words), [F({ w: 100, h: 90, obs: [{ ...o, k: 'jump' }] })]).f[0].lines; assert.ok(J.every((l) => l.y < 6 || l.y > 20));
});
test('round a shape the room follows its outline', () => {
  const c = { x: 0, y: 0, w: 20, h: 20, k: 'shape', ell: true, o: 0, s: 'both' };
  assert.deepEqual(X.bimFwBand(c, 9, 11).map(Math.round), [0, 20]); const t = X.bimFwBand(c, 0, 2); assert.ok(t[0] > 3 && t[1] < 17); assert.equal(X.bimFwBand(c, 20, 25), null);
  const tri = { x: 0, y: 0, w: 20, h: 20, k: 'shape', o: 0, s: 'both', pts: [[10, 0], [20, 20], [0, 20]] };
  assert.deepEqual(X.bimFwBand(tri, 0, 10), [5, 15]); assert.deepEqual(X.bimFwBand(tri, 12, 20), [0, 20]);
});
test('columns that follow their words come out level round a box', () => {
  const R = lay(T(words + ' ' + words + ' ' + words), [F({ w: 100, cols: 2, fit: 'auto-h', obs: [{ x: 0, y: 5, w: 30, h: 10, k: 'box', o: 1, s: 'both' }] })]);
  assert.equal(R.over, 0); const l = R.f[0].lines.filter((q) => q.x < 50).pop().y, r = R.f[0].lines.filter((q) => q.x > 50).pop().y; assert.ok(Math.abs(l - r) < 8, l + ' ' + r);
});
test('chains: in the order of the set, one before each, no rings', () => {
  const t = (id, nx, o = {}) => ({ id, t: 'text', s: '', nx, ...o });
  const C = X.bimFwChains([{ id: 'board-c1', objs: [t('e1', 'e2'), t('e2', 'board-c2:e1'), t('e3', 'e2')] }, { id: 'board-c2', objs: [t('e1', 'board-c1:e1'), t('e5', 'e6'), t('e6', 'e5')] }]);
  assert.deepEqual(C.L.map((c) => c.map((q) => q.b.slice(-2) + q.n.id)), [['c1e1', 'c1e2', 'c2e1'], ['c2e5', 'c2e6']]); assert.equal(C.of['board-c1:e3'], undefined);
  assert.equal(X.bimFwChains([{ id: 'b', objs: [t('e1', 'e2', { bind: {} }), t('e2')] }]).L.length, 0);
});
test('two texts made one, and a part taken out, keep their styles', () => {
  const a = { s: 'One\nTwo', ps: 'body', rr: [[0, 3, 'strong']] }, b = { s: 'Three', ps: 'heading', rr: [[1, 3, 'strong']] }, J = X.bimFwJoin(a, b);
  assert.deepEqual(J, { s: 'One\nTwo\nThree', rr: [[0, 3, 'strong'], [9, 11, 'strong']], pp: ['', '', 'heading'] });
  assert.deepEqual(X.bimFwPart(J, 4, 13), { s: 'Two\nThree', rr: [[5, 7, 'strong']], pp: ['', 'heading'] });
});
test('what is kept of a link and a wrap', () => {
  const V = X.bimBobValid([{ id: 'e1', t: 'text', s: 'a', x: 0, y: 0, w: 9, h: 9, fit: 'auto-h', nx: 'board-c2:e4', iw: true }, { id: 'e2', t: 'text', s: 'a', nx: 'x' }, { id: 'e3', t: 'rect', tw: { k: 'box', o: -3 }, x: 0, y: 0, w: 9, h: 9 }, { id: 'e4', t: 'line', tw: { k: 'box' } }, { id: 'e5', t: 'text', s: '{{date}}', bind: { k: 'tok' }, nx: 'e1' }], []);
  assert.equal(V[0].nx, 'board-c2:e4'); assert.equal(V[0].fit, 'fixed'); assert.equal(V[0].iw, true); assert.equal(V[1].nx, undefined); assert.deepEqual(V[2].tw, { k: 'box', o: 0, s: 'both' }); assert.equal(V[3].tw, undefined); assert.equal(V[4].nx, undefined);
});
