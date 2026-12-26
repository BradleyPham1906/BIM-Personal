/* bim_phase344_detailcraft_check.mjs -- V344's browser check: the Detail mode (detail/detailcraft-app.js) holds
   DetailCraft's browser edition (runtime/detailcraft-app/<version>/) as a tab of the app's ribbon after Model; our steel
   columns and beams go to it by themselves as its members, and a change to the model updates the same members in place,
   the connections detailed on them kept.
     node tests/e2e/bim_phase344_detailcraft_check.mjs [shots-dir]
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const shots = process.argv[2] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  if (q.url === '/favicon.ico') { r.writeHead(204); r.end(); return; }
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [], away = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
page.on('request', (q) => { const u = q.url(); if (!u.startsWith(base) && !/^(data|blob|about):/.test(u)) away.push(u.slice(0, 120)); });
console.log('V344 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV344 && window.__a3dRunCmd, null, { timeout: 60000 });
// our model: two steel columns (a W8x31 of the app's types, an HSS), a steel beam between them, and a concrete column
const IN = 0.0254;
const setModel = (beamEnd) => page.evaluate((x2) => {
  const box = (x0, y0, z0, x1, y1, z1) => ({ v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] });
  const I = 0.0254, W8 = { shape: 'ibeam', d: 8 * I, bf: 8 * I, tf: 0.435 * I, tw: 0.285 * I };
  const el = (id, name, mesh, bim) => ({ id, t: 'solid', name, col: '#8a8f96', pos: [0, 0, 0], mesh, bim });
  window.__a3dTestSetObjs([
    el('c1', 'Column_1', box(-0.1, 0, -0.1, 0.1, 4, 0.1), { type: 'column', width: 0.2, depth: 0.2, height: 4, baseY: 0, center: [0, 0], rotation: 0, section: W8, typeId: 'ct-w8x31', typeCat: 'column' }),
    el('c2', 'Column_2', box(5.9, 0, -0.1, 6.1, 4, 0.1), { type: 'column', width: 0.2, depth: 0.25, height: 4, baseY: 0, center: [6, 0], rotation: 0, section: { shape: 'hss', B: 0.2, H: 0.25, t: 0.01 } }),
    el('b1', 'Beam_1', box(0, 3.7, -0.075, x2, 4, 0.075), { type: 'beam', p1: [0, 0], p2: [x2, 0], topY: 4, baseY: 3.7, depth: 0.3, width: 0.15, section: { shape: 'ibeam', d: 0.3, bf: 0.15, tw: 0.007, tf: 0.01 } }),
    el('k1', 'Concrete', box(2.8, 0, 2.8, 3.2, 4, 3.2), { type: 'column', width: 0.4, depth: 0.4, height: 4, baseY: 0, center: [3, 3] }),
  ]);
}, beamEnd);
await page.evaluate(() => window.__a3dEnter());
await setModel(6);
await page.waitForTimeout(400);
const fr = () => page.frames().find((x) => /detailcraft-app\/[0-9.]+\//.test(x.url()));
const info = () => page.evaluate(() => window.__a3dDetailCraft.info());
const members = () => fr().evaluate(() => window.detailcraft.model.state.members.map((m) => ({ id: m.id, type: m.type, profile: m.profile, start: m.start, end: m.end, name: m.name })));

const tabs0 = await page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon [data-ribtab]')].map((b) => b.getAttribute('data-ribtab')));
const tabLabel = await page.evaluate(() => (document.querySelector('#a3d-ribbon [data-ribtab="detail"]') || {}).textContent);
const rail = await page.evaluate(() => getComputedStyle(document.querySelector('#a3d-rail .a3d-railbtn[data-tab="detailcraft"]')).display);
ck(tabs0.indexOf('detail') > tabs0.indexOf('model') && tabs0.indexOf('model') > 0 && tabLabel === 'Steel' && rail === 'none', 'Steel is a tab of the ribbon (detail, V349c) after model, not a rail button (' + tabs0.join(', ') + ')');
const t0 = Date.now();
await page.click('#a3d-ribbon [data-ribtab="detail"]');
await page.waitForFunction(() => window.__a3dDetailCraft.state().ready, null, { timeout: 90000 });
const ms = Date.now() - t0;
await page.waitForFunction(() => window.__a3dDetailCraft.state().sent, null, { timeout: 30000 }).catch(() => {});
const i1 = await info();
const m1 = await members();
const byName = Object.fromEntries(m1.map((m) => [m.name, m]));
ck(i1.members === 3 && i1.linked === 3 && byName.Column_1 && byName.Column_1.profile.toUpperCase() === 'W8X31' && /^WBP RHS 250x200x10$/.test(byName.Column_2.profile) &&
  JSON.stringify(byName.Beam_1.end) === '[6000,0,4000]' && !byName.Concrete,
  'opened, Detail has our steel members by itself: a catalogue W8x31, an HSS of its own, the beam; the concrete column stays out (' + JSON.stringify({ ms, i1, m1 }) + ')');
const rib = await page.evaluate(() => ({ on: document.querySelector('#a3d-ribbon [data-ribtab="detail"]').classList.contains('on'),
  panels: [...document.querySelectorAll('#a3d-ribbon .a3d-rib-panel .a3d-rib-title')].map((t) => t.textContent),
  tools: document.querySelectorAll('#a3d-ribbon [data-ribdtl]').length,
  icons: document.querySelectorAll('#a3d-ribbon [data-ribdtl] i.bi').length,
  moves: [...document.querySelectorAll('#a3d-ribbon [data-ribdtc]')].map((b) => b.getAttribute('data-ribdtc')).join(','),
  bar: getComputedStyle(document.querySelector('.a3d-dtc .a3d-dtc-web')).display,
  own: getComputedStyle(document.querySelector('.a3d-dtc iframe').contentDocument.querySelector('.dc-tools')).display,
  left: document.getElementById('a3d-shell').classList.contains('collapsed') }));
ck(rib.on && ['File', 'Place', 'Connect', 'Output'].every((g) => rib.panels.includes(g)) && rib.tools >= 25 && rib.icons >= 20 &&
  rib.moves === 'send,help,settings' && rib.bar === 'none' && rib.own === 'none' && !rib.left,
  'the Detail tab is DetailCraft\'s own toolbar with its icons; its own toolbar gives way and the app\'s left panel holds its panels (V349d) (' + JSON.stringify(rib) + ')');
const pressed = await page.evaluate(() => { const b = document.querySelector('#a3d-ribbon [data-ribdtl="act:tool:beam"]'); if (!b) return 'no button'; b.click();
  return new Promise((r) => setTimeout(() => r(String(document.querySelector('.a3d-dtc iframe').contentWindow.detailcraft.tool || '')), 400)); });
ck(pressed === 'beam', 'a tool on the ribbon (Beam) runs in DetailCraft (' + pressed + ')');
await fr().locator('body').press('Escape');
const geo = await page.evaluate(() => {
  const e = document.querySelector('.a3d-dtc'), c = document.getElementById('a3d-canvas').parentElement, a = e.getBoundingClientRect(), b = c.getBoundingClientRect();
  return { tab: document.getElementById('a3d-shell').getAttribute('data-tab'), cls: document.body.classList.contains('a3d-dtcmode'),
    fit: Math.abs(a.left - b.left) < 2 && Math.abs(a.top - b.top) < 2 && Math.abs(a.width - b.width) < 2 && Math.abs(a.height - b.height) < 2 };
});
ck(geo.tab === 'detailcraft' && geo.cls && geo.fit, 'the Detail tab opens DetailCraft over the drawing area (' + JSON.stringify(geo) + ')');
const look = await fr().evaluate(() => ({ title: document.title, hw: localStorage.getItem('cc-hw-share') }));
ck(/World BIM Platform/.test(look.title) && look.hw === 'off', 'under the app\'s name, the hardware report off (' + JSON.stringify(look) + ')');
const ran = await page.evaluate(() => window.__a3dHub.run('steel.column', 'detail'));
const tool = await fr().evaluate(() => window.detailcraft.tool);
ck(ran === true && tool === 'column', 'the hub runs a detail tool (Column) in DetailCraft (' + tool + ')');
await fr().locator('body').press('Escape');

// the link: a base plate detailed on Column_1 there; the beam made 7 m and Column_2 deleted here; the tab shown again
const bp = await fr().evaluate(() => { const m = window.detailcraft.model, c = m.state.members.find((x) => x.name === 'Column_1');
  m.change('Base plate', (tx) => tx.addConnection({ type: 'baseplate', column: c.id })); return m.state.connections.length; });
await page.click('#a3d-ribbon [data-ribtab="arch"]');
await setModel(7);
await page.evaluate(() => { const s = window.__a3dState(); window.__a3dTestSetObjs(s.objs.filter((o) => o.id !== 'c2')); });
await page.waitForTimeout(300);
await page.click('#a3d-ribbon [data-ribtab="detail"]');
await page.waitForTimeout(1000);
const m2 = await members(), i2 = await info();
const b2 = m2.find((m) => m.name === 'Beam_1');
ck(b2 && b2.id === byName.Beam_1.id && JSON.stringify(b2.end) === '[7000,0,4000]' && !m2.some((m) => m.name === 'Column_2') && i2.connections === bp && bp >= 1 && i2.members === 2,
  'a longer beam here updates the same member there, a deleted column goes, the base plate detailed there stays (' + JSON.stringify({ m2, i2, bp }) + ')');
const sentA = await page.evaluate(() => window.__a3dDetailCraft.state().sent);
const stepsA = await fr().evaluate(() => window.detailcraft.model.version);
await page.click('#a3d-ribbon [data-ribtab="arch"]'); await page.click('#a3d-ribbon [data-ribtab="detail"]'); await page.waitForTimeout(600);
const stepsB = await fr().evaluate(() => window.detailcraft.model.version);
ck(sentA === (await page.evaluate(() => window.__a3dDetailCraft.state().sent)) && stepsA === stepsB, 'shown again with nothing changed, nothing is sent (' + stepsA + ', ' + stepsB + ')');
const help = await page.evaluate(() => window.__a3dDetailCraft.act('help'));
ck(help === true, 'Help on the mode\'s bar presses DetailCraft\'s own Help');
await fr().evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
if (shots) await page.screenshot({ path: path.join(shots, 'v344-detail.png') });
await page.evaluate(() => window.__a3dRunCmd('detailcraft')); await page.waitForTimeout(400);
const left = await page.evaluate(() => ({ open: window.__a3dDetailCraft.state().open, shown: getComputedStyle(document.querySelector('.a3d-dtc')).display }));
ck(!left.open && left.shown === 'none', 'the DETAIL command leaves the mode, its session kept (' + JSON.stringify(left) + ')');
ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
