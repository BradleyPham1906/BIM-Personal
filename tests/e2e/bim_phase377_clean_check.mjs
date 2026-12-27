/* bim_phase377_clean_check.mjs -- V377 (docs/work-orders/v377/SPEC.md): the clean screen shows less, and everything is still reached.
     node tests/e2e/bim_phase377_clean_check.mjs [part ...]      SHOTS=dir keeps the pictures. The parts run three at a time. */
import { go } from './helpers/places.mjs';
import { open, w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const scr = (p) => p.evaluate(() => window.__a3dScreen());
const seen = (p, s) => p.evaluate((q) => { const e = document.querySelector(q); if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && r.bottom > 0 && r.right > 0 && r.left < innerWidth && r.top < innerHeight; }, s);
const cs = (p, k) => p.locator(`[data-cs="${k}"]:visible`).first().click();
const item = async (p, id) => { await go(p, id); };
const tool = async (p, t) => { await p.locator('#a3d-ctools button:not(.a3d-cgrip,.a3d-ctv)', { hasText: new RegExp('^' + t + '$') }).click(); await w(300); };
const step = async (p, k) => { await p.locator(`#a3d-path [data-pa="${k}"]`).click(); await w(250); };
const names = (p) => p.evaluate(() => [...document.querySelectorAll('#a3d-ctools button:not(.a3d-cgrip,.a3d-ctv)')].filter((b) => b.getClientRects().length).map((b) => b.textContent));
const objs = (p) => p.evaluate(() => window.__a3dState().objs.map((o) => o.id));
const sel = async (p, a) => { await p.evaluate((x) => { window.__a3dSelectFor(x); }, a); await w(700); };   /* the hook does not paint: the screen's own half second */
const again = async (p) => { await p.reload(); await p.waitForFunction(() => window.__a3dScreen && window.__a3dMass); await p.evaluate(() => window.__a3dEnter && window.__a3dEnter()); await w(1200); };
const drawMass = async (p) => { await step(p, 'mass'); await p.locator('#a3d-pacard button', { hasText: 'Draw a mass' }).click(); await w(900); await p.keyboard.press('Escape'); await w(300); };
const count = (p) => p.evaluate(() => {
  const on = (e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) return false; const t = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.x + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.y + r.height / 2))); return !!t && (t === e || e.contains(t)); };
  const C = [...document.querySelectorAll('button,a[href],input,select,textarea,[role=button],[role=tab],[role=menuitem]')].filter(on);
  return { n: C.filter((e) => !e.matches('.a3d-ll-go')).length, small:   /* V406: the rows of the project's list are buttons now, for the keyboard; they were rows before, not counted */ C.filter((e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) < 24; }).map((e) => e.id || e.className || e.textContent), top: document.getElementById('a3d-canvas').getBoundingClientRect().y / innerHeight };
});
const over = (p, a, b) => p.evaluate(([x, y]) => { const A = document.querySelector(x), B = document.querySelector(y); if (!A || !B) return false; const q = A.getBoundingClientRect(), r = B.getBoundingClientRect(); return q.width > 0 && r.width > 0 && q.left < r.right && r.left < q.right && q.top < r.bottom && r.top < q.bottom; }, [a, b]);

part('first', async (p, ok, shot) => {
  const c = await count(p); await shot('first'); ok(c.n <= 60, 'no more than 60 controls on the first screen, the rows of the project's list apart (45 before V389 left the panel open)', c.n); ok(c.top < 0.08, 'less than 8 % above the drawing', c.top); ok(!c.small.length, 'none under 24 px', c.small);
  for (const s of ['#a3d-ribbon', '#acad-qat', '#acad-doctabs', '#a3d-right', '#a3d-cnums']) ok(!(await seen(p, s)), s + ' is put away'); for (const s of ['#a3d-rail', '#a3d-leftpanel']) ok(await seen(p, s), s + ' is there from the start (V389)');
  ok(!(await seen(p, '#a3d-cnote')), 'a new person is told nothing about an old screen');
  await drawMass(p); const id = (await objs(p))[0]; ok(!!id, 'a mass in two presses'); ok(await seen(p, '#a3d-cnums .a3d-cnum'), 'the numbers are in the corner'); const m = await p.evaluate(() => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(); return [q.x + q.width * .4, q.y + q.height * .7]; });
  await p.mouse.click(m[0], m[1]); await w(150); ok(await seen(p, '#a3d-right'), 'a click on it opens Properties at once'); await shot('selected');
  ok(await seen(p, '#a3d-right'), 'Properties shows for what is selected'); ok(!(await over(p, '#a3d-right', '#a3d-ctools')), 'clear of the tools'); ok(!(await over(p, '#a3d-right', '#a3d-navbar')), 'and of the zoom buttons'); ok(!(await over(p, '#a3d-cnums', '#a3d-right')), 'and of the numbers');
  const k = await p.evaluate(() => document.getElementById('a3d-ckeys').innerText); ok(/Arrows.*move/s.test(k) && /Delete/.test(k), 'the line below says the keys that work', k);
  await p.locator('#a3d-rminbtn').click(); await w(200); ok(!(await seen(p, '#a3d-right')), 'shut by its own button'); await sel(p, []); await sel(p, [id]); ok(await seen(p, '#a3d-right'), 'back for the next selection'); await sel(p, []); ok(!(await seen(p, '#a3d-right')), 'gone with it');
  await p.locator('#a3d-cnums .a3d-cnum').first().click(); await w(200); ok(await seen(p, '#a3d-pacard table'), 'the numbers open against their limits'); await shot('numbers'); await p.keyboard.press('Escape');
  await p.evaluate(() => document.body.classList.add('light-theme')); await sel(p, [id]); await shot('light');
});
part('steps', async (p, ok, shot) => {
  await drawMass(p); const seenTools = {}, T = await p.evaluate(() => { window.__said = []; new MutationObserver(() => document.querySelectorAll('[class*="toast"],[id*="toast"]').forEach((e) => { const s = e.innerText.trim(); if (s && !window.__said.includes(s)) window.__said.push(s); })).observe(document.body, { childList: true, subtree: true, characterData: true }); return 1; });
  void T;
  for (const s of ['site', 'mass', 'building', 'analyze', 'present']) {
    await step(p, s); ok(await seen(p, '#a3d-pacard'), s + ': its card opens'); ok((await scr(p)).step === s, s + ' is the step in use'); await p.keyboard.press('Escape');
    const L = await names(p); seenTools[s] = L; ok(L.length > 5 && L.length <= 10 && L[L.length - 1] === 'All tools', s + ': nine tools at most, then All tools', L);
  }
  ok(new Set(Object.values(seenTools).map((x) => x.join())).size === 5, 'each step has its own');
  await step(p, 'building'); await p.keyboard.press('Escape'); await tool(p, 'Measure'); ok(await p.evaluate(() => document.querySelector('#a3d-ctools .on').textContent) === 'Measure', 'the tool in use is lit'); await p.keyboard.press('Escape'); await w(150); await p.evaluate(() => window.__a3dCommandRun('cmd:LINE')); await w(300); const r = await p.evaluate(() => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(); return [q.x + q.width * .4, q.y + q.height * .4]; });
  await p.mouse.click(r[0], r[1]); await p.mouse.move(r[0] + 90, r[1] + 20); await w(200); const k = await p.evaluate(() => document.getElementById('a3d-ckeys').innerText.replace(/\s+/g, ' ')); ok(/Enter finish/.test(k) && /U last point/.test(k), 'and the keys it takes are named', k); await shot('line-tool'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await w(200);
  ok(await p.evaluate(() => document.querySelector('#a3d-ctools .on').textContent) === 'Select', 'then Select again');
});
/* every tool of every step pressed on a project with a mass: it starts, and says nothing went wrong */
for (const s of ['site', 'mass', 'building', 'analyze', 'present']) part('tools-' + s, async (p, ok) => {
  const L = (await (async () => { await drawMass(p); await step(p, s); await p.keyboard.press('Escape'); return names(p); })()).slice(0, -1), warn = []; p.on('console', (m) => { if (m.type() === 'warning' && /clean screen|could not run/i.test(m.text())) warn.push(m.text()); });
  for (const t of L) {
    if (!(await names(p)).includes(t)) { await step(p, s); await p.keyboard.press('Escape'); await w(200); }   /* Zoning's board is in Analyze: back to this step */
    if (!(await names(p)).includes(t)) { ok(false, 'the tools are back after ' + t); break; }
    const a = await p.evaluate(() => document.body.innerText.length + '|' + document.body.className + '|' + document.querySelectorAll('.a3d-review,.open,dialog').length); await tool(p, t); await w(500);
    const b = await p.evaluate(() => document.body.innerText.length + '|' + document.body.className + '|' + document.querySelectorAll('.a3d-review,.open,dialog').length); ok(t === 'Select' || t === 'Every analysis' || a !== b, t + ' does something');
    if ((await scr(p)).app) { await p.locator('.a3d-cback').click(); await w(600); }
    for (let i = 0; i < 3; i++) await p.keyboard.press('Escape'); await w(150);
    await p.evaluate(() => { document.querySelectorAll('.a3d-review [data-close],.a3d-dlgwrap.open [data-cancel],.a3d-dlg [data-x]').forEach((e) => e.click()); }); await w(150);
    if (!(await p.evaluate(() => { const e = document.querySelector('#a3d-ctools button'), q = e.getBoundingClientRect(), t = document.elementFromPoint(q.x + 8, q.y + 8); return !!t && !!t.closest('#a3d-ctools'); }))) { await again(p); await step(p, s); await p.keyboard.press('Escape'); }
  }
  ok(!warn.length, 'nothing failed to start', warn);
});
part('all-tools', async (p, ok, shot) => {
  const rect = () => p.evaluate(() => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(); return [q.x, q.y, q.width, q.height].map(Math.round).join(); }), r0 = await rect();
  await cs(p, 'all'); await w(300); await shot('all-tools'); ok(await seen(p, '#a3d-ribbon'), 'the ribbon opens'); ok(await rect() === r0, 'over the drawing, which does not move'); const tabs = await p.evaluate(() => document.querySelectorAll('#a3d-ribbon .a3d-rib-tab').length); ok(tabs === 16, 'with all its tabs', tabs);
  await p.locator('#a3d-ribbon .a3d-rib-tab', { hasText: 'Massing' }).click(); await w(200); ok(await seen(p, '#a3d-ribbon'), 'a tab keeps it open'); await p.locator('#a3d-ribbon .a3d-rib-tab', { hasText: 'Drafting' }).click(); await w(200);
  await p.locator('#a3d-ribbon .a3d-rib-tool', { hasText: /^Polyline$/ }).click(); await w(300); ok(!(await seen(p, '#a3d-ribbon')), 'a tool closes it'); ok(/Esc/.test(await p.evaluate(() => document.getElementById('a3d-ckeys').innerText)), 'and runs'); await p.keyboard.press('Escape');
  await cs(p, 'all'); await w(200); await p.keyboard.press('Escape'); await w(200); ok(!(await seen(p, '#a3d-ribbon')), 'Esc closes it'); await cs(p, 'all'); await w(200); await p.mouse.click(700, 480); await w(200); ok(!(await seen(p, '#a3d-ribbon')), 'a press outside too');
  await cs(p, 'all'); await w(200); await cs(p, 'full'); await w(500); await shot('pinned'); ok((await scr(p)).mode === 'full', 'pinned'); for (const s of ['#a3d-ribbon', '#acad-qat', '#acad-doctabs', '#a3d-rail', '#a3d-leftpanel', '#a3d-right']) ok(await seen(p, s), s + ' stands as before'); ok(!(await seen(p, '#a3d-cbar')) && !(await seen(p, '#a3d-ctools')), 'without the clean bars'); ok(await p.evaluate(() => !!document.querySelector('#acad-shell > #a3d-path [data-pa="site"]')), 'the path where it stood');
  await again(p); ok((await scr(p)).mode === 'full', 'and stays pinned'); await cs(p, 'clean'); await w(400); ok((await scr(p)).mode === 'clean' && await rect() === r0, 'one press back to the clean screen', await rect());
});
part('menu', async (p, ok, shot) => {
  await cs(p, 'menu'); await shot('menu'); const F = await p.evaluate(() => { const m = document.getElementById('a3d-cmenu').getBoundingClientRect(); return m.right <= innerWidth && m.bottom <= innerHeight; }); ok(F, 'the Menu fits'); await p.keyboard.press('Escape'); ok(!(await seen(p, '#a3d-cmenu')), 'Esc closes it');
  await item(p, 'tab:browser'); ok(!(await seen(p, '#a3d-leftpanel')) && await seen(p, '#a3d-rail'), 'the panel shut, its strip stays (V389)');
  for (const t of ['browser', 'layers', 'presentation', 'assets']) { await item(p, 'tab:' + t); ok(await seen(p, '#a3d-leftpanel') && await p.evaluate(() => document.getElementById('a3d-shell').getAttribute('data-tab')) === t, t + ' opens'); }
  await item(p, 'tab:layers'); await shot('panel'); await again(p); ok(await seen(p, '#a3d-leftpanel'), 'a panel opened is open next time'); await item(p, 'tab:' + await p.evaluate(() => document.getElementById('a3d-shell').getAttribute('data-tab'))); ok(!(await seen(p, '#a3d-leftpanel')), 'its name again shuts it'); await again(p); ok(!(await seen(p, '#a3d-leftpanel')), 'and that is kept');
  for (const t of ['appear', 'snaps', 'units', 'help']) { await item(p, 'rail:' + t); const q = await p.evaluate(() => { const e = document.getElementById('a3d-rupop'), r = e.getBoundingClientRect(); return e.classList.contains('open') && r.width > 0 && r.left >= 0 && r.top >= 40 - (e.getAttribute('data-for') === 'help' ? 40 : 0) && r.right <= innerWidth && r.bottom <= innerHeight; }); ok(q, t + ' opens on the screen'); await p.keyboard.press('Escape'); await p.mouse.click(700, 300); await w(100); }
  await item(p, 'cs:props'); ok(await seen(p, '#a3d-right'), 'Properties stays open when asked for'); await again(p); ok(await seen(p, '#a3d-right'), 'next time too'); await item(p, 'cs:props'); ok(!(await seen(p, '#a3d-right')), 'until it is shut');
  await item(p, 'cs:line'); ok(await seen(p, '#a3d-stcoords') && !(await seen(p, '#a3d-pagetabs')) && await seen(p, '.a3d-hud'), 'the whole bottom line'); await shot('line'); await item(p, 'cs:line'); await w(150); ok(!(await seen(p, '#a3d-stcoords')), 'and the thin one');
  await item(p, 'cs:ui'); ok(await seen(p, '.a3d-uimenu:not(#a3d-uimenu)'), 'User interface opens its list'); await p.keyboard.press('Escape'); await p.mouse.click(700, 300);
  await item(p, 'cmd:HISTORY'); ok(await seen(p, '#a3d-right'), 'Versions open in Properties'); await p.locator('#a3d-rminbtn').click();
  await cs(p, 'settings'); await p.locator('#a3d-cmenu [data-cssel="role"]').selectOption('struct'); await w(500); await step(p, 'building'); await p.keyboard.press('Escape'); const L = await names(p); ok(L[1] === 'Column' && L[2] === 'Beam', 'what you do puts its tools first', L);
  await cs(p, 'projects'); ok(await seen(p, '#a3d-cmenu [data-csdoc]'), 'the projects open are listed'); await p.keyboard.press('Escape'); await item(p, 'cmd:NEW'); await w(900); await cs(p, 'projects'); ok(await p.locator('#a3d-cmenu [data-csdoc]').count() === 2, 'a new one is there'); await p.locator('#a3d-cmenu [data-csdoc]').first().click(); await w(500);
  await item(p, 'cs:home'); await w(400); await shot('home'); const top = await p.evaluate(() => Math.round(document.getElementById('acad-start').getBoundingClientRect().top)); ok(await seen(p, '#acad-start') && top === 52, 'Home opens under the bar', top);
});
part('app', async (p, ok, shot) => {
  await item(p, 'view:drawing'); await w(3500); await shot('app'); ok((await scr(p)).app && await seen(p, '#a3d-ribbon') && await p.locator('.a3d-review:visible').count() === 1, 'a sister app opens with its ribbon'); ok(await p.evaluate(() => document.querySelector('#a3d-ribbon .a3d-vt.on').textContent) === '2D drawing', 'on its own tab (V404: opened from Project, in its workspace)'); ok(!(await over(p, '#a3d-ribbon', '.a3d-review')), 'above its page'); ok(await p.evaluate(() => document.getElementById('a3d-cbar').getBoundingClientRect().bottom <= document.getElementById('a3d-ribbon').getBoundingClientRect().top + 1), 'under the bar');
  await p.locator('.a3d-cback').click(); await w(700); await shot('back'); ok(!(await scr(p)).app && !(await seen(p, '#a3d-ribbon')) && await seen(p, '#a3d-leftpanel') && await seen(p, '#a3d-ctools'), 'one press back to the clean screen');
  await item(p, 'view:building'); await w(4500); await shot('bim'); ok(await seen(p, '#a3d-ribbon') && !(await over(p, '#a3d-cbar', '#a3d-ribbon')), 'BIM the same'); await p.locator('.a3d-cback').click(); await w(500); ok(await seen(p, '#a3d-ctools'), 'and back');
});
part('told', async (p, ok, shot) => {
  await p.evaluate(() => { localStorage.removeItem('a3dScreen'); localStorage.setItem('a3d-workspace-v1', '{"cur":"all"}'); }); await again(p); await w(700); await shot('told'); ok((await scr(p)).mode === 'clean' && await seen(p, '#a3d-cnote'), 'who used the app before sees one line'); ok(/ribbon is under All tools/.test(await p.evaluate(() => document.getElementById('a3d-cnote').innerText)), 'that says where the ribbon is');
  await cs(p, 'told'); await again(p); await w(700); ok(!(await seen(p, '#a3d-cnote')), 'once');
});
part('phone', async (p, ok, shot) => {
  await shot('phone'); const c = await count(p); ok(!c.small.length, 'nothing under 24 px', c.small); ok(await p.evaluate(() => [...document.querySelectorAll('#a3d-cbar button,#a3d-ctools button')].filter((b) => b.getClientRects().length).every((b) => b.getBoundingClientRect().height >= 44)), '44 px to press'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.getElementById('a3d-cbar').scrollWidth <= innerWidth + 1), 'the bar fits');
  ok(await seen(p, '#a3d-rail') && !(await seen(p, '#a3d-tpal')), 'the bar at the bottom stays; the tools are one strip'); ok(!(await over(p, '#a3d-ctools', '#a3d-rail')) && !(await over(p, '#a3d-ctools', '#a3d-statusbar')), 'and covers neither');
  await p.locator('#a3d-path [data-pa="all"]').click(); await w(250); await shot('phone-steps'); await p.locator('#a3d-pacard .a3d-castep', { hasText: 'Mass' }).click(); await w(300); ok((await scr(p)).step === 'mass' && (await names(p)).includes('Draw a mass'), 'a step\'s name changes the tools'); await tool(p, 'Draw a mass'); await w(900); await p.keyboard.press('Escape'); await w(600); ok((await objs(p)).length === 1, 'and a tool runs'); await shot('phone-mass'); ok(await seen(p, '#a3d-cnums .a3d-cnum'), 'the numbers show');
  await tool(p, 'Pan'); ok(await p.evaluate(() => document.querySelector('#a3d-ctools [data-csm="cs:pan"]').classList.contains('on')), 'Pan holds'); await tool(p, 'Select');
  await cs(p, 'menu'); await shot('phone-menu'); ok(await p.evaluate(() => { const m = document.getElementById('a3d-cmenu').getBoundingClientRect(); return m.right <= innerWidth && m.bottom <= innerHeight; }), 'the Menu fits'); await p.keyboard.press('Escape'); await tool(p, 'All tools'); await w(300); ok(await seen(p, '#a3d-rupop.open'), 'All tools opens the tools\' sheet'); ok(await p.evaluate(() => { const s = document.getElementById('a3d-rupop'), l = s.querySelector('.a3d-rktool .a3d-rklab').getBoundingClientRect(), k = s.querySelector('.a3d-rkclose').getBoundingClientRect(); return s.scrollWidth <= s.clientWidth && l.width > 20 && k.right <= innerWidth; }), 'the list fits the phone, its close button in reach'); await shot('phone-all'); await p.keyboard.press('Escape'); await p.mouse.click(200, 300); await w(200);
  await item(p, 'cs:full'); await w(500); await shot('phone-full'); ok(!(await seen(p, '#a3d-cbar')) && await seen(p, '#a3d-tpal') && await seen(p, '#acad-doctabs'), 'the screen of before on a phone'); await p.evaluate(() => document.querySelector('[data-a3drumenu="appear"]').click()); await w(200); await p.locator('[data-a3druitem="appear:clean"]').click(); await w(400); ok(await seen(p, '#a3d-cbar'), 'and back, from Light or dark');
}, devices['iPhone 13']);
part('tablet', async (p, ok, shot) => {
  await shot('tablet'); await drawMass2(p); await shot('tablet-mass'); ok(!(await over(p, '#a3d-ctools', '#a3d-navbar')), 'the tools clear the zoom buttons'); await item(p, 'tab:layers'); await shot('tablet-panel'); ok(await seen(p, '#a3d-leftpanel'), 'a panel opens over the drawing'); await tap(p); await tool(p, 'All tools'); await shot('tablet-all'); ok(await seen(p, '#a3d-ribbon'), 'All tools is the ribbon');
}, devices['iPad (gen 7)']);
part('tablet-side', async (p, ok, shot) => { await shot('tablet-side'); const c = await count(p); ok(c.top < 0.08, 'less than 8 % above the drawing', c.top); await p.locator('#a3d-path [data-pa="site"]').click(); await w(200); ok(await seen(p, '#a3d-pacard'), 'the path opens'); }, devices['iPad (gen 7) landscape']);
const tap = async (p) => { await p.evaluate(() => { const s = document.getElementById('a3d-shellscrim'); if (s && s.getClientRects().length) s.click(); }); await w(300); };
const drawMass2 = async (p) => { await p.locator('#a3d-path [data-pa="all"]').click(); await w(200); await p.locator('#a3d-pacard .a3d-castep', { hasText: 'Mass' }).click(); await w(300); await tool(p, 'Draw a mass'); await w(900); await p.keyboard.press('Escape'); await w(600); };

const pick = process.argv.slice(2), todo = Object.keys(PARTS).filter((n) => !pick.length || pick.includes(n)); let bad = 0, all = 0;
const run = async (n) => {
  const { page, errs, shot, close } = await open(PARTS[n].ctx || {}), out = [], ok = (v, t, x) => { all++; if (!v) bad++; out.push((v ? '  ok   ' : '  FAIL ') + t + (v || x === undefined ? '' : '  ' + JSON.stringify(x))); };
  try { await PARTS[n].f(page, ok, shot); } catch (e) { ok(false, 'ran to the end', String(e).slice(0, 300)); await shot(n + '-stopped'); }
  ok(!errs.length, 'no page errors', errs); await close(); console.log(n + '\n' + out.join('\n'));
};
await Promise.all([0, 1, 2].map(async () => { while (todo.length) await run(todo.shift()); }));
console.log((all - bad) + ' of ' + all + ' pass'); process.exit(bad ? 1 : 0);
