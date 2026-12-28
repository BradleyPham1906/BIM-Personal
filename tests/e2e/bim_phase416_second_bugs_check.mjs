// V416: the faults the old browser checks found, on the page. node tests/e2e/bim_phase416_second_bugs_check.mjs [build.html]
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const H = fs.readFileSync(process.argv[2] || new URL('../../canvas_v10.html', import.meta.url));
const srv = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(q.url === '/blank' ? '<p>blank' : H); }).listen(0);
await new Promise((f) => srv.once('listening', f));
const U = 'http://127.0.0.1:' + srv.address().port, b = await chromium.launch(), errs = [];
let n = 0, bad = 0; const ck = (ok, what) => { n++; if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + what); };
async function page(w, h, before) {
  const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage();
  p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.dismiss());
  if (before) { await p.goto(U + '/blank'); await p.evaluate(before); }
  await p.goto(U + '/'); await p.waitForFunction(() => window.__a3dRunCmd);
  return p;
}
const enter = async (p) => { await p.evaluate(() => window.__a3dEnter()); await p.waitForTimeout(1200); };

console.log('\n-- an older project');
let p = await page(1440, 900, () => localStorage.setItem('acad3dV1', JSON.stringify({ objs: [{ id: 's1', t: 'sketch', pts: [[0, 0], [5, 0]], closed: false }],
  levels: [{ id: 'lvl-0', name: 'Ground', elev: 0, height: 3.5, buildingId: 'bldg-0' }], activeLevel: 'lvl-0', buildings: [{ id: 'bldg-0', name: 'B1' }],
  titleBlock: { project: 'Legacy Tower', client: '', drawnBy: '', checkedBy: '' } })));
await p.waitForTimeout(1200); await enter(p);
const st = await p.evaluate(() => { const s = window.__a3dState(); return { n: s.objs.length, lv: [...document.querySelectorAll('#a3d-stlevel option')].map((o) => o.textContent), un: localStorage.getItem('acad3dV1Unread'), ix: window.__a3dTitleBlockGet().project }; });
ck(st.n === 1 && st.lv.includes('Ground'), 'its drawing and its levels are read (' + st.lv + ')');
ck(/Legacy Tower/.test(st.ix) && st.un === null, 'and its name; nothing had to be set aside');

console.log('\n-- the full screen, its bottom bar');
const fullScreen = () => { localStorage.setItem('a3dScreen', '{"mode":"full"}'); localStorage.setItem('a3dUserInterface', '{"tabs":true}'); };
for (const w of [1366, 1440, 1600, 1920]) {
  const q = await page(w, 900, fullScreen); await enter(q);
  const r = await q.evaluate(() => { const g = document.getElementById('a3d-navgrp').getBoundingClientRect(), s = document.getElementById('a3d-snapgrp').getBoundingClientRect(); return [Math.round(s.left), Math.round(g.right), document.body.classList.contains('a3d-cs'), g.width > 0]; });
  ck(!r[2] && r[3] && r[0] >= 0 && r[1] <= w, w + ' wide: Pan, Orbit, 2D and the style are on the screen (' + r + ')');
  if (w === 1440) p = q; else await q.context().close();
}

console.log('\n-- the full screen, its menus and its names');
await p.evaluate(() => window.__a3dSetDockPin('bim:roof', true)); await p.waitForTimeout(300);
const pin = await p.evaluate(() => { const e = document.querySelector('#a3d-ribbon .a3d-rib-pinned'); return e && [e.innerText.replace(/\s+/g, ' '), Math.round(e.getBoundingClientRect().right)]; });
ck(pin && /Roof/.test(pin[0]) && /Pinned/i.test(pin[0]), 'a pinned tool stands in the ribbon (' + pin + ')');
await p.evaluate(() => window.__a3dRunAct('bim:uipanels')); await p.waitForTimeout(200);
const m = await p.evaluate(() => { const e = document.getElementById('a3d-uimenu').getBoundingClientRect(); return [e.left, e.top, e.right, e.bottom, e.height].map(Math.round); });
ck(m[4] > 40 && m[0] >= 0 && m[1] >= 0 && m[2] <= 1440 && m[3] <= 900, 'User Interface opens inside the window (' + m + ')');
await p.evaluate(() => window.__a3dRunAct('bim:uipanels'));
const found = (q) => p.evaluate((t) => window.__a3dCommandSearch(t, 5).map((r) => r.name), q);
const F = {}; for (const q of ['export pdf', 'delete', 'revisions', 'civil 3d', 'rectnag', 'donut']) F[q] = await found(q);
ck(F['export pdf'][0] === 'EXPORTPDF' && F.delete.includes('ERASE') && F.revisions.slice(0, 3).includes('HISTORY') && F['civil 3d'].slice(0, 3).includes('LANDXMLIN') && F.rectnag[0] === 'RECTANG', 'the search leads to our own commands ' + JSON.stringify(F));
ck(F.donut.filter((x) => x === 'DONUT').length === 1, 'DONUT once');
await p.evaluate(() => window.__a3dLayoutNew()); await p.waitForTimeout(1500);
const on = () => p.evaluate(() => [document.querySelector('#a3d-laytabs .on'), document.querySelector('#a3d-pagetabs .on'), document.getElementById('a3d-view')].map((e) => e ? e.textContent : ''));
let a = await on(); ck(a[0] !== 'Model' && a[1] === 'Sheets' && !/Level|3D/.test(a[2]), 'a sheet open: the tabs and the name over the drawing say so (' + a + ')');
await p.evaluate(() => document.querySelector('#a3d-pagetabs [data-pt="model"]').click()); await p.waitForTimeout(900);
a = await on(); ck(a[0] === 'Model' && a[1] === 'Model' && /Level|3D/.test(a[2]), 'Model leads back to the model (' + a + ')');

await b.close(); srv.close();
ck(!errs.length, 'no page errors (' + errs.slice(0, 3) + ')');
console.log(`\n${n - bad}/${n} passed\nRESULT: ${bad ? 'FAIL' : 'PASS'}`); process.exit(bad ? 1 : 0);
