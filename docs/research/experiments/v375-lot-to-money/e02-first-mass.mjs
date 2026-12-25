/* V375 e02: eight real Philadelphia lots (lots.json, one a district) in the shipped build. What the app fills in today, the mass it
   draws, and the same with the district's limits from the City's February 2026 guide typed in; then Fill.
     node docs/research/experiments/v375-lot-to-money/e02-first-mass.mjs */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { execFile } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../../..'), ft = 0.3048;
const lots = JSON.parse(fs.readFileSync(path.join(here, 'lots.json')));
const T = { 'RSA-5': { maxH: 38 * ft, cover: 75, rear: 9 * ft }, 'RM-1': { maxH: 38 * ft, cover: 75, rear: 9 * ft }, 'CMX-2': { maxH: 38 * ft, cover: 75, rear: 9 * ft }, 'CMX-2.5': { maxH: 55 * ft, cover: 75, rear: 9 * ft },
  'CMX-3': { far: 5, cover: 75 }, 'RM-4': { far: 3.5, cover: 75 }, 'CMX-4': { far: 5, cover: 100 }, ICMX: { far: 5, maxH: 60 * ft, cover: 100, side: 8 * ft, rear: 8 * ft } };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port;
const curl = (u) => new Promise((ok) => execFile('curl', ['-s', '-m', '40', u], { maxBuffer: 5e7 }, (e, o) => ok(e ? null : o)));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function one([code, at]) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); let out = '';
  await page.route(/^https:/, async (r) => { const u = r.request().url(); if (!/services\.arcgis\.com/.test(u)) return r.abort(); const b = await curl(u); return b ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: b }) : r.abort(); });
  try {
    await page.goto(base + '/canvas_v10.html'); await page.waitForFunction(() => window.__a3dLots && window.__a3dMn, null, { timeout: 60000 });
    const r = await page.evaluate(async ([at, t]) => {
      const wait = async (f, ms) => { const e = Date.now() + ms; while (Date.now() < e) { if (f()) return true; await new Promise((k) => setTimeout(k, 100)); } return false; };
      window.__a3dEnter(); window.__a3dTiles.site(at[0], at[1]); window.__a3dLots.from(null); await wait(() => !['', 'busy'].includes(window.__a3dLots.state().st), 40000);
      const st = window.__a3dLots.state(); if (st.st !== 'lots') return { st }; window.__a3dLots.act('use'); window.__a3dLots.act('close');
      const z0 = window.__a3dZn(), f = () => window.__a3dPresent.facts(), sum = () => { const F = f(), m = window.__a3dMn.list()[0]; return { gfa: Math.round(F.gfa || 0), n: m && m.n, foot: m && Math.round(m.gba / m.n), units: F.units }; };
      const out = { st, filled: { district: z0.district, far: z0.far, maxH: z0.maxH, cover: z0.cover }, lot: Math.round(f().site) };
      let id = window.__a3dMn.add(); out.today = id ? sum() : null; if (id) await window.__a3dMn.fill(id); out.todayFill = id ? sum() : null;
      window.__a3dTestSetObjs(window.__a3dBimSel.objs().filter((o) => o.t === 'property')); for (const k in t) window.__a3dZnSet(k, t[k]);
      const C = window.__a3dZnCalc(); out.calc = C.error || { achievable: Math.round(C.achievable), governs: C.governs };
      id = window.__a3dMn.add(); out.typed = id ? sum() : null; if (id) await window.__a3dMn.fill(id); out.typedFill = id ? sum() : null; return out; }, [at, T[code]]);
    out = code + ' ' + JSON.stringify(r);
  } catch (e) { out = code + ' FAILED ' + String(e).slice(0, 200); }
  await page.close(); console.log(out);
}
const Q = lots.slice(); await Promise.all([1, 2, 3].map(async () => { while (Q.length) await one(Q.shift()); }));
await browser.close(); srv.close();
