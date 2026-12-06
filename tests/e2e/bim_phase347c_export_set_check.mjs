/* bim_phase347c_export_set_check.mjs -- V347c's browser check: one export set (io/export-set.js). With work in Detail,
   Markup and Takeoff, the set is one zip of PDF, DWG, DXF, IFC, BCF and XLSX files, each written by the app that owns it:
   our plan by the app, the steel's IFC by Detail, the marked-up sheet and its BCF by Markup, the estimate by Takeoff.
   What cannot be written says why, in the dialog and in the zip's README.txt.
     node tests/e2e/bim_phase347c_export_set_check.mjs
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
const errs = [], away = [];
const watch = (page) => {
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  page.on('request', (q) => { const u = q.url(); if (!u.startsWith(base) && !/^(data|blob|about):/.test(u)) away.push(u.slice(0, 120)); });
};
const boot = async (page) => {
  await page.goto(base + '/canvas_v10.html');
  await page.waitForFunction(() => window.__acad3dV347c && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V347c check, Chromium ' + browser.version());
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage(); watch(page);
await boot(page);
await page.evaluate(() => {
  const box = (x0, y0, z0, x1, y1, z1) => ({ v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] });
  const I = 0.0254, W8 = { shape: 'ibeam', d: 8 * I, bf: 8 * I, tf: 0.435 * I, tw: 0.285 * I };
  const el = (id, name, mesh, bim) => ({ id, t: 'solid', name, col: '#8a8f96', pos: [0, 0, 0], mesh, bim });
  window.__a3dTestSetObjs([
    el('c1', 'Column_1', box(-0.1, 0, -0.1, 0.1, 4, 0.1), { type: 'column', width: 0.2, depth: 0.2, height: 4, baseY: 0, center: [0, 0], rotation: 0, section: W8, typeId: 'ct-w8x31', typeCat: 'column' }),
    el('c2', 'Column_2', box(5.9, 0, -0.1, 6.1, 4, 0.1), { type: 'column', width: 0.2, depth: 0.2, height: 4, baseY: 0, center: [6, 0], rotation: 0, section: W8 }),
    el('b1', 'Beam_1', box(0, 3.7, -0.075, 6, 4, 0.075), { type: 'beam', p1: [0, 0], p2: [6, 0], topY: 4, baseY: 3.7, depth: 0.3, width: 0.15, section: { shape: 'ibeam', d: 0.3, bf: 0.15, tw: 0.007, tf: 0.01 } }),
  ]);
});
await page.waitForTimeout(300);
const tab = async (id, st) => { await page.click('#a3d-ribbon [data-ribtab="' + id + '"]'); if (st) await page.waitForFunction((s) => window[s].state().ready, st, { timeout: 90000 }); };
const idle = () => page.waitForFunction(() => { const b = window.__a3dCraftDocs.state().busy; return !Object.keys(b).some((k) => b[k]); }, null, { timeout: 30000 });
const rows = () => page.evaluate(() => window.__a3dExportSet.rows());

// 0. before any sister app has work: only the app's own files can be written; the others say why
const r0 = await rows();
const off0 = Object.fromEntries(r0.map((r) => [r.id, r.off]));
ck(off0['pdf-plan'] === '' && off0['dxf-plan'] === '' && off0['dwg-plan'] === '' && /no work in this project/.test(off0['xlsx-takeoff']) && /no building/.test(off0['ifc-building']) && /no solids/.test(off0['step-solids']),
  'at first, our plan can be written; Takeoff, the building and our solids say why not (' + JSON.stringify(off0) + ')');

// 1. work in Detail (our members), Markup (our plan as a sheet) and Takeoff (our quantities), each tab then left
await tab('detail', '__a3dDetailCraft'); await page.waitForFunction(() => window.__a3dDetailCraft.state().sent, null, { timeout: 30000 });
await tab('arch'); await page.waitForTimeout(300); await idle();
await tab('markup', '__a3dMarkupCraft'); await page.waitForFunction(() => window.__a3dMarkupCraft.state().sent, null, { timeout: 30000 }).catch(() => {});
await page.waitForFunction(() => { const f = document.querySelector('.a3d-mca iframe'); return f && f.contentWindow.markupcraft && f.contentWindow.markupcraft.files.length; }, null, { timeout: 30000 }).catch(() => {});
await tab('arch'); await page.waitForTimeout(300); await idle();
await tab('takeoff', '__a3dTakeoffCraft'); await page.waitForFunction(() => window.__a3dTakeoffCraft.state().sent, null, { timeout: 30000 }).catch(() => {});
await tab('arch'); await page.waitForTimeout(300); await idle();
const r1 = Object.fromEntries((await rows()).map((r) => [r.id, r.off]));
ck(r1['ifc-steel'] === '' && r1['pdf-markup'] === '' && r1['bcf-markup'] === '' && r1['xlsx-takeoff'] === '' && /no work/.test(r1['dwg-cad']),
  'with their work kept, Detail, Markup and Takeoff can write theirs; CAD, with none, says so (' + JSON.stringify(r1) + ')');

// 2. the dialog lists every file, the ones that cannot be written greyed with why
await page.evaluate(() => window.__a3dExportSet.ask());
const dl = await page.evaluate(() => [...document.querySelectorAll('#a3d-xset [data-xset]')].map((x) => [x.getAttribute('data-xset'), x.checked, x.disabled]));
ck(dl.length === 11 && dl.find((x) => x[0] === 'xlsx-takeoff')[1] && dl.find((x) => x[0] === 'step-solids')[2], 'the dialog lists the 11 files, ticked when they can be written, greyed when not');
await page.click('#a3d-xset [data-xsetk="cancel"]');

// 3. the set: every file that can be written, each by its app, in one zip
const ids = Object.keys(r1).filter((k) => r1[k] === '');
const t0 = Date.now();
const out = await page.evaluate((ids) => window.__a3dExportSet.make(ids).then((x) => ({ name: x.name, size: x.size, done: x.done, left: x.left, zip: Array.from(x.zip) })), ids);
const secs = Math.round((Date.now() - t0) / 1000);
const zpath = path.join(process.env.TMPDIR || '/tmp', 'v347c-set.zip');
fs.writeFileSync(zpath, Buffer.from(out.zip));
const by = Object.fromEntries(out.done.map((d) => [d.path.split('/')[0] + ':' + d.by, d.path]));
console.log('  made in ' + secs + ' s: ' + out.done.map((d) => d.path + ' (' + d.by + ')').join(', ') + (out.left.length ? '; left: ' + JSON.stringify(out.left.filter((l) => l.why !== 'not chosen')) : ''));
ck(by['PDF:app'] && by['DXF:app'] && by['DWG:app'] && by['IFC:detail'] && by['PDF:markup'] && by['XLSX:takeoff'] && out.left.some((l) => l.fmt === 'BCF' && /no issues/.test(l.why)),
  'the zip holds our plan as PDF, DXF and DWG, Detail\'s IFC, Markup\'s sheet and Takeoff\'s XLSX; no BCF, as its review list has no issues (' + Object.keys(by).join(', ') + ')');
const { execFileSync } = await import('node:child_process');
const py = execFileSync('python3', ['-c', `import zipfile,sys
z=zipfile.ZipFile(sys.argv[1]); bad=z.testzip(); n=z.namelist(); d={k:z.read(k) for k in n}
ok=[bad is None, n[0]=='README.txt']
for k,v in d.items():
  e=k.rsplit('.',1)[-1].lower()
  if e=='pdf': ok.append(v[:5]==b'%PDF-')
  if e=='dwg': ok.append(v[:4]==b'AC10')
  if e=='ifc': ok.append(b'ISO-10303-21' in v[:200])
  if e in ('xlsx','bcf','bcfzip'): ok.append(v[:2]==b'PK')
  if e=='dxf': ok.append(b'SECTION' in v[:400])
print(all(ok), len(n), ' '.join(n))`, zpath]).toString().trim();
ck(py.startsWith('True'), 'Python\'s zipfile reads the zip, every CRC right, and each file is what its name says (' + py + ')');
const readme = await page.evaluate((z) => { const u = new Uint8Array(z); const v = new DataView(u.buffer); const n = v.getUint16(26, true), s = v.getUint32(18, true); return new TextDecoder().decode(u.subarray(30 + n, 30 + n + s)); }, out.zip);
ck(/by Takeoff \(TakeoffCraft\)/.test(readme) && /Not in this set:/.test(readme) && /STEP {2}Our solids: no solids/.test(readme), 'the README says who wrote each file and why the rest are not there');
ck(await page.evaluate(() => document.getElementById('a3d-shell').getAttribute('data-tab')) !== 'takeoffcraft' && !(await page.evaluate(() => document.body.classList.contains('a3d-tcamode'))),
  'the tab that was on screen is shown again after the set');

// 4. EXPORTSET in the ribbon (Manage > Export) opens the dialog
await page.evaluate(() => { const b = document.querySelector('#a3d-ribbon [data-ribtab="a3dmanage"]'); if (b) b.click(); });
await page.waitForTimeout(200);
await page.evaluate(() => { const b = document.querySelector('#a3d-ribbon [data-ribact="m:exportset"]'); if (b) b.click(); else { const d = document.querySelector('#a3d-ribbon [data-ribdrop]'); if (d) d.click(); } });
await page.waitForTimeout(200);
if (!(await page.$('#a3d-xset'))) await page.evaluate(() => { const b = document.querySelector('[data-ribact="m:exportset"]'); if (b) b.click(); });
ck(!!(await page.$('#a3d-xset')), 'Export set, in the ribbon\'s Export panel, opens the dialog');

ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' of ' + (pass + fail));
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
