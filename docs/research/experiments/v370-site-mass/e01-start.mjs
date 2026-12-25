/* V370 e01: a new project up to its first building numbers: the site found, a parcel made the lot, zoning, Generate massing, and what each hands to the next step. Live open data (Nominatim, Philadelphia). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const part = process.argv[2] || 'desktop', shots = process.argv[3] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage({ viewport: part === 'phone' ? { width: 390, height: 844 } : { width: 1600, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV367 && window.__a3dPresent, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__V = {
  box: (id, x, z, w, d, y, h, usage) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], col: '#9fb7d6', usage, mesh: { v: [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d], [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] } }),
  gba: () => { const s = window.__a3dUsageSummary(null); return { t: Math.round(s.total.GBA * 100) / 100, by: Object.fromEntries(s.rows.map((r) => [r.usage, Math.round(r.GBA * 100) / 100])), units: s.rows.map((r) => r.values.units).filter((x) => x != null)[0] }; } }; });
const J = JSON.stringify;
const say = (k, v) => console.log(k + ': ' + (typeof v === 'string' ? v : J(v)));
const until = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 15000, polling: 100 }).then(() => true, () => false);
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, 'e01-' + n + '.png') }); };
const steps = () => page.evaluate(() => [...document.querySelectorAll('.a3d-pasteps button')].map((b) => b.getAttribute('aria-label') || b.textContent.trim()));
say('steps at the start', await steps()); await shot('0');
/* the lot by hand: what the bar's button opens */
await page.evaluate(() => { for (const [k, v] of [['lat', '39.9626'], ['lon', '-75.1640'], ['tz', '-5']]) window.__a3dSetSun(k, v); });
await page.waitForTimeout(400);
await page.click('.a3d-pasteps button >> nth=0'); await page.waitForTimeout(200);
say('the Site card with a place', await page.evaluate(() => document.querySelector('#a3d-pacard') && document.querySelector('#a3d-pacard').innerText));
await page.click('#a3d-pacard [data-paact="property"]'); await page.waitForTimeout(300);
say('Draw the property line opens', await page.evaluate(() => { const d = document.querySelector('.a3d-dlg'); return d && { text: d.innerText.slice(0, 500), fields: d.querySelectorAll('input,textarea,select').length }; })); await shot('1-property');
await page.keyboard.press('Escape');
/* the lot from the city's parcels */
const P = await page.evaluate(() => window.__a3dDataPresets()); say('parcel presets', P.map((p) => p.name));
for (const i of [P.findIndex((p) => /Parcel/.test(p.name)), P.findIndex((p) => /oning/.test(p.name))]) {
  const p = P[i]; say('layer ' + p.name, await page.evaluate(async (p) => { const t = performance.now(), r = await window.__a3dDataAdd(p.url, p.name, p.color, p.credit); return { ms: Math.round(performance.now() - t), r, n: window.__a3dDataFeatures(r.id).length, keys: Object.keys((window.__a3dDataFeatures(r.id)[0] || {}).p || {}).slice(0, 24) }; }, p));
}
const L = await page.evaluate(() => window.__a3dDataLayers()); say('layers', L.map((l) => [l.name, l.status]));
const parcel = await page.evaluate((id) => { let best = -1, n = 0; window.__a3dDataFeatures(id).forEach((f, i) => { const a = f.p && (f.p.GROSS_AREA || f.p.gross_area || f.p.Shape__Area); if (a > n && a < 60000) { n = a; best = i; } }); if (best < 0) best = 0; window.__a3dDataSelect(id, best); return { best, n, id: window.__a3dDataToProperty() }; }, L[0].id);
say('the parcel made the lot', parcel); say('steps with place and lot', await steps());
say('zoning found by itself', await page.evaluate(() => window.__a3dZnFromLayer(false))); say('zoning record', await page.evaluate(() => { const z = window.__a3dZn(); return { far: z.far, maxH: z.maxH, cover: z.cover, district: z.district }; }));
say('massing with no limits', await page.evaluate(() => window.__a3dMass.calc()));
await shot('2-parcel');
if (errs.length) console.log('page errors', errs);
await browser.close(); srv.close();
