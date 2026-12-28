/* SPDX-License-Identifier: Apache-2.0 */
/**
 * checks.js — the design checks. No DOM. Every row says what was looked at, the value, the limit and where the limit comes from.
 *   runChecks(o) → [{ id, what (string key), element, value, limit { min?, max? }, kind 'len'|'deg'|'pct'|'num'|'none', status 'pass'|'warn'|'fail'|'nc',
 *                     level, source, why (string key, for 'nc' and notes) }]     lengths in METERS
 *   o = { def, value (engine.build's answer), analysis (api.civil.analysis), pack, k (meters per drawing unit), unit, elevation(line, sta),
 *         sweeps [{ move, vehicle, result, placeholder }], sight [triangles], stale (a text when the drawing is behind its roads) }
 * A limit marked mandatory that is missed is a fail; recommended, typical and preference are warnings. No limit or no data = not checked.
 * Nothing here certifies a design.
 */
const fin = (v) => typeof v === 'number' && Number.isFinite(v);
export const RULES = ['radius', 'lane', 'turnLane', 'storage', 'taper', 'skew', 'crossSlope', 'grade', 'clearance'];

export function ruleOf(pack, key, unit, ft = 0.3048) {   // ft = meters in the drawing's foot (a survey foot is not quite 0.3048)
  const r = pack.checks?.[key];
  if (!r) return null;
  const own = unit === 'ft' && r.ft ? r.ft : null, out = { level: r.level || 'recommended', source: r.source || (pack.name + (pack.edition ? ' ' + pack.edition : '') + (pack.source ? ': ' + pack.source : '')) };
  const k = own && key !== 'skew' && key !== 'crossSlope' && key !== 'grade' ? ft : 1;
  for (const q of ['min', 'max']) { const v = own ? own[q] : r[q]; if (fin(v)) out[q] = v * k; }
  return fin(out.min) || fin(out.max) ? out : null;
}

export function runChecks(o) {
  const { def, value: v, analysis: A, pack, k, unit } = o, out = [], M = (x) => x * k;
  const row = (id, what, element, val, kind, key, a = null) => {
    let r = ruleOf(pack, key, unit, k);
    const own = pack.checks?.[key];
    if (r && a && own?.turns && !(a.lanes[own.turns] > 0)) r = null;   // the rule is for the other turn
    if (r && a && own?.roads === 'minor' && a.line === v.main) r = null;
    const q = { id, what, element, value: val, kind, limit: r ? { min: r.min, max: r.max } : null, level: r?.level || '', source: r?.source || '', applies: (r && own?.applies) || '', status: 'nc', why: '' };
    if (!r) q.why = 'why.nolimit';
    else if (!fin(val)) q.why = 'why.nodata';
    else q.status = (fin(r.min) && val < r.min - 1e-6) || (fin(r.max) && val > r.max + 1e-6) ? (r.level === 'mandatory' ? 'fail' : 'warn') : 'pass';
    out.push(q); return q;
  };
  const fact = (id, what, element, status, why, extra = {}) => out.push({ id, what, element, value: null, kind: 'none', limit: null, level: '', source: 'drawing', status, why, ...extra });
  // geometry of the drawing itself
  fact('current', 'ck.current', def.name, o.stale ? 'fail' : 'pass', o.stale ? 'why.stale' : '', o.stale ? { detail: o.stale } : {});
  fact('closed', 'ck.closed', def.name, A.ring && A.ring.length > 2 ? 'pass' : 'fail', A.ring ? '' : 'why.open');
  if (A.plan) fact('surface', 'ck.surface', def.name, 'nc', 'why.noprofile'); else fact('surface', 'ck.surface', def.name, A.surface && !A.problems.length ? 'pass' : 'fail', A.problems.length ? 'why.problem' : '', A.problems.length ? { detail: A.problems.join(' ') } : {});
  if (!A.surface) fact('drain', 'ck.drain', def.name, 'nc', 'why.nosurface'); else fact('drain', 'ck.drain', def.name, A.lows.length ? 'warn' : 'pass', A.lows.length ? 'why.lows' : 'why.drainpass', A.lows.length ? { value: A.lows.length, kind: 'num' } : {});
  const main = v.approaches.find((a) => a.line === v.main), other = v.approaches.find((a) => a.line !== v.main);
  if (main && other) row('skew', 'ck.skew', main.key + '-' + other.key, (Math.acos(Math.min(1, Math.abs(main.ux * other.ux + main.uy * other.uy))) * -180) / Math.PI + 90, 'deg', 'skew');
  for (const z of v.zones) row('radius:' + z.key, 'ck.radius', z.key + ' (' + z.between.join('-') + ')', z.radius, 'len', 'radius');
  for (const a of v.approaches) {
    const s = a.section, bays = a.lanes.left + a.lanes.right;
    row('lane:' + a.key, 'ck.lane', a.key, M(s.lane), 'len', 'lane');
    if (bays) { row('turnlane:' + a.key, 'ck.turnLane', a.key, M(s.lane), 'len', 'turnLane', a); row('storage:' + a.key, 'ck.storage', a.key, M(s.bay), 'len', 'storage', a); row('taper:' + a.key, 'ck.taper', a.key, M(s.taper), 'len', 'taper', a); }
    row('cross:' + a.key, 'ck.crossSlope', a.key, s.slope * 100, 'pct', 'crossSlope');
    const z0 = o.elevation(a.line, a.sta), z1 = o.elevation(a.line, a.sta + a.dir * a.reach);
    row('grade:' + a.key, 'ck.grade', a.key, fin(z0) && fin(z1) && a.reach > 0 ? (Math.abs(z1 - z0) / a.reach) * 100 : null, 'pct', 'grade', a);
  }
  // design vehicle
  if (!o.sweeps.length) fact('vehicle', 'ck.vehicle', def.name, 'nc', 'why.nosweep');
  for (const s of o.sweeps) {
    const r = ruleOf(pack, 'clearance', unit, k), w = s.result.wheels, b = s.result.body, el = s.move.from + '-' + s.move.to + ', ' + s.vehicle;
    const status = w === null ? 'nc' : w < -1e-6 || s.result.stuck ? 'fail' : b < -1e-6 || s.result.over > 0.05 / k || (r && fin(r.min) && M(w) < r.min) ? 'warn' : 'pass';
    out.push({ id: 'vehicle:' + s.move.id, what: 'ck.vehicle', element: el, value: w === null ? null : M(w), kind: 'len', limit: { min: r?.min ?? 0 }, level: r?.level || 'recommended', source: (r?.source || 'drawing') + (s.placeholder ? '; vehicle: placeholder size, not from a standard' : ''), status,
      why: status === 'nc' ? 'why.nodata' : s.result.stuck ? 'why.stuck' : w < -1e-6 ? 'why.wheels' : b < -1e-6 ? 'why.body' : s.result.over > 0.05 / k ? 'why.over' : '' });
  }
  // sight
  if (!o.sight.length) fact('sight', 'ck.sight', def.name, 'nc', 'why.nospeed');
  for (const t of o.sight) out.push({ id: 'sight:' + t.id, what: 'ck.sight', element: t.leg + ' > ' + t.toward, value: M(t.distance), kind: 'len', limit: { min: M(t.need) }, level: 'recommended', source: o.sightSource, applies: '',
    status: t.blocked ? 'fail' : t.short ? 'nc' : t.blocked === null ? 'nc' : 'pass', why: t.blocked ? 'why.blocked' : t.short ? 'why.short' : t.blocked === null ? 'why.noground' : 'why.groundonly' });
  fact('access', 'ck.access', def.name, 'nc', 'why.noramps');
  return out;
}
