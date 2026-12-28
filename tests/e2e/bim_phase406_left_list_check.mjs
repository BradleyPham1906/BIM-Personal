/* V406: the left panel, a rail with names, one head for its five panels and the project's one list (docs/work-orders/v406/SPEC.md). Parts run side by side.
   node tests/e2e/bim_phase406_left_list_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { open, w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town } from './helpers/masses.mjs';
let bad = 0, all = 0;
const parts = {}, part = (n, f) => { parts[n] = f; };
const list = (p) => p.evaluate(() => {
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; }, t = document.querySelector('.a3d-tree'), P = t.getBoundingClientRect(), H = [];
  t.querySelectorAll('.a3d-ll-hd,.a3d-ll-row,.a3d-st-row').forEach((e) => { if (!seen(e)) return; const q = (s) => e.querySelector(s), r = e.getBoundingClientRect();
    if (e.classList.contains('a3d-ll-hd')) H.push({ id: e.dataset.llh, n: q('b').textContent, c: q('.a3d-bcount').textContent, open: q('[aria-expanded]').getAttribute('aria-expanded') === 'true', adds: [...e.querySelectorAll('[data-lladd],[data-st="more"]')].length, r: [] });
    else H[H.length - 1].r.push({ n: (q('.a3d-bname') || q('b') || q('input')).textContent, on: e.classList.contains('on'), out: r.right > P.right + 1 }); });
  return H;
});
const heads = async (p) => (await list(p)).map((h) => h.n + ' ' + h.c);
const get = async (p, id) => (await list(p)).find((h) => h.id === id) || { r: [] };
const hd = (p, id) => p.locator('[data-a3dbgrp="' + id + '"].a3d-ll-nm');
const rail = (p) => p.evaluate(() => [...document.querySelectorAll('#a3d-rail .a3d-railbtn')].filter((b) => b.getBoundingClientRect().width > 1).map((b) => ({ n: b.dataset.short, after: getComputedStyle(b, '::after').content.replace(/"/g, ''), w: b.getBoundingClientRect().width })));
const NAMES = ['Project', 'Layers', 'Library', 'Analyze', 'Present', 'Settings'];

part('rail', async (p, ok, shot) => {
  await town(p, [[0, 0, 30, 16, 12.4]]);
  const R = await rail(p); ok(JSON.stringify(R.map((r) => r.after)) === JSON.stringify(NAMES), 'six names, in this order', R); ok(await p.evaluate(() => document.getElementById('a3d-rail').offsetWidth) === 64, 'the rail is 64 wide');
  for (const [i, t] of ['browser', 'layers', 'assets', 'analyze', 'presentation'].entries()) {
    if (i) await p.locator('#a3d-rail [data-tab="' + t + '"]').click(); await w(700);
    const h = await p.evaluate(() => { const e = document.querySelector('#a3d-leftpanel .a3d-projhead'), r = e.getBoundingClientRect(), s = [...document.querySelectorAll('#a3d-leftpanel input')].filter((x) => /search/i.test(x.placeholder) && x.getBoundingClientRect().width)[0], q = s && s.getBoundingClientRect(), P = document.getElementById('a3d-leftpanel');
      return { t: e.querySelector('.a3d-projtitle').textContent, top: Math.round(r.top), h: Math.round(r.height), s: s ? [Math.round(q.left - r.left), Math.round(q.height), Math.round(r.right - q.right)] : null, wide: P.scrollWidth - P.clientWidth, edge: Math.abs(P.getBoundingClientRect().right - document.getElementById('acad3d').getBoundingClientRect().left) }; });
    ok(h.t === NAMES[i] && h.h === 40 && h.top === 52, NAMES[i] + ': the same head, with its name', h); ok(!h.s || (h.s[0] === 12 && h.s[1] === 32), NAMES[i] + ': its search in the same place', h); ok(h.wide <= 0 && h.edge <= 1, NAMES[i] + ': nothing wider than the panel, the drawing beside it', h); await shot(t);
  }
  await p.locator('#a3d-leftpanel .a3d-panelcollapse').click(); await w(400); ok(await p.evaluate(() => Math.round(document.getElementById('acad3d').getBoundingClientRect().left)) === 64, 'shut, the drawing starts at the rail');
  await p.locator('#a3d-rail [data-tab="browser"]').click(); await w(400); const a = await p.evaluate(() => window.__a3dShellAudit ? window.__a3dShellAudit() : { ok: true, unclaimed: [] }); ok(a.ok, 'every button of the panel is accounted for', a.unclaimed);
});
part('list', async (p, ok, shot) => {
  await town(p, [[0, 0, 30, 16, 12.4]]); await w(400);
  let H = await list(p); ok(JSON.stringify(H.map((h) => h.n)) === JSON.stringify(['Storeys', 'Views', 'Sheets', 'Schedules', 'Families']), 'five heads in one order', H.map((h) => h.n)); ok(H[0].c === '4' && H[0].r.length === 4, 'the storeys under theirs', H[0]);
  ok(H.map((h) => h.adds).join() === '1,1,1,0,1', 'one Add where something can be added', H.map((h) => h.adds)); ok(H.flatMap((h) => h.r).filter((r) => r.n === 'Project model').length === 1, 'Project model once'); ok(H[1].r[0].on, 'and it is the one open', H[1].r); ok(!H.some((h) => h.r.some((r) => r.out)), 'no row is wider than the panel'); await shot('list');
  await p.locator('.a3d-ll-go', { hasText: 'Front Elevation' }).click(); await w(700); let V = await get(p, 'views'); ok(V.r.filter((r) => r.on).map((r) => r.n).join() === 'Front Elevation', 'a view pressed is the one marked', V.r);
  await p.locator('.a3d-ll-go', { hasText: 'Project model' }).click(); await w(900); V = await get(p, 'views'); ok(V.r.filter((r) => r.on).map((r) => r.n).join() === 'Project model' && !(await p.evaluate(() => window.__a3dState().flat)), 'back to the model', V.r);
  await p.locator('[data-lladd="view"]').click(); await w(300); await p.locator('#a3d-filedlg input').fill('From the street'); await p.keyboard.press('Enter'); await w(700); V = await get(p, 'views'); ok(V.c === '14' && V.r[1].n === 'From the street', 'Views\' Add keeps this view', V); await shot('view');
  const v = V.r[1].n; await p.locator('.a3d-ll-row', { hasText: v }).hover(); await p.locator('.a3d-ll-row', { hasText: v }).locator('.a3d-bdel').click(); await w(500); ok((await get(p, 'views')).c === '13', 'and it is taken away', await heads(p));
  await hd(p, 'views').click(); await w(300); V = await get(p, 'views'); ok(!V.open && !V.r.length && V.c === '13', 'shut, a head keeps its count', V);
  await hd(p, 'schedules').click(); await w(400); V = await get(p, 'schedules'); ok(V.open && V.r.length === Number(V.c), 'the schedules', V); await p.locator('.a3d-ll-go[data-a3dbsched]').first().click(); await w(500); ok(await p.locator('#a3d-schedwrap').isVisible(), 'a schedule opens'); await shot('schedule'); await p.locator('#a3d-schedclose').click();
  await p.locator('[data-lladd="family"]').click(); await w(300); ok((await p.locator('#a3d-ltmenu button').allTextContents()).length === 2, 'Families\' Add: from the selection, or a model'); await shot('family'); await p.keyboard.press('Escape'); await p.mouse.click(900, 300); await w(300);
  await p.locator('[data-lladd="sheet"]').click(); await w(500); ok(await p.locator('.a3d-dlg').count() === 1, 'Sheets\' Add asks for the sheet'); await shot('sheet'); const go = p.locator('.a3d-dlg button').filter({ hasText: /^(Create|OK|Add|New)/ }).first(); await go.click(); await w(1200); await p.locator('#a3d-rail [data-tab="browser"]').click(); await w(600); ok((await get(p, 'sheets')).c === '1', 'and it is in the list', await heads(p));
});
part('storeys', async (p, ok, shot) => {
  let H = await get(p, 'storeys'); ok(H.c === '1', 'a new project has one storey', H); await p.locator('[data-st="more"]').click(); await w(300); await p.locator('#a3d-st-h').fill("10'2 1/16"); await p.locator('[data-st="add"]').click(); await w(500);
  H = await get(p, 'storeys'); ok(H.c === '2', 'one more', H); const f = p.locator('#a3d-storeys input.a3d-st-h').first(), m = await f.getAttribute('data-unm'); ok(await f.inputValue() === '10\'-2"' && /1\/16/.test(await f.getAttribute('title')), 'its height to the inch, the whole of it in its title', [await f.inputValue(), await f.getAttribute('title')]);
  await f.click(); await p.keyboard.press('Tab'); await w(400); ok(await p.locator('#a3d-storeys input.a3d-st-h').first().getAttribute('data-unm') === m, 'looked at and left, it is as it was');
  await p.locator('#a3d-storeys [data-st="menu"]').first().click(); await w(300); await p.locator('#a3d-objmenu button', { hasText: 'Rename' }).click(); await w(200); await p.keyboard.type('Offices'); await p.keyboard.press('Enter'); await w(500); ok((await get(p, 'storeys')).r[0].n === 'Offices', 'renamed in the list'); await shot('storeys');
  await p.locator('#a3d-st-which').selectOption('new'); await w(600); H = await get(p, 'storeys'); ok(H.c === '1' && await p.locator('#a3d-st-which option').count() === 3, 'a new building, from the list of buildings', H);
  await hd(p, 'storeys').click(); await w(400); H = await get(p, 'storeys'); ok(!H.open && !H.r.length && H.c === '1', 'the storeys shut', H);
});
part('search', async (p, ok, shot) => {
  await town(p, [[0, 0, 30, 16, 12.4]]); await hd(p, 'schedules').click(); const q = p.locator('#a3d-bsearch'); await q.fill('level'); await w(500);
  let H = await list(p); ok(H.length === 2 && H[0].r.length === 4 && H[1].r.map((r) => r.n).join() === 'Areas by Level', '"level" keeps the storeys and one schedule, each under its head', H); await shot('level');
  await q.fill('MODEL'); await w(500); H = await list(p); ok(H.length === 1 && H[0].id === 'views' && H[0].r.map((r) => r.n).join() === 'Project model,3D model', 'capitals do not matter', H);
  await q.fill('zzz'); await w(500); ok(!(await list(p)).length && /Nothing/.test(await p.locator('.a3d-ll-none').textContent()), 'nothing found is said'); await shot('none');
  await q.fill(''); await w(500); ok((await list(p)).length === 5, 'cleared, all of it');
});
part('keys', async (p, ok, shot) => {
  await town(p, [[0, 0, 30, 16, 12.4]]); await p.locator('#a3d-bsearch').focus(); await p.keyboard.press('Tab'); ok(await p.evaluate(() => document.activeElement.dataset.a3dbgrp) === 'storeys', 'from the search to the first head');
  await hd(p, 'sheets').focus(); await p.keyboard.press('Enter'); await w(400); ok((await get(p, 'sheets')).open && await p.evaluate(() => document.activeElement.dataset.a3dbgrp) === 'sheets', 'Enter opens it and stays on it'); await shot('focus');
  await p.locator('.a3d-ll-go', { hasText: 'Left Elevation' }).focus(); await p.keyboard.press('Enter'); await w(700); ok((await get(p, 'views')).r.find((r) => r.on)?.n === 'Left Elevation' && /Left/.test(await p.evaluate(() => document.activeElement.textContent)), 'a view by Enter');
});
part('full', async (p, ok, shot) => {
  await p.evaluate(() => window.__a3dScreen('full')); await w(800);
  const r = await p.evaluate(() => ({ g: [...document.querySelectorAll('#a3d-browser .a3d-bgrp .a3d-blabel')].map((e) => e.textContent), w: document.getElementById('a3d-rail').offsetWidth, o: [...document.querySelectorAll('#a3d-rail .a3d-railbtn')].map((b) => b.dataset.tab).slice(0, 5).join(), b: [...document.querySelectorAll('.a3d-palhd2 .a3d-palbtn')].filter((e) => e.getBoundingClientRect().width).length }));
  ok(r.g[0] === 'Workspaces' && r.g.includes('Classifications') && r.w === 54 && r.o === 'layers,presentation,browser,assets,analyze' && r.b >= 6, 'the full screen has its browser as it was', r); await shot('full');
});
part('light', async (p, ok, shot) => { await town(p, [[0, 0, 30, 16, 12.4]]); await p.evaluate(() => document.body.classList.contains('light-theme') || document.querySelector('[data-csm="cs:theme"]')?.click()); await p.evaluate(() => document.body.classList.add('light-theme')); await w(500); await shot('light'); ok((await list(p)).length === 5, 'the light look'); });
const TOUCH = { hasTouch: true, isMobile: true };
const small = (n, view) => { part(n, async (p, ok, shot) => {
  await town(p, [[0, 0, 30, 16, 12.4]]); if (!(await p.locator('#a3d-rail').isVisible())) { await p.locator('#a3d-cbar [data-cs="panel"]').tap(); await w(500); }
  const R = await rail(p); ok(JSON.stringify(R.map((r) => r.after)) === JSON.stringify(NAMES), 'the six names', R); await shot('rail');
  if (!(await p.locator('#a3d-bsearch').isVisible())) { await p.locator('#a3d-rail [data-tab="browser"]').tap(); await w(600); }
  ok((await list(p)).length === 5, 'the list', await list(p)); const s = await p.evaluate(() => [...document.querySelectorAll('.a3d-tree .a3d-ll-nm,.a3d-tree .a3d-ll-go,.a3d-tree .a3d-st-go,.a3d-tree .a3d-ll-add')].filter((e) => e.getBoundingClientRect().width).map((e) => Math.round(e.getBoundingClientRect().height)).filter((h) => h < 40).length); ok(!s, 'every row is big enough for a finger', s); await shot('list');
  await p.locator('.a3d-ll-go', { hasText: 'Front Elevation' }).tap(); await w(800); ok(await p.evaluate(() => window.__a3dState().flat), 'a view by a finger');
}); parts[n].ctx = { viewport: view, ...TOUCH }; };
small('phone', { width: 390, height: 844 }); small('tablet', { width: 820, height: 1180 });

const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts), queue = want.slice();
async function lane() {
  for (let n; (n = queue.shift());) {
    const out = [], ok = (c, m, x) => { all++; if (!c) bad++; out.push((c ? '  ok   ' : '  FAIL ') + m + (!c && x !== undefined ? '  ' + JSON.stringify(x).slice(0, 700) : '')); };
    const { page: p, errs, shot, close } = await open(parts[n].ctx); p.setDefaultTimeout(8000);
    try { await parts[n](p, ok, (s) => shot('406_' + n + '_' + s)); ok(!errs.length, 'no page errors', errs); } catch (e) { ok(false, 'ran to the end', String(e.message || e).slice(0, 500)); }
    await close(); console.log(n + '\n' + out.join('\n'));
  }
}
await Promise.all([lane(), lane(), lane()]);
console.log((all - bad) + ' of ' + all + ' pass'); process.exit(bad ? 1 : 0);
