/* bim_phase219_gpu_check.mjs -- V219 browser check: Manage, Settings, GPU Check (analysis/gpu-compute.js): the WGSL
   diffusion kernel run on WebGPU (SwiftShader here) against the CPU's double-precision reference, the verdict kept for the
   device, the switch, and a browser with no WebGPU left on the CPU.
     node tests/e2e/bim_phase219_gpu_check.mjs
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
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const errs = [];
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
const boot = async (p) => {
  await p.goto(base + '/canvas_v10.html');
  await p.waitForFunction(() => window.__a3dGc && window.__a3dRunAct, null, { timeout: 60000 });
  await p.evaluate(() => window.__a3dEnter());
};
console.log('V219 check, Chromium ' + browser.version());
await boot(page);
const G = (f, ...a) => page.evaluate(([f, a]) => window.__a3dGc[f](...a), [f, a]);

// 1. before any check the CPU runs
await page.evaluate(() => window.__a3dRunAct('bim:gpucheck'));
ck(await page.locator('#a3d-gc').isVisible(), 'Manage, Settings, GPU Check opens the panel');
ck(/Not checked on this device/.test(await page.locator('#a3d-gc [data-gcverdict]').innerText()), 'not checked yet: the CPU runs');
const spike = Array.from({ length: 324 }, (_, i) => (i === 9 * 18 + 9 ? 1 : 0));
let r = await G('run', spike, 18, 0.24, 100);
ck(r.on === 'cpu' && Math.abs(r.sum - 0.30728186670470226) < 1e-15, 'the switch runs the CPU reference (sum ' + r.sum + ')');

// 2. the check on this device's GPU
await page.click('#a3d-gc [data-gcact="run"]');
await page.waitForFunction(() => { var v = window.__a3dGc.verdict(); return v && v.at; }, null, { timeout: 60000 });
const v = await G('verdict');
ck(v.match === true && v.max !== null && v.max <= 1e-6, 'the GPU matches the double-precision reference (largest difference ' + v.max + ', on ' + v.info + ')');
ck(v.max < 1e-7 && v.rms < 1e-7, 'within single precision\'s reach of it (rms ' + v.rms + ')');
const g = await G('gpu', spike, 18, 0.24, 100);
const sumG = g.reduce((p, q) => p + q, 0);
ck(Math.abs(sumG - 0.30728186670470226) < 1e-6 && g[0] === 0 && g[9 * 18 + 9] > 0, 'the kernel keeps the zero boundary and the heat (sum ' + sumG + ')');
const odd = await G('gpu', Array.from({ length: 25 }, (_, i) => i % 3), 5, 0.1, 3);
ck(odd.length === 25 && odd[0] === 0 && Math.abs(odd[12] - 1) < 0.2, 'a grid that is not a multiple of 8 runs too');
ck(await page.locator('#a3d-gc [data-gcres] tr').count() === 4 && /matches/.test(await page.locator('#a3d-gc [data-gcverdict]').innerText()), 'the panel shows the three runs and the verdict');

// 3. the switch: on after a match, off by the owner
r = await G('run', spike, 18, 0.24, 100);
ck(r.on === 'gpu' && Math.abs(r.sum - 0.30728186670470226) < 1e-6, 'after the match the simulations run on the GPU');
await page.locator('#a3d-gc [data-gcuse]').uncheck();
r = await G('run', spike, 18, 0.24, 100);
ck(r.on === 'cpu', 'unticked, the CPU runs again');
ck((await G('verdict')).use === false && (await G('verdict')).match === true, 'the verdict is kept for this device, the choice with it');

// 4. a browser with no WebGPU: the check says so, the CPU runs
const ctx2 = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const p2 = await ctx2.newPage();
p2.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
await p2.addInitScript(() => { Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true }); });
await boot(p2);
const v2 = await p2.evaluate(() => window.__a3dGc.check());
ck(v2.match === false && /no WebGPU/.test(v2.why) && v2.single.max > 0 && v2.single.max < 1e-9, 'with no WebGPU the check says so; single precision is within 1e-9 (' + v2.single.max + ')');
const r2 = await p2.evaluate((s) => window.__a3dGc.run(s, 18, 0.24, 100), spike);
ck(r2.on === 'cpu', 'and the simulations stay on the CPU');
await ctx2.close();

for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  const b = await page.locator('#a3d-gc').boundingBox();
  ck(b && b.x >= 0 && b.x + b.width <= w + 1, 'the panel fits on ' + nm + ' (' + Math.round(b.x) + ',' + Math.round(b.width) + ',' + w + ')');
}
await G('close');
ck(await page.locator('#a3d-gc').count() === 0, 'Close removes the panel');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
await browser.close(); srv.close();
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
