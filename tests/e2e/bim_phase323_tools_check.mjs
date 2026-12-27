/* bim_phase323_tools_check.mjs -- V323's browser check: every tool of BimCraft's is in the app's ribbon (ui/ribbon.js),
   its Revit-style ribbon's and those it leaves out (its 3D view's toolbar, its title bar), and they work.
     node tests/e2e/bim_phase323_tools_check.mjs [screenshot dir]
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const shots = process.argv[2] || '';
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
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
console.log('V323 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { try { localStorage.removeItem('a3dUserInterface'); localStorage.removeItem('a3dDockSplit'); } catch (e) {} window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await page.waitForTimeout(1200);
const box = (s) => page.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom), d: getComputedStyle(e).display }; }, s);


await page.click('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]');
await page.waitForFunction(() => window.__a3dBimCraft.state().ready, null, { timeout: 60000 });
const fr = () => page.frames().find((x) => /bimcraft-app\/[0-9.]+\//.test(x.url()));
await fr().waitForSelector('[data-save]', { state: 'attached', timeout: 60000 }); await page.waitForTimeout(2500);
await fr().locator('button:visible', { hasText: 'New building' }).first().click();
await fr().getByRole('button', { name: 'Create' }).click(); await page.waitForTimeout(3000);
// every tool of BimCraft's: its ribbon's commands, and the buttons of its 3D view's toolbar and title bar
const theirs = await fr().evaluate(() => {
  const keep = /^data-(?!title-default|ws-block|ws-reason|tb-)/, sel = (b) => [...b.attributes].filter((a) => keep.test(a.name)).map((a) => '[' + a.name + (a.value ? '="' + a.value + '"' : '') + ']').join('');
  const rib = new Set(), x = new Set();
  document.querySelectorAll('.ws-ribbon button.ws-tool[data-ws-command]').forEach((b) => rib.add(b.getAttribute('data-ws-command')));
  document.querySelectorAll('.bc-toolbar[data-toolbar] .bc-tool-group button, .ws-titlebar button').forEach((b) => { const s = sel(b); if (s && !b.hasAttribute('data-ws-shell') && !/data-ws-command="(undo|redo)"/.test(s)) x.add(s); });
  return { rib: [...rib], x: [...x] };
});
const ribAll = await fr().evaluate(() => { const out = new Set(); for (const t of document.querySelectorAll('.ws-ribbon-tabs [role=tab][data-ws-tab]')) { t.click(); document.querySelectorAll('.ws-ribbon button.ws-tool[data-ws-command]').forEach((b) => out.add(b.getAttribute('data-ws-command'))); } return [...out]; });
const ours = new Set();
const tabs = await page.$$eval('#a3d-ribbon [data-ribtab]', (b) => b.map((x) => x.getAttribute('data-ribtab')));
// BIM's own tabs and Add-Ins; the others are the sister apps' (V337c), each of which leaves BIM when chosen, so none is pressed here
const bimTabs = [...await fr().evaluate(() => [...document.querySelectorAll('.ws-ribbon-tabs [role=tab][data-ws-tab]')].map((t) => t.getAttribute('data-ws-tab'))), 'add-ins'];
const others = tabs.filter((t) => !bimTabs.includes(t));
ck(bimTabs.every((t) => tabs.includes(t)) && JSON.stringify(others) === JSON.stringify(['civil', 'cad', 'parts', 'takeoff', 'markup', 'model', 'detail']), 'the tabs are BimCraft\'s, Add-Ins and the seven sister apps\' (' + others.join(', ') + ')');
for (const t of bimTabs) { await page.click('#a3d-ribbon [data-ribtab="' + t + '"]'); await page.waitForTimeout(500);
  (await page.$$eval('#a3d-ribbon [data-ribbim]', (b) => b.map((x) => x.getAttribute('data-ribbim')))).forEach((v) => ours.add(v)); }
const lostRib = ribAll.filter((c) => !ours.has(c)), lostX = theirs.x.filter((s) => !ours.has('x:' + s));
ck(ribAll.length >= 90 && lostRib.length === 0, 'every command of BimCraft\'s Revit-style ribbon is in ours (' + ribAll.length + '; not reached: ' + lostRib.join(', ') + ')');
ck(theirs.x.length >= 40 && lostX.length === 0, 'every tool BimCraft\'s ribbon leaves out (its 3D toolbar, its title bar) is added to ours (' + theirs.x.length + '; not reached: ' + lostX.join(', ') + ')');
ck(tabs.includes('add-ins'), 'a tab of tools with no place of their own: Add-Ins (' + tabs.join(', ') + ')');
// a tool of the ribbon as a person reaches it: in its folded panel's drop-down when the panel is folded, else in its group's More
const press = async (ribbim) => { const q = '#a3d-ribbon [data-ribbim="' + ribbim.replace(/"/g, '\\"') + '"]';
  const drop = await page.evaluate((qq) => { const b = document.querySelector(qq), p = b && (b.closest('section.a3d-rib-collapsed') || b.closest('.a3d-rib-collapsed')); return p && !p.classList.contains('open') ? p.querySelector('[data-ribdrop]').getAttribute('data-ribdrop') : null; }, q);
  if (drop) { await page.click('#a3d-ribbon [data-ribdrop="' + drop + '"]'); await page.waitForTimeout(200); }
  await page.click(q); };
// they work: View, Presentation, Walk; View, Windows, 3D; Add-Ins, Print stage; the VR button is there, off without a headset
await page.click('#a3d-ribbon [data-ribtab="view"]'); await page.waitForTimeout(500);
const vr = await page.evaluate(() => { const b = document.querySelector('#a3d-ribbon [data-ribbim="x:[data-xr-enter]"]'); return b ? { label: b.textContent, off: b.getAttribute('aria-disabled') } : null; });
const fits = await page.evaluate(() => { const p = document.querySelector('#a3d-ribbon .a3d-rib-panels'); return p.scrollWidth <= p.clientWidth + 1; });
const drops = await page.$$eval('#a3d-ribbon [data-ribdrop]', (b) => b.map((x) => x.getAttribute('data-ribdrop')));
let vrSeen = true;
if (drops.length) { await page.click('#a3d-ribbon [data-ribdrop="' + drops[drops.length - 1] + '"]'); await page.waitForTimeout(300);
  vrSeen = await page.evaluate(() => { const b = document.querySelector('#a3d-ribbon .a3d-rib-collapsed.open [data-ribbim]'); return !!b && b.getBoundingClientRect().width > 0; }); }
if (shots) await page.screenshot({ path: path.join(shots, 'v323-drop.png') });
if (drops.length) await page.click('#a3d-ribbon [data-ribdrop="' + drops[drops.length - 1] + '"]');
ck(fits && vrSeen, 'the View tab fits the screen at 1600 px: what does not fit folds into a drop-down, as Revit\'s narrow ribbon (' + drops.join(', ') + ')');
if (shots) await page.screenshot({ path: path.join(shots, 'v323-view.png') });
await press('x:[data-model-layout="3d"]'); await page.waitForTimeout(800);
const lay = await fr().evaluate(() => document.querySelector('[data-model-layout="3d"]').getAttribute('aria-pressed'));
await press('x:[data-toggle="walk"]'); await page.waitForTimeout(800);
const walk = await fr().evaluate(() => document.querySelector('[data-toggle="walk"]').getAttribute('aria-pressed'));
const walkOurs = await page.evaluate(() => document.querySelector('#a3d-ribbon [data-ribbim="x:[data-toggle=\\"walk\\"]"]').classList.contains('on'));
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
await fr().evaluate(() => { const w = document.querySelector('[data-toggle="walk"]'); if (w.getAttribute('aria-pressed') === 'true') w.click(); });
ck(vr && /VR/.test(vr.label) && vr.off === 'true' && lay === 'true' && walk === 'true' && walkOurs, 'View: VR is there (off with no headset); 3D only and Walk are done in BIM and lit in the ribbon (' + JSON.stringify({ vr, lay, walk, walkOurs }) + ')');
await page.click('#a3d-ribbon [data-ribtab="add-ins"]'); await page.waitForTimeout(500);
await press(await page.$eval('#a3d-ribbon [data-ribbim^="x:[data-addon-tool"]', (b) => b.getAttribute('data-ribbim'))); await page.waitForTimeout(1200);
const stage = await fr().evaluate(() => [...document.querySelectorAll('[role=dialog], dialog[open], .bc-panel, section')].some((e) => /print/i.test(e.getAttribute('aria-label') || '') && e.getBoundingClientRect().width > 0) || /print/i.test((document.querySelector('[data-rpane]:not([hidden])') || {}).getAttribute?.('data-rpane') || ''));
ck(stage, 'Add-Ins: Print stage opens in BIM');
// a tool BimCraft keeps under a group's arrow (0.16): in ours it drops down from its panel's More, or is in its folded panel, and works
const more = async (w) => { await page.setViewportSize({ width: w, height: 900 }); await page.click('#a3d-ribbon [data-ribtab="structure"]'); await page.waitForTimeout(300);
  await page.click('#a3d-ribbon [data-ribtab="architecture"]'); await page.waitForTimeout(600);
  const at = await page.evaluate(() => { const b = document.querySelector('#a3d-ribbon [data-ribbim="wall.rect"]'); return { seen: b.getClientRects().length > 0, folded: !!b.closest('section.a3d-rib-collapsed') }; });
  await press('wall.rect'); await page.waitForTimeout(700);
  const r = await page.evaluate(() => { const b = document.querySelector('#a3d-ribbon [data-ribbim="wall.rect"]'), q = b.getBoundingClientRect(), t = b.closest('.a3d-rib-collapsed.open').querySelector(':scope > .a3d-rib-tools').getBoundingClientRect(); return { lit: b.classList.contains('on'), inside: q.width > 0 && t.left >= 0 && t.right <= innerWidth && t.bottom <= innerHeight }; });
  const on = await fr().evaluate(() => { const b = document.querySelector('[data-ws-block="ribbon"][data-ws-command="wall.rect"]'), m = document.querySelector('[data-mtool="wrect"]'); return [b, m].map((x) => x && x.getAttribute('aria-pressed')); });
  if (shots) await page.screenshot({ path: path.join(shots, 'v323-more-' + w + '.png') });
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.evaluate(() => { const d = document.querySelector('#a3d-ribbon .a3d-rib-collapsed.open > [data-ribdrop]'); if (d) d.click(); });
  return { ...at, ...r, on }; };
const m1 = await more(1600), m2 = await more(1100); await page.setViewportSize({ width: 1600, height: 900 });   /* under 1100 px or so BimCraft takes its own ribbon down */
ck([m1, m2].every((m) => !m.seen && m.lit && m.inside && m.on.every((x) => x === 'true')) && !m1.folded && m2.folded,
  'a tool under a group\'s arrow: Build, More, Wall rectangle at 1600 px, and in the folded Build panel at 1100 px, starts in BIM and is lit (' + JSON.stringify([m1, m2]) + ')');
// the app's Undo in the BIM mode is the BIM model's
const u = await page.evaluate(() => { let n = 0; const d = document.querySelector('.a3d-bca-frame').contentDocument, b = d.querySelector('.ws-titlebar [data-ws-command="undo"]'); b.addEventListener('click', () => n++); window.__a3dRunCmd('undo'); return n; });
ck(u === 1, 'Undo in the BIM mode is the BIM model\'s undo');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
