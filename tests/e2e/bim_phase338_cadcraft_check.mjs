/* bim_phase338_cadcraft_check.mjs -- V338's browser check: the CAD mode (cad/cadcraft-app.js) holds CadCraft's browser
   edition (runtime/cadcraft-app/<version>/) as a tab of the app's ribbon after Civil; our model goes to it as DXF by
   itself, what it draws comes back (only what is new or changed) when the tab is left, in place of what it brought before;
   the hub runs a cad tool in it, and another tab leaves it.
     node tests/e2e/bim_phase338_cadcraft_check.mjs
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
console.log('V338 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV338 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await page.waitForTimeout(1000);
// our model: a 10 x 6 rectangle and one line, by the app's own DXF import
const dxf = ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES',
  '0', 'LWPOLYLINE', '8', 'Plan', '90', '4', '70', '1', '10', '0', '20', '0', '10', '10', '20', '0', '10', '10', '20', '6', '10', '0', '20', '6',
  '0', 'LINE', '8', 'Plan', '10', '0', '20', '0', '30', '0', '11', '10', '21', '6', '31', '0', '0', 'ENDSEC', '0', 'EOF'].join('\n');
const n0 = await page.evaluate((t) => { window.__a3dImportDXF(t); return window.__a3dState().objs.length; }, dxf);
ck(n0 === 2, 'our model has a drawing: 2 objects (' + n0 + ')');
const fr = () => page.frames().find((x) => /cadcraft-app\/[0-9.]+\//.test(x.url()));
const cadN = () => page.evaluate(() => { const f = document.querySelector('.a3d-kca iframe'), d = f && f.contentWindow.cadcraft && f.contentWindow.cadcraft.doc; return d ? d.model.size : -1; });

const tabs0 = await page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon [data-ribtab]')].map((b) => b.getAttribute('data-ribtab')));
const tabLabel = await page.evaluate(() => (document.querySelector('#a3d-ribbon [data-ribtab="cad"]') || {}).textContent);
const rail = await page.evaluate(() => getComputedStyle(document.querySelector('#a3d-rail .a3d-railbtn[data-tab="cadcraft"]')).display);
ck(tabs0.indexOf('cad') > tabs0.indexOf('civil') && tabs0.indexOf('civil') > 0 && tabLabel === '2D drawing' && rail === 'none', '2D drawing is a tab of the ribbon (cad, V349c) after civil, not a rail button (' + tabs0.join(', ') + ')');
await page.click('#a3d-ribbon [data-ribtab="cad"]');
await page.waitForFunction(() => window.__a3dCadCraft.state().ready, null, { timeout: 90000 });
await page.waitForFunction(() => window.__a3dCadCraft.state().base, null, { timeout: 30000 }).catch(() => {});
const auto = await cadN();
ck(auto === 2, 'opened, CAD has our model by itself: 2 entities (' + auto + ')');
await page.waitForTimeout(500);
const rib = await page.evaluate(() => ({ on: document.querySelector('#a3d-ribbon [data-ribtab="cad"]').classList.contains('on'),
  panels: [...document.querySelectorAll('#a3d-ribbon .a3d-rib-panel .a3d-rib-title')].map((t) => t.textContent),
  tools: document.querySelectorAll('#a3d-ribbon [data-ribcad]').length,
  icons: document.querySelectorAll('#a3d-ribbon [data-ribcad] i.bi').length,
  moves: [...document.querySelectorAll('#a3d-ribbon [data-ribkca]')].map((b) => b.getAttribute('data-ribkca')).join(','),
  bar: getComputedStyle(document.querySelector('.a3d-kca .a3d-kca-web')).display,
  own: getComputedStyle(document.querySelector('.a3d-kca iframe').contentDocument.querySelector('.cc-tools')).display,
  left: document.getElementById('a3d-shell').classList.contains('collapsed') }));
const cmds = await fr().evaluate(() => new Set([...document.querySelectorAll('.cc-tools .cc-tool-group [data-cmd]')].map((b) => b.getAttribute('data-cmd'))).size);
ck(rib.on && ['File', 'Edit', 'View', 'Draw', 'Modify', 'Annotate', 'Blocks', 'Sheets'].every((g) => rib.panels.includes(g)) && rib.tools >= cmds && rib.icons >= 40 &&
  rib.moves === 'send,bring,help,settings' && rib.bar === 'none' && rib.own === 'none' && !rib.left,
  'the CAD tab is CadCraft\'s own toolbar, every tool of it (' + cmds + '), with its icons; its own toolbar gives way and the app\'s left panel holds its panels (V349d) (' + JSON.stringify(rib) + ')');
const pressed = await page.evaluate(() => { document.querySelector('#a3d-ribbon [data-ribcad="LINE"]').click();
  return new Promise((r) => setTimeout(() => { const d = document.querySelector('.a3d-kca iframe').contentWindow; r({ running: !!d.cadcraft.engine.running, prompt: (d.document.querySelector('.cc-prompt') || {}).textContent || '' }); }, 400)); });
ck(pressed.running && /point/i.test(pressed.prompt), 'a tool on the ribbon (Line) runs in CadCraft (' + JSON.stringify(pressed) + ')');
await fr().locator('body').press('Escape'); await fr().locator('body').press('Escape');
const geo = await page.evaluate(() => {
  const e = document.querySelector('.a3d-kca'), c = document.getElementById('a3d-canvas').parentElement, a = e.getBoundingClientRect(), b = c.getBoundingClientRect();
  return { tab: document.getElementById('a3d-shell').getAttribute('data-tab'), cls: document.body.classList.contains('a3d-kcamode'),
    fit: Math.abs(a.left - b.left) < 2 && Math.abs(a.top - b.top) < 2 && Math.abs(a.width - b.width) < 2 && Math.abs(a.height - b.height) < 2, w: Math.round(a.width), h: Math.round(a.height) };
});
ck(geo.tab === 'cadcraft' && geo.cls && geo.fit && geo.w > 600 && geo.h > 400, 'the CAD tab opens CadCraft over the drawing area (' + JSON.stringify(geo) + ')');
const look = await fr().evaluate(() => ({ title: document.title, bar: getComputedStyle(document.querySelector('.app-bar') || document.body).display,
  space: document.documentElement.getAttribute('data-space'), hw: localStorage.getItem('cc-hw-share') }));
ck(/World BIM Platform/.test(look.title) && look.bar === 'none' && /^(model|paper)$/.test(look.space) && look.hw === 'off',
  'under the app\'s name and look, its own bar hidden, the hardware report off (' + JSON.stringify(look) + ')');
const ext = await fr().evaluate(() => { const xs = [], ys = []; for (const e of window.cadcraft.doc.model.values()) { for (const p of (e.pts || [])) { xs.push(p.x); ys.push(p.y); } if ('x1' in e) { xs.push(e.x1, e.x2); ys.push(e.y1, e.y2); } }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((v) => Math.round(v * 1000) / 1000); });
ck(Math.abs(ext[2] - ext[0] - 10) < 1e-6 && Math.abs(ext[3] - ext[1] - 6) < 1e-6, 'the drawing is the size we drew it: 10 by 6 (' + ext.join(', ') + ')');

const own = () => page.evaluate(() => window.__a3dState().objs.map((o) => (o.fromCad ? 'cad' : 'own')).sort().join(','));
const none = await page.evaluate(() => window.__a3dCadCraft.bring().then((r) => r));
ck(none === null && (await own()) === 'own,own', 'Bring back with nothing changed in CAD brings nothing: our drawing is not doubled (' + await own() + ')');
// a change in CAD: a circle drawn there, brought back; a second circle, brought again, replaces what came the first time
const circle = (cx) => fr().evaluate((x) => { const d = window.cadcraft.doc; d.change('test', () => d.add({ type: 'circle', cx: x, cy: 3, r: 1 })); }, cx);
await circle(5);
const b1 = await page.evaluate(() => window.__a3dCadCraft.bring().then((r) => r && r.entities));
const o1 = await own();
await circle(8);
const b2 = await page.evaluate(() => window.__a3dCadCraft.bring().then((r) => r && r.entities));
const o2 = await own();
ck(b1 === 1 && b2 === 2 && /^cad,own,own$/.test(o1) && /^cad,cad,own,own$/.test(o2), 'what CAD drew comes back, and again in place of what it brought before (' + JSON.stringify({ b1, b2, o1, o2 }) + ')');
const ran = await page.evaluate(() => window.__a3dHub.run('trim', 'cad'));
ck(ran === true, 'the hub runs a cad tool (Trim) in CadCraft');
const help = await page.evaluate(() => window.__a3dCadCraft.act('help'));
ck(help === true, 'Help on the mode\'s bar presses CadCraft\'s own Help');
await fr().evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
if (shots) await page.screenshot({ path: path.join(shots, 'v338-cad.png') });

await circle(2);
await page.click('#a3d-ribbon [data-ribtab="arch"]');
await page.waitForFunction(() => window.__a3dState().objs.filter((o) => o.fromCad).length === 3, null, { timeout: 15000 }).catch(() => {});
const back2 = await page.evaluate(() => ({ tab: document.querySelector('#a3d-ribbon .a3d-rib-tab.on').getAttribute('data-ribtab') }));
ck(back2.tab === 'arch' && (await own()) === 'cad,cad,cad,own,own', 'Architecture leaves CAD, and what CAD drew comes back by itself, in place (' + back2.tab + ', ' + await own() + ')');
const left = await page.evaluate(() => ({ open: window.__a3dCadCraft.state().open, shown: getComputedStyle(document.querySelector('.a3d-kca')).display, cls: document.body.classList.contains('a3d-kcamode') }));
ck(!left.open && left.shown === 'none' && !left.cls, 'another tab leaves the CAD mode, its session kept (' + JSON.stringify(left) + ')');
await page.evaluate(() => window.__a3dRunCmd('cadcraft')); await page.waitForTimeout(400);
const ctab = await page.evaluate(() => ({ tab: document.querySelector('#a3d-ribbon .a3d-rib-tab.on').getAttribute('data-ribtab'), open: window.__a3dCadCraft.state().open }));
ck(ctab.tab === 'cad' && ctab.open && (await cadN()) === 5, 'the CAD command opens it again where it was (' + JSON.stringify(ctab) + ')');
await page.click('#a3d-ribbon [data-ribtab="civil"]');
await page.waitForFunction(() => window.__a3dCivilCraft.state().ready, null, { timeout: 90000 }).catch(() => {});
const sw = await page.evaluate(() => ({ cad: window.__a3dCadCraft.state().open, civil: window.__a3dCivilCraft.state().open, tab: document.getElementById('a3d-shell').getAttribute('data-tab') }));
ck(!sw.cad && sw.civil && sw.tab === 'civilcraft', 'Civil\'s tab goes from CAD straight to Civil (' + JSON.stringify(sw) + ')');
await page.click('#a3d-ribbon [data-ribtab="arch"]'); await page.waitForTimeout(600);
const home = await page.evaluate(() => document.getElementById('a3d-shell').getAttribute('data-tab'));
ck(home !== 'civilcraft' && home !== 'cadcraft', 'and Architecture leaves both, to one of the app\'s own tabs (' + home + ')');
await page.click('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]');
await page.waitForFunction(() => window.__a3dBimCraft.state().ready, null, { timeout: 90000 }); await page.waitForTimeout(1500);
await page.click('#a3d-ribbon [data-ribtab="cad"]'); await page.waitForTimeout(1000);
const fromBim = await page.evaluate(() => ({ cad: window.__a3dCadCraft.state().open, bim: window.__a3dBimCraft.state().open, tab: document.querySelector('#a3d-ribbon .a3d-rib-tab.on').getAttribute('data-ribtab') }));
ck(fromBim.cad && !fromBim.bim && fromBim.tab === 'cad', 'the BIM mode\'s ribbon has the CAD tab too, and it goes straight to CAD (' + JSON.stringify(fromBim) + ')');
ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
