/* SPDX-License-Identifier: Apache-2.0 */
/**
 * anisok.js - the stiffness matrix of the quadratic tetrahedron (tet10, node order of lib/fem/tet10.js) for a GENERAL 6x6 material matrix D
 * (lane INT). The shared lib/fem/tet10.js builds K from an isotropic (E, nu) only; the fiber-filled grades of the warpage solve need an anisotropic D,
 * so this file repeats the same integration (Stroud conical product rule, 27 points) around the exported shape functions. D order: xx yy zz xy yz zx
 * with engineering shear strains (the order of the B matrix below); a D from dMatrix(E, nu) gives exactly tetK (checked in test/integration.mjs).
 *   tetKaniso(X30, D36, K?) -> Float64Array(900)
 */
import { shapes } from '../fem/tet10.js';

const GL3 = [[-Math.sqrt(0.6), 5 / 9], [0, 8 / 9], [Math.sqrt(0.6), 5 / 9]];
const SH = (() => {
  const out = [];
  for (const [a, wa] of GL3) for (const [b, wb] of GL3) for (const [c, wc] of GL3) {
    const u = (a + 1) / 2, v = (b + 1) / 2, w = (c + 1) / 2, x = u, y = v * (1 - u), z = w * (1 - u) * (1 - v);
    out.push({ ...shapes(x, y, z), w: wa * wb * wc / 8 * (1 - u) ** 2 * (1 - v) });
  }
  return out;
})();

export function tetKaniso(X, D, K = new Float64Array(900)) {
  const g = new Float64Array(30), B = Array.from({ length: 6 }, () => new Float64Array(30)), DB = Array.from({ length: 6 }, () => new Float64Array(30));
  K.fill(0);
  for (const s of SH) {
    const dN = s.dN, J = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let a = 0; a < 10; a++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) J[3 * r + c] += dN[3 * a + c] * X[3 * a + r];
    const det = J[0] * (J[4] * J[8] - J[5] * J[7]) - J[1] * (J[3] * J[8] - J[5] * J[6]) + J[2] * (J[3] * J[7] - J[4] * J[6]);
    const inv = [(J[4] * J[8] - J[5] * J[7]) / det, (J[2] * J[7] - J[1] * J[8]) / det, (J[1] * J[5] - J[2] * J[4]) / det,
      (J[5] * J[6] - J[3] * J[8]) / det, (J[0] * J[8] - J[2] * J[6]) / det, (J[2] * J[3] - J[0] * J[5]) / det,
      (J[3] * J[7] - J[4] * J[6]) / det, (J[1] * J[6] - J[0] * J[7]) / det, (J[0] * J[4] - J[1] * J[3]) / det], w = det * s.w;
    for (let a = 0; a < 10; a++) for (let c = 0; c < 3; c++) g[3 * a + c] = dN[3 * a] * inv[c] + dN[3 * a + 1] * inv[3 + c] + dN[3 * a + 2] * inv[6 + c];
    for (let a = 0; a < 10; a++) {
      const gx = g[3 * a], gy = g[3 * a + 1], gz = g[3 * a + 2];
      B[0][3 * a] = gx; B[1][3 * a + 1] = gy; B[2][3 * a + 2] = gz;
      B[3][3 * a] = gy; B[3][3 * a + 1] = gx; B[4][3 * a + 1] = gz; B[4][3 * a + 2] = gy; B[5][3 * a] = gz; B[5][3 * a + 2] = gx;
    }
    for (let r = 0; r < 6; r++) { DB[r].fill(0); for (let k = 0; k < 6; k++) { const d = D[6 * r + k]; if (d) for (let j = 0; j < 30; j++) DB[r][j] += d * B[k][j]; } }
    for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) { let sum = 0; for (let k = 0; k < 6; k++) sum += B[k][i] * DB[k][j]; K[i * 30 + j] += sum * w; }
  }
  return K;
}
