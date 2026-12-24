/* e01-same-design.mjs -- V366: one design through every analysis twice, as masses and as the building MAKEBUILDING makes of
   them. A 40 x 30 x 4.5 m podium with a 20 x 20 x 24.8 m tower on a 60 x 50 m lot. By hand: exposed facade 140*4.5 + 80*24.8 =
   2614 m2; roof seen from above 1200 m2; GBA 4400 m2; height 29.3 m; coverage 1200/3000 = 40 %.
     node docs/research/experiments/v366-analyze-present/e01-same-design.mjs [40]   (40: a 40-storey tower, times only) */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..'), tall = process.argv[2] === '40';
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
const measure = (what) => page.evaluate(async ({ what, tall }) => {
  const R = { what }, r2 = (v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v, T = (f) => { const t = performance.now(), x = f(); return [x, Math.round(performance.now() - t)]; };
  const objs = window.__a3dState().objs; R.solids = objs.filter((o) => o.t === 'solid').length; R.building = objs.filter((o) => o.bim && o.bim.building).length;
  const [sh, ms] = T(() => window.__a3dSunHours({ date: '2026-03-21', res: 120 }));
  R.sunhours = sh.error || { ms, sixPlus: r2(sh.sixPlus * 100), min: r2(sh.min), roofCells: r2(sh.roof.reduce((a, b) => a + b, 0) * sh.cell * sh.cell) };
  let t = performance.now(); const so = await window.__a3dSolar({});
  if (so.error) R.solar = so.error; else { let fa = 0, fk = 0, ra = 0, rk = 0; for (const o of Object.values(so.objects)) { fa += o.facade.area; fk += o.facade.kwh; ra += o.roof.area; rk += o.roof.kwh; }
    R.solar = { ms: Math.round(performance.now() - t), solids: so.count, facadeArea: r2(fa), facadeKwhm2: r2(fk / fa), roofArea: r2(ra), roofKwhm2: r2(rk / ra), roofMWh: r2(rk / 1000) }; }
  const G = window.__a3dLbStudyGeo(null); R.ladybug = { sensors: G.faces, solids: G.solids, tris: G.tris };
  R.live = {}; for (const k of ['gfa', 'levels', 'rooms', 'rooms.area', 'site.area', 'far.gfa', 'sun.sixplus', 'solar.roofkwh']) { const g = window.__a3dLive.get(k); R.live[k] = g.st === 'ok' ? r2(g.v) : g.st + ': ' + g.why; }
  const Z = window.__a3dZnCalc(); R.zoning = Z.error || { height: r2(Z.proposed.height), gfa: r2(Z.proposed.gfa), cover: r2(Z.proposed.coverArea), over: Z.proposed.over ? Z.proposed.over.length : Z.proposed.out && Z.proposed.out.length };
  R.usage = window.__a3dUsageSummary(null).rows.map((r) => [r.usage, r2(r.GBA)]);
  const lens = window.__a3dLens('usage'); R.lensUsage = {}; for (const o of objs) if (o.t === 'solid') { let v; try { v = window.__a3dLensValue(o.id); } catch (e) { v = String(e).slice(0, 60); } const k = JSON.stringify(v && v.name !== undefined ? v.name : v); R.lensUsage[k] = (R.lensUsage[k] || 0) + 1; } window.__a3dLens('');
  R.cards = window.__a3dAnalyzeCards().filter((c) => ['areas', 'solar', 'sunhours', 'stats', 'wind'].includes(c.id)).map((c) => c.id + ' [' + c.state + '] ' + c.status);
  return R; }, { what, tall });
console.log(JSON.stringify(await measure('masses')));
const t0 = Date.now(), made = await page.evaluate((tall) => window.__a3dMakeBuilding(tall ? ['Tower'] : ['Podium', 'Tower']), tall);
await page.waitForTimeout(500);
console.log('made', JSON.stringify(made).slice(0, 200), Date.now() - t0, 'ms');
console.log('kept results after making:', JSON.stringify(await page.evaluate(() => ({ cards: window.__a3dAnalyzeCards().filter((c) => ['solar', 'sunhours'].includes(c.id)).map((c) => c.id + ' ' + c.state), roof: window.__a3dLive.get('solar.roofkwh') }))));
if (tall) console.log('building, 40 storeys: the sizes only'); 
console.log(JSON.stringify(await measure('building')));
await browser.close(); srv.close();
