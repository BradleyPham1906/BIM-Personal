/* SPDX-License-Identifier: Apache-2.0 */
/**
 * types/tee.js — preset: a road that ends on another one. A preset = { id, roads: [min, max], ways(tx, t, meeting) → the approaches there are,
 * edge (true = it can stop at the first road's edge of pavement) }. The engine does the rest.
 */
export default {
  id: 'tee', roads: [2, 2], edge: true,
  ways(tx, t, m) {
    const [a, b] = m.roads[0].ways, [c, d] = m.roads[1].ways, far = c.len > d.len ? c : d, near = far === c ? d : c;
    if (Math.min(a.len, b.len) <= 1e-6) tx.fail(t('err.mainend', { name: m.roads[0].name }));
    if (near.len > 0.5 * far.len) tx.fail(t('err.through', { name: m.roads[1].name }));
    return [a, b, far];
  },
};
