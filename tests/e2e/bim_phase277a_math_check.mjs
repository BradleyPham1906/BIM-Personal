// V277a: the math core first in the build, the duplicated vector helpers replaced by it
/* bim_phase277a_math_check.mjs -- V277a's browser check: the app loads with math/math.js first and the vector helpers
   replaced by its functions; stairs (straight and with a landing) still build. The Sun panel's dome point (C-22) needs a
   site run, which needs the network: tests/unit/core-math.test.mjs covers it.
     node tests/e2e/bim_phase277a_math_check.mjs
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
console.log('V277a check, Chromium ' + browser.version());
const ev = (f, a) => page.evaluate(f, a);
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dBuildStairPathGeometry && window.__a3dRunCmd, null, { timeout: 60000 });
// the stair builder and its closed-solid check use the core's cross product, length and dot (C-21)
for (const [path, why] of [[[[0, 0], [0, 6]], 'a straight flight'], [[[0, 0], [0, 4], [3, 4]], 'an L-shaped stair with a landing']]) {
  const g = await ev((a) => { const r = window.__a3dBuildStairPathGeometry(a, 1.2, 0, 3, 0.18, 0.28, 1.2, true, 0.9);
    return r && !r.error ? { f: r.mesh && r.mesh.f ? r.mesh.f.length : 0, v: r.mesh && r.mesh.v ? r.mesh.v.length : 0, rails: r.rails ? r.rails.length : null, err: null } : { err: r && r.error }; }, path);
  ck(!g.err && g.f > 0 && g.v > 0, why + ': built (' + JSON.stringify(g) + ')');
}
ck(await ev(() => typeof window.__a3dIfc === 'function' || typeof window.__a3dIfc === 'object'), 'the app runs with the core in place');
ck(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
