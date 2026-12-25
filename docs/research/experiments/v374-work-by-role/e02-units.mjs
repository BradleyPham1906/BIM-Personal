/* e02-units.mjs -- V374: what unit each app shows, by the browser key every sister app reads ("cc-units"), and which hear a change while open.
     node docs/research/experiments/v374-work-by-role/e02-units.mjs > e02-result.txt */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright'), root = path.resolve(import.meta.dirname, '../../../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const b = await chromium.launch(), APPS = ['bimcraft', 'civilcraft', 'cadcraft', 'partcraft', 'takeoffcraft', 'markupcraft', 'modelcraft', 'detailcraft'], w = (n) => new Promise((r) => setTimeout(r, n));
/* every control or read-out that names a unit, with what it shows */
const seen = () => { const out = []; document.querySelectorAll('select').forEach((s) => { const n = (s.name || s.id || [...s.attributes].map((a) => a.name).find((a) => /^data-/.test(a)) || ''); if (/unit|len/i.test(n) && !/angle|area|vol|mass|temp|slope/i.test(n)) out.push(n + '=' + s.value); });
  document.querySelectorAll('[data-units],[data-unit],[data-model-units],[data-status-units],[class*="unit"]').forEach((e) => { const t = (e.value || e.textContent || '').trim().replace(/\s+/g, ' '); if (e.tagName !== 'SELECT' && t && t.length < 24) out.push((e.className || e.tagName).toString().slice(0, 20) + ':' + t); }); return [...new Set(out)].slice(0, 7); };
async function run(app) {
  const out = [];
  for (const u of [null, 'm', 'ft-in']) {
    const c = await b.newContext({ viewport: { width: 1500, height: 950 } }); await c.addInitScript((x) => { if (x && !sessionStorage.t) { sessionStorage.t = 1; localStorage.setItem('cc-units', JSON.stringify({ v: 1, on: {}, star: { length: x } })); } }, u);
    const p = await c.newPage(); await p.goto('http://127.0.0.1:' + srv.address().port + '/canvas_v10.html'); await w(1500);
    if (await p.locator('[data-st="new"]').count()) { await p.locator('[data-st="new"]').first().click(); await w(900); }
    await p.evaluate((t) => document.querySelector('#a3d-rail .a3d-railbtn[data-tab="' + t + '"]').click(), app); let f; for (let i = 0; i < 100 && !(f = p.frames().find((x) => x.url().includes(app + '-app'))); i++) await w(100); await w(5000);
    const now = f ? await f.evaluate(seen).catch((e) => String(e)) : 'no page'; let after = '';
    if (u === 'm' && f) { await p.evaluate(() => localStorage.setItem('cc-units', JSON.stringify({ v: 1, on: {}, star: { length: 'ft-in' } }))); await w(700); after = '   changed to ft-in while open: ' + JSON.stringify(await f.evaluate(seen).catch((e) => String(e))); }
    out.push('  ' + String(u || 'not set').padEnd(8) + JSON.stringify(now) + after); await c.close();
  }
  return app + '\n' + out.join('\n');
}
for (let i = 0; i < APPS.length; i += 4) (await Promise.all(APPS.slice(i, i + 4).map(run))).forEach((t) => console.log(t)); await b.close(); srv.close();
