/* bim_phase229_facade_gen_check.mjs -- V228 and V229 browser check: Openings, Facade Generator (bim/facade-generator.js):
   a 12 m wall, 10 m high, divided by the default rules into a door in each ground bay and a window in each bay of two
   storeys; run again in place (the ids kept), a changed storey and bay, a hand edit kept, dormant and back, the rules
   as text checked, one undo a change, the opening cutter's cost measured, the panel on phone, tablet and desktop.
     node tests/e2e/bim_phase229_facade_gen_check.mjs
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
await page.waitForFunction(() => window.__a3dFacadeGen && window.__a3dCurvedWall && window.__a3dRunAct && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => window.__a3dEnter());
console.log('V229 check, Chromium ' + browser.version());
const G = (f, ...a) => page.evaluate(([f, a]) => window.__a3dFacadeGen[f](...a), [f, a]);
const undo = () => page.evaluate(() => window.__a3dRunCmd('undo'));

// 1. the panel; nothing selected
await page.evaluate(() => window.__a3dRunAct('bim:facadegen'));
ck(await page.locator('#a3d-fg').isVisible(), 'Openings, Facade Generator opens the panel');
await page.click('#a3d-fg [data-fgact="new"]');
ck(/Select a wall/.test(await page.locator('#a3d-fg [data-fg="note"]').innerText()), 'with no wall selected it says what to do');

// 2. a wall: generated
const wall = await page.evaluate(() => window.__a3dCurvedWall([[0, 0], [12, 0]], [0], 0.3, 10, 'center', false));
await page.evaluate((id) => window.__a3dSelectFor([id]), wall);
await page.click('#a3d-fg [data-fgact="new"]');
const gid = (await G('list'))[0] && (await G('list'))[0].id;
let O = await G('openings', gid);
ck(gid && O.filter((o) => o.type === 'door').length === 4 && O.filter((o) => o.type === 'window').length === 8, 'four doors and eight windows made (' + O.length + ')');
let L = await G('last');
ck(L && L.cut === 12 && L.notCut === 0, 'every one is cut into the wall (' + (L && L.cut) + ', ' + (L && L.notCut) + ' not)');
ck(L && L.ms >= 0, 'the opening cutter\'s cost on a 12-opening facade: ' + (L && Math.round(L.ms)) + ' ms');
console.log('  cutter: ' + (L && L.ms.toFixed(1)) + ' ms for ' + (L && L.cut) + ' openings, ' + (L && L.steps) + ' shapes derived');
ck(/12 openings in the wall/.test(await page.locator('#a3d-fg [data-fg="note"]').innerText()), 'the panel reports the run');

// 3. run again: the same openings, in place
const ids0 = O.map((o) => o.id).sort();
await page.click('#a3d-fg [data-fgact="run"]');
O = await G('openings', gid);
ck(JSON.stringify(O.map((o) => o.id).sort()) === JSON.stringify(ids0), 'run again keeps every opening\'s id');
L = await G('last');
ck(L.made === 0 && L.kept === 12 && L.removed === 0, 'nothing made or removed, 12 kept');

// 4. a hand edit; a smaller bay count makes it dormant; back again it returns
const w5 = O.find((o) => /Floor:1\/Bay:3\//.test(o.key));
await page.evaluate((id) => window.__a3dSelectFor([id]), w5.id);
await G('open');
await page.selectOption('#a3d-fg [data-fg="prop"]', 'width');
await page.fill('#a3d-fg [data-fg="val"]', '2');
await page.click('#a3d-fg [data-fgact="ov"]');
O = await G('openings', gid);
ck(O.find((o) => o.id === w5.id).width === 2, 'the hand edit sets that window to 2 m');
await page.fill('#a3d-fg [data-fgp="bay"]', '4');
await page.locator('#a3d-fg [data-fgp="bay"]').dispatchEvent('change');
O = await G('openings', gid);
let S = await G('sorted', gid);
ck(O.filter((o) => o.type === 'window').length === 6 && S.dormant === 1, 'a 4 m bay: 3 bays a storey; the edit on the fourth bay is dormant (' + JSON.stringify(S) + ')');
ck(/dormant/.test(await page.locator('#a3d-fg [data-fg="ovs"]').innerText()), 'the panel shows it as dormant');
await undo();
O = await G('openings', gid);
const back = O.find((o) => o.id === w5.id);
ck(O.length === 12 && back && back.width === 2, 'one undo: 4 bays again, the same window with its hand edit');

// 5. a changed storey height: the nearest count
const r = await G('param', gid, 'storey', 2.5);
O = await G('openings', gid);
ck(!r.error && O.filter((o) => o.type === 'window').length === 8, 'a 2.5 m storey: still two storeys in 6 m (the nearest count), 8 windows');
const r2 = await G('param', gid, 'storey', 2);
O = await G('openings', gid);
ck(!r2.error && O.filter((o) => o.type === 'window').length === 12, 'a 2 m storey: three storeys, 12 windows');

// 6. the rules as text: a bad edit is refused, nothing changes
const before = JSON.stringify(await G('openings', gid));
await page.fill('#a3d-fg [data-fg="rules"]', '{"Facade":{"op":"split","axis":"z","parts":[]}}');
await page.click('#a3d-fg [data-fgact="rules"]');
ck(/bad axis in Facade/.test(await page.locator('#a3d-fg [data-fg="note"]').innerText()), 'bad rules are refused with the reason');
ck(JSON.stringify(await G('openings', gid)) === before, 'and nothing changes');
const touch = JSON.stringify({ Facade: { op: 'repeat', axis: 'x', size: 'bay', rule: 'Col' }, Col: { op: 'split', axis: 'y', parts: [[1, 'Wall'], [2, 'Window'], [{ fl: 1 }, 'Wall']] }, Wall: { op: 'element', kind: 'wall' }, Window: { op: 'element', kind: 'window' } });
const r0 = await G('rules', gid, touch);
ck(r0.error && /could not be cut/.test(r0.error) && JSON.stringify(await G('openings', gid)) === before, 'windows edge to edge the wall cannot take: refused, everything put back');
const t = JSON.stringify({ Facade: { op: 'repeat', axis: 'x', size: 'bay', rule: 'Col' }, Col: { op: 'split', axis: 'x', parts: [[{ fl: 1 }, 'Wall'], [1.5, 'Mid'], [{ fl: 1 }, 'Wall']] }, Mid: { op: 'split', axis: 'y', parts: [[1, 'Wall'], [2, 'Window'], [{ fl: 1 }, 'Wall']] }, Wall: { op: 'element', kind: 'wall' }, Window: { op: 'element', kind: 'window' } });
const r3 = await G('rules', gid, t);
O = await G('openings', gid);
ck(!r3.error && O.length === 4 && O.every((o) => o.type === 'window' && Math.abs(o.height - 2) < 1e-9), 'new rules: one tall window a bay (' + O.length + ')');
S = await G('sorted', gid);
ck(S.listed === 1, 'the hand edit whose rule is gone is listed');
await undo();
ck(JSON.stringify(await G('openings', gid)) === before, 'one undo puts the rules and the openings back');

for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  const b = await page.locator('#a3d-fg').boundingBox();
  ck(b && b.x >= 0 && b.x + b.width <= w + 1, 'the panel fits on ' + nm + ' (' + Math.round(b.x) + ',' + Math.round(b.width) + ',' + w + ')');
}
await G('close');
ck(await page.locator('#a3d-fg').count() === 0, 'Close removes the panel');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
await browser.close(); srv.close();
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
