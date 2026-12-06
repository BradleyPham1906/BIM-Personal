/* bim_phase347b_workspaces_check.mjs -- V347b's browser check (its tab assertions describe the ribbon before V349c, which made
   workspaces ribbon tabs: tests/e2e/bim_phase349c_ws_ribbon_check.mjs checks the ribbon now): workspaces by stage (ui/workspaces.js). The ribbon shows
   the chosen stage's tabs and its panels; a tab added to a stage stays with it after a reload; All tools is every tab.
     node tests/e2e/bim_phase347b_workspaces_check.mjs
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
const boot = async () => {
  await page.goto(base + '/canvas_v10.html');
  await page.waitForFunction(() => window.__acad3dV347b && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
  await page.waitForSelector('#a3d-ribbon [data-ribws]', { timeout: 20000 });
};
const tabs = () => page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon [data-ribtab]')].map((b) => b.getAttribute('data-ribtab')));
const onTab = () => page.evaluate(() => (document.querySelector('#a3d-ribbon .a3d-rib-tab.on') || {}).getAttribute?.('data-ribtab'));
const label = () => page.evaluate(() => document.querySelector('#a3d-ribbon [data-ribws]').textContent.trim());
const menu = async () => { await page.click('#a3d-ribbon [data-ribws]'); await page.waitForSelector('.a3d-wsmenu'); };
const ui = () => page.evaluate(() => ({ props: !document.body.classList.contains('a3d-ui-noprops'), browser: !document.body.classList.contains('a3d-ui-nobrowser') }));
console.log('V347b check, Chromium ' + browser.version());
await boot();

// 1. All tools by default: every tab, as before
const all = await tabs();
ck((await label()).startsWith('All tools') && all.length >= 16, 'All tools at first: every tab (' + all.length + ')');

// 2. the menu lists the stages
await menu();
const ws = await page.evaluate(() => [...document.querySelectorAll('.a3d-wsmenu [data-ws]')].map((b) => b.getAttribute('data-ws')));
ck(JSON.stringify(ws) === JSON.stringify(['all', 'site', 'build', 'model', 'price', 'issue']), 'the menu lists the stages (' + ws + ')');

// 3. Site: its tabs only, in the ribbon's order, opened on Massing & Site
await page.click('.a3d-wsmenu [data-ws="site"]');
await page.waitForTimeout(300);
const site = await tabs();
ck(JSON.stringify(site) === JSON.stringify(all.filter((t) => ['a3dmassing', 'civil', 'a3dinsert', 'a3dview', 'a3dmanage'].includes(t))) && (await onTab()) === 'a3dmassing',
  'Site shows its five tabs in the ribbon\'s order, on Massing & Site (' + site + ', on ' + (await onTab()) + ')');
ck((await label()).startsWith('Site'), 'the button names the workspace (' + await label() + ')');

// 4. Report and price: its panels (Properties hidden), and back in Site, Site's panels again
await menu(); await page.click('.a3d-wsmenu [data-ws="price"]'); await page.waitForTimeout(500);
const p1 = await ui();
ck(!p1.props && p1.browser, 'Report and price hides Properties, keeps the Project Browser (' + JSON.stringify(p1) + ')');
ck((await tabs()).includes('takeoff') && !(await tabs()).includes('arch'), 'Report and price shows Takeoff, not Architecture (' + await tabs() + ')');
await menu(); await page.click('.a3d-wsmenu [data-ws="site"]'); await page.waitForTimeout(500);
ck((await ui()).props, 'back in Site, Properties shows again');

// 5. a tab added to Site stays with it after a reload
await menu(); await page.click('.a3d-wsmenu [data-wstab="cad"]'); await page.waitForTimeout(300);
await page.reload(); await boot();
const site2 = await tabs();
ck((await label()).startsWith('Site') && site2.includes('cad') && site2.length === 6, 'CAD added to Site stays after a reload (' + site2 + ')');
await menu();
ck(await page.$('.a3d-wsmenu [data-wsreset]') !== null, 'Site, changed, can be reset');
await page.click('.a3d-wsmenu [data-wsreset]'); await page.waitForTimeout(300);
ck(!(await tabs()).includes('cad'), 'Reset Site takes CAD away again');

// 6. All tools: every tab again
await menu(); await page.click('.a3d-wsmenu [data-ws="all"]'); await page.waitForTimeout(300);
ck(JSON.stringify(await tabs()) === JSON.stringify(all), 'All tools: every tab again');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(pass + ' of ' + (pass + fail));
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
