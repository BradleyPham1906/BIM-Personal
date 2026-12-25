/* V370 e03: a mass drawn with the bar's own button: the dialog, the numbers, what Properties offers to change its storeys; and the bar once it has settled. */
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
await page.evaluate((lot) => { window.__a3dTestSetObjs([lot]); for (const [k, v] of [['lat', '40'], ['lon', '-75'], ['tz', '-5']]) window.__a3dSetSun(k, v); window.__a3dZnSet('far', 3); window.__a3dZnSet('maxH', 25); }, lot); await page.waitForTimeout(1200);
say('steps, settled', await page.evaluate(() => [...document.querySelectorAll('.a3d-pasteps button')].map((b) => b.getAttribute('aria-label'))));
await page.click('.a3d-pasteps button >> nth=1'); await page.waitForTimeout(200); say('the Mass card', await page.evaluate(() => document.querySelector('#a3d-pacard').innerText.replace(/\n+/g, ' | '))); await page.click('#a3d-pacard [data-paact="mass"]'); await page.waitForTimeout(300);
say('its dialog', await page.evaluate(() => { const d = document.querySelector('.a3d-dlg'); return { text: d.innerText.replace(/\n+/g, ' | '), fields: [...d.querySelectorAll('input')].map((i) => [i.dataset.a3dp, i.value]) }; })); await shot('1-box');
await page.click('.a3d-dlg [data-a3dlg="ok"]'); await page.waitForTimeout(900);
say('drawn', await page.evaluate(() => window.__a3dBimSel.objs().filter((o) => o.t !== 'property').map((o) => ({ t: o.t, prm: o.prm, pos: o.pos, usage: o.usage })))); say('numbers', await facts()); await shot('2-drawn');
say('Properties', await page.evaluate(() => [...document.querySelectorAll('[id*=prop],[class*=prop]')].filter((e) => e.offsetParent && e.innerText && e.innerText.length > 60).slice(0, 1).map((e) => ({ at: e.id || e.className, text: e.innerText.replace(/\n+/g, ' | ').slice(0, 1300), fields: [...e.querySelectorAll('input,select')].filter((i) => i.offsetParent).map((i) => (i.getAttribute('aria-label') || Object.entries(i.dataset).join('=')) + ':' + i.value).slice(0, 30) }))));
if (errs.length) console.log('page errors', errs);
await browser.close(); srv.close();
