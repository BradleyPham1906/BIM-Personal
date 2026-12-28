/* bim_phase376_pointer_check.mjs -- V376 (docs/work-orders/v376/SPEC.md): simple handles, and the drawing's answers at the pointer. Made from the comparison's e05.
     node tests/e2e/bim_phase376_pointer_check.mjs [part ...]      SHOTS=dir keeps the pictures. The parts run three at a time. */
import { open, w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const st = (p) => p.evaluate(() => window.__a3dPointer());
const solids = (p) => p.evaluate(() => window.__a3dState().objs.filter((o) => o.t === 'solid'));
const verts = (p, id) => p.evaluate((i) => { const o = window.__a3dObjSnapshot(i), q = o.pos || [0, 0, 0]; return o.mesh.v.map((v) => v.map((x, k) => x + q[k])); }, id);
const sel = (p, a) => p.evaluate((x) => { window.__a3dSelectFor(x); window.__a3dPaint && window.__a3dPaint(); }, a);
const undo = async (p) => { await p.keyboard.press('Control+z'); await w(150); };
const near = (a, b, e = 0.002) => Math.abs(a - b) <= e;
/* one mass, three steps out: {id, r the drawing's box, on(q) is the building under a page point, free a point well inside it} */
async function mass(p, { view = 'v:iso', out = 3 } = {}) {
  await p.keyboard.press('Shift+F10'); await w(200); await p.locator('#a3d-objmenu button', { hasText: 'Draw a mass' }).click(); await w(600); await p.keyboard.press('Escape'); await w(300);
  const id = (await solids(p))[0].id;
  await p.evaluate((v) => window.__a3dCommandRun('act:' + v), view); await w(700);
  for (let i = 0; i < out; i++) { await p.locator('button[aria-label="Zoom Out"]').first().click(); await w(80); } await w(700);
  return { id, ...(await look(p)) };
}
async function look(p) {
  const r = await p.evaluate(() => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; });
  /* the points of a grid where the drawing is not covered, and what is under each */
  const G = await p.evaluate((q) => { const L = []; for (let j = 0; j < 60; j++) for (let i = 0; i < 80; i++) { const x = q.x + q.w * (i + .5) / 80, y = q.y + q.h * (j + .5) / 60, e = document.elementFromPoint(x, y); if (e && e.id === 'a3d-canvas') { const o = window.__a3dPickAt(x - q.x, y - q.y); L.push([x, y, o ? o.id || o : null]); } } return L; }, r);
  const on = G.filter((g) => g[2]), mx = on.reduce((s, g) => s + g[0], 0) / on.length, my = on.reduce((s, g) => s + g[1], 0) / on.length;
  const at = on.slice().sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0], off = G.filter((g) => !g[2]).sort((a, b) => Math.hypot(b[0] - mx, b[1] - my) - Math.hypot(a[0] - mx, a[1] - my))[0];
  return { r, on, at, off };
}
const drag = async (p, a, dx, dy, n = 6) => { await p.mouse.move(a[0], a[1]); await p.mouse.down(); for (let k = 1; k <= n; k++) await p.mouse.move(a[0] + dx * k / n, a[1] + dy * k / n); await w(80); };
const rows = (p) => p.evaluate(() => [...document.querySelectorAll('#a3d-objmenu [data-om]')].map((b) => ({ t: b.querySelector('span').innerText, off: b.getAttribute('aria-disabled') === 'true', why: (b.querySelector('small') || {}).innerText || '', h: b.getBoundingClientRect().height })));
const menuAt = async (p, q) => { await p.mouse.move(q[0], q[1]); await p.mouse.down({ button: 'right' }); await p.mouse.up({ button: 'right' }); await w(200); return rows(p); };
const choose = async (p, t) => { await p.locator('#a3d-objmenu button', { hasText: t }).first().click(); await w(350); };

/* A: every point of the building answers as the building, and no drag tilts it */
for (const [name, view, out] of [['grid-3d', 'v:iso', 3], ['grid-plan', 'v:top', 3], ['grid-close', 'v:iso', 0]]) part(name, async (p, ok, shot) => {
  const m = await mass(p, { view, out }); await sel(p, [m.id]); await w(500);   /* Properties opens over the drawing's right side: a point under it is the panel's, not the building's */
  const free = await p.evaluate((L) => L.map((q) => (document.elementFromPoint(q[0], q[1]) || {}).id === 'a3d-canvas'), m.on), on = m.on.filter((_, i) => free[i]), pts = on.filter((_, i) => i % Math.ceil(on.length / 45) === 0), hy = (v) => v.map((q) => +(q[1] - v[0][1]).toFixed(4)).join();
  let handle = 0, tilt = 0, still = 0; const stuck = [];
  const far = name === 'grid-close' ? 45 : 12;   /* V417: close up, a slide of less than half a grid square rightly stays on its square */
  for (const q of pts) {
    await sel(p, [m.id]); await p.mouse.move(q[0] - 2, q[1]); await p.mouse.move(q[0], q[1]);
    const key = await p.evaluate(() => window.__a3dGizmoHover().key || ''); if (/^side/.test(key)) continue;   /* V393: the arrow of a side stands on that side, and moves that side alone */
    if (key) handle++;
    const a = await verts(p, m.id); await p.mouse.down(); for (let k = 1; k <= 3; k++) await p.mouse.move(q[0] + far * k, q[1] - far / 3 * k); await p.mouse.up(); const b = await verts(p, m.id);
    if (hy(a) !== hy(b) || !near(a[0][1], b[0][1])) tilt++; if (near(a[0][0], b[0][0]) && near(a[0][2], b[0][2])) { still++; stuck.push([Math.round(q[0]), Math.round(q[1]), await p.evaluate(() => [...document.querySelectorAll('[class*="toast"],[id*="toast"]')].map((e) => e.textContent).join())]); } else await p.keyboard.press('Control+z');
  }
  await shot(name); ok(pts.length >= 30, 'enough points of the building tried', pts.length); ok(handle === 0, 'no handle answers on the building, but the arrow of a side', handle); ok(tilt === 0, 'no drag tilts or lifts it', tilt); ok(still === 0, 'and each one slides it', stuck);
});
part('knob', async (p, ok, shot) => {
  const m = await mass(p); await sel(p, [m.id]); await w(200); let k = (await st(p)).knob; ok(!!k, 'there is a knob', k); if (!k) return; const at = [m.r.x + k[0], m.r.y + k[1]];
  ok(!(await p.evaluate((q) => window.__a3dPickAt(q[0], q[1]), k)), 'and it is not on the building'); await p.mouse.move(at[0], at[1]); await w(100); ok((await p.evaluate(() => window.__a3dGizmoHover().name)) === 'TURN KNOB', 'it says what it is', await p.evaluate(() => window.__a3dGizmoHover())); await shot('knob');
  const ang = (v) => Math.atan2(v[1][2] - v[0][2], v[1][0] - v[0][0]) * 180 / Math.PI, a = await verts(p, m.id), d0 = await p.evaluate(() => window.__a3dUndoDepth());
  await drag(p, at, 70, -30); await shot('knob-turning'); await p.mouse.up(); await w(150); const b = await verts(p, m.id), t = ang(b) - ang(a); ok(Math.abs(t) > 1 && near(t / 5, Math.round(t / 5), 0.001), 'it turns by 5 degrees', t); ok(near(a[0][1], b[0][1]), 'level'); ok(await p.evaluate(() => window.__a3dUndoDepth()) === d0 + 1, 'one undo step');
  await undo(p); await p.keyboard.down('Shift'); await drag(p, at, 70, -30); await p.mouse.up(); await p.keyboard.up('Shift'); const f = ang(await verts(p, m.id)) - ang(a); ok(Math.abs(f) > 1 && !near(f / 5, Math.round(f / 5), 0.001), 'freely with Shift', f); await undo(p);
  await sel(p, [m.id]); await drag(p, at, 40, -10); await p.keyboard.type('30'); await p.keyboard.press('Enter'); await p.mouse.up(); await w(150); const y = Math.abs(ang(await verts(p, m.id)) - ang(a)); ok(near(y, 30, 0.01) || near(y, 330, 0.01), 'a typed angle', y); await undo(p);
  await sel(p, [m.id]); await p.mouse.click(at[0], at[1]); await w(500); ok(await p.evaluate(() => !!document.getElementById('a3d-valbox')), 'a click asks for the angle'); await p.keyboard.press('Escape');
});
part('sets', async (p, ok, shot) => {
  const m = await mass(p); await sel(p, [m.id]); ok((await st(p)).set === 'simple', 'simple first'); await menuAt(p, m.at); await choose(p, 'All handles'); await w(200); await shot('full'); ok((await st(p)).set === 'full' && !(await st(p)).knob, 'the full set, one press away');
  const g = await p.evaluate(() => { const q = window.__a3dGizmo(); return q ? [q.ox, q.oy] : null; }); await p.mouse.move(m.r.x + g[0], m.r.y + g[1]); await w(100); ok((await p.evaluate(() => window.__a3dGizmoHover().key)) === 'centre', 'its handles answer as before');
  await p.reload(); await p.waitForFunction(() => window.__a3dPointer && window.__a3dMass); await w(800); ok((await st(p)).set === 'full', 'kept in this browser'); await p.evaluate(() => window.__a3dHandles('simple')); ok((await st(p)).set === 'simple', 'and back');
});
part('light', async (p, ok, shot) => {
  const m = await mass(p); await sel(p, []); await p.mouse.move(m.off[0], m.off[1]); await w(200); ok(!(await st(p)).lit, 'nothing lit over the ground');
  await p.mouse.move(m.at[0] - 3, m.at[1]); await p.mouse.move(m.at[0], m.at[1]); await w(300); await shot('light'); ok((await st(p)).lit === m.id, 'the mass under the pointer is lit');
  const s = await p.evaluate(() => [...document.querySelectorAll('[id*="hint"],[class*="hint"]')].map((e) => e.textContent).find((t) => /storey/.test(t)) || ''); ok(/\d+ storeys?/.test(s) && /click to select/.test(s), 'the status bar names it and its storeys', s);
  await p.mouse.move(5, 5); await w(200); ok(!(await st(p)).lit, 'and out when the pointer leaves'); await p.mouse.click(m.at[0], m.at[1]); await w(200); ok((await p.evaluate(() => window.__a3dState().sel)) === m.id, 'one click selects');
});
part('lengths', async (p, ok, shot) => {
  const m = await mass(p, { out: 1 }); await sel(p, [m.id]); await w(300); await shot('lengths'); let L = (await st(p)).labels, S = L.filter((q) => !q.area); const v = await verts(p, m.id), xs = v.map((q) => q[0]), zs = v.map((q) => q[2]), wd = Math.max(...xs) - Math.min(...xs), dp = Math.max(...zs) - Math.min(...zs);
  ok(S.length === 2, 'two sides face the viewer, two lengths', L.map((q) => q.t)); ok(L.filter((q) => q.area).length === 1 && /floor/.test(L.find((q) => q.area).t), 'the floor area on top');
  const ft = (t) => { const x = /(?:(\d[\d,]*)')?\s*-?\s*(?:(\d+)(?:[ -](\d+)\/(\d+))?(?:\s*"))?/.exec(t); return ((+(x[1] || '0').replace(/,/g, '')) + ((+(x[2] || 0)) + (x[3] ? x[3] / x[4] : 0)) / 12) * 0.3048; };
  ok(S.every((q) => near(ft(q.t), wd, 0.03) || near(ft(q.t), dp, 0.03)), 'and they are right', [S.map((q) => q.t), wd, dp]);
  const n0 = (await st(p)).labels.length; await menuAt(p, [m.at[0], m.at[1]]); await choose(p, 'Push a face'); await drag(p, m.at, 40, 30); await shot('pushing'); ok((await st(p)).labels.length >= Math.min(n0, 2), 'they stay while a face is pushed', (await st(p)).labels); await p.mouse.up(); await undo(p); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await sel(p, [m.id]);
  await drag(p, m.at, 60, 0); ok(!(await st(p)).labels.length, 'hidden while it moves'); await p.mouse.up(); await undo(p); await sel(p, [m.id]); await p.evaluate(() => window.__a3dCommandRun('act:v:top')); await w(700); await shot('lengths-plan'); ok((await st(p)).labels.filter((q) => !q.area).length === 4, 'in plan, all four');
  await p.evaluate(() => window.__a3dCommandRun('act:v:lengths')); await w(150); ok(!(await st(p)).labels.length, 'the switch in View hides them'); await p.evaluate(() => window.__a3dCommandRun('act:v:lengths')); await w(150); ok((await st(p)).labels.length > 0, 'and shows them');
});
part('typed', async (p, ok, shot) => {
  const m = await mass(p, { view: 'v:top' }), v0 = await verts(p, m.id); for (const [t, x] of [["10'", 3.048], ['10', 0.254], ["10',0", 3.048]]) {
    await sel(p, [m.id]); await drag(p, m.at, 60, 0); if (t === "10'") { await shot('dragging'); ok(!/SNAP/.test((await p.evaluate(() => window.__a3dGizmoDrag())).readout), 'the read-out', (await p.evaluate(() => window.__a3dGizmoDrag())).readout); }
    await p.keyboard.type(t); await p.keyboard.press('Enter'); await w(100); await p.mouse.up(); await w(150); const v = await verts(p, m.id), d = Math.hypot(v[0][0] - v0[0][0], v[0][2] - v0[0][2]); ok(near(d, x), 'dragged, then ' + t + ': that far', [d, x]); ok(v[0][0] > v0[0][0] && near(v[0][2], v0[0][2], 0.02), 'the way it was going', [v[0][0] - v0[0][0], v[0][2] - v0[0][2]]); await undo(p);
    ok(JSON.stringify(await verts(p, m.id)) === JSON.stringify(v0), 'one undo puts it back');
  }
});
part('copy', async (p, ok, shot) => {
  const m = await mass(p), v0 = JSON.stringify(await verts(p, m.id)); await sel(p, [m.id]); const d0 = await p.evaluate(() => window.__a3dUndoDepth());
  await p.keyboard.down('Control'); await drag(p, m.at, 90, 20); await shot('copying'); await p.mouse.up(); await p.keyboard.up('Control'); await w(300); ok((await solids(p)).length === 2, 'Ctrl and drag copies', (await solids(p)).length); ok(JSON.stringify(await verts(p, m.id)) === v0, 'the first stays'); ok(await p.evaluate(() => window.__a3dUndoDepth()) === d0 + 1, 'one undo step', [d0, await p.evaluate(() => window.__a3dUndoDepth())]);
  await undo(p); ok((await solids(p)).length === 1, 'and undone'); await sel(p, [m.id]); await p.keyboard.down('Control'); await drag(p, m.at, 90, 20); await p.keyboard.press('Escape'); await p.mouse.up(); await p.keyboard.up('Control'); await w(200); ok((await solids(p)).length === 1, 'Escape leaves no copy');
  await p.keyboard.down('Control'); await p.mouse.click(m.at[0], m.at[1]); await p.keyboard.up('Control'); await w(200); ok((await solids(p)).length === 1, 'a Ctrl click copies nothing');
  await sel(p, [m.id]); await p.keyboard.down('Alt'); await drag(p, m.at, 0, -60); await p.mouse.up(); await p.keyboard.up('Alt'); const v = await verts(p, m.id), a = JSON.parse(v0); ok(v[0][1] > a[0][1] + 0.1 && near(v[0][0], a[0][0]), 'Alt still lifts', v[0][1] - a[0][1]);
});
part('menu', async (p, ok, shot) => {
  const m = await mass(p, { out: 4 }); await sel(p, []); const R = await menuAt(p, m.at); await shot('menu');
  const no = (r) => !/^Again: /.test(r.t);   /* the last commands, V393 */
  ok(R.filter(no).map((r) => r.t).join() === 'Copy,Duplicate,Copy to the storey above,Copy to the storey below,Turn 90 degrees,One storey more,One storey less,Use...,Push a face,Zoom to it,Select the same...,Show only this,Hide,Lock,Properties,All handles,Delete', 'a right click on the mass opens its menu', R.map((r) => r.t)); ok((await p.evaluate(() => window.__a3dState().sel)) === m.id, 'and selects it');
  const h = async () => { const v = await verts(p, m.id), y = v.map((q) => q[1]); return Math.max(...y) - Math.min(...y); }, h0 = await h(); await choose(p, 'One storey more'); const h1 = await h(); ok(h1 > h0 + 2, 'One storey more', [h0, h1]); await sel(p, [m.id]); await menuAt(p, m.at); await choose(p, 'One storey less'); ok(near(await h(), h0, 0.01), 'One storey less', await h());
  await menuAt(p, m.at); await choose(p, 'Turn 90'); await w(200); const v = await verts(p, m.id); ok(v.length > 0, 'Turn 90 degrees'); await undo(p); await menuAt(p, m.at); await choose(p, 'Duplicate'); ok((await solids(p)).length === 2, 'Duplicate'); await undo(p);
  await sel(p, [m.id]); await menuAt(p, m.at); await choose(p, 'Use...'); const U = await rows(p); await shot('menu-use'); ok(U.some((r) => r.t === 'Office') && U.some((r) => r.t === 'No use'), 'Use lists the uses', U.map((r) => r.t)); await choose(p, 'Office'); ok((await p.evaluate((i) => window.__a3dObjSnapshot(i).usage, m.id)) === 'use-off', 'and sets one');
  await menuAt(p, m.at); await choose(p, 'Lock'); let L = await menuAt(p, m.at); ok(L.find((r) => r.t === 'Delete').off && L.find((r) => r.t === 'Delete').why === 'It is locked' && L.some((r) => r.t === 'Unlock'), 'locked: the rows that cannot run say so', L.filter((r) => r.off)); await choose(p, 'Unlock');
  await menuAt(p, m.at); await choose(p, 'Push a face'); await w(300); await shot('push'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await sel(p, [m.id]);
  await menuAt(p, m.at); await choose(p, 'Properties'); await shot('props'); ok(await p.evaluate(() => { const r = document.getElementById('a3d-right').getBoundingClientRect(); return r.width > 200 && r.left < innerWidth - 100; }), 'Properties is open');
  await menuAt(p, m.at); await choose(p, 'Hide'); ok((await st(p)).hidden === 1 && !(await p.evaluate((q) => window.__a3dPickAt(q[0], q[1]), [m.at[0] - m.r.x, m.at[1] - m.r.y])), 'Hide'); ok((await solids(p)).length === 1, 'and it is still in the model'); await shot('hidden');
  const G = await menuAt(p, m.at); await shot('menu-ground'); ok(G.filter(no).map((r) => r.t).join() === 'Draw a mass,Show all (1 hidden),Zoom to fit,Choose all...,Undo', 'the ground has its own', G.map((r) => r.t)); await choose(p, 'Show all'); ok((await st(p)).hidden === 0, 'Show all');
  await sel(p, [m.id]); const n = (await menuAt(p, m.at)).length; for (let i = 0; i < 5; i++) await p.keyboard.press('ArrowDown'); ok((await p.evaluate(() => document.activeElement.innerText)) === 'One storey more', 'the arrow keys walk it', await p.evaluate(() => document.activeElement.innerText)); await p.keyboard.press('Escape'); ok(!(await rows(p)).length, 'Escape shuts it');
  await p.keyboard.press('Shift+F10'); await w(200); ok((await rows(p)).length === n, 'Shift+F10 opens it'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await w(200); ok((await solids(p)).length === 2, 'and Enter runs a row'); await undo(p);
  await sel(p, [m.id]); const c = () => p.evaluate(() => JSON.stringify(window.__a3dState().cam)), c0 = await c(); await p.mouse.move(m.at[0], m.at[1]); await p.mouse.down({ button: 'right' }); await p.mouse.move(m.at[0] + 60, m.at[1] + 20, { steps: 5 }); await p.mouse.up({ button: 'right' }); await w(200); ok(!(await rows(p)).length && c0 !== await c(), 'a right drag still pans, and opens nothing');
  await sel(p, [m.id]); await p.evaluate(() => window.__a3dCommandRun('act:v:fit')); await w(600); const q = (await look(p)).at; await menuAt(p, q); await choose(p, 'Delete'); ok((await solids(p)).length === 0, 'Delete');
});
part('hover-speed', async (p, ok) => {
  await mass(p); 
  for (let k = 0; k < 7 && (await solids(p)).length < 100; k++) { const ids = (await solids(p)).map((o) => o.id); await p.evaluate(({ L, k }) => { window.__a3dSelectFor(L.slice(0, 100 - L.length)); const was = new Set(window.__a3dState().objs.map((o) => o.id)); window.__a3dRunAct('m:dup'); const N = window.__a3dState().objs.map((o) => o.id).filter((i) => !was.has(i)); window.__a3dMoveObjects(N, k % 2 ? (30 << (k >> 1)) : 0, 0, k % 2 ? 0 : (30 << (k >> 1))); }, { L: ids, k }); await w(300); }
  const n = (await solids(p)).length; await sel(p, []); await p.evaluate(() => window.__a3dCommandRun('act:v:fit')); await w(900); const m = await look(p); ok(n >= 100, '100 masses', n);
  await p.evaluate(() => { window.__fr = []; let t = performance.now(); (function f() { const q = performance.now(); window.__fr.push(q - t); t = q; if (window.__fr.length < 4000) requestAnimationFrame(f); })(); });
  const lit = new Set(); for (let i = 0; i < 240; i++) { const a = i / 240 * 6.28 * 4, q = [m.at[0] + Math.cos(a) * m.r.w * .28 * (i / 240), m.at[1] + Math.sin(a) * m.r.h * .3 * (i / 240)]; await p.mouse.move(q[0], q[1]); await w(12); if (i % 10 === 0) lit.add((await st(p)).lit); }
  const F = await p.evaluate(() => window.__fr.splice(5)), good = F.filter((x) => x < 33.4).length / F.length; console.log('   frames', F.length, '| under 33 ms', (good * 100).toFixed(1) + ' %', '| slowest', Math.max(...F).toFixed(0) + ' ms', '| lit', lit.size); ok(lit.size > 3, 'several are lit in turn', lit.size); ok(good >= 0.95, '95 % of frames under 33 ms', good);
});
part('phone', async (p, ok, shot) => {
  const m = await mass(p, { out: 0 }); const c = await p.context().newCDPSession(p), touch = (type, q) => c.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] }), hold = async (q) => { await touch('touchStart', q); await w(650); await touch('touchEnd'); await w(250); };
  await sel(p, [m.id]); await w(200); await shot('phone'); await hold(m.at); await shot('phone-menu'); const R = await rows(p); ok(R.length >= 17, 'a finger held on it opens the menu', R.length); ok(R.every((r) => r.h >= 44), 'rows a finger wide', Math.min(...R.map((r) => r.h)));
  ok(await p.evaluate(() => { const q = document.getElementById('a3d-objmenu').getBoundingClientRect(); return q.left >= 0 && q.top >= 0 && q.right <= innerWidth && q.bottom <= innerHeight; }), 'all of it on the screen'); ok(await p.evaluate(() => [...document.querySelectorAll('#a3d-objmenu button')].every((b) => { b.scrollIntoView({ block: 'nearest' }); const q = b.getBoundingClientRect(); return [.1, .5, .95].every((k) => b.contains(document.elementFromPoint(q.left + q.width * k, q.top + q.height / 2))); })), 'and nothing over it');
  const row = async (t) => { const l = p.locator('#a3d-objmenu button', { hasText: t }); await l.scrollIntoViewIfNeeded(); return l.boundingBox(); }, b = await row('Duplicate'); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await w(400); ok((await solids(p)).length === 2 && !(await rows(p)).length, 'a row runs by touch'); await p.evaluate(() => window.__a3dUndo()); await w(200);
  await sel(p, [m.id]); await hold(m.at); const f = await row('Properties'); await p.touchscreen.tap(f.x + 20, f.y + f.height / 2); await w(500); await shot('phone-props'); ok(await p.evaluate(() => document.getElementById('a3d-right').classList.contains('open')), 'Properties opens its sheet'); await p.evaluate(() => document.getElementById('a3d-right').classList.remove('open'));
  await sel(p, []); await touch('touchStart', m.off); await w(650); ok(!(await rows(p)).length, 'held on the ground, no menu'); await touch('touchEnd'); ok((await solids(p)).length === 1, 'and nothing was copied');
}, devices['iPhone 13']);

const pick = process.argv.slice(2), names = Object.keys(PARTS).filter((n) => !pick.length || pick.includes(n)); let bad = 0, all = 0;
const run = async (n) => {
  const { page, errs, shot, close } = await open(PARTS[n].ctx || {}), out = [], ok = (v, t, x) => { all++; if (!v) bad++; out.push((v ? '  ok   ' : '  FAIL ') + t + (v || x === undefined ? '' : '  ' + JSON.stringify(x))); };
  try { await PARTS[n].f(page, ok, shot); } catch (e) { ok(false, 'ran to the end', String(e).slice(0, 300)); }
  ok(!errs.length, 'no page errors', errs); await close(); console.log(n + '\n' + out.join('\n'));
};
const quiet = names.filter((n) => n === 'hover-speed'), rest = names.filter((n) => n !== 'hover-speed');
await Promise.all([0, 1, 2].map(async () => { while (rest.length) await run(rest.shift()); })); for (const n of quiet) await run(n);   /* the measured one alone */
console.log((all - bad) + ' of ' + all + ' pass'); process.exit(bad ? 1 : 0);
