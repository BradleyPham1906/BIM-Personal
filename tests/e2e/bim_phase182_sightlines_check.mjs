/* bim_phase182_sightlines_check.mjs -- V182 browser check: Sightlines (bim/interiors-views-model.js): the isovist, its area, each window seen, eye height.
   calendar, kept with the project, and Home's workflow tools. 
     node tests/e2e/bim_phase182_sightlines_check.mjs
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
  await page.waitForFunction(() => window.__a3dIso && window.__a3dCurvedWall && window.__a3dRunAct && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V182 check, Chromium ' + browser.version());
await boot();
const I = (f, ...a) => page.evaluate(([f, a]) => window.__a3dIso[f](...a), [f, a]);

// a closed 4 m room, walls 0.2 thick, 3 m high, a window in the bottom wall, a partition inside
const room = await page.evaluate(() => window.__a3dCurvedWall([[0, 0], [4, 0], [4, 4], [0, 4]], [0, 0, 0, 0], 0.2, 3, 'center', true));
ck(!!room, 'a closed 4 m room');
const win = await page.evaluate((id) => window.__a3dWindowAt(id, [2, 0], 1.2, 1.2, 0.9), room);
ck(!!win, 'a 1.2 m window in the bottom wall, sill 0.9 m');

// 1. the ribbon starts the tool; the chip says geometry, not daylight
ck(await page.evaluate(() => window.__a3dRunAct('bim:sightlines')) && await I('on'), 'Sightlines starts from the ribbon action');
ck(/geometry, not daylight/.test(await page.evaluate(() => (document.getElementById('a3d-iso') || {}).textContent || '')), 'the chip says geometry, not daylight');

// 2. from the middle: the room and the view out of the window
const sc = await I('scene', 1.2);
ck(sc.walls === 1 && sc.windows === 1 && sc.segs === 10, 'at 1.2 m: one wall, one window, ten edges (' + JSON.stringify(sc) + ')');
let r = await I('at', 2, 2);
ck(r.n === 360 && r.windows.length === 1 && r.windows[0].fraction === 1, 'from the middle: 360 rays, the window fully seen (' + JSON.stringify(r.windows) + ')');
ck(r.area > 14.44 && r.area < Math.PI * 2500, 'the area is the room and the wedge out of the window, to 50 m (' + r.area.toFixed(2) + ' m2)');
ck(/Window_1: 100% seen/.test(await page.evaluate(() => document.getElementById('a3d-iso').textContent)), 'the chip lists the window, 100% seen');

// 3. a partition in front hides the window
await page.evaluate(() => window.__a3dCurvedWall([[1, 1], [3, 1]], [0], 0.2, 3, 'center', false));
r = await I('at', 2, 2);
ck(r.windows[0].fraction === 0, 'behind a partition: the window is not seen (' + r.windows[0].fraction + ')');
r = await I('at', 0.5, 0.5);
ck(r.windows[0].fraction > 0.5, 'from the corner past the partition: seen (' + r.windows[0].fraction + ')');

// 4. eye height: below the sill no window; above the walls open
ck(await I('eye', 0.5), 'eye height 0.5 m');
r = await I('at', 0.5, 0.5);
ck(r.windows.length === 0, 'at 0.5 m: below the sill, no window');
await I('eye', 1.2);
ck(!(await I('eye', 9)), 'an eye height of 9 m is refused');

// 5. drawn on the plan; Esc clears it
await page.evaluate(() => window.__a3dFlat && window.__a3dFlat(true));
await page.waitForTimeout(300);
await page.keyboard.press('Escape');
const escSt = [await I('on'), !!(await page.evaluate(() => document.getElementById('a3d-iso'))), await page.evaluate(() => { const a = document.activeElement; return a ? a.tagName + '#' + a.id : ''; })];
ck(!escSt[0] && !escSt[1], 'Esc stops the tool and removes the chip (' + escSt + ')');

// 6. phone, tablet: the chip fits
for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  await I('start'); await I('at', 2, 3);
  const box = await page.evaluate(() => { const r = document.getElementById('a3d-iso').getBoundingClientRect(); return [r.left, r.right, innerWidth]; });
  ck(box[0] >= 0 && box[1] <= box[2], 'the chip fits on ' + nm + ' (' + box.map(Math.round) + ')');
  await I('stop');
}
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
