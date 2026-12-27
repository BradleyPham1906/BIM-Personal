/* V408: All tools on the clean screen, seven tabs in place of sixteen (docs/work-orders/v408/SPEC.md). Parts run side by side.
   node tests/e2e/bim_phase408_all_tools_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { open, w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town, sel } from './helpers/masses.mjs';
let bad = 0, all = 0;
const parts = {}, part = (n, f, ctx) => { parts[n] = f; if (ctx) f.ctx = ctx; };
const SEVEN = 'Build Draw Modify Annotate Site View Project';
const rib = (p) => p.evaluate(() => {
  const R = document.getElementById('a3d-ribbon'), vis = (e) => e.getClientRects().length > 0, T = [...R.querySelectorAll('.a3d-rib-tab')].filter(vis), info = R.querySelector('.a3d-rib-info'), tools = [...R.querySelectorAll('.a3d-rib-panels .a3d-rib-tool:not([data-ribdrop])')], ids = tools.map((e) => e.getAttribute('data-ribact') || e.outerHTML.match(/data-rib\w+="([^"]*)/)[1]);
  return { open: vis(R), tabs: T.map((e) => e.textContent).join(' '), on: T.filter((e) => e.getAttribute('aria-selected') === 'true').map((e) => e.textContent).join(), now: T.filter((e) => e.classList.contains('now')).map((e) => e.textContent).join(),
    twice: ids.filter((x, i) => ids.indexOf(x) !== i), off: tools.filter((e) => e.getAttribute('aria-disabled') === 'true').map((e) => e.textContent), titles: [...R.querySelectorAll('.a3d-rib-title')].map((e) => e.textContent), n: tools.length,
    cut: T[T.length - 1].getBoundingClientRect().right > info.getBoundingClientRect().left + 1 || info.getBoundingClientRect().right > innerWidth + 1, ends: [...info.querySelectorAll('button')].map((e) => e.textContent).join() };
});
const allTools = async (p) => { if (!(await p.locator('#a3d-ribbon').isVisible())) { await p.locator('#a3d-ctools [data-cs="all"]').click(); await w(350); } };
const tab = async (p, n) => { await allTools(p); await p.locator('#a3d-ribbon .a3d-rib-tab', { hasText: new RegExp('^' + n + '$') }).click(); await w(250); };
/* a tool, out of its folded panel when the width folds it */
const press = async (p, act) => { const b = p.locator('#a3d-ribbon [data-ribact="' + act + '"]').first(); if (!(await b.isVisible())) { await p.locator('#a3d-ribbon section', { has: p.locator('[data-ribact="' + act + '"]') }).first().locator('[data-ribdrop]').click(); await w(250); } await b.click(); await w(500); };
const st = (p) => p.evaluate(() => { const s = window.__a3dState(); return { tool: s.sk ? s.sk.tool : '', n: s.objs.length, flat: !!s.flat }; });

part('tabs', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 12, 10, 9]]); await allTools(p); let r = await rib(p); ok(r.tabs === SEVEN && !r.now, 'seven tabs', r); ok(!/All tools|Workspace/.test(r.ends), 'and no list of workspaces beside them', r.ends);
  for (const n of SEVEN.split(' ')) { await tab(p, n); r = await rib(p); ok(r.on === n && r.n > 3 && !r.twice.length && !r.off.length && new Set(r.titles).size === r.titles.length && !r.cut, n + ': each tool once, all of them work, each panel once', r); await shot(n); }
  await tab(p, 'Draw'); await press(p, 's:circle'); ok((await st(p)).tool === 'circle', 'Draw: Circle', await st(p)); await p.keyboard.press('Escape'); await w(250); await p.keyboard.press('Escape');
  await sel(p, [a]); const n0 = (await st(p)).n; await tab(p, 'Modify'); await press(p, 'm:dup'); ok((await st(p)).n === n0 + 1, 'Modify: Copy');
  await tab(p, 'Annotate'); await press(p, 'bim:text'); ok((await st(p)).tool === 'text', 'Annotate: Text', await st(p)); await p.keyboard.press('Escape'); await w(250); await p.keyboard.press('Escape');
  const n1 = (await st(p)).n; await tab(p, 'Site'); await press(p, 'box'); await p.getByRole('button', { name: 'OK', exact: true }).last().click(); await w(900); ok((await st(p)).n === n1 + 1, 'Site: Box'); await tab(p, 'View'); await press(p, 'v:front'); await w(500); ok((await st(p)).flat, 'View: Front');
  await tab(p, 'Project'); await press(p, 'bim:layers'); ok(await p.evaluate(() => document.getElementById('a3d-shell').getAttribute('data-tab')) === 'layers', 'Project: Layers'); await tab(p, 'Project'); await press(p, 'bim:levels'); ok(await p.evaluate(() => document.getElementById('a3d-shell').getAttribute('data-tab') === 'browser' && document.getElementById('a3d-storeys').getClientRects().length > 0), 'Project: Levels, in the list');
  await tab(p, 'Build'); await press(p, 'bim:grid'); await p.waitForFunction(() => document.querySelectorAll('#a3d-ribbon [data-ribbim]').length > 10, null, { timeout: 60000 }).catch(() => {}); ok(/^Architecture/.test((await rib(p)).tabs), 'Build: Grid opens the Building view, as its button has done', await rib(p));
});
part('app', async (p, ok, shot) => {
  await town(p, [[0, 0, 12, 10, 9]]); await p.locator('.a3d-ll-go', { hasText: /^Civil/ }).click(); await p.waitForFunction(() => document.querySelectorAll('#a3d-ribbon [data-ribciv]').length > 5, null, { timeout: 60000 }).catch(() => {}); await w(500);
  let r = await rib(p); ok(r.tabs === SEVEN + ' Civil' && r.on === 'Civil' && r.now === 'Civil' && r.n > 5, 'Civil open: its own tab, last and marked', r); await shot('civil');
  await p.locator('#a3d-ribbon .a3d-rib-tab', { hasText: 'Site' }).click(); await w(900); ok(!(await p.locator('.a3d-cca').isVisible().catch(() => false)), 'a tab of ours leads back to the model'); await allTools(p); r = await rib(p); ok(r.tabs === SEVEN && r.on === 'Site', 'and Civil\'s tab is gone', r);
  await p.keyboard.press('Escape'); await w(200); if (!(await p.locator('.a3d-ll-go', { hasText: /^Building/ }).isVisible())) await p.locator('#a3d-rail [data-tab="browser"]').click(); await w(400);
  await p.locator('.a3d-ll-go', { hasText: /^Building/ }).click(); await p.waitForFunction(() => document.querySelectorAll('#a3d-ribbon [data-ribbim]').length > 10, null, { timeout: 60000 }).catch(() => {}); await w(500); r = await rib(p); ok(/^Architecture/.test(r.tabs) && !/Civil|Takeoff|Parts/.test(r.tabs), 'Building has its own ribbon, without the other apps\' tabs', r.tabs); await shot('building');
});
part('pin', async (p, ok, shot) => {
  await town(p, [[0, 0, 12, 10, 9]]); await allTools(p); await tab(p, 'Modify'); await p.locator('#a3d-ribbon [data-cs="full"]').click(); await w(900); let r = await rib(p); ok(/^Architecture Structure Drafting/.test(r.tabs) && r.tabs.split(' ').length > 12 && /All tools/.test(r.ends) && r.n > 3, 'pinned, the full screen has the tabs and the workspaces it had', r); await shot('full');
  await p.locator('#a3d-ribbon .a3d-rib-tab', { hasText: 'Structure' }).click(); await w(300); await p.locator('#a3d-ribbon [data-cs="clean"]').click(); await w(900); await allTools(p); r = await rib(p); ok(r.tabs === SEVEN && r.on === 'Build', 'back on the clean one, Structure is in Build', r);
  await p.keyboard.press('Control+k'); await w(400); await p.keyboard.type('rebar'); await w(500); ok(/not built yet/i.test(await p.evaluate(() => document.getElementById('a3d-cmdpal').textContent)), 'Find says of a tool that is not drawn that it is not built yet', await p.evaluate(() => document.getElementById('a3d-cmdpal').textContent.slice(0, 200)));
});
part('widths', async (p, ok, shot) => {
  await town(p, [[0, 0, 12, 10, 9]]); for (const W of [1920, 1440, 1280, 1100, 1024]) { await p.setViewportSize({ width: W, height: 800 }); await w(500); await p.mouse.click(W / 2, 780).catch(() => {}); await allTools(p); for (const n of ['Build', 'Modify', 'Project']) { await tab(p, n); const r = await rib(p); const over = await p.evaluate(() => { const b = document.querySelector('.a3d-rib-panels'); return b.scrollWidth - b.clientWidth; }); ok(!r.cut && over <= 1 && r.tabs === SEVEN, W + ': ' + n + ' fits', { r, over }); } await shot('w' + W); }
});
const TOUCH = { hasTouch: true, isMobile: true };
part('phone', async (p, ok, shot) => {
  await town(p, [[0, 0, 12, 10, 9]]); await p.locator('#a3d-ctools [data-cs="all"]').tap(); await w(600);
  const r = await p.evaluate(() => ({ c: [...document.querySelectorAll('.a3d-rkcat[data-rkcat^="tool:"]')].map((e) => e.firstChild.textContent).join(' '), off: document.querySelectorAll('.a3d-rktool.off').length })); ok(r.c === SEVEN && !r.off, 'the tools\' sheet has the same seven', r); await shot('sheet');
  const rows = () => p.evaluate(() => [...document.querySelectorAll('.a3d-rktool')].filter((e) => e.getClientRects().length).map((e) => e.dataset.rkact)); let L = await rows(); ok(new Set(L).size === L.length && L.length > 60, 'All lists each tool once', L.length);
  await p.locator('.a3d-rkcat', { hasText: 'Modify' }).tap(); await w(300); L = await rows(); ok(L.includes('bim:trim') && L.includes('m:dup'), 'Modify lists all of its own', L); await p.locator('.a3d-rkcat', { hasText: 'Draw' }).first().tap(); await w(300); L = await rows(); ok(L.includes('s:poly'), 'Draw too', L);
  await p.locator('.a3d-rkrow:visible .a3d-rkrun[data-a3dr="s:circle"]').tap(); await w(500); ok((await st(p)).tool === 'circle', 'a tool by a finger', await st(p));
}, { viewport: { width: 390, height: 844 }, ...TOUCH });
part('light', async (p, ok, shot) => { await town(p, [[0, 0, 12, 10, 9]]); await p.evaluate(() => document.body.classList.add('light-theme')); await tab(p, 'Draw'); ok((await rib(p)).on === 'Draw', 'in the light look'); await shot('draw'); });

const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts), queue = want.slice();
async function lane() {
  for (let n; (n = queue.shift());) {
    const out = [], ok = (c, m, x) => { all++; if (!c) bad++; out.push((c ? '  ok   ' : '  FAIL ') + m + (!c && x !== undefined ? '  ' + JSON.stringify(x).slice(0, 700) : '')); };
    const { page: p, errs, shot, close } = await open(parts[n].ctx); p.setDefaultTimeout(8000);
    try { await parts[n](p, ok, (s) => shot('408_' + n + '_' + s)); ok(!errs.length, 'no page errors', errs); } catch (e) { ok(false, 'ran to the end', String(e.message || e).slice(0, 500)); }
    await close(); console.log(n + '\n' + out.join('\n'));
  }
}
await Promise.all([lane(), lane(), lane()]);
console.log((all - bad) + ' of ' + all + ' pass'); process.exit(bad ? 1 : 0);
