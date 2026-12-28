/* bim_phase322_revit_check.mjs -- V322's browser check: Revit's frame for both modes (ui/revit-dock.js, bim/bimcraft-app.js).
     node tests/e2e/bim_phase322_revit_check.mjs [screenshot dir]
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const shots = process.argv[2] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
console.log('V322 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { try { localStorage.removeItem('a3dUserInterface'); localStorage.removeItem('a3dDockSplit'); } catch (e) {} window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await page.waitForTimeout(1200);
const box = (s) => page.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom), d: getComputedStyle(e).display }; }, s);

// the app's own mode: Properties over the Project Browser in the left dock, nothing fixed at the right
const lay = await page.evaluate(() => { const lp = document.getElementById('a3d-leftpanel'), dp = document.getElementById('a3d-dockprops'), tr = lp.querySelector('.a3d-tree'), cv = document.getElementById('a3d-canvas').parentElement.getBoundingClientRect();
  return { inDock: !!dp && dp.contains(document.getElementById('a3d-propssec')), above: dp && tr && dp.getBoundingClientRect().bottom <= tr.getBoundingClientRect().top + 1, ownScroll: getComputedStyle(document.getElementById('a3d-propsbody') || dp).overflowY, canvasRight: Math.round(cv.right), w: innerWidth }; });
ck(lay.inDock && lay.above && lay.canvasRight >= lay.w - 2, 'Properties sits over the Project Browser in the left dock, and the drawing area runs to the right edge (' + JSON.stringify(lay) + ')');
// the splitter: dragged, kept
const sp = await box('#a3d-docksplit'), dp0 = await box('#a3d-dockprops');
await page.mouse.move(sp.x + 100, sp.y + 3); await page.mouse.down(); await page.mouse.move(sp.x + 100, sp.y + 120, { steps: 4 }); await page.mouse.up();
const dp1 = await box('#a3d-dockprops'), kept = await page.evaluate(() => localStorage.getItem('a3dDockSplit'));
ck(dp1.h > dp0.h + 80 && +kept > 0.45, 'the splitter between them is dragged and kept (' + dp0.h + ' to ' + dp1.h + ' px, ' + kept + ')');
// the navigation bar: Zoom In changes the view
const nb = await box('#a3d-navbar'), d0 = await page.evaluate(() => window.__a3dZoomAbout(1));
await page.click('#a3d-navbar [data-nav="in"]');
const d1 = await page.evaluate(() => window.__a3dZoomAbout(1));
ck(nb && nb.d !== 'none' && nb.r <= lay.w && nb.x > lay.w - 80 && d1 < d0, 'the navigation bar at the drawing area\'s top right; Zoom In comes nearer (' + Math.round(d0) + ' to ' + Math.round(d1) + ')');
// View > User Interface: the navigation bar and the status bar off and on again
await page.click('#a3d-ribbon [data-ribui]');
const items = await page.$$eval('.a3d-uimenu [data-uiitem]', (b) => b.map((x) => x.textContent));
await page.click('.a3d-uimenu [data-uiitem="nav"]');
const navOff = (await box('#a3d-navbar')).d;
await page.click('#a3d-ribbon [data-ribui]'); await page.click('.a3d-uimenu [data-uiitem="nav"]');
const navOn = (await box('#a3d-navbar')).d;
ck(items.length === 5 && navOff === 'none' && navOn !== 'none', 'View > User Interface turns the navigation bar off and on (' + items.join(', ') + ')');
if (shots) await page.screenshot({ path: path.join(shots, 'v322-design.png') });

// the BIM mode: BimCraft's Properties in the same pane, its browser under it as a tree, its right panel a palette shut until chosen
await page.click('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]');
await page.waitForFunction(() => window.__a3dBimCraft.state().ready, null, { timeout: 60000 });
const fr = () => page.frames().find((x) => /bimcraft-app\/[0-9.]+\//.test(x.url()));
await fr().waitForSelector('[data-save]', { state: 'attached', timeout: 60000 });
await page.waitForTimeout(2500);
await fr().locator('button:visible', { hasText: 'New building' }).first().click();
await fr().getByRole('button', { name: 'Create' }).click();
await page.waitForFunction(() => document.getElementById('a3d-bimprops') && document.querySelector('#a3d-leftpanel .a3d-bim-left details'), null, { timeout: 60000 });
await page.waitForTimeout(1500);
const bim = await page.evaluate(() => { const dp = document.getElementById('a3d-dockprops'), bp = document.getElementById('a3d-bimprops'), bl = document.querySelector('#a3d-leftpanel .a3d-bim-left'), r = document.getElementById('a3d-bimright');
  return { props: !!bp && dp.contains(bp) && getComputedStyle(document.getElementById('a3d-right')).display === 'none', heading: (bp.querySelector('.ws-palette-heading') || {}).textContent, tree: bl.querySelectorAll('details > summary').length, rowBtns: [...bl.querySelectorAll('li > button:not(.bc-pb-go)')].filter((x) => x.offsetParent).length,
    above: dp.getBoundingClientRect().bottom <= bl.getBoundingClientRect().top + 8, palette: r ? r.hidden : 'none', tb: getComputedStyle(document.querySelector('.a3d-tb')).display, lvl: getComputedStyle(document.querySelector('.a3d-stlvl')).display }; });
ck(bim.props && /Properties/.test(bim.heading) && bim.tree >= 8 && bim.rowBtns === 0 && bim.above, 'BIM: its Properties in the dock\'s top pane, its Project Browser under it as a tree, the row buttons kept for the right click (' + JSON.stringify(bim) + ')');
ck(bim.palette === true && bim.tb === 'none' && bim.lvl === 'none', 'BIM: no right panel until a palette is chosen; one view: the app view\'s header and level picker give way');
// a group's actions by right click: Sheets, New sheet
const dlgs = () => fr().evaluate(() => [...document.querySelectorAll('dialog[open], [role=dialog]')].filter((d) => d.getBoundingClientRect().width > 0).length);
const sheets0 = await dlgs();
await page.locator('#a3d-leftpanel .a3d-bim-left details[data-pb-group="sheets"] > summary').click({ button: 'right' });
const ctx = await page.$$eval('.a3d-uimenu [data-ctx]', (b) => b.map((x) => x.textContent));
await page.locator('.a3d-uimenu [data-ctx]', { hasText: 'New sheet' }).click();
for (let i = 0; i < 40 && (await dlgs()) <= sheets0; i++) await page.waitForTimeout(250);   // AMENDED AFTER V413: waits for the window, up to 10 s
const sheets1 = await dlgs();
ck(ctx.some((t) => /New sheet/.test(t)) && sheets1 > sheets0, 'right click on Sheets offers its actions; New sheet opens BIM\'s new sheet (' + ctx.join(', ') + '; dialogs ' + sheets0 + ' to ' + sheets1 + ')');
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
// a palette from View > User Interface, over the drawing area, shut by its close
await page.click('#a3d-ribbon [data-ribui]');
const pals = await page.$$eval('.a3d-uimenu [data-uipal]', (b) => b.map((x) => x.textContent));
await page.click('.a3d-uimenu [data-uipal="library"]'); await page.waitForTimeout(800);
const pal = await page.evaluate(() => { const r = document.getElementById('a3d-bimright'), b = r.getBoundingClientRect(), c = document.getElementById('a3d-canvas').parentElement.getBoundingClientRect();
  return { open: !r.hidden, title: r.querySelector('.a3d-bimpal-ttl').textContent, inside: b.left >= c.left && b.right <= c.right + 1, text: r.innerText.length }; });
if (shots) await page.screenshot({ path: path.join(shots, 'v322-bim.png') });
await page.click('#a3d-bimright [data-bimpal="close"]');
const shut = await page.evaluate(() => document.getElementById('a3d-bimright').hidden);
ck(pals.length >= 9 && pal.open && pal.title === 'Library' && pal.inside && pal.text > 20 && shut, 'BIM: a palette (' + pals.length + ') opens over the drawing area from View > User Interface and shuts (' + JSON.stringify(pal) + ')');
// the visual style in the view control bar, done in BIM
await page.click('#a3d-viewctl [data-vcact="style:wireframe"]'); await page.waitForTimeout(600);
const ws = await fr().evaluate(() => { const b = document.querySelector('[data-display-set="wireframe"]'); return b.getAttribute('aria-pressed') === 'true' || b.classList.contains('is-active') || b.classList.contains('active'); });
const vcOn = await page.evaluate(() => (document.querySelector('#a3d-viewctl [data-vcact="style:wireframe"]') || {}).getAttribute && document.querySelector('#a3d-viewctl [data-vcact="style:wireframe"]').getAttribute('aria-pressed'));
ck(ws && vcOn === 'true', 'BIM: Wireframe in the view control bar sets the BIM view\'s visual style, and the bar shows it');
// back to the app's mode: the app's Properties again
await page.click('#a3d-rail .a3d-railbtn[data-tab="browser"]'); await page.waitForTimeout(800);
const back = await page.evaluate(() => ({ props: getComputedStyle(document.getElementById('a3d-right')).display !== 'none', bimprops: !!document.getElementById('a3d-bimprops'), pal: document.getElementById('a3d-bimright').hidden }));
ck(back.props && !back.bimprops && back.pal, 'leaving BIM gives the dock back to the app\'s Properties (' + JSON.stringify(back) + ')');

// a tablet keeps its drawer and Properties' sheet: no dock
await page.setViewportSize({ width: 900, height: 1100 }); await page.waitForTimeout(800);
const tab = await page.evaluate(() => ({ dock: document.body.classList.contains('a3d-revitdock'), home: !document.getElementById('a3d-dockprops').contains(document.getElementById('a3d-right')) }));
await page.setViewportSize({ width: 1600, height: 900 }); await page.waitForTimeout(800);
const desk = await page.evaluate(() => document.getElementById('a3d-dockprops').contains(document.getElementById('a3d-right')));
ck(!tab.dock && tab.home && desk, 'a tablet keeps Properties in its own sheet; back on a computer it is docked again');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
