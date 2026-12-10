/* bim_phase225_openbridge_check.mjs -- V225's browser check: Appearance, OpenBridge day, dusk and night (ui/openbridge-ui.js):
   the app's bars, panels, fields and buttons in OpenBridge's colours, every text measured in the page against its
   background (WCAG AA), kept across a reload, taken off by the app's own light or dark; on a phone.
     node tests/e2e/bim_phase225_openbridge_check.mjs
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
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
console.log('V225 check, Chromium ' + browser.version());
const ev = (f, a) => page.evaluate(f, a);
const ready = () => page.waitForFunction(() => window.__a3dOb && window.__a3dRunCmd, null, { timeout: 60000 });
await page.goto(base + '/canvas_v10.html');
await ready();
const hex = (c) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(c); return m ? '#' + [m[1], m[2], m[3]].map((x) => (+x).toString(16).padStart(2, '0')).join('') : c; };
// the page's own measure: each visible text element's colour against the first opaque background behind it
const measure = () => ev(() => {
  const lum = (c) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(c); return [m[1], m[2], m[3]].map((x) => { x = x / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0); };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; const m = /rgba?\(\d+, \d+, \d+(?:, ([\d.]+))?\)/.exec(b); if (m && (m[1] === undefined || +m[1] >= 0.85)) return b; } return 'rgb(255, 255, 255)'; };
  const sel = '#a3d-ribbon button, #a3d-statusbar, #a3d-leftpanel, .a3d-ptabs button, #acad-doctabs button, input, select';
  let worst = Infinity, n = 0, at = '';
  for (const el of document.querySelectorAll(sel)) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || r.width < 4 || r.height < 4 || !(el.textContent || el.value || '').trim()) continue;
    const a = lum(cs.color), b = lum(bgOf(el)), c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    n++; if (c < worst) { worst = c; at = el.tagName + '.' + String(el.className).slice(0, 30) + ' ' + cs.color + ' on ' + bgOf(el); }
  }
  return { n, worst, at };
});
const surf = () => ev(() => ['#a3d-ribbon', '#a3d-leftpanel', '#a3d-statusbar'].map((s) => getComputedStyle(document.querySelector(s)).backgroundColor));
const base0 = await surf();
// through the Appearance menu
for (const mode of ['day', 'dusk', 'night']) {
  await ev(() => { const o = document.querySelector('[data-a3druitem="appear:obday"]'); if (!(o && o.offsetParent)) document.querySelector('[data-a3drumenu="appear"]').click(); });
  await page.waitForSelector('[data-a3druitem="appear:ob' + mode + '"]', { timeout: 5000 });
  await page.click('[data-a3druitem="appear:ob' + mode + '"]');
  await page.waitForTimeout(800);   // the buttons' own colour transitions run out
  const C = await ev((m) => window.__a3dOb.check(m), mode);
  const s = (await surf()).map(hex);
  ck(await ev(() => window.__a3dOb.mode()) === mode && s[0] === C.theme['container-global-color'] && s[1] === C.theme['container-background-color'],
    'OpenBridge ' + mode + ' from the Appearance menu: the ribbon and the panel in its colours (' + s.join(', ') + ')');
  const M = await measure();
  ck(M.n > 20 && M.worst >= 4.5, 'OpenBridge ' + mode + ': ' + M.n + ' texts measured in the page, the lowest ' + M.worst.toFixed(2) + ':1 (' + M.at + ')');
  ck(await ev((m) => document.body.classList.contains('light-theme') === (m === 'day'), mode), mode === 'day' ? 'day is the light interface underneath' : mode + ' is the dark interface underneath');
  const sum = await ev(() => { const isOpen = () => !!document.querySelector('[data-a3druitem="appear:obday"]') && document.querySelector('[data-a3druitem="appear:obday"]').offsetParent;
    if (!isOpen()) document.querySelector('[data-a3drumenu="appear"]').click(); const n = document.querySelector('[data-obsum]'); return n ? n.textContent : ''; });
  ck(/at least \d+\.\d:1/.test(sum), 'the menu says the lowest contrast (' + sum + ')');
  await page.keyboard.press('Escape');
}
// kept across a reload
await page.reload();
await ready();
ck(await ev(() => window.__a3dOb.mode()) === 'night' && hex((await surf())[1]) === '#000000', 'the palette is kept across a reload');
// the app's own dark interface takes it off
await ev(() => { document.querySelector('[data-a3drumenu="appear"]').click(); });
await page.waitForSelector('[data-a3druitem="appear:dark"]');
await page.click('[data-a3druitem="appear:dark"]');
ck(await ev(() => window.__a3dOb.mode()) === null && !(await ev(() => document.getElementById('a3d-ob-style'))) && JSON.stringify(await surf()) === JSON.stringify(base0), 'Dark interface takes the palette off, the app as it was');
await page.reload(); await ready();
ck(await ev(() => window.__a3dOb.mode()) === null, 'and it stays off after a reload');
// on a phone
await ev(() => window.__a3dOb.apply('dusk'));
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(300);
const Mp = await measure();
ck(Mp.worst >= 4.5, 'on a phone, dusk: lowest ' + Mp.worst.toFixed(2) + ':1 over ' + Mp.n + ' texts');
await ev(() => window.__a3dOb.apply(null));
ck(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
