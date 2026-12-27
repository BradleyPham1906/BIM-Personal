/* bim_phase337_civilcraft_check.mjs -- V337's browser check: the Civil mode (civil/civilcraft-app.js) holds CivilCraft's
   browser edition (runtime/civilcraft-app/<version>/), the site's ground goes to it as LandXML and its surfaces come back,
   the hub runs a civil tool in it, and another tab leaves it. V337c: Civil is a tab of the app's ribbon beside
   Architecture and Structure (and of the BIM mode's), its tools CivilCraft's own with their icons; the ground goes in by
   itself, what Civil changed comes back when the tab is left, in place of what it brought before.
     node tests/e2e/bim_phase337_civilcraft_check.mjs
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
console.log('V337 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV337 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await page.waitForTimeout(1000);
// a site ground: a 5 x 5 plane, z = 100 + 0.1 (e - 5000) + 0.05 (n - 1000), read by the app's LandXML import
const N = 5, pts = [], faces = [];
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const n = 1000 + 2 * i, e = 5000 + 2 * j; pts.push([n, e, 100 + 0.1 * (e - 5000) + 0.05 * (n - 1000)]); }
for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) { const a = i * N + j + 1, b = a + 1, c = a + N, d = c + 1; faces.push([a, b, d], [a, d, c]); }
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<LandXML xmlns="http://www.landxml.org/schema/LandXML-1.2" version="1.2"><Units><Metric linearUnit="meter" areaUnit="squareMeter" volumeUnit="cubicMeter"/></Units>' +
  '<Surfaces><Surface name="Ground"><Definition surfType="TIN"><Pnts>' + pts.map((p, k) => '<P id="' + (k + 1) + '">' + p.map((v) => v.toFixed(4)).join(' ') + '</P>').join('') +
  '</Pnts><Faces>' + faces.map((f) => '<F>' + f.join(' ') + '</F>').join('') + '</Faces></Definition></Surface></Surfaces></LandXML>\n';
const fr = () => page.frames().find((x) => /civilcraft-app\/[0-9.]+\//.test(x.url()));
const fr0 = () => page.evaluate(() => { const f = document.querySelector('.a3d-cca iframe'); const t = f && f.contentWindow.civilcraft && f.contentWindow.civilcraft.project.state.surface.tin; return t ? t.pts.length : 0; });
const imp = await page.evaluate((t) => { const r = window.__a3dLandXmlImport(t, 'ground.xml'); return { surfaces: (r.surfaces || []).length, err: r.error || '' }; }, xml);
ck(imp.surfaces === 1, 'the site has a ground surface (' + JSON.stringify(imp) + ')');

const tabs0 = await page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon [data-ribtab]')].map((b) => b.getAttribute('data-ribtab')));
const tabLabel = await page.evaluate(() => (document.querySelector('#a3d-ribbon [data-ribtab="civil"]') || {}).textContent);
const rail = await page.evaluate(() => getComputedStyle(document.querySelector('#a3d-rail .a3d-railbtn[data-tab="civilcraft"]')).display);
ck(tabs0.indexOf('civil') > tabs0.indexOf('struct') && tabs0.indexOf('struct') > tabs0.indexOf('arch') && tabs0.indexOf('arch') >= 0 && tabLabel === 'Civil' && rail === 'none', 'Civil is a tab of the ribbon (V349c; its name, V404) after arch and struct, not a rail button (' + tabs0.join(', ') + ')');
await page.click('#a3d-ribbon [data-ribtab="civil"]');
await page.waitForFunction(() => window.__a3dCivilCraft.state().ready, null, { timeout: 90000 });
await page.waitForFunction(() => { const f = document.querySelector('.a3d-cca iframe'); const t = f && f.contentWindow.civilcraft && f.contentWindow.civilcraft.project.state.surface.tin; return t && t.pts.length === 25; }, null, { timeout: 30000 }).catch(() => {});
const auto = await fr0();
ck(auto === 25, 'opened, Civil has the site\'s ground by itself: 25 points (' + auto + ')');
await page.waitForTimeout(500);
const rib = await page.evaluate(() => ({ on: document.querySelector('#a3d-ribbon [data-ribtab="civil"]').classList.contains('on'),
  panels: [...document.querySelectorAll('#a3d-ribbon .a3d-rib-panel .a3d-rib-title')].map((t) => t.textContent),
  tools: document.querySelectorAll('#a3d-ribbon [data-ribciv]').length,
  icons: document.querySelectorAll('#a3d-ribbon [data-ribciv] i.bi').length,
  moves: [...document.querySelectorAll('#a3d-ribbon [data-ribcca]')].map((b) => b.getAttribute('data-ribcca')).join(','),
  bar: getComputedStyle(document.querySelector('.a3d-cca .a3d-cca-web')).display,
  own: getComputedStyle(document.querySelector('.a3d-cca iframe').contentDocument.querySelector('.cv-tools')).display,
  left: document.getElementById('a3d-shell').classList.contains('collapsed'),
  gap: Math.round(Math.abs(document.querySelector('.a3d-cca').getBoundingClientRect().left - document.getElementById('a3d-canvas').parentElement.getBoundingClientRect().left)),   // flush with the view, beside the open left panel (V349d)
  cut: (document.querySelector('#a3d-ribbon [data-ribciv="cut"]') || {}).textContent }));
const cmds = await fr().evaluate(() => [...new Set([...document.querySelectorAll('.cv-tools [data-cmd]')].map((b) => b.getAttribute('data-cmd')))].length);   // each at least once (its groups added at run time, Landscape and Power lines, too)
ck(rib.on && ['File', 'Edit', 'View', 'Export', 'Surface', 'Design', 'GIS'].every((g) => rib.panels.includes(g)) && rib.tools >= cmds && rib.icons >= 25 && rib.moves === 'send,bring,help,settings' && rib.bar === 'none' && rib.own === 'none' && !rib.left && rib.gap < 4 && rib.cut === 'Cut',
  'the Civil tab is CivilCraft\'s own toolbar, every tool of it (' + cmds + '), with its icons; its own toolbar gives way and the app\'s left panel holds its panels (V349d) (' + JSON.stringify(rib) + ')');
const pressed = await page.evaluate(() => { document.querySelector('#a3d-ribbon [data-ribciv="pad"]').click(); return new Promise((r) => setTimeout(() => r({ tool: document.querySelector('.a3d-cca iframe').contentWindow.civilcraft.tool, on: document.querySelector('#a3d-ribbon [data-ribciv="pad"]').classList.contains('on') }), 300)); });
ck(pressed.tool === 'pad' && pressed.on, 'a tool on the ribbon (Pad) is CivilCraft\'s, shown in use (' + JSON.stringify(pressed) + ')');
await fr().evaluate(() => window.civilcraft.setTool && window.civilcraft.setTool('select'));
const geo = await page.evaluate(() => {
  const e = document.querySelector('.a3d-cca'), c = document.getElementById('a3d-canvas').parentElement, a = e.getBoundingClientRect(), b = c.getBoundingClientRect();
  return { tab: document.getElementById('a3d-shell').getAttribute('data-tab'), cls: document.body.classList.contains('a3d-ccamode'),
    fit: Math.abs(a.left - b.left) < 2 && Math.abs(a.top - b.top) < 2 && Math.abs(a.width - b.width) < 2 && Math.abs(a.height - b.height) < 2, w: Math.round(a.width), h: Math.round(a.height) };
});
ck(geo.tab === 'civilcraft' && geo.cls && geo.fit && geo.w > 600 && geo.h > 400, 'the Civil tab opens CivilCraft over the drawing area (' + JSON.stringify(geo) + ')');
const look = await fr().evaluate(() => ({ title: document.title, bar: getComputedStyle(document.querySelector('.app-bar') || document.body).display,
  space: document.documentElement.getAttribute('data-space'), hw: localStorage.getItem('cc-hw-share') }));
ck(/World BIM Platform/.test(look.title) && look.bar === 'none' && /^(model|paper)$/.test(look.space) && look.hw === 'off',
  'under the app\'s name and look, its own bar hidden, the hardware report off (' + JSON.stringify(look) + ')');

const sent = await page.evaluate(() => window.__a3dCivilCraft.send());
const got = await fr().evaluate(() => { const t = window.civilcraft.project.state.surface.tin; return t ? { pts: t.pts.length, faces: t.faces.length > 96 ? t.faces.length / 3 : t.faces.length } : null; });
ck(sent === 25 && got && got.pts === 25 && got.faces === 32, 'Send ground opens the site\'s surface in Civil: 25 points, 32 triangles (' + JSON.stringify({ sent, got }) + ')');

const terr = () => page.evaluate(() => window.__a3dState().objs.filter((o) => o.t === 'terrain').map((o) => (o.fromCivil ? 'civil:' : 'own:') + o.name).sort().join(','));
const none = await page.evaluate(() => window.__a3dCivilCraft.bring().then((r) => r));
ck(none === null && (await terr()) === 'own:Ground', 'Bring back with nothing changed in Civil brings nothing: our ground is not doubled (' + await terr() + ')');
// a change in Civil: another ground opened there (a 3 x 3 plane), brought back; brought again it replaces the first
const plane = (z) => xml.replace(/<Pnts>[\s\S]*<\/Faces>/, '<Pnts><P id="1">1000 5000 ' + z + '</P><P id="2">1000 5004 ' + z + '</P><P id="3">1004 5000 ' + z + '</P><P id="4">1004 5004 ' + z + '</P></Pnts><Faces><F>1 2 4</F><F>1 4 3</F></Faces>').replace('name="Ground"', 'name="Civil ground"');
await fr().evaluate((t) => window.civilcraft.openText(t, 'civil.xml'), plane(90));
const b1 = await page.evaluate(() => window.__a3dCivilCraft.bring().then((r) => r && r.ids.length));
const t1 = await terr();
await fr().evaluate((t) => window.civilcraft.openText(t, 'civil.xml'), plane(95));
const b2 = await page.evaluate(() => window.__a3dCivilCraft.bring().then((r) => r && r.ids.length));
const t2 = await terr();
const u = await page.evaluate(() => { const o = window.__a3dState().objs.find((x) => x.fromCivil); return o && o.survey ? Math.round(o.survey[0][2] * 100) / 100 : null; });
ck(b1 === 1 && b2 === 1 && t1 === 'civil:Civil ground,own:Ground' && t2 === t1, 'what Civil changed comes back, and again in place of what it brought before (' + JSON.stringify({ b1, b2, t1, t2, u }) + ')');
const ran = await page.evaluate(() => window.__a3dHub.run('alignment'));
const tool = await fr().evaluate(() => String(window.civilcraft.tool || ''));
ck(ran === true && /align/i.test(tool), 'the hub runs a civil tool (Alignment) in CivilCraft (' + JSON.stringify({ ran, tool }) + ')');
const help = await page.evaluate(() => window.__a3dCivilCraft.act('help'));
ck(help === true, 'Help on the mode\'s bar presses CivilCraft\'s own Help');
await fr().evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
if (shots) await page.screenshot({ path: path.join(shots, 'v337-civil.png') });

await fr().evaluate((t) => window.civilcraft.openText(t, 'civil.xml'), plane(99));
await page.click('#a3d-ribbon [data-ribtab="arch"]'); await page.waitForFunction(() => { const o = window.__a3dState().objs.find((x) => x.fromCivil); return o && Math.round(o.survey[0][2]) === 99; }, null, { timeout: 15000 }).catch(() => {});
const back2 = await page.evaluate(() => ({ tab: document.querySelector('#a3d-ribbon .a3d-rib-tab.on').getAttribute('data-ribtab'), z: (window.__a3dState().objs.find((x) => x.fromCivil) || {}).survey }));
await page.waitForTimeout(0);
ck(back2.tab === 'arch' && back2.z && Math.round(back2.z[0][2]) === 99 && (await terr()) === 'civil:Civil ground,own:Ground', 'Architecture leaves Civil, and what Civil changed comes back by itself, in place (' + back2.tab + ', ' + await terr() + ')');
const left = await page.evaluate(() => ({ open: window.__a3dCivilCraft.state().open, shown: getComputedStyle(document.querySelector('.a3d-cca')).display, cls: document.body.classList.contains('a3d-ccamode') }));
ck(!left.open && left.shown === 'none' && !left.cls, 'another tab leaves the Civil mode, its session kept (' + JSON.stringify(left) + ')');
await page.evaluate(() => window.__a3dRunCmd('civilcraft')); await page.waitForTimeout(400);
const ctab = await page.evaluate(() => document.querySelector('#a3d-ribbon .a3d-rib-tab.on').getAttribute('data-ribtab'));
ck(ctab === 'civil', 'the CIVIL command chooses the ribbon\'s Civil tab (' + ctab + ')');
const back = await page.evaluate(() => ({ open: window.__a3dCivilCraft.state().open, pts: document.querySelector('.a3d-cca iframe').contentWindow.civilcraft.project.state.surface.tin.pts.length }));
ck(back.open && back.pts === 4, 'the CIVIL command opens it again where it was (' + JSON.stringify(back) + ')');
await page.click('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]');
await page.waitForFunction(() => window.__a3dBimCraft.state().ready, null, { timeout: 90000 }); await page.waitForTimeout(1500);
const inBim = await page.evaluate(() => !!document.querySelector('#a3d-ribbon [data-ribtab="civil"]'));
await page.click('#a3d-ribbon [data-ribtab="civil"]'); await page.waitForTimeout(1000);
const fromBim = await page.evaluate(() => ({ civil: window.__a3dCivilCraft.state().open, bim: window.__a3dBimCraft.state().open, tab: document.querySelector('#a3d-ribbon .a3d-rib-tab.on').getAttribute('data-ribtab') }));
ck(inBim && fromBim.civil && !fromBim.bim && fromBim.tab === 'civil', 'the BIM mode\'s ribbon has the Civil tab too, and it goes straight to Civil (' + JSON.stringify(fromBim) + ')');
// V337b: the app's own civil tools hand off to CivilCraft's (the hub's civil winners): typed, and from the ribbon
await page.click('#a3d-ribbon [data-ribtab="arch"]'); await page.waitForTimeout(800);
await page.evaluate(() => window.__a3dRunCmd('grade'));
await page.waitForFunction(() => { const f = document.querySelector('.a3d-cca iframe'); return window.__a3dCivilCraft.state().open && f.contentWindow.civilcraft.tool === 'pad'; }, null, { timeout: 30000 }).catch(() => {});
const typed = await page.evaluate(() => ({ open: window.__a3dCivilCraft.state().open, tool: document.querySelector('.a3d-cca iframe').contentWindow.civilcraft.tool, tab: document.querySelector('#a3d-ribbon .a3d-rib-tab.on').getAttribute('data-ribtab') }));
ck(typed.open && typed.tool === 'pad' && typed.tab === 'civil', 'typed GRADE opens the Civil tab and starts CivilCraft\'s Pad (' + JSON.stringify(typed) + ')');
await page.click('#a3d-ribbon [data-ribtab="a3dmassing"]'); await page.waitForTimeout(800);
await page.click('#a3d-ribbon [data-ribact="bim:alignment"]');
await page.waitForFunction(() => { const f = document.querySelector('.a3d-cca iframe'); return window.__a3dCivilCraft.state().open && f.contentWindow.civilcraft.tool === 'alignment'; }, null, { timeout: 30000 }).catch(() => {});
const rb = await page.evaluate(() => ({ open: window.__a3dCivilCraft.state().open, tool: document.querySelector('.a3d-cca iframe').contentWindow.civilcraft.tool }));
ck(rb.open && rb.tool === 'alignment', 'Alignment on Massing & Site starts CivilCraft\'s Alignment (' + JSON.stringify(rb) + ')');
ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
