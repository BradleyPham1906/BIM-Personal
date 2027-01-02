/* bim_phase343_modelcraft_check.mjs -- V343's browser check: the Model mode (model/modelcraft-app.js) holds ModelCraft's
   browser edition (runtime/modelcraft-app/<version>/) as a tab of the app's ribbon after Takeoff, beside the app's own
   modeller; the selected solids go to it by themselves, and what is modelled there comes back in their place on leaving.
     node tests/e2e/bim_phase343_modelcraft_check.mjs [shots-dir]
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
console.log('V343 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV343 && window.__a3dRunCmd, null, { timeout: 60000 });
// our model: a 2 x 3 x 1 m box, selected, and a second one left alone
await page.evaluate(() => window.__a3dEnter());
await page.evaluate(() => {
  const box = (x0, y0, z0, x1, y1, z1) => ({ v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] });
  window.__a3dTestSetObjs([{ id: 'b1', t: 'solid', name: 'Block', col: '#cccccc', pos: [0, 0, 0], mesh: box(0, 0, 0, 2, 3, 1) },
    { id: 'b2', t: 'solid', name: 'Other', col: '#cccccc', pos: [5, 0, 0], mesh: box(0, 0, 0, 1, 1, 1) }]);
  window.__a3dSelectFor(['b1']);
});
await page.waitForTimeout(400);
const fr = () => page.frames().find((x) => /modelcraft-app\/[0-9.]+\//.test(x.url()));
const tris = () => page.evaluate(async () => { const b = await window.__a3dModelCraft.stl(); return b ? new DataView(b.buffer, b.byteOffset).getUint32(80, true) : 0; });

const tabs0 = await page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon [data-ribtab]')].map((b) => b.getAttribute('data-ribtab')));
const tabLabel = await page.evaluate(() => (document.querySelector('#a3d-ribbon [data-ribtab="model"]') || {}).textContent);
const rail = await page.evaluate(() => getComputedStyle(document.querySelector('#a3d-rail .a3d-railbtn[data-tab="modelcraft"]')).display);
ck(tabs0.indexOf('model') > tabs0.indexOf('takeoff') && tabs0.indexOf('takeoff') > 0 && tabLabel === '3D model' && rail === 'none', '3D model is a tab of the ribbon (model, V349c) after takeoff, not a rail button (' + tabs0.join(', ') + ')');
const t0 = Date.now();
await page.click('#a3d-ribbon [data-ribtab="model"]');
await page.waitForFunction(() => window.__a3dModelCraft.state().ready, null, { timeout: 90000 });
const ms = Date.now() - t0;
await page.waitForFunction(() => window.__a3dModelCraft.state().sent, null, { timeout: 30000 }).catch(() => {});
const n1 = await tris();
const st1 = await page.evaluate(() => ({ sent: window.__a3dModelCraft.state().sent, ids: window.__a3dModelCraft.state().sentIds }));
ck(n1 === 12 && st1.sent === 'Block.stl' && st1.ids.join() === 'b1', 'opened, Model has the selected solid by itself: 12 triangles (' + JSON.stringify({ ms, n1, st1 }) + ')');
const size = await page.evaluate(async () => { const b = await window.__a3dModelCraft.stl(), dv = new DataView(b.buffer, b.byteOffset), n = dv.getUint32(80, true), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const x = dv.getFloat32(84 + i * 50 + 12 + j * 12 + k * 4, true); lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }
  return hi.map((h, k) => Math.round(h - lo[k]) / 1000); });
ck(size[0] === 2 && size[1] === 1 && size[2] === 3, 'in ModelCraft\'s axes, Z up, as its own STL writer gives them back: 2 wide, 1 deep, 3 high (' + JSON.stringify(size) + ')');
const rib = await page.evaluate(() => ({ on: document.querySelector('#a3d-ribbon [data-ribtab="model"]').classList.contains('on'),
  panels: [...document.querySelectorAll('#a3d-ribbon .a3d-rib-panel .a3d-rib-title')].map((t) => t.textContent),
  tools: document.querySelectorAll('#a3d-ribbon [data-ribmdl]').length,
  icons: document.querySelectorAll('#a3d-ribbon [data-ribmdl] i.bi').length,
  exports: document.querySelectorAll('#a3d-ribbon [data-ribmdl^="export:"]').length,
  moves: [...document.querySelectorAll('#a3d-ribbon [data-ribmdc]')].map((b) => b.getAttribute('data-ribmdc')).join(','),
  bar: getComputedStyle(document.querySelector('.a3d-mdc .a3d-mdc-web')).display,
  own: getComputedStyle(document.querySelector('.a3d-mdc iframe').contentDocument.querySelector('.mc-tools')).display,
  left: document.getElementById('a3d-shell').classList.contains('collapsed') }));
ck(rib.on && ['File', 'Draw', 'Modify', 'Organize'].every((g) => rib.panels.includes(g)) && rib.tools >= 40 && rib.icons >= 30 &&
  rib.moves === 'send,bring,help,settings' && rib.bar === 'none' && rib.own === 'none' && !rib.left,
  'the Model tab is ModelCraft\'s own toolbar with its icons; its own toolbar gives way and the app\'s left panel holds its panels (V349d) (' + JSON.stringify(rib) + ')');
const pressed = await page.evaluate(() => { const b = document.querySelector('#a3d-ribbon [data-ribmdl="tool:push"]'); if (!b) return 'no button'; b.click();
  return new Promise((r) => setTimeout(() => r(String(document.querySelector('.a3d-mdc iframe').contentWindow.modelcraft.tools.name || '')), 400)); });
ck(pressed === 'push', 'a tool on the ribbon (Push/Pull) runs in ModelCraft (' + pressed + ')');
await fr().locator('body').press('Escape');
const geo = await page.evaluate(() => {
  const e = document.querySelector('.a3d-mdc'), c = document.getElementById('a3d-canvas').parentElement, a = e.getBoundingClientRect(), b = c.getBoundingClientRect();
  return { tab: document.getElementById('a3d-shell').getAttribute('data-tab'), cls: document.body.classList.contains('a3d-mdcmode'),
    fit: Math.abs(a.left - b.left) < 2 && Math.abs(a.top - b.top) < 2 && Math.abs(a.width - b.width) < 2 && Math.abs(a.height - b.height) < 2 };
});
ck(geo.tab === 'modelcraft' && geo.cls && geo.fit, 'the Model tab opens ModelCraft over the drawing area (' + JSON.stringify(geo) + ')');
const look = await fr().evaluate(() => ({ title: document.title, hw: localStorage.getItem('cc-hw-share') }));
ck(/World BIM Platform/.test(look.title) && look.hw === 'off', 'under the app\'s name, the hardware report off (' + JSON.stringify(look) + ')');
const ran = await page.evaluate(() => window.__a3dHub.run('model.rotate', 'model'));
const tool = await fr().evaluate(() => window.modelcraft.tools.name);
ck(ran === true && tool === 'rotate', 'the hub runs a model tool (Rotate) in ModelCraft (' + tool + ')');
await fr().locator('body').press('Escape');

// modelled there: everything selected and a mirrored copy made (ModelCraft's own Flip copy); leaving brings it back
const made = await fr().evaluate(async () => { const q = (s) => document.querySelector('.mc-tools ' + s);
  q('[data-act="select-all"]').click(); await new Promise((r) => setTimeout(r, 150)); q('[data-act="flipcopy-x"]').click(); await new Promise((r) => setTimeout(r, 400)); return true; });
const n2 = await tris();
ck(made && n2 === 24, 'a mirrored copy made in ModelCraft: 24 triangles there (' + n2 + ')');
await page.click('#a3d-ribbon [data-ribtab="arch"]');
await page.waitForTimeout(800);
const back = await page.evaluate(() => { const o = window.__a3dState().objs; return o.map((x) => ({ id: x.id, from: !!x.fromModelCraft, f: x.mesh && x.mesh.f ? x.mesh.f.length : 0 })); });
const mc = back.filter((x) => x.from);
ck(mc.length === 1 && mc[0].f === 24 && !back.some((x) => x.id === 'b1') && back.some((x) => x.id === 'b2'),
  'leaving brings ModelCraft\'s model back in place of the solid sent; the other solid stays (' + JSON.stringify(back) + ')');
await page.click('#a3d-ribbon [data-ribtab="model"]'); await page.waitForTimeout(500);
await page.click('#a3d-ribbon [data-ribtab="arch"]'); await page.waitForTimeout(500);
const again = await page.evaluate(() => { const o = window.__a3dState().objs; return o.filter((x) => x.fromModelCraft).length + '/' + o.length; });
ck(again === '1/2', 'shown and left again with nothing changed, nothing more comes back (' + again + ')');
await page.click('#a3d-ribbon [data-ribtab="model"]'); await page.waitForTimeout(400);
const help = await page.evaluate(() => window.__a3dModelCraft.act('help'));
ck(help === true, 'Help on the mode\'s bar presses ModelCraft\'s own Help');
await fr().evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
if (shots) await page.screenshot({ path: path.join(shots, 'v343-model.png') });
await page.evaluate(() => window.__a3dRunCmd('modelcraft')); await page.waitForTimeout(400);
const left = await page.evaluate(() => ({ open: window.__a3dModelCraft.state().open, shown: getComputedStyle(document.querySelector('.a3d-mdc')).display }));
ck(!left.open && left.shown === 'none', 'the MODELCRAFT command leaves the mode, its session kept (' + JSON.stringify(left) + ')');
ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
