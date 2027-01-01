/* SPDX-License-Identifier: Apache-2.0 */
/**
 * degrade.js - degradable plastics (lane BIO; docs/FORMING-ADDON-SPEC.md 4.7 and 8): drying, residence time in the barrel, chain scission in the melt and
 * the viscosity factor it gives the fill step, regrind, then an in-service and composting screen. DOM-free, own code, deterministic. SI: K, s, kg, m;
 * molar mass Mn in kg/mol (so 1/Mn is in mol/kg), moisture as a mass fraction. All constants come from a grade's `bio` block (biomaterials.js:
 * estimates, never certified data). Nothing here is a compostability or biodegradability certification.
 *
 *   M(t) = Me + (M0 - Me) exp(-t/tau), tau(T) = tauRef exp(Ed/R (1/T - 1/Tref))                                      drying
 *   tres = (m_barrel + m_hotrunner) / m_shot * tcycle                                                                residence
 *   1/Mn = 1/Mn0 + xi w / 0.018015 + ks(T) tres, xi = 1 - exp(-kh(T) tres)                                           melt scission
 *       xi is the share of the pellets' water that cuts a chain before it leaves the melt. It is SMALL: measured 0.7 to 2.7 % for PLA in 2 to 4 minutes
 *       at 190 to 230 degC (biomaterials.js CALIBRATION). xi = 1 (every water molecule cuts a chain) is the stoichiometric worst case, reported as MnUpper
 *       and never used for the viscosity.
 *   eta0 / eta0ref = (Mn/Mn0)^3.4                                                  (Berry and Fox 1968; above the entanglement molar mass)
 *   strength = (1 - Mz/Mn) / (1 - Mz/Mn0)                                                                            (Flory 1945 form)
 *   1/Mn,ss = 1/Mn0 + delta/(1 - r)                                                                                   regrind steady state
 *
 * OXO-DEGRADABLE is only a flag (Directive (EU) 2019/904, Article 5): it gives the legal notice, the base grade is processed as usual and NO
 * degradation or lifetime number is produced.
 *
 * run(job, onProgress, result, { step }) -> { degrade, warnings }. step 'degrade' (before fill): drying, residence, scission, viscosity factor.
 * step 'degradeService' (after cycle): service life and composting screen. No step: both. The melt numbers of the first pass are KEPT by the second, so they
 * always agree with the viscosity the fill step used; the cycle they assumed and the computed cycle are both reported.
 */
import { specificVolume, cpAt, kAt } from './materials.js';
import { resetTime } from './cycle.js';

const R = 8.314462618, WATER = 0.018015, YEAR = 3.1557e7, C0 = 273.15;
export const OXO_TEXT = 'Products made from oxo-degradable plastic may not be placed on the market in the European Union (Directive (EU) 2019/904, Article 5, since July 3, 2021), and other places have similar rules. This add-on does not estimate how such a product degrades. Check the rules where you sell. This is not legal advice.';
/** The largest molar mass loss in the measurements the melt constants were compared with (biomaterials.js SANITY.lossCompared, kept equal by test/e4.mjs). */
export const LOSS_COMPARED = 0.35;
export const HONESTY = 'Degradation estimates use typical kinetic constants and were checked against their own closed forms only; they are not a compostability or biodegradability certification and were not compared with measured parts.';

export const arrhenius = (k, T) => k.A * Math.exp(-k.E / (R * T));

export function drying(bio, dryer, m0) {
  const d = bio.dry;
  let m = m0;
  if (dryer && dryer.on && dryer.time > 0) {
    const tau = d.tauRef * Math.exp((d.Ed / R) * (1 / dryer.T - 1 / d.T)), Me = Math.min(d.Me, m0);   // a dryer never adds water
    m = Me + (m0 - Me) * Math.exp(-dryer.time / tau);
  }
  return { moisture: m, ok: m <= bio.moistureLimit * (1 + 1e-9) };
}
/** Water taken up while waiting in the hopper: `minutes` in air of relative humidity RH (0..1). */
export function regain(bio, moisture, minutes, RH) {
  const eq = bio.sat * RH;
  return eq <= moisture || !(minutes > 0) ? moisture : eq + (moisture - eq) * Math.exp(-minutes / bio.tauRegain);
}
/** Residence time [s]: barrel = { capacity, hotRunner } in kg, shotMass in kg, cycle in s. */
export const residence = (barrel, shotMass, cycle) => (shotMass > 0 ? (barrel.capacity + (barrel.hotRunner || 0)) / shotMass * cycle : 0);

export function meltScission(bio, { moisture, T, tRes, Mn0 = bio.Mn0 }) {
  const xi = 1 - Math.exp(-arrhenius(bio.kh, T) * tRes);
  const byWater = xi * moisture / WATER, byHeat = arrhenius(bio.ks, T) * tRes;
  return { Mn: 1 / (1 / Mn0 + byWater + byHeat), MnUpper: 1 / (1 / Mn0 + moisture / WATER + byHeat), byWater, byHeat };
}
export const regrindSteady = (Mn0, delta, r) => 1 / (1 / Mn0 + delta / (1 - Math.min(0.95, Math.max(0, r))));
export const viscosityFactor = (Mn, Mn0) => (Mn / Mn0) ** 3.4;
export function strengthRetention(bio, Mn, Mn0 = bio.Mn0) {
  const f = (m) => 1 - bio.MnZero / m;
  return f(Mn0) > 0 ? Math.min(1, Math.max(0, f(Mn) / f(Mn0))) : 0;
}
/** Time [s] to the embrittlement molar mass; time is null where the rate is zero (dry air). mode: a wall over the critical thickness erodes from the surface. */
export function serviceLife(bio, { Mn = bio.Mn0, T, RH, wet, wall }) {
  const s = bio.service, aw = wet ? 1 : RH, k = s.kref * aw * Math.exp(-(s.Ea / R) * (1 / T - 1 / s.Tref));
  let time = null;
  if (Mn <= bio.MnCrit) time = 0;
  else if (k > 0) time = s.mode === 'autocatalytic' ? Math.log(Mn / bio.MnCrit) / k : (1 / bio.MnCrit - 1 / Mn) / k;
  return { time, mode: wall > bio.criticalThickness ? 'surface' : 'bulk', MnCrit: bio.MnCrit };
}
export const compostScreen = (bio, wall) => ({ ok: wall <= bio.compostThickness, limit: bio.compostThickness });

/** Cycle time estimate used before the engines have run: fill + hold + cooling (given, or a flat wall of the thickest section) + the machine's own times. */
export function cycleEstimate(job, wall) {
  const p = job.process, m = job.material;
  let cool = p.coolTime;
  if (!(cool > 0)) {
    const alpha = kAt(m, p.meltT) * specificVolume(m, p.meltT, 0) / cpAt(m, p.meltT), Te = p.ejectT > p.moldT ? p.ejectT : m.ejectionT;
    cool = Te > p.moldT && p.meltT > Te ? Math.max(1, wall * wall / (Math.PI ** 2 * alpha) * Math.log((4 / Math.PI) * (p.meltT - p.moldT) / (Te - p.moldT))) : 60;
  }
  const pack = p.packProfile && p.packProfile.length ? p.packProfile[p.packProfile.length - 1].t : 0;
  return (p.fillTime || 0) + pack + cool + resetTime(job.machine || {}).total;
}
const sig = (v, n = 4) => (Number.isFinite(v) ? +v.toPrecision(n) : v);
const warn = (code, text, vars, severity = 'warn') => ({ code, severity, text, vars });

export function run(job, onProgress, result = {}, ctx = {}) {
  const b = job.bio, mat = job.material, bio = mat && mat.bio, warnings = [];
  const melt = ctx.step !== 'degradeService', service = ctx.step !== 'degrade';
  if (!b) return { degrade: {}, warnings };
  const done = () => { if (onProgress) onProgress(1); };
  if (melt && b.oxo) warnings.push(warn('oxo_eu_ban', OXO_TEXT, {}));
  if (b.oxo || !bio) {   // no number for an oxo grade or for a grade without degradation data
    if (melt && !b.oxo) warnings.push(warn('no_bio_data', 'This grade has no degradation data: pick a degradable grade.', {}));
    done();
    return { degrade: { oxo: !!b.oxo, viscosityFactor: 1, service: null, compost: null, summary: b.oxo ? { oxo: true } : {} }, warnings };
  }
  const sh = job.shell; let V = 0, wall = 0;
  for (let e = 0; e < sh.thickness.length; e++) { V += sh.area[e] * sh.thickness[e]; wall = Math.max(wall, sh.thickness[e]); }
  const cavities = (job.cost && job.cost.mold && job.cost.mold.cavities) || 1, shot = V * cavities / specificVolume(mat, 296.15, 0);
  const Mn0 = b.MnOver > 0 ? b.MnOver : bio.Mn0, T = job.process.meltT;
  const prev = result.degrade || {};
  const computed = !melt && result.cycle && result.cycle.total > 0 ? result.cycle.total : null;
  const cycle = prev.cycle || cycleEstimate(job, wall);   // the second pass keeps the first pass's cycle, so its numbers are the same
  const afterDryer = drying(bio, b.dryer, b.moisture0).moisture, moisture = regain(bio, afterDryer, b.hopper / 60, b.ambientRH);
  const barrel = { capacity: b.barrel.capacity, hotRunner: b.barrel.hotRunner / specificVolume(mat, T, 0) };
  const tRes = residence(barrel, shot, cycle), use = barrel.capacity > 0 ? 100 * shot / barrel.capacity : 0;
  const pass = meltScission(bio, { moisture, T, tRes, Mn0 }), delta = pass.byWater + pass.byHeat;
  const Mn = regrindSteady(Mn0, delta, b.regrind), MnUpper = regrindSteady(Mn0, 1 / pass.MnUpper - 1 / Mn0, b.regrind);
  const strength = strengthRetention(bio, Mn, Mn0);
  const factor = viscosityFactor(Mn, Mn0);
  if (melt) {
    const ppm = (x) => Math.round(x * 1e6);
    if (moisture > bio.moistureLimit * (1 + 1e-9)) warnings.push(warn('moisture_high', 'Moisture at molding is ' + ppm(moisture) + ' ppm, over the ' + ppm(bio.moistureLimit) + ' ppm limit of this grade.', { m: ppm(moisture), limit: ppm(bio.moistureLimit) }));
    if (tRes > bio.maxResidence) warnings.push(warn('residence_long', 'The melt stays about ' + Math.round(tRes) + ' s in the barrel, over ' + bio.maxResidence + ' s for this grade.', { t: Math.round(tRes), max: bio.maxResidence }));
    if (use < 20) warnings.push(warn('barrel_use_low', 'A shot uses only ' + sig(use, 2) + ' % of the barrel: use a smaller injection unit.', { p: sig(use, 2) }));
    if (T > bio.meltCeiling) warnings.push(warn('melt_over_ceiling', 'The melt temperature is over the ' + Math.round(bio.meltCeiling - C0) + ' degC ceiling of this grade.', { t: Math.round(T - C0), max: Math.round(bio.meltCeiling - C0) }));
    if (Mn <= bio.MnCrit) warnings.push(warn('mn_below_crit', 'The molded molar mass is at or below the value where the part turns brittle.', { mn: sig(Mn, 3), crit: bio.MnCrit }));
    if (1 - Mn / Mn0 > LOSS_COMPARED) warnings.push(warn('mn_loss_beyond_data', 'The estimated molar mass loss of ' + Math.round(100 * (1 - Mn / Mn0)) + ' % is more than the about ' + Math.round(100 * LOSS_COMPARED) + ' % in the measurements these constants were compared with: treat the melt viscosity and the fill pressure of this run as uncertain.', { p: Math.round(100 * (1 - Mn / Mn0)), max: Math.round(100 * LOSS_COMPARED) }));
    if (b.regrind > 0.3) warnings.push(warn('regrind_high', 'Regrind above 30 % adds up the damage of every pass.', { r: Math.round(b.regrind * 100) }));
    if (bio.crystalMoldMin !== null && job.process.moldT < bio.crystalMoldMin - 1e-6) warnings.push(warn('mold_cold_for_crystal', 'The mold is colder than about ' + Math.round(bio.crystalMoldMin - C0) + ' degC: the part may not crystallize.', { min: Math.round(bio.crystalMoldMin - C0) }));
  }
  const degrade = { oxo: false, moisture: { afterDryer, atMolding: moisture, limit: bio.moistureLimit, ok: moisture <= bio.moistureLimit * (1 + 1e-9) },
    shotMass: shot, cycle, cycleComputed: computed, tRes, barrelUse: use, Mn0, Mn, MnUpper, viscosityFactor: factor, strength, service: null, compost: null };
  const summary = { moisturePpm: sig(moisture * 1e6), residence: sig(tRes), barrelUse: sig(use), molarMass: sig(Mn), molarMassAllWater: sig(MnUpper), viscosityFactor: sig(factor), strength: sig(100 * strength) };
  const units = { cycleAssumed: 's', cycleComputed: 's', moisturePpm: 'ppm', residence: 's', barrelUse: '%', molarMass: 'kg/mol', molarMassAllWater: 'kg/mol', strength: '%' };
  summary.cycleAssumed = sig(cycle); if (computed) summary.cycleComputed = sig(computed);
  if (service) {
    const sv = b.service, w = sv.wall > 0 ? sv.wall : wall;
    degrade.service = serviceLife(bio, { Mn, T: sv.T, RH: sv.RH, wet: sv.wet, wall: w });
    degrade.compost = { ...compostScreen(bio, w), wall: w };
    if (degrade.service.time !== null) { summary.brittleAfter = sig(degrade.service.time / YEAR, 2); units.brittleAfter = 'years'; }
    summary.erosion = degrade.service.mode; summary.compostThinEnough = degrade.compost.ok;
    warnings.push(warn('service_estimate_only', 'The time in service is an estimate from typical constants, not a test result.', {}, 'info'));
    warnings.push(warn('compost_not_certified', 'The composting screen compares thickness only; certification is a laboratory test of the finished material.', {}, 'info'));
  }
  degrade.summary = summary; degrade.units = units;
  done();
  return { degrade, warnings };
}
