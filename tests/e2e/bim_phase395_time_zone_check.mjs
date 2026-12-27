/* V395's browser check (docs/work-orders/v395/SPEC.md): the site's time zone, with the services busy, silent or gone.
     node tests/e2e/bim_phase395_time_zone_check.mjs [part ...]        (by hand: live, which asks the real services)
   Three parts at a time, each in a browser of its own. SHOTS=<folder> keeps screenshots. */
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const here = fileURLToPath(import.meta.url), root = path.resolve(path.dirname(here), '..', '..'), shots = process.env.SHOTS || '';
const PARTS = {}, part = (n, o, f) => { PARTS[n] = { o, f }; };
let fails = 0;
const ok = (c, s, more) => { console.log((c ? '  ok   ' : '  FAIL ') + s + (more !== undefined ? '  [' + (typeof more === 'string' ? more : JSON.stringify(more)) + ']' : '')); if (!c) fails++; };
const w = (n) => new Promise((r) => setTimeout(r, n));
const until = async (fn, ms = 9000) => { const t0 = Date.now(); let r; while (!(r = await fn()) && Date.now() - t0 < ms) await w(40); return r ? Date.now() - t0 : -1; };
const shot = (page, n) => (shots ? page.screenshot({ path: path.join(shots, 'v395-' + n + '.png') }) : null);
const PLACES = {
  'Trang Tien, Hanoi': { lat: '21.0245', lon: '105.8559', display_name: 'Trang Tien, Hanoi, Vietnam', address: { road: 'Trang Tien', city: 'Hanoi', country: 'Vietnam', country_code: 'vn' } },
  'City Hall, Philadelphia': { lat: '39.9526', lon: '-75.1635', display_name: 'City Hall, Philadelphia, Pennsylvania, United States', address: { city: 'Philadelphia', state: 'Pennsylvania', 'ISO3166-2-lvl4': 'US-PA', country: 'United States', country_code: 'us' } },
};
const OM = JSON.stringify({ utc_offset_seconds: -18000, timezone: 'America/New_York' }), GOV = JSON.stringify({ properties: { timeZone: 'America/New_York' } });
/* how: what a zone service does: 'ok', 'busy' (429), 'gone' (no line), 'hang'. Every other service is gone */
const services = (how) => async (ctx) => {
  ctx.asked = []; ctx.how = how;
  await ctx.route((u) => !/^(127\.|localhost)/.test(u.hostname) && /^http/.test(u.protocol), async (r) => {
    const u = new URL(r.request().url()), J = (status, body) => r.fulfill({ status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body }).catch(() => {});
    if (/nominatim/.test(u.hostname)) return J(200, JSON.stringify([PLACES[u.searchParams.get('q')]].filter(Boolean)));
    const k = u.hostname === 'api.open-meteo.com' && !/current=|hourly=|minutely/.test(u.search) ? 'main' : u.hostname === 'air-quality-api.open-meteo.com' ? 'air' : u.hostname === 'api.weather.gov' ? 'gov' : '';
    if (!k) return r.abort().catch(() => {});
    ctx.asked.push(k); const h = ctx.how[k];
    if (h === 'hang') return; if (h === 'busy') return J(429, '{}'); if (h !== 'ok') return r.abort().catch(() => {});
    return J(200, k === 'gov' ? GOV : OM);
  });
};
const sun = (page) => page.evaluate(() => { const s = window.__a3dSunSettings(); return { tz: s.tz === undefined ? null : s.tz, lat: s.lat }; });
/* the address typed as a person does; ms from the place being found to its hours being known */
async function find(page, q, ms = 9000) {
  if (!(await page.locator('#a3d-pacard input[type=search]:visible').count())) { await page.click('#a3d-path [data-pa="site"],#a3d-path [data-pa="all"]'); await w(300); }
  const box = page.locator('#a3d-pacard input[type=search]').first(); await box.fill(q); await box.press('Enter');
  const lat = Number(PLACES[q].lat); await until(async () => (await sun(page)).lat === lat);
  return until(async () => (await sun(page)).tz !== null, ms);
}
const zone = (page) => page.evaluate(() => { const r = window.__a3dZone(); return r; });
async function mass(page) { await page.click('#a3d-path [data-pa="mass"],#a3d-path [data-pa="all"]'); await w(300); await page.locator('#a3d-pacard button', { hasText: 'Draw a mass' }).click(); await w(600); await page.keyboard.press('Escape'); }
const analyze = async (page) => { await page.evaluate(() => window.__a3dPath.draw()); await page.click('#a3d-path [data-pa="analyze"],#a3d-path [data-pa="all"]'); await w(300); await page.locator('#a3d-pacard [data-paact="analyzedesign"]').click(); };
const study = (page) => page.evaluate(() => { const f = window.__a3dPath.facts(); return (f.p || f).study; });

const abroad = async (page, ctx) => {
  const t = await find(page, 'Trang Tien, Hanoi'), z = await zone(page);
  ok(t >= 0 && t < 700 && z.tz === 7 && z.zone === 'Asia/Ho_Chi_Minh', 'Hanoi has its hours at once', { t, ...z }); ok(!ctx.asked.length, 'and no zone service was asked', ctx.asked.join(' '));
  await mass(page); await analyze(page); const s = await until(async () => (await study(page)) === 'ok', 40000); await shot(page, ctx.phone ? 'hanoi-phone' : 'hanoi');
  ok(s >= 0, 'Analyze runs there with nothing typed and every service gone', s + ' ms');
};
part('abroad', { routes: services({}) }, abroad);
part('phone', { routes: services({}), phone: true }, abroad);
part('busy', { routes: services({ main: 'busy', air: 'ok', gov: 'ok' }) }, async (page, ctx) => {
  const t = await find(page, 'City Hall, Philadelphia'), z = await zone(page);
  ok(t >= 0 && t < 1500 && z.tz === -5 && z.zone === 'America/New_York', 'the first one busy: the second answers', { t, ...z }); ok(ctx.asked.join(' ') === 'main air', 'and the third is left alone', ctx.asked.join(' '));
  await w(1000);   /* the address service is asked once a second at most */
  await find(page, 'Trang Tien, Hanoi'); await until(async () => (await zone(page)).zone === 'Asia/Ho_Chi_Minh'); const v = await zone(page);
  ok(v.tz === 7 && v.zone === 'Asia/Ho_Chi_Minh', 'the site moved: the new place\'s hours, not the last one\'s', v);
});
part('silent', { routes: services({ main: 'hang', air: 'ok', gov: 'ok' }) }, async (page, ctx) => {
  const t = await find(page, 'City Hall, Philadelphia'); ok(t > 1000 && t < 3000, 'the first one silent: the second is asked after 2 s', t + ' ms'); ok(ctx.asked.join(' ') === 'main air', 'two were asked', ctx.asked.join(' '));
});
part('government', { routes: services({ main: 'hang', air: 'hang', gov: 'ok' }) }, async (page, ctx) => {
  const t = await find(page, 'City Hall, Philadelphia'), z = await zone(page);
  ok(t > 3000 && t < 5500 && z.tz === -5 && z.zone === 'America/New_York', 'all of Open-Meteo silent: the National Weather Service answers', { t, ...z }); ok(ctx.asked.join(' ') === 'main air gov', 'asked last', ctx.asked.join(' '));
});
part('none', { routes: services({ main: 'busy', air: 'gone', gov: 'gone' }) }, async (page, ctx) => {
  await find(page, 'City Hall, Philadelphia', 1500); await mass(page); await analyze(page);
  const box = page.locator('#a3d-pacard [data-pbtz] input'); await box.waitFor({ timeout: 9000 }); const line = await page.locator('#a3d-pacard').innerText(); await shot(page, 'none');
  ok(/api\.open-meteo\.com is busy/.test(line) && /air-quality-api\.open-meteo\.com and api\.weather\.gov could not/.test(line), 'none answers: each is named, and the hours can be typed', line.slice(0, 420));
  await box.fill('-5'); await box.press('Enter'); ok((await until(async () => (await study(page)) === 'ok', 40000)) >= 0, 'typed, Analyze runs');
});
part('live', { net: true, byHand: true }, async (page) => {
  for (const u of ['https://air-quality-api.open-meteo.com/v1/air-quality?latitude=39.9526&longitude=-75.1635&timezone=auto', 'https://api.weather.gov/points/39.953,-75.164', 'https://api.open-meteo.com/v1/forecast?latitude=39.9526&longitude=-75.1635&timezone=auto']) {
    let r; for (let i = 0; i < 3 && !(r && r.zone); i++) r = await page.evaluate(async (x) => { const t = performance.now(); try { const j = await (await fetch(x, { signal: AbortSignal.timeout(12000) })).json(); return { zone: j.timezone || j.properties.timeZone, ms: Math.round(performance.now() - t) }; } catch (e) { return { e: String(e) }; } }, u);
    console.log(new URL(u).hostname, r); if (!/api\.open-meteo\.com\/v1\/forecast/.test(u)) ok(r.zone === 'America/New_York', 'a page may read ' + new URL(u).hostname);
  }
});
/* ---- run ---- */
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
async function run(name) {
  const { chromium } = createRequire(import.meta.url)(fs.existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright');
  const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const P = PARTS[name], browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.HTTPS_PROXY && P.o.net ? { proxy: { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1' } } : {}) });
  const ctx = await browser.newContext(P.o.phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1600, height: 900 } });
  ctx.phone = !!P.o.phone;
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  if (P.o.routes) await P.o.routes(ctx);
  try { await page.goto('http://127.0.0.1:' + srv.address().port + '/canvas_v10.html'); await w(2300); await P.f(page, ctx); }
  catch (e) { ok(false, name + ' ran to its end', String(e).slice(0, 400)); await shot(page, name + '-stopped'); }
  ok(!errs.length, 'no page errors', errs.slice(0, 3));
  await browser.close(); srv.close();
}
const want = process.argv.slice(2);
if (want.length === 1) { console.log(want[0]); await run(want[0]); process.exit(fails ? 1 : 0); }
const todo = (want.length ? want : Object.keys(PARTS).filter((n) => !PARTS[n].o.byHand)).slice(); let bad = 0;
await Promise.all([0, 1, 2].map(async () => { for (let n; (n = todo.shift());) await new Promise((res) => { const c = spawn(process.execPath, [here, n], { env: process.env }); let o = ''; c.stdout.on('data', (x) => { o += x; }); c.stderr.on('data', (x) => { o += x; }); c.on('close', (k) => { console.log(o.trimEnd()); if (k) bad++; res(); }); }); }));
console.log(bad ? bad + ' part(s) failed' : 'all parts passed'); process.exit(bad ? 1 : 0);
