/* V375's browser check (docs/work-orders/v375/SPEC.md, "Done when"), from an empty project, on real lots recorded from the City's services:
     node tests/e2e/bim_phase375_lot_to_money_check.mjs [lot] [mass] [money] [phone]
   No part named: every part, each in a browser of its own, at once. SHOTS=<folder> keeps screenshots. No internet is needed.
   CHROMIUM=<path> uses that browser. Written by Claude before the code; do not change it to make it pass. */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { LOTS, answer } from '../unit/helpers/philadelphia.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), shots = process.env.SHOTS || '', req = createRequire(import.meta.url);
const load = () => { for (const p of ['playwright', '@playwright/test', '/opt/node-tools/node_modules/playwright']) { try { return req(p); } catch { /* the next */ } } console.log('Playwright is not installed: this check cannot run here'); process.exit(2); };
const { chromium } = load(), PARTS = {}; let fails = 0;
const w = (n) => new Promise((r) => setTimeout(r, n));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) });
const facts = (page) => page.evaluate(() => { const F = window.__a3dPresent.facts(), m = window.__a3dMn.list(); return { site: F.site, gfa: F.gfa, units: F.units, h: F.height, cover: F.cover, n: m.map((q) => q.n), usage: m.map((q) => q.usage) }; });
const place = (page, code) => page.evaluate(async (at) => { window.__a3dTiles.site(at[0], at[1]); return window.__a3dLots.from(null); }, LOTS.find((l) => l.code === code).at);
const use = async (page, code) => { const st = await place(page, code); await page.locator('#a3d-lots [data-slt="use"]').click(); await w(700); return st; };
const text = (page, s) => page.locator(s).first().innerText().catch(() => '');
const draw = async (page) => { await page.click('#a3d-path [data-pa="mass"], #a3d-path [data-pa="all"]'); await w(250); await page.locator('#a3d-pacard button', { hasText: 'Draw a mass' }).first().click(); await w(700); };

PARTS.lot = async (page, ok, shot) => {
  ok(await place(page, 'CMX-2') === 'lots', 'the lots around the place are there'); ok(/before overlays.*CMX-2.*coverage 75 %.*5 homes/s.test(await text(page, '#a3d-lots')), 'before it is used, the card says what the district allows');
  await page.locator('#a3d-lots [data-slt="use"]').click(); await w(900); const t = await text(page, '#a3d-lots'), z = await page.evaluate(() => window.__a3dZn());
  ok(z.district === 'CMX-2' && Math.abs(z.maxH - 11.5824) < 0.002 && z.cover === 75 && z.homes === 5 && Math.abs(z.rear - 2.8677) < 0.002, 'the limits are in the zoning record', { maxH: z.maxH, cover: z.cover, homes: z.homes, rear: z.rear });
  ok(/Quick Guide, February 2026/.test(t) && /Front: the thick side/.test(t) && /Steep Slope/.test(t), 'the card names the guide, the front and the overlays'); ok(await page.evaluate(() => document.getElementById('a3d-lots').scrollTop) === 0, 'and starts at its top'); await shot('lot');
  ok(await page.locator('#a3d-lots a[href^="https://codelibrary"]').count() >= 3, 'each overlay links to its code section');
  const hit = await page.evaluate(() => { const c = document.querySelector('canvas'); return !!c && window.__a3dZn().frontLeg; }); ok(hit === 0, 'the front is the side on the street');
  /* a press on another side: along the lot's sides, wherever they are on the screen */
  const box = await page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].map((q) => q.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height)[0]; return { x: c.left, y: c.top, w: c.width, h: c.height }; });
  let changed = false; for (let i = 0; i < 24 && !changed; i++) for (let j = 0; j < 14 && !changed; j++) changed = await page.evaluate(([x, y]) => { window.__a3dLots.press(x, y); return window.__a3dZn().frontLeg !== 0; }, [box.w * (0.25 + 0.5 * i / 23), box.h * (0.2 + 0.6 * j / 13)]);
  ok(changed, 'a press on another side makes it the front'); await w(200); ok(!/not sure/.test(await text(page, '#a3d-lots')), 'and it is sure then');
};
PARTS.mass = async (page, ok, shot) => {
  for (const [code, n] of [['RSA-5', 3], ['CMX-3', 8]]) {
    await page.evaluate(() => { window.__a3dTestSetObjs([]); }); await use(page, code); await page.locator('#a3d-lots [data-slt="close"]').last().click(); await draw(page); const f = await facts(page);
    ok(f.n.length === 1 && f.n[0] === n, code + ': one press draws ' + n + ' storeys', f); await page.keyboard.press('Escape'); await shot('mass-' + code);
    if (code === 'CMX-3') ok(f.gfa / f.site > 4.99 && f.gfa / f.site < 5.001, 'and uses the whole ratio of 5', (f.gfa / f.site).toFixed(3));
    if (code === 'RSA-5') ok(await page.evaluate(() => window.__a3dZn().homes) === 1, 'one home is allowed, and the path is told');
  }
};
PARTS.money = async (page, ok, shot) => {
  await use(page, 'CMX-3'); await page.locator('#a3d-lots [data-slt="close"]').last().click(); await draw(page); await page.keyboard.press('Escape'); await w(900);
  const chip = page.locator('#a3d-path [data-pa="deal"]'); ok(/Add prices/.test(await chip.innerText().catch(() => '')), 'the path asks for prices'); await chip.click(); await w(250);
  for (const [k, v] of [['rent', '25'], ['vacancy', '5'], ['opex', '35'], ['land', '6000000'], ['build', '2500'], ['soft', '20'], ['cap', '5.5']]) { const i = page.locator('#a3d-pacard input[data-dc="' + k + '"]'); await i.fill(v); await i.press('Tab'); }
  await w(900); const y = await chip.innerText(), card = await text(page, '#a3d-pacard'); ok(/^Yield \d+\.\d\d %$/.test(y), 'seven prices give a yield on the path', y); ok(card.includes(y.replace('Yield ', '')) && /Total cost/.test(card) && /not a valuation/.test(card), 'the card says the same, and what it is'); await shot('money');
  const cost0 = await page.evaluate(() => window.__a3dPfm.work().cost), n0 = (await facts(page)).n[0]; await page.evaluate((n) => window.__a3dMn.set(window.__a3dMn.list()[0].id, n), n0 + 4); await w(1200);
  const W = await page.evaluate(() => window.__a3dPfm.work()); ok(W.cost > cost0 * 1.2, 'four storeys more cost more', [Math.round(cost0), Math.round(W.cost)]); ok((await text(page, '#a3d-pacard')).includes('$' + Math.round(W.cost).toLocaleString('en-US')), 'and the open card follows');
  await page.locator('#a3d-pacard [data-paact="dc:lines"]').click(); await w(300); const P = await text(page, '#a3d-pfm'); ok(/Yield on cost/.test(P) && P.includes('$' + Math.round(W.cost).toLocaleString('en-US')), 'All lines opens the Pro forma with the same total'); await shot('lines'); await page.locator('#a3d-pfm [data-pfmact="close"]').click();
  await page.evaluate(() => { document.querySelector('#a3d-path [data-pa="options"]').click(); }); await w(250); await page.locator('#a3d-pacard button', { hasText: 'a copy of this one' }).click(); await w(1200);
  await page.evaluate(() => window.__a3dMn.set(window.__a3dMn.list()[0].id, 3)); await w(900); await page.click('#a3d-path [data-pa="options"]'); await w(250); await page.locator('#a3d-pacard button', { hasText: 'Compare options' }).click(); await w(2500);
  const rows = await page.evaluate(() => [...document.querySelectorAll('.a3d-opc tr')].filter((r) => /Yield on cost/.test(r.innerText)).map((r) => r.innerText.replace(/\s+/g, ' '))); ok(rows.length === 2 && rows[0] !== rows[1], 'two options, two yields', rows); await shot('options');
};
PARTS.phone = async (page, ok, shot) => {
  await use(page, 'CMX-3'); await shot('phone-lot'); const c = await page.locator('#a3d-lots').boundingBox(); ok(c && c.x >= 0 && c.x + c.width <= 390, 'the lot\'s card fits a phone'); await page.locator('#a3d-lots [data-slt="close"]').last().click();
  await draw(page); await page.keyboard.press('Escape'); await w(900); if (!await page.locator('#a3d-pacard').count()) await page.click('#a3d-path [data-pa="all"]'); await w(300); await shot('phone-path'); const b = page.locator('#a3d-pacard [data-paact="deal"]'); ok(await b.count() === 1, 'the path\'s card leads to the prices'); await b.click(); await w(300);
  const r = await page.evaluate(() => { const c = document.getElementById('a3d-pacard'), q = c.getBoundingClientRect(); return { l: q.left, r: q.right, over: c.scrollWidth > c.clientWidth + 1, n: c.querySelectorAll('input[data-dc]').length, small: [...c.querySelectorAll('input[data-dc],select[data-dc],.a3d-dc button')].filter((e) => e.getBoundingClientRect().height < 43.5).length }; });
  ok(r.n === 7 && r.l >= 0 && r.r <= 390 && !r.over && r.small === 0, 'the card fits, with targets of 44 px', r); await shot('phone-money');
};
async function run(name) {
  const out = [], ok = (c, s, more) => { out.push((c ? '  ok   ' : '  FAIL ') + s + (more !== undefined ? '  [' + JSON.stringify(more) + ']' : '')); if (!c) fails++; };
  const ctx = await browser.newContext({ viewport: name === 'phone' ? { width: 390, height: 844 } : { width: 1600, height: 900 }, ...(name === 'phone' ? { hasTouch: true, isMobile: true } : {}) }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await page.route(/^https:/, (r) => { const a = answer(r.request().url()); return a ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: a }) : r.abort(); });
  const shot = (n) => (shots ? page.screenshot({ path: path.join(shots, 'v375-' + n + '.png') }) : null);
  try { await page.goto(base + '/canvas_v10.html'); await page.waitForFunction(() => window.__a3dLots && window.__a3dMn && window.__a3dPfm, null, { timeout: 60000 }); await page.evaluate(() => { window.__a3dEnter(); }); await w(600); page.setDefaultTimeout(9000); await PARTS[name](page, ok, shot); } catch (e) { ok(false, 'stopped: ' + String(e.message || e).split('\n')[0]); }
  ok(!errs.length, 'no error on the page', errs.length ? errs : undefined); await ctx.close(); console.log(name + '\n' + out.join('\n'));
}
const want = process.argv.slice(2).filter((p) => PARTS[p]); await Promise.all((want.length ? want : Object.keys(PARTS)).map(run));
await browser.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
