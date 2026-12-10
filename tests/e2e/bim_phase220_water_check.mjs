/* bim_phase220_water_check.mjs -- V220 browser check: Site, Water (render/water-layer.js): Rain flow's ponds on a bowl of
   terrain drawn as water in the rendered view at their filled level, the note that it is not a flood model, the moving
   surface and its still fallback, the panel on phone, tablet and desktop.
     node tests/e2e/bim_phase220_water_check.mjs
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
const until = (fn, arg, ms = 15000) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dWater && window.__a3dRendered && window.__a3dRainFlow && window.__a3dMakeTerrain && window.__a3dRunAct, null, { timeout: 60000 });
await page.evaluate(() => window.__a3dEnter());
console.log('V220 check, Chromium ' + browser.version());
const W = (f, ...a) => page.evaluate(([f, a]) => window.__a3dWater[f](...a), [f, a]);

// 1. the panel, before any rain: it says what to do
await page.evaluate(() => window.__a3dRunAct('bim:water'));
ck(await page.locator('#a3d-wtr').isVisible(), 'Site, Water opens the panel');
ck(/No rain flow yet/.test(await page.locator('#a3d-wtr [data-wtr="status"]').innerText()), 'without a rain flow it says to run one');
ck(/not a flood model/.test(await page.locator('#a3d-wtr').innerText()), 'the panel says the water is not a flood model');

// 2. a bowl of terrain, Rain flow from the panel: the ponds, the layer on
await page.evaluate(() => { window.__a3dTestSetObjs([]);
  window.__a3dMakeTerrain([[-60,-60,10,'',''],[60,-60,10,'',''],[60,60,10,'',''],[-60,60,10,'',''],[0,-60,10,'',''],[0,60,10,'',''],[-60,0,10,'',''],[60,0,10,'',''],[0,0,0,'',''],[20,20,4,'',''],[-20,-20,4,'','']]);
  window.__a3dSelectFor([]); window.__a3dFlat(false); window.__a3dCamSet({ pitch: 0.6, yaw: 0.7, dist: 180 }); });
await page.click('#a3d-wtr [data-wtract="rain"]');
let st = await W('state');
ck(st.ponds >= 1 && st.on === true, 'Run Rain flow finds the bowl\'s pond and shows the water (' + st.ponds + ' pond(s))');
ck(/pond/.test(await page.locator('#a3d-wtr [data-wtr="status"]').innerText()), 'the panel counts the ponds');

// 3. in the rendered view: drawn, with its note
await page.evaluate(() => window.__a3dRendered(true));
ck(await until(() => window.__a3dWater.state().drawn > 0 && !!document.getElementById('a3d-wtr-note')), 'the rendered view draws the water');
ck((await page.evaluate(() => window.__a3dRendered())).drew === true, 'the rendered view drew the frame');
ck(/not a flood model/.test(await page.locator('#a3d-wtr-note').innerText()), 'the note over the picture says it is not a flood model');
const A = await W('arrays', [0, 200, 150]), G = await W('arrays', [0, 9.5, 400]);
ck(A && A.cells > 0 && A.n === A.cells * 6, 'two triangles a pond cell (' + (A && A.cells) + ' cells)');
ck(A && A.hi - A.lo < 1e-3 && A.lo > 0 && A.lo < 10.1, 'still water is flat, at the spill level (' + (A && A.lo.toFixed(3)) + ' m)');
ck(A && G && G.amax > A.amax, 'Fresnel: brighter at a grazing look (' + (A && A.amax.toFixed(3)) + ' to ' + (G && G.amax.toFixed(3)) + ')');

// 4. the moving surface, and still again
await page.locator('#a3d-wtr [data-wtr="anim"]').check();
ck(await until(() => window.__a3dWater.state().tick > 3), 'the moving surface steps while the rendered view is open');
const M = await W('arrays', [0, 200, 150]);
ck(M && M.hi - M.lo > 1e-4, 'the moving surface is no longer flat (' + (M && (M.hi - M.lo).toFixed(4)) + ' m)');
await page.locator('#a3d-wtr [data-wtr="anim"]').uncheck();
const S2 = await W('arrays', [0, 200, 150]);
ck(S2 && S2.hi - S2.lo < 1e-3, 'unticked, still water again');

// 5. hidden; the note goes with the rendered view
await page.locator('#a3d-wtr [data-wtr="on"]').uncheck();
ck(await until(() => window.__a3dWater.state().drawn === 0 && !document.getElementById('a3d-wtr-note')), 'unticked, no water and no note');
await page.locator('#a3d-wtr [data-wtr="on"]').check();
await until(() => window.__a3dWater.state().drawn > 0);
await page.evaluate(() => window.__a3dRendered(false));
ck(await until(() => !document.getElementById('a3d-wtr-note')), 'the note goes with the rendered view');

for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  const b = await page.locator('#a3d-wtr').boundingBox();
  ck(b && b.x >= 0 && b.x + b.width <= w + 1, 'the panel fits on ' + nm + ' (' + Math.round(b.x) + ',' + Math.round(b.width) + ',' + w + ')');
}
await W('close');
ck(await page.locator('#a3d-wtr').count() === 0, 'Close removes the panel');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
await browser.close(); srv.close();
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
