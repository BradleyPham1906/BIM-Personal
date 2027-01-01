/* SPDX-License-Identifier: Apache-2.0 */
/**
 * biomaterials.js - degradable grades for the Injection Molding Simulation add-on (lane BIO). No imports. SI: K, s, kg, m, J/mol; molar mass Mn in kg/mol
 * (number average), moisture as a mass fraction.
 *
 * PROVENANCE (read this): every grade is GENERIC and TYPICAL, and every constant in the `bio` block is an ESTIMATE made for this add-on. None is a
 * supplier's certified data. All of them are editable; replace them with measured data for real work. Each grade's `basis` says, per melt constant,
 * what it rests on:
 *   'published'  set against published measurements of molar mass after melt processing (the list in CALIBRATION below; PHB: ONE measurement)
 *   'analogy'    no measurement found for this grade: the value of the nearest measured grade is used (PLA at this grade's own melt temperature; PHB)
 *   'estimate'   order of magnitude for the family, compared with nothing
 * Everything else (drying time constant, dry floor, water regain, saturation, brittle and zero-strength molar mass, the in-service rate, the erosion and
 * composting thicknesses, the pellet molar mass Mn0) is 'estimate'.
 *
 * WHAT WENT WRONG IN THE FIRST 0.2.0 BUILD (kept as a warning): the water split rate kh was 2e-3 1/s at 200 degC, so nearly all the water in the
 * pellets cut a chain within one stay in the barrel. Measured: a few percent of it does (CALIBRATION). With the old value a grade AT its own moisture
 * limit lost 40 % of its molar mass, wet PLA lost about 90 %, and the fill pressure fell to a few percent. test/e4.mjs now holds the measured numbers.
 *
 *   BIO_ROWS  rows for materials.js buildGrade (same columns as its grade table); 'pla' is already there and only gets a `bio` block
 *   BIO       grade id -> { Mn0, moistureLimit, dry:{T,hours,tauRef,Ed,Me}, sat, tauRegain (min), kh:{A,E} (1/s), ks:{A,E} (mol/kg/s), MnZero, MnCrit,
 *             service:{kref,Ea,Tref,mode}, criticalThickness, compostThickness, meltCeiling, maxResidence, crystalMoldMin|null, notes, source, basis:{kh,ks} }
 *   CALIBRATION   the published measurements the melt constants were set against or compared with, as data (test/e4.mjs runs the model on them)
 *   SANITY        the bounds every grade must keep (test/e4.mjs)
 */
const R = 8.314462618, C = 273.15, YEAR = 3.1557e7;

// [id, name, family, semi, Tmelt C, Tmold C, Tej C, Ttrans C, n, tauStar, eta0, D2 K, A1, rho23, rhoMelt, cp, k, E MPa, nu, alpha]
export const BIO_ROWS = [
  ['pla-ht', 'PLA high heat, nucleated (typical)', 'PLA', 1, 210, 100, 85, 120, 0.30, 5.0e4, 700, 323.15, 30, 1250, 1100, 2150, 0.19, 4000, 0.36, 6.5e-5],
  ['phb', 'PHB (typical)', 'PHA', 1, 178, 55, 80, 110, 0.35, 4.0e4, 400, 278.15, 26, 1250, 1110, 2000, 0.17, 3000, 0.38, 1.0e-4],
  ['phbv', 'PHBV (typical)', 'PHA', 1, 170, 55, 70, 100, 0.35, 4.0e4, 500, 278.15, 26, 1240, 1100, 2000, 0.17, 2000, 0.39, 1.1e-4],
  ['phbh', 'PHBH (typical)', 'PHA', 1, 160, 45, 60, 85, 0.35, 4.0e4, 600, 274.15, 26, 1200, 1070, 2000, 0.17, 1200, 0.40, 1.2e-4],
  ['pbs', 'PBS (typical)', 'PBS', 1, 190, 35, 60, 80, 0.38, 8.0e4, 400, 243.15, 26, 1260, 1080, 2300, 0.21, 600, 0.40, 1.2e-4],
  ['pbsa', 'PBSA (typical)', 'PBS', 1, 170, 30, 50, 65, 0.38, 8.0e4, 500, 230.15, 26, 1230, 1070, 2300, 0.20, 350, 0.43, 1.4e-4],
  ['pbat', 'PBAT (typical)', 'PBAT', 1, 170, 30, 50, 70, 0.40, 8.0e4, 800, 243.15, 26, 1260, 1100, 2200, 0.19, 90, 0.45, 1.6e-4],
  ['pla-pbat', 'PLA/PBAT blend (typical)', 'blend', 0, 195, 30, 50, 60, 0.30, 6.0e4, 900, 323.15, 30, 1250, 1110, 2150, 0.19, 2000, 0.39, 9.0e-5],
  ['starch-pbat', 'Starch/PBAT blend (typical)', 'blend', 1, 165, 30, 50, 70, 0.35, 8.0e4, 900, 243.15, 26, 1280, 1140, 2200, 0.21, 200, 0.44, 1.4e-4],
  ['starch-pla', 'Starch/PLA blend (typical)', 'blend', 0, 185, 30, 50, 60, 0.30, 6.0e4, 900, 323.15, 30, 1300, 1170, 2100, 0.20, 2500, 0.37, 7.5e-5],
  ['pcl', 'PCL (typical)', 'PCL', 1, 130, 20, 30, 35, 0.40, 1.0e5, 1000, 213.15, 26, 1145, 1030, 2100, 0.18, 350, 0.45, 1.6e-4],
];

/** Arrhenius pre-factor that gives the value k at temperature T for the activation energy E. */
const arr = (k, T, E) => ({ A: k * Math.exp(E / (R * T)), E });
const METHOD = 'Estimate made for this add-on (order of magnitude for the family), not measured data. Methods: melt scission as an Arrhenius rate; in service after Pitt et al. 1981 (J. Appl. Polym. Sci. 26, 3779) and Lyu and Untereker 2009 (Int. J. Mol. Sci. 10, 4033); erosion type after von Burkersroda et al. 2002 (Biomaterials 23, 4221).';

/* one line per grade: Mn0, moisture limit, dryer C, dryer h, dry floor, saturation, regain min, [kh, T C, E], [ks, T C, E], MnCrit, [mode, rate at 37 C, Ea],
   critical thickness m, compost thickness mm, melt ceiling C, longest residence s, crystal mold C */
function bio(Mn0, limit, dryC, dryH, Me, sat, regain, h, s, MnCrit, sv, critical, compost, ceil, residence, crystal = null, notes = '') {
  return { Mn0, moistureLimit: limit, dry: { T: dryC + C, hours: dryH, tauRef: dryH * 3600 / 4, Ed: 40e3, Me }, sat, tauRegain: regain,
    kh: arr(h[0], h[1] + C, h[2]), ks: arr(s[0], s[1] + C, s[2]), MnZero: 0.5 * MnCrit, MnCrit, service: { kref: sv[1], Ea: sv[2], Tref: 37 + C, mode: sv[0] },
    criticalThickness: critical, compostThickness: compost * 1e-3, meltCeiling: ceil + C, maxResidence: residence, crystalMoldMin: crystal === null ? null : crystal + C,
    notes, source: METHOD, provenance: 'typical' };
}
/* Water split in the melt: the share of the pellets' water that cuts a chain is xi = 1 - exp(-kh t). KH at 200 degC and EH are fitted to CALIBRATION.wet
   (PLA); every other family uses the same KH at its own melt temperature ('analogy'). */
const KH = 8e-5, EH = 20e3;
const AUTO = 'autocatalytic', PLAIN = 'uncatalyzed', k = (ratio, years) => Math.log(ratio) / (years * YEAR), d = (from, to, years) => (1 / to - 1 / from) / (years * YEAR);

export const BIO = {
  pla: bio(100, 0.00025, 80, 4, 5e-5, 0.005, 120, [KH, 200, EH], [2.5e-6, 200, 120e3], 40, [AUTO, k(2.5, 1), 80e3], 0.074, 3.2, 230, 300),
  'pla-ht': bio(100, 0.00025, 80, 4, 5e-5, 0.005, 150, [KH, 200, EH], [2.5e-6, 200, 120e3], 40, [AUTO, k(2.5, 1.5), 80e3], 0.074, 2.0, 230, 300, 90, 'Needs a hot mold to crystallize.'),
  phb: bio(200, 0.0003, 80, 4, 5e-5, 0.003, 150, [KH, 178, EH], [1.2e-5, 180, 200e3], 60, [PLAIN, d(200, 60, 3), 80e3], 0.074, 2.0, 185, 180, 40, 'Narrow window: it breaks down just above its melting point.'),
  phbv: bio(170, 0.0003, 80, 4, 5e-5, 0.003, 150, [KH, 170, EH], [8e-6, 180, 200e3], 60, [PLAIN, d(170, 60, 3), 80e3], 0.074, 2.0, 180, 180, 45, 'Narrow window.'),
  phbh: bio(180, 0.0003, 80, 4, 5e-5, 0.003, 150, [KH, 160, EH], [6e-6, 180, 200e3], 60, [PLAIN, d(180, 60, 2.5), 80e3], 0.074, 2.0, 175, 180, 35, 'Narrow window; slow to crystallize.'),
  pbs: bio(60, 0.0005, 80, 4, 5e-5, 0.005, 120, [KH, 190, EH], [1.5e-6, 200, 130e3], 20, [PLAIN, d(60, 20, 1), 75e3], 0.074, 0.5, 230, 420),
  pbsa: bio(55, 0.0005, 60, 5, 5e-5, 0.005, 120, [KH, 170, EH], [1.5e-6, 190, 130e3], 18, [PLAIN, d(55, 18, 0.7), 75e3], 0.074, 1.0, 210, 420),
  pbat: bio(40, 0.0005, 70, 4, 5e-5, 0.006, 120, [KH, 170, EH], [1e-6, 180, 130e3], 15, [PLAIN, d(40, 15, 1.5), 75e3], 0.074, 0.3, 200, 420),
  'pla-pbat': bio(60, 0.0003, 65, 5, 5e-5, 0.005, 120, [KH, 200, EH], [1.7e-6, 195, 125e3], 25, [AUTO, k(2.4, 1.5), 80e3], 0.074, 1.0, 220, 300),
  'starch-pbat': bio(50, 0.001, 60, 4, 5e-4, 0.05, 60, [KH, 165, EH], [4e-6, 170, 130e3], 20, [PLAIN, d(50, 20, 0.7), 75e3], 0.074, 0.2, 190, 300, null, 'Takes up water fast; the starch may brown when held hot.'),
  'starch-pla': bio(80, 0.001, 60, 4, 5e-4, 0.04, 60, [KH, 200, EH], [3.3e-6, 190, 125e3], 30, [AUTO, k(2.7, 0.7), 80e3], 0.074, 1.0, 200, 300, null, 'Takes up water fast.'),
  pcl: bio(50, 0.0005, 40, 8, 5e-5, 0.004, 180, [KH, 130, EH], [3e-7, 150, 130e3], 15, [PLAIN, d(50, 15, 2.5), 70e3], 0.013, 1.5, 180, 600, null, 'Melts near 60 degC: not for hot use.'),
};

/* What each melt constant rests on (see PROVENANCE above). */
const BASIS = { pla: ['published', 'published'], 'pla-ht': ['published', 'published'], 'pla-pbat': ['analogy', 'analogy'], 'starch-pla': ['analogy', 'analogy'],
  phb: ['analogy', 'published'], phbv: ['analogy', 'analogy'], phbh: ['analogy', 'analogy'], pbs: ['analogy', 'estimate'], pbsa: ['analogy', 'estimate'],
  pbat: ['analogy', 'estimate'], 'starch-pbat': ['analogy', 'estimate'], pcl: ['analogy', 'estimate'] };
const BASIS_TEXT = { published: 'set against published measurements of molar mass after melt processing',
  analogy: 'no measurement found for this grade, the value of the nearest measured grade is used (PLA at this grade\'s melt temperature, or PHB)', estimate: 'order of magnitude for the family, compared with nothing' };
for (const [id, [kh, ks]] of Object.entries(BASIS)) {
  BIO[id].basis = { kh, ks };
  BIO[id].source += ' Water split rate: ' + BASIS_TEXT[kh] + '. Heat split rate: ' + BASIS_TEXT[ks] + '. Sources: Velghe et al., PPI2022 (KU Leuven); Mysiukiewicz et al., Polymers 12 (2020) 1333; Titone et al., Polymers 13 (2021) 1616; Polymers 15 (2023) 4126 (PHB).';
}

/**
 * Published measurements used for the melt constants. Residence times were NOT reported by these papers: the values here are this add-on's assumption
 * (a 30 mm single screw at 20 and 40 rpm, a 16 mm twin screw at 50 rpm, a press), so every comparison carries about a factor 2.
 *
 * wet    Velghe, Buffel, Vandeginste, Thielemans, Desplentere: "Degradation of bio-based polyesters exposed to thermo-mechanical loading in the molten
 *        state", International Polymer Process Innovation Conference PPI2022 (KU Leuven, lirias.kuleuven.be). Ingeo 2500HP, Mw 102850 g/mol (light
 *        scattering), dispersity about 1.5 and unchanged by processing; single screw extruder, 2^5 design, Table 2. Pellets dried to 88 ppm or
 *        conditioned to 3986 ppm. Mw here is the mean of the four runs of each cell. (The paper's text swaps the two sample ranges; its table, its
 *        effects and its conclusion all say the wet runs are the low ones.) All 3986 ppm reacting would leave Mn near 4 kg/mol: measured 46 to 60.
 * dried  Mysiukiewicz, Barczewski, Skorczewska, Matykiewicz: Polymers 12 (2020) 1333, Table 4. Ingeo 2500HP (Mw 193250, dispersity 1.85 by its data
 *        sheet), dried 24 h at 50 degC, twin screw extruder at 50 rpm: zero-shear viscosity of the extrudate, relative to the 180 degC run.
 * Also read, not used as numbers: Taubner and Shishoo, J. Appl. Polym. Sci. 79 (2001) 2128 (PLLA, Mn 40 to 33.6 and 30.9 kg/mol at 210 degC, 25.6 and
 * 13.6 at 240 degC, dried, as quoted in Velghe et al., Polymers 15 (2023) 2047; a low molar mass PLLA that lost more than today's grades);
 * Le Marec et al., Polym. Degrad. Stab. 110 (2014) 353 (1500 ppm against under 200 ppm doubled the rate, same review); Carrasco et al., Polym. Degrad.
 * Stab. 95 (2010) 116 (injection molding, Mn 69.3 to 48.2 kg/mol, same review).
 * other  Titone et al., Polymers 13 (2021) 1616: an aliphatic polyester molding compound, pellets at 0.35 % and 0.42 % water, pressed 3 min at 180 degC,
 *        lost 6.2 % and 9.3 % of Mw. Polymers 15 (2023) 4126: dried PHB, one twin screw pass at 185 degC, Mn 290 to 190 kg/mol.
 */
export const CALIBRATION = {
  wet: { grade: 'pla', Mn0: 102.85 / 1.5, Mw0: 102850, cells: [   // [moisture, melt degC, assumed residence s, measured mean Mw g/mol]
    [3986e-6, 190, 240, 81248], [3986e-6, 190, 120, 89725], [3986e-6, 230, 240, 69095], [3986e-6, 230, 120, 79320],
    [88e-6, 190, 240, 99438], [88e-6, 190, 120, 99190], [88e-6, 230, 240, 95840], [88e-6, 230, 120, 96305]] },
  dried: { grade: 'pla', Mn0: 193.25 / 1.85, residence: 180, cells: [[220, 1223 / 1844], [240, 580 / 1844], [260, 119 / 1844]] },   // [melt degC, viscosity kept]
  other: [{ grade: 'pbs', what: 'Titone 2021', moisture: 0.0035, T: 180, residence: 180, loss: 0.062 }, { grade: 'pbs', what: 'Titone 2021', moisture: 0.0042, T: 180, residence: 180, loss: 0.093 },
    { grade: 'phb', what: 'Polymers 15 (2023) 4126', moisture: 0, T: 185, residence: 90, Mn0: 290, loss: 1 - 190 / 290 }],   // the PHB heat split rate is fitted to this one
};
/** Bounds every grade keeps (test/e4.mjs). limitLoss: at the grade's own moisture limit, own melt temperature and longest stay in the barrel, water alone
 *  takes no more than this share of the molar mass (a supplier's limit is a moisture at which the material still molds). reacted: the largest share of
 *  the water that reacts in 4 minutes at the melt temperature (measured for PLA: 0.7 to 2.7 %). lossCompared: the largest loss in the measurements above;
 *  beyond it degrade.js warns that the viscosity estimate is outside what it was compared with. */
export const SANITY = { limitLoss: 0.10, reacted: 0.05, lossCompared: 0.35 };
