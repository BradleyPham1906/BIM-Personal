/* bim_phase214_proforma_check.mjs -- V214 browser check: the Pro forma panel (bim/proforma-panel.js): lines from usages, costs, metrics, saved and undone.
   calendar, kept with the project, and Home's workflow tools. 
     node tests/e2e/bim_phase214_proforma_check.mjs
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
  await page.waitForFunction(() => window.__a3dPfm && window.__a3dUsageAssign && window.__a3dCurvedWall && window.__a3dRunAct && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V214 check, Chromium ' + browser.version());
await boot();
const P = (f, ...a) => page.evaluate(([f, a]) => window.__a3dPfm[f](...a), [f, a]);

// a residential box, its usage measured
const bid = await page.evaluate(() => { const b = window.__a3dAdd('box', { Length: 20, Width: 10, Height: 3 }); return b.id; });
await page.evaluate((id) => window.__a3dUsageAssign([id], 'use-res'), bid);

// 1. the ribbon opens the panel
ck(await page.evaluate(() => window.__a3dRunAct('bim:proforma')) && await page.evaluate(() => !!document.getElementById('a3d-pfm')), 'Program, Pro forma opens the panel');
ck(/calculator, not a valuation/.test(await page.evaluate(() => document.getElementById('a3d-pfm').textContent)), 'it says it is a calculator, not a valuation');

// 2. a rent line on the residential usage's NSA; opex; a cost; a cap rate
await P('add', 'line');
await P('set', 'lines.0.name', 'Rent');
await P('set', 'lines.0.usage', 'use-res');
await P('set', 'lines.0.rate', 30);
await P('set', 'lines.0.periods', 12);
await P('set', 'lines.0.vacancy', 0.05);
await P('set', 'opex', 20000);
await P('add', 'cost');
await P('set', 'costs.0.amount', 1500000);
await P('set', 'cap', 0.06);
let W = await P('work');
const q = W.lines[0].qty;
ck(q > 0, 'the line takes the usage\'s measured NSA (' + q.toFixed(1) + ' m2)');
const eff = q * 30 * 12 * 0.95;
ck(Math.abs(W.totals.effective - eff) < 0.01 && Math.abs(W.totals.noi - (eff - 20000)) < 0.01, 'effective income and NOI (' + Math.round(W.totals.noi) + ')');
ck(Math.abs(W.metrics.value - W.totals.noi / 0.06) < 0.01 && Math.abs(W.metrics.yieldOnCost - W.totals.noi / 1500000) < 1e-9, 'value at 6% and yield on cost');
ck(/\$[\d,]+/.test(await page.evaluate(() => document.querySelector('[data-pfmnoi]').textContent)), 'the panel shows NOI in dollars (' + await page.evaluate(() => document.querySelector('[data-pfmnoi]').textContent) + ')');

// 3. typed in the panel: a field change is kept
await page.fill('#a3d-pfm [data-pfm="lines.0.rate"]', '$40');
await page.press('#a3d-pfm [data-pfm="lines.0.rate"]', 'Tab');
const byFt = await page.evaluate(() => /ft\u00b2/.test(document.querySelector('#a3d-pfm').textContent));   /* V375: typed by the project's unit, kept a square metre */
ck(Math.abs((await P('data')).lines[0].rate - (byFt ? 40 / 0.09290304 : 40)) < 1e-6, 'a rate typed as $40 is kept as $40 a ' + (byFt ? 'ft2' : 'm2'));

// 4. undo, and the model's area drives it
await page.evaluate(() => window.__a3dRunCmd('undo'));
ck((await P('data')).lines[0].rate === 30, 'undo puts the rate back');
await page.evaluate((id) => { const L = window.__a3dState().objs; L.forEach((o) => { if (o.id === id) o.usage = null; }); window.__a3dTestSetObjs(L); }, bid);
W = await P('work');
ck(W.lines[0].qty === 0 && W.metrics.marginOnCost !== undefined, 'no residential area left: the line is 0, not stale');

// 5. kept with the project
const saved = await page.evaluate(() => window.__a3dPfm.saved());
ck(/"rate":30/.test(saved) && /"cap":0.06/.test(saved), 'the pro forma is in the saved state');

// 6. phone, tablet: it fits
for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  await P('open');
  const b = await page.evaluate(() => { const r = document.getElementById('a3d-pfm').getBoundingClientRect(); return [r.left, r.right, innerWidth]; });
  ck(b[0] >= 0 && b[1] <= b[2], 'the panel fits on ' + nm + ' (' + b.map(Math.round) + ')');
}
await P('close');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
