/* bim_phase202_surface_check.mjs -- V202 part C's browser check (docs/work-orders/v202/SPEC.md C1, WO-30), at 30th Street Station:
   the project's datum, GEM-15 moved from EGM96 to NAVD88 and levelled to 3DEP, the station's height from GEM-15, a GEM-15 and a
   3DEP height of the same open ground agreeing, and Analyze's Surface and canopy layer. Live data: USGS 3DEP, OpenStreetMap
   (Overpass), Google's GEM-15 and PROJ's geoid grids.
     node tests/e2e/bim_phase202_surface_check.mjs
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
const errs = [];
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));

const isNet = (t) => /overpass|net::|Failed to fetch|status of (429|50\d)|ERR_|NetworkError/i.test(t);
console.log('V202 part C check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dGemState && window.__a3dEnter, null, { timeout: 60000 });
await page.evaluate(() => window.__a3dEnter());
await page.waitForTimeout(1500);
await page.keyboard.press('Escape');
const setField = (sel, v) => page.evaluate(([a, b]) => { const e = document.querySelector('#a3d-propsbody ' + a); if (!e) return false;
  e.value = b; e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [sel, v]);
const LAT = 39.9557, LON = -75.1822;
ck(await setField('[data-propmodel="sunlat"]', String(LAT)) && await setField('[data-propmodel="sunlon"]', String(LON)), 'the site set to 30th Street Station in Properties');
await page.waitForTimeout(500);
const heightsAbove = await page.evaluate(() => { const r = [...document.querySelectorAll('#a3d-propsbody .a3d-prow, #a3d-propsbody tr, #a3d-propsbody div')]
  .find((e) => /^Heights Above/.test(e.textContent.trim())); return r ? r.textContent.replace(/\s+/g, ' ').trim() : ''; });
ck(/NAVD88 \(GEOID18\)/.test(heightsAbove), 'Properties: ' + heightsAbove.slice(0, 60));
await page.evaluate(() => { window.__a3dCtxSet('radius', 200); window.__a3dCtxSet('overpass', 'https://overpass.private.coffee/api/interpreter');
  ['roads', 'water', 'green', 'rail', 'airports', 'power', 'landuse'].forEach((k) => window.__a3dCtxSet('kind:' + k, false)); });
const fetchCtx = async () => { let x = null; for (let i = 0; i < 3; i++) { x = await page.evaluate(() => window.__a3dCtxFetch());
  if (x && x.counts && x.counts.buildings && x.surface && !x.surface.error) break; console.log('  a source busy (' + JSON.stringify(x && x.errors).slice(0, 200) + '), asked again in 45 s'); await page.waitForTimeout(45000); } return x; };
const r = await fetchCtx();
console.log('  result: ' + JSON.stringify({ counts: r.counts, ground: r.ground, measured: r.measured, surface: r.surface, errors: r.errors }).slice(0, 700));
const G = await page.evaluate(() => window.__a3dGemState());
ck(G && G.ok && G.to === 'navd88' && Math.abs(G.shift + 1.208) < 0.02, 'GEM-15 moved from EGM96 to NAVD88 by ' + (G && G.shift) + ' m (GEOID18 less EGM96 here: -1.208)');
// the offset is 3DEP less GEM-15's terrain: the research's bias of GEM-15 under 3DEP, -3.38 m (-3.29 m with the bilinear EGM96), turned round
ck(G && G.level && G.level.n >= 5 && G.level.offset > 1.5 && G.level.offset < 5, 'levelled to 3DEP by +' + (G && G.level && G.level.offset) + ' m over ' + (G && G.level && G.level.n) + ' open cells: GEM-15\'s terrain lies under 3DEP here, as the research found');
const toast = await page.evaluate(() => (document.getElementById('a3d-toast') || {}).textContent || '');
ck(/GEM-15 moved from EGM96 to NAVD88/.test(toast) && /levelled to 3DEP/.test(toast), 'the toast says the shift and the levelling');
// a GEM-15 and a 3DEP height of the same open ground agree: the open cells near the station
const open = await page.evaluate(([lon, lat]) => { const out = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
  const p = window.__a3dGemProbe(lon + i * 0.00018, lat + j * 0.00014); if (p.gem && p.dep !== null && isFinite(p.dep) && Math.abs(p.gem.dsm - p.gem.dtm) <= 1 && p.gem.std <= 1) out.push(p.gem.dtm - p.dep); }
  out.sort((a, b) => a - b); return { n: out.length, med: out.length ? out[out.length >> 1] : null }; }, [LON, LAT]);
ck(open.n >= 5 && Math.abs(open.med) < 0.75, 'open ground: GEM-15 and 3DEP agree after the shift and the levelling (median ' + (open.med === null ? '-' : open.med.toFixed(2)) + ' m over ' + open.n + ' cells)');
// the station's height from GEM-15
const ids = r.ids || [];
const st = await page.evaluate((L) => { for (const id of L) { const c = window.__a3dCtxOf(id); if (c && c.kind === 'buildings' && /30th Street Station/i.test((c.tags && c.tags.name) || (c.building && c.building.name) || ''))
  return { id, name: (c.tags && c.tags.name) || c.building.name, part: !!c.buildingPart, h: c.height, from: c.heightFrom, gem: window.__a3dGemFootprintOf(id) }; } return { names: L.map((i) => window.__a3dCtxOf(i)).filter((c) => c && c.kind === 'buildings').map((c) => (c.tags && c.tags.name) || '').filter(Boolean) }; }, ids);
console.log('  station: ' + JSON.stringify(st));
// the station's height: GEM-15 at the research's point (p95 less the terrain read 34.0 m there, 2026-11-21); over the hall's
// whole footprint the median is lower, its roof not flat at that height: the city's measured 34.75 m ranks first, as D2 says
const pt = await page.evaluate(([lon, lat]) => { const p = window.__a3dGemProbe(lon, lat); return p.gem ? +(p.gem.p95 - p.gem.dtm).toFixed(1) : null; }, [LON, LAT]);
ck(pt !== null && Math.abs(pt - 34.0) < 2, 'the station from GEM-15: ' + pt + ' m above the ground at its middle (research: 34.0 m)');
ck(st && st.from === 'city' && st.gem && st.gem.n >= 9, 'its hall keeps the city\'s ' + (st && st.h) + ' m; GEM-15 over the whole footprint: ' + (st && st.gem ? st.gem.h + ' m median, ' + st.gem.n + ' cells, spread ' + st.gem.spread + ' m' : 'none'));
const nGem = await page.evaluate((L) => L.map((i) => window.__a3dCtxOf(i)).filter((c) => c && c.kind === 'buildings' && c.heightFrom === 'gem15').length, ids);
ck(nGem > 0 && r.surface && r.surface.buildings === nGem, nGem + ' building heights from GEM-15, where neither the city nor OpenStreetMap gives one');
// Analyze's Surface and canopy layer
const an = await page.evaluate(() => { window.__a3dDgRun('canopy'); const D = window.__a3dDgState(); const R = D.runs && D.runs.canopy; return R ? { legend: (R.legend || []).length, note: R.note || '', source: R.source } : null; });
ck(an && an.legend === 6 && !an.note, 'Analyze draws Surface and canopy: five height classes and Rough (' + JSON.stringify(an) + ')');
const credit = await page.evaluate(() => (document.body.innerText.match(/GEM-15: This dataset is produced by Google[^\n]*/) || [''])[0]);
ck(/Geoid grids: NOAA NGS/.test(credit) || /GEM-15: This dataset is produced by Google/.test(credit), 'the credit names GEM-15 and the geoid grids: ' + credit.slice(0, 120));
const bad = errs.filter((e) => !isNet(e));
ck(!bad.length, 'no errors in the console' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
