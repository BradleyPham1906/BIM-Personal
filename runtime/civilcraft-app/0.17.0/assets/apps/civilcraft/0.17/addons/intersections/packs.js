/* SPDX-License-Identifier: Apache-2.0 */
/**
 * packs.js — packs of starting values: data only (JSON), apart from the engine, so an office or a company makes its own without touching code.
 *
 *   { format 'cadcraft-intersection-pack', version 1, id, name, edition, source, traffic 'right' | 'left' | null,
 *     sets: { m?: values in meters, ft?: values in feet } }     one of the two is enough; the other unit is converted
 *   values: lane, median, shoulder, gutter, curb, walk, radius, bay, taper, merge, beyond (lengths) and slope (0.02 = 2 percent)
 *
 * Optional beside the sets: checks { radius|lane|turnLane|storage|taper|skew|crossSlope|grade|clearance: { min?, max?, level, source?, ft?: {min?,max?} } } (meters,
 * degrees, percent), sight { gap (s), setback, eye, object (meters) }, vehicles [the app's swept-path vehicle records, meters or feet as `unit`].
 *
 * The pack that ships is generic and says so. Many published standards are copyrighted: never copy their values into a pack that ships.
 * `source` is the citation shown beside the values. Nothing here certifies a design: the panel says the designer confirms the values.
 *   cleanPack(o) → { pack, error }      startSet(pack, 'm' | 'ft', metersPerUnit) → the values in METERS, round in the unit asked for
 */
import { RULES } from './checks.js';
import { SIGHT } from './sight.js';

const LEVELS = ['mandatory', 'recommended', 'typical', 'preference'];
export const LENGTHS = ['lane', 'median', 'shoulder', 'gutter', 'curb', 'walk', 'radius', 'bay', 'taper', 'merge', 'beyond'];
export const MUST = ['lane', 'radius'];
const FT = 0.3048;
const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
const num = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 1e4;
export function cleanPack(o) {
  if (!o || typeof o !== 'object' || o.format !== 'cadcraft-intersection-pack') return { pack: null, error: 'format' };
  if (o.version !== 1) return { pack: null, error: 'version' };
  const id = text(o.id, 60).toLowerCase();
  if (!/^[a-z0-9][a-z0-9.-]{0,59}$/.test(id) || !text(o.name, 120)) return { pack: null, error: 'name' };
  const sets = {};
  for (const u of ['m', 'ft']) {
    const v = o.sets?.[u];
    if (!v || typeof v !== 'object') continue;
    const out = {};
    for (const k of LENGTHS) { const n = v[k] ?? (MUST.includes(k) ? NaN : 0); if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 10000) return { pack: null, error: 'value', what: k }; out[k] = n; }
    for (const k of MUST) if (!(out[k] > 0)) return { pack: null, error: 'value', what: k };
    out.slope = typeof v.slope === 'number' && Math.abs(v.slope) < 0.5 ? v.slope : 0;
    sets[u] = out;
  }
  if (!sets.m && !sets.ft) return { pack: null, error: 'value', what: 'sets' };
  const checks = {}, sight = {}, vehicles = [];
  for (const key of RULES) {
    const r = o.checks?.[key];
    if (!r || typeof r !== 'object') continue;
    const lim = (q) => Object.fromEntries(['min', 'max'].filter((m) => typeof q?.[m] === 'number' && Number.isFinite(q[m]) && Math.abs(q[m]) < 1e5).map((m) => [m, q[m]]));
    const one = lim(r), ft = lim(r.ft);
    if (!Object.keys(one).length) return { pack: null, error: 'value', what: key };
    checks[key] = { ...one, level: LEVELS.includes(r.level) ? r.level : 'recommended', ...(r.turns === 'left' || r.turns === 'right' ? { turns: r.turns } : {}), ...(r.roads === 'minor' ? { roads: 'minor' } : {}), ...(text(r.applies, 300) ? { applies: text(r.applies, 300) } : {}), ...(text(r.source, 300) ? { source: text(r.source, 300) } : {}), ...(Object.keys(ft).length ? { ft } : {}) };
  }
  for (const key of Object.keys(SIGHT)) { const n = o.sight?.[key]; if (typeof n === 'number' && n > 0 && n < 1000) sight[key] = n; }
  const dist = (Array.isArray(o.sight?.distances) ? o.sight.distances : []).slice(0, 30).filter((q) => num(q?.speed) && num(q?.d)).map((q) => ({ speed: q.speed, d: q.d })).sort((a, b) => a.speed - b.speed);   // speed km/h, d meters
  if (dist.length) sight.distances = dist;
  if (text(o.sight?.source, 1200)) sight.source = text(o.sight.source, 1200);
  for (const v of (Array.isArray(o.vehicles) ? o.vehicles : []).slice(0, 20)) {
    if (!v || typeof v !== 'object' || !text(v.name, 80)) return { pack: null, error: 'value', what: 'vehicles' };
    vehicles.push({ ...JSON.parse(JSON.stringify(v)), name: text(v.name, 80), unit: v.unit === 'ft' ? 'ft' : 'm' });   // sizes are checked by the app when it drives one
  }
  return { pack: { ...(Object.keys(checks).length ? { checks } : {}), ...(Object.keys(sight).length ? { sight } : {}), ...(vehicles.length ? { vehicles } : {}), format: o.format, version: 1, id, name: text(o.name, 120), edition: text(o.edition, 40), source: text(o.source, 400), traffic: o.traffic === 'left' || o.traffic === 'right' ? o.traffic : null, sets }, error: null };
}
export function startSet(pack, unit, metersPerUnit) {
  const own = pack.sets[unit], out = {};
  for (const k of LENGTHS) {
    if (own) { out[k] = own[k] * metersPerUnit; continue; }
    const v = pack.sets.m ? pack.sets.m[k] / FT : pack.sets.ft[k] * FT, step = unit === 'ft' ? 0.5 : 0.05;   // something a person would type
    out[k] = Number((Math.round(v / step) * step).toFixed(3)) * metersPerUnit;
  }
  out.slope = (own || pack.sets.m || pack.sets.ft).slope;
  return out;
}
