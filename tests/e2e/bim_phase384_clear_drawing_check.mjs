/* bim_phase384_clear_drawing_check.mjs -- V384 (docs/work-orders/v384/SPEC.md): floor lines, colour by use, quiet streets, the new building in view, one card at a time.
     node tests/e2e/bim_phase384_clear_drawing_check.mjs [part ...]      SHOTS=dir keeps the pictures. The City's answers are the recorded ones: no internet. */
import { w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town as build, solids, sel, ws, box, runParts } from './helpers/masses.mjs';
import { LOTS, answer } from '../unit/helpers/philadelphia.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; }, clear = (p, id) => p.evaluate((i) => window.__a3dClear(i), id), seen = (p, s) => p.locator(s).isVisible().catch(() => false);
const set = (p, id, k, v) => p.evaluate((a) => window.__a3dTestObjSet(...a), [id, k, v]), snap = (p, id) => p.evaluate((i) => window.__a3dObjSnapshot(i), id), fit = (p) => p.evaluate(() => window.__a3dRunAct('v:fit'));
/* the colours down a line of the page, [r, g, b] a pixel */
const down = async (p, x, y0, y1) => { const b = (await p.screenshot({ clip: { x: Math.round(x), y: Math.round(y0), width: 1, height: Math.max(1, Math.round(y1 - y0)) } })).toString('base64'); return p.evaluate(async (s) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data, o = []; for (let k = 0; k < d.length; k += 4) o.push([d[k], d[k + 1], d[k + 2]]); return o; }, b); };
/* how many dark lines cross it, its ends left out */
const lines = (P) => { const L = P.map((c) => c[0] + c[1] + c[2]), m = L.slice().sort((a, b) => a - b)[L.length >> 1]; let n = 0, was = false; for (let i = 3; i < L.length - 3; i++) { const d = L[i] < m * 0.88; if (d && !was) n++; was = d; } return n; };
const face = async (p, id) => { const B = await box(p, id), x = (B[0][0] + B[0][1]) / 2 + 1, z = B[2][1]; return [await ws(p, [x, B[1][1], z]), await ws(p, [x, B[1][0], z])]; };
const town = async (p, ...x) => { await p.evaluate(() => window.__a3dSetUnits('m')); return build(p, ...x); };

part('floors', async (p, ok, shot) => {
  const L = await town(p, [[0, 0, 24, 16, 31], [44, 0, 14, 14, 12.4], [0, 28, 24, 10, 15.5]], { view: 'v:front' }), use = (await snap(p, L[0])).usage; ok(!!use, 'a drawn mass has a use');
  await sel(p, []); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(500); let c = await clear(p, L[1]); ok(c.ftf > 0 && c.shown && c.lines > 0 && c.edges === 12, 'it has floors, and twelve edges', c);
  const n = Math.round(12.4 / c.ftf); let F = await face(p, L[1]), P = await down(p, F[0][0], F[0][1], F[1][1]); await shot('floors-front'); ok(lines(P) === n - 1, 'the drawing shows a line between every two storeys', [lines(P), n]);
  const A = await face(p, L[0]), top = await ws(p, [1, 15.5, 33]); P = await down(p, A[0][0], A[0][1], top[1] - 4); ok(lines(P) === Math.round(31 / c.ftf) - Math.round(15.5 / c.ftf) - 1, 'the tower behind shows its own only above the one in front', lines(P));
  await set(p, L[1], 'usage', null); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(300); P = await down(p, F[0][0], F[0][1], F[1][1]); ok(lines(P) === 0 && (await clear(p, L[1])).ftf === 0, 'with no use, no floors', lines(P)); await set(p, L[1], 'usage', use);
  await p.evaluate(() => { window.__a3dCommandRun('act:v:top'); }); await w(600); ok(!(await clear(p, L[1])).shown, 'from straight above they are left out'); await p.evaluate(() => window.__a3dCommandRun('act:v:iso')); await w(600); await fit(p); await w(300); await shot('floors-3d');
  const was = await snap(p, L[0]); ok(!Object.keys(was.mesh).some((k) => k[0] === '_'), 'nothing of it is stored with the mass', Object.keys(was.mesh));
});
part('uses', async (p, ok, shot) => {
  const L = await town(p, [[-20, 0, 14, 14, 9.3], [6, 0, 14, 14, 12.4]]), col = async (i) => (await snap(p, L[i])).col, U = () => p.evaluate(() => window.__a3dMn.list().map((m) => m.usage));
  const was = await col(0); ok((await clear(p)).key.length === 0, 'one use: no key', (await clear(p)).key); await p.keyboard.press('Escape'); await sel(p, [L[0]]); await w(300); const s = p.locator('#a3d-path [data-pa="mass"]'); await s.click(); await w(300);
  await p.locator('#a3d-pacard [data-mn="use"]').selectOption({ label: 'Office' }); await w(500); const now = await col(0); ok(now !== was && now === await p.evaluate(() => window.__a3dClear().key.find((k) => k.name === 'Office').col), 'given another use, it takes that colour', [was, now, await U()]);
  ok((await clear(p)).key.length === 2, 'and the key names both'); await p.keyboard.press('Escape'); await sel(p, []); await w(300); await shot('uses');
  const K = () => p.evaluate(() => { const L = window.__a3dLensLegend(), c = document.getElementById('a3d-canvas').getBoundingClientRect(), n = document.getElementById('a3d-cnums').getBoundingClientRect(); return { rows: L && L.blocks[0].rows.map((r) => r.name).sort().join(), top: L && L.box[1] + c.top, nums: n.bottom }; }); let k = await K();
  ok(/Office/.test(k.rows) && k.rows.split(',').length === 2 && k.top >= k.nums, 'the key is on the drawing, below the numbers', k); await p.setViewportSize({ width: 620, height: 800 }); await w(700); k = await K(); ok(k.top >= k.nums, 'on a narrow screen as well', k); await shot('uses-narrow'); await p.setViewportSize({ width: 1440, height: 900 }); await w(500); 
  await p.keyboard.press('Control+z'); await w(400); ok(await col(0) === was, 'Undo gives the colour back', await col(0));
  await set(p, L[1], 'col', '#335577'); await sel(p, [L[1]]); await w(200); await s.click(); await w(300); await p.locator('#a3d-pacard [data-mn="use"]').selectOption({ label: 'Office' }); await w(400); ok(await col(1) === '#335577', 'a colour a person chose stays', await col(1));
  await p.keyboard.press('Escape'); await p.evaluate(() => window.__a3dLens('usage')); await w(200); ok((await p.evaluate(() => window.__a3dLens())).by === 'usage', 'Colour by still works'); await p.evaluate(() => window.__a3dLens(''));
});
part('streets', async (p, ok, shot) => {
  const L = await town(p, [[0, 0, 14, 14, 9.3], [40, 0, 60, 8, 0.1], [0, 40, 60, 8, 0.1]], { view: 'v:top' });
  for (const id of L.slice(1)) { await set(p, id, 'usage', null); await set(p, id, 'context', { kind: 'roads', use: 'car' }); await set(p, id, 'col', '#6e737a'); } await p.evaluate(() => { window.__a3dTiles.site(39.96, -75.17); window.__a3dRunAct('v:fit'); });
  ok((await clear(p, L[1])).street === 1, 'without a map a street is whole'); await w(300); const at = await ws(p, [55, .1, 1]), dark = (await down(p, at[0], at[1], at[1] + 2))[0]; await p.evaluate(() => window.__a3dMapSet('style', 'street')); await w(800); const c = await clear(p, L[1]); ok(c.map && c.street < 0.5, 'over a map it is see-through', c);
  const q = await ws(p, [55, .1, 1]), thin = (await down(p, q[0], q[1], q[1] + 2))[0]; await shot('streets'); ok(dark.some((x, i) => Math.abs(x - thin[i]) > 12), 'and is drawn so', [dark, thin]); ok((await clear(p, L[0])).street === 1, 'a mass is not');
  await p.mouse.click(q[0] + 12, q[1]); await w(300); ok((await p.evaluate(() => window.__a3dState().sel)) === L[1], 'a press selects it'); await p.mouse.move(q[0], q[1] - 200); await w(200); const on = (await down(p, q[0], q[1], q[1] + 2))[0]; ok(on.some((x, i) => Math.abs(x - thin[i]) > 25), 'selected, it is drawn whole', [thin, on]);
});
const lot = async (p) => { await p.route(/arcgis|opentopodata|usgs|overpass|openstreetmap|nominatim|timeapi|phila\.gov|nationalmap/i, async (r) => { const b = await Promise.resolve(answer(r.request().url(), r.request().postData())).catch(() => null); return b ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: typeof b === 'string' ? b : JSON.stringify(b) }) : r.abort(); }); await p.evaluate(async (at) => { window.__a3dTiles.site(at[0], at[1]); return window.__a3dLots.from(null); }, LOTS.find((l) => l.code === 'CMX-2').at); await p.locator('#a3d-lots [data-slt="use"]').click(); await w(900); };
const cards = async (p, ok, shot, phone) => {
  await lot(p); ok(await seen(p, '#a3d-lots') && (await clear(p)).card === 'open', 'the lot is used and its card is open'); await shot('card-lot'); const step = async (k) => { await p.locator(phone ? '#a3d-path [data-pa="all"]' : '#a3d-path [data-pa="' + k + '"]').click(); await w(350); };
  await step('mass'); ok(!(await seen(p, '#a3d-lots')) && await seen(p, '#a3d-pacard'), 'another step\'s card folds it away'); await p.locator('#a3d-pacard button', { hasText: 'Draw a mass' }).first().click(); await w(900); await shot('card-mass');
  const id = (await solids(p))[0], B = await box(p, id), a = await ws(p, [B[0][0], B[1][0], B[2][0]]), b = await ws(p, [B[0][1], B[1][0], B[2][1]]), V = p.viewportSize(); ok(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) > 0.25 * Math.min(V.width, V.height) * 0.7 && [a, b].every((q) => q[0] > 0 && q[0] < V.width && q[1] > 0 && q[1] < V.height), 'the new mass is in view, and not small', [a, b]);
  ok(await seen(p, '#a3d-pacard') && !(await p.evaluate(() => document.body.classList.contains('a3d-cs-props'))), 'the step\'s card is open and Properties waits'); await step('mass'); if (!phone) ok(await p.evaluate(() => document.body.classList.contains('a3d-cs-props')), 'the card shut, Properties comes for the mass');
  if (phone) { await step('site'); const t = p.locator('#a3d-pacard button', { hasText: 'About this lot' }); await t.click(); } else { await step('site'); await shot('card-site'); await p.locator('#a3d-pacard button', { hasText: 'About this lot' }).click(); } await w(400);
  ok(await seen(p, '#a3d-lots') && !(await seen(p, '#a3d-pacard')), 'About this lot brings the card back');  await p.locator('#a3d-lots [data-slt="close"]').click(); await w(300); ok(!(await seen(p, '#a3d-lots')) && (await clear(p)).card === 'folded', 'Done folds it'); await sel(p, [id]); await step('mass'); await p.keyboard.press('Escape'); await w(300); ok(!(await seen(p, '#a3d-pacard')), 'Escape lets go of the mass and shuts the card with it');
};
part('cards', (p, ok, shot) => cards(p, ok, shot, false));
part('phone', (p, ok, shot) => cards(p, ok, (n) => shot('phone-' + n), true), devices['iPhone 13']);
part('view', async (p, ok, shot) => {
  await town(p, [[0, 0, 14, 14, 9.3]]); const cam = () => p.evaluate(() => { const c = window.__a3dState().cam; return [c.tx, c.tz, c.dist].map((x) => Math.round(x * 100)); }), menu = async () => { await p.keyboard.press('Shift+F10'); await w(250); await p.locator('#a3d-objmenu button', { hasText: /Draw (a|another) mass/ }).first().click(); await w(700); await p.keyboard.press('Escape'); await w(200); await sel(p, []); };
  for (let i = 0; i < 5; i++) { await p.locator('button[aria-label="Zoom Out"]').first().click(); await w(40); } await w(300); let a = await cam(); await menu(); ok(JSON.stringify(a) === JSON.stringify(await cam()), 'one that is seen well does not move the view', [a, await cam()]);
  for (let i = 0; i < 14; i++) { await p.locator('button[aria-label="Zoom Out"]').first().click(); await w(40); } await w(300); a = await cam(); await menu(); const b = await cam(); ok(b[2] < a[2] * 0.8, 'one that is small is zoomed to', [a, b]); await shot('view');
  const last = (await solids(p)).pop(), B = await box(p, last), s = await ws(p, [B[0][0], B[1][1], B[2][0]]); ok(s[0] > 0 && s[0] < 1440 && s[1] > 50 && s[1] < 870, 'and is on the drawing', s)
});
part('speed', async (p, ok) => {
  const L = Array.from({ length: 100 }, (_, i) => [(i % 10) * 34, ((i / 10) | 0) * 26, 20 + i % 3, 12 + i % 4, 24 + i % 7]), ids = await town(p, L); await sel(p, []); await fit(p); await w(300); ok((await clear(p, ids[55])).lines > 0, 'a hundred masses with their floors');
  const c = await p.evaluate(() => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(); return [q.x + q.width * .3, q.y + q.height * .8]; }); await p.mouse.move(c[0], c[1]); await p.keyboard.down('Shift'); await p.mouse.down({ button: 'middle' });
  await p.evaluate(() => { const T = window.__T = []; let l = performance.now(); (function f() { const n = performance.now(); T.push(n - l); l = n; if (window.__T) requestAnimationFrame(f); })(); }); for (let i = 1; i <= 120; i++) { await p.mouse.move(c[0] + 2 * i, c[1] - i % 40); await w(8); }
  const T = await p.evaluate(() => { const x = window.__T.slice(1); window.__T = null; return x; }); await p.mouse.up({ button: 'middle' }); await p.keyboard.up('Shift'); const S = T.slice().sort((x, y) => x - y), late = T.filter((x) => x > 33.4).length;
  console.log('  frames ' + T.length + ', middle ' + S[S.length >> 1].toFixed(1) + ' ms, slowest ' + S[S.length - 1].toFixed(1) + ' ms, over 33 ms ' + late); ok(late <= T.length * 0.05, '95 of 100 frames under 33 ms while the view turns', [T.length, late]);
});
await runParts(PARTS);
