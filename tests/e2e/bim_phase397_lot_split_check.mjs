/* bim_phase397_lot_split_check.mjs -- V397 (docs/work-orders/v397/SPEC.md): the lot split into smaller lots from the Site step, and split again when it changes.
     node tests/e2e/bim_phase397_lot_split_check.mjs [part ...]      SHOTS=dir keeps the pictures. The City's answers are the recorded ones: no internet. */
import { w, devices, toasts } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { runParts, sel, town, ws } from './helpers/masses.mjs';
import { LOTS, answer } from '../unit/helpers/philadelphia.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; }, rec = (p) => p.evaluate(() => window.__a3dLotSplit.rec()), undo = (p) => p.evaluate(() => window.__a3dUndoDepth());
const objs = (p) => p.evaluate(() => window.__a3dState().objs.map((o) => window.__a3dObjSnapshot(o.id))), lots = async (p) => (await objs(p)).filter((o) => o.part), way = async (p) => (await objs(p)).find((o) => o.parking === 'way');
const step = async (p, phone) => { if (!(await p.locator('#a3d-pacard').count())) await p.locator(phone ? '#a3d-path [data-pa="all"]' : '#a3d-path [data-pa="site"]').first().click(); await w(350); };
const card = (p) => p.locator('#a3d-pacard .a3d-lsc').innerText(), press = async (p, t) => { await p.locator('#a3d-pacard .a3d-lsc button', { hasText: t }).first().click(); await w(700); };
const plan = async (p) => { await p.evaluate(() => window.__a3dCommandRun('act:v:top')); await w(900); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(700); };
const field = async (p, k, v) => { const f = p.locator('#a3d-pacard [data-ls="' + k + '"]'); if (k === 'roads' || k === 'even') await f.selectOption(v); else if (k.startsWith('st:')) await f.click(); else { await f.fill(v); await f.press('Enter'); await f.blur().catch(() => 0); } await w(900); };
/* a lot of these corners, its first side the street, and a small building on it */
async function site(p, P) {
  await town(p, [[0, 0, 10, 10, 6]]);
  await p.evaluate((P) => { const all = window.__a3dState().objs.map((o) => window.__a3dObjSnapshot(o.id)); all.push({ id: 'LOT', t: 'sketch', name: 'LOT', pos: [0, 0, 0], pts: P, closed: true, y: 0, col: '#222222', layer: all[0].layer }); window.__a3dTestSetObjs(all); window.__a3dPropertyFromSketch('LOT'); }, P);
  await p.evaluate(() => window.__a3dTestSetObjs(window.__a3dState().objs.filter((x) => x.id !== 'LOT').map((x) => window.__a3dObjSnapshot(x.id)))); await w(300); await sel(p, []); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(700);
}
const box = (W, D) => [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]], tick = async (p) => { await w(1300); };

part('row', async (p, ok, shot) => {
  await toasts(p); await p.evaluate(() => window.__a3dSetUnits('m')); await site(p, box(62, 30)); await step(p); let t = await card(p); await shot('card'); ok(/Split into lots/.test(t), 'the Site card offers it', t);
  const u = await undo(p); await press(p, 'Split into lots'); let L = await lots(p); t = await card(p); await shot('done'); ok(L.length === 4 && /4 lots, 465 m² each/.test(t), 'one press, four equal lots', t); ok(await undo(p) === u + 1, 'one undo step');
  ok(L.every((o) => o.locked && o.name === 'Lot ' + o.part.k), 'pinned, and numbered'); ok(await p.evaluate(() => window.__a3dPath.facts().p.lot), 'the lot itself is still there');
  await p.keyboard.press('Escape'); await plan(p); await shot('plan');
  /* a right click inside a small lot */
  const at = await ws(p, [-23, 0, 8]); await p.mouse.click(at[0], at[1], { button: 'right' }); await w(400); const m = await p.locator('#a3d-objmenu').innerText(); await shot('menu'); ok(/Make a shape from Lot \d/.test(m), 'its menu speaks of the small lot', m); await p.keyboard.press('Escape');
  /* its line pressed: its own properties */
  const e = await ws(p, [-15.5, 0, 9]); await p.mouse.click(e[0], e[1]); await w(700); const pr = await p.evaluate(() => (document.getElementById('a3d-right') || document.body).innerText); await shot('chosen'); ok(/Lot \d/.test(pr) && /465/.test(pr), 'a lot chosen shows its sides and area', pr.slice(0, 300)); await p.keyboard.press('Escape'); await w(200);
  await p.keyboard.press('Control+z'); await tick(p); ok(!(await lots(p)).length, 'Undo takes them out');
});
part('road', async (p, ok, shot) => {
  await toasts(p); await p.evaluate(() => window.__a3dSetUnits('m')); await site(p, box(80, 120)); await step(p); await press(p, 'Split into lots'); let L = await lots(p), r = await rec(p), t = await card(p); await shot('road'); ok(L.length === 14 && r.ways === 1 && r.round && await way(p), 'a deep lot gets a road and a turning circle', r); ok(/Without it: 5 lots/.test(t) && /% of the land/.test(t), 'what the road costs and gives', t);
  await p.keyboard.press('Escape'); await shot('road-3d'); await plan(p); await shot('road-plan'); await p.evaluate(() => window.__a3dCommandRun('cmd:LIGHTLOOK')); await w(700); await shot('light'); await p.evaluate(() => window.__a3dCommandRun('cmd:LIGHTLOOK'));
  await step(p); await press(p, 'Settings'); await shot('settings'); await field(p, 'w', '20'); r = await rec(p); L = await lots(p); ok(r.set.w === 20 && L.length < 14, 'wider lots, fewer of them', L.length); const n = L.length, u = await undo(p);
  await field(p, 'w', '9000'); ok(await undo(p) === u && (await toasts(p)).some((s) => /From 2/.test(s)), 'a width that cannot be is refused');
  await field(p, 'roads', 'none'); ok(!(await way(p)) && (await lots(p)).length === 4, 'never a road: only what the street gives'); await field(p, 'roads', ''); ok((await lots(p)).length === n, 'and back');
  await field(p, 'st:2', ''); r = await rec(p); ok(r.set.streets.on.length === 2 && !r.dead, 'a street behind as well: the road runs through', r); await shot('through');
  await field(p, 'a', '90000'); ok(/No lot of/.test(await card(p)) && (await lots(p)).length > 0, 'an area nothing has: said, and the lots stay', await card(p)); await field(p, 'a', ''); ok(!/No lot of/.test(await card(p)), 'put right');
  await press(p, 'Take them out'); ok(!(await lots(p)).length && !(await way(p)), 'and out again, the road too');
});
part('follow', async (p, ok, shot) => {
  await toasts(p); await p.evaluate(() => window.__a3dSetUnits('m')); await site(p, box(62, 30)); await step(p); await press(p, 'Split into lots'); await p.keyboard.press('Escape'); const u = await undo(p);
  /* the zoning's setbacks come onto each lot */
  await p.evaluate(() => window.__a3dZnSet('front', 5)); await tick(p); let L = await lots(p); ok(L.every((o) => o.setbacks.includes(5)), 'a front yard typed in the zoning is drawn on each lot', L[0].setbacks); await plan(p); await shot('yards'); ok(await undo(p) === u + 1, 'in the same undo step', [u, await undo(p)]);
  await p.keyboard.press('Control+z'); await tick(p); L = await lots(p); ok(L.length === 4 && L.every((o) => !o.setbacks.includes(5)), 'Undo takes both back');
  /* a building on the wrong side of a small lot's line is only that lot's */
  const v = await p.evaluate((ids) => ids.map((i) => (window.__a3dSetbackViolations(i) || []).length), L.map((o) => o.id)); ok(v.every((n) => n <= 1), 'no lot counts its neighbour\'s house', v);
  /* the command, and what it opens */
  await p.evaluate(() => window.__a3dCommandRun('cmd:SPLITLOT')); await w(500); ok(await p.locator('#a3d-pacard .a3d-lsc').count() === 1, 'the command opens the card'); 
});
part('kept', async (p, ok, shot) => {
  /* parking beside a new road, and all of it again after the page is opened again */
  await toasts(p); await p.evaluate(() => window.__a3dSetUnits('m')); await site(p, box(80, 120)); await p.evaluate(() => { const o = window.__a3dState().objs.find((x) => x.t === 'solid'); window.__a3dTestObjSet(o.id, 'pos', [25, 0, 0]); }); await step(p); await press(p, 'Split into lots'); await p.keyboard.press('Escape');
  await p.evaluate(() => window.__a3dCommandRun('cmd:PARKING')); for (let i = 0; i < 40 && !(await p.evaluate(() => window.__a3dPark.rec())); i++) await w(200); await p.keyboard.press('Escape'); await w(300); const r = await p.evaluate(() => window.__a3dPark.rec()), y = await way(p); await plan(p); await shot('parked');
  const inR = (P, q) => P.reduce((c, a, i) => { const b = P[(i + 1) % P.length]; return (a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0] ? !c : c; }, false);
  ok(!!r && !!y, 'parking and the new road stand together', [!!r, !!y]); const S = (await objs(p)).find((o) => o.park); ok(S && S.park.rings.every((P) => { const m = [0, 1].map((k) => P.reduce((s, q) => s + q[k], 0) / P.length); return !y.way.rings.some((q) => inR(q, m)); }), 'no parking on the road');
  await p.evaluate(() => window.__a3dPark.out()); ok(!!(await way(p)) && (await lots(p)).length === 14, 'the parking out, the road and the lots stay');
  const a = await rec(p); await w(2500); await p.reload(); await w(3500); const z = await rec(p); ok(z && z.sig === a.sig && (await lots(p)).length === 14 && !!(await way(p)), 'opened again: the same lots', z); await shot('again');
});
part('real', async (p, ok, shot) => {
  await toasts(p); await p.route(/arcgis|opentopodata|usgs|overpass|openstreetmap|nominatim|timeapi|phila\.gov|nationalmap/i, async (r) => { const b = await Promise.resolve(answer(r.request().url(), r.request().postData())).catch(() => null); return b ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: typeof b === 'string' ? b : JSON.stringify(b) }) : r.abort(); });
  await p.evaluate(async (at) => { window.__a3dSetUnits('ft'); window.__a3dTiles.site(at[0], at[1]); return window.__a3dLots.from(null); }, LOTS.find((l) => l.code === (process.env.CODE || 'RSA-5')).at); await p.locator('#a3d-lots [data-slt="use"]').click(); await w(900); await step(p); const t = await card(p); await shot('zone'); ok(/asks for lots of at least/.test(t), 'the zoning\'s least lot is said', t);
  await press(p, 'Split into lots'); const L = await lots(p), s = await toasts(p); await shot('real'); ok(L.length ? L.every((o) => o.part.area >= 1440 * .0929 - .1) : s.some((x) => /No lot of/.test(x)), 'and kept to', [L.length, s]);
  await press(p, 'Settings'); await field(p, 'a', '500'); const c = await card(p); await shot('smaller'); ok(/Yours are set smaller/.test(c), 'under it: said', c);
});
part('sheets', async (p, ok, shot) => {
  await p.evaluate(() => window.__a3dSetUnits('m')); await site(p, box(80, 120)); const pic = () => p.evaluate(() => (/href="(data:image[^"]+)/.exec(window.__a3dPresent.fig('mdl.axo').body) || [])[1] || ''), before = await pic(); await step(p); await press(p, 'Split into lots'); await p.keyboard.press('Escape'); const after = await pic(); ok(before && after && before !== after, 'the presentation\'s picture has them');
  if (process.env.SHOTS) (await import('node:fs')).writeFileSync(process.env.SHOTS + '/axo.png', Buffer.from(after.split(',')[1] || '', 'base64'));
  const d = await p.evaluate(() => { const r = window.__a3dBuildDXF(); return r.text || String(r); }); ok(/Lot 14/.test(d), 'the DXF names each lot', d.length); void shot;
});
part('phone', async (p, ok, shot) => {
  await p.evaluate(() => window.__a3dSetUnits('ft')); await site(p, box(80, 120)); await step(p, true); await press(p, 'Split into lots'); await press(p, 'Settings'); await p.locator('#a3d-pacard .a3d-lsc').scrollIntoViewIfNeeded(); await shot('phone'); const t = await card(p); ok(/ft²/.test(t) && (await lots(p)).length > 5, 'split on a phone, in feet', t);
  const R = await p.evaluate(() => [...document.querySelectorAll('.a3d-lsc button,.a3d-lsc input:not([type=checkbox]),.a3d-lsc select,.a3d-lsc fieldset label')].map((x) => { const q = x.getBoundingClientRect(); return [Math.round(q.height), q.left >= 0 && q.right <= innerWidth]; })); ok(R.length > 10 && R.every((q) => q[0] >= 40 && q[1]), 'its fields are big enough for a finger, and on the screen', R); await p.keyboard.press('Escape'); await w(300); await shot('phone-plan');
}, { ...devices['iPhone 13'] });
await runParts(PARTS);
