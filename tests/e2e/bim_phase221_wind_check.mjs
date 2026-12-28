// V221: Wind (qualitative), BimCraft's lattice Boltzmann solver in a worker, its plane drawn over the plan
/* bim_phase192_facade_check.mjs -- V192's browser check: Facade (map/facade-panel.js, facade-tex.js): a photo of a wall in
   perspective matched to the wall by four control pairs, a check point giving the error in metres, the picture rectified
   straight onto the face (read back texel by texel), shown in the rendered view, a bad check point labelled not for
   measuring, saved with the project, one undo; on a phone.
     node tests/e2e/bim_phase192_facade_check.mjs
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
console.log('V221 check, Chromium ' + browser.version());
const ev = (f, a) => page.evaluate(f, a);
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dWind && window.__a3dCurvedWall && window.__a3dRunCmd, null, { timeout: 60000 });
ck(await ev(() => { window.__a3dRunCmd('wind'); return !!document.getElementById('a3d-wind'); }), 'WIND opens the wind panel');
ck((await page.textContent('#a3d-wind')).includes('Qualitative: not a design wind or a comfort assessment'), 'the panel carries the label');
const r0 = await ev(() => window.__a3dWind.run());
ck(r0 && r0.error === 'No buildings or solids to put in the wind', 'with no buildings, Run says so (' + JSON.stringify(r0) + ')');
// AMENDED AFTER V413: a grid too coarse to see a 0.4 m wall refuses it; so the refusal is checked, then a block 12 m thick
await ev(() => { window.__a3dCurvedWall([[0, -6], [0, 6]], [0], 0.4, 6, 'center', false); window.__a3dWind.size(20000, 0.5); });
const thin = await ev(() => window.__a3dWind.run());
ck(/too slim for the wind grid/.test((thin && thin.error) || ''), 'a 0.4 m wall is refused, with the reason (' + JSON.stringify(thin) + ')');
await ev(() => window.__a3dTestSetObjs([]));
await ev(() => window.__a3dCurvedWall([[0, -6], [0, 6]], [0], 12, 12, 'center', false));
await ev(() => { window.__a3dWind.set('dir', 270); window.__a3dWind.set('speed', 5); window.__a3dWind.size(20000, 0.5); });
const r1 = await ev(() => window.__a3dWind.run());
ck(r1 && r1.cells > 0 && r1.cells <= 20000 && r1.blocks === 1, 'Run sets up the lattice: ' + JSON.stringify(r1));
await page.waitForFunction(() => { const s = window.__a3dWind.state(); return s.st === 'done' || s.st === 'error'; }, null, { timeout: 120000 });
const s1 = await ev(() => window.__a3dWind.state());
ck(s1.st === 'done' && s1.done === s1.dom.steps, 'BimCraft\'s solver ran every step in its worker (' + s1.st + ' ' + s1.done + '/' + (s1.dom && s1.dom.steps) + (s1.err ? ' ' + s1.err : '') + ')');
ck(s1.lo < 5 && s1.hi > 0 && Number.isFinite(s1.hi), 'the plane reads slower wind behind the block: ' + s1.lo.toFixed(2) + ' to ' + s1.hi.toFixed(2) + ' m/s against 5');
await page.waitForTimeout(400);
const s2 = await ev(() => window.__a3dWind.state());
ck(s2.drawn > 0, 'the plane is drawn over the plan (' + s2.drawn + ' cells)');
ck((await page.textContent('#a3d-wind [data-wind="out"]')).includes('steps'), 'the panel reports the run');
await ev(() => window.__a3dRunCmd('analyses'));
await page.waitForTimeout(400);
const row = await ev(() => document.body.innerText.includes('Wind (qualitative)'));
ck(row, 'Analyze lists Wind (qualitative)');
await ev(() => window.__a3dWind.size(20000, 4));
await ev(() => window.__a3dWind.run());
await page.waitForTimeout(300);
await ev(() => window.__a3dWind.stop());
const s3 = await ev(() => window.__a3dWind.state());
ck(s3.st === 'stopped' || s3.st === 'idle', 'Stop ends a run (' + s3.st + ')');
ck(await ev(() => window.__a3dWind.weather()) === false, 'From the live weather says when there is none yet');
await ev(() => window.__a3dWind.clear());
await page.waitForTimeout(200);
ck((await ev(() => window.__a3dWind.state())).drawn === 0, 'Clear takes the plane away');
ck(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
