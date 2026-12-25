/* e02: what a plain left drag does when it starts on a selected mass, over a 9 x 7 grid of points on the canvas; only points where the app says the mass is under the pointer, or where a handle is, count. Each drag is 40 px right and 12 px up, then undone.
   The effect is read from the mass's own geometry: moved flat, lifted, turned upright, tipped, resized. node e02-drag.mjs iso|plan [zoom-out steps] */
import { open, w } from './common.mjs';
const view = process.argv[2] || 'iso', out = +(process.argv[3] || 0); const { page, shot, close } = await open();
await page.click('#a3d-path [data-pa="mass"]'); await w(300); await page.locator('#a3d-pacard button', { hasText: 'Draw a mass' }).click(); await w(600); await page.keyboard.press('Escape'); await w(300);
const id = await page.evaluate(() => window.__a3dState().objs.find((o) => o.t === 'solid').id);
if (view === 'iso') { await page.evaluate(() => window.__a3dCommandRun('act:v:iso')); await w(700); }
for (let i = 0; i < out; i++) { await page.locator('button[aria-label="Zoom Out"]').first().click(); await w(80); } await w(400);
await shot('e02-' + view + '-out' + out);
const V = () => page.evaluate((i) => { const o = window.__a3dObjSnapshot(i); if (!o) return null; const p = o.pos || [0, 0, 0], r = o.rot || [0, 0, 0]; return { pos: p, rot: JSON.stringify(o.rot || o.q || 0), v: o.mesh ? o.mesh.v : JSON.stringify(o.prm), key: JSON.stringify([o.pos, o.rot, o.q, o.scl, o.mesh && o.mesh.v, o.prm, o.m]) }; }, id);
const B = (v) => { const q = [0, 1, 2].map((k) => v.map((p) => p[k])); return q.map((a) => [Math.min(...a), Math.max(...a)]); };
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function kind(a, b) {
  if (!b) return 'gone'; if (a.key === b.key) return 'nothing'; if (!Array.isArray(a.v) || a.rot !== b.rot) return 'changed (parameters)';
  const A = a.v.map((p) => p.map((x, k) => x + a.pos[k])), C = b.v.map((p) => p.map((x, k) => x + b.pos[k])); if (A.length !== C.length) return 'reshaped';
  const d = A.map((p, i) => C[i].map((x, k) => x - p[k])), same = d.every((q) => len(q, d[0]) < 1e-3), rigid = A.every((p, i) => Math.abs(len(p, A[0]) - len(C[i], C[0])) < 1e-3);
  if (same) return Math.abs(d[0][1]) > 1e-3 ? 'lifted off its level' : 'moved flat'; if (!rigid) return 'resized';
  const ya = A.map((p) => p[1]), yb = C.map((p) => p[1]); return ya.every((y, i) => Math.abs((y - ya[0]) - (yb[i] - yb[0])) < 1e-3) ? 'turned upright' : 'TIPPED OVER';
}
const r = await page.evaluate(() => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; }), T = {}, L = []; let off = 0, first = '';
const hint = () => page.evaluate(() => { const e = [...document.querySelectorAll('#a3d-prompt,.a3d-prompt,[class*="prompt"]')].find((x) => x.getClientRects().length && x.innerText.trim()); return e ? e.innerText.trim() : ''; });
for (let i = 0; i < 13; i++) for (let j = 0; j < 11; j++) {
  const x = r.x + r.w * (i + .5) / 13, y = r.y + r.h * (j + .5) / 11;
  if (!(await page.evaluate(([a, b, q]) => { window.__a3dSelectFor([q]); const e = document.elementFromPoint(a, b); return !!e && e.id === 'a3d-canvas'; }, [x, y, id]))) { off++; continue; }
  await page.mouse.move(x - 2, y); await page.mouse.move(x, y); await w(30); const h = await page.evaluate(([a, b]) => { const g = window.__a3dGizmoHover(); if (g.key) return 'handle: ' + (g.name || g.key); const p = window.__a3dPickAt(a, b); return p ? 'building' : ''; }, [x - r.x, y - r.y]); globalThis.__h = globalThis.__h || {}; globalThis.__h[h.slice(0, 30)] = (globalThis.__h[h.slice(0, 30)] || 0) + 1; if (!h) { off++; continue; } const on = h; const a = await V(); await page.mouse.down(); for (let k = 1; k <= 4; k++) await page.mouse.move(x + 10 * k, y - 3 * k); await page.mouse.up(); await w(40);
  const b = await V(), k = kind(a, b); T[k] = (T[k] || 0) + 1; L.push([Math.round(x), Math.round(y), on + ' > ' + k]); if (k !== 'nothing' && await page.evaluate(() => window.__a3dUndoDepth()) > 1) { await page.keyboard.press('Control+z'); await w(60); const c = await V(); if (!c || c.key !== a.key) { T['undo did not restore'] = (T['undo did not restore'] || 0) + 1; } }
}
console.log('prompts', JSON.stringify(globalThis.__h)); console.log(view, 'zoomed out', out, '| points', L.length, '| not on the building or a handle', off, '|', JSON.stringify(T)); console.log(L.filter((x) => x[2] !== 'building > moved flat').map((x) => x.join(' ')).join('; ')); await close();
