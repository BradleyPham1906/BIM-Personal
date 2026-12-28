/* V407: the right side of the clean screen, one panel beside the drawing: Properties, Areas, Results, the Assistant (docs/work-orders/v407/SPEC.md). Parts run side by side.
   node tests/e2e/bim_phase407_right_panel_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { open, w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town, sel, on, box, ws } from './helpers/masses.mjs';
import { openGroup } from './helpers/props.mjs';
let bad = 0, all = 0;
const parts = {}, part = (n, f, ctx) => { parts[n] = f; if (ctx) f.ctx = ctx; };
const st = (p) => p.evaluate(() => {
  const R = document.getElementById('a3d-right'), r = R.getBoundingClientRect(), v = document.getElementById('a3d-canvas').getBoundingClientRect(), vis = (e) => !!e && e.getClientRects().length > 0;
  return { open: vis(R), w: Math.round(r.width), gap: Math.round(r.left - v.right), edge: Math.round(innerWidth - r.right), canvas: Math.round(v.width), left: Math.round(v.left), page: document.documentElement.scrollWidth - innerWidth,
    tabs: [...R.querySelectorAll('[role="tab"]')].filter(vis).map((b) => (b.getAttribute('aria-selected') === 'true' ? '*' : '') + b.textContent).join(' '), clip: [...R.querySelectorAll('[role="tab"]')].filter(vis).some((b) => b.getBoundingClientRect().right > document.getElementById('a3d-rminbtn').getBoundingClientRect().left + 1),
    body: ['a3d-propsbody', 'a3d-areas', 'a3d-assist', 'a3d-bimprops', 'a3d-craftprops'].filter((i) => R.contains(document.getElementById(i)) && vis(document.getElementById(i))).join(), out: R.scrollWidth - R.clientWidth };
});
/* what stands over the panel, or is under it: every fixed or absolute part of the page that meets it and is not in it */
const over = (p) => p.evaluate(() => { const R = document.getElementById('a3d-right'), r = R.getBoundingClientRect(); return [...document.querySelectorAll('button,#a3d-navbar,#a3d-ctools,#a3d-cnums,#a3d-lots,.a3d-xvbar,#a3d-toast')].filter((e) => { const q = e.getBoundingClientRect(); return !R.contains(e) && q.width && q.height && getComputedStyle(e).visibility !== 'hidden' && q.right > r.left + 1 && q.left < r.right && q.bottom > r.top + 1 && q.top < r.bottom - 1; }).map((e) => e.id || e.className || e.textContent); });
const tab = async (p, n) => { await p.locator('#a3d-right [role="tab"]', { hasText: n }).click(); await w(500); };
const pick = async (p, a) => { await sel(p, a); await p.evaluate(() => window.__a3dRefreshProps()); await w(750); };

part('tabs', async (p, ok, shot) => {
  const [a, b] = await town(p, [[0, 0, 12, 10, 9], [-18, 0, 10, 10, 6]], { out: 3 }); let s = await st(p); ok(!s.open, 'nothing selected: the drawing has the whole width', s); const W = s.canvas;
  const mid = [0, 4.5, 0], at = await on(p, a), before = await ws(p, mid); await p.mouse.click(...at); await w(900); s = await st(p); const after = await ws(p, mid);
  ok(s.open && s.tabs === '*Properties Areas Assistant' && s.body === 'a3d-propsbody', 'a mass pressed: Properties', s); ok(s.gap === 0 && s.edge === 0 && s.w === 320 && s.canvas === W - 320, 'beside the drawing, not over it: 320 wide', s);
  ok(Math.abs(before[0] - after[0]) < 1.5 && Math.abs(before[1] - after[1]) < 1.5, 'and what is drawn has not moved on the screen', [before, after]); ok(!(await over(p)).length, 'nothing stands over it', await over(p)); await shot('props');
  await p.locator('#a3d-cbar [data-cs="assist"]').click(); await w(600); s = await st(p); ok(s.tabs === 'Properties Areas *Assistant' && s.body === 'a3d-assist' && s.w === 320, 'the Assistant is a tab of it', s); await shot('assistant');
  await pick(p, [b]); s = await st(p); ok(s.tabs === 'Properties Areas *Assistant', 'another mass selected: the Assistant stays', s);
  await tab(p, 'Areas'); s = await st(p); ok(s.tabs === 'Properties *Areas Assistant' && s.body === 'a3d-areas', 'Areas', s); await shot('areas'); await pick(p, [a]); ok((await st(p)).tabs === 'Properties *Areas Assistant', 'Areas stay too');
  await tab(p, 'Properties'); s = await st(p); ok(s.body === 'a3d-propsbody' && /Mass/.test(await p.locator('#a3d-propsbody .a3d-ptypename').textContent()), 'Properties of what is selected', s);
  await p.locator('#a3d-rail [data-tab="analyze"]').click(); await w(900); await pick(p, []); s = await st(p); ok(s.tabs === 'Properties Areas *Results Assistant' && !s.clip, 'Analyze brings Results, four tabs that fit', s); await shot('results');
  await tab(p, 'Properties'); s = await st(p); ok(s.tabs.startsWith('*Properties') && await p.locator('#a3d-propsbody [data-a3dpgrp="Identity Data"]').isVisible(), 'the project\'s Properties from there', s); await tab(p, 'Results'); ok(await p.locator('#a3d-propsbody .a3d-awp').first().isVisible(), 'and back to the result');
  await p.locator('#a3d-rminbtn').click(); await w(400); s = await st(p); ok(!s.open, 'shut, in Analyze too', s); await p.locator('#a3d-rail [data-tab="browser"]').click(); await w(700);
});
part('shut', async (p, ok, shot) => {
  const [a, b] = await town(p, [[0, 0, 12, 10, 9], [-18, 0, 10, 10, 6]], { out: 3 }); const bar = p.locator('#a3d-cbar [data-cs="props"]');
  await pick(p, [a]); const m = await ws(p, [0, 4.5, 0]); await p.locator('#a3d-rminbtn').click(); await w(500); ok(!(await st(p)).open, 'shut by its own button'); const n = await ws(p, [0, 4.5, 0]); ok(Math.abs(m[0] - n[0]) < 1.5, 'the drawing stays where it was', [m, n]);
  await pick(p, [a]); ok(!(await st(p)).open, 'for this mass it stays shut'); await pick(p, [b]); ok((await st(p)).open, 'another mass opens it');
  await tab(p, 'Assistant'); await bar.click(); await w(500); ok(!(await st(p)).open, 'the bar\'s button shuts it'); await bar.click(); await w(500); let s = await st(p); ok(s.open && /\*Assistant/.test(s.tabs), 'and brings it back as it was', s);
  await p.keyboard.press('Escape'); await w(500); s = await st(p); ok(!/\*Assistant/.test(s.tabs), 'Escape leaves the Assistant', s); await tab(p, 'Properties'); await p.locator('#a3d-right [role="tab"][aria-selected="true"]').focus(); await p.keyboard.press('ArrowRight'); await w(400); s = await st(p); ok(/\*Areas/.test(s.tabs) && await p.evaluate(() => document.activeElement.textContent) === 'Areas', 'the arrow keys go along the tabs', s); await shot('keys');
});
part('size', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 12, 10, 9]], { out: 2 }); await pick(p, [a]); const g = p.locator('.a3d-rgrip'), q = await g.boundingBox(), m = await ws(p, [0, 0, 0]);
  await p.mouse.move(q.x + 3, 400); await p.mouse.down(); await p.mouse.move(q.x - 90, 400, { steps: 6 }); await p.mouse.up(); await w(600); let s = await st(p); ok(s.w > 405 && s.w < 420 && s.gap === 0, 'its edge dragged 93 to the left', s); const n = await ws(p, [0, 0, 0]); ok(Math.abs(m[0] - n[0]) < 2, 'what is drawn stays', [m, n]); await shot('wide');
  await g.focus(); await p.keyboard.press('Home'); await w(400); s = await st(p); ok(s.w === 280 && !s.clip, 'Home: 280', s); await p.keyboard.press('ArrowLeft'); await w(300); ok((await st(p)).w === 296, 'an arrow key: 16 more'); await p.keyboard.press('End'); await w(400); ok((await st(p)).w === 560, 'End: 560');
  await p.keyboard.press('Home'); await w(300); const h = await g.boundingBox(); await p.mouse.click(h.x + 3, 500); await w(800); ok((await st(p)).w === 320, 'one press: the next width', await st(p));
  await p.locator('#a3d-rail [data-tab="analyze"]').click(); await w(800);
  for (const W of [1920, 1440, 1280, 1100, 1025]) { await p.setViewportSize({ width: W, height: 800 }); await w(700); if (!(await st(p)).open) await p.locator('#a3d-cbar [data-cs="props"]').click(); await w(500); s = await st(p); const o = await over(p); ok(s.open && s.w >= 280 && s.w <= 560 && s.gap === 0 && s.edge === 0 && !s.clip && s.page <= 0 && s.out <= 0 && !o.length && s.canvas >= (W >= 1100 ? 480 : 420), W + ': beside the drawing, its tabs whole, nothing over it', { s, o }); await shot('w' + W); }
});
part('values', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 12, 10, 9]], { out: 2 }); await pick(p, [a]);
  const G = await p.evaluate(() => [...document.querySelectorAll('#a3d-propsbody .a3d-pgrp')].map((e) => e.dataset.a3dpgrp)); ok(G[0] === 'Use' && G.indexOf('Constraints') < G.indexOf('Identity Data') && G.indexOf('Materials and Finishes') < G.indexOf('Look in drawings'), 'Use first, how it is filed last', G);
  await openGroup(p, 'Constraints'); const f = p.locator('#a3d-propsbody [data-propf="posy"]'); await f.fill('6\''); await f.press('Tab'); await w(600); ok(Math.abs((await box(p, a))[1][0] - 1.8288) < .01, 'a length typed is applied', await box(p, a));
  const u = p.locator('#a3d-propsbody .a3d-pgbody').first().locator('select').first(), v = await u.evaluate((e) => [...e.options].find((o) => o.text === 'Office').value); await u.selectOption(v); await w(600); ok(await p.evaluate((i) => window.__a3dObjSnapshot(i).usage, a) === v, 'a use chosen is applied');
  const h = p.locator('#a3d-propsbody [data-a3dpgrp="Constraints"]'); await h.click(); await w(300); ok(await f.count() === 0, 'a group shuts'); await h.click(); await w(300); ok(await f.count() === 1, 'and opens'); await shot('values');
  await pick(p, []); await tab(p, 'Properties').catch(async () => { await p.locator('#a3d-cbar [data-cs="props"]').click(); await w(500); }); await p.locator('#a3d-propsbody [data-ptabbtn="project"]').click(); await w(400); await openGroup(p, 'Programme'); ok(await p.locator('#a3d-propsbody th', { hasText: 'Min ft²' }).count() === 1, 'the program\'s areas are in feet, as the project');
});
part('app', async (p, ok, shot) => {
  await town(p, [[0, 0, 12, 10, 9]]); await p.locator('.a3d-ll-go', { hasText: /^Building/ }).click(); await p.waitForFunction(() => { const e = document.getElementById('a3d-bimprops'); return e && e.getClientRects().length; }, null, { timeout: 60000 }).catch(() => {}); await w(800);
  let s = await st(p); ok(s.open && s.body === 'a3d-bimprops' && s.gap === 0 && s.edge === 0, 'Building\'s own Properties, in the same tab', s); ok(await p.evaluate(() => { const f = document.querySelector('.a3d-bca'), r = f && f.getBoundingClientRect(); return !!r && Math.abs(r.right - document.getElementById('a3d-right').getBoundingClientRect().left) < 2; }), 'its view ends where the panel starts'); await shot('building');
  await tab(p, 'Assistant'); s = await st(p); ok(s.body === 'a3d-assist', 'the Assistant beside it', s); await tab(p, 'Properties'); ok((await st(p)).body === 'a3d-bimprops', 'and back'); await p.locator('#a3d-rminbtn').click(); await w(400); ok(!(await st(p)).open, 'shut, there too'); await p.locator('#a3d-cbar [data-cs="props"]').click(); await w(500);
  await p.locator('#a3d-cbar [data-cs="view:own"]').click(); await w(900); s = await st(p); ok(!/a3d-bimprops/.test(s.body), 'left, the panel is ours again', s);
  await p.locator('.a3d-ll-go', { hasText: '2D drawing' }).click(); await p.waitForFunction(() => { const e = document.getElementById('a3d-craftprops'); return e && e.getClientRects().length; }, null, { timeout: 60000 }).catch(() => {}); await w(500); s = await st(p); ok(s.body === 'a3d-craftprops', 'the 2D drawing\'s Properties too', s); await shot('drawing');
});
part('full', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 12, 10, 9]]); await p.evaluate(() => window.__a3dScreen('full')); await w(900); await pick(p, [a]);
  let s = await p.evaluate(() => ({ dock: document.getElementById('a3d-dockprops').contains(document.getElementById('a3d-right')), tabs: [...document.querySelectorAll('.a3d-rptab')].filter((e) => e.getClientRects().length).map((e) => e.textContent).join(), g: [...document.querySelectorAll('#a3d-propsbody .a3d-pgrp')].map((e) => e.dataset.a3dpgrp)[0], r: getComputedStyle(document.documentElement).getPropertyValue('--right-w') })); ok(s.dock && s.tabs === 'Properties,Areas' && s.g === 'Constraints' && s.r === '0px', 'the full screen keeps its dock, its two tabs and its order', s);
  await p.locator('#a3d-cbar [data-cs="assist"]:visible,[data-a3dcmd="cmd:ASSISTANT"]:visible').first().click({ timeout: 2000 }).catch(() => p.evaluate(() => window.__a3dAssist.open())); await w(600); s = await p.evaluate(() => { const e = document.getElementById('a3d-assist').getBoundingClientRect(); return { w: e.width, at: Math.round(innerWidth - e.right), c: Math.round(document.getElementById('acad3d').getBoundingClientRect().right - e.left) }; }); ok(s.w === 380 && s.at === 0 && Math.abs(s.c) <= 1, 'and the Assistant beside it, as before', s); await shot('full');
  await p.evaluate(() => window.__a3dScreen('clean')); await w(900); s = await st(p); ok(s.open && s.gap === 0 && /Assistant/.test(s.tabs), 'back on the clean screen, the one panel', s);
});
part('light', async (p, ok, shot) => { const [a] = await town(p, [[0, 0, 12, 10, 9]]); await p.evaluate(() => document.body.classList.add('light-theme')); await pick(p, [a]); await shot('props'); await p.locator('#a3d-cbar [data-cs="assist"]').click(); await w(500); ok((await st(p)).body === 'a3d-assist', 'in the light look'); await shot('assistant'); });
const TOUCH = { hasTouch: true, isMobile: true };
part('phone', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 12, 10, 9]]); await pick(p, [a]); const b = p.locator('.a3d-rdrawerbtn'), r = await b.boundingBox(); await shot('closed'); ok(r.y > 160 && r.x + r.width <= 382 && r.height >= 40, 'its way in is under the cube, a finger high', r);
  await b.tap(); await w(600); let s = await st(p); ok(s.open && s.tabs === '*Properties Areas Assistant' && s.edge === 0, 'a sheet from the foot, with its tabs', s); await p.locator('#a3d-right [role="tab"]', { hasText: 'Areas' }).tap(); await w(400); ok((await st(p)).body === 'a3d-areas', 'Areas in it'); await shot('sheet');
  await p.locator('#a3d-right [role="tab"]', { hasText: 'Assistant' }).tap(); await w(600); s = await p.evaluate(() => ({ a: document.getElementById('a3d-assist').getClientRects().length, r: document.getElementById('a3d-right').getClientRects().length })); ok(s.a && !s.r, 'the Assistant is its own sheet in its place', s); await p.locator('#a3d-assist [data-as="close"]').tap(); await w(400);
}, { viewport: { width: 390, height: 844 }, ...TOUCH });
part('tablet', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 12, 10, 9]]); await pick(p, [a]); await p.locator('#a3d-cbar [data-cs="props"]').tap(); await w(600); const s = await st(p); ok(s.open && s.edge === 0 && s.tabs === '*Properties Areas Assistant' && !s.clip, 'a drawer, with its tabs', s); await shot('drawer'); await p.locator('#a3d-rminbtn').tap(); await w(400); ok(!(await st(p)).open, 'and shut');
}, { viewport: { width: 820, height: 1180 }, ...TOUCH });

const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts), queue = want.slice();
async function lane() {
  for (let n; (n = queue.shift());) {
    const out = [], ok = (c, m, x) => { all++; if (!c) bad++; out.push((c ? '  ok   ' : '  FAIL ') + m + (!c && x !== undefined ? '  ' + JSON.stringify(x).slice(0, 700) : '')); };
    const { page: p, errs, shot, close } = await open(parts[n].ctx); p.setDefaultTimeout(8000);
    try { await parts[n](p, ok, (s) => shot('407_' + n + '_' + s)); ok(!errs.length, 'no page errors', errs); } catch (e) { ok(false, 'ran to the end', String(e.message || e).slice(0, 500)); }
    await close(); console.log(n + '\n' + out.join('\n'));
  }
}
await Promise.all([lane(), lane(), lane()]);
console.log((all - bad) + ' of ' + all + ' pass'); process.exit(bad ? 1 : 0);
