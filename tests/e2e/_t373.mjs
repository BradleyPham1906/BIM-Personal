/* V373's browser check (docs/work-orders/v373/SPEC.md part 5), always from an EMPTY project and with no fact set by hand:
     node tests/e2e/bim_phase373_first_press_check.mjs [part ...]
   No part named: every part, each in a browser of its own, three at a time. SHOTS=<folder> keeps screenshots. */
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import zlib from 'node:zlib'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const here = fileURLToPath(import.meta.url), root = path.resolve(path.dirname(here), '..', '..'), shots = process.env.SHOTS || '';
/* the first press: 5 s (6 s with a building to open first); 8 s on GitHub's slower machine, for BimCraft 0.16, which loads more (the owner, 2026-12-27) */
const limit = (s) => (process.env.GITHUB_ACTIONS ? 8 : s);
const PARTS = {}, part = (n, o, f) => { PARTS[n] = { o, f }; };
let fails = 0;
const ok = (c, s, more) => { console.log((c ? '  ok   ' : '  FAIL ') + s + (more !== undefined ? '  [' + (typeof more === 'string' ? more : JSON.stringify(more)) + ']' : '')); if (!c) fails++; };
const w = (n) => new Promise((r) => setTimeout(r, n));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const bim = (page) => page.frames().find((f) => /bimcraft-app/.test(f.url()));
const inBim = (page, fn, a) => { const f = bim(page); return f ? f.evaluate(fn, a).catch(() => null) : null; };
const until = async (fn, ms = 9000) => { const t0 = Date.now(); let r; while (!(r = await fn()) && Date.now() - t0 < ms) await w(60); return r ? Date.now() - t0 : -1; };
const drawing = (page) => inBim(page, () => { const b = document.querySelector('[data-mtool="wall"]'); const c = document.querySelector('[data-close-model]'), v = document.querySelector('[data-plan-wrap]'); return !!b && b.getAttribute('aria-pressed') === 'true' && !!c && !c.disabled && !!v && v.getClientRects().length > 0; });
const project = (page) => page.evaluate(() => ({ building: window.__a3dBuilding.state().bytes || 0, undo: document.querySelector('[data-a3dact="undo"],[data-a3druact="undo"]') ? 1 : 0 }));
const palette = (page) => page.evaluate(() => { const r = document.getElementById('a3d-bimright'); return r && !r.hidden ? r.querySelector('.a3d-bimpal-ttl').textContent : ''; });
const tool = (page, name) => page.locator('.a3d-rib-tool:visible', { hasText: new RegExp('^' + name + '$') }).first();
const watch = (page) => page.evaluate(() => { window.__said = []; new MutationObserver(() => { const t = document.body.innerText; if (/Open an IFC first/.test(t)) window.__said.push('ifc'); }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
const said = async (page) => (await page.evaluate(() => window.__said.length)) + ((await inBim(page, () => [...document.querySelectorAll('dialog[open],[role=dialog],[role=alert],[role=status]')].filter((e) => e.getClientRects().length && /Open an IFC first/.test(e.innerText)).length)) || 0);
const shot = (page, n) => (shots ? page.screenshot({ path: path.join(shots, 'v373-' + n + '.png') }) : null);
async function mass(page) { await page.click('#a3d-path [data-pa="mass"]'); await w(300); await page.locator('#a3d-pacard button', { hasText: 'Draw a mass' }).click(); await w(600); await page.keyboard.press('Escape'); }
async function building(page) {
  await mass(page); await page.click('#a3d-path [data-pa="building"]'); await w(300); await page.locator('#a3d-pacard button', { hasText: 'Make building' }).click();
  await page.waitForFunction(() => window.__a3dBuilding.state().bytes > 0, null, { timeout: 40000 }); await w(800); await page.keyboard.press('Escape');
}
part('wall', {}, async (page) => {
  await watch(page);
  const u0 = await page.evaluate(() => window.__a3dUndoDepth ? window.__a3dUndoDepth() : -1);
  await tool(page, 'Wall').click();
  const t = await until(() => drawing(page), 12000); await shot(page, 'wall');
  ok(t >= 0 && t < limit(5) * 1000, 'Wall in a new project is ready to draw within ' + limit(5) + ' s of one press', t + ' ms');
  ok((await said(page)) === 0, '"Open an IFC first" was never shown');
  ok((await inBim(page, () => document.querySelector('.ws-browser,.bc-left')?.innerText || '')).includes('Level 1'), 'the empty building has its levels');
  await page.keyboard.press('Escape'); await page.evaluate(() => document.querySelector('#a3d-rail .a3d-railbtn[data-tab="browser"]').click()); await w(1500);
  const p = await project(page), u1 = await page.evaluate(() => window.__a3dUndoDepth ? window.__a3dUndoDepth() : -1);
  ok(p.building === 0 && u0 === u1, 'left with nothing drawn, the project is as it was', { ...p, u0, u1 });
  await tool(page, 'Column').click();
  const c = await until(() => inBim(page, () => document.querySelector('[data-mtool="column"]')?.getAttribute('aria-pressed') === 'true'));
  ok(c >= 0, 'a second tool, back in Building, uses the same empty building', c + ' ms');
});
part('early', {}, async (page) => {
  await building(page); await watch(page);
  await tool(page, 'Wall').click();
  const t = await until(() => drawing(page), 12000);
  ok(t >= 0 && t < limit(6) * 1000, 'with a building made, Wall pressed before Building is open waits and draws within ' + limit(6) + ' s', t + ' ms');
  ok((await said(page)) === 0, '"Open an IFC first" was never shown');
  await page.keyboard.press('Escape'); await page.locator('#a3d-ribbon [role=tab]', { hasText: /^Analyze$/ }).first().click(); await w(500);
  await tool(page, 'Structural Analysis').click();
  let q = await until(async () => /Analysis/.test(await palette(page)), 3000); await shot(page, 'analysis');
  ok(q >= 0 && q < 1500, 'Structural Analysis shows its panel', q + ' ms');
  await tool(page, 'Structural Analysis').click(); await w(900);
  ok(/Analysis/.test(await palette(page)), 'pressed again, it stays');
  await page.click('[data-bimpal="close"]'); await tool(page, 'Structural Analysis').click();
  q = await until(async () => /Analysis/.test(await palette(page)), 3000); ok(q >= 0, 'closed and pressed again, it comes back', q + ' ms');
  const d = page.locator('.a3d-rib-tool:visible', { hasText: /^Daylight/ }).first();
  if (await d.count()) { await d.click(); q = await until(async () => /Daylight/.test(await palette(page)), 3000); ok(q >= 0, 'Daylight Analysis shows its panel', q + ' ms'); } else ok(false, 'Daylight Analysis is on the ribbon');
});
/* a file the page hands over: its bytes and name */
/* what was pressed, the file the app offered and what it said, each with its time in ms: told when no file comes */
const trace = (page) => page.evaluate(() => { const T = window.__t373 = [], t0 = performance.now(), at = (s) => T.push(Math.round(performance.now() - t0) + ' ' + s); if (window.__t373on) return; window.__t373on = 1; const say = (s) => window.__t373.push(Math.round(performance.now()) + ' ' + s);
  at('from ' + Math.round(t0)); ['pointerdown', 'click', 'keydown'].forEach((k) => document.addEventListener(k, (e) => say(k + ' ' + (e.key || (e.target.textContent || e.target.id || e.target.tagName).trim().slice(0, 24))), true));
  const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { say('offers ' + this.download + ' ' + this.href.slice(0, 5)); return c.call(this); };
  new PerformanceObserver((l) => l.getEntries().forEach((e) => say('busy ' + Math.round(e.duration)))).observe({ entryTypes: ['longtask'] }); });
const traced = (page) => page.evaluate(() => 'now ' + Math.round(performance.now()) + '; ' + window.__t373.join('; ') + '; says: ' + [...document.querySelectorAll('[class*=toast],[id*=toast]')].map((x) => x.textContent).join(' | ').slice(0, 300)).catch((e) => 'the page did not answer: ' + String(e).slice(0, 100));
const gets = async (page, go) => { await trace(page); let d;
  await page.evaluate((fix) => { const T = window.__cv = {}; if (window.__cvon) return; window.__cvon = 1; if (fix) { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return k === '2d' ? g.call(this, k, Object.assign({ willReadFrequently: true }, o || {})) : g.apply(this, arguments); }; } const wrap = (P, n) => { const f = P[n]; if (typeof f !== 'function') return; P[n] = function () { const t = performance.now(), r = f.apply(this, arguments), d = performance.now() - t, c = this.canvas || this, k = n + (n === 'getContext' ? ':' + arguments[0] : '') + ' ' + c.width + 'x' + c.height, q = window.__cv[k] = window.__cv[k] || [0, 0]; q[0]++; q[1] += d; return r; }; };
    ['toDataURL', 'toBlob', 'getContext'].forEach((n) => wrap(HTMLCanvasElement.prototype, n)); ['drawImage', 'getImageData', 'putImageData', 'fill', 'stroke', 'fillRect', 'fillText', 'measureText', 'clip', 'createPattern'].forEach((n) => wrap(CanvasRenderingContext2D.prototype, n)); ['readPixels', 'finish', 'drawArrays', 'drawElements', 'texImage2D', 'linkProgram', 'getProgramParameter', 'getError'].forEach((n) => { wrap(WebGLRenderingContext.prototype, n); wrap(WebGL2RenderingContext.prototype, n); }); }, !!process.env.FIX);
  const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.start'); const t0 = Date.now(); try { [d] = await Promise.all([page.waitForEvent('download', { timeout: 40000 }), go()]); } catch (e) { throw new Error(String(e).split('\n')[0] + ' -- ' + await traced(page)); } const t1 = Date.now(), { profile } = await cdp.send('Profiler.stop'); const self = {}, by = {}; profile.nodes.forEach((n) => { by[n.id] = n; }); profile.samples.forEach((id, i) => { const n = by[id].callFrame, k = (n.functionName || '?') + ':' + n.lineNumber; self[k] = (self[k] || 0) + (profile.timeDeltas[i] || 0) / 1000; });
  const cv = await page.evaluate(() => window.__cv); console.log('   T ' + d.suggestedFilename() + ' ' + (t1 - t0) + ' ms; JS: ' + Object.entries(self).sort((x, y) => y[1] - x[1]).slice(0, 7).map((x) => x[0] + ' ' + Math.round(x[1])).join(', ') + '; canvas: ' + Object.entries(cv).sort((x, y) => y[1][1] - x[1][1]).slice(0, 7).map((x) => x[0] + ' n' + x[1][0] + ' ' + Math.round(x[1][1])).join(', ')); const p = await d.path(); return { name: d.suggestedFilename(), b: fs.readFileSync(p) }; };
const jpegOf = (b) => { const s = b.indexOf(Buffer.from([0xff, 0xd8, 0xff])), e = b.indexOf(Buffer.from('\nendstream'), s); return b.subarray(s, e); };
/* the picture as drawn on the sheet: how much of it is not white, its corners, and the building's width in mm at half height */
const look = (page, mime, b, mm) => page.evaluate(async ([m, s, W]) => { const i = new Image(); i.src = 'data:' + m + ';base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data, dark = (px, py) => { const k = (py * c.width + px) * 4; return d[k] < 235 || d[k + 1] < 235 || d[k + 2] < 235; }; let n = 0, t = 0; for (let y = 0; y < c.height; y += 4) for (let q = 0; q < c.width; q += 4) { t++; if (dark(q, y)) n++; }
  let a = -1, z = -1; const my = Math.round(c.height * 0.47); for (let q = 0; q < c.width; q++) if (dark(q, my)) { if (a < 0) a = q; z = q; } const w = c.width, h = c.height;
  return { w, h, cover: n / t, corners: [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]].every(([p, r]) => !dark(p, r)), wide: Math.round((z - a) / w * W * 10) / 10 }; }, [mime, b.toString('base64'), mm]);
const ribbon = async (page, tab, name) => { await page.locator('#a3d-ribbon [role=tab]', { hasText: new RegExp('^' + tab + '$') }).first().click(); await w(250); await page.locator('.a3d-rib-tool', { hasText: new RegExp('^' + name + '$') }).first().click(); };
part('plan', {}, async (page) => {
  await building(page); await ribbon(page, 'View', 'Top'); await w(500);
  const f = await gets(page, () => ribbon(page, 'Manage', 'PDF')), t = f.b.toString('latin1'), P = await look(page, 'image/jpeg', jpegOf(f.b), 420);
  if (shots) fs.writeFileSync(path.join(shots, 'v373-plan.pdf'), f.b);
  ok(/-plan\.pdf$/.test(f.name) && /1:100\)/.test(t) && /MediaBox \[0 0 1190\.55/.test(t), 'the plan is a PDF on A3 at 1:100', f.name);
  ok(P.cover >= 0.2, 'the building covers at least a fifth of it', P); ok(P.corners, 'white at its corners');
  ok(Math.abs(P.wide - 200) < 1.5, 'its 20 m are 200 mm on the paper', P.wide); ok(f.b.length < 3e6, 'under 3 MB', f.b.length);
  const g = await gets(page, () => ribbon(page, 'Manage', 'PNG')), G = await look(page, 'image/png', g.b, 420);
  if (shots) fs.writeFileSync(path.join(shots, 'v373-plan.png'), g.b);
  ok(G.w === P.w && Math.abs(G.cover - P.cover) < 0.01, 'the PNG is the same picture', G);
  await ribbon(page, 'View', '3D View'); await w(500);
  const v = await gets(page, () => ribbon(page, 'Manage', 'PDF')), V = await look(page, 'image/jpeg', jpegOf(v.b), 420);
  if (shots) fs.writeFileSync(path.join(shots, 'v373-view.pdf'), v.b);
  ok(/-view\.pdf$/.test(v.name) && !/Measure/.test(v.b.toString('latin1')) && V.corners && V.cover > 0.02, 'in 3D: the view, on white, with no scale', V);
});
/* ---- the site: the live services once, kept in one file (node ... record), and answered from it ---- */
const TAPE = path.join(root, 'tests/fixtures/data/v373-philadelphia.json.gz'), ADDRESS = '1136 Arch Street, Philadelphia';
const NAMES = [[/nominatim/, 'address'], [/PWD_PARCELS/, 'lots'], [/Zoning_BaseDistricts/, 'zoning'], [/api\.open-meteo/, 'zone'], [/3DEP|3dep|nationalmap/, 'ground'], [/overpass/, 'osm'], [/bridges|NBI|National_Bridge/i, 'bridges'], [/services\d*\.arcgis/, 'heights'], [/elevation-tiles/, 'tiles']];
const nameOf = (u) => (NAMES.find(([r]) => r.test(u)) || [0, ''])[1];
const useLot = async (page) => { await page.click('#a3d-path [data-pa="site"],#a3d-path [data-pa="all"]'); await w(300); const box = page.locator('#a3d-pacard input[type=search]').first(); await box.fill(ADDRESS); await box.press('Enter');
  const use = page.locator('#a3d-lots button', { hasText: 'Use this lot' }); await use.waitFor({ timeout: 25000 }); await use.click(); };
const card = (page) => page.evaluate(() => (document.querySelector('#a3d-lots [data-stuline]') || {}).innerText || '');
const facts = (page) => page.evaluate(() => { const o = window.__a3dBimSel.objs(), s = window.__a3dSunSettings(); return { tz: s.tz, lot: o.filter((x) => x.t === 'property').length, ground: o.filter((x) => x.t === 'terrain').length, around: o.filter((x) => x.context && x.context.kind === 'buildings').length }; });
/* how: a service's name -> 'tape' (the default), 'fail', 'hang', or ms to wait first */
const replay = (how) => async (ctx) => {
  const T = JSON.parse(zlib.gunzipSync(fs.readFileSync(TAPE))); ctx.how = how; ctx.asked = [];
  await ctx.route((u) => !/^(127\.|localhost)/.test(u.hostname) && /^http/.test(u.protocol), async (r) => {
    const n = nameOf(r.request().url()), h = n ? ctx.how[n] || ctx.how.all || 'tape' : 'fail'; if (n) ctx.asked.push(n);
    if (h === 'hang') return; if (typeof h === 'number') await w(h);
    if (h === 'fail' || !T[n]) return r.abort().catch(() => {});
    return r.fulfill({ status: 200, headers: { 'content-type': T[n].type, 'access-control-allow-origin': '*' }, body: Buffer.from(T[n].b64, 'base64') }).catch(() => {});
  });
};
part('record', { net: true, byHand: true }, async (page) => {
  const T = {}; page.on('response', async (r) => { const n = nameOf(r.url()); if (n && r.ok() && !T[n]) { const b = await r.body().catch(() => null); if (b) T[n] = { type: r.headers()['content-type'] || 'application/json', b64: b.toString('base64') }; } });
  await useLot(page); await until(async () => T.osm && T.ground && T.zone && T.heights, 50000); await w(1500); console.log(await card(page), await facts(page));
  for (const k in T) console.log(k, T[k].type, Buffer.from(T[k].b64, 'base64').length);
  fs.writeFileSync(TAPE, zlib.gzipSync(JSON.stringify(T), { level: 9 })); console.log(fs.statSync(TAPE).size, 'bytes kept'); await shot(page, 'site-live');
});
const analyze = async (page) => { await page.evaluate(() => window.__a3dPath.draw()); await page.click('#a3d-path [data-pa="analyze"],#a3d-path [data-pa="all"]'); await w(300); await page.locator('#a3d-pacard [data-paact="analyzedesign"]').click(); };
const study = (page) => page.evaluate(() => { const f = window.__a3dPath.facts(); return (f.p || f).study; });
const done = (page) => page.locator('#a3d-lots button', { hasText: /^(Later|Done)$/ }).click();
part('site', { routes: replay({ osm: 4000 }) }, async (page, ctx) => {
  await useLot(page);
  const t = await until(async () => { const f = await facts(page); return f.tz === -5 && f.ground === 1; }, 9000); const line = await card(page); await shot(page, 'site-card');
  ok(t >= 0 && t < 3000, 'after Use this lot, the zone and the ground are in within 3 s', t + ' ms');
  ok(/Time zone, ground in\. Buildings.* coming\./.test(line) && /Stop/.test(line), 'the card says what came and what is coming', line);
  const u = await page.evaluate(() => window.__a3dUndoDepth()), a = await until(async () => (await facts(page)).around > 100, 15000); const f = await facts(page);
  ok(a >= 0 && f.ground === 1, 'the neighbours follow, on the same ground', f); ok((await page.evaluate(() => window.__a3dUndoDepth())) === u + 1, 'as one Undo step');
  ok(!ctx.asked.includes('tiles') && ctx.asked.filter((x) => x === 'zone').length === 1, 'each service asked once', ctx.asked.join(' '));
  const bar = await page.evaluate(() => { const b = document.getElementById('a3d-stuline'); return b && !b.hidden ? b.innerText : ''; }); ok(/Site ready/.test(bar), 'the status bar says it too', bar);
  await done(page); await mass(page); await analyze(page);
  const s = await until(async () => (await study(page)) === 'ok', 40000); await shot(page, 'site-analyzed'); ok(s >= 0, 'Analyze runs with nothing more typed', s + ' ms');
});
part('civil', { routes: replay({ osm: 'fail' }) }, async (page) => {
  await useLot(page); await until(async () => (await facts(page)).ground === 1); await done(page);
  await page.evaluate(() => { const b = document.querySelector('#a3d-rail [data-tab="civil"],#a3d-rail [data-tab="civilcraft"]'); b.click(); });
  const n = () => page.evaluate(() => { const f = [...document.querySelectorAll('iframe')].find((x) => /civilcraft/.test(x.src)); const c = f && f.contentWindow.civilcraft; if (!c) return 0; const p = c.project || c.state || c; const s = p.surfaces || (p.project && p.project.surfaces) || []; return s.length || (/3DEP|Terrain/.test(f.contentDocument.body.innerText) ? 1 : 0); }).catch(() => 0);
  const t = await until(n, 30000); await w(800); await shot(page, 'civil'); ok(t >= 0, 'Civil opens with the ground as its surface', t + ' ms');
});
part('failing', { routes: replay({ zone: 'fail', ground: 'fail', tiles: 'fail', osm: 'fail', heights: 'fail', bridges: 'fail' }) }, async (page, ctx) => {
  await useLot(page); await until(async () => /Try again/.test(await card(page))); const line = await card(page), f = await facts(page); await shot(page, 'site-failed');
  ok(f.lot === 1 && f.tz === undefined | f.tz === null, 'with every service failing the lot is still used', f);
  ok(/Time zone failed: api\.open-meteo\.com/.test(line) && /Ground failed: s3\.amazonaws/.test(line) && /OpenStreetMap: overpass-api\.de, .* could not be reached/.test(line), 'each failure is named', line);
  await done(page); await mass(page); await analyze(page); const box = page.locator('#a3d-pacard [data-pbtz] input'); await box.waitFor({ timeout: 9000 }); await shot(page, 'offset');
  ok(true, 'Analyze offers the offset'); await box.fill('-5'); await box.press('Enter');
  ok((await until(async () => (await study(page)) === 'ok', 40000)) >= 0, 'typed, it runs'); ok((await facts(page)).tz === -5, 'the typed offset is kept');
  ctx.how = {}; await page.locator('#a3d-stuline [data-stu="again"]').click(); const a = await until(async () => { const g = await facts(page); return g.ground === 1 && g.around > 100; }, 20000);
  ok(a >= 0 && (await facts(page)).tz === -5, 'Try again brings the rest, and leaves the typed offset', a + ' ms');
});
part('stop', { routes: replay({ osm: 'hang' }) }, async (page, ctx) => {
  await useLot(page); await until(async () => /Time zone, ground in/.test(await card(page))); await page.locator('#a3d-lots [data-stu="stop"]').click(); const line = await card(page);
  ok(/stopped/.test(line) && /Try again/.test(line), 'Stop stops what has not come', line);
  ctx.how = { osm: 2500 }; await page.locator('#a3d-lots [data-stu="again"]').click(); await w(300);
  await page.evaluate(() => window.__a3dSetSun('lat', '39.9')); await w(4500); const f = await facts(page);
  ok(f.around === 0, 'what comes for a site that has moved is dropped', f);
});
const find = async (page, q) => { await page.getByText('Find a tool').first().click(); await page.locator('#a3d-cmdpal input').fill(q); await w(250); await page.keyboard.press('Enter'); };
part('phone', { phone: true, routes: replay({}) }, async (page) => {
  await useLot(page); const t = await until(async () => (await facts(page)).around > 100, 15000), f = await facts(page); await shot(page, 'phone-site');
  ok(t >= 0 && f.tz === -5 && f.ground === 1, 'at 390 px the site sets itself up', f); ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390, 'nothing is wider than the phone');
  await done(page); await w(400); await shot(page, 'phone-after'); await find(page, 'VIEWTOP'); await w(400);
  const r = await gets(page, () => find(page, 'EXPORTPDF')).catch((e) => ({ name: String(e).slice(0, 1500) })); if (shots && r.b) fs.writeFileSync(path.join(shots, 'v373-phone.pdf'), r.b); ok(!!r.b, 'the plan prints', r.name);
});
part('phonewall', { phone: true }, async (page) => {
  await watch(page); await find(page, 'WALL'); let q = await until(() => drawing(page), 12000); await shot(page, 'phone-wall');
  ok(q >= 0 && q < limit(5) * 1000 && (await said(page)) === 0, 'at 390 px Wall, in a new project, is ready within ' + limit(5) + ' s of one press', q + ' ms');
  await page.keyboard.press('Escape'); for (let i = 0; i < 2; i++) { await page.evaluate(() => document.querySelector('#a3d-rail .a3d-railbtn[data-tab="browser"]').click()); await w(400); }   /* its panel, and shut again */
  await page.click('#a3d-path [data-pa="all"]'); await w(300); await page.locator('#a3d-pacard button', { hasText: 'Draw a mass' }).click(); await w(600); await page.keyboard.press('Escape');
  const make = page.locator('#a3d-pacard button:visible', { hasText: 'Make building' }); for (let i = 0; i < 3 && !(await make.count()); i++) { await page.click('#a3d-path [data-pa="all"]'); await w(400); } if (!(await make.count())) console.log('  card: ' + (await page.locator('#a3d-pacard').innerText().catch(() => 'shut')).replace(/\s+/g, ' ')); await make.click(); await page.waitForFunction(() => window.__a3dBuilding.state().bytes > 0, null, { timeout: 40000 }); await w(800);
  await find(page, 'ANALYZE'); q = await until(async () => /Analysis/.test(await palette(page)), 12000); await w(300); await shot(page, 'phone-analysis');
  const b = await page.evaluate(() => { const r = document.getElementById('a3d-bimright').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), innerWidth]; }); ok(q >= 0 && b[0] >= 0 && b[1] <= 390 && b[1] - b[0] > 330, 'Structural Analysis shows its panel, as wide as the phone', q + ' ms ' + b);
});
part('disk', { file: true }, async (page) => {
  await mass(page); await tool(page, 'Wall').click(); await w(400); const t = await page.evaluate(() => document.body.innerText);
  ok(/web version of this app/.test(t), 'from disk, Wall says where Building runs'); await page.evaluate(() => document.querySelector('#a3d-rail .a3d-railbtn[data-tab="browser"]').click()); await w(400);
  await ribbon(page, 'View', 'Top'); await w(400); const f = await gets(page, () => ribbon(page, 'Manage', 'PDF')); ok(/-plan\.pdf$/.test(f.name) && /1:\d+\)/.test(f.b.toString('latin1')), 'and the plan prints', f.name);
});
part('markup', {}, async (page) => {
  await building(page); await ribbon(page, 'View', 'Top'); await w(400); await page.evaluate(() => document.querySelector('#a3d-rail [data-tab="markupcraft"],#a3d-rail [data-tab="markup"]').click());
  const m = () => page.evaluate(() => { const f = [...document.querySelectorAll('iframe')].find((x) => /markupcraft/.test(x.src)), p = f && f.contentWindow.markupcraft; if (!p || !(p.sheets || []).length) return null; const s = p.sheets[0]; return { keys: Object.keys(s).join(), scale: JSON.stringify(s.scale || s.calibration || s.cal || s.measure || null), text: f.contentDocument.body.innerText.slice(0, 1500) }; }).catch(() => null);
  let r; await until(async () => (r = await m()), 30000); await w(1500); r = await m(); await shot(page, 'markup'); ok(!!r, 'Markup has the plan as a sheet', r && r.keys); ok(!!r && /1\s*:\s*100/.test(r.text) && !/Not calibrated/.test(r.text), 'and measures by its scale', r && (r.scale + ' ' + r.text.replace(/\s+/g, ' ').slice(0, 500)));
});
/* ---- run ---- */
async function run(name) {
  const { chromium } = createRequire(import.meta.url)(fs.existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright');
  const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const P = PARTS[name], browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.HTTPS_PROXY && P.o.net ? { proxy: { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1' } } : {}) });
  const ctx = await browser.newContext(P.o.phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1600, height: 900 } });
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  if (P.o.routes) await P.o.routes(ctx);
  try { await page.goto(P.o.file ? 'file://' + path.join(root, 'canvas_v10.html') : 'http://127.0.0.1:' + srv.address().port + '/canvas_v10.html'); await w(2300); await P.f(page, ctx); }
  catch (e) { ok(false, name + ' ran to its end', String(e).slice(0, 1500)); await shot(page, name + '-stopped'); }
  ok(!errs.length, 'no page errors', errs.slice(0, 3));
  await browser.close(); srv.close();
}
const want = process.argv.slice(2);
if (want.length === 1) { console.log(want[0]); await run(want[0]); process.exit(fails ? 1 : 0); }
const todo = (want.length ? want : Object.keys(PARTS).filter((n) => !PARTS[n].o.byHand)).slice(); let bad = 0;
/* the parts that time the first press go first, one at a time, so that they time the app and not three browsers at once */
const timed = todo.filter((n) => ['wall', 'early', 'phonewall'].includes(n)), rest = todo.filter((n) => !timed.includes(n));
const run1 = async (list) => { for (let n; (n = list.shift());) await new Promise((res) => { const c = spawn(process.execPath, [...(PARTS[n].o.phone ? [] : process.execArgv), here, n], { env: process.env }); let o = ''; c.stdout.on('data', (x) => { o += x; }); c.stderr.on('data', (x) => { o += x; }); c.on('close', (k) => { console.log(o.trimEnd()); if (k) bad++; res(); }); }); };
await run1(timed); await Promise.all([0, 1, 2].map(() => run1(rest)));
console.log(bad ? bad + ' part(s) failed' : 'all parts passed'); process.exit(bad ? 1 : 0);
