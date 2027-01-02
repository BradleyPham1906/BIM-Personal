/* bim_phase178_report_check.mjs -- V178 browser check: the Report menu (sheets/report-build.js): New report, its numbers, Sync, Detach, export.
   calendar, kept with the project, and Home's workflow tools. 
     node tests/e2e/bim_phase178_report_check.mjs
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
  await page.waitForFunction(() => window.__a3dReport && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V178 check, Chromium ' + browser.version());
await boot();
const R = (f, ...a) => page.evaluate(([f, a]) => window.__a3dReport[f](...a), [f, a]);

// 1. the panel has Report; its menu makes the Site Analysis report
ck(await R('tab'), 'the presentation panel has the Report button');
await page.click('.a3d-prp .a3d-ptmore'); await page.click('#a3d-ltmenu [data-ltm="report"]');   /* V433: in the panel's menu */
await page.waitForSelector('#a3d-ltmenu [data-ltm="sa"]');
await page.click('#a3d-ltmenu [data-ltm="sa"]');
const rep = await R('get');
ck(rep && rep.boards.length === 8, 'New report makes eight boards (' + (rep && rep.boards.length) + ')');
const b1 = rep.boards[0], b4 = rep.boards[3];
ck(JSON.stringify(await R('figs', b4)) === JSON.stringify(['text', 'clim.temp', 'clim.wind', 'clim.sun', 'text']), 'SA-04 has its heading, three climate figures and its numbers line');
ck(/^SA-01 Location and context \| Site analysis/.test(await R('head', b1)), 'SA-01 heading from the title component (' + await R('head', b1) + ')');

// 2. numbers: missing says so, never 0
ck(await R('tokens', 'Cut {{cut}}') === 'Cut Not available', 'an empty model\'s cut volume says Not available (' + await R('tokens', 'Cut {{cut}}') + ')');
ck(await R('tokens', 'X {{nosuch.key}}') === 'X {{nosuch.key}}', 'an unknown key is left as typed');
await page.click('[data-prpitem="' + b4 + '"]').catch(() => {});
await page.waitForTimeout(400);
const shown = await page.evaluate(() => document.body.innerText);
ck(!/\{\{sun\.sixplus\}\}/.test(shown), 'the open board shows the number\'s words, not its token');

// 3. Sync keeps overrides; Detach stops following
ck(await R('override', b1, 'project', 'Lot 9'), 'an instance takes an override');
await R('sync');
ck(/Lot 9/.test(await R('head', b1)) && !/Lot 9/.test(await R('head', rep.boards[1])), 'Sync keeps the override on its board only');
ck(await R('detach', rep.boards[2]) && !(await R('get')).insts[rep.boards[2]], 'Detach removes the instance, the heading stays (' + await R('head', rep.boards[2]) + ')');

// 4. the manifest and its state line
const M = await R('freeze');
ck(M && M.boards.length === 8 && M.data.cut && M.data.cut.state === 'unavailable', 'the manifest freezes the numbers with their states');
ck(/the export matches the model/.test(await R('status')), 'status: the export matches the model (' + await R('status') + ')');

// 5. a board as PNG; the legend says what it leaves out
const png = await page.evaluate((id) => new Promise((res) => window.__a3dReport.png(id, res)), b4);
ck(png.ok ? png.len > 1000 : /canvas cannot be read|could not/.test(png.why), 'a board exports as PNG or is named (' + (png.ok ? png.len + ' chars' : png.why) + ')');
const meas = await page.evaluate((ids) => new Promise((res) => { const out = []; let i = 0; const t0 = performance.now();
  const next = () => { if (i >= ids.length) return res({ ms: Math.round(performance.now() - t0), out });
    const t = performance.now(); window.__a3dReport.png(ids[i++], (r) => { out.push([r.ok, r.len, Math.round(performance.now() - t)]); next(); }); }; next(); }), (await R('get')).boards);
console.log('MEASURE eight boards as PNG, A3 at 96 dpi (1587 x 1123): ' + meas.ms + ' ms in all; [ok, data URL chars, ms] ' + JSON.stringify(meas.out));
ck(meas.out.every((x) => x[0]), 'all eight boards export as PNG');
const lg = await R('legend', 15);
ck(lg.rows === 12 && lg.more === 3, 'a 15-row legend shows 12 and says 3 more');

// 6. phone, tablet: the Report button is reachable
for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  await R('tab');
  const vis = await page.evaluate(() => { const b = document.querySelector('.a3d-prp .a3d-ptmore'); if (!b) return false; const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  ck(vis, 'Report is shown on ' + nm);
}
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
