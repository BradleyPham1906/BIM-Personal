/* bim_phase402_screen_faults_check.mjs -- V402 (docs/work-orders/v402/SPEC.md): no tool covered or cut at any size, whatever panel is open; Ctrl+A takes the
   model; a step's card opens under the numbers; an open panel brings its tools; sizes, storeys, volume and mass in the project's unit.
     node tests/e2e/bim_phase402_screen_faults_check.mjs [part ...]      SHOTS=dir keeps the pictures. The parts run three at a time. */
import { open, w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const seen = (p, s) => p.evaluate((q) => { const e = document.querySelector(q); return !!e && e.getClientRects().length > 0; }, s);
const cs = (p, k) => p.locator(`[data-cs="${k}"]:visible`).first().click();
const names = (p) => p.evaluate(() => [...document.querySelectorAll('#a3d-ctools button:not(.a3d-cgrip,.a3d-ctv)')].filter((b) => b.getClientRects().length).map((b) => b.textContent));
const all = (p) => p.evaluate(() => { window.__a3dSelectFor(window.__a3dState().objs.filter((o) => o.t === 'solid').map((o) => o.id).slice(0, 1)); });
/* each button shown: whole inside the drawing, itself on top at five points, no two over each other */
const faults = (p) => p.evaluate(() => {
  const B = [...document.querySelectorAll('#a3d-ctools button')].filter((b) => b.getClientRects().length), out = [], v = document.querySelector('#acad3d .a3d-vp').getBoundingClientRect(); let last = null;
  if (B.length < 3) out.push('only ' + B.length + ' buttons');
  for (const b of B) { const r = b.getBoundingClientRect(), n = b.textContent || b.className;
    if (r.left < v.left - 1 || r.right > v.right + 1 || r.top < v.top - 1 || r.bottom > v.bottom + 1) out.push(n + ' cut');
    for (const [x, y] of [[.5, .5], [.1, .5], [.9, .5], [.5, .15], [.5, .85]]) { const e = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); if (!e || !b.contains(e)) { out.push(n + ' covered by ' + (e ? e.id || e.className || e.tagName : 'nothing')); break; } }
    if (last && r.left < last.right - 1 && r.top < last.bottom - 1) out.push(n + ' over the one before'); last = r; }
  return out;
});
const widths = async (p, ok, shot, states) => {
  await town(p, [[0, 0, 30, 16, 12.4], [40, 0, 24, 20, 18.6]]);
  for (const st of states) {
    if (st === 'analyze') await p.locator('#a3d-rail .a3d-railbtn[data-tab="analyze"]').click();
    if (st === 'properties') await all(p);
    if (st === 'assistant') await cs(p, 'assist');
    for (const W of [1024, 1280, 1440, 1920]) { await p.setViewportSize({ width: W, height: 900 }); await w(900); const F = await faults(p); ok(!F.length, st + ' at ' + W + ': no tool covered or cut', F); await shot(st + '-' + W); }
  }
};
part('none', (p, ok, shot) => widths(p, ok, shot, ['nothing', 'properties']));
part('analyze', (p, ok, shot) => widths(p, ok, shot, ['analyze']));
part('assistant', (p, ok, shot) => widths(p, ok, shot, ['assistant', 'properties']));
part('more', async (p, ok, shot) => {
  await town(p, [[0, 0, 30, 16, 12.4]]); await p.setViewportSize({ width: 960, height: 800 }); await all(p); await w(900); await p.evaluate(() => { document.querySelector('#a3d-path [data-pa="building"],#a3d-path [data-pa="all"]').click(); }); if (await p.locator('#a3d-pacard [data-paact="step:building"]').count()) await p.locator('#a3d-pacard [data-paact="step:building"]').first().click(); await w(300); await p.keyboard.press('Escape'); await w(700);   /* V405: Building has the widest bar */
  const L = await names(p); ok(L.includes('More') && L[L.length - 1] === 'All tools', 'where they do not all fit, More is there', L); await p.locator('#a3d-ctools [data-cs="more"]').click(); await w(200); await shot('more');
  const R = await p.evaluate(() => [...document.querySelectorAll('#a3d-ltmenu button')].map((b) => b.textContent)); ok(R.length > 0 && !R.some((n) => L.includes(n)), 'it lists the others', R);
  const last = R.includes('Measure') ? 'Measure' : R[0]; await p.locator('#a3d-ltmenu button', { hasText: new RegExp('^' + last + '$') }).click(); await w(700); if (last === 'Measure') ok((await names(p)).includes('Measure'), 'the tool in use is among those shown', await names(p)); ok(!(await faults(p)).length, 'none cut', await faults(p)); await p.keyboard.press('Escape');
  for (const k of ['left', 'right', 'top']) { await p.locator('#a3d-ctools .a3d-cgrip').press({ left: 'ArrowLeft', right: 'ArrowRight', top: 'ArrowUp' }[k]); await w(500); const F = await faults(p); ok(!F.length, 'at the ' + k + ' the same', F); await shot('edge-' + k); }
});
part('keys', async (p, ok, shot) => {
  await town(p, [[0, 0, 30, 16, 12.4], [40, 0, 24, 20, 18.6]]); await p.keyboard.press('Control+a'); await w(400);
  ok(await p.evaluate(() => window.__a3dSelSet().length) === 2 && await p.evaluate(() => String(getSelection()).length) === 0, 'Ctrl+A takes the model, not the page'); await shot('all');
  await cs(p, 'find'); await w(300); await p.keyboard.type('wall'); await p.keyboard.press('Control+a'); await p.keyboard.type('door'); ok(await p.evaluate(() => document.activeElement.value) === 'door', 'in a field, the field\'s text'); await p.keyboard.press('Escape');
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  for (const s of ['site', 'mass', 'building', 'present']) { await p.locator(`#a3d-path [data-pa="${s}"]`).click(); await w(400); ok(await p.evaluate(() => { const a = document.getElementById('a3d-pacard').getBoundingClientRect(), b = document.getElementById('a3d-cnums').getBoundingClientRect(); return b.width > 0 && !(a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) && a.bottom <= innerHeight; }), s + ': the card clears the numbers'); await shot('card-' + s); await p.keyboard.press('Escape'); }
  await p.locator('#a3d-path [data-pa="mass"]').click(); await p.keyboard.press('Escape'); await p.locator('#a3d-rail .a3d-railbtn[data-tab="analyze"]').click(); await w(500); ok((await names(p)).includes('Sun hours'), 'Analyze brings its tools', await names(p));
  await p.locator('#a3d-rail .a3d-railbtn[data-tab="presentation"]').click(); await w(500); ok((await names(p)).includes('Present design'), 'Presentation its own', await names(p)); await p.locator('#a3d-rail .a3d-railbtn[data-tab="layers"]').click(); await w(500); ok((await names(p)).includes('Draw a mass'), 'Layers leaves the step\'s', await names(p));
  const g = await p.evaluate(() => ['a3d-rail', 'a3d-leftpanel', 'a3d-cbar'].map((i) => getComputedStyle(document.getElementById(i)).backgroundColor.match(/\d+/g).map(Number))); ok(g.every((c) => c[2] > c[0]), 'one blue grey', g);
});
part('feet', async (p, ok, shot) => {
  const S = await p.evaluate(() => ({ l: window.__a3dLevels(), u: window.__a3dUsages()[0].ftf })); ok(S.l.every((l) => Math.abs(l.height - 3.048) < 1e-6) && Math.abs(S.u - 3.048) < 1e-6, 'the first storey and a home\'s are 10 feet', S);
  await town(p, [[0, 0, 30, 16, 12.4]]); await p.keyboard.press('Control+a'); await w(800); const t = await p.evaluate(() => document.getElementById('a3d-propsbody').innerText); ok(/Volume \(ft³\)/.test(t) && /Mass \(lb\)/.test(t) && !/m³/.test(t), 'volume and mass in feet and pounds', t.match(/.*(Volume|Mass).*/g)); await shot('feet');
});
part('metric', async (p, ok) => { const S = await p.evaluate(() => ({ l: window.__a3dLevels(), u: window.__a3dUsages()[0].ftf })); ok(S.l.every((l) => l.height === 3) && S.u === 3.1, 'a metric project is as it was', S); }, { locale: 'de-DE' });
const small = async (p, ok, shot) => { await shot('small'); let F = await faults(p); ok(!F.length, 'no tool covered or cut', F); await p.locator('#a3d-path [data-pa="all"]').click(); await w(300); await p.locator('#a3d-pacard .a3d-castep', { hasText: 'Building' }).click(); await w(500); await p.keyboard.press('Escape'); await p.evaluate(() => { const c = document.querySelector('#a3d-path [aria-expanded="true"]'); if (c) c.click(); }); await w(500); F = await faults(p); ok(!F.length, 'nor in Building', F); await shot('small-building'); };
part('phone', small, devices['iPhone 13']); part('tablet', small, devices['iPad (gen 7)']);

const pick = process.argv.slice(2), todo = Object.keys(PARTS).filter((n) => !pick.length || pick.includes(n)); let bad = 0, n0 = 0;
const run = async (n) => {
  const { page, errs, shot, close } = await open(PARTS[n].ctx || {}), out = [], ok = (v, t, x) => { n0++; if (!v) bad++; out.push((v ? '  ok   ' : '  FAIL ') + t + (v || x === undefined ? '' : '  ' + JSON.stringify(x))); }; page.setDefaultTimeout(8000);
  try { await PARTS[n].f(page, ok, (k) => shot(n + '-' + k)); } catch (e) { ok(false, 'ran to the end', String(e).slice(0, 400)); await shot(n + '-stopped'); }
  ok(!errs.length, 'no page errors', errs); await close(); console.log(n + '\n' + out.join('\n'));
};
await Promise.all([0, 1, 2].map(async () => { while (todo.length) await run(todo.shift()); }));
console.log((n0 - bad) + ' of ' + n0 + ' pass'); process.exit(bad ? 1 : 0);
