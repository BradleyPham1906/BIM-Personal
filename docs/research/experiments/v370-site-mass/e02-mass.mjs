/* V370 e02: Generate massing and a drawn mass: what the numbers, the usages and Make building get; what a second run takes away; what changes a mass's storeys. */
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
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, 'e02-' + n + '.png') }); };
const lot = { id: 'lot', t: 'property', name: 'Lot', layer: '0', pos: [0, 0, 0], y: 0, start: [-10, -10], legs: [{ az: 90, d: 60 }, { az: 180, d: 50 }, { az: 270, d: 60 }, { az: 0, d: 50 }], setbacks: [] };
const facts = () => page.evaluate(() => { const f = window.__a3dPresent.facts(); return { gba: f.gba, gfa: f.gfa, gfaMax: f.gfaMax, units: f.units, height: f.height, storeys: f.storeys }; });
const objs = () => page.evaluate(() => window.__a3dBimSel.objs().map((o) => [o.id.slice(0, 8), o.t, o.name, o.usage || '', !!o.massing, !!o.made]));
await page.evaluate((lot) => { window.__a3dTestSetObjs([lot]); window.__a3dZnSet('far', 3); window.__a3dZnSet('maxH', 25); window.__a3dZnSet('cover', 60); }, lot);
say('zoning gives', await page.evaluate(() => window.__a3dMass.calc()));
await page.evaluate(() => window.__a3dMass.gen()); await page.waitForTimeout(500);
let list = await page.evaluate(() => window.__a3dMass.list()); say('generated', list); say('objects', (await objs()).length); say('numbers', await facts()); await shot('1-generated');
/* a usage given to them all */
await page.evaluate(() => window.__a3dBimSel.objs().forEach((o) => { if (o.massing) o.usage = 'use-res'; })); await page.evaluate(() => window.__a3dTestSetObjs(window.__a3dBimSel.objs())); say('numbers once each storey has a usage', await facts());
/* drawn on: one moved, then generated again */
await page.evaluate(() => { const o = window.__a3dBimSel.objs().filter((o) => o.massing)[0]; o.name = 'My podium'; o.pos = [5, 0, 0]; });
await page.evaluate(() => window.__a3dMass.gen()); say('after a second run: my podium is there', (await objs()).some((o) => o[2] === 'My podium')); say('numbers after a second run', await facts());
/* beside a mass of the user's own */
await page.evaluate((lot) => window.__a3dTestSetObjs([lot, Object.assign(window.__V.box('Mine', 0, 0, 20, 20, 0, 12, 'use-res'))]), lot); say('my own mass', await facts());
await page.evaluate(() => window.__a3dMass.gen()); say('and generated', await facts());
/* made a building, then generated again */
await page.evaluate((lot) => window.__a3dTestSetObjs([lot]), lot); await page.evaluate(() => window.__a3dMass.gen());
const t0 = Date.now(); const made = await page.evaluate(() => window.__a3dMakeBuilding(window.__a3dBimSel.objs().filter((o) => o.massing).map((o) => o.id))); await until(() => (window.__a3dBldUse.levels() || []).length > 0, null, 30000);
say('made a building, ms ' + (Date.now() - t0), made); say('numbers', await facts());
await page.evaluate(() => window.__a3dMass.gen()); await page.waitForTimeout(800); say('generated again over the building', await facts()); say('objects', (await objs()).length);
if (errs.length) console.log('page errors', errs);
await browser.close(); srv.close();
