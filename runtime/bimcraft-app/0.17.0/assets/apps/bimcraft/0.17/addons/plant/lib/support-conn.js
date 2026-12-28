/* SPDX-License-Identifier: Apache-2.0 */
/**
 * support-conn.js — connection and base plate checks of a pipe support (FX.1359). DOM-free, imports only the hanger engine's bolt area (tested in Node
 * against hand-worked figures). A hand check of a plate with bolts to a support, EN 1993-1-8 style, with the anchor's capacities TYPED by the person
 * (nothing of a maker's is built in). A drafting aid: the engineer of record owns the result. Also: the bolt group in bending (the load at a typed height over
 * the plate, the couple taken by two bolt lines at a typed pitch), prying as the equivalent T-stub of EN 1993-1-8 table 6.2 (modes 1 to 3; effective length = the plate width, two
 * bolt lines), concrete cone and pry-out of EN 1992-4 7.2 (cast-in or post-installed, cracked or not), and a fillet weld to the plate by the simplified method of EN 1993-1-8 4.5.3.3.
 * What is NOT built: punching, the pull-out, splitting, blow-out and concrete edge modes of EN 1992-4 (the typed NRd and VRd stand for them), stiffened plates, column bases.
 *
 *   checkConnection({ N, Nc, V, bolts, plate, m, rows, anchor, concrete, settings }) → { rows: [{ code, util, ok, value, limit, unit, clause, note? }], notChecked: [code], ok }
 *     ecc (mm, height of the load above the plate), pitch (mm between the two bolt lines), anchor also { hef (mm), c (mm to the concrete edge), cracked, castIn }, weld { a (throat mm), L (total length mm), fu? (MPa, else the plate's), betaW? (0.9) }
 *     N   tension on the fixing in N (a hanger's weight), Nc compression on the plate in N (a shoe's weight), V shear in N (the horizontal load)
 *     bolts  { n, size: 'M12', cls: '8.8', fub? (MPa), As? (mm2), d0? (hole, mm; default d + 2), e1?, e2? (mm, edge distances in the plate) }
 *     plate  { b, h, t (mm), fy, fu (MPa) }      m = lever arm from the bolt line to the supporting web or edge (mm); rows = bolt lines in tension (default 2)
 *     anchor { NRd, VRd }  (N per anchor, typed)     concrete { fck (MPa), kj? (default 1: no spread assumed), alphaCc? (default 1) }
 *     settings { gammaM0 (1.00), gammaM2 (1.25), gammaC (1.5) }
 *   connLoads(support, hentry) → { N, Nc, V }   the load on the fixing of one support from its reactions (and horizontal loads)
 * SOURCES: bolt tension and shear EN 1993-1-8 table 3.4 (k2 = 0.9; alpha_v 0.6 for 4.6, 5.6, 8.8, 0.5 for 4.8, 5.8, 6.8, 10.9; gamma M2 1.25 recommended);
 * interaction table 3.4 (Fv/Fv,Rd + Ft/(1.4 Ft,Rd) <= 1); bearing table 3.4 (k1, alpha_b); plate bending EN 1993-1-1 6.2.5 (Wpl fy / gamma M0);
 * concrete bearing EN 1993-1-8 6.2.5 and EN 1992-1-1 3.1.6 (fcd = alpha_cc fck / gamma C; fjd = 2/3 kj fcd); hole clearance EN 1090-2 table 11 (2 mm to M24).
 */
import { rodArea, ROD_FUB, anchorUse } from './hanger-calc.js';

const given = (v) => (v === '' || v === null || v === undefined ? null : Number.isFinite(Number(v)) ? Number(v) : null);
const ALPHA_V = { '4.6': 0.6, '5.6': 0.6, '8.8': 0.6, '4.8': 0.5, '5.8': 0.5, '6.8': 0.5, '10.9': 0.5 };
const FUB = { ...ROD_FUB, '10.9': 1000 };
const row = (code, value, limit, unit, clause, note = '') => ({ code, value, limit, unit, clause, note, util: limit > 0 ? value / limit : Infinity, ok: value <= limit + 1e-9 });

export function checkConnection(x = {}) {
  const S = { gammaM0: 1, gammaM2: 1.25, gammaC: 1.5, ...(x.settings || {}) };
  const N = Math.max(0, given(x.N) ?? 0), Nc = Math.max(0, given(x.Nc) ?? 0), V = Math.max(0, given(x.V) ?? 0);
  const B = x.bolts || {}, P = x.plate || {}, n = given(B.n), rows = [], notChecked = [];
  const size = B.size, cls = B.cls;
  const As = given(B.As) ?? (size ? rodArea(size) : null), fub = given(B.fub) ?? FUB[cls] ?? null, d = size ? Number(String(size).replace(/^M/, '')) : null;
  // the bolt group in bending: M = V x ecc is taken as a couple between two bolt lines at `pitch`, half the bolts on each
  const ecc = Math.max(0, given(x.ecc) ?? 0), pitch = given(x.pitch), M = V * ecc;
  const couple = M > 0 && pitch > 0 ? M / pitch : 0, Nt = N + couple;   // N: total tension on the bolts of the tension line
  if (M > 0 && !(pitch > 0)) notChecked.push('group-bending');
  if (!n || n < 1 || !As || !fub) notChecked.push('bolt-tension', 'bolt-shear', 'bolt-combined', 'bolt-bearing', 'anchor');
  else {
    const half = Math.max(1, Math.floor(n / 2)), Ft = N / n + couple / half, Fv = V / n;
    const FtRd = 0.9 * fub * As / S.gammaM2, av = ALPHA_V[cls] ?? 0.5, FvRd = av * fub * As / S.gammaM2;
    if (Ft > 0) rows.push(row('bolt-tension', Ft, FtRd, 'N', 'EN 1993-1-8 table 3.4', couple ? 'bolt line in tension: N/n plus the couple' : ''));
    if (V > 0) rows.push(row('bolt-shear', Fv, FvRd, 'N', 'EN 1993-1-8 table 3.4', 'thread in the shear plane'));
    if (Ft > 0 && V > 0) { const u = Fv / FvRd + Ft / (1.4 * FtRd); rows.push({ code: 'bolt-combined', value: u, limit: 1, unit: '', clause: 'EN 1993-1-8 table 3.4', note: '', util: u, ok: u <= 1 + 1e-9 }); }
    // bearing of the plate on the bolt: needs the plate's fu and the edge distances
    const fu = given(P.fu), t = given(P.t), e1 = given(B.e1), e2 = given(B.e2), d0 = given(B.d0) ?? (d ? d + 2 : null);
    if (V > 0) {
      if (fu && t && e1 && e2 && d0 && d) {
        const ab = Math.min(e1 / (3 * d0), fub / fu, 1), k1 = Math.min(2.8 * e2 / d0 - 1.7, 2.5);
        rows.push(row('bolt-bearing', Fv, k1 * ab * fu * d * t / S.gammaM2, 'N', 'EN 1993-1-8 table 3.4', 'end bolt'));
      } else notChecked.push('bolt-bearing');
    }
    // anchors: the typed design resistances
    const A = x.anchor || {}, NRd = given(A.NRd), VRd = given(A.VRd);
    if ((N > 0 || V > 0)) {
      const u = anchorUse(Ft, Fv, NRd, VRd);
      if (u === null) notChecked.push('anchor');
      else rows.push({ code: 'anchor', value: u, limit: 1, unit: '', clause: 'EN 1992-4 table 7.3 (typed NRd, VRd)', note: '', util: u, ok: u <= 1 + 1e-9 });
      // concrete cone of the tension line and pry-out in shear (EN 1992-4 7.2.1.4 and 7.2.2.4)
      const hef = given(A.hef), fck = given(x.concrete?.fck), nT = M > 0 ? half : n;
      if (hef > 0 && fck > 0) {
        const NRk = coneResistance({ hef, fck, cracked: A.cracked !== false, castIn: !!A.castIn, n: nT, s: given(B.e2) && given(P.b) ? Math.max(0, given(P.b) - 2 * given(B.e2)) : 0, pitch: M > 0 ? 0 : pitch || 0, c: given(A.c) });
        const gMc = S.gammaC * 1.0, total = N + couple;
        if (total > 0) rows.push(row('concrete-cone', total, NRk / gMc, 'N', 'EN 1992-4 7.2.1.4', nT > 1 ? nT + ' anchors, spacing from the plate' : 'one anchor'));
        if (V > 0) { const all = coneResistance({ hef, fck, cracked: A.cracked !== false, castIn: !!A.castIn, n, s: given(B.e2) && given(P.b) ? Math.max(0, given(P.b) - 2 * given(B.e2)) : 0, pitch: pitch || 0, c: given(A.c) }); rows.push(row('pry-out', V, (hef < 60 ? 1 : 2) * all / gMc, 'N', 'EN 1992-4 7.2.2.4', 'k8 = ' + (hef < 60 ? 1 : 2))); }
      } else notChecked.push('concrete-cone', 'pry-out');
    }
  }
  // plate bending from the bolt tension, a strip cantilevering over the lever arm m
  const b = given(P.b), t = given(P.t), fy = given(P.fy), m = given(x.m), nr = Math.max(1, given(x.rows) ?? 2);
  if (N > 0) {
    if (b && t && fy && m) rows.push(row('plate-bending', (N / nr) * m, (b * t * t / 4) * fy / S.gammaM0, 'N·mm', 'EN 1993-1-1 6.2.5', `${nr} bolt lines, width b`));
    else notChecked.push('plate-bending');
  }
  // prying: the plate and its two bolt lines as an equivalent T-stub (EN 1993-1-8 table 6.2, method 1)
  if (Nt > 0 && n >= 2 && As && fub) {
    const e = given(B.e2);
    if (b && t && fy && m && e) {
      const Mpl = 0.25 * b * t * t * fy / S.gammaM0, FtRd = 0.9 * fub * As / S.gammaM2, ne = Math.min(e, 1.25 * m), sum = n * FtRd;
      const modes = [4 * Mpl / m, (2 * Mpl + ne * sum) / (m + ne), sum], F = Math.min(...modes), mode = modes.indexOf(F) + 1;
      rows.push(row('prying', Nt, F, 'N', 'EN 1993-1-8 table 6.2', 'mode ' + mode + ' governs'));
    } else notChecked.push('prying');
  }
  // the fillet weld between the pipe shoe or cleat and the plate (simplified method: resultant force per length against fvw,d x throat)
  const W = x.weld || {}, a = given(W.a), L = given(W.L);
  if (N > 0 || V > 0 || Nc > 0) {
    const fu = given(W.fu) ?? given(P.fu), bw = given(W.betaW) ?? 0.9;
    if (a > 0 && L > 0 && fu) {
      const perN = (N + Nc) / L + (M > 0 ? 6 * M / (L * L) : 0), perV = V / L, fvw = fu / (Math.sqrt(3) * bw * S.gammaM2);
      rows.push(row('weld', Math.hypot(perN, perV), fvw * a, 'N/mm', 'EN 1993-1-8 4.5.3.3', 'throat ' + a + ' mm, length ' + L + ' mm'));
    } else notChecked.push('weld');
  }
  // bearing on the concrete or grout under the plate
  if (Nc > 0) {
    const C = x.concrete || {}, fck = given(C.fck), h = given(P.h);
    if (b && h && fck) { const kj = given(C.kj) ?? 1, acc = given(C.alphaCc) ?? 1, fjd = (2 / 3) * kj * acc * fck / S.gammaC; rows.push(row('concrete-bearing', Nc / (b * h), fjd, 'MPa', 'EN 1993-1-8 6.2.5', 'no load spread beyond the plate')); }
    else notChecked.push('concrete-bearing');
  }
  return { rows, notChecked: [...new Set(notChecked)], ok: rows.every((r) => r.ok) };
}

/**
 * Characteristic concrete cone resistance NRk,c in N of n anchors in one or two lines (EN 1992-4 7.2.1.4): N0 = k1 sqrt(fck) hef^1.5 with k1 = 7.7 cracked / 11.0 uncracked
 * (cast-in 8.9 / 12.7), area ratio Ac,N / A0c,N with scr = 3 hef and ccr = 1.5 hef, and psi s,N = 0.7 + 0.3 c / ccr when an edge is nearer than ccr. s = spacing across the line,
 * pitch = spacing between two lines (0 = one line), c = the distance to the nearest concrete edge (empty = far away). No eccentricity and no shell spalling factor.
 */
export function coneResistance({ hef, fck, cracked = true, castIn = false, n = 1, s = 0, pitch = 0, c = null } = {}) {
  const k1 = castIn ? (cracked ? 8.9 : 12.7) : (cracked ? 7.7 : 11.0);
  const N0 = k1 * Math.sqrt(fck) * Math.pow(hef, 1.5), ccr = 1.5 * hef, scr = 3 * hef;
  const edge = c > 0 ? Math.min(c, ccr) : ccr, inLine = n > 1 ? Math.min(pitch > 0 ? Math.ceil(n / 2) : n, n) : 1;
  const across = inLine > 1 ? Math.min(s, scr) * (inLine - 1) : 0, along = n > 1 && pitch > 0 ? Math.min(pitch, scr) : 0;
  const area = (edge + across + ccr) * (ccr + along + ccr), A0 = scr * scr;
  const psi = c > 0 ? Math.min(1, 0.7 + 0.3 * c / ccr) : 1;
  return N0 * Math.min(area / A0, n) * psi;
}

/** The load on the fixing of one support. `support.type`: a hanger or spring pulls on what holds it (N); the others press on it (Nc). V = the horizontal load on the structure. */
export function connLoads(support, h = null) {
  const wz = Math.abs(support?.reactions?.weight?.[2] || 0) || (h && h.weight) || 0;   // the stress reaction, else the tributary weight the horizontal loads used
  const hang = support?.type === 'hanger' || support?.type === 'spring';
  const Fa = h ? Math.abs(h.friction + h.anchor) + 0 : 0, Fl = h ? h.seismic.lateral : 0, Fs = h ? h.seismic.axial : 0;
  const V = Math.hypot(Fa + Fs, Fl);
  return { N: hang ? wz + (h ? h.seismic.vertical : 0) : 0, Nc: hang ? 0 : wz + (h ? h.seismic.vertical : 0), V };
}
