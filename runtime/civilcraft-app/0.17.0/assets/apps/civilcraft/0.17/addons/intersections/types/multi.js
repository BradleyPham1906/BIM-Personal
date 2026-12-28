/* SPDX-License-Identifier: Apache-2.0 */
/** types/multi.js — preset: two to six roads that meet at one point (a Y, five or six approaches). A road that goes on less than 2 m past the point ends there. */
export default {
  id: 'multi', roads: [2, 6],
  ways(tx, t, m, k = 1) { const out = m.roads.flatMap((r) => r.ways.filter((w) => w.len * k > 2)); if (out.length < 3) tx.fail(t('err.few')); return out; },
};
