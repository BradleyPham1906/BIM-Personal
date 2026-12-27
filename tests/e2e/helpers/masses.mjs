/* masses.mjs -- what the browser checks of dragging share (V379, V380): made-up masses, a point that is on one, a slide to an exact place, and the parts of a check run. */
import { open, w } from '../../../docs/research/experiments/giraffe-snaptrude/common.mjs';
/* V410: the panel stands beside the drawing since V407, 320 px of it: a page whose drawing is as wide as before, for a check that drags far: runParts(PARTS, { viewport: WIDE }) */
export const WIDE = { width: 1760, height: 900 };
export const solids = (p) => p.evaluate(() => window.__a3dState().objs.filter((o) => o.t === 'solid').map((o) => o.id));
export const verts = (p, id) => p.evaluate((i) => { const o = window.__a3dObjSnapshot(i), q = o.pos || [0, 0, 0]; return o.mesh.v.map((v) => v.map((x, k) => x + q[k])); }, id);
export const box = async (p, id) => { const V = await verts(p, id); return [0, 1, 2].map((k) => [Math.min(...V.map((q) => q[k])), Math.max(...V.map((q) => q[k]))]); };
export const sel = (p, a) => p.evaluate((x) => { window.__a3dSelectFor(x); }, a), live = (p) => p.evaluate(() => window.__a3dGizmoDrag()), same = (a, b) => Math.abs(a - b) < 1e-5;
/* where a point of the model is on the page */
export const ws = (p, v) => p.evaluate((x) => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(), s = window.__a3dWorldToScreen(x); return [q.x + s[0], q.y + s[1]]; }, v);
/* masses, all made from one the menu draws: each [x, z, width, depth, height, turned by degrees] by its middle on the ground. The ids, in order */
export async function town(p, L, { view = 'v:iso', out = 0 } = {}) {
  await p.keyboard.press('Shift+F10'); await w(200); await p.locator('#a3d-objmenu button', { hasText: 'Draw a mass' }).click(); await w(500); await p.keyboard.press('Escape'); await w(250);
  const ids = [(await solids(p))[0]];   /* copied in twos, fours, eights */
  while (ids.length < L.length) ids.push(...await p.evaluate((A) => { const was = window.__a3dState().objs.map((o) => o.id); window.__a3dSelectFor(A); window.__a3dRunAct('m:dup'); return window.__a3dState().objs.map((o) => o.id).filter((x) => !was.includes(x)); }, ids.slice(0, L.length - ids.length)));
  await p.evaluate(({ ids, L }) => ids.forEach((id, i) => {
    const [x, z, wd, dp, h, deg = 0] = L[i], o = window.__a3dObjSnapshot(id), m = o.mesh, c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), R = [0, 1, 2].map((k) => [Math.min(...m.v.map((q) => q[k])), Math.max(...m.v.map((q) => q[k]))]);
    m.v = m.v.map((q) => { const a = ((q[0] - R[0][0]) / (R[0][1] - R[0][0]) - .5) * wd, b = ((q[2] - R[2][0]) / (R[2][1] - R[2][0]) - .5) * dp; return [a * c - b * s, (q[1] - R[1][0]) / (R[1][1] - R[1][0]) * h, a * s + b * c]; });
    window.__a3dTestObjSet(id, 'mesh', m); window.__a3dTestObjSet(id, 'pos', [x, 0, z]);
  }), { ids, L });
  await sel(p, []); await p.evaluate((v) => { const c = document.querySelector('#a3d-path [aria-expanded="true"]'); if (c) c.click(); window.__a3dCommandRun('act:' + v); }, view); await w(500); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(800);
  for (let i = 0; i < out; i++) { await p.locator('button[aria-label="Zoom Out"]').first().click(); await w(80); } await w(400);
  return ids;
}
/* a point of the drawing that is on this one: the middle of its roof, else the nearest to the middle of what shows of it */
export async function on(p, id) {
  const V = await verts(p, id), top = Math.max(...V.map((v) => v[1])), R = V.filter((v) => v[1] > top - 1e-6), m = await ws(p, [0, 1, 2].map((k) => R.reduce((s, v) => s + v[k], 0) / R.length));
  return p.evaluate(({ id, m }) => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(), hit = (x, y) => { const e = document.elementFromPoint(x, y); if (!e || e.id !== 'a3d-canvas') return false; const o = window.__a3dPickAt(x - q.x, y - q.y); return !!o && (o.id || o) === id; }, L = []; if (hit(m[0], m[1])) return [m[0], m[1]];
    for (let j = 0; j < 60; j++) for (let i = 0; i < 80; i++) { const x = q.x + q.width * (i + .5) / 80, y = q.y + q.height * (j + .5) / 60; if (hit(x, y)) L.push([x, y]); }
    const mx = L.reduce((s, g) => s + g[0], 0) / L.length, my = L.reduce((s, g) => s + g[1], 0) / L.length; return L.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0]; }, { id, m });
}
/* presses it and slides it, Shift held so that nothing pulls, until it stands [dx, dz] metres from where it stood; then lets Shift go. The pointer is
   left down. free: where it stood before the pull */
export async function slide(p, id, d, { at = null, ctrl = false } = {}) {
  const q0 = at || await on(p, id), v0 = (await verts(p, id))[0], g0 = [v0[0], v0[1], v0[2]]; let q = q0.slice();
  await sel(p, [id]); await w(120); await p.mouse.move(q[0], q[1]); if (ctrl) await p.keyboard.down('Control'); await p.mouse.down(); await p.mouse.move(q[0] + 6, q[1] + 4, { steps: 2 }); q = [q[0] + 6, q[1] + 4]; await p.keyboard.down('Shift');
  let now = null, id2 = id;
  for (let i = 0; i < 25; i++) {
    await p.mouse.move(q[0], q[1], { steps: 2 }); await w(30); const g = await live(p); if (g && g.copies) id2 = g.copies[0]; now = (await verts(p, id2))[0].map((x, k) => x - g0[k]);
    const e = [d[0] - now[0], d[1] - now[2]]; if (Math.hypot(...e) < 0.004) break;
    const s = await ws(p, [g0[0] + now[0], g0[1], g0[2] + now[2]]), t = await ws(p, [g0[0] + d[0], g0[1], g0[2] + d[1]]); q = [q[0] + t[0] - s[0], q[1] + t[1] - s[1]];
  }
  const free = await live(p); await p.keyboard.up('Shift'); await p.mouse.move(q[0] + .01, q[1]); await w(120);
  return { q, id: id2, free, was: now, g: await live(p), box: await box(p, id2) };
}
export const drop = async (p) => { await p.mouse.up(); await w(250); };
/* a check's parts: {name: {f, ctx the browser's settings}}. Run three at a time, or only those named on the command line; a part named speed runs alone, last */
export async function runParts(PARTS, all0 = {}) {
  const pick = process.argv.slice(2), names = Object.keys(PARTS).filter((n) => !pick.length || pick.includes(n)); let bad = 0, all = 0;
  const run = async (n) => {
    const { page, errs, shot, close } = await open({ ...all0, ...PARTS[n].ctx }), out = [], ok = (v, t, x) => { all++; if (!v) bad++; out.push((v ? '  ok   ' : '  FAIL ') + t + (v || x === undefined ? '' : '  ' + JSON.stringify(x))); };
    try { await PARTS[n].f(page, ok, shot); } catch (e) { ok(false, 'ran to the end', String(e).slice(0, 300)); }
    ok(!errs.length, 'no page errors', errs); await close(); console.log(n + '\n' + out.join('\n'));
  };
  const quiet = names.filter((n) => n === 'speed'), rest = names.filter((n) => n !== 'speed');
  await Promise.all([0, 1, 2].map(async () => { while (rest.length) await run(rest.shift()); })); for (const n of quiet) await run(n);
  console.log((all - bad) + ' of ' + all + ' pass'); process.exit(bad ? 1 : 0);
}
