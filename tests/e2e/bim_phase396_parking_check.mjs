/* bim_phase396_parking_check.mjs -- V396 (docs/work-orders/v396/SPEC.md): parking laid out from the Mass step, and laid out again when the design changes.
     node tests/e2e/bim_phase396_parking_check.mjs [part ...]      SHOTS=dir keeps the pictures. The City's answers are the recorded ones: no internet. */
import { w, devices, toasts } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { box, runParts, sel, slide, drop, town } from './helpers/masses.mjs';
import { LOTS, answer } from '../unit/helpers/philadelphia.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; }, rec = (p) => p.evaluate(() => window.__a3dPark.rec()), undo = (p) => p.evaluate(() => window.__a3dUndoDepth());
const parts = (p) => p.evaluate(() => window.__a3dState().objs.map((o) => window.__a3dObjSnapshot(o.id)).filter((o) => o.parking).map((o) => ({ id: o.id, k: o.parking, v: o.mesh.v.length, name: o.name })));
const step = async (p, phone) => { if (!(await p.locator('#a3d-pacard').count())) await p.locator(phone ? '#a3d-path [data-pa="all"]' : '#a3d-path [data-pa="mass"]').first().click(); await w(350); };
const card = (p) => p.locator('#a3d-pacard .a3d-pkc').innerText(), still = async (p) => { await w(700); for (let i = 0; i < 40 && await p.evaluate(() => window.__a3dPark.busy()); i++) await w(150); await w(300); };
const press = async (p, t) => { await p.locator('#a3d-pacard .a3d-pkc button', { hasText: t }).first().click(); await still(p); };
/* a lot of w by d about the middle, its street to the north, and the masses given */
async function site(p, W, D, L, o) {
  const ids = await town(p, L, o);
  await p.evaluate(({ W, D }) => { const all = window.__a3dState().objs.map((o) => window.__a3dObjSnapshot(o.id)); all.push({ id: 'LOT', t: 'sketch', name: 'LOT', pos: [0, 0, 0], pts: [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]], closed: true, y: 0, col: '#222222', layer: all[0].layer }); window.__a3dTestSetObjs(all); window.__a3dPropertyFromSketch('LOT'); }, { W, D });
  await p.evaluate(() => { const o = window.__a3dState().objs.find((x) => x.id === 'LOT' && x.t === 'sketch'); if (o) window.__a3dTestSetObjs(window.__a3dState().objs.filter((x) => x.id !== 'LOT' || x.t !== 'sketch').map((x) => window.__a3dObjSnapshot(x.id))); }); await w(300); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(700);
  return ids;
}

part('lay', async (p, ok, shot) => {
  await toasts(p); await p.evaluate(() => window.__a3dSetUnits('m')); const [a] = await site(p, 70, 60, [[0, 8, 24, 14, 12]]); await step(p); let t = await card(p); await shot('card'); ok(/Lay out parking/.test(t), 'the Mass card offers it', t);
  const u = await undo(p); await press(p, 'Lay out parking'); let r = await rec(p), P = await parts(p); t = await card(p); ok(r && r.n > 0 && r.short === 0 && r.ways >= 1, 'one press lays it out', r); ok(P.map((o) => o.k).join() === 'pave,acc,line,island', 'paving, accessible spaces, lines and islands', P); ok(new RegExp('^Parking\\s+' + r.n + ' spaces').test(t) && /accessible/.test(t), 'the card says how many', t); ok(await undo(p) === u + 1, 'one undo step', [u, await undo(p)]); await shot('laid');
  ok((await p.evaluate(() => window.__a3dPath.facts().d.spaces)) === r.n, 'and it is among the numbers'); const n0 = r.n; await p.keyboard.press('Escape'); await w(200); await shot('drawing');
  /* the building moves: the parking follows, in the same undo step */
  const u1 = await undo(p); await slide(p, a, [-9, -14]); await drop(p); await still(p); r = await rec(p); await shot('moved'); const B = await box(p, a), hit = r.rings.some((R) => R.some((q) => q[0] > B[0][0] && q[0] < B[0][1] && q[1] > B[2][0] && q[1] < B[2][1])); ok(!hit && r.n > 0, 'the building moved, and no paving is under it', [B, r.n]); ok(await undo(p) === u1 + 1, 'still one undo step', [u1, await undo(p)]);
  await p.keyboard.press('Control+z'); await still(p); ok((await rec(p)).n === n0, 'Undo puts both back'); 
  await sel(p, []); await p.evaluate(() => window.__a3dCommandRun('act:v:top')); await w(900); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(700); await shot('plan');
  await p.evaluate(() => window.__a3dCommandRun('act:v:iso')); await w(900); await shot('iso'); await p.evaluate(() => window.__a3dCommandRun('cmd:LIGHTLOOK')); await w(600); await shot('light'); await p.evaluate(() => window.__a3dCommandRun('cmd:LIGHTLOOK')); await w(300);
  /* a press on it goes to the lot, not to the paving */
  const id = await p.evaluate((q) => { const s = window.__a3dWorldToScreen(q), o = window.__a3dPickAt(s[0], s[1]); return o && (o.id || o); }, [r.rings[0][0][0] * .9 + r.rings[0][2][0] * .1, 0.04, r.rings[0][0][1] * .9 + r.rings[0][2][1] * .1]); ok(!P.some((o) => o.id === id), 'a press on the paving is not caught by it', id);
});
part('settings', async (p, ok, shot) => {
  await toasts(p); await p.evaluate(() => window.__a3dSetUnits('m')); await site(p, 70, 60, [[0, 8, 24, 14, 12]]); await step(p); await press(p, 'Lay out parking'); const r0 = await rec(p); await press(p, 'Settings'); await shot('settings');
  const set = async (k, v) => { const f = p.locator('#a3d-pacard [data-pk="' + k + '"]'); if (k === 'most') await f.selectOption(v); else { await f.fill(v); await f.press('Enter'); await f.blur().catch(() => 0); } await still(p); return rec(p); };
  let r = await set('most', 'most'); ok(r.n > r0.n || r0.set.most, 'all that fit', [r0.n, r.n]); await shot('most'); const m = r.n; r = await set('w', '3.2'); ok(r.n < m && r.set.w === 3.2, 'wider spaces, fewer of them', [m, r.n]); r = await set('acc', '7'); ok(r.acc === 7, 'accessible spaces as typed', r.acc);
  const u = await undo(p); await set('w', '90'); ok(await undo(p) === u && (await rec(p)).set.w === 3.2 && (await toasts(p)).some((s) => /From 2/.test(s)), 'a width that cannot be is refused, and said', await toasts(p)); r = await set('acc', ''); ok(r.acc >= 1 && r.acc < 7 && r.set.acc === undefined, 'emptied, the rule again', r);
  await set('most', 'need'); r = await set('park', '3'); const t = await card(p); await shot('asked'); ok(/needed: /.test(t), 'more asked for a home: counted against it', t);
  await press(p, 'Take it out'); ok(!(await parts(p)).length && /Lay out parking/.test(await card(p)), 'and out again'); await p.keyboard.press('Escape'); await p.keyboard.press('Control+z'); await still(p); ok((await parts(p)).length === 4, 'Undo brings it back');
});
part('shape', async (p, ok, shot) => {
  await toasts(p); await p.evaluate(() => window.__a3dSetUnits('m')); await town(p, [[0, 0, 14, 12, 9]]); await p.evaluate(() => window.__a3dCommandRun('cmd:PARKING')); await still(p); ok((await toasts(p)).some((s) => /Draw the lot first/.test(s)), 'with no lot it says what to do', await toasts(p));
  await p.evaluate(() => { const all = window.__a3dState().objs.map((o) => window.__a3dObjSnapshot(o.id)); all.push({ id: 'YARD', t: 'sketch', name: 'Yard', pos: [0, 0, 0], pts: [[12, -20], [50, -20], [50, 20], [12, 20]], closed: true, y: 0, col: '#222222', layer: all[0].layer }); window.__a3dTestSetObjs(all); }); await sel(p, ['YARD']); await p.evaluate(() => window.__a3dCommandRun('cmd:PARKING')); await still(p); const r = await rec(p); await shot('shape');
  ok(r && r.set.area === 'YARD' && r.rings.every((R) => R.every((q) => q[0] > 11.9 && q[0] < 50.1)), 'a chosen shape is laid out, and nothing outside it', r && r.set);
});
part('tight', async (p, ok) => {
  await toasts(p); await p.evaluate(() => window.__a3dSetUnits('m')); await site(p, 7, 30, [[0, 0, 6, 16, 9]]); const u = await undo(p); await p.evaluate(() => window.__a3dCommandRun('cmd:PARKING')); await still(p); ok((await toasts(p)).some((s) => /No parking fits: a row and its aisle need/.test(s)) && await undo(p) === u && !(await parts(p)).length, 'a row house lot: nothing fits, said plainly, nothing changed', await toasts(p));
});
part('real', async (p, ok, shot) => {
  await toasts(p); await p.route(/arcgis|opentopodata|usgs|overpass|openstreetmap|nominatim|timeapi|phila\.gov|nationalmap/i, async (r) => { const b = await Promise.resolve(answer(r.request().url(), r.request().postData())).catch(() => null); return b ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: typeof b === 'string' ? b : JSON.stringify(b) }) : r.abort(); });
  await p.evaluate(async (at) => { window.__a3dTiles.site(at[0], at[1]); return window.__a3dLots.from(null); }, LOTS.find((l) => l.code === 'ICMX').at); await p.locator('#a3d-lots [data-slt="use"]').click(); await w(900); await step(p); await p.locator('#a3d-pacard button', { hasText: 'Industrial' }).first().click(); await w(900);
  await step(p); await press(p, 'Lay out parking'); const r = await rec(p); await p.keyboard.press('Escape'); await w(300); await shot('real'); ok(r ? r.n > 0 && r.short === 0 : (await toasts(p)).some((s) => /No parking fits.*such as Truck yard/.test(s)), 'a warehouse and its truck yard fill a real lot: said, with what is kept clear', [r && r.n, await toasts(p)]);
  const y = await p.evaluate(() => window.__a3dState().objs.find((o) => window.__a3dObjSnapshot(o.id).name === 'Truck yard').id); await sel(p, [y]); await p.evaluate(() => window.__a3dCommandRun('cmd:PARKING')); await still(p); const q = await rec(p); await p.keyboard.press('Escape'); await sel(p, []); await w(400); await shot('yard'); ok(q && q.n > 20 && q.short === 0, 'the yard chosen is laid out instead, turned as the lot is', q && q.n);
});
part('boards', async (p, ok, shot) => {
  /* what the presentation draws, with it and without */
  await p.evaluate(() => window.__a3dSetUnits('m')); await site(p, 70, 60, [[0, 8, 24, 14, 12]]); const pic = () => p.evaluate(() => (/href="(data:image[^"]+)/.exec(window.__a3dPresent.fig('mdl.axo').body) || [])[1] || ''), before = await pic(), stamp = () => p.evaluate(() => window.__a3dPark.stamp()), s0 = await stamp();
  await step(p); await press(p, 'Lay out parking'); await p.keyboard.press('Escape'); const after = await pic(); ok(before && after && before !== after, 'the presentation\'s picture has it', [before.length, after.length]); ok(await stamp() === s0, 'and no sun study is out of date for it');
  if (process.env.SHOTS) (await import('node:fs')).writeFileSync(process.env.SHOTS + '/axo.png', Buffer.from(after.split(',')[1] || '', 'base64')); void shot;
});
part('phone', async (p, ok, shot) => {
  await p.evaluate(() => window.__a3dSetUnits('ft')); await site(p, 70, 60, [[0, 8, 24, 14, 12]]); await step(p, true); await press(p, 'Lay out parking'); await press(p, 'Settings'); await p.locator('#a3d-pacard .a3d-pkc').scrollIntoViewIfNeeded(); await shot('phone'); const r = await rec(p), t = await card(p); ok(r && r.n > 0 && /ft/.test(t), 'laid out on a phone, in feet', t);
  const R = await p.evaluate(() => [...document.querySelectorAll('.a3d-pkc button,.a3d-pkc input,.a3d-pkc select')].map((x) => { const q = x.getBoundingClientRect(); return [q.height, q.left >= 0 && q.right <= innerWidth]; })); ok(R.length > 9 && R.every((q) => q[0] >= 40 && q[1]), 'its fields are big enough for a finger, and on the screen', R);
}, { ...devices['iPhone 13'] });
await runParts(PARTS);
