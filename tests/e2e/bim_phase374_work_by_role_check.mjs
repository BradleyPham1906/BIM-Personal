/* bim_phase374_work_by_role_check.mjs -- V374, work by role, a part of the phase at a time. Part A: the phone, by real swipes and taps.
     node tests/e2e/bim_phase374_work_by_role_check.mjs [part ...]      SHOTS=dir keeps the pictures */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process';
const { chromium, devices } = createRequire(import.meta.url)(fs.existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright');
const root = path.resolve(import.meta.dirname, '../..'), w = (n) => new Promise((r) => setTimeout(r, n)), shots = process.env.SHOTS;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root)) { r.writeHead(404); return r.end(); } fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const phone = { ...devices['iPhone 13'] }, side = { ...devices['iPhone 13 landscape'] }, tablet = { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, desk = { viewport: { width: 1600, height: 900 } };
const PARTS = {}, part = (n, o, f) => { PARTS[n] = { o, f }; };
const shut = (p) => p.evaluate(() => document.getElementById('a3d-shell').classList.contains('collapsed'));
const box = (p, s) => p.evaluate((q) => { const e = document.querySelector(q); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y); return { x, y, w: r.width, h: r.height, hit: !!t && (t === e || e.contains(t)) }; }, s);
const tab = (t) => '#a3d-rail .a3d-railbtn[data-tab="' + t + '"]';
/* the share of an app's page that is its own when touched */
const seen = (p, n) => p.evaluate((k) => { const f = [...document.querySelectorAll('iframe')].find((x) => x.src.includes(k + '-app')); if (!f) return -1; const q = f.getBoundingClientRect(); let on = 0, all = 0; for (let x = Math.max(0, q.left) + 6; x < Math.min(innerWidth, q.right); x += 12) for (let y = Math.max(0, q.top) + 6; y < Math.min(innerHeight, q.bottom); y += 12) { all++; if (document.elementFromPoint(x, y) === f) on++; } return all ? on / all : 0; }, n);
async function swipe(p, dx, dy) { const c = await p.context().newCDPSession(p), r = await p.evaluate(() => { const q = document.getElementById('a3d-rail').getBoundingClientRect(); return { x: q.x + Math.min(q.width, innerWidth) / 2, y: q.y + Math.min(q.height, innerHeight) / 2 }; }); const T = (type, k) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: r.x + dx * (k - .5), y: r.y + dy * (k - .5) }] }); await T('touchStart', 0); for (let i = 1; i <= 12; i++) { await T('touchMove', i / 12); await w(16); } await T('touchEnd'); await w(350); await c.detach(); }
/* slide the bar until the button can be touched, then touch it */
async function press(p, t, down) { for (let i = 0; i < 7; i++) { const b = await box(p, tab(t)); if (b && b.hit) { await p.touchscreen.tap(b.x, b.y); return b; } await swipe(p, down ? 0 : -150, down ? -120 : 0); } return null; }
async function opened(p, t) { for (let i = 0; i < 40; i++) { if (await seen(p, t) >= 0) break; await w(250); } await w(2500); return seen(p, t); }
for (const t of ['bimcraft', 'civilcraft', 'cadcraft', 'partcraft', 'takeoffcraft', 'markupcraft', 'modelcraft', 'detailcraft']) part(t, phone, async (p, ok) => {
  const b = await press(p, t); ok(!!b, 'its button is reached by sliding the bar'); if (!b) return; ok(b.w >= 44 && b.h >= 44, 'and is a finger wide', b);
  const s = await opened(p, t); ok(s >= 0.95, 'its page is uncovered', Math.round(s * 100) + ' %'); ok(await shut(p), 'the drawer stays shut');
  const c = await box(p, tab(t)); ok(!!c && c.hit, 'its tab is still in view'); ok(await p.evaluate((q) => { const e = document.querySelector(q); return e.classList.contains('active') && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)'; }, tab(t)), 'and is shown as the one open');
  if (c) { await p.touchscreen.tap(c.x, c.y); await w(500); ok(!(await shut(p)), 'its button again opens the drawer'); await p.touchscreen.tap(c.x, c.y); await w(500); ok(await shut(p), 'and shuts it'); }
});
part('home', phone, async (p, ok, shot) => {
  await p.getByText('Home', { exact: true }).first().tap(); await w(900); await shot('home');
  ok(await p.evaluate(() => [...document.querySelectorAll('.hm-nav')].every((e) => e.scrollWidth <= e.clientWidth + 1)), 'Home\'s own links do not run into each other');
  const r = await p.evaluate(() => { const m = document.querySelector('.hm'); return { wide: Math.round(Math.max(...[...m.querySelectorAll('.hm-main *')].map((e) => e.getBoundingClientRect().right))), small: [...m.querySelectorAll('button,a,input:not([type=checkbox])')].filter((e) => e.getClientRects().length && (e.getBoundingClientRect().height < 43.5 || e.getBoundingClientRect().width < 43.5)).map((e) => e.className || e.tagName) }; });
  ok(r.wide <= 390, 'Home is no wider than the screen', r.wide); ok(!r.small.length, 'and everything to press is 44 px', r.small);
});
for (const [k, t] of [['price', 'takeoffcraft'], ['issue', 'markupcraft'], ['model', 'modelcraft']]) part('card-' + k, phone, async (p, ok) => { await p.getByText('Home', { exact: true }).first().tap(); await w(900); await p.locator('.hm-wscard[data-k="' + k + '"]').tap(); const s = await opened(p, t); ok(s >= 0.95, 'Home\'s card opens its app, uncovered', Math.round(s * 100) + ' %'); });
part('bar', phone, async (p, ok, shot) => {
  await shot('bar'); const m = '#a3d-rail .a3d-railmore', cut = await p.evaluate(() => { const e = document.querySelector('#a3d-rail .a3d-railmore').getBoundingClientRect().left; return [...document.querySelectorAll('#a3d-rail .a3d-railbtn')].some((x) => { const r = x.getBoundingClientRect(); return r.left < e - 15 && r.right > e + 15; }); }); ok(cut, 'a tab cut in half says there are more'); let b = await box(p, m); ok(!!b && b.hit && b.w >= 44, 'More is on the screen before any sliding', b);
  await p.touchscreen.tap(b.x, b.y); await w(400); await shot('more'); ok(await p.evaluate(() => { const u = document.getElementById('a3d-railutil'), r = u.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + 24); return r.width > 40 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && u.contains(e); }), 'and opens its tools'); await p.touchscreen.tap(b.x, b.y); await w(300);
  for (let i = 0; i < 5; i++) await swipe(p, -200, 0); await shot('bar-end'); b = await box(p, tab('detailcraft')); const e = await box(p, m); ok(!!b && b.hit && b.x + b.w / 2 <= e.x - e.w / 2 + 1, 'at the end the last tab is clear of More', [b, e]);
  for (let i = 0; i < 5; i++) await swipe(p, 200, 0); await press(p, 'layers'); await w(600); await shot('layers'); ok(!(await shut(p)), 'Layers still opens its drawer');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page itself does not slide');
});
part('side', side, async (p, ok, shot) => { await shot('side'); const b = await press(p, 'bimcraft', true); ok(!!b, 'on its side, BIM is reached'); const s = await opened(p, 'bimcraft'); await shot('side-bim'); ok(s >= 0.95 && await shut(p), 'and uncovered', Math.round(s * 100) + ' %'); });
part('tablet', tablet, async (p, ok, shot) => { const b = await press(p, 'bimcraft', true); ok(!!b, 'on an upright tablet, BIM is reached'); const s = await opened(p, 'bimcraft'); await shot('tablet'); ok(s >= 0.95 && await shut(p), 'and uncovered', Math.round(s * 100) + ' %'); });
part('desk', desk, async (p, ok, shot) => { await p.click(tab('layers')); await w(300); await p.click(tab('bimcraft')); const s = await opened(p, 'bimcraft'); await shot('desk'); ok(s >= 0 && !(await shut(p)), 'on a computer the panel stays beside BIM, as before', s); });
/* ---- part B: Find a tool, in the words people use ---- */
const E01 = path.join(root, 'docs/research/experiments/v374-work-by-role/e01-words.mjs');
const find = async (p, q) => { await p.evaluate(() => { const i = document.querySelector('#a3d-cmdpal input'); if (!document.getElementById('a3d-cmdpal').classList.contains('show')) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })); i.focus(); }); await p.fill('#a3d-cmdpal input', q); await w(250); return p.evaluate(() => ({ rows: [...document.querySelectorAll('#a3d-cmdpal .a3d-cmdrow[data-idx] .a3d-cmdname')].map((e) => e.textContent.trim()), note: (document.querySelector('#a3d-cmdpal .a3d-cmdnote') || {}).textContent || '', tell: (document.querySelector('#a3d-cmdpal .a3d-cmdtell') || {}).href || '' })); };
part('words', desk, async (p, ok, shot) => {
  const W = [...fs.readFileSync(E01, 'utf8').split('const srv')[0].matchAll(/^  \w+: \[(.*)\],$/gm)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));
  ok(W.length === 85, 'the 85 words are read', W.length);
  const none = await p.evaluate((L) => L.filter((q) => !window.__a3dCommandSearch(q, 3).length), W); ok(!none.length, 'each finds something', none);
  const lost = await p.evaluate((T) => { const all = window.__a3dCommandCatalog(), S = window.__a3dCommandSearch; return T.filter(([q, id]) => { const own = id.startsWith('craft:bim:') ? null : id; if (own && !all.some((x) => x.id === own)) return true; const r = S(q, 0); return own ? !r.some((x) => x.id === own) : false; }).map((x) => x.join(' > ')); }, TABLE); ok(!lost.length, 'every id the words name is a row, and is found by its word', lost);
  for (const [q, name] of [['duct', 'Duct'], ['wall', 'WALL'], ['door', 'DOOR'], ['clash', 'Interference Check'], ['storm drain', 'Pipes'], ['truss', 'BEAM'], ['elevation', 'Elevation'], ['sun study', 'SUNSTUDY']]) { const r = await find(p, q); ok(r.rows[0] === name, q + ' is ' + name, r.rows.slice(0, 3)); }
  let r = await find(p, 'heat load'); await shot('words-none'); ok(/^No tool here works this out/.test(r.note) && r.rows[0] === 'CLIMATE', 'heat load says there is none, then the nearest', r);
  r = await find(p, 'duct'); await shot('words-duct'); ok(!r.note && !r.tell, 'a plain answer has no line', r.note);
  r = await find(p, 'zzqx & co'); await shot('words-tell'); ok(!r.rows.length && /issues\/new\?title=/.test(r.tell) && r.tell.includes(encodeURIComponent('zzqx & co')), 'an unknown word can be told, with the word in it', r);
  await p.evaluate(() => { window.__o = 0; document.querySelector('#a3d-cmdpal .a3d-cmdtell').addEventListener('click', (e) => { e.preventDefault(); window.__o++; }); }); await p.keyboard.press('Enter'); const one = await p.evaluate(() => window.__o); await p.keyboard.press('Enter'); ok(one === 0 && await p.evaluate(() => window.__o) === 1, 'Enter chooses it, Enter again opens it', one);
});
/* tools of BIM's from Find a tool, the first in a project with no building: started, not refused. what: its options, or its button pressed in */
const tool = async (p, id, what) => {
  const t = Date.now(), f = () => p.frames().find((x) => x.url().includes('bimcraft-app')); let on = false;
  await p.evaluate((i) => { const L = window.__a3dT = []; if (!window.__a3dTO) { window.__a3dTO = new MutationObserver(() => document.querySelectorAll('[class*="toast"],[id*="toast"]').forEach((e) => { const s = e.textContent.trim(); if (s && !window.__a3dT.includes(s)) window.__a3dT.push(s); })); window.__a3dTO.observe(document.body, { childList: true, subtree: true, characterData: true }); } window.__a3dCommandRun(i); return L; }, id);
  while (!on && Date.now() - t < 9000) { await w(100); on = !!f() && await f().evaluate((q) => [...document.querySelectorAll('[data-mtool="' + q[0] + '"]')].some((e) => e.getAttribute('aria-pressed') === 'true' || e.classList.contains('active')) || new RegExp(q[1], 'i').test(document.body.innerText), what).catch(() => false); }
  return { on, ms: Date.now() - t, said: (await p.evaluate(() => window.__a3dT)).filter((x) => /wider screen|cannot|first|did not/.test(x)) };
};
for (const [k, o] of [['duct', desk], ['duct-phone', phone]]) part(k, o, async (p, ok, shot) => { let r = await tool(p, 'craft:bim:duct', ['duct', 'where the duct starts']); await shot(k); ok(r.on && r.ms < 6000 && !r.said.length, 'Duct is ready to draw within 6 s', r); console.log('  ' + k + ' ' + r.ms + ' ms'); r = await tool(p, 'craft:bim:mep.equipment', ['equip', 'no such words']); ok(r.on && !r.said.length, 'then Equipment', r); });
for (const [k, o] of [['footing', desk], ['footing-phone', phone]]) part(k, o, async (p, ok, shot) => { const r = await tool(p, 'craft:bim:model.footing', ['footing', 'no such words']); await shot(k); ok(r.on && !r.said.length, 'Footing waits for the building, then starts', r); });
const TABLE = (() => { const s = fs.readFileSync(path.join(root, 'src/js/engine/commands/words.js'), 'utf8'), a = s.indexOf('var BIM_WORDS_NONE'); return new Function(s.slice(a, s.indexOf('/* ---- pure')) + 'return BIM_WORDS')().flatMap((r) => r[1].map((id) => [r[0][0], id])); })();
/* ---- part C: feet and inches, set once ---- */
const units = (p) => p.evaluate(() => ({ key: window.__a3dUnits().key, cc: localStorage.getItem('cc-units') }));
const star = (r) => { try { return JSON.parse(r.cc).star.length; } catch { return null; } };
const setUnit = async (p, k, touch) => { const go = (q) => (touch ? p.tap(q) : p.click(q)); const U = '#a3d-railutil [data-a3drumenu="units"]'; if (!(await p.isVisible(U))) { await go('#a3d-rail .a3d-railmore'); await w(350); } await go(U); await w(350); await go('[data-a3druitem="units:' + k + '"]'); await w(500); };
const field = (f) => '#a3d-propsbody [data-propf="' + f + '"]';
const wallH = (p) => p.evaluate(() => window.__a3dObjects().find((o) => o.bim && o.bim.type === 'wall').bim.height);
const addWall = (p, h) => p.evaluate((x) => { const o = window.__a3dWall([[0, 0], [8, 0]], 0.2, x, 'center', false); window.__a3dSelectFor([o.id || o]); window.__a3dRefreshProps(); }, h);
part('units', desk, async (p, ok, shot) => {
  let u = await units(p); ok(u.key === 'ft-in' && star(u) === 'ft-in', 'a new project in a US English browser is in feet and inches, and says so to the apps', u);
  await addWall(p, 3.8227); await w(300); const H = field('height'); ok(await p.inputValue(H) === "12'-6 1/2\"", 'a 3.8227 m wall reads 12\'-6 1/2"', await p.inputValue(H));
  await p.click(H); await p.keyboard.press('End'); await p.keyboard.type('x'); await p.keyboard.press('Backspace'); await p.keyboard.press('Tab'); await w(300); ok(await wallH(p) === 3.8227, 'left as it was, the model has not moved', await wallH(p));
  await p.fill(H, ''); await p.type(H, '10'); const hint = await p.evaluate(() => (document.getElementById('a3d-unhint') || {}).textContent); ok(hint === "= 0'-10\"", 'as 10 is typed it says 0\'-10"', hint); await shot('units-hint');
  await p.fill(H, ''); await p.type(H, "9' 6"); await p.keyboard.press('Enter'); await w(400); ok(Math.abs(await wallH(p) - 2.8956) < 1e-9, '9\' 6 is 2.8956 m', await wallH(p)); ok(!(await p.$('#a3d-unhint')), 'and the hint goes');
  await p.fill(H, '3 m'); await p.keyboard.press('Enter'); await w(300); ok(await wallH(p) === 3, '3 m is 3 m', await wallH(p)); await p.fill(H, 'high'); await p.keyboard.press('Enter'); await w(300); ok(await wallH(p) === 3, 'a word changes nothing');
  await setUnit(p, 'ft'); u = await units(p); ok(u.key === 'ft' && star(u) === 'ft' && await p.inputValue(H) === '9.84', 'Feet: 9.84', [u, await p.inputValue(H)]);
  await setUnit(p, 'm'); u = await units(p); ok(u.key === 'm' && star(u) === 'm' && await p.inputValue(H) === '3', 'Metres again: 3', [u, await p.inputValue(H)]); await p.reload(); await w(2300); ok((await units(p)).key === 'm', 'and after a reload');
  await p.evaluate(() => localStorage.setItem('cc-units', '{"v":1,"on":{"area":["m2"]},"star":{"length":"m","temperature":"degc"}}')); await setUnit(p, 'ft-in'); ok((await units(p)).cc === '{"v":1,"on":{"area":["m2"]},"star":{"length":"ft-in","temperature":"degc"}}', 'the other units a person starred are kept', (await units(p)).cc);
});
/* what the page writes on its drawings, caught as it is drawn */
const catchText = (p) => p.evaluate(() => { const f = CanvasRenderingContext2D.prototype.fillText; window.__drawn = []; CanvasRenderingContext2D.prototype.fillText = function (t) { window.__drawn.push(String(t)); return f.apply(this, arguments); }; });
part('units-site', desk, async (p, ok, shot) => {
  await catchText(p);
  await p.evaluate(() => { const o = window.__a3dBimSel.objs(); o.push({ id: 'lot', t: 'property', name: 'Lot', layer: '0', pos: [0, 0, 0], y: 0, start: [-10, -10], legs: [{ az: 90, d: 60 }, { az: 180, d: 50 }, { az: 270, d: 60 }, { az: 0, d: 50 }], setbacks: [] }); window.__a3dSelectFor(['lot']); window.__a3dRefreshProps(); });
  await w(400); let t = await p.innerText('#a3d-propsbody'); ok(/196\.85 ft/.test(t) && /32,292/.test(t) && /0\.741/.test(t) && !/\d m\b|m²/.test(t), 'the lot reads in feet, square feet and acres', t.replace(/\s+/g, ' ').slice(0, 500)); await shot('units-lot');
  const S = '#a3d-propsbody [data-propsetback="0"]'; await p.fill(S, "10'"); await p.keyboard.press('Enter'); await w(300); const sb = await p.evaluate(() => window.__a3dBimSel.objs().find((o) => o.id === 'lot').setbacks); ok(Math.abs(sb[0] - 3.048) < 1e-9, 'a 10\' setback is 3.048 m', sb);
  await p.evaluate(() => { window.__a3dMn.add(); }); await w(700); const bar = await p.evaluate(() => (document.getElementById('a3d-path') || document.querySelector('[class*="a3d-pb"]') || { innerText: '' }).innerText.replace(/\s+/g, ' ')); ok(/ft²/.test(bar) && !/m²/.test(bar), 'the path counts in square feet', bar);
  await p.evaluate(() => { window.__drawn.length = 0; const d = window.__a3dCreateDim([0, 0], [3.8227, 0], [1, 2]); window.__a3dSelectFor([]); window.__a3dRefreshProps(); return !!d; }); await w(500); const D = await p.evaluate(() => [...new Set(window.__drawn)]); ok(D.includes("12'-6 1/2\""), 'a dimension is drawn 12\'-6 1/2"', D.slice(0, 20)); ok(D.some((x) => /196\.85 ft/.test(x)), 'and the lot\'s lines in feet', D.slice(0, 20)); await shot('units-drawn');
});
part('units-type', desk, async (p, ok, shot) => {
  await p.evaluate(() => window.__a3dRunCmd('line')); await w(500); const c = await p.evaluate(() => { for (let y = innerHeight * 0.55; y < innerHeight; y += 20) for (let x = innerWidth * 0.45; x < innerWidth * 0.7; x += 20) if (document.elementFromPoint(x, y).tagName === 'CANVAS') return { x, y }; });
  await p.mouse.move(c.x, c.y); await p.mouse.click(c.x, c.y); await w(250); await p.mouse.move(c.x + 160, c.y, { steps: 6 }); await w(200);
  await p.keyboard.type("12'6-1/2\""); await w(250); const h = await p.evaluate(() => window.__a3dTyping()); ok(h.buf === "12'6-1/2\"", 'the feet and inch marks are taken while drawing', h); await shot('units-type');
  await p.keyboard.press('Enter'); await w(250); const L = await p.evaluate(() => { const q = window.__a3dSkPts(); return q && q.length === 2 ? Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) : q; }); ok(Math.abs(L - 3.8227) < 1e-6, 'the line is 3.8227 m long', L);
});
const E02 = fs.readFileSync(path.join(root, 'docs/research/experiments/v374-work-by-role/e02-units.mjs'), 'utf8').split('\n'), shown = E02.slice(E02.findIndex((x) => x.startsWith('const seen')), E02.findIndex((x) => x.startsWith('async function run'))).join('\n').replace('const seen =', '').replace(/;\s*$/, '');
/* our unit first, then the app: it opens in it */
const says = { bimcraft: [/model-units=ftin/, /model-units=m"/], civilcraft: [/units=ft/, /units=m"/], modelcraft: [/ft-in|ftin/i, /=m"|:m"/], takeoffcraft: [/^"ft-in"$/, /^"m"$/], markupcraft: [/ft/i, /=m"|:m"/i] };
for (const a of Object.keys(says)) for (const k of [0, 1]) part('units-' + a + (k ? '-m' : '-ft'), desk, async (p, ok) => {
  if (a === 'bimcraft') await p.evaluate(() => localStorage.setItem('bimcraft.model.units', 'mm'));   /* a unit once chosen in BIM's own bar */
  await setUnit(p, 'm'); if (!k) await setUnit(p, 'ft-in'); await p.evaluate((q) => document.querySelector(q).click(), tab(a)); await opened(p, a); const f = p.frames().find((x) => x.url().includes(a + '-app')); let t = 'no page';
  /* Takeoff names no unit on its page: its lengths follow this value (settings-ui.js, lenMode) */
  const now = async () => JSON.stringify(await f.evaluate(a === 'takeoffcraft' ? "import(document.querySelector('script[type=module][src]').src.replace(/[^\/]*$/, '') + 'unit-prefs.js').then((m) => m.starOf('length'))" : '(' + shown + ')()'));
  for (let i = 0; f && i < 24; i++) { t = await now().catch(String); if (says[a][k].test(t)) break; await w(250); } ok(says[a][k].test(t), a + ' opens in ' + (k ? 'metres' : 'feet'), t);
  if (k || a !== 'bimcraft') return; await setUnit(p, 'm'); await w(800); const n = await now(); ok(says[a][1].test(n), 'and follows while it is open', n);
});
part('units-gb', { ...desk, locale: 'en-GB' }, async (p, ok) => { const u = await units(p); ok(u.key === 'm' && star(u) === 'm', 'a new project in a British browser is in metres', u); });
/* a project made and saved by the build before this part, then opened by this one */
part('units-old', desk, async (p, ok) => {
  const old = execFileSync('git', ['show', 'efce23cd:canvas_v10.html'], { cwd: root, maxBuffer: 3e7 }), at = url.replace('canvas_v10', 'before'), c2 = await b.newContext(desk); await c2.route('**/before.html', (r) => r.fulfill({ contentType: 'text/html', body: old })); p = await c2.newPage();
  await p.goto(at); await w(2300); await addWall(p, 3.8227); await p.evaluate(() => { const d = window.__a3dDocs; window.__a3dTestObjSet(window.__a3dObjects()[0].id, 'name', 'Old wall'); window.__a3dRunCmd('save'); return d.list(); }); await w(1500);
  await p.goto(url); await w(2500); await p.evaluate(() => { const o = window.__a3dObjects().find((x) => x.name === 'Old wall'); window.__a3dSelectFor([o.id]); window.__a3dRefreshProps(); });
  const u = await units(p); ok(u.key === 'm' && u.cc === null, 'a project of today\'s build stays in metres and leaves the apps\' unit alone', u); ok(await p.inputValue(field('height')) === '3.823' && await wallH(p) === 3.8227, 'its wall reads 3.823 as before', await p.inputValue(field('height')));
  await p.evaluate(() => { const d = window.__a3dDocs; d.activate(d.create()); }); await w(900); const n = await units(p); ok(n.key === 'ft-in' && star(n) === 'ft-in', 'a new one beside it is in feet and inches', n); await c2.close();
});
part('units-phone', phone, async (p, ok, shot) => {
  await addWall(p, 3); await w(300); await p.tap('.a3d-rdrawerbtn'); await w(700); const H = field('height'); await p.locator(H).scrollIntoViewIfNeeded(); await p.tap(H); await p.fill(H, ''); await p.type(H, '10\u2019 6\u201d'); await w(200); await shot('units-phone');
  const r = await p.evaluate(() => { const e = document.getElementById('a3d-unhint'), b = e && e.getBoundingClientRect(); return e && { t: e.textContent, in: b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight }; }); ok(!!r && r.in && r.t === "= 10'-6\"", 'a phone\'s curly marks are read, and it says so on the screen', r);
  await p.keyboard.press('Enter'); await w(300); ok(Math.abs(await wallH(p) - 3.2004) < 1e-9, 'the wall is 10\' 6" high', await wallH(p)); ok(await p.evaluate((q) => { const e = document.querySelector(q); return e.scrollWidth <= e.clientWidth + 1; }, H), 'the field shows all of it');
});
/* ---- run ---- */
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), url = 'http://127.0.0.1:' + srv.address().port + '/canvas_v10.html';
const todo = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PARTS); let bad = 0;
async function run(n) {
  const out = [n], P = PARTS[n], c = await b.newContext(P.o), p = await c.newPage(), errs = []; p.setDefaultTimeout(9000); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  const ok = (v, s, x) => { out.push((v ? '  ok    ' : '  FAIL  ') + s + (v || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!v) bad++; }, shot = (s) => (shots ? p.screenshot({ path: path.join(shots, 'v374-' + s + '.png') }) : null);
  try { await p.goto(url); await w(2300); await P.f(p, ok, shot); } catch (e) { ok(false, 'ran to its end', String(e).slice(0, 300)); }
  ok(!errs.length, 'no page errors', errs.slice(0, 3)); await c.close(); console.log(out.join('\n'));
}
await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => { for (let n; (n = todo.shift());) await run(n); }));
await b.close(); srv.close(); console.log(bad ? bad + ' check(s) failed' : 'all checks passed'); process.exit(bad ? 1 : 0);
