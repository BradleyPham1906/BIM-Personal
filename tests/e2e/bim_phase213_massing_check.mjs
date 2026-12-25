/* bim_phase213_massing_check.mjs -- V213 browser check: Generate massing (site-tools/massing.js): storeys that fill the zoning envelope.
   calendar, kept with the project, and Home's workflow tools. 
     node tests/e2e/bim_phase213_massing_check.mjs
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
  await page.waitForFunction(() => window.__a3dMass && window.__a3dZnSet && window.__a3dCurvedWall && window.__a3dRunAct && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V213 check, Chromium ' + browser.version());
await boot();
const M = (f, ...a) => page.evaluate(([f, a]) => window.__a3dMass[f](...a), [f, a]);

// a 30 by 40 m lot, FAR 4, 30 m high, setbacks, coverage 70%
await page.evaluate(() => { const o = window.__a3dState().objs.filter((x) => x.t !== 'property');
  o.push({ id: 'LOT', t: 'sketch', name: 'Lot', col: '#5ec4b8', pos: [0, 0, 0], pts: [[0, 0], [30, 0], [30, 40], [0, 40]], y: 0, closed: true, layer: 'layer-0' });
  window.__a3dTestSetObjs(o); window.__a3dPropertyFromSketch('LOT'); });
for (const [k, v] of [['district', 'R7-2'], ['far', '4'], ['maxH', '30'], ['front', '3'], ['side', '2'], ['rear', '5'], ['cover', '70']]) await page.evaluate(([k, v]) => window.__a3dZnSet(k, v), [k, v]);
const C = await M('calc');
ck(C.achievable > 0 && C.plates.length > 0, 'the zoning gives an achievable area (' + Math.round(C.achievable) + ' m2, ' + C.plates.length + ' storeys, ' + C.governs + ')');

// 1. Generate massing makes the storeys
const made = await M('gen');
let L = await M('list');
ck(Array.isArray(made) && L.length === made.length && L.length > 0, 'Generate massing makes ' + L.length + ' masses on the layer Massing (V371: one for each run of equal storeys)');
const sum = L.reduce((t, q) => t + q.gfa, 0), n = L.reduce((t, q) => t + q.storeys, 0);
ck(Math.abs(sum - 4800) < 1 && n * L[0].ftf <= 30, 'their floor area is the FAR\'s, under the height limit (' + sum.toFixed(1) + ' m2 in ' + n + ' storeys)');
ck(L.every((q, i) => q.storey === 1 + L.slice(0, i).reduce((t, x) => t + x.storeys, 0) && q.usage), 'storeys numbered from the ground, each with its usage (' + L[0].usage + ')');
ck(L.every((q) => q.area / q.storeys <= 0.7 * 1200 + 0.01), 'no storey over the 70% coverage (' + Math.max(...L.map((q) => q.area / q.storeys)).toFixed(1) + ' m2)');
ck(L.every((q, i) => !i || Math.abs(q.y - L[i - 1].y - L[i - 1].storeys * q.ftf) < 1e-6), 'each mass stands on the last');

// 2. a second run replaces the first; one undo takes it back
await M('gen');
ck((await M('list')).length === L.length, 'a second run replaces the first, not adds to it');
await page.evaluate(() => window.__a3dRunCmd('undo'));
ck((await M('list')).length === L.length, 'undo goes back to the first run');
await page.evaluate(() => window.__a3dRunCmd('undo'));
ck((await M('list')).length === 0, 'undo again: no massing');

// 3. FAR 1: fewer storeys, the last one shrunk
await page.evaluate(() => window.__a3dZnSet('far', '1'));
await M('gen');
L = await M('list');
const C1 = await M('calc');
ck(Math.abs(L.reduce((t, q) => t + q.gfa, 0) - 1200) < 1 && C1.governs === 'FAR', 'FAR 1: 1200 m2 of GFA in ' + L.length + ' masses, the FAR governs');

// 4. the Site analysis panel's Zoning section has the button, and it runs
ck(await M('panel'), 'the Zoning section offers Generate massing');
ck(Array.isArray(await M('act')), 'its action generates the massing');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
