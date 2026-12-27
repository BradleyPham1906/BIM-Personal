/* places.mjs -- V404: press a thing where it lives now: the Menu, Settings at the rail's foot, the left's panels and views, the bar. */
import { loadEngine } from '../../unit/helpers/engine.mjs';
import { w } from '../../../docs/research/experiments/giraffe-snaptrude/common.mjs';
const E = loadEngine(), LEFT = Object.fromEntries(E.BIM_CS_LEFT.map((t) => [t[1], t[0]]));
const shown = (p, s) => p.locator(s + ':visible').count();
const rail = async (p) => { if (!(await shown(p, '#a3d-rail'))) { await p.locator('#a3d-cbar [data-cs="panel"]').click(); await w(300); } };
export async function go(p, id) {
  const z = E.bimPlOf(id, E.BIM_PLACES);
  if (z === 'menu' || z === 'set') {
    if (!(await shown(p, '#a3d-cmenu [data-csm="' + id + '"]'))) { if (z === 'set') { await rail(p); await p.locator('#a3d-cset').click(); } else await p.locator('#a3d-cbar [data-cs="menu"]').click(); }
    await p.locator('#a3d-cmenu [data-csm="' + id + '"]').first().click();
  } else if (id.startsWith('tab:')) { const shut = !(await shown(p, '#a3d-rail')); await rail(p); if (!(shut && await p.evaluate((t) => document.getElementById('a3d-shell').getAttribute('data-tab') === t, id.slice(4)))) await p.locator('#a3d-rail [data-tab="' + id.slice(4) + '"]').click(); }
  else if (id.startsWith('view:')) {
    if (await p.evaluate(() => { const s = document.getElementById('a3d-shell'); return s.classList.contains('collapsed') || s.getAttribute('data-tab') !== 'browser'; })) await go(p, 'tab:browser');
    await p.locator('#a3d-leftpanel .a3d-bname', { hasText: new RegExp('^' + LEFT[id] + '$') }).first().click();
  } else if (id === 'cs:props') await p.locator('#a3d-cbar [data-cs="props"]').click();
  else throw new Error('no way to ' + id);
  await w(350);
}
