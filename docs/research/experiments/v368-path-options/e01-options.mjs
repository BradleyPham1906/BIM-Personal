/* V368/V369 e01: two design options today, through History: the actions, the numbers compared, the store, what each keeps to itself. */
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
const until = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 20000, polling: 100 }).then(() => true, () => false);
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, 'v367-' + part + '-' + n + '.png') }); };
await page.evaluate(() => { for (const [k, v] of [['lat', '40'], ['lon', '-75'], ['tz', '-5'], ['date', '2026-03-21'], ['time', '12:00']]) window.__a3dSetSun(k, v); });
const lot = `{ id: 'lot', t: 'property', name: 'Lot', layer: '0', pos: [0, 0, 0], y: 0, start: [-10, -10], legs: [{ az: 90, d: 60 }, { az: 180, d: 50 }, { az: 270, d: 60 }, { az: 0, d: 50 }], setbacks: [] }`;
const design = (tall) => page.evaluate(([lot, tall]) => {
  const V = window.__V, L = (0, eval)('(' + lot + ')');
  window.__a3dTestSetObjs(tall ? [V.box('M40', 0, 0, 24, 24, 0, 124, 'use-res'), L] : [V.box('Podium', 0, 0, 40, 30, 0, 4.5, 'use-ret'), V.box('Tower', 5, 5, 20, 20, 4.5, 24.8, 'use-res'),
    Object.assign(V.box('Next', 60, 0, 15, 20, 0, 12), { context: { kind: 'building' }, usage: undefined }), L]);
  window.__a3dZnSet('far', 4); window.__a3dZnSet('maxH', 25); window.__a3dZnSet('cover', 70);
}, [lot, tall]);

const say = (k, v) => console.log(k + ': ' + (typeof v === 'string' ? v : J(v)));
await design();
await page.evaluate(() => window.__a3dMakeBuilding(['Podium', 'Tower'])); await until(() => (window.__a3dBldUse.levels() || []).length === 9, null, 40000);
await page.evaluate(() => window.__a3dStudy.run());
say('branch before a version', await page.evaluate(() => window.__a3dBranchNew('Option B')));
const sz = () => page.evaluate(() => window.__a3dHistory().size);
say('version', await page.evaluate(() => { const t = performance.now(), r = window.__a3dHistCommit('A'); return { ms: Math.round(performance.now() - t), error: r.error }; })); say('store after 1 version', await sz());
say('branch', await page.evaluate(() => window.__a3dBranchNew('Option B')));
await page.evaluate(() => { const t = window.__a3dBimSel.objs(); window.__a3dTestSetObjs([window.__V.box('Slab', 0, 0, 40, 15, 0, 18.6, 'use-res')].concat(t.filter((o) => o.t === 'property' || o.context))); window.__a3dZnSet('maxH', 40); });
say('switch with work not kept', await page.evaluate(() => window.__a3dBranchSwitch('main')));
await page.evaluate(() => window.__a3dHistCommit('B')); say('store after 2 versions', await sz());
say('compare, ms and rows', await page.evaluate(() => { const t = performance.now(), c = window.__a3dBranchCompare(); return { ms: Math.round(performance.now() - t), c }; }));
say('B', await page.evaluate(() => { const f = window.__a3dPresent.facts(); return { gba: f.gba, gfa: f.gfa, units: f.units, height: f.height, heightMax: f.heightMax, parts: window.__a3dBimSel.objs().filter((o) => o.bim && o.bim.building).length, building: window.__a3dBuilding.state() }; }));
say('switch to A', await page.evaluate(() => { const t = performance.now(), r = window.__a3dBranchSwitch('main'); return { ms: Math.round(performance.now() - t), r }; }));
await page.waitForTimeout(1500);
say('A', await page.evaluate(() => { const f = window.__a3dPresent.facts(), s = window.__a3dStudy.rec('solar'); return { gba: f.gba, gfa: f.gfa, units: f.units, height: f.height, heightMax: f.heightMax, solar: s && { kwh: Math.round(s.r.roofKwh), why: s.why } }; }));

if (errs.length) console.log('page errors', errs);
await browser.close(); srv.close();
