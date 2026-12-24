/* e03-report.mjs -- V366: the report (Site Analysis and DA) the app makes of the design of e01 once it is a building: which of
   its numbers and pictures are there. The solar study is run first, as a user would.
     node docs/research/experiments/v366-analyze-present/e03-report.mjs [shots-dir] */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..'), tall = false, shots = process.argv[2] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 300)));
await page.goto('http://127.0.0.1:' + srv.address().port + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV365 && window.__a3dMakeBuilding, null, { timeout: 60000 });
await page.evaluate((tall) => {
  window.__a3dEnter();
  const box = (id, x, z, w, d, y, h, usage) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], col: '#9fb7d6', usage, mesh: { v: [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d], [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], f: [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] } });
  window.__a3dTestSetObjs([{ id: 'LOT', t: 'sketch', name: 'Lot', col: '#5ec4b8', pos: [0, 0, 0], pts: [[-10, -10], [50, -10], [50, 40], [-10, 40]], y: 0, closed: true, layer: 'layer-0' }]);
  window.__a3dPropertyFromSketch('LOT');
  const lot = window.__a3dState().objs;
  window.__a3dTestSetObjs(lot.concat(tall ? [box('Tower', 5, 5, 24, 24, 0, 124, 'use-res')] : [box('Podium', 0, 0, 40, 30, 0, 4.5, 'use-ret'), box('Tower', 5, 5, 20, 20, 4.5, 24.8, 'use-res')]));
  window.__a3dZnSet('far', '4'); window.__a3dZnSet('maxH', '35'); window.__a3dZnSet('cover', '70');
}, tall);
await page.evaluate(() => { for (const [k, v] of [['lat', '40'], ['lon', '-75'], ['tz', '-5'], ['date', '2026-03-21'], ['time', '12:00']]) window.__a3dSetSun(k, v); });
await page.evaluate(() => window.__a3dMakeBuilding(['Podium', 'Tower'])); await page.evaluate(() => window.__a3dSolar({}));
const R = await page.evaluate(() => { const ids = window.__a3dReport.make(true), rep = window.__a3dReport.get(); return { ids, rows: ids.map((id) => ({ id, e: rep.entries[id], figs: window.__a3dReport.figs(id), txt: '' })), st: window.__a3dReport.status() }; });
for (const r of R.rows) { if (!/^DA|SA-0[238]/.test(r.e)) continue;
  await page.evaluate((id) => window.__a3dPresOpen(id), r.id); await page.waitForTimeout(500);
  const T = await page.evaluate(() => { const e = document.querySelector('.a3d-clb') || document.body; return { t: (e.innerText || '').replace(/\s+/g, ' ').slice(0, 5000), pics: e.querySelectorAll('img,canvas,svg').length }; });
  console.log(r.e, JSON.stringify(r.figs), 'pictures', T.pics, '| not there:', (T.t.match(/Not available|Not computed|No zoning|No climate|Not run/g) || []).length, '|', (T.t.match(/(Gross floor area|Floor area allowed|Levels|Rooms|Room area|Site area)[^|]{0,60}/g) || []).join(' | ').slice(0, 420));
  if (shots && /DA-0[2346]/.test(r.e)) await page.screenshot({ path: path.join(shots, 'e03-' + r.e + '.png') }); }
console.log('status', JSON.stringify(R.st).slice(0, 700));
await browser.close(); srv.close();
