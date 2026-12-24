/* bim_phase369_options_check.mjs -- V369's browser check (docs/work-orders/v369/SPEC.md C-14): options made, opened, compared, renamed and
   deleted from the bar; one site for all; the option on screen kept without a question; another option read and pictured with the drawing,
   the selection, the undo steps and the kept results left as they were; the report follows; a phone; 4 options of 40 storeys timed.
     node tests/e2e/bim_phase369_options_check.mjs [desktop|swap|building|phone|time] [shots-dir]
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
const page = await browser.newPage({ viewport: part === 'phone' ? { width: 390, height: 844 } : { width: 1600, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV369 && window.__a3dOptions, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__V = {
  box: (id, x, z, w, d, y, h, usage) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], col: '#9fb7d6', usage, mesh: { v: [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d], [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] } }),
  gba: () => { const s = window.__a3dUsageSummary(null); return { t: Math.round(s.total.GBA * 100) / 100, by: Object.fromEntries(s.rows.map((r) => [r.usage, Math.round(r.GBA * 100) / 100])), units: s.rows.map((r) => r.values.units).filter((x) => x != null)[0] }; } }; });
const J = JSON.stringify;
const until = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 20000, polling: 100 }).then(() => true, () => false);
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, 'v369-' + part + '-' + n + '.png') }); };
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

const O = (f, a) => page.evaluate(f, a);
const list = () => O(() => window.__a3dOptions.list().map((o) => o.name + (o.current ? '*' : '')).join(','));
const ids = () => O(() => window.__a3dBimSel.objs().map((o) => o.id).sort().join(','));
const all = (w) => O((w) => window.__a3dOptions.all(w, w ? 320 : 0).map((o) => ({ n: o.name, cur: o.current, pic: o.pic.length, f: o.f && { gfa: Math.round(o.f.gfa), units: o.f.units, h: o.f.height && +o.f.height.toFixed(1), farMax: o.f.farMax, far: o.f.far && +o.f.far.toFixed(2) } })), w || 0);
const slab = () => O(() => { const V = window.__a3dTestBox; const o = window.__a3dBimSel.objs().filter((x) => x.id !== 'Tower'), p = o.find((x) => x.id === 'Podium'), s = JSON.parse(JSON.stringify(p)); s.id = s.name = 'Slab'; s.usage = 'use-res'; delete s.mesh.fe; s.mesh.v.forEach((q) => { q[1] = q[1] < 1 ? 4.5 : 4.5 + 12.4; }); window.__a3dTestSetObjs(o.concat([s])); });
const opt = async (label) => { await O(() => window.__a3dPath.draw()); await page.click('#a3d-path [data-pa="options"]'); await page.locator('#a3d-pacard .a3d-opi', { hasText: label }).first().click(); };
const on = (name) => until((n) => window.__a3dOptions.list().some((o) => o.current && o.name === n) && !document.getElementById('a3d-pacard'), name, 20000);

if (part === 'desktop') {
  await design(); await O(() => window.__a3dPath.draw());
  ck((await list()) === 'Option A*' && (await page.locator('#a3d-path [data-pa="options"]').innerText()).trim() === 'Option A', 'a project opens as Option A'); await page.click('#a3d-path [data-pa="options"]'); await shot('menu1');
  ck(!/Compare|Delete/.test(await page.locator('#a3d-pacard').innerText()), 'one option: nothing to compare or delete'); await page.keyboard.press('Escape');
  await opt('a copy of this one'); ck(await on('Option B'), 'New option, from the bar: ' + (await list()));
  await slab(); const b = await ids(); ck(/Slab/.test(b) && !/Tower/.test(b), 'B has a slab in place of the tower');
  await opt('Option A'); ck(await on('Option A') && /Tower/.test(await ids()) && !/Slab/.test(await ids()), 'back to A in one press: the tower, nothing asked');
  await opt('Option B'); ck(await on('Option B') && (await ids()) === b, 'and B again: its slab was kept');
  await O(() => window.__a3dZnSet('far', 1.2)); await opt('Option A'); await on('Option A'); ck((await O(() => window.__a3dPresent.facts().farMax)) === 1.2, 'a limit set in B is read in A');
  const c = await all(), f = await O(() => window.__a3dPresent.facts()); ck(c.length === 2 && c[0].f.gfa === Math.round(f.gfa) && c[0].f.gfa === 4020 && c[1].f.gfa !== 4020 && c[1].f.farMax === 1.2 && c[1].f.h === 16.9, 'both read on that site: ' + J(c));
  const kept = await O(() => window.__a3dHistory().commits.length); await opt('Option B'); await on('Option B'); await opt('Option A'); await on('Option A'); ck((await O(() => window.__a3dHistory().commits.length)) === kept, 'opened and left unchanged: no new version (' + kept + ')');
  await opt('Compare options'); ck(await until(() => document.querySelectorAll('#a3d-opcmp .a3d-opc image').length === 2), 'Compare options: two pictures'); const t = (await page.locator('#a3d-opcmp').innerText()).replace(/\s+/g, ' '); ck(/Option A on screen Gross floor area 4,020 m. over 3,600 m. Floor area ratio 1\.34 over 1\.2 /.test(t) && !/best/i.test(t), 'its numbers, a limit passed in words: ' + t.slice(0, 330)); await shot('compare');
  await page.locator('#a3d-opcmp button', { hasText: 'Open Option B' }).click(); ck(await on('Option B') && !(await page.locator('#a3d-opcmp').count()), 'Open, from the comparison');
  await opt('Rename this option'); await page.fill('#a3d-pacard input', 'Low slab'); await shot('rename'); await page.keyboard.press('Enter'); ck((await list()) === 'Option A,Low slab*' && (await until(() => /Low slab/.test(document.getElementById('a3d-path').textContent))), 'renamed: ' + (await list()));
  await O(() => window.__a3dUndo()); ck((await list()) === 'Option A*,Low slab' && /Tower/.test(await ids()), 'Undo after opening: the option it came from, with its own design'); await O(() => window.__a3dRedo()); ck((await list()) === 'Option A,Low slab*' && (await ids()) === b, 'Redo: the slab, in its own option');
  await opt('Delete this option'); await until(() => document.getElementById('a3d-filedlg')); await page.click('#a3d-filedlg [data-a3dfd="yes"]'); ck(await until(() => window.__a3dOptions.list().length === 1), 'deleted after asking: ' + (await list())); await O(() => window.__a3dUndo()); ck((await list()) === 'Option A,Low slab*' && (await ids()) === b, 'Undo brings it back: ' + (await list()));
  await page.setViewportSize({ width: 1024, height: 768 }); await page.waitForTimeout(700); ck((await O(() => document.querySelectorAll('#a3d-path .a3d-pasteps .a3d-pa').length)) === 5, '1024 px: the option and the five steps fit'); await O(() => document.body.classList.add('light-theme')); await opt('Compare options'); await until(() => document.querySelectorAll('#a3d-opcmp image').length === 2); await shot('light'); await page.keyboard.press('Escape'); await O(() => document.body.classList.remove('light-theme')); await page.setViewportSize({ width: 1600, height: 900 });
  await opt('an empty site'); await on('Option C'); ck((await list()) === 'Option A,Low slab,Option C*' && !/Podium|Slab/.test(await ids()) && (await O(() => window.__a3dPresent.facts().site)) === 3000, 'an empty site: only the lot (' + (await ids()) + ')');
  await O(() => window.__a3dOptions.open('main')); await O(() => window.__a3dPresent.run()); await until(() => document.querySelector('.a3d-ssboard .a3d-clb-fig'), null, 60000); await O(() => document.querySelector('[data-ssact="end"]').click()); await until(() => !document.fullscreenElement);
  const k = () => O(() => window.__a3dPresent.fig('mdl.kpis').kpis.join(' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')); const ka = await k(); await O(() => window.__a3dOptions.open('Option B')); const kb = await k(); ck(/4,020/.test(ka) && !/4,020/.test(kb) && (await O(() => window.__a3dPresent.rpt().boards.length)) === 6, 'the report\'s six sheets follow the option on screen');
  const g = await O(() => { const f = window.__a3dPresent.fig('mdl.options'); return { t: f.title, n: (f.body.match(/<image/g) || []).length, c: (f.body.match(/<section/g) || []).length, b: /<button/.test(f.body) }; }); ck(g.n === 2 && g.c === 3 && !g.b, 'the figure for the boards: ' + J(g));
} else if (part === 'swap') {
  await design(); await O(() => window.__a3dOptions.make('copy')); await slab(); await O(() => { window.__a3dBimSel.select(['Podium']); window.__a3dPath.draw(); }); await page.waitForTimeout(600);
  const st = () => O(() => { const s = window.__a3dPath.state(), f = window.__a3dPresent.facts(); return { save: JSON.stringify(window.__a3dHistChanges()), objs: JSON.stringify(window.__a3dBimSel.objs()), sel: JSON.stringify(window.__a3dBimSel.get()), facts: JSON.stringify(f), path: s.now + s.plain }; });
  const pix = async () => (await page.screenshot({ clip: { x: 300, y: 210, width: 1200, height: 640 } })).toString('base64');
  await page.waitForTimeout(5000); const p0 = await pix(); const a = await st(), same = await O(() => { const o = window.__a3dBimSel.objs(); window.__OB = o; return o.length; });
  const c = await all(440); ck(c.length === 2 && c.every((x) => x.pic > 5000), 'the other option read and pictured: ' + J(c));
  ck(p0 === await pix(), 'the drawing is the same, pixel for pixel'); await O(() => window.__a3dTestPaint()); await page.waitForTimeout(300); ck(p0 === await pix(), 'and drawn again'); const b = await st(); ck(/Podium/.test(a.sel), 'the selection: ' + a.sel.slice(0, 80)); for (const k of Object.keys(a)) ck(a[k] === b[k], 'the same after as before: ' + k); ck(await O(() => window.__OB === window.__a3dBimSel.objs()), 'the same objects, not copies (' + same + ')');
  await O(() => window.__a3dUndo()); ck(/Tower/.test(await ids()) && (await list()) === 'Option A*,Option B', 'the undo steps are the ones there were');
  const m = await O(() => { const t = []; for (let i = 0; i < 3; i++) { window.__a3dOptions.all(440, 320); t.push(window.__a3dOptions.ms()); } return t; }); ck(m[2] < 60, 'nothing changed: ' + m.join(', ') + ' ms');
} else if (part === 'building') {
  await design(); await O(() => window.__a3dMakeBuilding(['Podium', 'Tower'])); await made(9); await O(() => window.__a3dOptions.make('empty')); ck((await now()).walls === 0, 'an empty option has no building');
  await O(() => window.__a3dOptions.open('main')); ck((await now()).walls === 36 && (await now()).gba === 4400, 'A opens with its building: ' + J(await now())); await O(() => window.__a3dOptions.open('Option B')); const c = await all(440); ck(c[0].f.gfa === 4020 && c[0].pic > 5000 && c[1].f.gfa === 0 && c[1].pic === 0, 'the building read without opening it: ' + J(c));
  await O(() => window.__a3dOptions.open('main')); await O(() => window.__a3dOptions.make('copy')); await O(() => window.__a3dPath.back('')); await O(() => { const o = window.__a3dBimSel.objs().find((x) => x.id === 'Tower'); o.mesh.v.forEach((p) => { if (p[1] > 20) p[1] = 35.5; }); delete o.mesh.fe; window.__a3dTestSetObjs(window.__a3dBimSel.objs().slice()); }); await O(() => window.__a3dPath.make(['Podium', 'Tower'])); await made(11); ck((await now()).walls === 44, 'a taller building in C'); await O(() => window.__a3dOptions.open('main')); ck((await now()).walls === 36 && (await now()).st === 'same', 'A still has its own: ' + J(await now()));
  await page.evaluate(() => { document.querySelector('#a3d-path [data-pa="building"]').click(); }); await page.locator('#a3d-pacard button', { hasText: 'Open it in BIM' }).click(); await page.waitForTimeout(6000); await O(() => window.__a3dOptions.open('Option C')); ck((await now()).walls === 44, 'with BIM open: C opens with its 44 walls ' + J(await now()));
} else if (part === 'phone') {
  await design(); await O(() => window.__a3dPath.draw()); await page.click('#a3d-path [data-pa="all"]'); await page.locator('#a3d-pacard .a3d-opi', { hasText: 'design options' }).click(); await shot('menu'); await page.locator('#a3d-pacard .a3d-opi', { hasText: 'a copy of this one' }).click(); ck(await until(() => window.__a3dOptions.list().length === 2), 'New option from the phone'); await slab();
  await O(() => window.__a3dPath.draw()); await page.click('#a3d-path [data-pa="all"]'); await page.locator('#a3d-pacard .a3d-opi', { hasText: 'design options' }).click(); await page.locator('#a3d-pacard .a3d-opi', { hasText: 'Compare options' }).click(); await until(() => document.querySelectorAll('#a3d-opcmp image').length === 2);
  const r = await O(() => { const L = [...document.querySelectorAll('#a3d-opcmp .a3d-opc')].map((x) => x.getBoundingClientRect()), q = document.querySelector('.a3d-opin'); return { under: L[1].top >= L[0].bottom, wide: q.scrollWidth - q.clientWidth, right: L[0].right <= innerWidth, small: [...document.querySelectorAll('#a3d-opcmp button')].filter((b) => b.offsetHeight < 40).length }; }); ck(r.under && r.wide <= 0 && r.right && !r.small, 'the cards one under another: ' + J(r)); await shot('compare');
} else {
  await design(true); await O(() => window.__a3dMakeBuilding(['M40'])); await made(40); for (let i = 0; i < 3; i++) await O(() => window.__a3dOptions.make('copy')); await O(() => window.__a3dZnSet('far', 9));
  const c = await all(440), ms = await O(() => window.__a3dOptions.ms()); ck(c.length === 4 && c.every((x) => x.pic > 3000 && x.f.gfa === c[0].f.gfa) && ms < 5000, '4 options of 40 storeys: numbers and pictures in ' + ms + ' ms'); const t0 = Date.now(); await O(() => window.__a3dOptions.open('main')); ck(Date.now() - t0 < 5000, 'one opened in ' + (Date.now() - t0) + ' ms');
}
ck(!errs.length, 'no page errors ' + errs.join(' | '));
console.log(pass + ' passed, ' + fail + ' failed'); await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
