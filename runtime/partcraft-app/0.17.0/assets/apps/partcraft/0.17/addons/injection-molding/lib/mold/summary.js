/* SPDX-License-Identifier: Apache-2.0 */
/**
 * summary.js - the results summary (G4) as data: the inputs and each phase's outputs as rows { k, v, unit }. Used by the panel and the report.
 * Labels come from the language file when it has a key 'sum.<phase>.<key>' (or 'in.<key>'), else the key is made readable.
 */
import { metrics } from './study.js';
import { DRYER_FALLBACK } from './setup.js';
export const sig = (v, n = 4) => (typeof v === 'number' && Number.isFinite(v) ? +v.toPrecision(n) : v);
const pretty = (k) => String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_.]/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
export const word = (t, key, fallback) => { let r; try { r = t(key); } catch { r = key; } return typeof r === 'string' && r && r !== key && !r.startsWith('??') ? r : fallback; };
const UNITS = { time: 's', fillTime: 's', coolTime: 's', cycle: 's', total: 's', pressure: 'MPa', clamp: 'kN', warp: 'mm', shrinkage: '%', sink: 'mm', cost: '' };
/** Phase outputs: every numeric/boolean/string entry of result.<phase>.summary, in the order the engine gave them. */
export function phaseRows(result, t = (k) => k) {
  const out = [];
  for (const [phase, body] of Object.entries(result || {})) {
    const s = body && typeof body === 'object' && !Array.isArray(body) ? body.summary : null;
    if (!s || typeof s !== 'object') continue;
    const rows = [];
    for (const [k, v] of Object.entries(s)) {
      if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') rows.push({ k: word(t, 'sum.' + phase + '.' + k, pretty(k)), v: typeof v === 'number' ? sig(v) : v, unit: (body.units && body.units[k]) || '' });
    }
    if (rows.length) out.push({ phase, rows });
  }
  return out;
}
export function keyRows(result, t = (k) => k) {
  const m = metrics(result), rows = [];
  for (const k of ['fillTime', 'pressure', 'clamp', 'coolTime', 'cycle', 'warp', 'shrinkage', 'sink', 'cost']) if (m[k] !== null) rows.push({ k: word(t, 'metric.' + k, pretty(k)), v: sig(m[k]), unit: UNITS[k] || '' });
  rows.push({ k: word(t, 'metric.shortShot', 'Short shot'), v: m.shortShot ? 'yes' : 'no', unit: '' });
  return rows;
}
export function inputRows(setup, material, t = (k) => k) {
  const p = setup.process, r = [];
  const add = (k, v, unit = '') => r.push({ k: word(t, 'in.' + k, pretty(k)), v, unit });
  add('material', material && material.name ? material.name : setup.material.id || '-'); add('meltT', p.meltT, 'degC'); add('moldT', p.moldT, 'degC'); add('fillTime', p.fillTime, 's');
  add('packProfile', p.packProfile.map((q) => q.p + ' MPa at ' + q.t + ' s').join('; ') || '-'); add('ejectT', p.ejectT, 'degC'); add('process', p.kind);
  add('gates', setup.gates.map((g) => g.id + ' (' + g.kind + ', d ' + g.diameter + ' mm)').join('; ') || '-'); add('cavities', setup.runner.cavities);
  add('cooling', setup.cooling.mode + ', d ' + setup.cooling.diameter + ' mm, ' + setup.cooling.coolantT + ' degC'); add('moldMaterial', setup.mold.material);
  add('sequence', setup.sequence.join(', '));
  const b = setup.bio;
  if (b && (b.on || b.oxo)) {
    add('moisture0', b.moisture0, '%'); const gd = material && material.bio && material.bio.dry ? { T: Math.round(material.bio.dry.T - 273.15), hours: material.bio.dry.hours } : DRYER_FALLBACK;   // an empty dryer setting is the grade's own drying
    add('dryer', b.dryer.on ? (b.dryer.T ?? gd.T) + ' degC, ' + (b.dryer.hours ?? gd.hours) + ' h' : '-'); add('hopperMin', b.hopperMin, 'min'); add('ambientRH', b.ambientRH, '%');
    add('barrel', b.barrel.capacity, 'g'); add('regrind', b.regrind, '%'); add('oxo', b.oxo ? 'yes' : 'no'); add('service', b.service.T + ' degC, ' + (b.service.wet ? 'wet' : b.service.RH + ' % RH'));
  }
  return r;
}
export function problemRows(result) {
  const all = [...(result.warnings || []).map((w) => ({ severity: w.severity || 'warn', code: w.code, text: w.text, vars: w.vars, step: w.step })), ...(result.defects || []).map((d) => ({ severity: d.severity || 'warn', code: d.kind, text: d.text }))];
  // the same sentence found at several places is listed once with a count ("x6"), in the panel and in the report
  const seen = new Map(), out = [];
  for (const p of all) { const k = p.severity + '|' + p.code + '|' + p.text; const q = seen.get(k); if (q) q.count++; else { const r = { ...p, count: 1 }; seen.set(k, r); out.push(r); } }
  return out;
}
