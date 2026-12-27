/* V394 (docs/work-orders/v394/SPEC.md): views onto a sheet, the light look's inks, the toolbar's edge and the kept panel layouts. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];
const PG = { w: 420, h: 297 };

test('the views are listed by kind, and an empty kind is left out', () => {
  const G = E.bimVdGroups([{ id: 'l0', name: 'Ground' }], [['front', 'Front']], [{ id: 'a', name: 'Cut', flat: true }, { id: 'b', name: 'Corner' }]);
  assert.deepEqual(G.map((g) => [g.id, g.rows.map((r) => r.src)]), [['plan', ['plan:l0']], ['elev', ['elevation:front']], ['flat', ['view:a']], ['3d', ['view:b']]]);
  assert.deepEqual(E.bimVdGroups([], [], []), []);
  const V = [{ id: 'a', flat: true }, { id: 'b' }];
  assert.equal(E.bimVd3d('view:b', V), true); assert.equal(E.bimVd3d('view:a', V), false); assert.equal(E.bimVd3d('plan:b', V), false); assert.equal(E.bimVd3d(null, V), false);
});
test('a dropped view stands whole on the page wherever it is let go', () => {
  const s = E.bimVdSize(PG);
  for (const p of [[0, 0], [420, 297], [210, 150], [0, 297]]) { const b = E.bimVdAt(PG, p, s); assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= PG.w && b.y + b.h <= PG.h, JSON.stringify(b)); }
  const m = E.bimVdAt(PG, [210, 150], s); assert.ok(Math.abs(m.x + m.w / 2 - 210) < 0.1 && Math.abs(m.y + m.h / 2 - 150) < 0.1);
});
test('a pressed view takes a free place, and a full page still takes it', () => {
  const s = E.bimVdSize(PG), L = [], over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (let i = 0; i < 4; i++) { const b = E.bimVdFree(PG, s, L); assert.ok(!L.some((q) => over(q, b)), 'number ' + i); L.push(b); }
  const m = E.bimVdFree(PG, s, [{ x: 20, y: 10, w: 250, h: 270 }]); assert.ok(m.w < s.w && m.x > 270, 'a narrow strip takes a smaller one ' + JSON.stringify(m));
  const f = E.bimVdFree(PG, s, [{ x: 0, y: 0, w: 420, h: 297 }]); assert.ok(f.x >= 0 && f.x + f.w <= PG.w && f.y + f.h <= PG.h);
});
test('Update fits again only what nobody scaled, moved or locked', () => {
  const n = { den: 100, px: 1, py: 2 }, now = () => ({ den: 200, px: 3, py: 4 }); n.af = E.bimVdSig(n);
  assert.deepEqual(E.bimVdRefit(n, now), now());
  assert.equal(E.bimVdRefit({ ...n, den: 50 }, now), null); assert.equal(E.bimVdRefit({ ...n, px: 9 }, now), null); assert.equal(E.bimVdRefit({ ...n, lk: true }, now), null);
  assert.equal(E.bimVdRefit({ ...n, af: undefined }, now), null); assert.equal(E.bimVdRefit(n, () => ({ den: 100, px: 1, py: 2 })), null);
});
test('an update says what it did and names what is gone', () => {
  assert.match(E.bimVdSay({ n: 0, fit: 0, sheets: 0, gone: [] }), /No view is on a sheet yet/);
  assert.equal(E.bimVdSay({ n: 1, fit: 0, sheets: 1, gone: [] }), '1 view updated on 1 sheet');
  assert.match(E.bimVdSay({ n: 3, fit: 2, sheets: 2, gone: ['Cut on A101'] }), /^3 views updated on 2 sheets; 2 fitted again.*Not found any more: Cut on A101$/);
});
test('a pale line is darkened to read on the light ground; a dark one, and what is no colour, are left', () => {
  const lum = (h) => [1, 3, 5].reduce((s, i, k) => { const v = parseInt(h.substr(i, 2), 16) / 255; return s + (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][k]; }, 0);
  for (const c of ['#ffffff', '#ffd479', '#b8c0ca', '#5ec4b8', '#8f97a3']) assert.ok((lum('#eef0f2') + 0.05) / (lum(E.bimLkDark(c)) + 0.05) >= 3, c + ' ' + E.bimLkDark(c));
  for (const c of ['#202020', '#1f5fc4', 'red', '', undefined]) assert.equal(E.bimLkDark(c), c);
  assert.match(E.bimLkDark('rgba(255,255,255,0.5)'), /^rgba\(\d+,\d+,\d+,0\.5\)$/); assert.equal(E.bimLkDark('rgba(0,0,0,0.35)'), 'rgba(0,0,0,0.35)');
});
test('the toolbar takes the nearest edge, without flickering between two', () => {
  const r = { x: 100, y: 50, w: 1000, h: 600 };
  assert.equal(E.bimTbEdge(r, 110, 350, 'foot'), 'left'); assert.equal(E.bimTbEdge(r, 1090, 350, 'foot'), 'right'); assert.equal(E.bimTbEdge(r, 600, 60, 'left'), 'top'); assert.equal(E.bimTbEdge(r, 600, 640, 'top'), 'foot');
  const x = 100 + 1000 * 0.2, y = 50 + 600 * 0.22; assert.equal(E.bimTbEdge(r, x, y, 'top'), 'top'); assert.equal(E.bimTbEdge(r, x, y, 'left'), 'left');
  assert.equal(E.bimTbValid('nowhere'), 'foot'); assert.equal(E.bimTbValid('left'), 'left');
});
test('a kept layout is read safely, whatever is in the store', () => {
  assert.deepEqual(E.bimKlRead('not json'), []); assert.deepEqual(E.bimKlRead('{"a":1}'), []); assert.deepEqual(E.bimKlRead(null), []);
  const L = E.bimKlRead(JSON.stringify([{ n: ' A  b ', s: { mode: 'odd', tab: 'bimcraft', lw: 99999, bar: 'left', ui: { tabs: 'yes', nav: false } } }, { n: 'a B', s: {} }, { n: '', s: {} }, { n: 'c' }, null]));
  assert.equal(L.length, 1); assert.equal(L[0].n, 'A b');
  assert.deepEqual(L[0].s, { mode: 'clean', panel: true, tab: 'browser', lw: null, props: false, rw: null, bar: 'left', line: false, ui: { props: true, browser: true, nav: false, status: true, tabs: false } });
});
test('keeping under a name there already replaces it; no name and a full list are refused with words', () => {
  const s = E.bimKlState({}), t = E.bimKlState({ bar: 'top' }); let r = E.bimKlPut([], 'Review', s); assert.equal(r.L.length, 1); assert.equal(r.was, false);
  r = E.bimKlPut(r.L, 'review', t); assert.equal(r.L.length, 1); assert.equal(r.was, true); assert.equal(r.L[0].n, 'Review'); assert.equal(r.L[0].s.bar, 'top');
  assert.match(E.bimKlPut([], '  ', s).why, /name/); const F = Array.from({ length: 20 }, (_, i) => ({ n: 'n' + i, s })); assert.match(E.bimKlPut(F, 'more', s).why, /20 layouts/); assert.ok(E.bimKlPut(F, 'n3', t).was);
  assert.ok(E.bimKlSame({}, s)); assert.ok(!E.bimKlSame(t, s));
});
test('the screen keeps the toolbar\'s edge, and nothing else in its place', () => {
  assert.equal(E.bimCsRead('{"bar":"left"}').bar, 'left'); assert.equal(E.bimCsRead('{"bar":"foot"}').bar, undefined); assert.equal(E.bimCsRead('{"bar":7}').bar, undefined);
});
