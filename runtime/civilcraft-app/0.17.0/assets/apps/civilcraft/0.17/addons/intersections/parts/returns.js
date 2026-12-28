/* SPDX-License-Identifier: Apache-2.0 */
/** parts/returns.js — the curve of a connection zone as a curve return record. `in` = how much tighter (a curb or sidewalk line behind the edge). */
export const RETURN_KINDS = [1, 2, 3];
export function returnSpec(z, u, back = 0) {
  const R = u(z.radius) - back, F = u(z.radius) * z.flat - back, o = u(z.shift);
  return z.curve === 1 ? { kind: 1, r: [R], o: [] } : z.curve === 2 ? { kind: 2, r: [F, R], o: [o] } : { kind: 3, r: [F, R, F], o: [o, o] };
}
