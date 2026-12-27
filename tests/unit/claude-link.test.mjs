/* V398: what Claude sends is checked before anything is shown, a rectangle finds its place, and the cards are plain text (js/engine/ai/claude-link.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine(), plain = (o) => JSON.parse(JSON.stringify(o)), FT = 0.3048;
const lim = (o = {}) => ({ units: 'ft', source: 'City code 25-2-492, 2026', limits: [{ what: 'height', value: 35, where: 'p. 16', quote: 'MAXIMUM HEIGHT 35 FEET', ...o }] });
const read = (a) => plain(E.bimClReadLimits(a, E.BIM_ZN_FIELDS)), esc = E.bimEsc;

test('limits: feet and metres arrive as metres, with their source', () => {
  const r = read(lim());
  assert.equal(r.rows.length, 1); assert.equal(r.rows[0].k, 'maxH'); assert.ok(Math.abs(r.rows[0].v - 35 * FT) < 1e-9); assert.equal(r.rows[0].where, 'p. 16');
  assert.equal(read({ ...lim(), units: 'm' }).rows[0].v, 35);
  const all = read({ units: 'ft', source: 'x', limits: Object.keys(E.BIM_CL_LIMITS).map((what) => ({ what, value: 2, where: 'p', quote: 'q' })) });
  assert.deepEqual(all.rows.map((q) => q.k).sort(), ['cover', 'far', 'front', 'homes', 'maxH', 'maxStoreys', 'rear', 'side']);
});
test('limits: what cannot be right is refused with a reason', () => {
  for (const a of [{ ...lim(), units: 'yards' }, { ...lim(), source: ' ' }, { ...lim(), limits: [] }, { ...lim(), limits: 'x' }, lim({ what: 'constructor' }), lim({ what: '__proto__' }), lim({ what: 'maxH' }), lim({ value: '35' }), lim({ value: NaN }), lim({ value: -5 }),
    lim({ value: 0 }), lim({ value: 1e6 }), lim({ quote: '' }), lim({ where: undefined }), lim({ what: 'storeys', value: 2.5 }), lim({ what: 'coverage_percent', value: 140 }), { ...lim(), limits: [...lim().limits, ...lim().limits] }, null, undefined])
    assert.ok(read(a).error, JSON.stringify(a));
  assert.equal(read(lim({ what: 'front_setback', value: 0 })).rows[0].v, 0);   /* no setback is a rule too */
});
test('texts are one clipped line, and never markup in a card', () => {
  assert.equal(E.bimClText('a\n\u202eb\u200b  c', 20), 'a b c'); assert.equal(E.bimClText('x'.repeat(30), 10).length, 10); assert.equal(E.bimClText(null, 5), '');
  const r = E.bimClReadLimits(lim({ quote: '<img src=x onerror=alert(1)>', condition: '<b>corner</b> lots', check: true }), E.BIM_ZN_FIELDS); r.kind = 'limits'; r.title = '<i>t'; r.noPlace = '<script>';
  const h = E.bimClAskHtml(r, () => ({ now: '', next: '<u>35' }), esc);
  assert.ok(!/<img|<script|<i>t|<u>|<b>corner/.test(h)); assert.match(h, /Only if: &lt;b&gt;corner/); assert.match(h, /not sure of this one/); assert.match(h, /Not set now/);
});
test('a mass: whole storeys, both sides or neither', () => {
  const m = (a) => plain(E.bimClReadMass(a, 200));
  assert.deepEqual(m({ units: 'm', storeys: 4 }), { n: 4, w: 0, d: 0, use: '', name: '' });
  assert.ok(Math.abs(m({ units: 'ft', storeys: 4, width: 60, depth: 90 }).d - 90 * FT) < 1e-9);
  for (const a of [{ storeys: 4 }, { units: 'm', storeys: 0 }, { units: 'm', storeys: 201 }, { units: 'm', storeys: 2.5 }, { units: 'm', storeys: '4' }, { units: 'm', storeys: 4, width: 10 }, { units: 'm', storeys: 4, width: -3, depth: 5 }, { units: 'm', storeys: 4, width: 1e9, depth: 5 }]) assert.ok(m(a).error, JSON.stringify(a));
});
test('the use by its name, whatever its case', () => {
  const L = [{ id: 'use-res', name: 'Residential' }, { id: 'use-off', name: 'Office' }];
  assert.equal(E.bimClUse('office', L).id, 'use-off'); assert.equal(E.bimClUse('use-res', L).id, 'use-res'); assert.equal(E.bimClUse('Hotel', L), null);
});
const area = (R) => Math.abs(R.reduce((s, a, i) => { const b = R[(i + 1) % R.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
test('a rectangle in a lot: in the middle, in line with a turned front, and never outside', () => {
  const sq = [[0, 0], [30, 0], [30, 40], [0, 40]], f = plain(E.bimClFit(sq, [0, 1], 10, 20, null));
  assert.ok(Math.abs(area(f.ring) - 200) < 1e-6); const mid = [0, 1].map((k) => f.ring.reduce((s, p) => s + p[k], 0) / 4); assert.ok(Math.hypot(mid[0] - 15, mid[1] - 20) < 1e-6);
  assert.ok(E.bimClFit(sq, [0, 1], 30, 40, null).ring, 'the whole of it'); assert.equal(E.bimClFit(sq, [0, 1], 31, 10, null).why, 'big'); assert.equal(E.bimClFit(sq, [0, 1], 40, 30, null).why, 'big');
  const c = Math.cos(0.5), s = Math.sin(0.5), T = sq.map(([x, y]) => [x * c - y * s, x * s + y * c]), g = plain(E.bimClFit(T, [-s, c], 28, 38, null));
  assert.ok(g.ring); const e = [g.ring[1][0] - g.ring[0][0], g.ring[1][1] - g.ring[0][1]]; assert.ok(Math.abs(e[0] * -s + e[1] * c) < 1e-9, 'its front along the lot\'s'); assert.ok(Math.abs(Math.hypot(...e) - 28) < 1e-9);
});
test('a rectangle in an L keeps out of the corner that is not there', () => {
  const L = [[0, 0], [40, 0], [40, 15], [15, 15], [15, 40], [0, 40]];
  assert.equal(E.bimClFit(L, [0, 1], 20, 20, null).why, 'big'); const f = plain(E.bimClFit(L, [0, 1], 30, 12, null)); assert.ok(f.ring.every((p) => p[1] <= 15 + 1e-6));
  /* a notch thinner than the rectangle, none of whose corners need be inside it, still blocks */
  const N = [[0, 0], [40, 0], [40, 20], [21, 20], [21, -0.001 + 5], [19, 5], [19, 20], [0, 20]]; assert.equal(E.bimClFit(N, [0, 1], 30, 10, null).why, 'big');
});
test('beside what stands there, or a word that it is full', () => {
  const sq = [[0, 0], [30, 0], [30, 30], [0, 30]], hit = (P) => P.some((p) => p[0] < 18);
  const f = plain(E.bimClFit(sq, [0, 1], 10, 10, hit)); assert.ok(f.ring.every((p) => p[0] >= 18)); assert.equal(E.bimClFit(sq, [0, 1], 20, 10, hit).why, 'full');
});
test('past the limits is said, at them is not', () => {
  const t = (v) => v + ' m', o = (n) => plain(E.bimClOver(n, { heightMax: 12, storeysMax: 4, gfaMax: 1000, coverMax: 250 }, t, t));
  assert.deepEqual(o({ height: 12, storeys: 4, gfa: 1000, cover: 250 }), []); assert.equal(o({ height: 15, storeys: 5, gfa: 1250, cover: 251 }).length, 4);
  assert.deepEqual(plain(E.bimClOver({ height: 99, storeys: 9, gfa: 9e9, cover: 9e9 }, {}, t, t)), []);
});
test('the source names the old one while a number of it is still in use', () => {
  assert.equal(E.bimClSource('Old', 'New', true), 'New; the rest: Old'); assert.equal(E.bimClSource('Old', 'New', false), 'New'); assert.equal(E.bimClSource('New', 'New', true), 'New'); assert.ok(E.bimClSource('o'.repeat(200), 'New', true).length <= 200);
});
test('the line to copy, and a code no one can guess', () => {
  const c = E.bimClCode(new Uint8Array(20).map((_, i) => i * 13)); assert.match(c, /^[A-Z2-7]{20}$/);
  assert.equal(E.bimClLine(c, 'https://a.github.io'), 'node "$HOME/Downloads/bim-claude-link-1.mjs" setup ' + c + ' https://a.github.io'); assert.match(E.bimClLine(c, 'null'), / file$/);
});
test('the card says what is so in each state', () => {
  const h = (o) => E.bimClCardHtml({ st: 'off', line: 'L', ...o }, esc);
  assert.match(h({}), /Save the helper[\s\S]*Connect/); assert.ok(!/Save the helper/.test(h({ known: true }))); assert.match(h({ known: true, open: true }), /Save the helper/); assert.match(h({ st: 'wait' }), /Looking for Claude/); assert.match(h({ st: 'on' }), /Disconnect/);
  assert.ok(!/data-cl="on"/.test(h({ phone: true }))); assert.match(h({ phone: true }), /on a computer/);
});
test('the helper the app saves is the one that is tested', async () => {
  const fs = await import('node:fs'); assert.equal(E.BIM_CL_HELPER, fs.readFileSync(new URL('../../src/helper/bim-claude-link.mjs', import.meta.url), 'utf8')); assert.match(E.BIM_CL_HELPER, new RegExp("VERSION = '" + E.BIM_CL_V + "'"));
});
