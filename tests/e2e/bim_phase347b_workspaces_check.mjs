/* bim_phase347b_workspaces_check.mjs -- V347b's browser check: workspaces by stage (ui/workspaces.js). Since V349c the ribbon's tabs in a workspace
   are the workspaces, and the chosen one holds the tools of its own set of tabs (bim_phase349c_ws_ribbon_check.mjs has the rest of that
   ribbon). Here: which tabs' tools a stage holds, and its panels; a tab added to a stage stays with it after a reload; All tools is every tab.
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
// in a workspace: the tabs whose tools it holds, in the ribbon's order. A sister app's tools name their tab; one of ours is known by its tools,
// read from its own tab in All tools first (OWN: tab -> its tools)
const OWN = {}, CRAFTS = ['civil', 'cad', 'parts', 'takeoff', 'markup', 'model', 'detail'], WS = ['ws:site', 'ws:build', 'ws:model', 'ws:price', 'ws:issue', 'ws:final'];
const acts = () => page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon .a3d-rib-panels [data-ribact]')].map((b) => b.getAttribute('data-ribact')));
const crafts = () => page.evaluate(() => [...new Set([...document.querySelectorAll('#a3d-ribbon .a3d-rib-panels [data-ribcraft]')].map((b) => b.getAttribute('data-ribcraft').split('|')[0]))]);
// the workspace holds exactly these tabs' tools: every tool of each of ours, none that only another tab has, and these sister apps'
const holds = async (want) => { const a = await acts(), c = await crafts(), ours = want.filter((t) => !CRAFTS.includes(t)), may = new Set(ours.flatMap((t) => OWN[t]));
  const lost = ours.flatMap((t) => OWN[t]).filter((x) => !a.includes(x)), extra = a.filter((x) => !may.has(x));
  return { ok: ours.every((t) => OWN[t].length > 0) && !lost.length && !extra.length && JSON.stringify(c) === JSON.stringify(all.filter((t) => CRAFTS.includes(t) && want.includes(t))), say: a.length + ' tools of ours, and ' + (c.join(', ') || 'no sister app') + '\'s; lost: ' + lost.slice(0, 4) + '; not its own: ' + extra.slice(0, 4) }; };
const onTab = () => page.evaluate(() => (document.querySelector('#a3d-ribbon .a3d-rib-tab.on') || {}).getAttribute?.('data-ribtab'));
const label = () => page.evaluate(() => document.querySelector('#a3d-ribbon [data-ribws]').textContent.trim());
const menu = async () => { await page.click('#a3d-ribbon [data-ribws]'); await page.waitForSelector('.a3d-wsmenu'); };
const ui = () => page.evaluate(() => ({ props: !document.body.classList.contains('a3d-ui-noprops'), browser: !document.body.classList.contains('a3d-ui-nobrowser') }));
console.log('V347b check, Chromium ' + browser.version());
await boot();

// 1. All tools by default: every tab, as before
const all = await tabs();
ck((await label()).startsWith('All tools') && all.length >= 16, 'All tools at first: every tab (' + all.length + ')');
for (const t of all.filter((x) => !CRAFTS.includes(x))) { await page.click('#a3d-ribbon [data-ribtab="' + t + '"]'); await page.waitForTimeout(150); OWN[t] = await acts(); }

// 2. the menu lists the stages
await menu();
const ws = await page.evaluate(() => [...document.querySelectorAll('.a3d-wsmenu [data-ws]')].map((b) => b.getAttribute('data-ws')));
ck(JSON.stringify(ws) === JSON.stringify(['all', 'site', 'build', 'model', 'price', 'issue', 'final']), 'the menu lists the stages (' + ws + ')');

// 3. Site: the workspaces are the tabs, Site's on, and it holds the tools of its five tabs only
const SITE = ['a3dmassing', 'civil', 'a3dinsert', 'a3dview', 'a3dmanage'];
await page.click('.a3d-wsmenu [data-ws="site"]');
await page.waitForTimeout(300);
const site = await tabs(), h1 = await holds(SITE);
ck(JSON.stringify(site) === JSON.stringify(WS) && (await onTab()) === 'ws:site' && h1.ok, 'Site is on among the workspaces\' tabs, with the tools of its five tabs only (' + site + ', on ' + (await onTab()) + '; ' + h1.say + ')');
ck((await label()).startsWith('Site'), 'the button names the workspace (' + await label() + ')');

// 4. Report and price: its panels (Properties hidden), and back in Site, Site's panels again
await menu(); await page.click('.a3d-wsmenu [data-ws="price"]'); await page.waitForTimeout(500);
const p1 = await ui();
ck(!p1.props && p1.browser, 'Report and price hides Properties, keeps the Project Browser (' + JSON.stringify(p1) + ')');
const h2 = await holds(['takeoff', 'a3dannotate', 'a3dview', 'a3dmanage']);
ck((await onTab()) === 'ws:price' && h2.ok && !(await acts()).includes('bim:wall') && OWN.arch.includes('bim:wall'), 'Report and price has Takeoff\'s tools, not Architecture\'s (' + h2.say + ')');
await menu(); await page.click('.a3d-wsmenu [data-ws="site"]'); await page.waitForTimeout(500);
ck((await ui()).props, 'back in Site, Properties shows again');

// 5. a tab added to Site stays with it after a reload
await menu(); await page.click('.a3d-wsmenu [data-wstab="cad"]'); await page.waitForTimeout(300);
await page.reload(); await boot();
const h3 = await holds([...SITE, 'cad']);
ck((await label()).startsWith('Site') && (await onTab()) === 'ws:site' && h3.ok, 'CAD added to Site stays after a reload (' + h3.say + ')');
await menu();
const mine = await page.evaluate(() => [...document.querySelectorAll('.a3d-wsmenu [data-wstab][aria-checked="true"]')].map((b) => b.getAttribute('data-wstab')));
ck(JSON.stringify(mine) === JSON.stringify(all.filter((t) => t === 'cad' || SITE.includes(t))), 'the menu has Site\'s six tabs checked (' + mine + ')');
ck(await page.$('.a3d-wsmenu [data-wsreset]') !== null, 'Site, changed, can be reset');
await page.click('.a3d-wsmenu [data-wsreset]'); await page.waitForTimeout(300);
const h4 = await holds(SITE);
ck((await onTab()) === 'ws:site' && h4.ok, 'Reset Site takes CAD away again (' + h4.say + ')');

// 6. All tools: every tab again
await menu(); await page.click('.a3d-wsmenu [data-ws="all"]'); await page.waitForTimeout(300);
ck(JSON.stringify(await tabs()) === JSON.stringify(all), 'All tools: every tab again');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(pass + ' of ' + (pass + fail));
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
