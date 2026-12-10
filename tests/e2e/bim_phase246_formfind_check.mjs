/* bim_phase246_formfind_check.mjs -- V246 browser check: Structure, Form-find (analysis/form-panel.js): a 12 m net of 8 x 8
   held at its edges, found by the force density method, a vault with a negative force density, relaxed step by step to
   the same shape, held at its corners, kept as a surface and undone, the panel on phone, tablet and desktop.
     node tests/e2e/bim_phase246_formfind_check.mjs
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
await page.waitForFunction(() => window.__a3dFormFind && window.__a3dRunAct && window.__a3dRunCmd && window.__a3dState, null, { timeout: 60000 });
await page.evaluate(() => window.__a3dEnter());
console.log('V246 check, Chromium ' + browser.version());
const F = (f, ...a) => page.evaluate(([f, a]) => window.__a3dFormFind[f](...a), [f, a]);
const objs = () => page.evaluate(() => window.__a3dState().objs.length);

await page.evaluate(() => window.__a3dRunAct('bim:formfind'));
ck(await page.locator('#a3d-ff').isVisible(), 'Structure, Form-find opens the panel');
await page.click('#a3d-ff [data-ffact="fdm"]');
let r = await F('run'), c = await F('centre');
ck(r && r.how === 'fdm' && c && c[2] < -1, 'the force density method hangs the net (centre ' + (c && c[2].toFixed(3)) + ' m)');
ck(await F('drawn') === 144, 'its 144 edges are drawn over the model (' + (await F('drawn')) + ')');
ck(/Force density method/.test(await page.locator('#a3d-ff [data-ff="out"]').innerText()), 'the panel reports the sag and the largest force');
const hang = c[2];

await page.fill('#a3d-ff [data-ff="q"]', '-1');
await page.locator('#a3d-ff [data-ff="q"]').dispatchEvent('change');
await page.click('#a3d-ff [data-ffact="fdm"]');
c = await F('centre');
ck(c && Math.abs(c[2] + hang) < 1e-9, 'a negative force density: the same shape as a vault (' + (c && c[2].toFixed(3)) + ' m)');
await page.click('#a3d-ff [data-ffact="dr"]');
ck(/positive force density/.test(await page.locator('#a3d-ff [data-ff="out"]').innerText()), 'relaxing a vault is refused with the reason');

await F('set', 'q', 1);
r = await F('relax');
c = await F('centre');
ck(r && r.converged && Math.abs(c[2] - hang) < 1e-4, 'relaxed step by step it settles on the same shape (' + (r && r.iterations) + ' steps, ' + (c && c[2].toFixed(5)) + ')');

await F('set', 'hold', 'corners');
await F('fdm');
c = await F('centre');
ck(c && c[2] < hang, 'held at its corners it hangs lower (' + (c && c[2].toFixed(3)) + ' m)');

const n0 = await objs();
await page.click('#a3d-ff [data-ffact="keep"]');
ck(await objs() === n0 + 1, 'Keep as a surface adds one solid');
await page.evaluate(() => window.__a3dRunCmd('undo'));
ck(await objs() === n0, 'one undo takes it away');

for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  const b = await page.locator('#a3d-ff').boundingBox();
  ck(b && b.x >= 0 && b.x + b.width <= w + 1, 'the panel fits on ' + nm + ' (' + Math.round(b.x) + ',' + Math.round(b.width) + ',' + w + ')');
}
await F('close');
ck(await page.locator('#a3d-ff').count() === 0 && await F('drawn') === 0, 'Close removes the panel and the net');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
await browser.close(); srv.close();
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
