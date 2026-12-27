/* e10: which menu a right click opens over a building, on a grid of points over it, with the building selected and not. node e10-right-click.mjs */
import { open, w } from './common.mjs';
const { page, errs, close } = await open();
await page.click('#a3d-path [data-pa="mass"]'); await w(300); await page.locator('#a3d-pacard button', { hasText: 'Draw a mass' }).click(); await w(600); await page.keyboard.press('Escape'); await w(300);
const id = await page.evaluate(() => window.__a3dState().objs.find((o) => o.t === 'solid').id);
await page.evaluate(() => window.__a3dCommandRun('act:v:iso')); await w(900);
for (const chosen of [true, false]) {
  const r = await page.evaluate(() => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; }), T = {}, odd = [];
  for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
    const x = r.x + r.w * (.3 + .4 * i / 9), y = r.y + r.h * (.2 + .6 * j / 9);
    await page.evaluate((a) => window.__a3dSelectFor(a), chosen ? [id] : []); await w(20);
    if (!(await page.evaluate(([a, b, c, d]) => { const e = document.elementFromPoint(a, b); return e && e.id === 'a3d-canvas' && !!window.__a3dPickAt(c, d); }, [x, y, x - r.x, y - r.y]))) continue;
    await page.mouse.click(x, y, { button: 'right' }); await w(60);
    const t = await page.evaluate(() => { const m = [...document.querySelectorAll('[role="menu"]')].filter((e) => e.getClientRects().length && e.innerText && e.getBoundingClientRect().top > 60); return m.length ? m[m.length - 1].innerText.split('\n').filter(Boolean).slice(0, 3).join(' | ') : 'no menu'; });
    T[t] = (T[t] || 0) + 1; odd.push([Math.round(x), Math.round(y), t.split(' | ')[0]].join(' ')); await page.keyboard.press('Escape'); await w(30);
  }
  console.log(chosen ? 'selected' : 'not selected', JSON.stringify(T)); if (Object.keys(T).length > 1) console.log(odd.join('; '));
}
console.log('errors', errs.length); await close();
