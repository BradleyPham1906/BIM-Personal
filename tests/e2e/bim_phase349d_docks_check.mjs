/* bim_phase349c_ws_ribbon_check.mjs -- V349d's browser check: workspaces as ribbon tabs (ui/ws-ribbon.js): one tab per workspace, the chosen one
   mixing the app's and the sister apps' groups; Finalize and export; All tools as before.
     node tests/e2e/bim_phase349c_ws_ribbon_check.mjs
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
  await page.waitForFunction(() => window.__acad3dV349d && window.__a3dCraftDock && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
  await page.waitForSelector('#a3d-ribbon [data-ribview]', { timeout: 20000 });
};
const view = async (id) => { await page.click('#a3d-ribbon [data-ribview="' + id + '"]'); };
const docked = (id) => page.waitForFunction((x) => window.__a3dCraftDock().id === x, id, { timeout: 90000 }).then(() => true, () => false);
const frameOf = (cls) => page.evaluate((c) => { const f = document.querySelector('.' + c + ' iframe'); return f ? f.contentDocument : null; }, cls);
console.log('V349d check, Chromium ' + browser.version());
await boot();
const probe = process.argv.includes('--probe');

// 1. the 2D drawing view: its tree in the left dock, its Properties in the dock's Properties pane
await view('drawing');
ck(await docked('cad'), 'the 2D drawing view docks its panels (' + JSON.stringify(await page.evaluate(() => window.__a3dCraftDock())) + ')');
const d1 = await page.evaluate(() => {
  const L = document.getElementById('a3d-craftleft'), R = document.getElementById('a3d-craftprops'), sh = document.getElementById('a3d-shell');
  const vis = (e) => !!e && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0;
  const f = [...document.querySelectorAll('iframe')].find((x) => { try { return x.contentDocument && x.contentDocument.querySelector('aside.cc-left'); } catch (e) { return false; } });
  const fd = f && f.contentDocument;
  return { lv: vis(L), rv: vis(R), la: L && (L.querySelector('aside') || {}).getAttribute?.('aria-label'), ra: R && (R.querySelector('aside') || {}).getAttribute?.('aria-label'),
    lt: L ? L.textContent.replace(/\s+/g, ' ').trim().slice(0, 120) : '', rt: R ? R.textContent.replace(/\s+/g, ' ').trim().slice(0, 120) : '',
    collapsed: sh.classList.contains('collapsed'), hid: fd ? [fd.querySelector('aside.cc-left'), fd.querySelector('aside.cc-right')].map((a) => fd.defaultView.getComputedStyle(a).display) : null,
    ours: [...document.querySelectorAll('#a3d-dockprops > :not(#a3d-craftprops)')].filter(vis).length };
});
if (probe) console.log(JSON.stringify(d1, null, 1));
if (probe) await page.screenshot({ path: process.env.SHOT || '/tmp/349d.png' });
ck(d1.lv && d1.la === 'Layers and drawing', 'its Layers and drawing panel is in the left dock (' + d1.la + ')');
ck(d1.rv && d1.ra === 'Properties' && d1.ours === 0, 'its Properties are in the dock\'s Properties pane, in place of ours (' + d1.ra + ', ' + d1.ours + ')');
ck(!d1.collapsed, 'the left panel is open for them');
ck(JSON.stringify(d1.hid) === '["none","none"]', 'its own panels give way in its page (' + d1.hid + ')');

// 2. what is done in the copy is done in the app: New layer in the left dock opens CAD's new-layer form, and the dock shows it
const form = () => page.evaluate(() => { const f = [...document.querySelectorAll('iframe')].find((x) => { try { return x.contentDocument && x.contentDocument.querySelector('aside.cc-left'); } catch (e) { return false; } });
  const o = f && f.contentDocument.querySelector('[data-layer-form]'), c = document.querySelector('#a3d-craftleft form');
  return { orig: o ? !o.hidden : null, copy: !!c && c.getBoundingClientRect().height > 0 }; });
const f0 = await form();
await page.click('#a3d-craftleft [data-layer-new]');
await page.waitForTimeout(600);
const f1 = await form();
ck(f0.orig === false && f1.orig === true, 'New layer pressed in the dock opens CAD\'s own new-layer form (' + f0.orig + ' to ' + f1.orig + ')');
ck(f1.copy, 'and the dock follows it');

// 3. another view: the docks follow, the first app's panels come back in its page
await view('site');
ck(await docked('civil'), 'the Site view docks Civil\'s panels');
const s3 = await page.evaluate(() => {
  const L = document.getElementById('a3d-craftleft'), R = document.getElementById('a3d-craftprops');
  const cad = [...document.querySelectorAll('iframe')].find((x) => { try { return x.contentDocument && x.contentDocument.querySelector('aside.cc-left'); } catch (e) { return false; } });
  return { la: (L.querySelector('aside') || {}).getAttribute?.('aria-label'), ra: (R.querySelector('aside') || {}).getAttribute?.('aria-label'),
    cad: cad ? cad.contentDocument.documentElement.classList.contains('a3d-docked') : null };
});
ck(s3.la === 'Site, points and display' && s3.ra === 'Properties', 'its Site panel and Properties are in the docks (' + s3.la + ', ' + s3.ra + ')');
ck(s3.cad === false, 'CAD\'s page has its own panels again');

// 4. the model: the docks are ours again
await view('own');
await page.waitForTimeout(600);
const s4 = await page.evaluate(() => ({ id: window.__a3dCraftDock().id, cls: document.body.classList.contains('a3d-craftdock'),
  left: document.getElementById('a3d-craftleft').childNodes.length, propsShown: getComputedStyle(document.getElementById('a3d-craftprops')).display }));
ck(s4.id === '' && !s4.cls && s4.left === 0 && s4.propsShown === 'none', 'Project model gives the docks back (' + JSON.stringify(s4) + ')');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
