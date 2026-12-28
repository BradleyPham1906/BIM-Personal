/* bim_phase202_site_bar_check.mjs -- V202 part B's browser check (docs/work-orders/v202/SPEC.md B2, WO-15 to WO-20): the Site
   bar, the Data layers dialog, the place card and the map controls, at desktop, tablet and phone sizes. Every request off this
   machine is refused, so nothing waits on a busy server.
     node tests/e2e/bim_phase202_site_bar_check.mjs
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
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
const errs = [];
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
await ctx.addInitScript(() => { try { localStorage.setItem('a3d-workspace-v1', JSON.stringify({ cur: 'site', own: {} })); } catch (e) {} });
await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
const isOff = (t) => /net::|Failed to fetch|ERR_FAILED|blocked|NetworkError|overpass|nominatim|arcgis|tile/i.test(t);
const S = () => page.evaluate(() => window.__a3dSbrState());
const shown = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; }, sel);
const cols = () => page.evaluate(() => getComputedStyle(document.querySelector('#a3d-datalayers .a3d-sbr-cards')).gridTemplateColumns.split(' ').length);
console.log('V202 part B check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dSbrState && window.__a3dEnter, null, { timeout: 60000 });
await page.evaluate(() => window.__a3dEnter());
await page.waitForSelector('#a3d-sitebar', { timeout: 20000 });

// 1. the bar and the controls in the Site workspace
let s = await S();
ck(s.ws === 'site' && await shown('#a3d-sitebar') && await shown('#a3d-mapctl'), 'the Site bar and the map controls show in the Site workspace');
const labels = await page.evaluate(() => [...document.querySelectorAll('#a3d-sitebar [data-sbr]')].map((b) => b.textContent));
ck(JSON.stringify(labels) === JSON.stringify(['Find', 'Data layers', 'Site analysis', 'Measure', 'Sun and time', 'Basemap']), 'its buttons: ' + labels.join(', '));
ck(await page.evaluate(() => [...document.querySelectorAll('#a3d-sitebar [data-sbr]')].every((b) => b.title.length > 10)), 'each button has its tooltip');

// 2. Sun and time: the date and the time
await page.click('#a3d-sitebar [data-sbr="menu:sun"]');
await page.fill('.a3d-sbr-menu [data-sbr-in="date"]', '2026-03-20');
await page.dispatchEvent('.a3d-sbr-menu [data-sbr-in="date"]', 'change');
await page.fill('.a3d-sbr-menu [data-sbr-in="time"]', '09:30');
await page.dispatchEvent('.a3d-sbr-menu [data-sbr-in="time"]', 'change');
s = await S();
ck(s.date === '2026-03-20' && s.time === '09:30', 'Sun and time sets the sun date and time (' + s.date + ' ' + s.time + ')');

// 3. Basemap: a style, and the context edges switch (off by default)
await page.click('#a3d-sitebar [data-sbr="menu:basemap"]');
ck(await page.evaluate(() => document.querySelectorAll('.a3d-sbr-menu [data-sbr^="map:"]').length) >= 3 && !(await S()).edges, 'Basemap lists Off and the styles; context edges are off by default');
await page.click('.a3d-sbr-menu [data-sbr="map:street"]');
ck((await S()).style === 'street', 'Basemap sets the street map');
await page.click('#a3d-sitebar [data-sbr="menu:basemap"]');
await page.click('.a3d-sbr-menu [data-sbr="edges"]');
ck((await S()).edges === true, 'Context edges turns the edges on');
await page.click('.a3d-sbr-menu [data-sbr="edges"]');
ck((await S()).edges === false, 'and off again');
await page.mouse.click(800, 600);
ck(!(await page.$('.a3d-sbr-menu')), 'a click elsewhere closes the menu');

// 4. Site analysis: the keys fold in the Site workspace, unless Keys in full
ck((await S()).folded === true, 'the Views key folds to its titles in the Site workspace');
await page.click('#a3d-sitebar [data-sbr="menu:analysis"]');
const an = await page.evaluate(() => [...document.querySelectorAll('.a3d-sbr-menu [data-sbr^="an:"]')].map((b) => b.textContent));
ck(JSON.stringify(an) === JSON.stringify(['Contours', 'Slope', 'Aspect', 'Curvature', 'Ruggedness', 'Viewshed', 'Cut and fill', 'Surface and canopy']), 'Site analysis offers ' + an.join(', '));
await page.click('.a3d-sbr-menu [data-sbr="keys"]');
ck((await S()).folded === false, 'Keys in full unfolds the key');
await page.click('.a3d-sbr-menu [data-sbr="an:slope"]');
ck(!(await page.$('.a3d-sbr-menu')), 'an analysis chosen closes the menu (it runs what Analyze runs)');

// 5. the Data layers dialog
await page.click('#a3d-sitebar [data-sbr="layers"]');
ck(await shown('#a3d-datalayers') && await page.evaluate(() => document.querySelectorAll('#a3d-datalayers .a3d-sbr-card').length) === 11, 'Data layers opens eleven cards (Surface, GEM-15, among them)');
ck(await cols() === 3, 'three cards a row on a desktop');
await page.click('#a3d-datalayers [data-sbr-kind="power"]');
ck(/10 layers selected/.test(await page.textContent('#a3d-datalayers [data-sbr-count]')), 'a card unticked: "10 layers selected"');
await page.click('#a3d-datalayers .a3d-sbr-df [data-sbr="dlg:cancel"]');
ck(!(await shown('#a3d-datalayers')) && (await S()).kinds.power === true, 'Cancel closes it and changes nothing');
await page.click('#a3d-sitebar [data-sbr="layers"]');
await page.click('#a3d-datalayers [data-sbr-kind="power"]');
await page.click('#a3d-datalayers summary');
await page.fill('#a3d-datalayers [data-sbr-opt="radius"]', '200');
await page.click('#a3d-datalayers [data-sbr="dlg:add"]');
s = await S();
ck(s.kinds.power === false && s.radius === 200 && !(await shown('#a3d-datalayers')), 'Add to project keeps the layers and the radius chosen, and gets the context');
await page.waitForFunction(() => !window.__a3dCtxBusy(), null, { timeout: 60000 });

// 6. the place card
const id = await page.evaluate(() => window.__a3dSbrBox({ kind: 'buildings', height: 167, heightFrom: 'city', osm: 'way', id: 1234,
  tags: { name: 'City Hall', 'building:levels': '9', 'addr:housenumber': '1', 'addr:street': 'Penn Square', building: 'government' },
  credit: 'OpenStreetMap contributors', fetched: '2026-12-09' }, 'Box'));
await page.waitForTimeout(700);
ck(await shown('#a3d-placecard'), 'a context object selected opens the place card');
const card = await page.textContent('#a3d-placecard');
ck(/City Hall/.test(card) && /Building/.test(card) && /167 m \(measured\)/.test(card) && /1 Penn Square/.test(card) && /government/.test(card), 'its title, kind and facts');
ck(await page.evaluate(() => document.querySelector('#a3d-placecard a').href) === 'https://www.openstreetmap.org/way/1234', 'Open in OpenStreetMap links the way');
await page.click('#a3d-placecard [data-sbr="card:close"]');
ck(!(await shown('#a3d-placecard')), 'close hides it');
await page.evaluate(() => window.__a3dSelectFor([]));
await page.waitForTimeout(700);
await page.evaluate((i) => window.__a3dSelectFor([i]), id);
await page.waitForTimeout(700);
ck(await shown('#a3d-placecard'), 'selected again, it opens again');

// 7. the map controls
await page.evaluate(() => { window.__a3dSbrState(); });
const d0 = (await S()).dist;
await page.click('#a3d-mapctl [data-sbr="zin"]');
ck(Math.abs((await S()).dist - d0 * 0.8) < 1e-6, 'zoom in: 80% of the distance');
await page.click('#a3d-mapctl [data-sbr="zout"]');
ck(Math.abs((await S()).dist - d0) < 1e-6, 'zoom out: back');
await page.click('#a3d-mapctl [data-sbr="north"]');
s = await S();
ck(Math.abs(s.yaw - s.north) < 1e-9, 'the compass faces north');
const f0 = (await S()).flat;
await page.click('#a3d-mapctl [data-sbr="flat"]');
const f1 = (await S()).flat, lb = await page.textContent('#a3d-mapctl [data-sbr="flat"]');
ck(f1 === !f0 && lb === (f1 ? '3D' : '2D'), '2D / 3D switches the view (' + (f0 ? 'plan' : '3D') + ' to ' + (f1 ? 'plan' : '3D') + '); the button now says ' + lb);
await page.click('#a3d-mapctl [data-sbr="flat"]');
ck((await S()).flat === f0, 'and back');

// 8. All tools: no bar, the place card still
await page.evaluate(() => localStorage.setItem('a3d-workspace-v1', JSON.stringify({ cur: 'all', own: {} })));
await page.waitForTimeout(700);
ck(!(await shown('#a3d-sitebar')) && !(await shown('#a3d-mapctl')) && await shown('#a3d-placecard') && (await S()).folded === false, 'in All tools: no Site bar or controls, the key in full, the place card still');
await page.evaluate(() => localStorage.setItem('a3d-workspace-v1', JSON.stringify({ cur: 'site', own: {} })));

// 9. a tablet and a phone
await page.setViewportSize({ width: 820, height: 1180 });
await page.waitForTimeout(800);
await page.click('#a3d-sitebar [data-sbr="layers"]');
ck(await cols() === 2, 'a tablet: two cards a row');
await page.click('#a3d-datalayers .a3d-sbr-df [data-sbr="dlg:cancel"]');
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(800);
const ph = await page.evaluate(() => { const b = document.querySelector('#a3d-sitebar'), c = document.querySelector('#a3d-placecard'), vp = c.parentNode.getBoundingClientRect(), r = c.getBoundingClientRect();
  return { ov: getComputedStyle(b).overflowX, wrap: getComputedStyle(b).flexWrap, bottom: Math.abs(r.bottom - vp.bottom) < 2, full: r.width > vp.width - 4 }; });
ck(ph.ov === 'auto' && ph.wrap === 'nowrap', 'a phone: the bar scrolls sideways');
ck(ph.bottom && ph.full, 'a phone: the place card is a bottom sheet');
await page.click('#a3d-sitebar [data-sbr="layers"]', { force: true });
ck(await cols() === 1, 'a phone: one card a row');

const bad = errs.filter((e) => !isOff(e));
ck(!bad.length, 'no errors in the console' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
