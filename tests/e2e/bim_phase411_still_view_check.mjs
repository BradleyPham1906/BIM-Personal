/* V411: what is drawn stays where it is on the screen when the right panel opens, shuts or is sized, at every distance from the eye; and in the split view the two halves keep filling the room
   beside the panel (docs/work-orders/v411/SPEC.md). Parts run side by side.   node tests/e2e/bim_phase411_still_view_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town, sel, on, ws, runParts } from './helpers/masses.mjs';
const L = [[0, 0, 12, 10, 9], [-26, -26, 10, 10, 6], [26, 26, 10, 10, 12], [-24, 26, 10, 10, 9], [26, -22, 10, 10, 15]], P = L.flatMap(([x, z, , , h]) => [[x, 0, z], [x, h, z]]);
const all = async (p) => Promise.all(P.map((v) => ws(p, v))), far = (A, B) => Math.max(...A.map((a, i) => Math.hypot(a[0] - B[i][0], a[1] - B[i][1]))), n2 = (x) => Math.round(x * 100) / 100;
const pick = async (p, a) => { await sel(p, a); await p.evaluate(() => window.__a3dRefreshProps()); await w(750); };
const wide = (p) => p.evaluate(() => { const r = document.getElementById('a3d-right').getBoundingClientRect(), c = document.getElementById('a3d-canvas').getBoundingClientRect(); return { panel: Math.round(r.width), left: r.left, canvas: Math.round(c.width), mid: c.left + c.width / 2 }; });
const bar = (p) => p.locator('#a3d-cbar [data-cs="props"]');
const PARTS = {
  solid: { async f(p, ok, shot) {
    const T = await town(p, L, { out: 2 }), a = await all(p), W = (await wide(p)).canvas, tgt = await on(p, T[0]), spots = []; for (const i of T) spots.push(await on(p, i)); await shot('solid-shut');
    await p.mouse.click(...tgt); await w(1000); let s = await wide(p), b = await all(p); await shot('solid-open'); ok(s.panel === 320 && s.canvas === W - 320, 'a building pressed: the panel opens beside the drawing', s); ok(far(a, b) < 1, 'near and far, nothing moves: ' + n2(far(a, b)) + ' px');
    const hits = []; for (let i = 0; i < T.length; i++) { const q = spots[i]; if (q[0] < s.left - 4) hits.push(await p.evaluate(({ q }) => { const c = document.getElementById('a3d-canvas').getBoundingClientRect(), o = window.__a3dPickAt(q[0] - c.x, q[1] - c.y); return o && (o.id || o); }, { q }) === T[i]); } ok(hits.length > 3 && hits.every(Boolean), 'a press where a building was still finds it', hits);
    const g = p.locator('.a3d-rgrip'), q = await g.boundingBox(); await p.mouse.move(q.x + 3, 420); await p.mouse.down(); await p.mouse.move(q.x - 90, 420, { steps: 6 }); await p.mouse.up(); await w(500); b = await all(p); ok((await wide(p)).panel > 405 && far(a, b) < 1, 'nor when its edge is dragged: ' + n2(far(a, b)) + ' px');
    await p.locator('#a3d-rminbtn').click(); await w(500); b = await all(p); ok((await wide(p)).canvas === W && far(a, b) < .2, 'shut: as it was, ' + n2(far(a, b)) + ' px');
    for (let i = 0; i < 6; i++) { await bar(p).click(); await w(250); } b = await all(p); ok(far(a, b) < .2, 'after three more times too: ' + n2(far(a, b)) + ' px');
    await bar(p).click(); await w(500); s = await wide(p); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(700); b = await all(p); const x = b.map((v) => v[0]), m = (Math.min(...x) + Math.max(...x)) / 2; ok(Math.abs(m - s.mid) < s.canvas * .12, 'Zoom to Fit fits it in the drawing that is left, not under the panel', { m, s });
    await bar(p).click(); await w(500); ok(far(b, await all(p)) < 1, 'shut after it: nothing moves');
  } },
  orbit: { async f(p, ok, shot) {
    const T = await town(p, L, { out: 2 }); await pick(p, [T[0]]); const c = await p.locator('#a3d-canvas').boundingBox();
    const y = c.y + 120, x = c.x + 420; await p.mouse.move(x, y); await p.mouse.down({ button: 'right' }); await p.mouse.move(x + 90, y + 30, { steps: 5 }); await p.mouse.up({ button: 'right' }); await w(400); await p.keyboard.press('Escape'); await w(500); const a = await all(p);
    await pick(p, [T[2]]); const b = await all(p); await pick(p, []); ok(far(a, b) < 1, 'the view turned, then another building: ' + n2(far(a, b)) + ' px');
    await pick(p, [T[1]]); const q = await on(p, T[3]); ok(!!q && await p.evaluate(({ q }) => { const k = document.getElementById('a3d-canvas').getBoundingClientRect(), g = window.__a3dPickAt(q[0] - k.x, q[1] - k.y); return !!g; }, { q }), 'and what is pressed is what is seen'); await shot('orbit');
  } },
  plan: { async f(p, ok, shot) {
    const T = await town(p, L, { view: 'v:top', out: 2 }); await p.evaluate(() => { if (!window.__a3dState().flat) window.__a3dRunAct('v:flat'); }); await w(500); const a = await all(p); await pick(p, [T[0]]); const b = await all(p); ok((await wide(p)).panel === 320 && far(a, b) < 1, 'in plan: ' + n2(far(a, b)) + ' px'); await shot('plan'); await bar(p).click(); await w(500); ok(far(a, await all(p)) < .2, 'and back');
  } },
  kept: { async f(p, ok) {
    const T = await town(p, L, { out: 2 }); await pick(p, [T[0]]); await p.keyboard.press('ArrowRight'); await w(2500); const was = await p.evaluate(() => window.__a3dCamSet()); await p.reload(); await p.waitForFunction(() => window.__a3dMass && window.__a3dPath, null, { timeout: 60000 }); await p.evaluate(() => window.__a3dEnter && window.__a3dEnter()); await w(1500);
const c = await p.evaluate(() => window.__a3dCamSet()); ok(c.dist > 0 && !c.sh && was.sh > .1, 'a project opened again has its view in the middle', { was, c });
  } },
  split: { ctx: { viewport: { width: 1911, height: 956 } }, async f(p, ok, shot) {
    const halves = () => p.evaluate(() => { const v = document.querySelector('.a3d-vp').getBoundingClientRect(), q = [...document.querySelectorAll('.a3d-review')].find((e) => e.getClientRects().length).getBoundingClientRect(), r = document.getElementById('a3d-right'), k = r.getClientRects().length ? r.getBoundingClientRect() : null; return { model: Math.round(v.width), app: Math.round(q.width), meet: Math.round(q.left - v.right), empty: Math.round((k ? k.left : innerWidth) - q.right), panel: k ? Math.round(k.width) : 0 }; });
    const good = (x) => Math.abs(x.empty) <= 2 && Math.abs(x.meet) <= 2 && Math.abs(x.model - x.app) <= 2, T = await town(p, L, { out: 2 });
    await p.locator('.a3d-ll-go', { hasText: /^Building/ }).click(); await p.waitForFunction(() => { const e = document.getElementById('a3d-bimprops'); return e && e.getClientRects().length; }, null, { timeout: 60000 }).catch(() => {}); await w(800);
    if ((await wide(p)).panel) { await p.locator('#a3d-rminbtn').click(); await w(500); } await p.locator('[data-ribview="split"]').first().click(); await w(900); let h = await halves(); ok(good(h) && !h.panel, 'Split with the panel shut: two halves', h); const a = await all(p);
    await p.locator('#a3d-cbar [data-cs="props"]').click(); await w(900); h = await halves(); ok(good(h) && h.panel, 'the panel opened: two halves still, no empty strip beside it', h); await shot('split-open'); ok(far(a, await all(p)) < 1.5, 'and the model does not move: ' + n2(far(a, await all(p))) + ' px');
    const g = p.locator('.a3d-rgrip'), q = await g.boundingBox(); await p.mouse.move(q.x + 3, 520); await p.mouse.down(); await p.mouse.move(q.x - 80, 520, { steps: 5 }); await p.mouse.up(); await w(700); h = await halves(); ok(good(h) && h.panel > 390, 'its edge dragged: two halves', h); await shot('split-wide');
    await p.locator('#a3d-rminbtn').click(); await w(800); h = await halves(); ok(good(h) && !h.panel, 'and shut', h); ok(T.length === 5, 'five buildings beside it');
  } },
};
await runParts(PARTS);
