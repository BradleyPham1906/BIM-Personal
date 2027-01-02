/* bim_phase431_legend_measures_check.mjs -- V431 (docs/work-orders/v431/SPEC.md): the Measures menu, a room's area, what is cut out, a volume; the legend, the
   punch list; how they print; a phone.   node tests/e2e/bim_phase431_legend_measures_check.mjs [part ...]      SHOTS=dir keeps the pictures.
   The pdf part needs python3 with pypdf, and pdftoppm. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { go } from './helpers/places.mjs';
import { town, runParts, ws } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const ldr = (p) => p.evaluate(() => window.__a3dLdr()), rec = (p, i) => p.evaluate((i) => window.__a3dBrdRecord(i || window.__a3dLdr().id), i), mks = async (p, i) => (await rec(p, i)).objs.filter((n) => n.t === 'mk');
const undo = (p) => p.evaluate(() => window.__a3dUndoDepth()), svg = (p) => p.evaluate(() => window.__a3dLayoutSvg(window.__a3dLdr().id).svg);
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const click = async (p, x, y) => { await p.mouse.click(...await at(p, x, y)); await w(120); };
const drag = async (p, a, b) => { await p.mouse.move(...await at(p, ...a)); await p.mouse.down(); await p.mouse.move(...await at(p, ...b), { steps: 5 }); await p.mouse.up(); await w(500); };
const pr = (p, s) => p.locator('#a3d-propsbody ' + s), tool = async (p, k) => { await p.locator(`.a3d-mk-row [data-ldr="t:${k}"]`).click(); await w(120); };
const type = async (p, s) => { await p.locator('.a3d-ldr-write').fill(s); await p.keyboard.press('Control+Enter'); await w(600); };
/* a mass 24 by 16 m, a sheet with its plan */
const start = async (p) => {
  await town(p, [[0, 0, 24, 16, 12]]); await go(p, 'tab:presentation'); await w(500); const src = await p.locator('#a3d-leftpanel [data-vdsrc]').first().getAttribute('data-vdsrc');
  await p.evaluate((x) => window.__a3dVd.place(x), src); await w(900); await p.locator('[data-ldr="mkrow"]').click(); await w(400); const F = (await rec(p)).objs.find((n) => n.t === 'map'); return { src, F };
};
const set = async (p, f, v) => { await pr(p, `[data-mkf="${f}"]`).first().fill(v); await pr(p, `[data-mkf="${f}"]`).first().blur(); await w(350); };
const right = async (p, x, y) => { await p.mouse.click(...await at(p, x, y), { button: 'right' }); await w(250); };
const menu = (p) => p.evaluate(() => [...document.querySelectorAll('.a3d-shmenu button')].map((b) => b.textContent.trim()));
const pick = async (p, t) => { await p.locator('.a3d-ltmenu button', { hasText: t }).first().click(); await w(450); };
const shape = async (p, t) => { await p.locator('[data-ldr="mkshape"]').click(); await w(150); await pick(p, t); };
const tab = async (p, t) => { await p.locator(`#a3d-right [data-rptab="${t}"]`).first().evaluate((e) => e.click()); await w(400); };
const use = async (p, t) => { await p.locator('#a3d-propsbody .a3d-mti .use[title^="' + t + '"]').last().click(); await w(250); };
const esc = async (p) => { await p.keyboard.press('Escape'); await w(150); await p.keyboard.press('Escape'); await w(150); };
const meas = async (p, t) => { await p.locator('[data-ldr="mkmeas"]').click(); await w(150); await pick(p, t); };
const done = async (p) => { await p.keyboard.press('Enter'); await w(450); }, val = (p) => p.evaluate(() => { const n = document.querySelector('#a3d-propsbody'); return n ? n.textContent : ''; });
const text = (p, id) => p.evaluate((id) => { const g = document.querySelector(`.a3d-ldr-stage [data-dobj="${id}"], .a3d-ldr-stage [data-bdo="${id}"]`); return g ? g.textContent : ''; }, id), leg = async (p, i) => (await rec(p, i)).objs.filter((n) => n.t === 'mklg');
const ring = async (p, F, L) => { for (const q of L) await click(p, F.x + q[0], F.y + q[1]); };
part('measure', async (p, ok, shot) => {
  const { F } = await start(p); let M, t;
  await meas(p, 'Perimeter'); await ring(p, F, [[10, 10], [50, 10], [50, 40], [10, 40]]); await done(p); M = await mks(p); ok(M[0] && M[0].k === 'len' && M[0].cl === true && M[0].fr, 'a perimeter, of the model', M[0]);
  await esc(p); await meas(p, 'Angle'); await ring(p, F, [[90, 40], [60, 40], [60, 15]]); M = await mks(p); ok(M[1] && M[1].k === 'ang', 'an angle from three clicks', M[1]); t = await svg(p); ok(/90°|(89|90)\.\d°/.test(t), 'and reads 90 degrees');
  await esc(p); await meas(p, 'Radius'); await ring(p, F, [[100, 40], [115, 25], [130, 40]]); M = await mks(p); ok(M[2] && M[2].k === 'rad' && /R \d/.test(await svg(p)), 'a radius');
  await esc(p); await meas(p, 'Radius'); await ring(p, F, [[100, 60], [110, 60], [120, 60]]); ok((await mks(p)).length === 3, 'three points in a line are no circle'); await esc(p); await esc(p);
  await tool(p, 'mkarea'); await ring(p, F, [[10, 50], [60, 50], [60, 90], [10, 90]]); await done(p); const a0 = await svg(p); await esc(p);
  await meas(p, 'Cut out'); await ring(p, F, [[20, 60], [35, 60], [35, 75], [20, 75]]); await done(p); M = await mks(p); ok(M[3].ho && M[3].ho.length === 1, 'a piece is cut out of an area', M[3]); ok(/evenodd/.test(await svg(p)) && a0 !== await svg(p), 'and its area is less');
  const u = await undo(p); await esc(p); await meas(p, 'Cut out'); await ring(p, F, [[50, 60], [70, 60], [70, 75]]); await done(p); ok((await mks(p))[3].ho.length === 1 && await undo(p) === u, 'one that leaves the area is refused');
  await esc(p); await meas(p, 'Volume'); await ring(p, F, [[70, 50], [110, 50], [110, 90], [70, 90]]); await done(p); await p.locator('#a3d-filedlg input').fill("10'"); await p.locator('#a3d-filedlg button', { hasText: 'Measure' }).click(); await w(500);
  M = await mks(p); ok(M[4] && M[4].k === 'area' && Math.abs(M[4].dp - 3.048) < 1e-3, 'a volume, once its depth is typed', M[4]); ok(/yd³|m³/.test(await svg(p)), 'and reads as one');
  await shot('measures'); await p.keyboard.press('Control+z'); await w(400); ok((await mks(p)).length === 4, 'one step back'); ok(!/NaN|undefined/.test((await svg(p)).match(/<g data-mk[\s\S]*$/)[0]), 'nothing is broken in print');
});
part('room', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 12]]); await p.evaluate(() => window.__a3dCommandRun('act:v:top')); await w(600); await p.evaluate(() => window.__a3dCommandRun('cmd:PLINE')); await w(300);
  for (const q of [[-6, -4], [6, -4], [6, 4], [-6, 4], [-6, -4]]) { const s = await ws(p, [q[0], 0, q[1]]); await p.mouse.click(...s); await w(120); } await p.keyboard.press('Enter'); await w(300); await p.keyboard.press('Escape'); await w(200); const R = await p.evaluate(() => window.__a3dCreateRoomAt([0, 0])); await w(400);
  await go(p, 'tab:presentation'); await w(500); const src = await p.locator('#a3d-leftpanel [data-vdsrc]').first().getAttribute('data-vdsrc'); await p.evaluate((x) => window.__a3dVd.place(x), src); await w(900); await p.locator('[data-ldr="mkrow"]').click(); await w(300); const F = (await rec(p)).objs.find((n) => n.t === 'map');
  await meas(p, 'Room area'); await click(p, F.x + F.w / 2, F.y + F.h / 2); await w(500); const M = await mks(p); ok(M.length === 1 && M[0].k === 'area' && /Room/.test(M[0].s || ''), 'a click in a room measures it, with its name', M[0]);
  const a = await p.evaluate(() => { const o = JSON.parse(window.__a3dProjectEnvelope()).data.objs.find((o) => o.t === 'room'); return o.area; }), P = M[0].pts.map((q) => [q[0] * M[0].w, q[1] * M[0].h]); let s = 0; P.forEach((q, i) => { const r = P[(i + 1) % P.length]; s += q[0] * r[1] - r[0] * q[1]; }); s = Math.abs(s) / 2 * M[0].den * M[0].den / 1e6;
  ok(Math.abs(s - a) < a * 0.005, 'the same area as the model has', { s, a }); await shot('room');
  await esc(p); await meas(p, 'Room area'); await click(p, F.x + 2, F.y + 2); ok((await mks(p)).length === 1, 'outside a room nothing is made');
});
part('legend', async (p, ok, shot) => {
  const { F } = await start(p); let L;
  await tool(p, 'mkcnt'); await ring(p, F, [[10, 10], [20, 10], [30, 10]]); await done(p); await set(p, 'sj', 'Door 90'); await esc(p); await tool(p, 'mkarea'); await ring(p, F, [[10, 50], [60, 50], [60, 90], [10, 90]]); await done(p); await esc(p); await tool(p, 'mkcloud'); await drag(p, [F.x + 70, F.y + 10], [F.x + 100, F.y + 30]); await esc(p);
  const X = F.x + F.w + 15, Y = F.y; await right(p, X, Y); await pick(p, 'A legend of the markups here'); L = await leg(p); ok(L.length === 1 && Math.abs(L[0].x - X) < 1, 'a legend, where it was pressed', L[0]); let s = await svg(p);
  ok(/Door 90/.test(s) && />3</.test(s.replace(/<tspan[^>]*>/g, '>')) && /Cloud/.test(s), 'it lists them with their number'); const h0 = L[0].h; await shot('legend');
  await esc(p); await shape(p, 'Rectangle'); await drag(p, [F.x + 110, F.y + 10], [F.x + 130, F.y + 30]); L = await leg(p); ok(L[0].h > h0 + 2 && /Rectangle/.test(await svg(p)), 'it follows: one more kind, one more row', [h0, L[0].h]);
  await p.evaluate((id) => window.__a3dBde && window.__a3dBde.select ? window.__a3dBde.select([id]) : 0, L[0].id); await click(p, X + 5, Y + 3); await tab(p, 'props'); await w(200); await pr(p, '[data-mkf="mg:of"][value="Cloud"]').uncheck(); await w(400); L = await leg(p); ok(L[0].of && !L[0].of.includes('Cloud') && L[0].of.includes('Door 90'), 'what it counts is chosen', L[0].of);
  await pr(p, '[data-mkf="mg:ttl"]').fill('Key'); await pr(p, '[data-mkf="mg:ttl"]').blur(); await w(300); ok((await leg(p))[0].ttl === 'Key', 'its title is changed'); await shot('chosen');
  await esc(p); await tool(p, 'mkpunch'); await click(p, F.x + 40, F.y + 40); await type(p, 'Fix the door frame and paint it again where the hinge has scratched it'); await esc(p); await right(p, X, Y + 90); await pick(p, 'A punch list here'); L = await leg(p); s = await svg(p); ok(L.length === 2 && L[1].lk === 'punch' && /hinge has/.test(s.replace(/<[^>]+>/g, ' ')), 'a punch list, its words over several lines', L[1]);
  await pr(p, '[data-mkf="mg:op"]').check(); await w(300); ok((await leg(p))[1].op === true, 'only what is still to do'); await shot('punch'); const e = await p.evaluate(() => JSON.parse(window.__a3dProjectEnvelope()).data.pres.boards[0].objs.filter((n) => n.t === 'mklg').length); ok(e === 2, 'both are in the project');
  await tab(p, 'tools'); await p.locator('#a3d-propsbody [data-mtd="punch"] summary').click(); await w(150); await p.locator('#a3d-propsbody [data-mta="leg:punch"]').click(); await w(200); await click(p, X, Y + 150); L = await leg(p); ok(L.length === 3 && L[2].of.length > 2, 'a legend of a set of tools', L[2]); ok(!/NaN|undefined/.test((await svg(p)).replace(/data:[^"]*/g, '')) /* not the letters of a picture's data */, 'nothing is broken in print');
});
part('pdf', async (p, ok) => {
  const { F } = await start(p), D = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'v431-'));
  await tool(p, 'mkarea'); await ring(p, F, [[10, 50], [60, 50], [60, 90], [10, 90]]); await done(p); await esc(p); await meas(p, 'Cut out'); await ring(p, F, [[20, 60], [35, 60], [35, 75], [20, 75]]); await done(p); await esc(p);
  await meas(p, 'Angle'); await ring(p, F, [[90, 40], [60, 40], [60, 15]]); await esc(p); await meas(p, 'Radius'); await ring(p, F, [[100, 40], [115, 25], [130, 40]]); await esc(p); await meas(p, 'Perimeter'); await ring(p, F, [[10, 10], [50, 10], [50, 40]]); await done(p); await esc(p);
  await tool(p, 'mkpunch'); await click(p, F.x + 100, F.y + 70); await type(p, 'Paint the door'); await esc(p); await right(p, F.x + F.w + 15, F.y); await pick(p, 'A legend of the markups here'); await esc(p); await right(p, F.x + F.w + 15, F.y + 70); await pick(p, 'A punch list here');
  const b64 = await p.evaluate(async () => { const r = await window.__a3dPdf.bytes(); let s = ''; for (let i = 0; i < r.u.length; i += 8192) s += String.fromCharCode(...r.u.subarray(i, i + 8192)); return btoa(s); }), f = path.join(D, 'measures.pdf'); fs.writeFileSync(f, Buffer.from(b64, 'base64'));
  const A = JSON.parse(execFileSync('python3', [fileURLToPath(new URL('./helpers/read_annots.py', import.meta.url)), f]).toString()), L = A.pages.flatMap((q) => q.annots), by = (s) => L.find((a) => a.subj === s) || {};
  ok(by('Angle').sub === '/PolyLine' && /°/.test(by('Angle').says) && /R /.test(by('Radius').says || '') && by('Perimeter').says, 'another program lists the measures with what they come to', L.map((a) => [a.subj, a.sub, a.says])); ok(!by('Area').scale, 'an area with a piece cut out is not measured again there'); ok(/Legend/.test(A.pages[0].text) && /Paint the door/.test(A.pages[0].text), 'the legend and the punch list are words in the file');
  execFileSync('pdftoppm', ['-r', '110', '-f', '1', '-l', '1', '-singlefile', '-png', f, path.join(D, 'measures-pdf')]); ok(fs.statSync(path.join(D, 'measures-pdf.png')).size > 2e4, 'and it is drawn there');
});
part('phone', async (p, ok, shot) => {
  await p.evaluate(() => window.__a3dCommandRun('cmd:MARKUP')); await p.locator('.a3d-mk-row').waitFor({ timeout: 9000 }); await w(600); await p.locator('[data-ldr="mkmeas"]').tap(); await w(300);
  const B = await p.evaluate(() => { const r = document.querySelector('.a3d-ltmenu').getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom, innerWidth, innerHeight]; }); ok(B[0] >= 0 && B[1] <= B[4] + 1 && B[3] <= B[5] + 1, 'the Measures menu is all on the screen', B); await pick(p, 'Legend of the markups'); await p.touchscreen.tap(...await at(p, 20, 20)); await w(500); ok((await leg(p)).length === 1, 'a legend with a tap'); await shot('phone');
}, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await runParts(PARTS);
