/* V414: the Layers panel, one list and one pick; an object's row has a layer's controls (docs/work-orders/v414/SPEC.md).
   node tests/e2e/bim_phase414_layers_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { open, w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town, on } from './helpers/masses.mjs';
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m + (!c && x !== undefined ? '  ' + JSON.stringify(x) : '')); };
const lit = (p) => p.evaluate(() => Array.from(document.querySelectorAll('.a3d-lylist .sel')).map((e) => e.getAttribute('data-lyid') || e.getAttribute('data-lyobj') || e.getAttribute('data-lyres')));
const obj = (p, id) => p.evaluate((i) => window.__a3dObjSnapshot(i), id);
async function layers(p, L) {
  const ids = await town(p, L);
  if (!(await p.locator('.a3d-lyp').isVisible())) { await p.locator('#a3d-rail .a3d-railbtn[data-tab="layers"]').click(); await w(400); }
  const lay = (await obj(p, ids[0])).layer;
  if (!(await p.locator('[data-lyobj="' + ids[0] + '"]').count())) { await p.locator('[data-lytog="' + lay + '"]').click(); await w(250); }
  return { ids, lay };
}
const row = (id) => '[data-lyobj="' + id + '"]';
const parts = {
  async pick() {
    const { page: p, errs, shot, close } = await open(), { ids, lay } = await layers(p, [[-30, 0, 18, 12, 9], [10, 0, 18, 12, 15]]), [a, b] = ids;
    let s = await lit(p); ok(!s.length, 'nothing pressed: no row is lit', s);
    await p.locator(row(a) + ' .a3d-lynm').click(); await w(250); s = await lit(p); await shot('pick_object'); ok(s.join() === a, 'an object pressed: its row alone is lit', s);
    await p.locator('.a3d-lyrow[data-lyid="' + lay + '"] .a3d-lynm').click(); await w(250); s = await lit(p); await shot('pick_layer'); ok(s.join() === lay, 'its layer pressed: the layer alone is lit', s);
    const q = await on(p, b); await p.mouse.click(...q); await w(400); s = await lit(p); ok(s.join() === b, 'chosen in the drawing: that object alone', s);
    await p.locator('[data-lyact="del"]').click(); await w(400);
    ok(!(await obj(p, b)) && !!(await obj(p, a)) && await p.locator('.a3d-lyrow[data-lyid="' + lay + '"]').count() === 1, 'Delete takes the object and leaves its layer');
    await p.keyboard.press('Control+z'); await w(400); ok(!!(await obj(p, b)), 'undo brings it back');
    await p.locator('[data-lyact="new"]').click(); await w(300); await p.keyboard.press('Enter'); await w(300);
    const made = (await lit(p))[0], n = await p.locator('.a3d-lyrow').count(); ok(!!made && made !== lay, 'a new layer is the pick', made);
    await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('Delete'); await w(300);
    ok(await p.locator('.a3d-lyrow').count() === n - 1 && !!(await obj(p, a)) && !!(await obj(p, b)), 'the Delete key takes the layer picked, and no object');
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async rows() {
    const { page: p, errs, shot, close } = await open(), { ids, lay } = await layers(p, [[-30, 0, 18, 12, 9], [10, 0, 18, 12, 15]]), [a, b] = ids, before = await on(p, a);
    const col = await p.evaluate(({ r, l }) => { const x = (q) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().left) : null; }, L = '.a3d-lyrow[data-lyid="' + l + '"] '; return [x(L + '[data-lyon]'), x(r + ' [data-lyoon]'), x(L + '[data-lylock]'), x(r + ' [data-lypin]')]; }, { r: row(a), l: lay });
    ok(col[0] !== null && col[0] === col[1] && col[2] !== null && col[2] === col[3], 'the eye and the lock stand in the layers\' columns', col);
    await p.locator(row(a) + ' [data-lyocol]').evaluate((e) => { e.value = '#d0342c'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); await w(400); await shot('row_colour');
    ok((await obj(p, a)).col === '#d0342c' && (await obj(p, b)).col !== '#d0342c', 'a colour from its row, for it alone');
    const hit = () => p.evaluate(([x, y]) => { const r = document.getElementById('a3d-canvas').getBoundingClientRect(); return (window.__a3dHitAt ? window.__a3dHitAt(x - r.x, y - r.y) : null); }, before);
    const px = async () => { const s = await p.screenshot({ clip: { x: before[0] - 3, y: before[1] - 3, width: 6, height: 6 } }); return s.toString('base64'); };
    const p0 = await px(); await p.locator(row(a) + ' [data-lyoon]').click(); await w(500); const p1 = await px(); await shot('row_hidden');
    ok(p0 !== p1 && (await obj(p, a)).off === true && await p.locator(row(a) + '.dim').count() === 1, 'its eye hides it in the drawing, its row dims', [await hit()]);
    await p.mouse.click(...before); await w(300); ok((await lit(p)).indexOf(a) < 0, 'hidden, it is not caught by a click');
    await w(1500); await p.reload(); await p.waitForFunction(() => window.__a3dPath, null, { timeout: 60000 }); await p.evaluate(() => window.__a3dEnter && window.__a3dEnter()); await w(1500);
    ok((await obj(p, a) || {}).off === true, 'saved: still hidden after a reload', await obj(p, a) && (await obj(p, a)).off);
    if (!(await p.locator(row(a)).count())) { await p.locator('#a3d-rail .a3d-railbtn[data-tab="layers"]').click().catch(() => 0); await w(300); if (!(await p.locator(row(a)).count())) await p.locator('[data-lytog="' + lay + '"]').click(); await w(300); }
    await p.locator(row(a) + ' [data-lyoon]').click(); await w(400); ok(!(await obj(p, a)).off, 'its eye again brings it back');
    await p.locator(row(a) + ' [data-lypin]').click(); await w(300); ok((await obj(p, a)).locked === true && await p.locator(row(a) + ' [data-lypin][aria-pressed="true"], ' + row(a) + ' [data-lypin].on').count() === 1, 'its lock');
    await p.locator(row(b) + ' .a3d-lynm').dblclick(); await w(300); await p.keyboard.type('North tower'); await p.keyboard.press('Enter'); await w(300); ok((await obj(p, b)).name === 'North tower', 'a double-click renames it', (await obj(p, b)).name);
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async list() {
    const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(6000); const { ids, lay } = await layers(p, [[0, 0, 18, 12, 9]]);
    ok(await p.locator('.a3d-lyp .a3d-lysec, .a3d-lyp .a3d-lyhint').count() === 0, 'no Analysis or Data under the list when there are none');
    await p.evaluate(() => { window.__a3dSelectFor([]); window.__a3dSetPropTab('site'); window.__a3dRefreshProps(); });
    for (const [k, v] of [['sunlat', '39.95'], ['sunlon', '-75.16'], ['suntz', '-5'], ['sundate', '2026-06-21']]) { await p.evaluate(([f, x]) => { const e = document.querySelector('[data-propmodel="' + f + '"]'); if (!e) return; e.value = x; e.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]); await w(150); }
    const sun = await p.evaluate(() => (window.__a3dSunHours({ margin: 25, cell: 2 }) || {}).error || ''); await w(400); ok(!sun, 'sun hours ran', sun);
    const rid = 'res:' + await p.evaluate(() => window.__a3dResultLayerAdd('sunhours')); await p.evaluate(() => window.__a3dDataAdd('https://data.example.org/zoning.geojson', 'Zoning', '#aa3377').catch(() => 0)); await w(600);
    const kinds = await p.evaluate(() => Array.from(document.querySelectorAll('.a3d-lylist [data-lykind]')).map((e) => e.getAttribute('data-lykind'))); await shot('one_list'); ok(kinds.join() === 'analysis,data', 'a result and a data layer are rows of the one list', kinds);
    await p.locator(row(ids[0]) + ' .a3d-lynm').click(); await w(250);
    await p.locator('[data-lyres="' + rid + '"] .a3d-lynm').click(); await w(300); let s = await lit(p); ok(s.join() === rid, 'a result pressed is the one pick', s);
    await p.locator('[data-lyact="del"]').click(); await w(300); ok(await p.locator('[data-lyres="' + rid + '"]').count() === 0 && !!(await obj(p, ids[0])) && await p.locator('.a3d-lyrow[data-lyid="' + lay + '"]').count() === 1, 'Delete takes the result, not a layer or an object');
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async phone() {
    const { page: p, errs, shot, close } = await open({ ...devices['Pixel 7'] });
    await p.evaluate(() => { window.__a3dColumnAt([0, 0], 0, 6, 6, 15); }); await w(300); await p.evaluate(() => document.querySelector('#a3d-rail [data-tab="layers"]').click()); await w(500);
    if (!(await p.locator('.a3d-lyobj').count())) { await p.evaluate(() => { const o = window.__a3dState().objs[0]; document.querySelector('[data-lytog="' + window.__a3dObjSnapshot(o.id).layer + '"]').click(); }); await w(300); } await shot('phone');
    const m = await p.evaluate(() => { const L = document.querySelector('.a3d-lylist'), h = (q) => Array.from(L.querySelectorAll(q)).map((e) => Math.round(e.getBoundingClientRect().height)); return { over: L.scrollWidth - L.clientWidth, rows: h('.a3d-lyrow,.a3d-lyobj'), eyes: h('[data-lyon],[data-lyoon]') }; });
    ok(m.over <= 0 && Math.min(...m.rows) >= 40 && Math.min(...m.eyes) >= 32, 'on a phone: rows and eyes for a finger, nothing wider than the panel', m);
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
};
const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts);
await Promise.all([0, 1].map(async () => { while (want.length) { const n = want.shift(); try { await parts[n](); } catch (e) { bad++; console.log('FAIL ' + n + ' stopped: ' + String(e.message).slice(0, 300)); } } }));
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
