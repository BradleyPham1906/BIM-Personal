/* bim_phase339_partcraft_check.mjs -- V339's browser check: the Parts mode (parts/partcraft-app.js) holds PartCraft's
   browser edition (runtime/partcraft-app/<version>/) without cross-origin isolation, as a tab of the app's ribbon after
   CAD; the selected solids go to it as STL by themselves, the part comes back in their place when the tab is left.
     node tests/e2e/bim_phase339_partcraft_check.mjs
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
console.log('V339 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV339 && window.__a3dRunCmd, null, { timeout: 60000 });
// our model: a 40 x 20 x 10 mm block (metres, Y up) and a wall it is not about, the block selected
await page.evaluate(() => {
  window.__a3dEnter();
  const box = (id, name, s, pos) => ({ id, t: 'solid', name, col: '#9db4c8', pos, mesh: { v: [[0, 0, 0], [s[0], 0, 0], [s[0], s[1], 0], [0, s[1], 0], [0, 0, s[2]], [s[0], 0, s[2]], [s[0], s[1], s[2]], [0, s[1], s[2]]],
    f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] } });
  window.__a3dTestSetObjs([box('blk', 'Block', [0.04, 0.01, 0.02], [1, 0, 2]), box('other', 'Other', [1, 1, 1], [5, 0, 5])]);
  window.__a3dPartCraft.select(['blk']);
});
await page.waitForTimeout(800);
const fr = () => page.frames().find((x) => /partcraft-app\/[0-9.]+\//.test(x.url()));
const pc = (f) => page.evaluate(f);

const tabs0 = await page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon [data-ribtab]')].map((b) => b.getAttribute('data-ribtab')));
const tabLabel = await page.evaluate(() => (document.querySelector('#a3d-ribbon [data-ribtab="parts"]') || {}).textContent);
const rail = await page.evaluate(() => getComputedStyle(document.querySelector('#a3d-rail .a3d-railbtn[data-tab="partcraft"]')).display);
ck(tabs0.indexOf('parts') > tabs0.indexOf('cad') && tabs0.indexOf('cad') > tabs0.indexOf('civil') && tabs0.indexOf('civil') > 0 && tabLabel === 'Parts' && rail === 'none', 'Parts is a tab of the ribbon (parts, V349c) after civil and cad, not a rail button (' + tabs0.join(', ') + ')');
const t0 = Date.now();
await page.click('#a3d-ribbon [data-ribtab="parts"]');
await page.waitForFunction(() => window.__a3dPartCraft.state().ready, null, { timeout: 90000 });
const ms = Date.now() - t0;
await page.waitForFunction(() => window.__a3dPartCraft.state().partSig, null, { timeout: 30000 }).catch(() => {});
const iso = await fr().evaluate(() => crossOriginIsolated);
const got = await fr().evaluate(() => { const p = window.partcraft, m = p.regen && p.regen.mesh; if (!m) return null;
  const P = m.positions, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i + k]); hi[k] = Math.max(hi[k], P[i + k]); }
  return { features: p.part.features.map((f) => f.type).join(','), size: [0, 1, 2].map((k) => Math.round((hi[k] - lo[k]) * 1000) / 1000).sort((a, b) => a - b) }; });
ck(!iso && got && got.features === 'import' && got.size.join(',') === '10,20,40', 'opened, Parts has the selected block by itself, 40 x 20 x 10 mm, with no cross-origin isolation (' + JSON.stringify({ ms, iso, got }) + ')');
await page.waitForTimeout(500);
const rib = await page.evaluate(() => ({ on: document.querySelector('#a3d-ribbon [data-ribtab="parts"]').classList.contains('on'),
  panels: [...document.querySelectorAll('#a3d-ribbon .a3d-rib-panel .a3d-rib-title')].map((t) => t.textContent),
  tools: document.querySelectorAll('#a3d-ribbon [data-ribpart]').length,
  icons: document.querySelectorAll('#a3d-ribbon [data-ribpart] i.bi').length,
  moves: [...document.querySelectorAll('#a3d-ribbon [data-ribpca]')].map((b) => b.getAttribute('data-ribpca')).join(','),
  bar: getComputedStyle(document.querySelector('.a3d-pca .a3d-pca-web')).display,
  own: getComputedStyle(document.querySelector('.a3d-pca iframe').contentDocument.querySelector('.pc-tools')).display,
  left: document.getElementById('a3d-shell').classList.contains('collapsed') }));
ck(rib.on && ['File', 'Sketch', 'Features'].every((g) => rib.panels.includes(g)) && rib.tools >= 30 && rib.icons >= 20 &&
  rib.moves === 'send,bring,help,settings' && rib.bar === 'none' && rib.own === 'none' && !rib.left,
  'the Parts tab is PartCraft\'s own toolbar with its icons; its own toolbar gives way and the app\'s left panel holds its panels (V349d) (' + JSON.stringify(rib) + ')');
const pressed = await page.evaluate(() => { document.querySelector('#a3d-ribbon [data-ribpart="sketch"]').click();
  return new Promise((r) => setTimeout(() => r(String(document.querySelector('.a3d-pca iframe').contentWindow.partcraft.tool || '')), 500)); });
ck(/sketch/.test(pressed), 'a tool on the ribbon (Sketch) runs in PartCraft (' + pressed + ')');
await fr().locator('body').press('Escape'); await fr().locator('body').press('Escape');
const geo = await page.evaluate(() => {
  const e = document.querySelector('.a3d-pca'), c = document.getElementById('a3d-canvas').parentElement, a = e.getBoundingClientRect(), b = c.getBoundingClientRect();
  return { tab: document.getElementById('a3d-shell').getAttribute('data-tab'), cls: document.body.classList.contains('a3d-pcamode'),
    fit: Math.abs(a.left - b.left) < 2 && Math.abs(a.top - b.top) < 2 && Math.abs(a.width - b.width) < 2 && Math.abs(a.height - b.height) < 2 };
});
ck(geo.tab === 'partcraft' && geo.cls && geo.fit, 'the Parts tab opens PartCraft over the drawing area (' + JSON.stringify(geo) + ')');
const look = await fr().evaluate(() => ({ title: document.title, bar: getComputedStyle(document.querySelector('.app-bar') || document.body).display, hw: localStorage.getItem('cc-hw-share') }));
ck(/World BIM Platform/.test(look.title) && look.bar === 'none' && look.hw === 'off', 'under the app\'s name and look, its own bar hidden, the hardware report off (' + JSON.stringify(look) + ')');

const objs = () => page.evaluate(() => window.__a3dState().objs.map((o) => o.name + (o.fromPart ? '*' : '')).sort().join(','));
const none = await page.evaluate(() => window.__a3dPartCraft.bring().then((r) => r));
ck(none === null && (await objs()) === 'Block,Other', 'Bring back with nothing changed in Parts brings nothing (' + await objs() + ')');
// a change in Parts: the block patterned twice, 60 mm apart along X (its own Linear pattern), then left by Architecture
const changed = await fr().evaluate(async () => { const p = window.partcraft, before = p.regen.mesh.indices.length / 3;
  p.commit('test', () => p.P.addFeature(p.part, 'lpattern', { seeds: [p.part.features[0].id], count: 2, spacing: 60 })); await p.built();
  return { before, after: p.regen.mesh.indices.length / 3, f: p.part.features.map((f) => f.type).join(',') }; }).catch((e) => ({ err: String(e).slice(0, 200) }));
ck(changed.f === 'import,lpattern' && changed.after === 2 * changed.before, 'the part is changed in Parts: a linear pattern (' + JSON.stringify(changed) + ')');
await page.click('#a3d-ribbon [data-ribtab="arch"]');
await page.waitForFunction(() => window.__a3dState().objs.some((o) => o.fromPart), null, { timeout: 15000 }).catch(() => {});
const after = await page.evaluate(() => { const o = window.__a3dState().objs.find((x) => x.fromPart); if (!o) return null;
  const V = o.mesh.v, lo = [0, 1, 2].map((k) => Math.min(...V.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...V.map((p) => p[k])));
  return { lo: lo.map((x) => Math.round(x * 1e4) / 1e4), hi: hi.map((x) => Math.round(x * 1e4) / 1e4), tri: o.mesh.f.length, names: window.__a3dState().objs.map((x) => x.name + (x.fromPart ? '*' : '')).sort().join(',') }; });
ck(after && after.lo.join(',') === '1,0,2' && after.hi.join(',') === '1.1,0.01,2.02' && after.tri === 24 && after.names === 'Block*,Other',
  'Architecture leaves Parts, and the changed part comes back where the block was, in its place (' + JSON.stringify(after) + ')');
const undo = await page.evaluate(() => { window.__a3dRunCmd('undo'); return window.__a3dState().objs.map((o) => o.name).sort().join(','); });
ck(undo === 'Block,Other', 'one Undo gives the block back (' + undo + ')');
const left = await page.evaluate(() => ({ open: window.__a3dPartCraft.state().open, shown: getComputedStyle(document.querySelector('.a3d-pca')).display }));
ck(!left.open && left.shown === 'none', 'another tab leaves the Parts mode, its session kept (' + JSON.stringify(left) + ')');
await page.evaluate(() => window.__a3dRunCmd('partcraft')); await page.waitForTimeout(400);
const again = await page.evaluate(() => ({ tab: document.querySelector('#a3d-ribbon .a3d-rib-tab.on').getAttribute('data-ribtab'), open: window.__a3dPartCraft.state().open }));
ck(again.tab === 'parts' && again.open, 'the PARTS command opens it again (' + JSON.stringify(again) + ')');
const ran = await page.evaluate(() => window.__a3dHub.run('extrude', 'parts'));
ck(ran === true, 'the hub runs a parts tool (Extrude) in PartCraft');
const help = await page.evaluate(() => window.__a3dPartCraft.act('help'));
ck(help === true, 'Help on the mode\'s bar presses PartCraft\'s own Help');
await fr().evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
if (shots) await page.screenshot({ path: path.join(shots, 'v339-parts.png') });
await page.click('#a3d-ribbon [data-ribtab="cad"]');
await page.waitForFunction(() => window.__a3dCadCraft.state().ready, null, { timeout: 90000 }).catch(() => {});
const sw = await page.evaluate(() => ({ parts: window.__a3dPartCraft.state().open, cad: window.__a3dCadCraft.state().open }));
ck(!sw.parts && sw.cad, 'CAD\'s tab goes from Parts straight to CAD (' + JSON.stringify(sw) + ')');
ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
