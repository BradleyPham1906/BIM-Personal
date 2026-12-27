/* bim_phase402_rough_spots_check.mjs -- V402 (docs/work-orders/v402/SPEC.md): the five rough spots. A building among many follows the pointer; a project in feet is in
   feet throughout; the left list names the project's model once; the tools stay clear of the zoom buttons; the first message is plain.
     node tests/e2e/bim_phase402_rough_spots_check.mjs [part ...]      SHOTS=dir keeps the pictures. The parts run three at a time. */
import { w, toasts } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { box, sel, live, on, slide, drop, town, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; }, hint = (p) => p.evaluate(() => window.__a3dStatusHint());
const first = (p) => p.evaluate(() => { const e = document.querySelector('#a3d-storeys .a3d-st-h'); return e ? e.value || e.textContent : ''; }), press = async (p, id) => { const c = await on(p, id); await p.mouse.click(c[0], c[1]); await w(700); };
const props = (p) => p.evaluate(() => [...document.querySelectorAll('#a3d-propsbody .a3d-prow')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()));
part('crowd', async (p, ok, shot) => {
  const L = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) L.push([i * 27 + (j * 7) % 5, j * 24 + (i * 5) % 4, 14 + (i + j) % 3 * 2, 12 + (i * j) % 3, 12 + (i * 3 + j) % 4 * 3]);
  const ids = await town(p, L, { view: 'v:top', out: 3 }), id = ids[12], c = await on(p, id), b0 = await box(p, id); await sel(p, [id]); await w(150);
  await p.mouse.move(c[0], c[1]); await p.mouse.down(); const off = [];
  for (let k = 1; k <= 24; k++) {
    await p.mouse.move(c[0] + k * 3, c[1] + k * 1.7); await w(35); const g = await live(p), b = await box(p, id); if (!g) continue;
    off.push([b[0][0] - b0[0][0], b[2][0] - b0[2][0]]);
  }
  await shot('crowd'); ok(/Hold Shift to move it freely/.test(await hint(p)), 'the bottom line says what Shift does', await hint(p));
  const step = off.slice(1).map((q, i) => Math.hypot(q[0] - off[i][0], q[1] - off[i][1])), mean = step.reduce((s, x) => s + x, 0) / step.length, still = step.filter((x) => x < mean * .1).length;
  ok(still <= step.length * .25, 'it follows the pointer: few steps stand still', { still, of: step.length }); ok(Math.max(...step) < mean * 3.2, 'and no step jumps', { most: Math.max(...step), mean });
  await p.keyboard.down('Shift'); await p.mouse.move(c[0] + 74, c[1] + 42); await w(120); ok(/Moving freely/.test(await hint(p)), 'with Shift held it says so', await hint(p)); await p.keyboard.up('Shift'); await drop(p);
});
part('near', async (p, ok, shot) => {
  const [a, b] = await town(p, [[0, 0, 24, 14, 12], [40, 6, 20, 12, 12]], { view: 'v:top' }), A = await box(p, a), B = await box(p, b);
  const r = await slide(p, b, [0, A[2][0] - B[2][0] + .12]); await shot('near'); ok(Math.abs(r.box[2][0] - A[2][0]) < 1e-5, 'close up, a building is still brought exactly into line', [r.box[2][0], A[2][0]]); await drop(p);
});
part('feet', async (p, ok, shot) => {
  const u = await p.evaluate(() => window.__a3dUnits().key); ok(u === 'ft-in', 'a US browser starts in feet and inches', u);
  ok(/10'-0"/.test(await first(p)), 'its first storey is 10 feet', await first(p));
  await p.keyboard.press('Shift+F10'); await w(200); await p.locator('#a3d-objmenu button', { hasText: 'Draw a mass' }).click(); await w(600); await p.keyboard.press('Escape'); await w(200);
  const id = await p.evaluate(() => window.__a3dState().objs.find((o) => o.t === 'solid').id), b = await box(p, id), n = b[1][1] / 3.048; ok(Math.abs(n - Math.round(n)) < 1e-4, 'a mass is a whole number of 10-foot storeys', b[1][1]);
  const s0 = (await props(p)).length, T = await p.evaluate(() => { window.__a3dSelectFor([]); return new Promise((r) => setTimeout(() => r([...document.querySelectorAll('.a3d-int-tbl th')].map((e) => e.textContent)), 400)); }); ok(T.includes('Min ft\u00b2') && T.includes('Within ft'), 'the room targets are in square feet', [s0, T]);
  await press(p, id); const L = await props(p), t = L.join(' | '); await shot('feet');
  ok(/Volume \(ft\u00b3\)/.test(t) && /Mass \(lb\)/.test(t), 'volume and mass are in cubic feet and pounds', L.filter((x) => /Volume|Mass \(/.test(x)));
  ok(/0'-7 7\/8" outer walls/.test(t), 'the walls it makes are in inches', L.filter((x) => /outer walls/.test(x))); const m = L.filter((x) => /\((m|m\u00b2|m\u00b3|kg|kg\/m\u00b3)\)|\d m\b|\d mm\b/.test(x)); ok(!m.length, 'and no row is metric', m);
  const G = await p.evaluate(async () => { const b = document.querySelector('[data-a3dbgrp="schedules"]'); if (!document.querySelector('[data-a3dbsched="usage"]') && b) b.click(); await new Promise((r) => setTimeout(r, 300)); const l = document.querySelector('[data-a3dbsched="usage"]'); if (l) l.click(); await new Promise((r) => setTimeout(r, 500)); const c = (s) => [...document.querySelectorAll('#a3d-schedbody ' + s)].map((e) => e.textContent); return { th: c('th'), td: c('td') }; });
  const i = G.th.indexOf('GBA (ft\u00b2)'), gba = await p.evaluate(() => window.__a3dUsageSummary ? window.__a3dUsageSummary().total.GBA : null); await shot('schedule'); ok(i > 0 && !G.th.some((x) => /m\u00b2/.test(x)) && +G.td[i] > 1000 && (gba === null || Math.abs(+G.td[i] - gba * 10.7639) < 1), 'the areas schedule too, its heading and its numbers', [G, gba]);
});
part('metric', async (p, ok) => {
  ok(await p.evaluate(() => window.__a3dUnits().key === 'm') && /^3( m)?$/.test(await first(p)), 'elsewhere it starts in metres, 3 m to a storey', await first(p));
  const [id] = await town(p, [[0, 0, 20, 10, 9.3]]); await press(p, id); const t = (await props(p)).join(' | '); ok(/Volume \(m\u00b3\) 1860/.test(t) && /Mass \(kg\)/.test(t) && /200 mm outer walls/.test(t), 'and Properties is as it was', t.slice(0, 900));
}, { locale: 'en-GB' });
part('list', async (p, ok, shot) => {
  await p.evaluate(() => { const b = document.querySelector('.a3d-railbtn[data-tab="browser"]'); if (b && !document.querySelector('[data-a3dbvw]')) b.click(); }); await w(400);
  const R = () => p.evaluate(() => { const L = [...document.querySelectorAll('[data-a3dbvw]')]; return { own: L.filter((e) => e.dataset.a3dbvw === 'own').length, first: L[0] && L[0].innerText.trim(), all: L.map((e) => (e.dataset.a3dbws || '') + ':' + e.dataset.a3dbvw), ws: document.querySelectorAll('[data-a3dbgrp^="ws_"]').length }; });
  let r = await R(); await shot('list'); ok(r.own === 1 && /Project model/.test(r.first), 'Project model is named once, first', r); ok(r.ws === 6 && r.all.length === 16, 'every workspace and every other view is still there', r);
});
for (const [W, H] of [[1440, 900], [1280, 800], [1100, 760]]) part('tools' + W, async (p, ok, shot) => {
  const [id] = await town(p, [[0, 0, 24, 14, 12]]), at = () => p.evaluate(() => { const q = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }, a = q('#a3d-ctools'), z = q('.a3d-navbar'), c = q('#a3d-canvas'); return { a, z, c, over: a.l < z.r && z.l < a.r && a.t < z.b && z.t < a.b }; });
  let r = await at(); ok(!r.over && r.a.l >= r.c.l, 'the tools are clear of the zoom buttons', r); await sel(p, [id]); await w(700); r = await at(); await shot('tools' + W); ok(!r.over && r.a.l >= r.c.l, 'with Properties open too', r);
}, { viewport: { width: W, height: H } });
part('first', async (p, ok) => {
  await toasts(p); const t = await p.evaluate(async () => { const S = []; const o = new MutationObserver(() => document.querySelectorAll('[id*="toast"]').forEach((e) => S.push(e.textContent))); o.observe(document.body, { childList: true, subtree: true, characterData: true }); return [...document.querySelectorAll('[id*="toast"]')].map((e) => e.textContent).concat(S); });
  ok(t.some((x) => /saves by itself in this browser/.test(x)) && !t.some((x) => /database/.test(x)), 'the first message is plain', t);
});
await runParts(PARTS);
