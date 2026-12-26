/* SPDX-License-Identifier: Apache-2.0 */
/**
 * micromech.js - Mori-Tanaka stiffness of an aligned short-fiber ply (lane INT). Own code from the literature:
 *   Eshelby (1957) tensor of a prolate spheroidal inclusion in an isotropic matrix, closed forms as tabulated by Mura (Micromechanics of Defects in
 *   Solids, 2nd ed., 1987, section 11) and Tandon and Weng (Polym. Compos. 5, 1984); Mori and Tanaka (Acta Metall. 21, 1973) in the form of
 *   Benveniste (Mech. Mater. 6, 1987):  C = Cm + Vf (Cf - Cm) A [ (1 - Vf) I + Vf A ]^-1,   A = [ I + S Cm^-1 (Cf - Cm) ]^-1.
 * All tensor products are 6x6 matrix products in the Mandel notation (stress and strain vectors with the factor sqrt 2 on the shear
 * components), where a fourth-order tensor with both minor symmetries is a symmetric-or-not 6x6 matrix and the double contraction is a matrix product.
 * Component order 11 22 33 23 13 12; the fiber axis is 1.
 *
 *   eshelbyProlate(a, nu) -> 6x6 Mandel     a = aspect ratio >= 1 (a = 1 is the sphere)
 *   moriTanakaPly(m, f) -> the same record as fiber.js plyStiffness (C11, C22, C12, C23, C66, E1, E2, G12, G23, nu12, nu23, nu21, Vf)
 */
const R2 = Math.SQRT2;

/** The Eshelby tensor of a prolate spheroid (axis 1, aspect ratio a = a1/a2) in a matrix of Poisson ratio nu: independent components. */
export function eshelbyComponents(a, nu) {
  if (a < 1 + 1e-6) a = 1 + 1e-6;
  const a2 = a * a, q = a2 - 1, g = a / Math.pow(q, 1.5) * (a * Math.sqrt(q) - Math.acosh(a)), c = 1 / (8 * (1 - nu));
  const S1111 = (1 / (2 * (1 - nu))) * (1 - 2 * nu + (3 * a2 - 1) / q - (1 - 2 * nu + 3 * a2 / q) * g);
  const S2222 = (3 / 8 / (1 - nu)) * a2 / q + (1 / (4 * (1 - nu))) * (1 - 2 * nu - 9 / (4 * q)) * g;
  const S2233 = (1 / (4 * (1 - nu))) * (a2 / (2 * q) - (1 - 2 * nu + 3 / (4 * q)) * g);
  const S2211 = -(1 / (2 * (1 - nu))) * a2 / q + (1 / (4 * (1 - nu))) * (3 * a2 / q - (1 - 2 * nu)) * g;
  const S1122 = -(1 / (2 * (1 - nu))) * (1 - 2 * nu + 1 / q) + (1 / (2 * (1 - nu))) * (1.5 / q + 1 - 2 * nu) * g;
  const S1212 = (1 / (4 * (1 - nu))) * (1 - 2 * nu - (a2 + 1) / q - 0.5 * (1 - 2 * nu - 3 * (a2 + 1) / q) * g);
  const S2323 = (S2222 - S2233) / 2;
  void c;
  return { S1111, S2222, S3333: S2222, S2233, S3322: S2233, S2211, S3311: S2211, S1122, S1133: S1122, S1212, S1313: S1212, S2323 };
}

const zero6 = () => Array.from({ length: 6 }, () => new Array(6).fill(0));
const mul6 = (A, B) => { const C = zero6(); for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { const a = A[i][k]; if (a) for (let j = 0; j < 6; j++) C[i][j] += a * B[k][j]; } return C; };
const add6 = (A, B, s = 1) => A.map((r, i) => r.map((v, j) => v + s * B[i][j]));
const eye6 = () => { const I = zero6(); for (let i = 0; i < 6; i++) I[i][i] = 1; return I; };
function inv6(M) {
  const n = 6, a = M.map((r, i) => r.concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c];
    for (let k = 0; k < 2 * n; k++) a[c][k] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = a[r][c]; if (f) for (let k = 0; k < 2 * n; k++) a[r][k] -= f * a[c][k]; }
  }
  return a.map((r) => r.slice(n));
}
/** Isotropic stiffness in Mandel notation. */
export function isoMandel(E, nu) {
  const l = E * nu / ((1 + nu) * (1 - 2 * nu)), mu = E / (2 * (1 + nu)), C = zero6();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] = l + (i === j ? 2 * mu : 0);
  for (let i = 3; i < 6; i++) C[i][i] = 2 * mu;
  return C;
}
/** Eshelby tensor as a 6x6 Mandel matrix (component order 11 22 33 23 13 12). */
export function eshelbyProlate(a, nu) {
  const s = eshelbyComponents(a, nu), S = zero6();
  S[0][0] = s.S1111; S[0][1] = s.S1122; S[0][2] = s.S1133; S[1][0] = s.S2211; S[1][1] = s.S2222; S[1][2] = s.S2233; S[2][0] = s.S3311; S[2][1] = s.S3322; S[2][2] = s.S3333;
  S[3][3] = 2 * s.S2323; S[4][4] = 2 * s.S1313; S[5][5] = 2 * s.S1212;
  return S;
}
/** Mori-Tanaka stiffness (6x6 Mandel) of aligned spheroids of aspect a and volume fraction Vf: matrix { E, nu }, fiber { E, nu }. */
export function moriTanakaMandel(m, f, a, Vf) {
  const Cm = isoMandel(m.E, m.nu), Cf = isoMandel(f.E, f.nu), S = eshelbyProlate(a, m.nu), I = eye6();
  const dC = add6(Cf, Cm, -1), Adil = inv6(add6(I, mul6(S, mul6(inv6(Cm), dC))));
  const bracket = inv6(add6(I.map((r) => r.map((v) => v * (1 - Vf))), Adil.map((r) => r.map((v) => v * Vf))));
  return add6(Cm, mul6(dC, mul6(Adil, bracket)), Vf);
}
/** The ply record used by fiber.js (same fields as plyStiffness) from Mori-Tanaka. f = { E, nu, aspect, Vf }. */
export function moriTanakaPly(m, f) {
  const C = moriTanakaMandel(m, f, f.aspect, f.Vf);
  const C11 = C[0][0], C22 = C[1][1], C12 = C[0][1], C23 = C[1][2], C66 = C[5][5] / 2, C44 = C[3][3] / 2;
  // engineering constants of the transversely isotropic ply from the compliance
  const S = inv6(C), E1 = 1 / S[0][0], E2 = 1 / S[1][1], nu12 = -S[1][0] / S[0][0], nu21 = nu12 * E2 / E1, G12 = 1 / (2 * S[5][5]) , G23 = 1 / (2 * S[3][3]), nu23 = -S[2][1] / S[1][1];
  void C44; void R2;
  return { E1, E2, G12, G23, nu12, nu23, nu21, C11, C22, C12, C23, C66, Vf: f.Vf, method: 'mori-tanaka' };
}
