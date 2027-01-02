/* bim_phase427_punch_check.mjs -- V427 (docs/work-orders/v427/SPEC.md): punch items on a sheet: placed, for somebody, due, listed, sent out, on a phone too.
     node tests/e2e/bim_phase427_punch_check.mjs [part ...]      SHOTS=dir keeps the pictures. */
import { w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { go } from './helpers/places.mjs';
import { town, runParts } from './helpers/masses.mjs';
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
const put = async (p, x, y, s) => { await tool(p, 'mkpunch'); await click(p, x, y); await type(p, s); };
const set = async (p, f, v) => { await pr(p, `[data-mkf="${f}"]`).first().fill(v); await pr(p, `[data-mkf="${f}"]`).first().blur(); await w(350); };
const day = (n) => { const d = new Date(Date.now() + n * 864e5), q = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${q(d.getMonth() + 1)}-${q(d.getDate())}`; };
part('items', async (p, ok, shot) => {
  const { F } = await start(p), X = F.x + 10, Y = F.y + 10, u = await undo(p);
  await put(p, X + 20, Y + 20, 'Paint is scratched'); let M = await mks(p); ok(M.length === 1 && M[0].k === 'punch' && M[0].no === 1 && M[0].s === 'Paint is scratched', 'a pin with number 1 and its words', M); ok(await undo(p) === u + 1, 'one undo step');
  await set(p, 'to', 'Ann Painter'); await set(p, 'due', day(-3)); M = await mks(p); ok(M[0].to === 'Ann Painter' && M[0].due === day(-3), 'for Ann, due three days ago', M[0]); ok(/Late: it was due/.test(await p.locator('#a3d-propsbody').innerText()), 'which is said to be late'); await shot('pin');
  const D = pr(p, '[data-mkf="due"]').first(), n0 = await undo(p); await D.focus(); await p.keyboard.type('02152031', { delay: 40 }); ok(await undo(p) === n0 && await D.evaluate((e) => e === document.activeElement), 'a day is typed without the box being taken away'); await p.keyboard.press('Enter'); await w(400); M = await mks(p); ok(M[0].due === '2031-02-15' && await undo(p) === n0 + 1, 'and taken with Enter, once', M[0].due); await set(p, 'due', day(-3));
  await put(p, X + 70, Y + 30, 'Door handle missing'); await set(p, 'to', 'Bo Joiner'); await set(p, 'due', day(5)); await put(p, X + 110, Y + 50, 'Clean the glass');
  await tool(p, 'mkcloud'); await drag(p, [X + 10, Y + 60], [X + 50, Y + 80]); await pr(p, '[data-mkf="no"]').check(); await w(400); M = await mks(p); ok(M.map((n) => n.no).join() === '1,2,3,4' && M[3].k === 'cloud', 'a cloud put on the punch list takes 4', M.map((n) => n.no));
  await pr(p, '[title="Ctrl+D"]').click(); await w(400); M = await mks(p); ok(M.some((n) => n.no === 5 && n.k === 'cloud'), 'a copy takes 5', M.map((n) => n.no)); await pr(p, '[data-mka="del"]').click(); await w(400); await put(p, X + 130, Y + 20, 'Seal the joint'); M = await mks(p); ok(M.some((n) => n.no === 6) && !M.some((n) => n.no === 5), 'a number is not given twice', M.map((n) => n.no));
  const s = await svg(p); ok(/>6<\/text>/.test(s) && /#d0021b/.test(s), 'they print'); await p.keyboard.press('Escape'); await p.locator('[data-ldr="mklist"]').click(); await w(500); const L = () => p.evaluate(() => [...document.querySelectorAll('#a3d-propsbody .a3d-mki b')].map((e) => e.textContent)), H = () => p.evaluate(() => [...document.querySelectorAll('#a3d-propsbody .a3d-mkl .a3d-vlh')].map((e) => e.textContent));
  ok((await L()).length === 5 && await pr(p, '.a3d-pu.late').count() === 1, 'Comments lists them, the late one marked', await L());
  await pr(p, '[data-mkf="fsort"]').selectOption('who'); await w(300); ok((await H()).join() === 'Ann Painter,Bo Joiner,For nobody yet', 'by who it is for', await H()); await shot('by-person');
  await pr(p, '[data-mkf="fwho"]').selectOption('Bo Joiner'); await w(300); ok((await L()).join() === 'Punch item 2: Door handle missing', 'only Bo\'s', await L()); await pr(p, '[data-mkf="fwho"]').selectOption(''); await w(300);
  await pr(p, '[data-mkf="flate"]').check(); await w(300); ok((await L()).length === 1, 'only the late'); await pr(p, '.a3d-mkgo').first().click(); await w(400); await pr(p, '.a3d-mkth [data-mkf="st"]').selectOption('done'); await w(500); M = await mks(p); ok(M[0].st === 'done', 'completed from the list', M[0]); ok(!await pr(p, '.a3d-pu.late').count(), 'it is not late any more'); ok(/stroke="#c25e00"/.test(await svg(p)), 'and hollow on the sheet'); await shot('done');
  const [d] = await Promise.all([p.waitForEvent('download'), pr(p, '[data-mka="csv"]').click()]), c = []; for await (const b of await d.createReadStream()) c.push(b); const t = Buffer.concat(c).toString(); ok(/Punch item,Markup,Comment,Value,For,Due,Status/.test(t) && /Ann Painter/.test(t) && t.includes(day(5)), 'the table has who and when', t.slice(0, 300));
  const f = await p.evaluate(() => window.__a3dPdf.bcf().map((q) => q.text).join('\n')); ok(/<AssignedTo>Bo Joiner<\/AssignedTo>/.test(f) && /<DueDate>/.test(f), 'so have the issues');
  const e = await p.evaluate(() => { const t = window.__a3dProjectEnvelope(); window.__a3dImportProject(t, 'again.json'); return JSON.parse(t).data.pres.pun; }); await w(1500); const B = await p.evaluate(() => JSON.parse(window.__a3dProjectEnvelope()).data.pres); ok(e === 6 && B.pun === 6 && B.boards.some((b) => (b.objs || []).some((n) => n.no === 1 && n.to === 'Ann Painter')), 'saved and opened again', [e, B.pun]);
});
part('copy', async (p, ok) => {
  const { F } = await start(p); await put(p, F.x + 30, F.y + 30, 'One'); await put(p, F.x + 60, F.y + 30, 'Two'); await p.evaluate(() => window.__a3dBrdDupBoard(window.__a3dLdr().id)); await w(600);
  const N = await p.evaluate(() => JSON.parse(window.__a3dProjectEnvelope()).data.pres.boards.map((b) => (b.objs || []).filter((n) => n.no).map((n) => n.no))); ok(JSON.stringify(N) === '[[1,2],[3,4]]', 'a copied sheet\'s items have numbers of their own', N);
});
part('phone', async (p, ok, shot) => {
  await p.evaluate(() => window.__a3dCommandRun('cmd:MARKUP')); await p.locator('.a3d-mk-row [data-ldr="t:mkpunch"]').waitFor({ timeout: 9000 }); await w(600); await p.locator('.a3d-mk-row [data-ldr="t:mkpunch"]').tap(); const b = await p.locator('.a3d-ldr-stage').boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await p.locator('.a3d-ldr-write').fill('Fix the sill'); await p.keyboard.press('Control+Enter'); await w(700);
  const M = await mks(p); ok(M.length === 1 && M[0].no === 1, 'a pin with a finger', M); const o = p.locator('button:not(.a3d-rptab):visible', { hasText: /^Properties$/ }).last(); if (await o.count() && !await pr(p, '[data-mkf="due"]').isVisible().catch(() => false)) await o.tap(); await w(600); ok(await pr(p, '[data-mkf="due"]').first().isVisible(), 'who and when are there'); await shot('phone');
  const R = await p.evaluate(() => [...document.querySelectorAll('#a3d-propsbody [data-mkf]')].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().right))); ok(R.every((x) => x <= 390), 'nothing is wider than the phone', R);
}, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await runParts(PARTS);
