/* bim_phase370_site_check.mjs -- V370's browser check (docs/work-orders/v370/SPEC.md).
     node tests/e2e/bim_phase370_site_check.mjs [desktop|phone|faults] [shots-dir]
   faults (C-10): a primitive's lengths in the project's unit; Generate massing with its building made: one building, one undo; a storey
   changed or a building drawn on is replaced only when asked; masses with no usage counted beside those with one.
   desktop, phone (C-14): an address to a lot and its limits in the three places, from made-up replies in the services' own fields, so no
   network is needed; no owner's name in the project; a place with no service, a server that fails, no internet; one Undo.
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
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
const page = await browser.newPage(part === 'phone' ? { locale: 'en-GB', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { locale: 'en-GB', viewport: { width: 1600, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV368 && window.__a3dPath, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__V = {
  box: (id, x, z, w, d, y, h, usage) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], col: '#9fb7d6', usage, mesh: { v: [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d], [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] } }),
  gba: () => { const s = window.__a3dUsageSummary(null); return { t: Math.round(s.total.GBA * 100) / 100, by: Object.fromEntries(s.rows.map((r) => [r.usage, Math.round(r.GBA * 100) / 100])), units: s.rows.map((r) => r.values.units).filter((x) => x != null)[0] }; } }; });
const J = JSON.stringify;
const until = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 20000, polling: 100 }).then(() => true, () => false);
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, 'v370-' + part + '-' + n + '.png') }); };
const press = async (k, label) => { await page.evaluate(() => window.__a3dPath.draw()); await page.click('#a3d-path [data-pa="' + k + '"]'); const t = await page.locator('#a3d-pacard').innerText(); await page.locator('#a3d-pacard button', { hasText: label }).first().click(); return t; };
// the services, answered here: lots as rectangles in metres around the place asked for, with an owner nobody has
const PLACE = { phl: [39.952, -75.161], nyc: [40.748, -73.985], nl: [52.37, 4.895], none: [-33.87, 151.2] };
let place = 'phl', mode = 'ok', asked = [], zone = 'CMX-5';
const rect = (x, z, w, d) => { const [la, lo] = PLACE[place], kx = 111320 * Math.cos(la * Math.PI / 180), ky = 111132; return [[[x, z], [x + w, z], [x + w, z + d], [x, z + d], [x, z]].map(([a, b]) => [lo + a / kx, la - b / ky])]; };
const feat = (g, p) => ({ type: 'Feature', properties: p, geometry: { type: 'Polygon', coordinates: g } });
const OWN = { owner1: 'NOBODY AT ALL', OwnerName: 'NOBODY AT ALL', market_value: 1 };
const lotsOf = { phl: () => [feat(rect(-10, -15, 30, 40), { parcelid: 1, address: '1 MADE UP ST', gross_area: 12917, ...OWN }), feat(rect(20, -15, 25, 40), { parcelid: 2, address: '3 MADE UP ST', gross_area: 10764, ...OWN })],
  nyc: () => [feat(rect(12, -15, 30, 40), { BBL: 5, Address: '5 MADE UP AV', LotArea: 11840, ZoneDist1: 'C5-3', ResidFAR: 10, CommFAR: 15, ...OWN })], nl: () => [feat(rect(-5, -5, 12, 20), { identificatie_lokaal_id: '114', kadastrale_grootte_waarde: 240 })], none: () => [] };
await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => { const u = r.request().url(); const js = (o) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(o) });
  if (mode === 'offline') return r.abort('internetdisconnected');
  if (/nominatim/.test(u)) return js(/nowhere/.test(u) ? [] : [{ lat: String(PLACE[place][0]), lon: String(PLACE[place][1]), display_name: 'A made up address, ' + place }]);
  if (/services\d?\.arcgis|pdok/.test(u)) { asked.push(u); if (mode === '503') return r.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': '*' }, body: '' });
    return js({ type: 'FeatureCollection', features: /Zoning_Base/.test(u) ? [feat(rect(-300, -300, 600, 600), { long_code: zone, zoninggroup: 'Commercial' })] : lotsOf[place]() }); }
  return r.abort(); });
const lot = { id: 'lot', t: 'property', name: 'Lot', layer: '0', pos: [0, 0, 0], y: 0, start: [-10, -10], legs: [{ az: 90, d: 60 }, { az: 180, d: 50 }, { az: 270, d: 60 }, { az: 0, d: 50 }], setbacks: [] };
await page.evaluate(([lot, FA]) => { for (const [k, v] of [['lat', '40'], ['lon', '-75'], ['tz', '-5']]) window.__a3dSetSun(k, v); window.__a3dTestSetObjs([lot]); if (FA) { window.__a3dZnSet('far', 3); window.__a3dZnSet('maxH', 25); } }, [lot, part === 'faults']);
const facts = () => page.evaluate(() => { const f = window.__a3dPresent.facts(), r = (x) => (x == null ? null : Math.round(x)); return { gba: r(f.gba), gfa: r(f.gfa), rest: r(f.rest), units: f.units, storeys: f.storeys, height: f.height }; });
const gen = () => page.evaluate(() => { window.__gen = 'on'; Promise.resolve(window.__a3dMass.gen()).then((r) => { window.__gen = r ? r.length : 0; }, (e) => { window.__gen = String(e); }); });
const genDone = async () => { await until(() => window.__gen !== 'on', null, 60000); return page.evaluate(() => window.__gen); };
const ask = async () => ((await until(() => document.querySelector('#a3d-filedlg'), null, 8000)) ? page.locator('#a3d-filedlg').innerText() : '');
const answer = (k) => page.click('#a3d-filedlg [data-a3dfd="' + k + '"]');
const state = () => page.evaluate(() => { const o = window.__a3dBimSel.objs(); return { massing: o.filter((x) => x.massing).length, made: o.filter((x) => x.made).length, bld: window.__a3dBuilding.state().bytes > 0 }; });
if (part === 'faults') {
  // a primitive's lengths
  await press('mass', 'Another shape'); await until(() => document.querySelector('.a3d-dlg'));
  const dlg = await page.evaluate(() => [document.querySelector('.a3d-dlg').innerText.replace(/\s+/g, ' '), [...document.querySelectorAll('.a3d-dlg input')].map((i) => i.value)]); await shot('box');
  await page.fill('.a3d-dlg [data-a3dp="Length"]', '20'); await page.click('.a3d-dlg [data-a3dlg="ok"]'); await page.waitForTimeout(500);
  const box = await page.evaluate(() => { const o = window.__a3dBimSel.objs().find((x) => x.t === 'box'); return o && window.__a3dUsageMeasure(o.id); });
  ck(/Length \(m\)/.test(dlg[0]) && dlg[1].join() === '10,10,10' && Math.abs(box.height - 10) < 1e-6 && Math.abs(box.footprint - 200) < 1e-6, 'the Box dialog says metres and 20 by 10 by 10 is drawn so (' + J([dlg, box.height, box.footprint]) + ')');
  await page.evaluate(() => window.__a3dRunCmd('undo')); await page.waitForTimeout(300);
  // no usage beside a usage
  await page.evaluate((lot) => { const V = window.__V; window.__a3dTestSetObjs([V.box('Homes', 0, 0, 20, 20, 0, 9, 'use-res'), V.box('Blank', 25, 0, 10, 10, 0, 12), lot]); }, lot); await page.waitForTimeout(500);
  const f5 = await facts(), u = await page.evaluate(() => window.__a3dUsageSummary(null).total);
  ck(f5.gba === Math.round(u.GBA) + 400 && f5.gfa === Math.round(u.GFA) + 400 && f5.rest === 400 && f5.height === 12, 'a mass with no usage counts beside one with it (' + J([f5, Math.round(u.GFA)]) + ')');
  await page.evaluate(() => { window.__a3dPath.draw(); }); const card = await page.evaluate(() => { let c = document.getElementById('a3d-pacard'); if (!c) { document.querySelector('#a3d-path [data-pa="nums"]').click(); c = document.getElementById('a3d-pacard'); } return c.innerText.replace(/\s+/g, ' '); }); await shot('nums');
  ck(/400 m² of the GFA has no usage yet/.test(card), 'and the card says so (' + card + ')');
  await page.evaluate((lot) => window.__a3dTestSetObjs([lot]), lot); await page.keyboard.press('Escape');
  // generated, made, generated again
  await gen(); const n = await genDone(), f0 = await facts();
  ck(n > 0 && f0.gfa === 9000, 'Generate massing fills 9000 m2 of GFA (V371) (' + J([n, f0]) + ')');
  await gen(); await genDone(); ck((await facts()).gfa === 9000 && !(await page.$('#a3d-filedlg')), 'again with nothing changed: no question, 9000 m2');
  await press('building', 'Make building'); await until(() => window.__a3dBuilding.state().bytes > 0 && window.__a3dBimSel.objs().some((o) => o.made), null, 60000);
  const f1 = await facts(), s1 = await state(); ck(f1.gfa === 9000 && s1.made === n, 'made into a building: 9000 m2 (' + J([f1, s1]) + ')');
  await page.evaluate(() => window.__a3dZnSet('far', 2)); await gen(); const n2 = await genDone(), f2 = await facts(), s2 = await state(); await shot('again');
  ck(f2.gfa === 6000 && s2.massing === n2 && s2.made === n2, 'generated again at FAR 2: one building of 6000 m2, not two (' + J([n2, f2, s2]) + ')');
  await page.evaluate(() => window.__a3dRunCmd('undo')); await page.waitForTimeout(800); const f3 = await facts(), s3 = await state();
  ck(f3.gfa === 9000 && s3.made === n && s3.massing === n, 'one Undo brings the last building and storeys back (' + J([f3, s3]) + ')');
  // a building drawn on: a stand-in for a change made in BIM
  await page.evaluate(async () => { const t = window.__a3dBuildingText(); await window.__a3dBuilding.commit(t.replace('END-ISO-10303-21;', '/* changed */\nEND-ISO-10303-21;'), 'Building'); });
  await gen(); const d = await ask(); await answer('cancel'); await genDone(); const s4 = await state();
  ck(/The building has work of its own/.test(d) && s4.made === n && (await facts()).gfa === 9000, 'a building drawn on is asked about, and Cancel leaves all as it was (' + J(s4) + ')');
  // a storey changed
  await page.evaluate((lot) => { window.__a3dTestSetObjs([lot]); window.__a3dZnSet('far', 3); }, lot);
  await gen(); let a = await ask(); ck(/There is a building already/.test(a), 'beside a building not made from generated storeys: asked first (' + a.replace(/\s+/g, ' ') + ')'); await answer('yes'); await genDone();
  await page.evaluate(() => { const o = window.__a3dBimSel.objs().filter((x) => x.massing)[0]; o.usage = 'use-ret'; o.name = 'Shops'; });
  const f4 = await facts(); await gen(); a = await ask(); await shot('ask'); await answer('cancel'); await genDone();
  ck(/One of the generated masses has been changed/.test(a) && (await page.evaluate(() => window.__a3dBimSel.objs().some((o) => o.name === 'Shops'))), 'a changed storey is asked about, and Cancel keeps it (' + a.replace(/\s+/g, ' ') + ')');
  await gen(); await ask(); await answer('yes'); await genDone();
  ck(!(await page.evaluate(() => window.__a3dBimSel.objs().some((o) => o.name === 'Shops'))), 'Replace it replaces it');
}
if (part !== 'faults') {
  const tap = (sel) => (part === 'phone' ? page.tap(sel) : page.click(sel)); const card = () => page.evaluate(() => { const c = document.getElementById('a3d-lots'); return c ? c.innerText.replace(/\s+/g, ' ') : ''; });
  const st = () => page.evaluate(() => window.__a3dLots.state()); const settled = () => until(() => !['', 'busy'].includes(window.__a3dLots.state().st), null, 15000);
  const site = () => page.evaluate(() => { const o = window.__a3dBimSel.objs().filter((x) => x.t === 'property'); return { lots: o.length, src: o[0] && o[0].dataSource, f: (() => { const f = window.__a3dPresent.facts(); return { site: f.site && Math.round(f.site * 10) / 10, farMax: f.farMax, heightMax: f.heightMax }; })() }; });
  const step = async () => { await page.evaluate(() => window.__a3dPath.draw()); await tap('#a3d-path [data-pa="' + (part === 'phone' ? 'all' : 'site') + '"]'); await until(() => document.querySelector('#a3d-pacard form[data-pbaddr] input')); };
  const find = async (q) => { await page.waitForTimeout(1050); await step(); await page.fill('#a3d-pacard form[data-pbaddr] input', q); await tap('#a3d-pacard form[data-pbaddr] button'); };
  await page.evaluate(() => { window.__a3dTestSetObjs([]); });
  // Philadelphia
  await step(); await shot('site'); await tap('#a3d-path [data-pa="' + (part === 'phone' ? 'all' : 'site') + '"]');
  await find('1 made up street'); await settled(); let c = await card(), s = await st(); await page.waitForTimeout(600); await shot('phl');
  ck(s.st === 'lots' && s.sel === 0 && s.d === 0 && /1 MADE UP ST/.test(c) && /district CMX-5/.test(c) && /before overlays: district CMX-5, FAR 12, coverage 100 %/.test(c) && !/Not published here/.test(c), 'Philadelphia: the lot is offered with its district, not the group (' + c + ')');
  ck(!asked.some((u) => /owner|outFields=\*/i.test(u)), 'owners are never asked for (' + (asked[0] || '').replace(/.*outFields=/, '') + ')');
  ck((await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)) && (await page.evaluate(() => { const r = document.getElementById('a3d-lots').getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 && r.bottom <= window.innerHeight; })), 'the card fits the screen');
  // the lot beside it, pressed on the plan: the first of a grid of points that chooses it
  const at = await page.evaluate(() => { const r = window.__a3dCanvasRect(), hits = [];
    for (let y = 10; y < r.height; y += 12) for (let x = 10; x < r.width; x += 12) { const e = document.elementFromPoint(r.left + x, r.top + y); if (!e || e.tagName !== 'CANVAS') continue; window.__a3dLots.press(x, y); if (window.__a3dLots.state().sel === 1) hits.push([r.left + x, r.top + y]); window.__a3dLots.pickLot(0); }
    return hits[Math.floor(hits.length / 2)]; });
  const back = (await st()).sel; if (at) { if (part === 'phone') await page.touchscreen.tap(at[0], at[1]); else await page.mouse.click(at[0], at[1]); } await page.waitForTimeout(300);
  ck(back === 0 && (await st()).sel === 1 && /3 MADE UP ST/.test(await card()), 'another lot is chosen by pressing it on the plan (' + J([at, await st()]) + ')');
  await page.selectOption('[data-slt-pick]', '0'); ck((await st()).sel === 0, 'the list chooses a lot too'); await tap('[data-slt="use"]'); await page.waitForTimeout(500); let v = await site(); c = await card(); await shot('used');
  ck(v.lots === 1 && Math.abs(v.f.site - 1200) < 12 && v.src.props.address === '1 MADE UP ST' && Object.keys(v.src.props).length === 3, 'Use this lot draws it, 1200 m2 (' + J(v) + ')');
  const say = async () => page.evaluate(() => { window.__a3dPath.draw(); const b = document.querySelector('#a3d-path [data-pa="site"]') || document.querySelector('#a3d-path [data-pa="all"]'); return b.title + b.getAttribute('aria-label'); });
  if (part === 'phone') { await page.waitForTimeout(1500); const t = await page.evaluate(() => document.querySelector('#a3d-path [data-pa="all"]').innerText.replace(/\s+/g, ' ')); ck(/Mass 1\/5/.test(t), 'the step chip moves on by itself (' + t + ')'); }
  else ck(/setSite: done/.test(await say()) && !/No zoning limits yet/.test(await say()), 'the step is done, with the limits (V375) (' + (await say()) + ')');
  // a district the city's guide does not list: its limits are typed (V375)
  await tap('[data-slt="close"]'); await page.evaluate(() => window.__a3dRunCmd('undo')); await page.waitForTimeout(300); zone = 'ZZ-1'; await find('1 made up street'); await settled(); c = await card(); ck(/district ZZ-1/.test(c) && /Not published here: floor area ratio and height limit/.test(c), 'a district not in the guide: what is missing is named (' + c.slice(0, 160) + ')'); await tap('[data-slt="use"]'); await page.waitForTimeout(400); zone = 'CMX-5';
  await page.fill('[data-sltf="far"]', '99'); await tap('[data-slt="save"]'); ck(/Check the floor area ratio/.test(await card()), 'a ratio out of range is refused');
  await page.fill('[data-sltf="far"]', '5'); await page.fill('[data-sltf="maxH"]', '40'); await tap('[data-slt="save"]'); await page.waitForTimeout(400); v = await site();
  ck(v.f.farMax === 5 && v.f.heightMax === 40 && !(await card()), 'the missing limits typed in are kept (' + J(v.f) + ')');
  ck(!/NOBODY AT ALL|market_value/.test(await page.evaluate(() => JSON.stringify(window.__a3dBimSel.objs()))), 'no owner in the project');
  await page.evaluate(() => window.__a3dRunCmd('undo')); await page.waitForTimeout(200); await page.evaluate(() => window.__a3dRunCmd('undo')); await page.waitForTimeout(300); v = await site(); ck(v.lots === 0 && !v.f.farMax, 'Undo takes the limits typed, then the lot and its district (' + J(v) + ')');
  // New York: the point is in the street; a lot there already is asked about
  place = 'nyc'; await find('5 made up avenue'); await settled(); c = await card(); s = await st(); ck(s.sel === 0 && Math.abs(s.d - 12) < 0.2 && /12 m outside/.test(c) && /district C5-3, FAR 10/.test(c) && /1,201 m² as drawn. Its record says 1,100 m²/.test(c), 'New York: the nearest lot, its ratio for homes, and the record of its area where that differs (' + c + ')');
  await tap('[data-slt="use"]'); await page.waitForTimeout(400); v = await site(); ck(v.f.farMax === 10 && v.lots === 1, 'its ratio is filled in (' + J(v) + ')'); await tap('[data-slt="close"]');
  place = 'nl'; await find('made up straat'); const a = await ask(); await answer('cancel'); ck(/has a lot already/.test(a) && (await site()).lots === 1, 'with a lot there: asked first, Cancel changes nothing');
  await find('made up straat'); await ask(); await answer('yes'); await settled(); c = await card(); ck(/Lot 114/.test(c) && /CC BY 4.0/.test(c), 'the Netherlands: the lot, credited (' + c + ')');
  await tap('[data-slt="use"]'); await page.waitForTimeout(400); v = await site(); ck(v.lots === 1 && Math.abs(v.f.site - 240) < 2.4 && !v.f.farMax, 'the old lot and its limits are replaced (' + J(v.f) + ')'); await tap('[data-slt="close"]');
  await page.evaluate(() => window.__a3dTestSetObjs([])); place = 'nyc'; await find('5 made up avenue'); await settled(); await tap('[data-slt="use"]'); await tap('[data-slt="close"]'); await page.evaluate(() => window.__a3dTestSetObjs([]));
  place = 'nl'; await find('made up straat'); await settled(); await tap('[data-slt="use"]'); await page.waitForTimeout(400); v = await site(); ck(!v.f.farMax, 'a lot deleted leaves no limits to the next one'); await tap('[data-slt="close"]');
  // no service, a failing server, nothing found, no internet
  await page.evaluate(() => window.__a3dTestSetObjs([])); place = 'none'; await find('elsewhere'); await settled(); c = await card(); ck(/No lots here yet/.test(c) && /Draw the lot[\s\S]*Type its bearings/.test(c), 'a place with no service says so and keeps the other ways'); await tap('[data-slt="close"]');
  place = 'phl'; mode = '503'; await find('1 made up street'); await settled(); c = await card(); await shot('err'); ck(/services\.arcgis\.com answered HTTP 503/.test(c) && /Try again/.test(c), 'a server that fails is named (' + c + ')'); mode = 'ok'; await tap('[data-slt="again"]'); await until(() => window.__a3dLots.state().st === 'lots'); ck((await st()).st === 'lots', 'Try again works'); await tap('[data-slt="close"]');
  await find('nowhere'); await settled(); ck(/Nothing was found for nowhere/.test(await card()), 'an address not found says so'); await tap('[data-slt="close"]');
  mode = 'offline'; await find('1 made up street'); await settled(); c = await card(); ck(/It needs the internet/.test(c), 'no internet says so (' + c + ')'); await tap('[data-slt="property"]'); await page.waitForTimeout(300); ck(await page.evaluate(() => /property/i.test((document.querySelector('.a3d-dlg') || {}).innerText || '')), 'and the property line can be drawn by hand');
}
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
