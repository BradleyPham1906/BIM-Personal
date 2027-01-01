/* SPDX-License-Identifier: Apache-2.0 */
/**
 * materials.js - flow stress, thermal properties, forging windows and friction of the Rolling and Forging add-on (lane A). DOM-free, own code,
 * SI units everywhere (Pa, K, kg/m3, J/kg/K, W/m/K). Every grade is GENERIC and TYPICAL: none is a supplier's certified data.
 *
 * FLOW STRESS LAWS (all temperatures in K at the interface)
 *   'hensel-spittel' (T inside the law in degC, A in Pa):
 *     sf = A e^(m1 T) phi^m2 rate^m3 e^(m4/phi) (1+phi)^(m5 T) rate^(m8 T)          m5 and m8 are optional (0 = the reduced law of the spec)
 *   'sellars-tegart': Z = rate e^(Q/(R T)), sf = asinh((Z/A)^(1/n)) / alpha       (A 1/s, alpha 1/Pa, Q J/mol, T in K)
 *   [Hensel, Spittel 1978; Sellars, McTegart, Acta Metall. 14 (1966) 1136]
 *   Strain, rate and temperature are held inside the range each grade's data supports (mat.range), a little beyond it for temperature.
 *
 * WHERE THE CONSTANTS COME FROM (mat.check, mat.cite, mat.note say it per grade)
 *   [ALTAN] Altan, Ngaile, Shen, Cold and Hot Forging, ASM 2005: tables 4.7 (steels), 4.8 (aluminum), 4.9 (copper alloys), 4.10 (titanium) give
 *     C and m of sf = C rate^m at test temperatures and strains. The Hensel-Spittel constants marked "our fit" are our own least-squares fit
 *     (ln sf) to those table points; they are not printed in any source. mat.ref.tol is the largest error of the fit (or of the check) stated.
 *   6061: Hensel-Spittel set of the QForm material database as printed in Table 2 of the ESAFORM 2025 extrusion paper (qform3d.com), checked against
 *     ALTAN table 4.13.
 *   316L: Sellars-Tegart constants of 316LN at strain 0.2, Zhang et al., PLoS ONE 9(11) e102687 (2014) (alpha is the corrected 0.008757). Partial.
 *   Alloy 718: hyperbolic-sine fit to peak stress, IN718 950-1100 degC, UPCommons paper "Microstructural evolution and constitutive equations of
 *     Inconel 718"; checked against ALTAN table 4.12 (54 ksi at 2000 F, 46 ksi at 2100 F).
 *   Forging windows: ALTAN table 14.1 (Sabroff et al. 1968) class ranges, narrowed per grade by typical practice (partial).
 *   Shear friction factors: ALTAN ch. 7 (graphite 0.2-0.4 for steel, copper, aluminum; glass 0.1-0.3 for titanium and superalloys; dry 0.7-1.0).
 *
 * PARTIAL (from memory, not checked against a printed source): rho, cp, k (the steel forms are the EN 1993-1-2 expressions), emissivity, E, nu,
 * overheat limits, scale constants (only the 1.5-3 % per gas heat of carbon steel has a source found on the web).
 */

export const C2K = 273.15;
export const RGAS = 8.314;
const KSI = 6894757.293;

/** Piecewise-linear lookup [[x, v], ...], held at the ends; a plain number or a function passes through. */
export function tableAt(tab, T) {
  if (typeof tab === 'number') return tab;
  if (typeof tab === 'function') return tab(T);
  const n = tab.length;
  if (T <= tab[0][0]) return tab[0][1];
  if (T >= tab[n - 1][0]) return tab[n - 1][1];
  let i = 1; while (tab[i][0] < T) i++;
  const a = tab[i - 1], b = tab[i];
  return a[1] + (b[1] - a[1]) * ((T - a[0]) / (b[0] - a[0]));
}
export const rhoAt = (m, T) => tableAt(m.rho, T);
export const cpAt = (m, T) => tableAt(m.cp, T);
export const kAt = (m, T) => tableAt(m.k, T);

const clamp = (v, r) => (r ? Math.min(Math.max(v, r[0]), r[1]) : v);

/** Flow stress [Pa] at true strain phi, strain rate phiDot [1/s], temperature T [K]. */
export function flowStress(mat, phi, phiDot, T) {
  const g = mat.range || {};
  const e = Math.max(clamp(phi, g.phi), 1e-4), r = clamp(Math.max(phiDot, 1e-3), g.rate);
  const t = g.T ? clamp(T, [g.T[0] - 150, g.T[1] + 100]) : T;
  if (mat.law === 'sellars-tegart') {
    const c = mat.st, lnZA = Math.log(r) + c.Q / (RGAS * t) - Math.log(c.A);
    return Math.asinh(Math.exp(lnZA / c.n)) / c.alpha;
  }
  const h = mat.hs, tc = t - C2K;
  return h.A * Math.exp(h.m1 * tc + h.m4 / e) * Math.pow(e, h.m2) * Math.pow(r, h.m3 + (h.m8 || 0) * tc) * Math.pow(1 + e, (h.m5 || 0) * tc);
}

/** Mean flow stress between two strains at one rate and temperature: (1/(phi1-phi0)) integral, Simpson with 16 intervals. */
export function meanFlowStress(mat, phi0, phi1, phiDot, T) {
  const d = phi1 - phi0;
  if (!(Math.abs(d) > 1e-12)) return flowStress(mat, phi1, phiDot, T);
  const n = 16, h = d / n;
  let s = flowStress(mat, phi0, phiDot, T) + flowStress(mat, phi1, phiDot, T);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * flowStress(mat, phi0 + i * h, phiDot, T);
  return s / (3 * n);
}

/** Temperature rise [K] from plastic work: beta sf phi / (rho cp), beta = 0.9 [Taylor, Quinney 1934]. */
export function adiabaticRise(mat, sigma, phi, T, beta = 0.9) {
  return beta * sigma * phi / (rhoAt(mat, T) * cpAt(mat, T));
}

// ------------------------------------------------------------------ friction

/** Shear factor m by lubricant class [ALTAN ch. 7]; mu = m / sqrt(3) is the sticking-limit conversion, not a measured Coulomb value. */
export const LUBRICANTS = { dry: 0.8, 'graphite-water': 0.3, 'graphite-oil': 0.25, glass: 0.2 };
export function frictionFor(lubricant) {
  const id = lubricant === 'none' ? 'dry' : lubricant;
  const m = Object.hasOwn(LUBRICANTS, id) ? LUBRICANTS[id] : LUBRICANTS['graphite-water'];
  return { m, mu: m / Math.sqrt(3) };
}

// ------------------------------------------------------------------ grades

const tabC = (rows) => rows.map(([c, v]) => [c + C2K, v]);
const sample = (f) => tabC([20, 100, 200, 300, 400, 500, 600, 650, 700, 720, 730, 735, 740, 750, 770, 800, 850, 900, 1000, 1100, 1200, 1300].map((c) => [c, f(c)]));
// EN 1993-1-2 forms (partial: written from memory)
const steelCp = sample((t) => (t <= 600 ? 425 + 0.773 * t - 1.69e-3 * t * t + 2.22e-6 * t * t * t : t <= 735 ? 666 + 13002 / (738 - t) : t <= 900 ? 545 + 17820 / (t - 731) : 650));
const steelK = sample((t) => (t <= 800 ? 54 - 3.33e-2 * t : 27.3));
const ssCp = sample((t) => 450 + 0.280 * t - 2.91e-4 * t * t + 1.34e-7 * t * t * t);
const ssK = sample((t) => 14.6 + 1.27e-2 * t);

const flat = (v) => tabC([[20, v], [1300, v]]);
const STEEL = { rho: flat(7850), cp: steelCp, k: steelK, eps: 0.7, E: 210e9, nu: 0.3, scale: { pct: { gas: 2.0, electric: 1.0, induction: 0.5 }, k0: 6.1e-4, Q: 169452 } };
const STAINLESS = { rho: flat(7900), cp: ssCp, k: ssK, eps: 0.4, E: 200e9, nu: 0.3, scale: { pct: { gas: 1.0, electric: 0.6, induction: 0.3 } } };
const ALU = (rho, k0, k1) => ({ rho: flat(rho), cp: tabC([[20, 0.41 * 20 + 903], [600, 0.41 * 600 + 903]]), k: tabC([[20, k0 + k1 * 20], [600, k0 + k1 * 600]]), eps: 0.2, E: 70e9, nu: 0.33 });

const hs = (A, m1, m2, m3, m4, m5 = 0, m8 = 0) => ({ law: 'hensel-spittel', hs: { A: A * 1e6, m1, m2, m3, m4, m5, m8 } });
const st = (lnA, alphaPerMPa, n, Qkj) => ({ law: 'sellars-tegart', st: { A: Math.exp(lnA), alpha: alphaPerMPa / 1e6, n, Q: Qkj * 1000 } });
const win = (lo, hi, over) => ({ window: { Tmin: lo + C2K, Tmax: hi + C2K, Toverheat: over + C2K } });
const rng = (phi, rate, lo, hi) => ({ range: { phi, rate, T: [lo + C2K, hi + C2K] } });
// reference point: temperature [degC], strain, rate, flow stress [ksi], relative tolerance, where it is from
const ref = (c, phi, rate, ksi, tol, from) => ({ ref: { T: c + C2K, phi, phiDot: rate, sigma: ksi * KSI, tol, from } });
const pt = (c, phi, rate, C, m, tol, what) => ref(c, phi, rate, C * Math.pow(rate, m), tol, what);

const GRADES = [
  { id: '1020', name: 'Carbon steel 1020', family: 'carbon steel', ...STEEL, ...win(850, 1200, 1300), ...hs(3650.43, -0.0027415, 0.37417, -0.12574, 0, -0.0010393, 0.00023975), ...rng([0.05, 0.7], [0.1, 100], 900, 1200),
    check: 'partial', cite: 'ALTAN table 4.7, AISI 1016; our fit', note: 'Data of AISI 1016, the nearest grade in the table.', ...pt(1100, 0.3, 10, 13.4, 0.109, 0.16, 'ALTAN 4.7, 1016') },
  { id: '1045', name: 'Carbon steel 1045', family: 'carbon steel', ...STEEL, ...win(850, 1180, 1280), ...hs(12703.1, -0.0037235, 0.33208, -0.1814, 0, -0.00079387, 0.000294), ...rng([0.05, 0.4], [0.1, 100], 900, 1200),
    check: 'confirmed', cite: 'ALTAN table 4.7, AISI 1045; our fit', note: 'Data up to strain 0.4; held there beyond.', ...pt(1100, 0.3, 10, 15.8, 0.162, 0.16, 'ALTAN 4.7, 1045') },
  { id: '4140', name: 'Alloy steel 4140', family: 'alloy steel', ...STEEL, ...win(850, 1180, 1260), ...hs(3648.6, -0.0028341, 0.28083, -0.071762, 0, -0.00072849, 0.000179), ...rng([0.05, 0.7], [0.1, 100], 900, 1200),
    check: 'partial', cite: 'ALTAN table 4.7, 0.35 C Mn-Mo alloy steel; our fit', note: 'Data of a 0.35 C, 1.5 Mn, 0.28 Mo steel without chromium, the nearest row; not 4140 itself.', ...pt(1100, 0.3, 10, 14.4, 0.105, 0.09, 'ALTAN 4.7, alloy steel') },
  { id: '4340', name: 'Alloy steel 4340', family: 'alloy steel', ...STEEL, ...win(850, 1180, 1260), ...hs(3635.49, -0.0031988, -0.062396, -0.10915, -0.04119, 0.000041861, 0.000208), ...rng([0.1, 0.7], [0.1, 100], 900, 1200),
    check: 'partial', cite: 'ALTAN table 4.7, AISI 4337; our fit', note: 'Data of AISI 4337. Checked against the 4340 average of ALTAN table 4.12.', ...ref(1037.8, 0.5, 12, 25, 0.2, 'ALTAN 4.12, AISI 4340 at 1900 F') },
  { id: '52100', name: 'Bearing steel 52100', family: 'alloy steel', ...STEEL, ...win(850, 1150, 1200), ...hs(5225.47, -0.0037239, -0.083423, -0.088, -0.040781, -0.000091433, 0.00022375), ...rng([0.1, 0.7], [0.1, 100], 900, 1200),
    check: 'confirmed', cite: 'ALTAN table 4.7, AISI 52100; our fit', note: '', ...pt(1100, 0.3, 10, 12.0, 0.143, 0.07, 'ALTAN 4.7, 52100') },
  { id: '304', name: 'Stainless steel 304', family: 'stainless steel', ...STAINLESS, ...win(1100, 1250, 1300), ...hs(5452.34, -0.0028638, 0.30581, -0.15854, 0, -0.00077609, 0.00023325), ...rng([0.05, 0.7], [0.1, 100], 900, 1200),
    check: 'partial', cite: 'ALTAN table 4.7, AISI 302; our fit', note: 'Data of AISI 302 (18.6 Cr, 7.7 Ni), the nearest grade in the table.', ...pt(1100, 0.3, 10, 19.5, 0.089, 0.1, 'ALTAN 4.7, 302') },
  { id: '316l', name: 'Stainless steel 316L', family: 'stainless steel', ...STAINLESS, ...win(1100, 1250, 1300), ...st(38.83, 0.008757, 5.9029, 477.32), ...rng([0.05, 0.7], [0.001, 10], 900, 1200),
    check: 'partial', cite: 'Zhang et al., PLoS ONE 2014, 316LN at strain 0.2', note: 'Nitrogen-alloyed 316LN, one strain (0.2): no strain dependence. No independent point for 316L.' },
  { id: '6061', name: 'Aluminum 6061', family: 'aluminum', ...ALU(2700, 190, 0.07), ...win(400, 550, 580), ...hs(219.5, -0.00455, -0.14576, 0.13, -0.01357, 0.0003), ...rng([0.05, 2], [0.01, 100], 350, 550),
    check: 'confirmed', cite: 'QForm database set in ESAFORM 2025 paper, AA6061', note: 'Checked against the ring-test value of ALTAN table 4.13.', ...ref(426.7, 0.5, 20, 9, 0.2, 'ALTAN 4.13, 6061 at 800 F') },
  { id: '7075', name: 'Aluminum 7075', family: 'aluminum', ...ALU(2800, 140, 0.1), ...win(380, 440, 475), ...hs(2080.16, -0.00759, 0.11371, 0.0075, -0.018136, -0.0009201, 0.00025), ...rng([0.115, 2.66], [0.4, 311], 400, 550),
    check: 'confirmed', cite: 'ALTAN table 4.8, 7075; our fit', note: 'Data 400-550 degC.', ...pt(450, 0.115, 10, 6.0, 0.135, 0.15, 'ALTAN 4.8, 7075') },
  { id: '2014', name: 'Aluminum 2014', family: 'aluminum', ...ALU(2800, 140, 0.1), ...win(420, 460, 500), ...hs(235.615, -0.003458, 0.049434, -0.01595, 0, -0.00040064, 0.000316), ...rng([0.115, 2.66], [0.4, 311], 300, 500),
    check: 'partial', cite: 'ALTAN table 4.8, 2017; our fit', note: 'Data of 2017, the nearest alloy in the table.', ...pt(450, 0.115, 10, 6.2, 0.145, 0.13, 'ALTAN 4.8, 2017') },
  { id: 'c110', name: 'Copper C110', family: 'copper', rho: flat(8890), cp: tabC([[20, 385], [400, 420], [900, 480]]), k: tabC([[20, 390], [400, 370], [900, 340]]), eps: 0.6, E: 117e9, nu: 0.34,
    ...win(750, 900, 1000), ...hs(1261.05, -0.0028445, 0.35027, -0.14086, -0.021204, -0.0015643, 0.00034253), ...rng([0.105, 0.695], [0.25, 40], 450, 900),
    check: 'partial', cite: 'ALTAN table 4.9, phosphorus-bearing copper row; our fit', note: 'Data of a copper with 0.018 P; the CDA 110 row stops at 600 degC.', ...pt(750, 0.338, 10, 10.0, 0.128, 0.15, 'ALTAN 4.9, copper') },
  { id: 'cuzn40', name: 'Brass CuZn40', family: 'copper', rho: flat(8400), cp: tabC([[20, 375], [800, 470]]), k: tabC([[20, 123], [800, 170]]), eps: 0.6, E: 105e9, nu: 0.35,
    ...win(625, 800, 850), ...hs(1739.23, -0.0051791, -0.11275, -0.036556, -0.078969, -0.00121, 0.00037333), ...rng([0.25, 0.7], [0.1, 30], 400, 800),
    check: 'partial', cite: 'ALTAN table 4.9, CDA 280; our fit', note: 'The fit misses single table points by up to 32 percent.', ...pt(600, 0.5, 10, 5.4, 0.281, 0.32, 'ALTAN 4.9, CDA 280') },
  { id: 'ti-6al-4v', name: 'Titanium Ti-6Al-4V', family: 'titanium', rho: flat(4430), cp: tabC([[20, 526], [500, 650], [1000, 700]]), k: tabC([[20, 6.7], [500, 12.6], [1000, 19]]), eps: 0.6, E: 114e9, nu: 0.34,
    ...win(850, 950, 995), ...hs(11219.4, -0.0096896, -3.7555, 0.38525, -0.57551, 0.0076703, -0.000255), ...rng([0.2, 0.8], [0.25, 16], 800, 1000),
    check: 'confirmed', cite: 'ALTAN table 4.10, Ti-6Al-4V 800-1000 degC; our fit', note: 'Strain held within 0.2 to 0.8.', ...pt(900, 0.4, 2, 21.4, 0.147, 0.16, 'ALTAN 4.10') },
  { id: '718', name: 'Nickel alloy 718', family: 'nickel', rho: flat(8190), cp: tabC([[20, 435], [1000, 650]]), k: tabC([[20, 11.4], [1000, 25]]), eps: 0.7, E: 200e9, nu: 0.29,
    ...win(980, 1120, 1200), ...st(Math.log(2.57e15), 0.0054, 3.562, 429.152), ...rng([0.1, 1], [0.001, 15], 950, 1150),
    check: 'confirmed', cite: 'UPCommons IN718 hyperbolic-sine fit, peak stress; checked with ALTAN table 4.12', note: 'Peak stress law: no strain dependence.', ...ref(1093.3, 0.25, 14, 54, 0.05, 'ALTAN 4.12, Inconel 718 at 2000 F') },
];

const clone = (v) => (Array.isArray(v) ? v.map(clone) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clone(x)])) : v);
const DB = new Map(GRADES.map((g) => [g.id, { provenance: 'typical', ...g }]));

export function listMaterials() { return [...DB.values()].map(({ id, name, family, provenance }) => ({ id, name, family, provenance })); }

/** A private copy of a grade; throws for an unknown id. */
export function getMaterial(id) {
  if (!DB.has(id)) throw new Error('Unknown material: ' + id);
  return clone(DB.get(id));
}

const num = (v) => typeof v === 'number' && Number.isFinite(v);
function checkDef(d) {
  const bad = (w) => { throw new Error('Material ' + (d && d.id ? d.id + ': ' : '') + w); };
  if (!d || typeof d.id !== 'string' || !/^[\w.-]{1,64}$/.test(d.id) || d.id === '__proto__') bad('needs a short id of letters, digits, dots or dashes');
  if (d.law === 'hensel-spittel') { if (!d.hs || !['A', 'm1', 'm2', 'm3', 'm4'].every((k) => num(d.hs[k])) || !(d.hs.A > 0)) bad('Hensel-Spittel needs numbers A, m1, m2, m3, m4'); }
  else if (d.law === 'sellars-tegart') { if (!d.st || !['A', 'alpha', 'n', 'Q'].every((k) => num(d.st[k]) && d.st[k] > 0)) bad('Sellars-Tegart needs positive A, alpha, n, Q'); }
  else bad('law must be hensel-spittel or sellars-tegart');
  for (const k of ['rho', 'cp', 'k']) {
    const t = d[k];
    if (!(num(t) ? t > 0 : Array.isArray(t) && t.length && t.every((r, i) => Array.isArray(r) && num(r[0]) && num(r[1]) && r[1] > 0 && (i === 0 || r[0] > t[i - 1][0])))) bad(k + ' needs a positive number or a rising table');
  }
  if (!num(d.eps) || d.eps < 0 || d.eps > 1) bad('emissivity must be between 0 and 1');
  const w = d.window;
  if (!w || !(w.Tmin > 0 && w.Tmin < w.Tmax && w.Tmax <= w.Toverheat)) bad('forging window needs Tmin < Tmax <= Toverheat');
}

/** Adds or replaces a user grade (never a built-in one). */
export function registerMaterial(def) {
  checkDef(def);
  if (GRADES.some((g) => g.id === def.id)) throw new Error('A built-in material cannot be replaced: ' + def.id);
  DB.set(def.id, { name: def.id, family: 'user', provenance: 'typical', ...clone(def) });
  return getMaterial(def.id);
}

const merge = (a, b) => {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return clone(b === undefined ? a : b);
  const o = a && typeof a === 'object' && !Array.isArray(a) ? clone(a) : {};
  for (const [k, v] of Object.entries(b)) if (k !== '__proto__') o[k] = merge(o[k], v);
  return o;
};

/** Copy of a grade with edits (nested keys merge, tables replace), registered under newId with provenance 'user'. */
export function cloneMaterial(id, over = {}, newId) {
  const base = getMaterial(id), nid = newId || id + '-user';
  const d = merge(base, over);
  Object.assign(d, { id: nid, provenance: 'user', check: 'user' });
  if (!over.name) d.name = base.name + ' (edited)';
  delete d.ref;
  if (over.hs || over.st || over.law) delete d.range;
  return registerMaterial(d);
}
