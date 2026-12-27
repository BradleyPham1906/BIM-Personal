/* bim_phase398_claude_link_check.mjs -- V398 (docs/work-orders/v398/SPEC.md): the person's own Claude joined to the open project. The helper is the real one; what calls it stands in for Claude.
     node tests/e2e/bim_phase398_claude_link_check.mjs [part ...]      SHOTS=dir keeps the pictures. This computer only: no internet, no Claude. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { w, devices, toasts } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { runParts, sel, town } from './helpers/masses.mjs'; import { HELPER, claude, pair } from './helpers/claude.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; }, FT = 0.3048, undo = (p) => p.evaluate(() => window.__a3dUndoDepth()), st = (p) => p.evaluate(() => window.__a3dClaude.st()), zn = (p) => p.evaluate(() => ({ ...(window.__a3dSite().zoning || {}) }));
const objs = (p) => p.evaluate(() => window.__a3dState().objs.map((o) => window.__a3dObjSnapshot(o.id))), masses = async (p) => (await objs(p)).filter((o) => o.t === 'solid'), until = async (f, n = 60) => { for (let i = 0; i < n; i++) { if (await f()) return true; await w(150); } return false; };
const card = (p) => p.locator('#a3d-claude'), ask = (p) => p.locator('#a3d-clask'), press = async (p, a) => { await p.locator('[data-cl="' + a + '"]').first().click(); await w(500); }, open = async (p) => { await p.evaluate(() => window.__a3dCommandRun('cmd:CLAUDE')); await w(300); };
const join = async (p) => { const L = await pair(p), C = claude(L); await open(p); await press(p, 'on'); await until(async () => (await st(p)).st === 'on'); await press(p, 'close'); return { L, C }; };
/* a lot of these corners, its first side the street; no building yet */
async function lot(p, P) {
  await town(p, [[0, 0, 10, 10, 6]]);
  await p.evaluate((P) => { const all = window.__a3dState().objs.map((o) => window.__a3dObjSnapshot(o.id)); all.push({ id: 'LOT', t: 'sketch', name: 'LOT', pos: [0, 0, 0], pts: P, closed: true, y: 0, col: '#222222', layer: all[0].layer }); window.__a3dTestSetObjs(all); window.__a3dPropertyFromSketch('LOT'); }, P);
  await p.evaluate(() => window.__a3dTestSetObjs(window.__a3dState().objs.filter((x) => x.id !== 'LOT' && x.t !== 'solid').map((x) => window.__a3dObjSnapshot(x.id)))); await sel(p, []); await w(300); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(700);
}
const box = (W, D) => [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]];
const SF2 = { units: 'ft', source: 'Austin code 25-2-492, 2026', district: 'SF-2', no_place: 'impervious cover, 45 percent', limits: [
  { what: 'height', value: 35, where: 'p. 16', quote: 'MAXIMUM HEIGHT: 35 FEET' }, { what: 'front_setback', value: 25, where: 'p. 16', quote: 'FRONT YARD 25' }, { what: 'side_setback', value: 5, where: 'p. 16', quote: 'INTERIOR SIDE YARD 5', condition: 'not on a corner lot' },
  { what: 'rear_setback', value: 10, where: 'p. 16', quote: 'REAR YARD 10' }, { what: 'coverage_percent', value: 40, where: 'p. 16', quote: 'MAXIMUM BUILDING COVERAGE 40%', check: true }] };

part('connect', async (p, ok, shot) => {
  await toasts(p); const L = await pair(p); await p.locator('#a3d-cbar button', { hasText: 'Menu' }).first().click(); await w(300); await p.locator('#a3d-cmenu button', { hasText: 'Connect Claude' }).click(); await w(400); let t = await card(p).innerText(); await shot('card');
  ok(/Save the helper[\s\S]*Copy[\s\S]*Connect/.test(t) && /setup [A-Z2-7]{20} http/.test(t), 'from the Menu: the three steps and the line', t);
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator('[data-cl="save"]').click()]); ok(d.suggestedFilename() === 'bim-claude-link-1.mjs' && fs.readFileSync(await d.path(), 'utf8') === fs.readFileSync(HELPER, 'utf8'), 'the helper is saved, whole', d.suggestedFilename());
  await press(p, 'on'); await w(600); t = await card(p).innerText(); ok(/Looking for Claude/.test(t), 'Claude not open yet: it says it is looking', t); await shot('waiting');
  const C = claude(L); ok(await until(async () => (await st(p)).st === 'on'), 'Claude opened: connected by itself'); await shot('connected'); ok(/Connected/.test(await card(p).innerText()), 'and says so'); await p.keyboard.press('Escape'); await w(200); ok(!(await card(p).count()) && /Claude connected/.test(await p.locator('#a3d-clsign').innerText()), 'the card away, the sign stays'); await shot('sign'); const on = await p.evaluate(() => { const r = document.getElementById('a3d-clsign').getBoundingClientRect(); return [[r.left + 4, r.top + 16], [r.right - 4, r.top + 16]].every((q) => document.elementFromPoint(q[0], q[1]).closest('#a3d-clsign')); }); ok(on, 'with nothing over it');
  const r = await C.call('read_project'); ok(r.project && r.units && Array.isArray(r.masses) && r.lot === null && r.limits === null, 'an empty project read', r);
  await p.reload(); await w(3500); await p.evaluate((u) => window.__a3dClaude.url(u), 'http://127.0.0.1:' + L.port); ok(await until(async () => (await st(p)).st === 'on'), 'the page loaded again: the link goes on');
  await C.stop(); ok(await until(async () => (await st(p)).st === 'wait'), 'Claude closed: looking again'); const D = claude(L); ok(await until(async () => (await st(p)).st === 'on'), 'and found again');
  await p.locator('#a3d-clsign').click(); await w(300); await press(p, 'off'); ok((await st(p)).st === 'off' && !(await p.locator('#a3d-clsign').count()), 'Disconnect'); ok(/not connected/.test((await D.call('read_project')).error || ''), 'Claude is told, and what to ask for'); await shot('known'); await D.stop();
  const kept = await p.evaluate(() => { const c = window.__a3dClaude.key(); return Object.keys(localStorage).filter((k) => (localStorage.getItem(k) || '').includes(c)); }); ok(kept.join() === 'bim-claude-code', 'the code is kept in this browser and not in the project', kept);
});
part('limits', async (p, ok, shot) => {
  await toasts(p); await p.evaluate(() => window.__a3dSetUnits('ft')); await lot(p, box(30, 45)); const { C } = await join(p), z0 = await zn(p), u = await undo(p);
  let a = C.call('suggest_limits', SF2); await ask(p).waitFor(); await w(300); let t = await ask(p).innerText(); await shot('ask'); ok(/35/.test(t) && /MAXIMUM HEIGHT: 35 FEET/.test(t) && /Only if: not on a corner lot/.test(t) && /not sure of this one/.test(t) && /impervious cover/.test(t), 'each limit with its words, its condition and its doubt', t);
  ok(JSON.stringify(await zn(p)) === JSON.stringify(z0) && await undo(p) === u, 'nothing has changed yet'); ok(/still looking/.test((await C.call('place_mass', { units: 'ft', storeys: 2 })).error || ''), 'one question at a time');
  await p.locator('[data-clrow="4"]').uncheck(); await press(p, 'yes'); let r = await a, z = await zn(p); ok(r.status === 'accepted' && r.used.length === 4 && r.not_used.join() === 'coverage_percent' && r.limits.height === 35, 'Claude hears what was used and what was not', r);
  ok(Math.abs(z.maxH - 35 * FT) < 1e-9 && Math.abs(z.front - 25 * FT) < 1e-9 && Math.abs(z.side - 5 * FT) < 1e-9 && Math.abs(z.rear - 10 * FT) < 1e-9 && z.cover == null && z.district === 'SF-2' && /Austin/.test(z.source), 'the limits are the project\'s', z); ok(await undo(p) === u + 1, 'one undo step'); await shot('used');
  await p.keyboard.press('Control+z'); await w(600); z = await zn(p); ok(z.maxH == null && !z.front && !z.district, 'one Undo takes them all back', z);
  a = C.call('suggest_limits', SF2); await ask(p).waitFor(); await press(p, 'no'); r = await a; ok(r.status === 'refused' && (await zn(p)).maxH == null, 'refused: nothing changed', r); ok((await C.call('read_project')).last_suggestion.status === 'refused', 'and it can be read later');
  r = await C.call('suggest_limits', { ...SF2, limits: [{ ...SF2.limits[0], value: 35000 }] }); ok(/not one the app can use/.test(r.error || '') && !(await ask(p).count()), 'a number that cannot be never reaches the person', r);
  a = C.call('suggest_limits', { ...SF2, source: '<img src=x onerror="window.__bad=1">' }); await ask(p).waitFor(); await w(300); ok(!(await ask(p).locator('img').count()) && !(await p.evaluate(() => window.__bad)), 'what Claude sends is only ever text');
  C.cancel(a.id); ok(await until(async () => !(await ask(p).count())), 'Claude takes it back: the card goes'); await C.stop();
});
part('mass', async (p, ok, shot) => {
  await toasts(p); await p.evaluate(() => window.__a3dSetUnits('ft')); await lot(p, box(30, 45)); const { C } = await join(p); let a = C.call('suggest_limits', { ...SF2 }); await ask(p).waitFor(); await press(p, 'yes'); await a; const u = await undo(p);
  let r = await C.call('read_project'); ok(r.lot && Math.abs(r.lot.area - 14531) < 3 && Math.abs(r.lot.inside_setbacks.width - (30 / FT - 10)) < .1 && Math.abs(r.lot.inside_setbacks.depth - (45 / FT - 35)) < .1, 'the lot and the room inside its setbacks', r.lot);
  r = await C.call('place_mass', { units: 'ft', storeys: 2, width: 95, depth: 40 }); ok(/does not fit inside the setbacks[\s\S]*room inside/.test(r.error || '') && !(await ask(p).count()), 'too wide: Claude is told the room there is', r);
  a = C.call('place_mass', { units: 'ft', storeys: 4, width: 60, depth: 50, use: 'residential' }); await ask(p).waitFor(); await w(500); let t = await ask(p).innerText(); await shot('mass-ask'); ok(/4 storeys of Residential/.test(t) && /Past the limits: .*high; the limit is/.test(t), 'what it is, and that it is past the height', t); ok(!(await masses(p)).length && await undo(p) === u, 'drawn, not there');
  await press(p, 'yes'); r = await a; let M = await masses(p); await shot('mass-placed'); ok(r.status === 'accepted' && r.mass.storeys === 4 && M.length === 1 && r.mass.id === M[0].id, 'placed', r); ok(await undo(p) === u + 1 && !(await p.locator('#a3d-pacard').count()), 'one undo step, and no card over it');
  const V = M[0].mesh.v.map((v) => [v[0] + M[0].pos[0], v[2] + M[0].pos[2]]), X = V.map((v) => v[0]), Z = V.map((v) => v[1]); ok(Math.abs(Math.max(...X) - Math.min(...X) - 60 * FT) < .01 && Math.abs(Math.max(...Z) - Math.min(...Z) - 50 * FT) < .01 && Math.min(...Z) >= -22.5 + 10 * FT - .01 && Math.max(...Z) <= 22.5 - 10 * FT + .01, 'its size, inside the lot', [X, Z]);
  /* its storeys */
  a = C.call('set_storeys', { mass: r.mass.id, storeys: 2 }); await ask(p).waitFor(); await w(400); await shot('storeys-ask'); ok(/4 now[\s\S]*2 then/.test(await ask(p).innerText()), 'two storeys, beside the four now', await ask(p).innerText()); const v = await undo(p); await press(p, 'yes'); r = await a; ok(r.mass.storeys === 2 && await undo(p) === v + 1, 'two storeys, one undo step', r);
  await p.keyboard.press('Control+z'); await w(500); ok((await C.call('read_project')).masses[0].storeys === 4, 'Undo: four again');
  /* the project changes while the question is up */
  a = C.call('set_storeys', { mass: r.mass.id, storeys: 3 }); await ask(p).waitFor(); await p.evaluate((id) => window.__a3dMn.set(id, 6), r.mass.id); await w(900); await press(p, 'yes'); t = await ask(p).innerText(); ok(/6 now/.test(t) && (await toasts(p)).some((s) => /project has changed/.test(s)), 'changed meanwhile: shown again, not made', t);
  await p.evaluate(() => window.__a3dTestSetObjs(window.__a3dState().objs.filter((x) => x.t !== 'solid').map((x) => window.__a3dObjSnapshot(x.id)))); await p.evaluate(() => window.__a3dZnSet('homes', 3)); await w(500); await press(p, 'yes'); r = await a; ok(r.status === 'not possible' && !(await ask(p).count()), 'the mass gone: said, nothing made', r);
  r = await C.call('set_storeys', { mass: 'nothing', storeys: 3 }); ok(/no mass/.test(r.error || ''), 'a mass that is not there', r);
  a = C.call('place_mass', { units: 'ft', storeys: 2 }); await ask(p).waitFor(); await press(p, 'yes'); r = await a; ok(r.status === 'accepted' && r.mass.storeys === 2, 'without a size: the footprint the limits allow', r);
  /* another project */
  a = C.call('set_storeys', { mass: r.mass.id, storeys: 1 }); await ask(p).waitFor(); await p.evaluate(() => window.__a3dCommandRun('cmd:NEW')); r = await a; await w(500); ok(r.status === 'withdrawn' && !(await ask(p).count()), 'another project opened: withdrawn', r); await C.stop();
});
part('light', async (p, ok, shot) => { await lot(p, box(30, 45)); const { C } = await join(p); await p.evaluate(() => window.__a3dCommandRun('cmd:LIGHTLOOK')); const a = C.call('suggest_limits', SF2); await ask(p).waitFor(); await w(400); await shot('light-ask'); await press(p, 'no'); await a; await open(p); await shot('light-card'); ok(await card(p).count() === 1, 'in the light look'); await C.stop(); });
part('wrong', async (p, ok) => { const L = await pair(p, { wrong: true }), C = claude(L); await open(p); await w(800); await press(p, 'on'); ok(await until(async () => /not paired/.test(await card(p).innerText())), 'a helper paired with another browser is not used', await card(p).innerText()); ok((await st(p)).st === 'off' && /Save the helper/.test(await card(p).innerText()), 'and the steps are there again'); await C.stop(); });
part('file', async (p, ok) => {
  await p.goto('file://' + path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../canvas_v10.html')); await p.waitForFunction(() => window.__a3dClaude); await w(1500); const skip = p.locator('#a3d-startw [data-sw="skip"]'); if (await skip.count()) await skip.click();
  const { C } = await join(p); ok((await st(p)).st === 'on', 'the one-file app, opened from the disk'); ok(!!(await C.call('read_project')).project, 'is read too'); await open(p); await press(p, 'off'); await C.stop();
});
part('phone', async (p, ok, shot) => { await open(p); const t = await card(p).innerText(); await shot('phone'); ok(/works on a computer/.test(t) && !(await p.locator('[data-cl="on"]').count()), 'a phone is told so, and offered nothing that cannot work', t); await press(p, 'close'); ok(!(await card(p).count()), 'closed'); }, devices['iPhone 13']);
await runParts(PARTS);
