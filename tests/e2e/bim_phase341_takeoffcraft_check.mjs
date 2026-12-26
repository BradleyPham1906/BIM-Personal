/* bim_phase341_takeoffcraft_check.mjs -- V341's browser check: the Takeoff mode (takeoff/takeoffcraft-app.js) holds
   TakeoffCraft's browser edition (runtime/takeoffcraft-app/<version>/) as a tab of the app's ribbon after Parts; our model's
   quantities go to it by themselves as a quantities file, and a change to the model updates the same rows in place.
     node tests/e2e/bim_phase341_takeoffcraft_check.mjs [shots-dir]
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const shots = process.argv[2] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  if (q.url === '/favicon.ico') { r.writeHead(204); r.end(); return; }
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [], away = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
page.on('request', (q) => { const u = q.url(); if (!u.startsWith(base) && !/^(data|blob|about):/.test(u)) away.push(u.slice(0, 120)); });
console.log('V341 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV341 && window.__a3dRunCmd, null, { timeout: 60000 });
// our model: two 200 mm walls (4 m and 2 m, 3 m high), a 5 x 4 m slab, a column and two doors
const setModel = (wall2) => page.evaluate((w2) => {
  const box = (x0, y0, z0, x1, y1, z1) => ({ v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] });
  const el = (id, name, mesh, bim) => ({ id, t: 'solid', name, col: '#cccccc', pos: [0, 0, 0], mesh, bim });
  window.__a3dTestSetObjs([
    el('w1', 'Wall 1', box(0, 0, 0, 4, 3, 0.2), { type: 'wall', thickness: 0.2, height: 3, centerline: [[0, 0.1], [4, 0.1]], closed: false }),
    el('w2', 'Wall 2', box(0, 0, 0, 0.2, 3, w2), { type: 'wall', thickness: 0.2, height: 3, centerline: [[0.1, 0], [0.1, w2]], closed: false }),
    el('f1', 'Slab', box(0, -0.2, 0, 5, 0, 4), { type: 'floor', thickness: 0.2, profile: [] }),
    el('c1', 'Column', box(1, 0, 1, 1.3, 3, 1.3), { type: 'column', width: 0.3, depth: 0.3, height: 3 }),
    el('d1', 'Door 1', box(0, 0, 0, 0.9, 2.1, 0.05), { type: 'door', width: 0.9, height: 2.1 }),
    el('d2', 'Door 2', box(2, 0, 0, 2.9, 2.1, 0.05), { type: 'door', width: 0.9, height: 2.1 }),
  ]);
}, wall2);
await page.evaluate(() => window.__a3dEnter());
await setModel(2);
await page.waitForTimeout(600);
const fr = () => page.frames().find((x) => /takeoffcraft-app\/[0-9.]+\//.test(x.url()));
const rows = () => page.evaluate(() => Object.fromEntries(window.__a3dTakeoffCraft.rows().map((r) => [r.name, r.qty])));

const tabs0 = await page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon [data-ribtab]')].map((b) => b.getAttribute('data-ribtab')));
const tabLabel = await page.evaluate(() => (document.querySelector('#a3d-ribbon [data-ribtab="takeoff"]') || {}).textContent);
const rail = await page.evaluate(() => getComputedStyle(document.querySelector('#a3d-rail .a3d-railbtn[data-tab="takeoffcraft"]')).display);
ck(tabs0.indexOf('takeoff') > tabs0.indexOf('parts') && tabs0.indexOf('parts') > 0 && tabLabel === 'Quantities' && rail === 'none', 'Quantities is a tab of the ribbon (takeoff, V349c) after parts, not a rail button (' + tabs0.join(', ') + ')');
const t0 = Date.now();
await page.click('#a3d-ribbon [data-ribtab="takeoff"]');
await page.waitForFunction(() => window.__a3dTakeoffCraft.state().ready, null, { timeout: 90000 });
const ms = Date.now() - t0;
await page.waitForFunction(() => window.__a3dTakeoffCraft.state().sent, null, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(500);
const r1 = await rows();
ck(r1['Walls, 200 mm, area'] === 18 && r1['Walls, 200 mm, length'] === 6 && r1['Floors, 200 mm, area'] === 20 && r1['Floors, 200 mm, volume'] === 4 &&
  r1['Columns, volume'] === 0.27 && r1['Columns'] === 1 && r1['Doors, 900 x 2100 mm'] === 2,
  'opened, Takeoff has our model\'s quantities by itself: walls, slab, column, doors (' + JSON.stringify({ ms, r1 }) + ')');
const origin = await fr().evaluate(() => window.takeoffcraft.model.state.items.filter((i) => i.origin).map((i) => i.origin.app + '/' + i.origin.key).slice(0, 3));
ck(origin.length === 3 && origin.every((o) => o.startsWith('World BIM Platform/')), 'each row remembers where it came from (' + origin.join(', ') + ')');
const rib = await page.evaluate(() => ({ on: document.querySelector('#a3d-ribbon [data-ribtab="takeoff"]').classList.contains('on'),
  panels: [...document.querySelectorAll('#a3d-ribbon .a3d-rib-panel .a3d-rib-title')].map((t) => t.textContent),
  tools: document.querySelectorAll('#a3d-ribbon [data-ribtko]').length,
  icons: document.querySelectorAll('#a3d-ribbon [data-ribtko] i.bi').length,
  moves: [...document.querySelectorAll('#a3d-ribbon [data-ribtca]')].map((b) => b.getAttribute('data-ribtca')).join(','),
  bar: getComputedStyle(document.querySelector('.a3d-tca .a3d-tca-web')).display,
  own: getComputedStyle(document.querySelector('.a3d-tca iframe').contentDocument.querySelector('.tc-tools')).display,
  left: document.getElementById('a3d-shell').classList.contains('collapsed') }));
ck(rib.on && ['File', 'Edit', 'Export'].every((g) => rib.panels.includes(g)) && rib.tools >= 25 && rib.icons >= 15 &&
  rib.moves === 'send,help,settings' && rib.bar === 'none' && rib.own === 'none' && !rib.left,
  'the Takeoff tab is TakeoffCraft\'s own toolbar with its icons; its own toolbar gives way and the app\'s left panel holds its panels (V349d) (' + JSON.stringify(rib) + ')');
// a plan to take off: TakeoffCraft's own sample sheet, opened by its own Open (a count needs a plan)
const plan = await fr().evaluate(async () => { const r = await fetch(new URL('assets/apps/takeoffcraft/0.13/samples/kitchen-plan-sheet.pdf', location.href));
  const f = new File([await r.arrayBuffer()], 'kitchen-plan-sheet.pdf', { type: 'application/pdf' }); await window.takeoffcraft.openFiles([f]);
  for (let i = 0; i < 50 && !window.takeoffcraft.sheet(); i++) await new Promise((z) => setTimeout(z, 200)); return window.takeoffcraft.sheet(); });
ck(!!plan, 'a plan opens in TakeoffCraft beside our model\'s quantities (' + plan + ')');
const live = await page.waitForFunction(() => { const b = document.querySelector('#a3d-ribbon [data-ribtko="tool:count"]'); return b && b.getAttribute('aria-disabled') !== 'true'; }, null, { timeout: 10000 }).then(() => true, () => false);
ck(live, 'the ribbon follows TakeoffCraft\'s toolbar: Count turns on by itself once a plan is open');
const pressed = await page.evaluate(() => { const b = document.querySelector('#a3d-ribbon [data-ribtko="tool:count"]'); if (!b) return 'no button'; b.click();
  return new Promise((r) => setTimeout(() => r(String(document.querySelector('.a3d-tca iframe').contentWindow.takeoffcraft.tool() || '')), 400)); });
ck(pressed === 'count', 'a tool on the ribbon (Count) runs in TakeoffCraft (' + pressed + ')');
await fr().locator('body').press('Escape');
const geo = await page.evaluate(() => {
  const e = document.querySelector('.a3d-tca'), c = document.getElementById('a3d-canvas').parentElement, a = e.getBoundingClientRect(), b = c.getBoundingClientRect();
  return { tab: document.getElementById('a3d-shell').getAttribute('data-tab'), cls: document.body.classList.contains('a3d-tcamode'),
    fit: Math.abs(a.left - b.left) < 2 && Math.abs(a.top - b.top) < 2 && Math.abs(a.width - b.width) < 2 && Math.abs(a.height - b.height) < 2 };
});
ck(geo.tab === 'takeoffcraft' && geo.cls && geo.fit, 'the Takeoff tab opens TakeoffCraft over the drawing area (' + JSON.stringify(geo) + ')');
const look = await fr().evaluate(() => ({ title: document.title, hw: localStorage.getItem('cc-hw-share') }));
ck(/World BIM Platform/.test(look.title) && look.hw === 'off', 'under the app\'s name, the hardware report off (' + JSON.stringify(look) + ')');

// the link: a rate given in Takeoff, the model changed, the tab shown again: the same rows update, the rate stays
const n1 = await fr().evaluate(() => window.takeoffcraft.model.state.items.length);
const rated = await fr().evaluate(() => { const m = window.takeoffcraft.model, it = m.state.items.find((i) => i.name === 'Walls, 200 mm, area');
  m.change('rate', (s) => { s.items.find((i) => i.id === it.id).rate = 55; }); return m.state.items.find((i) => i.id === it.id).rate; });
await page.click('#a3d-ribbon [data-ribtab="arch"]');
await setModel(3);
await page.waitForTimeout(300);
await page.click('#a3d-ribbon [data-ribtab="takeoff"]');
await page.waitForTimeout(1200);
const r2 = await rows();
const after = await fr().evaluate(() => { const s = window.takeoffcraft.model.state; return { n: s.items.length, rate: (s.items.find((i) => i.name === 'Walls, 200 mm, area') || {}).rate }; });
ck(r2['Walls, 200 mm, area'] === 21 && r2['Walls, 200 mm, length'] === 7 && after.n === n1 && rated === 55 && after.rate === 55,
  'a longer wall in our model updates the same rows in Takeoff, none added, the estimator\'s rate kept (' + JSON.stringify({ r2, n1, after }) + ')');
const same = await page.evaluate(() => window.__a3dTakeoffCraft.state().sent);
await page.click('#a3d-ribbon [data-ribtab="arch"]'); await page.click('#a3d-ribbon [data-ribtab="takeoff"]'); await page.waitForTimeout(600);
const undoN = await fr().evaluate(() => window.takeoffcraft.model.state.items.length);
ck(same === (await page.evaluate(() => window.__a3dTakeoffCraft.state().sent)) && undoN === n1, 'shown again with nothing changed, nothing is sent');
const ran = await page.evaluate(() => window.__a3dHub.run('measure.area', 'takeoff'));
ck(ran === true, 'the hub runs a takeoff tool (Area) in TakeoffCraft');
await fr().locator('body').press('Escape');
const help = await page.evaluate(() => window.__a3dTakeoffCraft.act('help'));
ck(help === true, 'Help on the mode\'s bar presses TakeoffCraft\'s own Help');
await fr().evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
if (shots) await page.screenshot({ path: path.join(shots, 'v341-takeoff.png') });
await page.evaluate(() => window.__a3dRunCmd('takeoffcraft')); await page.waitForTimeout(400);
const left = await page.evaluate(() => ({ open: window.__a3dTakeoffCraft.state().open, shown: getComputedStyle(document.querySelector('.a3d-tca')).display }));
ck(!left.open && left.shown === 'none', 'the TAKEOFF command leaves the mode, its session kept (' + JSON.stringify(left) + ')');
await page.click('#a3d-ribbon [data-ribtab="parts"]');
await page.waitForFunction(() => window.__a3dPartCraft.state().ready, null, { timeout: 90000 }).catch(() => {});
await page.click('#a3d-ribbon [data-ribtab="takeoff"]'); await page.waitForTimeout(400);
const sw = await page.evaluate(() => ({ parts: window.__a3dPartCraft.state().open, takeoff: window.__a3dTakeoffCraft.state().open }));
ck(!sw.parts && sw.takeoff, 'Takeoff\'s tab goes from Parts straight to Takeoff (' + JSON.stringify(sw) + ')');
ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
