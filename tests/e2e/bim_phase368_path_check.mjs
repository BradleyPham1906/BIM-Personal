/* bim_phase368_path_check.mjs -- V368's browser check (docs/work-orders/v368/SPEC.md C-15): the path bar from an empty project to the
   slide show by its own buttons; its numbers; a mass changed and the building brought up to date; back to the masses; a building drawn on
   asks; a version restored keeps the boards; a phone; 40 storeys timed.
     node tests/e2e/bim_phase368_path_check.mjs [desktop|remake|phone|time] [shots-dir]
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const part = process.argv[2] || 'desktop', shots = process.argv[3] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage({ locale: 'en-GB', viewport: part === 'phone' ? { width: 390, height: 844 } : { width: 1600, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV368 && window.__a3dPath, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__V = {
  box: (id, x, z, w, d, y, h, usage) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], col: '#9fb7d6', usage, mesh: { v: [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d], [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] } }),
  gba: () => { const s = window.__a3dUsageSummary(null); return { t: Math.round(s.total.GBA * 100) / 100, by: Object.fromEntries(s.rows.map((r) => [r.usage, Math.round(r.GBA * 100) / 100])), units: s.rows.map((r) => r.values.units).filter((x) => x != null)[0] }; } }; });
const J = JSON.stringify;
const until = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 20000, polling: 100 }).then(() => true, () => false);
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, 'v368-' + part + '-' + n + '.png') }); };
await page.evaluate(() => { for (const [k, v] of [['lat', '40'], ['lon', '-75'], ['tz', '-5'], ['date', '2026-03-21'], ['time', '12:00']]) window.__a3dSetSun(k, v); });
const lot = `{ id: 'lot', t: 'property', name: 'Lot', layer: '0', pos: [0, 0, 0], y: 0, start: [-10, -10], legs: [{ az: 90, d: 60 }, { az: 180, d: 50 }, { az: 270, d: 60 }, { az: 0, d: 50 }], setbacks: [] }`;
const design = (tall) => page.evaluate(([lot, tall]) => {
  const V = window.__V, L = (0, eval)('(' + lot + ')');
  window.__a3dTestSetObjs(tall === 2 ? [L] : tall ? [V.box('M40', 0, 0, 24, 24, 0, 124, 'use-res'), L] : [V.box('Podium', 0, 0, 40, 30, 0, 4.5, 'use-ret'), V.box('Tower', 5, 5, 20, 20, 4.5, 24.8, 'use-res'),
    Object.assign(V.box('Next', 60, 0, 15, 20, 0, 12), { context: { kind: 'building' }, usage: undefined }), L]);
  window.__a3dZnSet('far', 4); window.__a3dZnSet('maxH', 25); window.__a3dZnSet('cover', 70);
}, [lot, tall]);

const bar = () => page.evaluate(() => { window.__a3dPath.draw(); const b = document.getElementById('a3d-path'); return { t: b.innerText.replace(/\s+/g, ' ').trim(), next: (b.querySelector('.next') || {}).textContent, st: [...b.querySelectorAll('.a3d-pasteps .a3d-pa')].map((x) => x.classList[1]).join(' '), over: [...b.querySelectorAll('.over')].map((x) => x.textContent).join() }; });
const press = async (k, label) => { await page.evaluate(() => window.__a3dPath.draw()); await page.click('#a3d-path [data-pa="' + k + '"]'); const t = await page.locator('#a3d-pacard').innerText(); await page.locator('#a3d-pacard button', { hasText: label }).first().click(); return t; };
const now = () => page.evaluate(() => { const f = window.__a3dPresent.facts(), s = window.__a3dBuilding.state(); return { gba: Math.round(f.gba), gfa: Math.round(f.gfa), units: f.units, storeys: f.storeys, walls: s.walls, st: window.__a3dPath.state().now }; });
const made = (n) => until((n) => (window.__a3dBldUse.levels() || []).length === n && window.__a3dBldUse.levels()[0].rings, n, 40000);
const taller = () => page.evaluate(() => { const o = window.__a3dBimSel.objs().find((x) => x.id === 'Tower'), n = JSON.parse(JSON.stringify(o.mesh)); n.v.forEach((p) => { if (p[1] > 20) p[1] = 4.5 + 31; }); delete n.fe; o.mesh = n; window.__a3dTestSetObjs(window.__a3dBimSel.objs().slice()); });
const wide = () => page.evaluate(() => { const b = document.getElementById('a3d-path').getBoundingClientRect(), l = document.getElementById('acad-doctabs').lastElementChild.getBoundingClientRect(); return { gap: Math.round(b.left - l.right), right: Math.round(innerWidth - b.right), h: Math.round(b.height) }; });

if (part === 'time') {
  await design(true); await page.evaluate(() => window.__a3dMakeBuilding(['M40'])); await made(40); await page.waitForTimeout(700);
  const ms = await page.evaluate(() => { const L = []; for (let i = 0; i < 5; i++) { window.__a3dTestSetObjs(window.__a3dBimSel.objs().slice()); window.__a3dPath.draw(); L.push(window.__a3dPath.state().ms); } return L; });
  ck(ms.slice(1).every((m) => m <= 25), '40 storeys: the facts take ' + ms.join(', ') + ' ms a change');
  const w = await page.evaluate(() => { const L = []; for (let i = 0; i < 200; i++) { const a = performance.now(); window.__a3dPath.draw(); L.push(performance.now() - a); } return L.sort((a, b) => a - b)[190]; });
  ck(w < 3, 'with nothing changed the bar takes ' + w.toFixed(2) + ' ms (95 in 100)');
} else if (part === 'desktop') {
  let b = await bar(); ck(b.next === 'Site' || b.next === 'Mass', 'an empty project: next is ' + b.next + ' (' + b.st + ')');
  await design(2); b = await bar(); ck(b.st === 'done todo todo todo todo' && b.next === 'Mass', 'a place and a lot: Site is done, Mass is next (' + b.st + ')'); await shot('empty');
  await press('mass', 'Another shape'); ck(await until(() => [...document.querySelectorAll('[role="dialog"],.a3d-dlg,#a3d-dlg')].some((d) => d.offsetParent && /box/i.test(d.textContent))), 'Another shape opens the box'); await page.keyboard.press('Escape'); await page.evaluate(() => { const x = [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^cancel$/i.test(b.textContent.trim()))[0]; if (x) x.click(); });
  await design(); b = await bar(); ck(/GFA 4,020 m. ?FAR 1\.34 ?Homes 30 ?Height 29\.\d m \/ 25(\.0)? m ?Coverage 40(\.0)? % ?Storeys 9/.test(b.t) && /Height/.test(b.over) && b.over.split(',').length === 1, 'the numbers: ' + b.t); await shot('bar');
  const w = await wide(); ck(w.gap >= 0 && w.right >= 0 && w.h <= 30, 'it fits its row: ' + J(w));
  await page.click('#a3d-path [data-pa="nums"]'); ck(/Height\s+29\.\d m\s+over the limit of 25/.test(await page.locator('#a3d-pacard').innerText()), 'the numbers\' card says the limit'); await shot('nums'); await page.keyboard.press('Escape');
  ck(await page.evaluate(() => !document.getElementById('a3d-pacard') && document.activeElement.getAttribute('data-pa') === 'nums'), 'Esc shuts it and goes back to its button');
  await page.click('#a3d-path [data-pa="building"]'); await shot('card'); await page.keyboard.press('Escape');
  await press('building', 'Make building'); ck(await made(9), 'Make building, from the bar: 9 levels'); let n = await now(); ck(n.gba === 4400 && n.units === 30 && n.walls === 36, 'as the building: ' + J(n));
  b = await bar(); ck(b.st === 'done done done todo todo' && b.next === 'Analyze', 'Analyze is next (' + b.st + ')');
  await press('analyze', 'Analyze design'); ck(await until(() => { window.__a3dPath.draw(); return document.querySelector('#a3d-path .next').textContent === 'Present'; }, null, 40000), 'analyzed: Present is next');
  await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(700); b = await bar(); ck(b.st.split(' ').length === 5 && (await wide()).gap >= 0, '1280 px: ' + b.t); await shot('1280');
  await page.setViewportSize({ width: 1024, height: 768 }); await page.waitForTimeout(700); b = await bar(); ck((await wide()).gap >= 0 && /Height/.test(b.t), '1024 px: ' + b.t);
  await page.evaluate(() => document.body.classList.add('light-theme')); await page.click('#a3d-path [data-pa="building"]'); await shot('light'); await page.keyboard.press('Escape');
  await page.evaluate(() => document.body.classList.remove('light-theme')); await page.setViewportSize({ width: 1600, height: 900 }); await page.waitForTimeout(700);
  await press('present', 'Present design'); ck(await until(() => document.querySelector('.a3d-ssboard .a3d-clb-fig'), null, 60000), 'Present design, from the bar: the slide show'); await page.evaluate(() => document.querySelector('[data-ssact="end"]').click()); await until(() => !document.fullscreenElement);
  b = await bar(); ck(/^done done done done (part|done)$/.test(b.st), 'all five made (' + b.st + ')'); await shot('done');
  const L = await page.evaluate(() => { const c = () => (window.__a3dPresent.rpt() || { boards: [] }).boards.length, H = window.__a3dHistory, a = [c()]; window.__a3dHistCommit('one'); window.__a3dZnSet('far', 3); window.__a3dHistCommit('two'); window.__a3dHistRestore(H().commits[0].id); a.push(c()); window.__a3dBranchNew('B'); window.__a3dZnSet('far', 2); window.__a3dHistCommit('three'); window.__a3dBranchSwitch('main'); a.push(c()); return a; });
  ck(L.join() === '6,6,6', 'a version restored and a branch opened keep the boards: ' + L.join());
} else if (part === 'remake') {
  await design(); await page.evaluate(() => window.__a3dMakeBuilding(['Podium', 'Tower'])); await made(9);
  await taller(); let b = await bar(), n = await now(); ck(n.st === 'replace' && /old/.test(b.st) && b.next === 'Building', 'the hidden tower two floors higher: the building is out of date (' + b.st + ')');
  await press('building', 'Update the building'); ck(await made(11), 'one press: 11 levels'); n = await now(); ck(n.walls === 44 && n.gba === 5200 && n.storeys === 11 && n.st === 'same', 'nothing on the old walls: ' + J(n)); await shot('updated');
  await page.evaluate(() => window.__a3dRunCmd('undo')); await page.waitForTimeout(300); n = await now(); ck(n.walls === 36 && n.st === 'replace', 'one Undo: the old building, out of date: ' + J(n)); await page.evaluate(() => window.__a3dRunCmd('undo'));
  await design(); await page.evaluate(() => window.__a3dMakeBuilding(['Podium', 'Tower'])); await made(9);
  await press('mass', 'Change the masses'); ck(await until(() => window.__a3dBuilding.state().walls === 0), 'Change the masses: the building is out'); n = await now(); ck(n.gba === 4400 && n.units === 30 && n.storeys === 9, 'counted once: ' + J(n));
  await page.evaluate(() => window.__a3dRunCmd('undo')); await page.waitForTimeout(300); n = await now(); ck(n.gba === 4400 && n.walls === 36, 'one Undo: the building again: ' + J(n));
  // drawn on in BIM: a stand-in for a change made there, the text no longer the one the masses made
  await page.evaluate(async () => { const ifc = window.__a3dBuildingText(); await window.__a3dBuilding.commit(ifc.replace('END-ISO-10303-21;', '/* changed */\nEND-ISO-10303-21;'), 'Building'); }); await taller(); await page.evaluate(() => { window.__R = null; window.__a3dPath.update().then((r) => { window.__R = r; }); });
  ck(await until(() => document.getElementById('a3d-filedlg')), 'drawn on in BIM: it asks first'); await shot('ask'); await page.click('#a3d-filedlg [data-a3dfd="no"]'); await until(() => window.__R); n = await now(); ck(n.walls === 36 && n.st === 'same', 'kept, and no longer out of date: ' + J(n));
  await page.evaluate(() => { window.__R = null; window.__a3dPath.back('').then((r) => { window.__R = r; }); }); await until(() => document.getElementById('a3d-filedlg')); await page.click('#a3d-filedlg [data-a3dfd="no"]'); await until(() => window.__R !== null); n = await now(); ck(n.walls === 36 && n.gba === 5200, 'back to the masses with the building kept: counted once: ' + J(n));
  await page.evaluate(() => { window.__R = null; window.__a3dPath.make(['Podium', 'Tower']).then((r) => { window.__R = r; }); }); await until(() => document.getElementById('a3d-filedlg')); await page.click('#a3d-filedlg [data-a3dfd="yes"]'); await made(11); await until(() => window.__R); n = await now(); ck(n.walls === 44 && n.gba === 5200, 'made again in its place: ' + J(n));
  // BIM opens the building that is there now, not the one it had
  const nav = await page.evaluate(() => { window.__a3dBimSel.select([window.__a3dBimSel.objs().find((o) => o.bim && o.bim.building).id]); return true; }); ck(nav && await page.waitForSelector('[data-propusageact^="unmake:"]', { state: 'attached', timeout: 8000 }).then(() => true, () => false), 'Properties of the building has Use the masses again');
} else {
  await design(); await page.waitForTimeout(700); let b = await bar(); ck(/Next: Building|^\d\/5$/.test(b.t), 'a phone: one chip (' + b.t + ')'); const w = await wide(); ck(w.gap >= 0 && w.right >= 0, 'beside the tabs: ' + J(w)); await shot('chip');
  await page.click('#a3d-path [data-pa="all"]'); await shot('sheet'); const c = await page.evaluate(() => { const d = document.getElementById('a3d-pacard'), r = d.getBoundingClientRect(); return { n: d.querySelectorAll('.a3d-pacs').length, l: r.left, r: innerWidth - r.right, b: innerHeight - r.bottom, t: d.innerText.replace(/\s+/g, ' '), small: [...d.querySelectorAll('button')].filter((x) => x.offsetHeight < 40).length }; });
  ck(c.n === 5 && c.l >= 0 && c.r >= 0 && c.b >= 0 && c.small === 0 && /4,020/.test(c.t), 'its sheet: five steps and the numbers, on the screen ' + J(c));
  await page.locator('#a3d-pacard button', { hasText: 'Make building' }).click(); ck(await made(9), 'Make building from the phone');
}
ck(!errs.length, 'no page errors ' + errs.join(' | '));
console.log(pass + ' passed, ' + fail + ' failed'); await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
