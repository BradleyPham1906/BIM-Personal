/* bim_phase366_analyze_check.mjs -- V366's browser check (docs/work-orders/v366/SPEC.md C-17): a podium and tower analyzed as
   masses with the button in Analyze; made a building, a board's number says it is out of date; analyzed again from Properties,
   the same sun; a wall moved in BIM, out of date again; colours by usage and by solar; one Undo; a phone's width; the time 40
   storeys take; Ladybug's own radiation on the cells.
     node tests/e2e/bim_phase366_analyze_check.mjs [desktop|phone|time|ladybug] [shots-dir]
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
await page.waitForFunction(() => window.__acad3dV366 && window.__a3dMakeBuilding, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__V = {
  box: (id, x, z, w, d, y, h, usage) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], col: '#9fb7d6', usage, mesh: { v: [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d], [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] } }),
  gba: () => { const s = window.__a3dUsageSummary(null); return { t: Math.round(s.total.GBA * 100) / 100, by: Object.fromEntries(s.rows.map((r) => [r.usage, Math.round(r.GBA * 100) / 100])), units: s.rows.map((r) => r.values.units).filter((x) => x != null)[0] }; } }; });
const J = JSON.stringify;
const until = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 20000, polling: 100 }).then(() => true, () => false);
await page.evaluate(() => { for (const [k, v] of [['lat', '40'], ['lon', '-75'], ['tz', '-5'], ['date', '2026-03-21'], ['time', '12:00']]) window.__a3dSetSun(k, v); });
const rec = () => page.evaluate(() => { const s = window.__a3dDesign.rec('solar'), h = window.__a3dDesign.rec('sun'); return s && { roof: s.r.roofArea, kwh: s.r.roofKwh, facade: s.r.facadeArea, why: s.why, six: h && h.r.sixPlus, by: s.r.by }; });
const board = () => page.evaluate(() => { const r = window.__a3dDesign.live('solar.roofkwh'); return { st: r.st, v: r.v }; });
const masses = () => page.evaluate(() => { window.__a3dTestSetObjs([window.__V.box('Podium', 0, 0, 40, 30, 0, 4.5, 'use-ret'), window.__V.box('Tower', 5, 5, 20, 20, 4.5, 24.8, 'use-res')]); });

if (part === 'time') {
  const r = await page.evaluate(async () => {
    window.__a3dTestSetObjs([window.__V.box('M40', 0, 0, 24, 24, 0, 124, 'use-res')]);
    const run = async () => { const t = performance.now(), x = await window.__a3dDesign.run(); return { ms: Math.round(performance.now() - t), solar: x.solar && x.solar.ms, kwh: window.__a3dDesign.rec('solar').r.roofKwh, facade: window.__a3dDesign.rec('solar').r.facadeArea, error: x.error }; };
    const a = await run(); await window.__a3dMakeBuilding(['M40']); const b = await run(), w = window.__a3dDesign.wind(); return { a, b, wind: w.error || '' }; });
  ck(!r.b.error && r.b.solar < 1000, '40 storeys: solar in ' + r.b.solar + ' ms, the whole study in ' + r.b.ms + ' ms (as a mass ' + r.a.ms + ' ms)');
  ck(Math.abs(r.a.kwh / r.b.kwh - 1) < 0.001 && Math.abs(r.b.facade - 11904) < 1, 'the same sun as the mass: ' + J([r.a, r.b]));
  ck(/too slim/.test(r.wind), 'its wind is refused with the reason: ' + r.wind);
} else if (part === 'ladybug') {
  await masses(); await page.evaluate(() => window.__a3dMakeBuilding(['Podium', 'Tower']));
  const g = await page.evaluate(() => { const t = performance.now(), G = window.__a3dLbStudyGeo(null); return { ms: Math.round(performance.now() - t), faces: G.faces, tris: G.tris, solids: G.solids }; });
  ck(g.solids === 2 && g.faces > 3000, 'the study\'s points: ' + J(g));
  const epw = execFileSync('python3', ['-c', 'import ladybug_fixture as F,sys;sys.stdout.write(F.epw_text(2020))'], { cwd: path.join(root, 'tests/fixtures'), maxBuffer: 1 << 26 }).toString('base64');
  await page.evaluate((a) => window.__a3dLbOpenB64('fx.epw', a), epw);
  for (const [k, box] of [['rad', [100, 100, 20, 20, 0, 30]], ['rad', null], ['sun', null]]) {
    const r = await page.evaluate(async ([k, box]) => { if (box) window.__a3dBimSel.objs().push(window.__V.box('Small', ...box, 'use-res')); const n = window.__a3dLbStudyGeo(box ? ['Small'] : ['bld:0']).faces, t = performance.now();
      const r = await window.__a3dLbStudy(k, { ids: box ? ['Small'] : ['bld:0'] }); await new Promise((q) => setTimeout(q, 400)); const s = window.__a3dLbData()[k].r;
      return { n, ms: Math.round(performance.now() - t - 400), error: r.error || r.err, solids: s.solids, drawn: window.__a3dLbStudyDrawn(), kb: Math.round(JSON.stringify(s).length / 1024) }; }, [k, box]);
    ck(!r.error && r.ms < 60000 && r.drawn && r.drawn.faces > 100 && r.drawn.faces > 0.7 * r.drawn.polys, 'Ladybug ' + k + ' on ' + r.n + ' points: ' + r.ms + ' ms, ' + J(r));
  }
  if (shots) await page.screenshot({ path: path.join(shots, 'v366-ladybug.png') });
} else {
  await masses();
  if (part === 'desktop') {
    await page.click('.a3d-railbtn[data-tab="analyze"]'); await page.waitForTimeout(500);
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-anzact="design:run"]')][0]; if (b && !b.disabled && b.offsetWidth) { window.__hit = 1; b.click(); } else window.__a3dDesign.run(); });
    ck(await page.evaluate(() => window.__hit === 1), 'Analyze has the Analyze design button');
  } else await page.evaluate(() => window.__a3dDesign.run());
  ck(await until(() => window.__a3dDesign.rec('solar')), 'the masses analyzed');
  const a = await rec(), ab = await board();
  ck(Math.abs(a.facade - 2614) < 1 && Math.abs(a.roof - 1200) < 12 && ab.st === 'ok' && ab.v === a.kwh, 'the masses: ' + J(a) + ', the board ' + J(ab));
  await page.evaluate(() => window.__a3dMakeBuilding(['Podium', 'Tower']));
  await until(() => window.__a3dBuilding.state().objs > 0 && (window.__a3dBldUse.levels() || []).length === 9, null, 40000);
  const st = await board(); ck(st.st === 'stale' && st.v === a.kwh, 'made a building: the board says the number is out of date (' + J(st) + ')');
  if (part === 'desktop') { await page.evaluate(() => window.__a3dAnalyzeRefresh(true)); if (shots) await page.screenshot({ path: path.join(shots, 'v366-analyze.png') }); await page.click('.a3d-railbtn[data-tab="analyze"]'); await page.waitForTimeout(300); }
  // Properties, Building: the button
  await page.evaluate(() => window.__a3dBimSel.select([window.__a3dBimSel.objs().filter((o) => o.bim && o.bim.building)[0].id]));
  await page.waitForSelector('[data-propusageact="analyzedesign"]', { state: 'attached', timeout: 8000 });
  if (part === 'phone') { await page.getByText('Props', { exact: true }).first().click(); await page.waitForTimeout(500); }
  const btn = page.locator('[data-propusageact="analyzedesign"]').first();
  await btn.scrollIntoViewIfNeeded().catch(() => {}); const vis = await btn.isVisible();
  if (vis) await btn.click(); else await page.evaluate(() => document.querySelector('[data-propusageact="analyzedesign"]').click());
  ck(vis, 'the Analyze design button is in reach in Properties');
  ck(await until(() => { const r = window.__a3dDesign.rec('solar'); return r && !r.why; }), 'the building analyzed from there');
  const b = await rec();
  ck(b.by === 'bodies' && Math.abs(b.kwh / a.kwh - 1) < 0.001 && b.facade === a.facade && b.six === a.six, 'the same sun as its masses: ' + J(b));
  await page.waitForTimeout(500);
  const w = await page.evaluate(() => { const g = document.querySelector('[data-propusageact="analyzedesign"]'), p = g && g.closest('.a3d-pgbody'); return p ? { wide: p.scrollWidth - p.clientWidth, txt: p.textContent } : { wide: -1, txt: '' }; });
  ck(w.wide >= 0 && w.wide <= 1 && /Sun on roofs.*MWh a year/.test(w.txt), 'Properties says the result, nothing cut off sideways (' + (w.txt.match(/Sun on roofs.{0,170}/) || [''])[0] + ')');
  if (shots) await page.screenshot({ path: path.join(shots, 'v366-' + part + '.png') });
  if (part === 'desktop') {
    const c = await page.evaluate(() => { const O = window.__a3dBimSel.objs().filter((o) => o.bim && o.bim.building), W = O.filter((o) => o.bim.type === 'wall'), n = {}; W.forEach((o) => { const v = window.__a3dDesign.lens(o, { by: 'usage' }); n[v ? v.name : '-'] = (n[v ? v.name : '-'] || 0) + 1; });
      return { n, solar: window.__a3dDesign.lens(W[0], { by: 'prop', prop: 'Solar on roof (kWh/m2 a year)' }), old: window.__a3dBimSel.objs().filter((o) => o.solar).length }; });
    ck(Object.keys(c.n).length === 2 && !c.n['-'] && c.solar && c.old === 0, 'the walls take their level\'s usage, and the building\'s solar (' + J(c) + ')');
    // a wall moved in BIM
    await page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon [data-ribview]')].filter((b) => b.textContent.trim() === 'Building')[0].click());
    await until(() => { const f = document.querySelector('.a3d-bca-frame'); return f && f.contentWindow && f.contentWindow.ccAddons && window.__a3dBimSel.read(); }, null, 45000);
    const mv = await page.evaluate(async () => {
      const w = document.querySelector('.a3d-bca-frame').contentWindow, W = await w.eval("import('./assets/apps/bimcraft/0.13/model-walls.js')");
      const api = w.ccAddons.loader.makeApi({ onDeactivate() {}, log() {}, storage: { get() { return null; }, set() {}, remove() {} }, t: (k) => k }, { id: 'check', manifest: { name: 'Check', permissions: [] } });
      const lv = window.__a3dBldUse.levels()[0].guid; let n = 0;
      await api.model.write('move', (q) => { const st = q.byGuid(lv), L = W.readWalls(q, st); const e = L.filter((k) => Math.abs(k.a[0] - k.b[0]) < 1 && k.a[0] > 39000)[0]; n = L.length; W.updateWall(q, e.guid, { a: [e.a[0] + 1000, e.a[1]], b: [e.b[0] + 1000, e.b[1]] }); return null; });
      return n; });
    ck(mv > 0, 'a wall moved in BIM');
    await page.waitForTimeout(500);
    await page.click('#a3d-pagetabs [data-pt="model"]');
    await until(() => Math.abs((window.__a3dBldUse.levels()[0] || {}).gross - 1230) < 0.5, null, 30000);
    const m = await board(); ck(m.st === 'stale', 'a wall moved 1 m in BIM: the board says out of date (' + J(m) + ')');
    await page.evaluate(() => window.__a3dDesign.run()); const d = await rec();
    ck(!d.why && Math.abs(d.roof - 1230) < 12 && d.by === 'bodies', 'run again: ' + J(d));
    await page.waitForTimeout(1200); await page.reload(); await page.waitForFunction(() => window.__acad3dV366, null, { timeout: 60000 });
    await page.evaluate(() => window.__a3dEnter()); await page.waitForTimeout(1500);
    const e = await rec(); ck(e && !e.why && e.kwh === d.kwh, 'opened again: the result is kept and up to date (' + J(e) + ')');
  } else {
    await page.evaluate(() => { document.activeElement && document.activeElement.blur(); }); await page.keyboard.press('Control+z'); await page.waitForTimeout(500);
    const u = await page.evaluate(() => ({ objs: window.__a3dBuilding.state().objs, made: window.__a3dBimSel.objs().filter((o) => o.made).length }));
    ck(u.objs === 0 && u.made === 0, 'one Undo takes the building and its roofs back (' + J(u) + ')');
  }
}
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(part + ': ' + pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
