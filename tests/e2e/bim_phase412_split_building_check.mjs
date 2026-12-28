/* V412: Building in half of the drawing keeps its Properties, its Project Browser and its ribbon in our panels, with a window of the building chosen (docs/work-orders/v412/SPEC.md).
   Parts run side by side.   node tests/e2e/bim_phase412_split_building_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town, runParts } from './helpers/masses.mjs';
const text = (p) => p.evaluate(() => { const e = document.getElementById('a3d-bimprops'); return e && e.getClientRects().length ? e.innerText : ''; });
const see = (p) => p.evaluate(() => { const f = document.querySelector('.a3d-bca-frame'), r = f.getBoundingClientRect(), h = f.parentNode.getBoundingClientRect(), t = (q) => { const e = document.querySelector(q); return e ? e.innerText : ''; };
  return { page: f.contentWindow.innerWidth, half: Math.round(h.width), over: [r.right - h.right, r.bottom - h.bottom].map((x) => Math.round(Math.abs(x))), scale: f.style.transform, browser: /Floor plans/.test(t('#a3d-leftpanel .a3d-bim-left')), ribbon: [...document.querySelectorAll('.a3d-rib-panels button')].some((b) => b.innerText.trim() === 'Wall') }; });
const split = (p) => p.locator('[data-ribview="split"]').first().click();
async function house(p) {
  await town(p, [[0, 0, 12, 10, 9]], { out: 2 }); await p.locator('.a3d-ll-go', { hasText: /^Building/ }).click(); await p.waitForFunction(() => { const e = document.getElementById('a3d-bimprops'); return e && e.getClientRects().length; }, null, { timeout: 60000 });
  const f = p.frames().find((x) => /bimcraft-app/.test(x.url())); await f.getByText('No thanks').first().click({ timeout: 3000 }).catch(() => {}); await f.getByText('Try a sample file').first().click();
  await p.waitForFunction(() => /sample-house/.test((document.getElementById('a3d-bimprops') || {}).innerText || ''), null, { timeout: 40000 }); await w(1500); return f;
}
/* a window of the house pressed on the screen: nearer first, then the walls gone over until Properties says Window */
async function aWindow(p, f) {
  const b = await p.locator('.a3d-bca-frame').boundingBox(), at = await f.evaluate(() => { const c = [...document.querySelectorAll('main.bc canvas')].map((x) => x.getBoundingClientRect()).sort((q, r) => r.width * r.height - q.width * q.height)[0]; return [c.left + c.width / 2, c.top + c.height / 2, innerWidth]; });
  const k = b.width / at[2], X = b.x + at[0] * k, Y = b.y + at[1] * k; await p.mouse.move(X, Y - 10 * k); for (let i = 0; i < 9; i++) { await p.mouse.wheel(0, -240); await w(50); } await w(700);
  for (let y = 0; y <= 60; y += 10) for (let x = 60; x <= 170; x += 8) { await p.mouse.click(X + x * k, Y + y * k); await w(110); if (/^Window$/m.test(await text(p))) return [x, y]; }
  return null;
}
const half = (width) => ({ ctx: { viewport: { width, height: 956 } }, async f(p, ok, shot) {
  const f = await house(p); await split(p); await w(1500); let s = await see(p);
  ok(s.half < 760 && s.page > 760, 'its half is narrow, and its page has the width it needs', s); ok(s.over.every((x) => x <= 2), 'drawn to fit its half', s.over); ok(s.browser && s.ribbon, 'the Project Browser and the ribbon are there', s);
  const hit = await aWindow(p, f), t = await text(p); await shot('window-' + width); ok(!!hit, 'a window pressed where it is seen: Properties is about it', [hit, t.slice(0, 120)]); ok(t.split('\n').length > 25, 'with its rows', t.split('\n').length);
  const thin = await p.evaluate(() => [...document.querySelectorAll('#a3d-bimprops button')].filter((b) => b.offsetHeight > 60 && b.offsetWidth < 60).map((b) => b.innerText)); ok(!thin.length, 'no button squeezed to a letter a line', thin);
  await split(p); await w(1200); s = await see(p); ok(!s.scale && s.page === s.half, 'Split off: its own size again', s); ok(/^Window$/m.test(await text(p)), 'and the window is still the one shown');
} });
const PARTS = { wide: half(1911), laptop: half(1440),
  /* a tablet upright keeps the layout for one; back on a wide screen the panels are filled again */
  tablet: { ctx: { viewport: { width: 1440, height: 1000 } }, async f(p, ok, shot) {
    await house(p); await p.setViewportSize({ width: 700, height: 1000 }); await w(1500); const s = await see(p), left = await p.evaluate(() => (document.getElementById('a3d-bimprops') || {}).innerHTML || ''); await shot('tablet');
    ok(!s.scale && s.page < 760, 'on a phone or tablet it is not drawn smaller', s); ok(!left, 'and no emptied copy of Properties is left', left.slice(0, 200));
    await p.setViewportSize({ width: 1440, height: 1000 }); await w(1800); ok(/sample-house/.test(await text(p)) && (await see(p)).browser, 'wide again: Properties and the Project Browser are filled again', (await text(p)).slice(0, 120));
  } } };
await runParts(PARTS);
