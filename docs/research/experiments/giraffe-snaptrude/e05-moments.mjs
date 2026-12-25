/* e05: the small moments seen in Giraffe's and Snaptrude's own screen recordings, tried in our app. node e05-moments.mjs moments | tilt
   moments: what hovering, selecting, dragging, typing, copying and a right click do to one mass. tilt: three steps out in 3D, for each point where a handle answers, whether the building was under it too, and how far a 40 px drag tilts the mass. */
import { open, w } from './common.mjs';
const mode = process.argv[2] || 'moments'; const { page, errs, shot, close } = await open();
await page.click('#a3d-path [data-pa="mass"]'); await w(300); await page.locator('#a3d-pacard button', { hasText: 'Draw a mass' }).click(); await w(600); await page.keyboard.press('Escape'); await w(300);
const id = await page.evaluate(() => window.__a3dState().objs.find((o) => o.t === 'solid').id);
await page.evaluate(() => window.__a3dCommandRun('act:v:iso')); await w(700);
for (let i = 0; i < 3; i++) { await page.locator('button[aria-label="Zoom Out"]').first().click(); await w(80); } await w(900);
const r = await page.evaluate(() => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; });
const solids = () => page.evaluate(() => window.__a3dState().objs.filter((o) => o.t === 'solid').length);
const verts = () => page.evaluate((i) => { const o = window.__a3dObjSnapshot(i), p = o.pos || [0, 0, 0]; return o.mesh.v.map((q) => q.map((x, k) => x + p[k])); }, id);
const sel = (a) => page.evaluate((x) => window.__a3dSelectFor(x), a);
const grid = []; for (let j = 0; j < 23; j++) for (let i = 0; i < 33; i++) grid.push([r.x + r.w * (.3 + .4 * i / 33), r.y + r.h * (.2 + .6 * j / 23)]);
const under = (p) => page.evaluate(([a, b]) => { const e = document.elementFromPoint(a[0], a[1]); if (!e || e.id !== 'a3d-canvas') return null; return !!window.__a3dPickAt(a[0] - b.x, a[1] - b.y); }, [p, r]);
const clip = { x: r.x, y: r.y + 40, width: Math.min(760, r.w - 340), height: r.h - 140 };
if (mode === 'moments') {
  await sel([]); await w(300); const on = []; for (const p of grid) if (await under(p)) on.push(p); const P = on[Math.floor(on.length / 2)]; console.log('points on the building', on.length);
  await page.mouse.move(r.x + 40, r.y + r.h - 60); await w(400); const a = await page.screenshot({ clip }); await page.mouse.move(P[0] - 3, P[1]); await page.mouse.move(P[0], P[1]); await w(500); const b = await page.screenshot({ clip });
  console.log('hover over an unselected mass changes the picture:', !a.equals(b)); await shot('e05-hover');
  await page.mouse.click(P[0], P[1]); await w(500); await shot('e05-selected'); console.log('one click selects:', await page.evaluate(() => { const s = window.__a3dState(); return JSON.stringify(s.sel || s.selIds || s.selected || null); }));
  const free = async () => { await sel([id]); for (const p of grid) { if (!(await under(p))) continue; await page.mouse.move(p[0], p[1]); if (!(await page.evaluate(() => window.__a3dGizmoHover().key))) return p; } return null; };
  const drag4 = async (q) => { await page.mouse.move(q[0], q[1]); await page.mouse.down(); for (let k = 1; k <= 4; k++) await page.mouse.move(q[0] + 12 * k, q[1]); await w(120); };
  let q = await free(); console.log('a point of the building with no handle:', JSON.stringify(q && q.map(Math.round)));
  if (q) {
    for (const typed of ['10', "10'", "10',0"]) { q = await free(); const v0 = await verts(); await drag4(q); await page.keyboard.type(typed); await w(120); await shot('e05-typing'); await page.keyboard.press('Enter'); await w(150); const v1 = await verts(); await page.mouse.up(); await w(150); const v2 = await verts(), mv = (v) => JSON.stringify(v[0].map((x, k) => +(x - v0[0][k]).toFixed(3)));
      console.log('drag, then ' + typed + ' and Enter: moved, in metres', mv(v1), '| after the button is let go', mv(v2)); await page.keyboard.press('Control+z'); await w(200); }
    for (const mod of ['Control', 'Alt']) { q = await free(); const n = await solids(), v = JSON.stringify(await verts()); await page.keyboard.down(mod); await drag4(q); await page.mouse.up(); await page.keyboard.up(mod); await w(250); console.log(mod + ' + drag on the building: copies', (await solids()) - n, '| the mass itself moved', v !== JSON.stringify(await verts())); if ((await solids()) > n) { await page.keyboard.press('Control+z'); await w(200); } }
    q = await free();
    await sel([id]); const seen = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length).length); await page.mouse.click(q[0], q[1], { button: 'right' }); await w(400); await shot('e05-right');
    console.log('right click on the mass:', await page.evaluate(() => { const m = [...document.querySelectorAll('[role="menu"],[class*="menu"],[class*="ctx"]')].filter((e) => e.getClientRects().length && e.innerText && getComputedStyle(e).position !== 'static' && e.getBoundingClientRect().top > 150); return m.length ? m.map((e) => e.innerText.replace(/\n+/g, ' | ').slice(0, 300)).join(' // ') : 'no menu'; }), '| elements', seen, await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length).length));
  }
} else {
  const T = { both: 0, handleOnly: 0, bodyOnly: 0 }, tilt = [];
  const pts = []; for (let j = 0; j < 15; j++) for (let i = 0; i < 19; i++) pts.push([r.x + r.w * (.3 + .4 * i / 19), r.y + r.h * (.2 + .6 * j / 15)]);
  for (const p of pts) { await sel([id]); const u = await under(p); if (u === null) continue; await page.mouse.move(p[0] - 2, p[1]); await page.mouse.move(p[0], p[1]); const g = await page.evaluate(() => { const h = window.__a3dGizmoHover(); return h.key ? (h.name || h.key) : ''; }); if (!g && !u) continue; T[g && u ? 'both' : g ? 'handleOnly' : 'bodyOnly']++;
    if (!(g && u)) continue; const a = await verts(); await page.mouse.down(); for (let k = 1; k <= 4; k++) await page.mouse.move(p[0] + 10 * k, p[1] - 3 * k); await page.mouse.up(); const b = await verts();
    const n = (v) => { const e = v.map((q, i) => [i, Math.hypot(q[0] - v[0][0], q[2] - v[0][2]), Math.abs(q[1] - v[0][1])]).find((q) => q[0] && q[1] < 1e-6 && q[2] > 1e-6); return e ? e[0] : -1; }, t = n(a); if (t > 0) { const d = b[t].map((x, k) => x - b[0][k]), L = Math.hypot(...d); tilt.push([g, +(Math.acos(Math.min(1, Math.abs(d[1]) / L)) * 180 / Math.PI).toFixed(1)]); }
    if (JSON.stringify(a) !== JSON.stringify(b) && await page.evaluate(() => window.__a3dUndoDepth()) > 1) { await page.keyboard.press('Control+z'); await w(40); } }
  console.log('points on the building', T.both + T.bodyOnly, '| of them a handle answers instead', T.both, '| handle beside the building', T.handleOnly); const big = tilt.filter((x) => x[1] > 1); console.log('drags started on the building where a handle answered', tilt.length, '| tilted more than 1 degree', big.length, '| degrees', big.map((x) => x[1]).sort((a, b) => a - b).join(' ')); console.log([...new Set(big.map((x) => x[0]))].join(', '));
}
console.log('errors', errs.length, errs.join(' | ')); await close();
