/* e05: the toolbar of each step, the right side shut and open, at five widths: buttons that are covered or cut; and how many buttons of the toolbar and the rail have both an icon and a name.
   A button is cut when it leaves the window or its own bar, covered when what is under the pointer at its middle is something else. node e05-cut.mjs */
import { open, w } from '../giraffe-snaptrude/common.mjs';
import { town } from '../../../../tests/e2e/helpers/masses.mjs';
const { page: p, errs, close } = await open({ viewport: { width: 1440, height: 900 } }); p.setDefaultTimeout(6000);
await town(p, [[0, 0, 30, 16, 12.4], [40, 0, 24, 20, 18.6]]); await w(400);
const both = await p.evaluate(() => { const o = {}; for (const s of ['#a3d-ctools', '#a3d-rail']) { const L = [...document.querySelectorAll(s + ' button')].filter((e) => e.getClientRects().length && !/^(Other ways|Move the toolbar|Show or hide)/.test(e.getAttribute('aria-label') || e.title || '')); o[s] = L.filter((e) => { const i = e.querySelector('svg,img'); return i && i.getClientRects().length && (e.innerText.trim() || /\w/.test(getComputedStyle(e, '::after').content.replace(/^(none|normal)$/, ''))); })   /* the rail's names are drawn by the stylesheet */.length + ' of ' + L.length; } return o; });
console.log('an icon and its name: ' + JSON.stringify(both));
const bad = () => p.evaluate(() => [...document.querySelectorAll('#a3d-ctools button')].filter((e) => e.getClientRects().length).filter((e) => { const r = e.getBoundingClientRect(), b = document.getElementById('a3d-ctools').getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !(t && (t === e || e.contains(t))) || r.left < b.left - 1 || r.right > b.right + 1 || r.right > innerWidth; }).map((e) => (e.textContent || e.title).trim()));
let all = 0;
for (const side of ['shut', 'open']) for (const W of [1920, 1440, 1280, 1100, 1024]) {
  await p.setViewportSize({ width: W, height: 800 }); await w(500); const out = [];
  for (const s of ['site', 'mass', 'building', 'analyze', 'present']) {
    await p.locator('#a3d-path [data-pa="' + s + '"]').click(); await w(200); await p.keyboard.press('Escape'); await w(200);
    if (side === 'open') { await p.evaluate(() => window.__a3dSelectFor([window.__a3dState().objs[0].id])); await w(350); } else { await p.evaluate(() => window.__a3dSelectFor([])); await w(200); }
    const L = await bad(); all += L.length; if (L.length) out.push(s + ' ' + L.join(', '));
  }
  console.log('right side ' + side + ', ' + W + ' px: ' + (out.join('; ') || 'none'));
}
console.log('covered or cut in all: ' + all + '; errors ' + JSON.stringify(errs)); await close();
