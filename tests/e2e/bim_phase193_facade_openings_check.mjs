/* bim_phase193_facade_openings_check.mjs -- V193 browser check: Openings on a Facade (bim/facade-openings-ui.js): draw, Regularise, Apply.
   calendar, kept with the project, and Home's workflow tools. 
     node tests/e2e/bim_phase193_facade_openings_check.mjs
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
  await page.waitForFunction(() => window.__a3dFop && window.__a3dCurvedWall && window.__a3dRunAct && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V193 check, Chromium ' + browser.version());
await boot();
const F = (f, ...a) => page.evaluate(([f, a]) => window.__a3dFop[f](...a), [f, a]);

const wall = await page.evaluate(() => window.__a3dCurvedWall([[0, 0], [10, 0]], [0], 0.2, 3, 'center', false));
ck(!!wall, 'a 10 m wall, 3 m high');
await page.evaluate((id) => { window.__a3dSelSet([id]); }, wall);

// 1. the ribbon opens the facade of the selected wall
ck(await page.evaluate(() => window.__a3dRunAct('bim:facadeopenings')) && await page.evaluate(() => !!document.querySelector('#a3d-fop [data-fopsvg]')), 'Openings on a Facade opens the wall\'s elevation');

// 2. a drag on the facade draws a rectangle
const box = await page.evaluate(() => { const r = document.querySelector('#a3d-fop [data-fopsvg]').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
const sx = (m) => box[0] + 14 + m * (box[2] - 28) / 10, sy = (m) => box[1] + box[3] - 14 - m * (box[3] - 28) / 3;
await page.mouse.move(sx(2), sy(2.1)); await page.mouse.down(); await page.mouse.move(sx(3), sy(1.5)); await page.mouse.move(sx(3.2), sy(0.9)); await page.mouse.up();
let R = await F('rects');
ck(R.length === 1 && Math.abs(R[0].w - 1.2) < 0.1 && Math.abs(R[0].y - 0.9) < 0.1, 'a drag draws a 1.2 m window, sill 0.9 (' + JSON.stringify(R[0]) + ')');

// 3. two more, slightly off; a door; one outside; Regularise lines them up
await F('add', 5.0, 0.93, 1.2, 1.18);
await F('add', 7.5, 0.88, 1.2, 1.24);
await F('add', 4.0, 0, 0.9, 2.1);
await F('add', 8.8, 1, 1.0, 1);
ck(JSON.stringify(await F('check')) === JSON.stringify(['window', 'window', 'window', 'door', 'too near a corner or end (the opening code keeps 8% of a piece clear)']), 'kinds: three windows, a door, one too near the end (' + await F('check') + ')');
R = await F('reg', 0.05);
const sills = R.slice(0, 3).map((r) => r.y.toFixed(3)), heads = R.slice(0, 3).map((r) => (r.y + r.h).toFixed(3));
ck(new Set(sills).size === 1 && new Set(heads).size === 1, 'Regularise: one sill and one head for the windows (' + sills + ' / ' + heads + ')');
ck(/the most any moved is \d/.test(await F('note')), 'it says how far they moved (' + await F('note') + ')');

// 4. Apply cuts four; the one near the end stays, with why
const made = await F('apply');
ck(made.length === 4, 'Apply cuts four into the wall (' + made.length + ')');
const ops = await page.evaluate((id) => window.__a3dOpeningsOf(id), wall);
ck(Array.isArray(ops) && ops.length === 4, 'the wall has four openings (' + JSON.stringify(ops).slice(0, 120) + ')');
const src = await page.evaluate((ids) => ids.map((i) => window.__a3dFop.src(i)), made);
ck(src.every((s) => s === 'facade'), 'each keeps where it came from (' + src + ')');
ck((await F('rects')).length === 1 && /4 cut into the wall; 1 not cut/.test(await F('note')), 'the fifth stays, named (' + await F('note') + ')');
ck(await page.evaluate(() => document.querySelectorAll('#a3d-fop .old').length) === 4, 'the cut openings show on the facade');

// 5. phone, tablet: the facade fits
for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  await F('open', wall);
  const b = await page.evaluate(() => { const r = document.getElementById('a3d-fop').getBoundingClientRect(); return [r.left, r.right, innerWidth]; });
  ck(b[0] >= 0 && b[1] <= b[2], 'the facade fits on ' + nm + ' (' + b.map(Math.round) + ')');
}
await F('close');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
