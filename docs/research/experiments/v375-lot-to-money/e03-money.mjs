/* V375 e03: from a mass to a yield in the shipped Pro forma: what has to be typed, and what follows when the mass grows.
     node docs/research/experiments/v375-lot-to-money/e03-money.mjs */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import path from 'node:path'; import fs from 'node:fs'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const srv = http.createServer((q, r) => { const p = path.join(root, q.url.split('?')[0]); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [w, h, n] of [[1280, 800, 'desktop'], [390, 844, 'phone']]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, locale: 'en-US' }); await p.route(/^https:/, (r) => r.abort()); await p.goto('http://127.0.0.1:' + srv.address().port + '/canvas_v10.html'); await p.waitForFunction(() => window.__a3dPfm && window.__a3dMn, null, { timeout: 60000 });
  console.log(n, JSON.stringify(await p.evaluate(async () => {
    window.__a3dEnter(); const id = window.__a3dMn.add(), P = window.__a3dPfm, y = () => { const W = P.work(); return { income: Math.round(W.totals.effective), cost: Math.round(W.cost), yield: W.metrics.yieldOnCost && +(W.metrics.yieldOnCost * 100).toFixed(2) }; };
    P.open(); const blank = document.getElementById('a3d-pfm').innerText.replace(/\s+/g, ' ').slice(0, 260), fields0 = document.querySelectorAll('#a3d-pfm input,#a3d-pfm select').length;
    P.add('line'); P.add('cost'); P.set('lines.0.name', 'Rent'); P.set('lines.0.usage', 'use-res'); P.set('lines.0.rate', 25); P.set('opex', 50000); P.set('costs.0.name', 'Construction'); P.set('costs.0.amount', 3000000); P.set('cap', 0.06);
    const four = y(), r = document.getElementById('a3d-pfm').getBoundingClientRect(), qty = (document.querySelector('[data-pfmqty]') || {}).textContent, small = [...document.querySelectorAll('#a3d-pfm input,#a3d-pfm select,#a3d-pfm button')].filter((e) => e.getBoundingClientRect().height < 24).length;
    await window.__a3dMn.set(id, 8); return { blank, fields0, four, eight: y(), qty, box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], small, inPath: /yield|cost/i.test((document.getElementById('a3d-path') || {}).innerText || ''), opts: JSON.stringify(window.__a3dOptions.list()).includes('yield') }; })));
  await p.close();
}
await b.close(); srv.close();
