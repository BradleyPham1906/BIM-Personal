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
// V248: curvature, ruggedness and a viewshed in the Site bar's Site analysis menu (docs/work-orders/v248/SPEC.md)
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dEnter && window.__a3dViewshed && window.__a3dDgRun, null, { timeout: 60000 });
await page.evaluate(() => window.__a3dEnter());
// a round hill 20 m high on a survey of the project's own, a point every 20 m
await page.evaluate(() => {
  const s = []; for (let x = -200; x <= 200; x += 20) for (let z = -200; z <= 200; z += 20) s.push([x, z, +(20 * Math.exp(-(x * x + z * z) / (70 * 70))).toFixed(3), '', '']);
  window.__a3dPushTestObj({ id: 'HILL', t: 'terrain', name: 'Hill survey', layer: 'layer-0', pos: [0, 0, 0], survey: s, rev: 1 });
});
const ws = await page.evaluate(() => window.__a3dViewshed.ws('site'));
ck(ws === 'site', 'the Site workspace (' + ws + ')');
// the menu holds the three, and the viewshed's controls
await page.click('[data-sbr="menu:analysis"]');
const menu = await page.evaluate(() => ['curvature', 'rugged', 'viewshed'].map((a) => !!document.querySelector('[data-sbr="an:' + a + '"]'))
  .concat([!!document.querySelector('[data-sbr-in="vs:eye"]'), !!document.querySelector('[data-sbr-in="vs:tgt"]'), !!document.querySelector('[data-sbr-in="vs:r"]'), !!document.querySelector('[data-sbr="vspick"]')]));
ck(menu.every(Boolean), 'Site analysis lists Curvature, Ruggedness and Viewshed, with Eye, Target, Radius and Pick a point (' + menu + ')');
// Curvature, from the menu
await page.click('[data-sbr="an:curvature"]');
const cur = await page.evaluate(() => { const R = window.__a3dDgState().runs.curvature; const L = window.__a3dDgList('curvature'); return { leg: R && R.legend.length, note: R && R.note, src: R && R.source, ks: L.map((o) => o.k) }; });
ck(cur.leg === 4 && cur.ks.includes('curv:0') && cur.ks.includes('curv:2'), 'Curvature: convex and concave ground on the hill, a legend of 4 (' + JSON.stringify(cur) + ')');
ck(/Hill survey/.test(cur.src || ''), 'Curvature names its ground (' + cur.src + ')');
// Ruggedness
await page.click('[data-sbr="menu:analysis"]');
await page.click('[data-sbr="an:rugged"]');
const rug = await page.evaluate(() => { const R = window.__a3dDgState().runs.rugged; const L = window.__a3dDgList('rugged'); return { leg: R && R.legend.length, n: L.length }; });
ck(rug.leg === 5 && rug.n === 5, 'Ruggedness: five fifths drawn and in the legend (' + JSON.stringify(rug) + ')');
// Viewshed from the site's centre, on the hilltop: all of the hill seen
await page.evaluate(() => window.__a3dDgRun('viewshed'));
const v0 = await page.evaluate(() => { const R = window.__a3dDgState().runs.viewshed; const L = window.__a3dDgList('viewshed'); return { note: R && R.note, ks: L.map((o) => o.k) }; });
ck(v0.ks.includes('seen') && v0.ks.includes('eye') && /site's centre/.test(v0.note), 'Viewshed from the hilltop: seen ground and the viewpoint, the note says where from (' + JSON.stringify(v0) + ')');
// the eye height from the bar's field
await page.click('[data-sbr="menu:analysis"]');
await page.fill('[data-sbr-in="vs:eye"]', '2.5');
await page.dispatchEvent('[data-sbr-in="vs:eye"]', 'change');
ck((await page.evaluate(() => window.__a3dViewshed.get().eye)) === 2.5, 'the Eye field sets the eye height');
// Pick a point: from the foot of the hill's west side, the far side is hidden
await page.click('[data-sbr="vspick"]');
const tool = await page.evaluate(() => window.__a3dState && window.__a3dState().sk ? window.__a3dState().sk.tool : (window.__a3dViewshed.get(), null));
await page.evaluate(() => window.__a3dPlacePoint(-150, 0));
const v1 = await page.evaluate(() => { const L = window.__a3dDgList('viewshed'); return { at: window.__a3dViewshed.get().at, ks: L.map((o) => o.k), note: window.__a3dDgState().runs.viewshed.note }; });
ck(v1.at && v1.at[0] === -150 && v1.at[1] === 0, 'Pick a point: the click sets the viewpoint (' + JSON.stringify(v1.at) + ', tool ' + tool + ')');
ck(v1.ks.includes('hidden') && v1.ks.includes('seen') && v1.note === '', 'from the west foot the hill hides its east side (' + JSON.stringify(v1.ks) + ')');
// undo takes the viewpoint back
await page.evaluate(() => window.__a3dRunCmd('undo'));
ck(!!(await page.evaluate(() => window.__a3dViewshed.get().at === null || window.__a3dViewshed.get().at[0] !== -150)), 'undo takes the viewpoint back');
// a bad radius is refused
const bad = await page.evaluate(() => window.__a3dViewshed.set('r', 3));
ck(bad === false, 'a radius under 10 m is refused');
// the menu fits on phone, tablet and desktop
for (const [w, h] of [[390, 844], [820, 1180], [1600, 900]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.evaluate(() => { const m = document.querySelector('.a3d-sbr-menu'); if (!m || m.offsetParent === null) document.querySelector('[data-sbr="menu:analysis"]').click(); });
  await page.waitForTimeout(150);
  const r = await page.evaluate(() => { const m = document.querySelector('.a3d-sbr-menu'); if (!m) return null; const b = m.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, W: innerWidth, H: innerHeight }; });
  ck(r && r.l >= 0 && r.r <= r.W + 1, 'the menu fits across at ' + w + 'x' + h + ' (' + JSON.stringify(r) + ')');
  await page.evaluate(() => document.querySelector('[data-sbr="menu:analysis"]').click());
}
ck(errs.length === 0, 'no page errors (' + errs.join(' | ') + ')');
console.log(pass + '/' + (pass + fail) + ' passed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
