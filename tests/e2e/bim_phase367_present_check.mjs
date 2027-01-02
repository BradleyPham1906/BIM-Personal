/* bim_phase367_present_check.mjs -- V367's browser check (docs/work-orders/v367/SPEC.md C-15): one press on Present design makes six
   DA sheets from a podium and tower on a 3000 m2 lot, none empty; their numbers and pictures as masses and as a building; a wall
   moved in BIM changes them; what is missing, and its buttons; the shadow day; the PDF's pictures; Undo; a phone's width; 40
   storeys timed.
     node tests/e2e/bim_phase367_present_check.mjs [desktop|building|phone|time] [shots-dir]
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
await page.waitForFunction(() => window.__acad3dV367 && window.__a3dPresent, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dSetUnits('m');   // V399: the sheets are written in the project's unit; bim_phase399_assistant_steps_check.mjs has them in feet
  window.__V = {
  box: (id, x, z, w, d, y, h, usage) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], col: '#9fb7d6', usage, mesh: { v: [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d], [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] } }),
  gba: () => { const s = window.__a3dUsageSummary(null); return { t: Math.round(s.total.GBA * 100) / 100, by: Object.fromEntries(s.rows.map((r) => [r.usage, Math.round(r.GBA * 100) / 100])), units: s.rows.map((r) => r.values.units).filter((x) => x != null)[0] }; } }; });
const J = JSON.stringify;
const until = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 20000, polling: 100 }).then(() => true, () => false);
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, 'v367-' + part + '-' + n + '.png') }); };
await page.evaluate(() => { for (const [k, v] of [['lat', '40'], ['lon', '-75'], ['tz', '-5'], ['date', '2026-03-21'], ['time', '12:00']]) window.__a3dSetSun(k, v); });
const lot = `{ id: 'lot', t: 'property', name: 'Lot', layer: '0', pos: [0, 0, 0], y: 0, start: [-10, -10], legs: [{ az: 90, d: 60 }, { az: 180, d: 50 }, { az: 270, d: 60 }, { az: 0, d: 50 }], setbacks: [] }`;
const design = (tall) => page.evaluate(([lot, tall]) => {
  const V = window.__V, L = (0, eval)('(' + lot + ')');
  window.__a3dTestSetObjs(tall ? [V.box('M40', 0, 0, 24, 24, 0, 124, 'use-res'), L] : [V.box('Podium', 0, 0, 40, 30, 0, 4.5, 'use-ret'), V.box('Tower', 5, 5, 20, 20, 4.5, 24.8, 'use-res'),
    Object.assign(V.box('Next', 60, 0, 15, 20, 0, 12), { context: { kind: 'building' }, usage: undefined }), L]);
  window.__a3dZnSet('far', 4); window.__a3dZnSet('maxH', 25); window.__a3dZnSet('cover', 70);
}, [lot, tall]);
// the report's DA sheets: what each shows, and the figures with nothing in them
const read = (n) => page.evaluate((n) => { const R = window.__a3dPresent.rpt(), out = {}; if (!R) return null;
  R.boards.filter((b) => /^DA/.test(R.entries[b])).forEach((b) => { const d = document.createElement('div'); d.innerHTML = window.__a3dPresent.html(b, n);
    out[R.entries[b]] = { figs: d.querySelectorAll('.a3d-clb-fig:not(.t)').length, none: d.querySelectorAll('.a3d-clb-ecard').length, pics: [...d.querySelectorAll('image')].map((i) => i.getAttribute('href').length), txt: d.textContent.replace(/\s+/g, ' ') }; });
  return out; }, !!n);
const sum = (r) => J(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, [v.figs, v.none, v.pics.length]])));
const step = (d) => page.evaluate((d) => { const b = document.querySelector('[data-ssact="' + d + '"]'); b.click(); }, d);

if (part === 'time') {
  await design(true); await page.evaluate(() => window.__a3dMakeBuilding(['M40'])); await until(() => (window.__a3dBldUse.levels() || []).length === 40, null, 40000);
  const t = await page.evaluate(async () => { const a = performance.now(), r = await window.__a3dPresent.run(); return { ms: Math.round(performance.now() - a), r, shown: !!document.querySelector('.a3d-ssboard .a3d-clb-fig') }; });
  ck(!t.r.error && t.shown && t.ms < 10000, '40 storeys: analyzed, drawn and shown in ' + t.ms + ' ms');
  const u = await page.evaluate(async () => { document.querySelector('[data-ssact="end"]').click(); const a = performance.now(), n = window.__a3dPresent.pics().drawn; await window.__a3dPresent.run(); return { ms: Math.round(performance.now() - a), again: window.__a3dPresent.pics().drawn - n }; });
  ck(u.ms < 1500 && u.again === 0, 'pressed again with nothing changed: ' + u.ms + ' ms, ' + u.again + ' pictures drawn again');
} else {
  await design();
  if (part === 'building') { await page.evaluate(() => window.__a3dMakeBuilding(['Podium', 'Tower'])); await until(() => (window.__a3dBldUse.levels() || []).length === 9, null, 40000); }
  if (part === 'desktop') {
    await page.evaluate(() => { const t = [...document.querySelectorAll('.a3d-railbtn')].filter((b) => /present/i.test(b.getAttribute('data-tab') + b.textContent))[0]; if (t) t.click(); }); await page.waitForTimeout(400);
    await page.locator('.a3d-prp .a3d-ptmore').click(); const b = page.locator('#a3d-ltmenu [data-ltm="design"]').first(), v = await b.isVisible(); ck(v, 'Presentation has the Present design button');
    if (v) await b.click(); else await page.evaluate(() => window.__a3dPresent.run());
  } else if (part === 'building') {
    await page.evaluate(() => window.__a3dBimSel.select([window.__a3dBimSel.objs().filter((o) => o.bim && o.bim.building)[0].id]));
    await page.waitForSelector('[data-propusageact="presentdesign"]', { state: 'attached', timeout: 8000 });
    await page.evaluate(() => document.querySelector('[data-propusageact="presentdesign"]').click());
  } else await page.evaluate(() => { window.__a3dPresent.run(); });
  ck(await until(() => document.querySelector('.a3d-ssboard .a3d-clb-fig'), null, 60000), 'one press: the slide show is open');
  const nar = part === 'phone', a = await read(nar), D2 = a['DA-02'].txt;
  ck(Object.keys(a).length === 6 && Object.values(a).every((s) => s.figs > s.none), 'six DA sheets, none empty: [figures, with no data, pictures] ' + sum(a));
  ck(/4,020/.test(D2) && /1\.34/.test(D2) && /Homes ?30/.test(D2) && /40 ?%/.test(D2) && /4,400/.test(D2) && /Limit 25 m ?Over the limit/.test(D2), 'DA-02: 4020 m2 of 4400 built, FAR 1.34, 30 homes, 40 %, the height over its limit (' + D2.slice(0, 420) + ')');
  ck(a['DA-03'].pics.length === 4 && a['DA-05'].pics.length === 4 && a['DA-06'].pics.length === 2 && Object.values(a).every((s) => s.pics.every((n) => n > 3000)), 'every picture is drawn');
  const live = await page.evaluate(() => Object.fromEntries(['gfa', 'gba', 'units', 'height', 'storeys', 'far', 'cover', 'levels'].map((k) => { const r = window.__a3dPresent.live(k); return [k, r.v === null ? r.why : Math.round(r.v * 100) / 100]; })));
  ck(live.gfa === 4020 && live.gba === 4400 && live.units === 30 && Math.abs(live.height - 29.3) < 0.31 && live.storeys === 9 && live.far === 1.34 && live.cover === 40, 'a board\'s live numbers: ' + J(live));
  for (let i = 1; i <= 6; i++) { await page.waitForTimeout(350); await shot('DA-0' + i); if (i < 6) await step('next'); }
  const wide = await page.evaluate(() => { const b = document.querySelector('.a3d-ssboard'); return b.scrollWidth - b.clientWidth; }); ck(wide <= 1, 'nothing runs off sideways (' + wide + ')');
  await step('end'); await page.waitForTimeout(500);
  const N = await page.evaluate(() => window.__a3dPresent.needs()); ck(N.some((n) => n.say === 'Get climate and risk' && n.sheets.join() === 'DA-01' && n.act === 'climget'), 'what is missing: ' + J(N));
  if (part === 'desktop') {
    await page.locator('.a3d-prp [data-pt="setup"]').last().click(); await shot('panel'); ck(await page.locator('[data-prpact="get:climget"]').first().isVisible(), 'its button is in Presentation');
    // the shadow day
    const p0 = await page.evaluate(() => window.__a3dPresent.fig('mdl.shadow').body);
    await page.evaluate(() => { const i = document.querySelector('[data-prdstudy="date"]'); i.value = '2026-06-21'; i.dispatchEvent(new Event('change', { bubbles: true })); });
    const p1 = await page.evaluate(() => { const f = window.__a3dPresent.fig('mdl.shadow'); return { t: f.title, b: f.body, s: window.__a3dPresent.rpt().study }; });
    ck(p1.b !== p0 && p1.s.date === '2026-06-21' && /Jun/.test(p1.t), 'the shadow day changed: ' + p1.t);
    await page.evaluate(() => window.__a3dPresent.study('2', '23:00')); ck(/The sun is down/.test(await page.evaluate(() => window.__a3dPresent.fig('mdl.shadow').body)), 'a time after sunset says the sun is down');
    // the PDF's pictures are the ones on the screen
    const pdf = await page.evaluate(() => new Promise((q) => { const o = window.open; let h = ''; window.open = () => ({ document: { write: (s) => { h += s; }, close: () => {} } }); window.__a3dPresent.pdf(); setTimeout(() => { window.open = o; const p = (window.__a3dPresent.fig('mdl.elev').body.match(/href="[^"]+"/g) || []); q({ n: (h.match(/<image /g) || []).length, same: p.length === 4 && p.every((x) => h.includes(x)) }); }, 1500); }));
    ck(pdf.n >= 9 && pdf.same, 'the PDF has the same pictures (' + J(pdf) + ')');
    // a sheet the user arranged is left alone; an empty one is filled
    const fl = await page.evaluate(() => { const P = window.__a3dPresent, R = P.rpt(), b = (e) => P.board(R.boards.filter((x) => R.entries[x] === e)[0]); b('DA-06').figs.length = 1; b('DA-04').figs = b('DA-04').figs.filter((f) => f.f !== 'mdl.areas'); const n = P.fill(true); return { n, six: b('DA-06').figs.map((f) => f.f), four: b('DA-04').figs.map((f) => f.f) }; });
    ck(fl.n === 1 && fl.six.includes('mdl.street') && !fl.four.includes('mdl.areas'), 'Fill the empty sheets: ' + J(fl));
  }
  if (part === 'building') {
    const e0 = await page.evaluate(() => window.__a3dPresent.fig('mdl.elev').body);
    await page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon [data-ribview]')].filter((b) => b.textContent.trim() === 'Building')[0].click());
    await until(() => { const f = document.querySelector('.a3d-bca-frame'); return f && f.contentWindow && f.contentWindow.ccAddons && window.__a3dBimSel.read(); }, null, 45000);
    const mv = await page.evaluate(async () => {
      const w = document.querySelector('.a3d-bca-frame').contentWindow, W = await w.eval("import('./assets/apps/bimcraft/0.17/model-walls.js')");
      const api = w.ccAddons.loader.makeApi({ onDeactivate() {}, log() {}, storage: { get() { return null; }, set() {}, remove() {} }, t: (k) => k }, { id: 'check', manifest: { name: 'Check', permissions: [] } });
      const lv = window.__a3dBldUse.levels()[0].guid; let n = 0;
      await api.model.write('move', (q) => { const st = q.byGuid(lv), L = W.readWalls(q, st); const e = L.filter((k) => Math.abs(k.a[0] - k.b[0]) < 1 && k.a[0] > 39000)[0]; n = L.length; W.updateWall(q, e.guid, { a: [e.a[0] + 1000, e.a[1]], b: [e.b[0] + 1000, e.b[1]] }); return null; });
      return n; });
    ck(mv > 0, 'a wall moved in BIM');
    await page.waitForTimeout(500); await page.evaluate(() => document.querySelector('#a3d-pagetabs [data-pt="model"]').click());
    await until(() => Math.abs((window.__a3dBldUse.levels()[0] || {}).gross - 1230) < 0.5, null, 30000);
    const m = await read(), e1 = await page.evaluate(() => window.__a3dPresent.fig('mdl.elev').body);
    ck(/4,049|4,048/.test(m['DA-02'].txt) && /4,430/.test(m['DA-02'].txt) && e1 !== e0, 'the sheets follow: ' + (m['DA-02'].txt.match(/Gross floor area[^A-Z]{0,40}/) || [''])[0]);
  }
  if (part === 'phone') {
    await page.evaluate(() => { document.activeElement && document.activeElement.blur(); }); await page.keyboard.press('Control+z'); await page.waitForTimeout(400);
    ck(await page.evaluate(() => !window.__a3dPresent.rpt() && window.__a3dBimSel.objs().length === 4), 'one Undo takes the report away');
  }
}
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(part + ': ' + pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
