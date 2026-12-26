/* bim_phase309_bimcraft_check.mjs -- V309's browser check: BIMCRAFT (bim/bimcraft-app.js), BimCraft's whole browser edition
   (runtime/bimcraft-app/0.16.0) in a frame on the app's origin, driven through the page as a person would.
     node tests/e2e/bim_phase309_bimcraft_check.mjs [http|file] [screenshot dir]
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const mode = process.argv[2] || 'http', shots = process.argv[3] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  if (q.url === '/favicon.ico') { r.writeHead(204); r.end(); return; }
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const url = mode === 'file' ? 'file://' + path.join(root, 'canvas_v10.html') : base + '/canvas_v10.html';
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errs = [], fails = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
page.on('response', (q) => { if (q.status() >= 400) fails.push(q.status() + ' ' + q.url().replace(base, '')); });
const away = [];   // BimCraft must reach nothing beyond the app's own site (the library rule: never fetched at run time)
page.on('request', (q) => { const u = q.url(); if (!u.startsWith(base) && !/^(data|blob|about|file):/.test(u)) away.push(u.slice(0, 120)); });
console.log('V309 check, ' + mode + ', Chromium ' + browser.version());
await page.goto(url);
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
const status = () => page.locator('.a3d-bca .a3d-rvw-status').textContent();

if (mode === 'file') {
  await page.click('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]');
  ck(/web version of this app/.test(await status()) && await page.locator('.a3d-bca iframe').count() === 0, 'from a file, BIMCRAFT says it runs from the web version, and links BimCraft on its own');
  await page.click('[data-bca="close"]');
  ck(await page.locator('.a3d-bca').count() === 0 && await page.evaluate(() => document.getElementById('a3d-shell').getAttribute('data-tab')) === 'browser', 'Back takes the panel away and returns to the Project Browser');
} else {
  // a mode of the left rail, beside Analyze: its tab shows BimCraft beside the rail, under the top bar
  await page.click('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]');
  const side = await page.evaluate(() => { const r = document.getElementById('a3d-rail').getBoundingClientRect(), f = document.querySelector('.a3d-bca').getBoundingClientRect(), b = document.querySelector('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]');
    return { rail: Math.round(r.right), left: Math.round(f.left), top: Math.round(f.top), on: b.classList.contains('active'), palette: !!document.querySelector('.a3d-tpal') && getComputedStyle(document.querySelector('.a3d-tpal')).display }; });
  ck(side.on && side.left >= side.rail && side.top > 0 && side.palette !== 'flex', 'the BimCraft tab on the rail opens it beside the rail, the rail and top bar still there, the tool palette hidden (' + JSON.stringify(side) + ')');
  await page.waitForFunction(() => window.__a3dBimCraft.state().ready, null, { timeout: 60000 });
  const fr = () => page.frames().find((x) => /bimcraft-app\/[0-9.]+\//.test(x.url()));
  await fr().waitForSelector('[data-save]', { state: 'attached', timeout: 60000 });
  const ui = await fr().evaluate(() => ({ title: document.title, tools: document.querySelectorAll('[data-mtool]').length, buttons: document.querySelectorAll('button').length }));
  ck(/World BIM Platform/.test(ui.title) && ui.tools >= 10, 'the BIM tools open in the frame on the app\'s origin, under the app\'s name (' + JSON.stringify(ui) + ')');
  // V310: the mode is the app's own: BimCraft's bar hidden, neither name anywhere a person reads, the app's theme
  await page.waitForTimeout(2500);
  const own = await fr().evaluate(() => { const bar = document.querySelector('.app-bar'), txt = document.body.innerText + ' ' + [...document.querySelectorAll('[title],[aria-label]')].map((e) => (e.getAttribute('title') || '') + ' ' + (e.getAttribute('aria-label') || '')).join(' ');
    return { bar: bar ? getComputedStyle(bar).display : 'none', names: (txt.match(/BimCraft|CadCraft/g) || []).length, space: document.documentElement.getAttribute('data-space'), font: getComputedStyle(document.body).fontFamily.slice(0, 20), size: getComputedStyle(document.body).fontSize }; });
  // V316: its interface in the app's: no border over 1 px, the app's grey buttons, the segmented tabs
  const look = await fr().evaluate(() => { let thick = 0; for (const e of document.querySelectorAll('main.bc *')) { const c = getComputedStyle(e); if (e.getBoundingClientRect().width && ['Top', 'Right', 'Bottom', 'Left'].some((k) => c['border' + k + 'Style'] !== 'none' && parseFloat(c['border' + k + 'Width']) > (e.tagName === 'BUTTON' ? 2.01 : 1.25))) thick++; }
    const b = document.querySelector('.btn-line'), t = document.querySelector('.bc-rtabs');
    return { thick, btn: b && getComputedStyle(b).backgroundColor, radius: t && getComputedStyle(t).borderRadius }; });
  ck(look.thick === 0 && look.btn === 'rgb(47, 53, 60)' && look.radius === '8px', 'its panels, buttons and tabs in the app\'s look: hairlines only, grey buttons, segmented tabs (' + JSON.stringify(look) + ')');
  ck(own.bar === 'none' && own.names === 0 && own.space === 'model' && /Inter/.test(own.font) && parseFloat(own.size) < 15, 'no BimCraft bar or name, the app\'s dark theme, font and size (' + JSON.stringify(own) + ')');
  // V318, V319: one shell. The app's ribbon shows BimCraft's tabs and tools; the app's status bar its view controls; the app's left
  // and right panels its Properties, Project Browser and Properties and library; its own title row, ribbon and panels hidden
  await page.waitForFunction(() => document.querySelector('#a3d-ribbon [data-ribtab="architecture"]') && document.querySelector('#a3d-leftpanel .a3d-bim-left'), null, { timeout: 30000 });
  const one = await page.evaluate(() => { const d = document.querySelector('.a3d-bca-frame').contentDocument, vis = (e) => !!e && getComputedStyle(e).display !== 'none';
    return { ribbon: !!document.querySelector('#a3d-ribbon [data-ribbim="wall"]'), theirRibbon: vis(d.querySelector('.ws-ribbon')), theirPanels: vis(d.querySelector('aside.bc-panel')) || vis(d.querySelector('.ws-palettes')),
      left: /Properties/.test(document.querySelector('#a3d-leftpanel .a3d-bim-left').textContent), right: /Properties and library/.test((document.getElementById('a3d-bimright') || {}).textContent || ''),
      viewctl: !!document.querySelector('#a3d-viewctl select[data-vcset="scale"]'), status: vis(document.getElementById('a3d-statusbar')), frameTop: Math.round(document.querySelector('.a3d-bca').getBoundingClientRect().top) }; });
  ck(one.ribbon && !one.theirRibbon && !one.theirPanels && one.left && one.right && one.viewctl && one.status, 'one shell: the app\'s ribbon, panels and status bar carry the BIM mode\'s, its own hidden (' + JSON.stringify(one) + ')');

  // V320: a chart in a copied panel is a picture of it, kept current (a canvas drawn into BimCraft's right panel, then redrawn)
  await page.evaluate(() => { const d = document.querySelector('.a3d-bca-frame').contentDocument, c = d.createElement('canvas'); c.id = 'a3d-test-chart'; c.width = 40; c.height = 20;
    const g = c.getContext('2d'); g.fillStyle = '#ff0000'; g.fillRect(0, 0, 40, 20); d.querySelector('aside.bc-right').appendChild(c); });
  await page.waitForTimeout(1200);
  const px = () => page.evaluate(() => { const cs = [...document.querySelectorAll('#a3d-bimright canvas')]; const c = cs[cs.length - 1]; if (!c) return null; const v = c.getContext('2d').getImageData(10, 10, 1, 1).data; return [v[0], v[1], v[2]]; });
  const red = await px();
  await page.evaluate(() => { const c = document.querySelector('.a3d-bca-frame').contentDocument.getElementById('a3d-test-chart'), g = c.getContext('2d'); g.fillStyle = '#0000ff'; g.fillRect(0, 0, 40, 20); });
  await page.waitForTimeout(1500);
  const blue = await px();
  await page.evaluate(() => document.querySelector('.a3d-bca-frame').contentDocument.getElementById('a3d-test-chart').remove());
  ck(red && red[0] > 200 && red[2] < 50 && blue && blue[2] > 200 && blue[0] < 50, 'a chart in a copied panel shows as it is drawn, and follows when it is drawn again (' + JSON.stringify({ red, blue }) + ')');
  // V317: the BIM mode opens in BimCraft's AutoRev workspace: Revit's ribbon tabs and panels, Properties and the Project Browser
  const rev = await page.evaluate(() => ({ wall: !!document.querySelector('.a3d-bca-frame').contentDocument.querySelector('[data-ws-command="wall"]'), tabs: [...document.querySelectorAll('#a3d-ribbon [data-ribtab]')].filter((x) => /^(Architecture|Structure|Systems|Annotate|Manage)$/.test(x.textContent.trim())).length, ws: localStorage.getItem('cc-workspace') }));   // Revit's tabs, in the app's ribbon
  ck(rev.wall && rev.tabs >= 5 && rev.ws === 'autorev', 'it opens in the Revit-style workspace: Revit\'s ribbon tabs and its Wall tool (' + JSON.stringify(rev) + ')');
  // the drawing steps below are written against BimCraft's standard workspace: switch to it (a person's choice, kept)
  await page.evaluate(() => { localStorage.setItem('cc-workspace', 'standard'); window.__a3dBimCraft.load(''); });
  await page.waitForFunction(() => window.__a3dBimCraft.state().ready, null, { timeout: 60000 });
  await page.waitForSelector('#a3d-leftpanel .a3d-bim-left button[data-new]', { timeout: 60000 });
  // a building drawn in BimCraft by clicks on its own plan: New building, Wall, four corners
  await page.locator('#a3d-leftpanel .a3d-bim-left button[data-new]').first().click();   // its copy in the app's left panel
  await fr().getByRole('button', { name: 'Create' }).click();
  await fr().waitForSelector('canvas.is-drawing', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await fr().getByRole('button', { name: 'Plan', exact: true }).first().click().catch(() => {});   // the plan alone, not split with 3D
  await page.waitForTimeout(800);
  await fr().locator('[data-mtool][title^="Draw walls"]').click();
  // four corners in the plan's lower right, clear of its view panel, wherever the frame sits
  const c = await page.evaluate(() => { const f = document.querySelector('.a3d-bca-frame').getBoundingClientRect(), r = f && document.querySelector('.a3d-bca-frame').contentDocument.querySelector('canvas.is-drawing').getBoundingClientRect();
    return { x0: f.x + r.x + r.width * 0.58, x1: f.x + r.x + r.width * 0.9, y0: f.y + r.y + r.height * 0.62, y1: f.y + r.y + r.height * 0.9 }; });
  for (const [x, y] of [[c.x0, c.y0], [c.x1, c.y0], [c.x1, c.y1], [c.x0, c.y1], [c.x0, c.y0]]) { await page.mouse.click(x, y); await page.waitForTimeout(250); }
  await page.keyboard.press('Escape'); await page.waitForTimeout(800);
  ck(await fr().evaluate(() => !document.querySelector('[data-save]').disabled), 'walls drawn by clicks on BimCraft\'s plan (' + (await fr().evaluate(() => (document.querySelector('.bc-status, [data-status]') || {}).textContent || '').catch(() => '')) + ')');
  if (shots) await page.screenshot({ path: path.join(shots, 'bimcraft-' + mode + '.png') });
  // Bring into our model: BimCraft's own Save as IFC, caught, through the app's IFC import
  await page.click('#a3d-ribbon [data-ribbca="bring"]');
  await page.waitForFunction(() => /In our model: \d+|could not/.test(document.querySelector('.a3d-bca .a3d-rvw-status').textContent), null, { timeout: 60000 });
  const s1 = await status(), n1 = await page.evaluate(() => window.__a3dBuilding.state().walls);   // V311: Apply makes it the project's building
  ck(/In our model: [1-9]\d* elements from New building\.ifc/.test(s1) && n1 >= 3, 'Bring into our model: ' + s1 + ' (' + n1 + ' walls in the project\'s building)');
  ck(/No changes in BIM/.test(await (async () => { await page.click('#a3d-ribbon [data-ribbca="bring"]'); return status(); })()), 'a second Bring with nothing changed says so, and brings nothing');
  // another tab leaves the mode and keeps BimCraft's session; its tab shows it again as it was; Back returns
  await fr().evaluate(() => { window.__a3dSameSession = 1; });
  await page.click('#a3d-rail .a3d-railbtn[data-tab="layers"]');
  ck(await page.evaluate(() => getComputedStyle(document.querySelector('.a3d-bca')).display === 'none' && !window.__a3dBimCraft.state().open && !document.body.classList.contains('a3d-bcamode')), 'the Layers tab leaves BimCraft (hidden, its session kept)');
  await page.click('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]');
  const same = await fr().evaluate(() => ({ kept: window.__a3dSameSession === 1, models: (window.bimcraftModels ? window.bimcraftModels.list() : []).map((m) => m.name) }));
  ck(same.kept && same.models.length === 1 && /New building/.test(same.models[0]), 'the BimCraft tab again shows the same session, not reloaded (' + JSON.stringify(same) + ')');
  await page.evaluate(() => window.__a3dRunCmd('bimcraft'));
  ck(await page.evaluate(() => document.getElementById('a3d-shell').getAttribute('data-tab')) === 'layers', 'the BIMCRAFT command, in the BIM mode, returns to the tab it came from (Layers)');
  await page.evaluate(() => window.__a3dRunCmd('bimcraft'));
  ck(await page.evaluate(() => window.__a3dBimCraft.state().open && document.getElementById('a3d-shell').getAttribute('data-tab') === 'bimcraft'), 'the BIMCRAFT command switches to the same mode');
  // Send our model: written as IFC by the app (IfcOpenShell), handed over by BimCraft's protocol, opened there
  await page.click('#a3d-ribbon [data-ribbca="send"]');
  await page.waitForFunction(() => /is open in BIM|could not be loaded/.test(document.querySelector('.a3d-bca .a3d-rvw-status').textContent), null, { timeout: 300000 });
  await fr().waitForSelector('[data-save]', { state: 'attached', timeout: 60000 });
  await page.waitForTimeout(4000);
  const got = await fr().evaluate(() => ({ models: (window.bimcraftModels ? window.bimcraftModels.list() : []).map((m) => m.name), said: document.body.innerText.match(/Opened [^\n]*sent from Design\./) }));
  ck(/\.ifc is open in BIM/.test(await status()) && got.models.length === 1 && /\.ifc$/.test(got.models[0]) && got.said, 'Send our model: the model as IFC, opened in BimCraft (' + JSON.stringify(got) + ')');
  // phone width
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
  const lay = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth - window.innerWidth, frame: Math.round(document.querySelector('.a3d-bca-frame').getBoundingClientRect().height),
    gap: Math.round(document.getElementById('a3d-rail').getBoundingClientRect().top - document.querySelector('.a3d-bca').getBoundingClientRect().bottom) }));
  ck(lay.scroll <= 0 && lay.frame > 400 && lay.gap >= 0, 'on a phone BimCraft fills the screen above the tab bar, which still switches modes, no sideways scroll (' + JSON.stringify(lay) + ')');
  if (shots) await page.screenshot({ path: path.join(shots, 'bimcraft-phone-' + mode + '.png') });
  await page.setViewportSize({ width: 1400, height: 900 });
  ck(away.length === 0, 'no request leaves the app\'s own site' + (away.length ? ': ' + [...new Set(away)].slice(0, 10).join(' | ') : ''));
  ck(fails.length === 0, 'no failed requests' + (fails.length ? ': ' + [...new Set(fails)].slice(0, 10).join(' | ') : ''));
}
ck(errs.length === 0, 'no page or console errors' + (errs.length ? ': ' + errs.slice(0, 8).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
