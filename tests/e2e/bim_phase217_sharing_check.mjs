/* bim_phase217_sharing_check.mjs -- V217 browser check: Manage, Project, Sharing (history/hub-share.js): roles on the
   project and on an element, a denial, checks by the rules with every decision in the access log, saved and undone.
     node tests/e2e/bim_phase217_sharing_check.mjs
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
  await page.waitForFunction(() => window.__a3dSharing && window.__a3dCurvedWall && window.__a3dSelectFor && window.__a3dRunAct && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V217 check, Chromium ' + browser.version());
await boot();
const S = (f, ...a) => page.evaluate(([f, a]) => window.__a3dSharing[f](...a), [f, a]);
const wall = await page.evaluate(() => window.__a3dCurvedWall([[0, 0], [10, 0]], [0], 0.2, 3, 'center', false));
const wall2 = await page.evaluate(() => window.__a3dCurvedWall([[0, 5], [10, 5]], [0], 0.2, 3, 'center', false));

// 1. the ribbon opens the panel
await page.evaluate(() => window.__a3dRunAct('bim:sharing'));
ck(await page.locator('#a3d-shr').isVisible(), 'Manage, Sharing opens the panel');
ck(/yours alone/.test(await page.locator('#a3d-shr').innerText()), 'with no one shared it says so');

// 2. roles through the panel's own fields
const add = async (user, role, el) => {
  await page.fill('#a3d-shr [data-shr="user"]', user);
  await page.selectOption('#a3d-shr [data-shr="role"]', role);
  await page.selectOption('#a3d-shr [data-shr="element"]', el);
  await page.click('#a3d-shr [data-shract="grant"]');
};
await add('ann', 'viewer', '');
await add('ann', 'editor', wall);
await add('bob', 'editor', '');
await add('bob', 'deny', wall2);
ck((await S('acl')).length === 4 && await page.locator('#a3d-shr [data-shrrow]').count() === 4, 'four entries listed');

// 3. checks by the rules, each in the log
const check = async (user, action, el) => {
  await page.selectOption('#a3d-shr [data-shr="cuser"]', user);
  await page.selectOption('#a3d-shr [data-shr="caction"]', action);
  await page.selectOption('#a3d-shr [data-shr="celement"]', el);
  await page.click('#a3d-shr [data-shract="check"]');
  return (await page.locator('#a3d-shr [data-shrres]').innerText()).trim();
};
ck(/ann may edit \(editor\)/.test(await check('ann', 'edit', wall)), 'an element grant raises ann to editor on that wall');
ck(/ann may not edit \(viewer\)/.test(await check('ann', 'edit', wall2)), 'ann is a viewer elsewhere');
ck(/bob may not read \(no role\)/.test(await check('bob', 'read', wall2)), 'a denial removes bob from that wall');
ck(/bob may edit/.test(await check('bob', 'edit', '')) && /bob may not share/.test(await check('bob', 'share', '')), 'an editor may edit, not share');
const log = await S('log');
ck(log.length === 5 && log[0].user === 'ann' && log[0].allowed === true && log[2].allowed === false && /^\d{4}-/.test(log[0].at), 'every decision is in the access log, timed');
ck(await page.locator('#a3d-shr .a3d-shr-log > div').count() === 5, 'the log is shown');

// 4. one undo per change; kept with the project
await page.click('#a3d-shr [data-shrdel="0"]');
ck((await S('acl')).length === 3, 'Remove takes one entry away');
await page.evaluate(() => window.__a3dRunCmd('undo'));
ck((await S('acl')).length === 4 && (await S('log')).length === 5, 'one undo puts it back; the log is not undone');
const saved = await S('saved');
ck(saved.includes('"deny":true') && saved.includes('"action":"share"'), 'the roles and the log are in the saved project');
ck(/enforced only by a server/.test(await page.locator('#a3d-shr').innerText()), 'the panel says the rules wait for a server');

for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  const b = await page.locator('#a3d-shr').boundingBox();
  ck(b && b.x >= 0 && b.x + b.width <= w + 1, 'the panel fits on ' + nm + ' (' + Math.round(b.x) + ',' + Math.round(b.width) + ',' + w + ')');
}
await S('close');
ck(await page.locator('#a3d-shr').count() === 0, 'Close removes the panel');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
await browser.close(); srv.close();
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
