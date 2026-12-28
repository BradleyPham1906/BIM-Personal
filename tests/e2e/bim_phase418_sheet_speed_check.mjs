/* Sheets that stay quick: a change on the paper draws no view of the model again, and a page's picture in the list does not go blank.
   node tests/e2e/bim_phase418_sheet_speed_check.mjs */
import { open, w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town } from './helpers/masses.mjs';
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m + (x !== undefined ? '  ' + JSON.stringify(x) : '')); };
const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(8000);
const at = (x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const click = async (x, y, o) => { const q = await at(x, y); await p.mouse.move(q[0], q[1], { steps: 2 }); await p.mouse.click(q[0], q[1], o); await w(120); };
const tool = async (s) => { await p.keyboard.type(s); await p.keyboard.press('Enter'); await w(150); };
const sheet = async () => { await p.evaluate(() => window.__a3dLayoutNew()); await w(700); await p.keyboard.press('Escape'); await w(200); };
const view = async (a, b, i) => { await tool('mv'); await click(...a); await click(...b); await w(300); await p.locator('#a3d-ltmenu button').nth(i).click(); await w(700); };
/* 48 masses, three sheets of four views each */
const L = []; for (let i = 0; i < 48; i++) L.push([(i % 8) * 22, Math.floor(i / 8) * 26, 16, 18, 9 + (i % 5) * 4, 0]);
await town(p, L);
await p.locator('#a3d-path [data-pa="present"]').click(); await w(900);
for (let s = 0; s < 3; s++) { await sheet(); await view([30, 25], [215, 125], 0); await view([225, 25], [410, 125], 1); await view([30, 135], [215, 220], 2); await view([225, 135], [410, 220], 3); }
await w(3000);
await p.evaluate(() => {
  const C = window.__cnt = { png: 0, pngMs: 0, blank: 0, long: 0, worst: 0 }, u = HTMLCanvasElement.prototype.toDataURL, F = Document.prototype.open;
  HTMLCanvasElement.prototype.toDataURL = function () { const t = performance.now(), r = u.apply(this, arguments); C.png++; C.pngMs += performance.now() - t; return r; };
  document.querySelectorAll('iframe[data-prpbframe]').forEach((f) => { const o = f.contentDocument.open; f.contentDocument.open = function () { C.blank++; return o.apply(this, arguments); }; });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { C.long += e.duration; C.worst = Math.max(C.worst, e.duration); })).observe({ type: 'longtask' });
});
const measure = async (m, f) => { await p.evaluate(() => Object.keys(window.__cnt).forEach((k) => { window.__cnt[k] = 0; })); await f(); await w(3500); const r = await p.evaluate(() => Object.fromEntries(Object.entries(window.__cnt).map(([k, v]) => [k, Math.round(v)]))); console.log('     ' + m, JSON.stringify(r)); return r; };
await p.evaluate(() => { window.__img = document.querySelector('.a3d-ldr .a3d-clb-dmap img'); });
let r = await measure('words written on a sheet', async () => { await tool('t'); await click(100, 240); await p.keyboard.insertText('Note'); await p.keyboard.press('Enter'); });
ok(r.png === 0, 'words written on a sheet draw no view again'); ok(r.blank === 0, 'and blank no picture in the list'); ok(await p.evaluate(() => window.__img.isConnected), 'the picture of a view stays the one on the screen');
r = await measure('a text chosen', async () => { await click(103, 241); }); ok(r.png === 0, 'a text chosen draws no view again');
r = await measure('a text moved', async () => { const a = await at(103, 241), b = await at(140, 246); await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...b, { steps: 6 }); await p.mouse.up(); }); ok(r.png === 0, 'a text moved draws no view again');
r = await measure('a view chosen and nudged', async () => { await click(120, 25); await p.keyboard.press('ArrowRight'); }); ok(r.png === 0, 'a view moved on the paper is not drawn again'); ok(r.blank === 0, 'and its page is not blank in the list');
r = await measure('undo', async () => { await p.keyboard.press('Control+z'); }); ok(r.png === 0, 'nor by undoing that');
/* still live: the model changed, the views follow */
const src = () => p.evaluate(() => [...document.querySelectorAll('.a3d-ldr .a3d-clb-dmap img')].map((e) => e.src.length + e.src.slice(-60)).join());
const s0 = await src(); r = await measure('a building made taller', async () => { await p.evaluate(() => { const o = window.__a3dState().objs.filter((q) => q.t === 'solid')[0], m = JSON.parse(JSON.stringify(window.__a3dObjSnapshot(o.id).mesh)); m.v = m.v.map((v) => [v[0] * 1.6, v[1] * 3, v[2]]); window.__a3dTestObjSet(o.id, 'mesh', m); window.__a3dTitleBlockSet({ project: 'P', client: '', drawnBy: '', checkedBy: '' }); });
await tool('t'); await click(200, 245); await p.keyboard.insertText('More'); await p.keyboard.press('Enter'); }); ok(s0 !== await src(), 'the building changed, the views on the sheet with it'); ok(r.png > 0 && r.png <= 16 && r.blank === 0, 'each view drawn, no page blank');
await shot('speed'); ok(!errs.length, 'no errors on the page', errs); await close();
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
