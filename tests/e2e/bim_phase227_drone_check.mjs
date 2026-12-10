/* bim_phase227_drone_check.mjs -- V227 browser check: Site, Drone Capture (site/drone-panel.js): a 60 x 12 m deck selected,
   the research's camera at 1 cm a pixel, the height, spacing and lines worked out and drawn, the settings changed and
   undone and saved, the waypoints exported, the panel on phone, tablet and desktop.
     node tests/e2e/bim_phase227_drone_check.mjs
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
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dDrone && window.__a3dTestSetObjs && window.__a3dSelectFor && window.__a3dRunAct && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => window.__a3dEnter());
console.log('V227 check, Chromium ' + browser.version());
const D = (f, ...a) => page.evaluate(([f, a]) => window.__a3dDrone[f](...a), [f, a]);

// 1. the panel, nothing selected
await page.evaluate(() => { window.__a3dTestSetObjs([]); window.__a3dSelectFor([]); });
await page.evaluate(() => window.__a3dRunAct('bim:drone'));
ck(await page.locator('#a3d-drn').isVisible(), 'Site, Drone Capture opens the panel');
ck(/13\.2 x 8\.8 mm/.test(await page.locator('#a3d-drn [data-drn="cam"]').innerText()), 'the research\'s camera is a preset');
await page.click('#a3d-drn [data-drnact="plan"]');
ck(/Select the bridge/.test(await page.locator('#a3d-drn [data-drn="out"]').innerText()), 'with nothing selected it says what to do');

// 2. a deck selected: the plan
await page.evaluate(() => { window.__a3dTestSetObjs([{ id: 'deck', t: 'box', name: 'Deck', col: '#999999', pos: [0, 7, 0], prm: { Length: 60 / 0.35, Width: 12 / 0.35, Height: 1 / 0.35 } }]); window.__a3dSelectFor(['deck']); });
await page.click('#a3d-drn [data-drnact="plan"]');
let p = await D('run');
const dims = p && !p.error ? [p.len, p.wid].sort((a, b) => b - a) : [];
ck(p && !p.error && Math.abs(dims[0] - 60) < 0.01 && Math.abs(dims[1] - 12) < 0.01, 'the footprint is the deck\'s 60 x 12 m (' + dims.map((v) => v.toFixed(2)) + ')');
ck(p && Math.abs(p.height - 36.48) < 0.001 && Math.abs(p.gsd - 1) < 1e-9, 'flown 36.48 m above it for 1 cm a pixel (' + (p && p.height.toFixed(3)) + ')');
ck(p && Math.abs(p.alt - (p.top + p.height)) < 1e-9 && Math.abs(p.top - 7.5) < 0.01, 'the altitude is above the deck\'s top (' + (p && p.alt.toFixed(2)) + ' m)');
ck(p && p.count >= 1 && p.photos > p.count, p && (p.count + ' lines, ' + p.photos + ' photos'));
ck(/Fly 36\.5 m above the top/.test(await page.locator('#a3d-drn [data-drn="out"]').innerText()), 'the panel says how high to fly');

// 3. a setting changed, undone, saved
await page.fill('#a3d-drn [data-drn="gsd"]', '2');
await page.locator('#a3d-drn [data-drn="gsd"]').dispatchEvent('change');
p = await D('run');
ck(Math.abs(p.height - 72.96) < 0.001, 'a 2 cm GSD doubles the height (' + p.height.toFixed(2) + ')');
ck(JSON.parse(await D('saved')).gsd === 2, 'the project keeps the setting');
await page.evaluate(() => window.__a3dRunCmd('undo'));
ck((await D('settings')).gsd === 1, 'one undo puts it back');
await page.fill('#a3d-drn [data-drn="so"]', '120');
await page.locator('#a3d-drn [data-drn="so"]').dispatchEvent('change');
ck((await D('settings')).so === 0.7, 'a side overlap over 95% is refused');

// 4. the waypoints
p = await D('run');
const dl = page.waitForEvent('download', { timeout: 10000 }).catch(() => null);
await page.click('#a3d-drn [data-drnact="csv"]');
const f = await dl;
ck(f && f.suggestedFilename() === 'drone-waypoints.csv', 'Export waypoints downloads a CSV');
const csv = (await D('csv')).trim().split('\n');
ck(csv[0] === 'line,photo,x_m,z_m,altitude_m,latitude,longitude' && csv.length === p.photos + 1, 'one row a photo, with its header (' + (csv.length - 1) + ')');
await page.evaluate(() => window.__a3dCamSet && window.__a3dCamSet({ pitch: 0.6, yaw: 0.7, dist: 160 }));
ck(await page.waitForFunction((n) => window.__a3dDrone.drawn() === n, p.count, { timeout: 5000 }).then(() => true, () => false), 'the flight lines are drawn over the model while the panel is open (' + (await D('drawn')) + ' of ' + p.count + ')');

for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  const b = await page.locator('#a3d-drn').boundingBox();
  ck(b && b.x >= 0 && b.x + b.width <= w + 1, 'the panel fits on ' + nm + ' (' + Math.round(b.x) + ',' + Math.round(b.width) + ',' + w + ')');
}
await D('close');
ck(await page.locator('#a3d-drn').count() === 0, 'Close removes the panel');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
await browser.close(); srv.close();
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
