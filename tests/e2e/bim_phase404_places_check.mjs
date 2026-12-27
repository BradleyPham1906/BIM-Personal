/* bim_phase404_places_check.mjs -- V404 (docs/work-orders/v404/SPEC.md): what each zone draws is read from the page and held to the map of places.js, step by step;
   then what moved is used from where it is now. SHOTS=dir keeps pictures.   node tests/e2e/bim_phase404_places_check.mjs [zones moved find tablet side phone] */
import { open, w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { loadEngine } from '../unit/helpers/engine.mjs';
import { go } from './helpers/places.mjs';
import { town, solids } from './helpers/masses.mjs';
const E = loadEngine(), pick = process.argv.slice(2);
const read = (p) => p.evaluate(() => {
  const v = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden', q = (s, a, f) => [...document.querySelectorAll(s)].filter(v).map((e) => (f || ((x) => x))(e.getAttribute(a)));
  const BAR = { projects: 'cs:projects', undo: 'cmd:UNDO', redo: 'cmd:REDO', find: 'cs:find', assist: 'cmd:ASSISTANT', share: 'cmd:LOOKLINK', props: 'cs:props' }, NAV = { flip: 'nav:flip', show: 'nav:show' };
  return { bar: q('#a3d-cbar [data-cs]', 'data-cs', (k) => BAR[k]).filter(Boolean).concat(q('#a3d-path [data-pa="program"]', 'data-pa', () => 'cs:program')), left: q('#a3d-rail [data-tab]', 'data-tab', (t) => 'tab:' + t),
    tools: q('#a3d-ctools [data-csm]', 'data-csm'), card: q('#a3d-pacard .a3d-cviews [data-paact]', 'data-paact'), view: q('#a3d-navbar [data-nav]', 'data-nav', (k) => NAV[k] || 'rail:zoom').concat(q('#a3d-cnums [data-pa="deal"]', 'data-pa', () => 'path:deal')),
    line: q('#a3d-statusbar [data-cs]', 'data-cs').concat(q('#a3d-statusbar #a3d-flip', 'id', () => 'nav:flip')), menu: q('#a3d-cmenu[aria-label="Menu"] [data-csm]', 'data-csm'), set: q('#a3d-cmenu[aria-label="Settings"] [data-csm]', 'data-csm') };
});
const bar = (p, k) => p.locator('#a3d-cbar [data-cs="' + k + '"]').click(), set = (p, id) => p.locator('#a3d-cset').click().then(() => p.locator('#a3d-cmenu [data-csm="' + id + '"]').click()), objs = async (p) => (await solids(p)).length;
const inside = (p, s) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }, s);
const PARTS = {
  zones: async (p, ok) => {
    await town(p, [[0, 0, 30, 16, 12.4]]);
    for (const s of ['site', 'mass', 'building', 'analyze', 'present']) {
      await p.locator('#a3d-path [data-pa="' + s + '"]').click(); await w(500); const Z = await read(p), a = E.bimPlAudit(Z, E.BIM_PLACES, E.BIM_PL_TWICE);
      ok(!a.away.length && !a.again.length, s + ': each thing on the screen is in its one place', a); ok(Z.tools.length > 4 && Z.left.length === 5, s + ': its tools, and five panels at the left', Z.left); await p.keyboard.press('Escape'); await w(150);
    }
    for (const W of [1300, 1180, 1024, 965, 901]) { await p.setViewportSize({ width: W, height: 800 }); await w(500); const B = await p.evaluate(() => ({ over: [...document.getElementById('a3d-cbar').children].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.dataset.cs || e.id), props: [...document.querySelectorAll('.a3d-rdrawerbtn')].some((e) => e.getClientRects().length) })); ok(!B.over.length && !B.props, W + ' px wide: the whole bar, and one button for Properties', B); }
    await p.setViewportSize({ width: 1440, height: 900 }); await w(400); await bar(p, 'menu'); await w(200); let Z = await read(p); ok(Z.menu.length === 15, 'the Menu has fifteen', Z.menu.length); ok(!E.bimPlAudit(Z, E.BIM_PLACES, E.BIM_PL_TWICE).away.length, 'and none of another zone'); await p.keyboard.press('Escape');
    await p.locator('#a3d-cset').click(); await w(200); Z = await read(p); ok(Z.set.length === 9 && await inside(p, '#a3d-cmenu'), 'Settings has nine, in the window', Z.set.length); ok(!E.bimPlAudit(Z, E.BIM_PLACES, E.BIM_PL_TWICE).away.length, 'and none of another zone'); await p.keyboard.press('Escape');
  },
  moved: async (p, ok) => {
    const M = await town(p, [[0, 0, 30, 16, 12.4], [40, 0, 24, 20, 18.6]]); void M; const n = await objs(p);
    await p.keyboard.press('Control+a'); await w(200); await p.keyboard.press('Delete'); await w(300); ok(await objs(p) < n, 'two masses removed'); await bar(p, 'undo'); await w(400); ok(await objs(p) === n, 'Undo, an icon, brings them back'); await bar(p, 'redo'); await w(400); ok(await objs(p) < n, 'Redo beside it'); await bar(p, 'undo'); await w(300);
    await set(p, 'rail:appear'); await w(250); ok(/^Look/.test(await p.locator('#a3d-rupop').innerText()) && await inside(p, '#a3d-rupop'), 'Settings, Look opens'); await p.locator('#a3d-rupop [data-a3druitem="appear:light"]').click(); await w(250);
    ok(await p.evaluate(() => document.body.classList.contains('light-theme')), 'and the light look is there'); ok(await inside(p, '#a3d-rupop'), 'its list still in the window'); await p.mouse.click(700, 420); await w(150); ok(!await p.locator('#a3d-rupop.open').count(), 'a press outside shuts it'); ok(!await p.locator('#a3d-cset.on').count(), 'and Settings is not left lit');
    await set(p, 'rail:units'); await w(200); await p.locator('#a3d-rupop [data-a3druitem="units:m"]').click(); await w(300); ok(/^m\b/.test((await p.locator('#a3d-cunit').innerText()).trim()), 'Settings, Units: metres', await p.locator('#a3d-cunit').innerText()); await p.mouse.click(700, 420);
    await set(p, 'rail:help'); await w(400); ok(await p.locator('#a3d-rupop.a3d-rksheet.open').count() === 1, 'Settings, Keyboard shortcuts'); await p.keyboard.press('Escape'); await p.mouse.click(700, 420); await w(200);
    await set(p, 'cs:layouts'); await w(250); ok(/layout/i.test(await p.locator('#a3d-cmenu').innerText()), 'Settings, Panel layouts'); await p.keyboard.press('Escape');
    await set(p, 'cs:ui'); await w(300); ok(await p.locator('.a3d-uimenu:not(#a3d-uimenu)').count() === 1 && await inside(p, '.a3d-uimenu:not(#a3d-uimenu)'), 'Settings, User interface'); await p.keyboard.press('Escape'); await p.mouse.click(700, 420); await w(150);
    await set(p, 'cs:line'); await w(200); ok(await p.evaluate(() => document.body.classList.contains('a3d-cs-line')), 'Settings, Whole bottom line'); await set(p, 'cs:line');
    const f = p.locator('#a3d-navbar [data-nav="flip"]'), was = await f.innerText(); await f.click(); await w(600); const now = await f.innerText(); ok(/^[23]D$/.test(was) && /^[23]D$/.test(now) && was !== now, 'the view buttons: 2D and back', [was, now]); await f.click(); await w(500);
    await p.locator('#a3d-navbar [data-nav="show"]').click(); await w(200); ok(await inside(p, '#a3d-ltmenu'), 'Display opens in the window'); await p.locator('#a3d-ltmenu [data-ltm="cmd:EXPLODEVIEW"]').click(); await w(400); ok(await p.evaluate(() => [...document.querySelectorAll('.a3d-xvbar button')].some((b) => b.classList.contains('on'))), 'and takes the storeys apart');
    const nav = await p.evaluate(() => { const n = document.getElementById('a3d-navbar').getBoundingClientRect(), t = document.getElementById('a3d-ctools').getBoundingClientRect(); return { n: [n.top, n.bottom], t: t.top }; }); ok(nav.n[1] < nav.t && nav.n[0] > 150, 'the view buttons stand under the cube', nav);
    const r = p.locator('#a3d-cbar [data-cs="props"]'), P = () => p.evaluate(() => document.body.classList.contains('a3d-cs-props')); await p.keyboard.press('Escape'); await w(200); const a = await P(); await r.click(); await w(250); const b = await P(); await r.click(); await w(250); ok(a !== b && await P() === a, 'the button at the right shows Properties and hides it');
    await bar(p, 'projects'); await w(200); ok(await p.locator('#a3d-cmenu [data-csm]').count() === 1, 'the projects list is the projects'); await p.locator('#a3d-cmenu [data-csm="cs:details"]').click(); await w(300); ok(await P(), 'and the project\'s name and details');
    await go(p, 'view:site'); await w(900); ok(await p.evaluate(() => document.body.classList.contains('a3d-cs-app')), 'Civil opens from Project, Views'); await p.locator('#a3d-cbar [data-cs="view:own"]').click(); await w(400);
    await bar(p, 'share'); await w(600); ok(/look/i.test(await p.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].filter((e) => e.getClientRects().length).map((e) => e.innerText).join(' '))), 'Share opens the link to look'); await p.keyboard.press('Escape'); await w(200);
    await set(p, 'cs:full'); await w(500); ok(await p.locator('#a3d-railutil').isVisible() && !await p.locator('#a3d-cset').isVisible(), 'pinned, the screen is as it was, with its small buttons');
  },
  find: async (p, ok) => {
    const S = async (q) => { await p.keyboard.press('Control+k'); await w(200); await p.locator('#a3d-cmdpal input').fill(q); await w(250); return p.locator('#a3d-cmdopt-0').innerText().then((t) => t.replace(/\s+/g, ' ')); };
    for (const [q, r] of [['wall', /WALL.*Toolbar, Building/], ['project browser', /Project.*Left/], ['assets', /Library|ASSETS/], ['trim', /TRIM.*All tools, /], ['save', /SAVE.*Menu/], ['undo', /UNDO.*Top bar/]]) { const t = await S(q); ok(r.test(t), 'Find says where: ' + q, t); await p.keyboard.press('Escape'); await w(120); }
    await S('look'); await p.locator('#a3d-cmdlist .a3d-cmdrow', { hasText: /^Look/ }).first().click(); await w(300); ok(await p.locator('#a3d-rupop.open').count() === 1 && await inside(p, '#a3d-rupop'), 'a place is opened from Find', await p.evaluate(() => { const e = document.querySelector('#a3d-rupop'); return e && [e.className, JSON.stringify(e.getBoundingClientRect())]; })); await p.mouse.click(700, 420);
    await S('library'); await p.locator('#a3d-cmdlist .a3d-cmdrow', { hasText: /^Library/ }).first().click(); await w(300); ok(await p.evaluate(() => document.getElementById('a3d-shell').getAttribute('data-tab')) === 'assets', 'Library, too');
  },
  tablet: async (p, ok) => {
    await p.locator('#a3d-cbar [data-cs="panel"]').tap(); await w(400); ok(await p.locator('#a3d-rail').isVisible() && await p.locator('#a3d-cset').isVisible(), 'the button at the left brings the panels, Settings at their foot'); await p.locator('#a3d-cset').tap(); await w(250); ok(await inside(p, '#a3d-cmenu') && await p.locator('#a3d-cmenu [data-csm]').count() === 9, 'Settings opens in the window');
    await p.locator('#a3d-cmenu [data-csm="rail:snaps"]').tap(); await w(300); ok(await inside(p, '#a3d-rupop'), 'Snaps, in the window'); await p.touchscreen.tap(700, 300); await w(300); await p.evaluate(() => { if (!document.getElementById('a3d-shell').classList.contains('collapsed')) document.querySelector('#a3d-cbar [data-cs="panel"]').click(); }); await w(300);
    await p.locator('#a3d-cbar [data-cs="props"]').tap(); await w(300); ok(await p.evaluate(() => document.getElementById('a3d-right').classList.contains('open')), 'the button at the right brings Properties'); ok(!await p.locator('#a3d-navbar').isVisible(), 'the view buttons are not on top of it');
  },
  side: async (p, ok) => {
    const n = await p.evaluate(() => { const r = document.getElementById('a3d-navbar').getBoundingClientRect(), s = document.getElementById('a3d-statusbar').getBoundingClientRect(), t = document.getElementById('a3d-ctools').getBoundingClientRect(); return { bottom: r.bottom, line: s.top, left: r.left, tools: t.right, h: r.height }; }); ok(n.h > 40 && n.bottom <= n.line && n.left >= n.tools, 'a phone on its side: the view buttons are whole, clear of the line and the toolbar', n);
    await p.locator('#a3d-navbar [data-nav="show"]').tap(); await w(200); ok(await inside(p, '#a3d-ltmenu') && /Zoom to fit/.test(await p.locator('#a3d-ltmenu').innerText()), 'the zooms are in Display'); await p.keyboard.press('Escape');
  },
  phone: async (p, ok) => {
    ok(await p.evaluate(() => { const c = document.getElementById('a3d-cbar'); return c.scrollWidth <= innerWidth && [...c.children].every((e) => { const r = e.getBoundingClientRect(); return !r.width || r.right <= innerWidth + 1; }); }), 'the bar fits'); const names = await p.locator('#a3d-rail button:visible').evaluateAll((L) => L.map((e) => e.getAttribute('data-short'))); ok(names.length === 6 && names[5] === 'Settings', 'five panels and Settings at the foot', names);
    ok(await p.locator('#a3d-rail button:visible').evaluateAll((L) => L.every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; })), 'all six in view'); await p.locator('#a3d-cset').tap(); await w(300); ok(await inside(p, '#a3d-cmenu'), 'Settings opens in the window', await p.evaluate(() => { const r = document.querySelector('#a3d-cmenu').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
    await p.locator('#a3d-cmenu [data-csm="rail:appear"]').tap(); await w(300); ok(await inside(p, '#a3d-rupop'), 'Look, in the window'); await p.locator('#a3d-rupop [data-a3druitem="appear:light"]').tap(); await w(200); ok(await p.evaluate(() => document.body.classList.contains('light-theme')), 'light'); await p.touchscreen.tap(200, 300); await w(200);
    await p.locator('#a3d-rail [data-tab="assets"]').tap(); await w(400); ok(await p.evaluate(() => !document.getElementById('a3d-shell').classList.contains('collapsed')), 'Library opens');
  }
};
const CTX = { tablet: devices['iPad (gen 7)'], phone: devices['iPhone 13'], side: devices['iPhone 13 landscape'] }, todo = Object.keys(PARTS).filter((n) => !pick.length || pick.includes(n)); let bad = 0, n0 = 0;
const run = async (n) => {
  const { page, errs, shot, close } = await open(CTX[n] || {}), out = [], ok = (v, t, x) => { n0++; if (!v) bad++; out.push((v ? '  ok   ' : '  FAIL ') + t + (v || x === undefined ? '' : '  ' + JSON.stringify(x))); }; page.setDefaultTimeout(5000);
  try { await PARTS[n](page, ok); } catch (e) { ok(false, 'ran to the end', String(e).slice(0, 400)); } await shot(n); ok(!errs.length, 'no page errors', errs); await close(); console.log(n + '\n' + out.join('\n'));
};
await Promise.all([0, 1, 2].map(async () => { while (todo.length) await run(todo.shift()); }));
console.log((n0 - bad) + ' of ' + n0 + ' pass'); process.exit(bad ? 1 : 0);
