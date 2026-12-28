/* SPDX-License-Identifier: Apache-2.0 */
/** types/cross.js — preset: two roads that both run on past the crossing, at any angle. */
export default {
  id: 'cross', roads: [2, 2],
  ways(tx, t, m) { for (const r of m.roads) if (Math.min(...r.ways.map((w) => w.len)) <= 1e-6) tx.fail(t('err.noleg', { name: r.name })); return m.roads.flatMap((r) => r.ways); },
};
