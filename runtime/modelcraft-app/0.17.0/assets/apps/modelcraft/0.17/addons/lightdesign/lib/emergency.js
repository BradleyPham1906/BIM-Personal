/* SPDX-License-Identifier: Apache-2.0 */
/**
 * emergency.js — emergency lighting on the floor, by kind (0.9 IL.7, session `adapters-09`; kinds 0.12 EC.6). DOM-free.
 *
 * What it computes: with only the luminaires on the emergency circuit lit, at their emergency output (a share of rated lumens), the DIRECT illuminance
 *   - escape route: along the centre line of a route (a polyline the person draws), points every `step` mm; with a route width, also along the two edges of the
 *     central band (half the width, so a quarter of the width each side of the centre line);
 *   - open area (anti-panic): over the floor of the room inside a border of `border` mm;
 *   - high-risk task area: over each rectangle the person lists, on the plane at `taskHeight` mm; the level asked for is a share of the task's own maintained
 *     illuminance and never less than a floor value.
 * Reflected light is ignored on purpose (a conservative choice, and what [S20] says the measurement counts); furniture in `obstacles` blocks the direct light.
 *
 * The limits are DATA (EMERGENCY_KINDS) with where they were read. They were NOT read in EN 1838 itself:
 *   [S20]  "EN 1838 Emergency Lighting, Technical Information", a luminaire maker's public summary dated 01-2020, sections 2.3 to 2.5 and 4.1 to 4.4
 *          (EMERGENCY_SOURCE.url). It names no edition; EN 1838 was revised in 2013 and 2024. Its section numbers 4.2, 4.3 and 4.4 are the summary's own.
 * Every value says `checked: false`, the panel and the report say "not checked against the standard", and every number can be typed over.
 * Nothing here is a claim that an installation complies, and nothing about the time to reach full output, the duration, signs or the luminaires' battery.
 *
 *   EMERGENCY_NOTE      the sentence the panel and report carry
 *   EMERGENCY_SOURCE    where the values were read
 *   EMERGENCY_KINDS     { route: { min, bandMin, bandShare, maxWidth, ratio }, open: { min, border, ratio }, task: { share, min, ratio } } each with standard, clause, source, checked
 *   EMERGENCY_DEFAULTS  { route: { min, ratio }, open: { min }, border }   (the 0.9 shape, kept)
 *   pickEmergency(luminaires, { every, offset }) → the luminaires on the emergency circuit (every n-th, 1 = all)
 *   routePoints(route, step) → [[x, y]] along the polyline   ·   bandPoints(route, step, width, share) → [[x, y]] along both edges of the central band
 *   cleanTasks(list) → [{ name, x0, y0, x1, y1, em }]         ·   taskRequired(em, share, min) → lux
 *   exitPoints(room, exit, { within, step }) → [[x, y]] floor points of the room within `within` mm of an exit (MW.1297)
 *   runEmergency({ room, luminaires, share, route, step, routeWidth, openArea, border, tasks, taskHeight, requirements, obstacles, spacing, exits }) → result
 *        exits [{ name, x, y }] with requirements.exitMin: one check row { key: 'exit', name } per exit (the lowest value near it); result.exits only when exits are given.
 *        requirements: { routeMin, ratio, openMin } as before, and (only checked when given above 0) { bandMin, openRatio, taskShare, taskMin, taskRatio }
 */
import { gridPoints, stats } from './photometry.js';
import { cleanRoom, autoSpacing } from './calc.js';
import { directAt, hiddenByObstacle } from './obstruct.js';

export const EMERGENCY_NOTE = 'Values as a luminaire maker\'s public summary of EN 1838 gives them (January 2020, no edition named): not checked against the standard and waiting for a lighting engineer. Confirm them, or type your own. Direct light only; no signs, duration or switch-over time.';
export const EMERGENCY_SOURCE = { id: 's20', title: 'EN 1838 Emergency Lighting, Technical Information', by: 'a luminaire maker\'s public summary', year: 2020, pages: 'sections 2.3 to 2.5 and 4.1 to 4.4',
  url: 'https://a.storyblok.com/f/158120/x/16e33dc9a6/en-1838-emergency-lighting-en.pdf' };
const cite = (clause) => ({ standard: 'EN 1838', clause, source: 's20', read: 'secondary', checked: false });
/** [S20] 4.2: 1 lx on the centre line, 0.5 lx over at least half the width, routes up to 2 m wide, highest to lowest at most 40 to 1. 4.3: 0.5 lx, a 0.5 m border left out, 40 to 1. 4.4: 10 % of the task's level and at least 15 lx, highest to lowest at most 10 to 1. */
export const EMERGENCY_KINDS = {
  route: { min: 1, bandMin: 0.5, bandShare: 0.5, maxWidth: 2000, ratio: 40, ...cite('4.2') },
  open: { min: 0.5, border: 500, ratio: 40, ...cite('4.3') },
  task: { share: 0.1, min: 15, ratio: 10, ...cite('4.4') },
};
export const EMERGENCY_DEFAULTS = { route: { min: EMERGENCY_KINDS.route.min, ratio: EMERGENCY_KINDS.route.ratio }, open: { min: EMERGENCY_KINDS.open.min }, border: EMERGENCY_KINDS.open.border };

export function pickEmergency(luminaires, { every = 1, offset = 0 } = {}) {
  const n = Math.max(1, Math.round(Number(every) || 1)), o = Math.max(0, Math.round(Number(offset) || 0));
  return luminaires.filter((_, i) => (i - o) % n === 0 && i >= o);
}
export function routePoints(route, step = 500) {
  const pts = (Array.isArray(route) ? route : []).map((p) => [Number(p[0]), Number(p[1])]).filter((p) => p.every(Number.isFinite)), out = [];
  if (pts.length < 2) return out;
  const st = Math.max(50, step);
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / st));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

/** Points along both edges of the central band of a route `width` mm wide: the band is `share` of the width, centred on the centre line. */
export function bandPoints(route, step = 500, width = 0, share = 0.5) {
  const pts = (Array.isArray(route) ? route : []).map((p) => [Number(p[0]), Number(p[1])]).filter((p) => p.every(Number.isFinite)), out = [];
  const half = (Number(width) || 0) * (Number(share) || 0) / 2;
  if (pts.length < 2 || !(half > 0)) return out;
  const st = Math.max(50, step);
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-9) continue;
    const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, n = Math.max(1, Math.ceil(len / st));
    for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n; out.push([x + nx * half, y + ny * half], [x - nx * half, y - ny * half]); }
  }
  return out;
}
/** High-risk task areas as rectangles: [{ name?, x0, y0, x1, y1, em }] (mm, lux of the task itself); rows that are not a rectangle with some area are dropped. At most 50. */
export function cleanTasks(list) {
  const out = [];
  for (const q of Array.isArray(list) ? list : []) {
    const x0 = Math.min(Number(q.x0), Number(q.x1)), x1 = Math.max(Number(q.x0), Number(q.x1)), y0 = Math.min(Number(q.y0), Number(q.y1)), y1 = Math.max(Number(q.y0), Number(q.y1)), em = Number(q.em);
    if (![x0, x1, y0, y1].every(Number.isFinite) || !(x1 - x0 > 1) || !(y1 - y0 > 1)) continue;
    out.push({ name: String(q.name || '').slice(0, 60), x0, y0, x1, y1, em: Number.isFinite(em) && em > 0 ? em : 0 });
    if (out.length >= 50) break;
  }
  return out;
}
/** The level a high-risk task area needs: `share` of the task's own maintained illuminance, never under `min` lux ([S20] 4.4). */
export const taskRequired = (em, share = EMERGENCY_KINDS.task.share, min = EMERGENCY_KINDS.task.min) => Math.max((Number(em) || 0) * share, min);

/** How far from an exit the floor is looked at, and the point straight in front of it that is always looked at (mm). */
export const EXIT_DEFAULTS = { within: 2000, front: 500, step: 100 };
const insidePoly = (poly, p) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/** The point of the outline nearest to `p`, how far it is, and the unit vector from there into the room. */
export function nearestOnOutline(polygon, p) {
  let best = null;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (len < 1e-9) continue;
    const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (len * len))), q = [a[0] + dx * u, a[1] + dy * u], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (!best || d < best.dist) best = { point: q, dist: d, inward: [-dy / len, dx / len] };
  }
  if (best && !insidePoly(polygon, [best.point[0] + best.inward[0], best.point[1] + best.inward[1]])) best.inward = [-best.inward[0], -best.inward[1]];
  return best;
}
/**
 * Floor points of the room within `within` mm of the exit (a half disc on the room side when the exit is on the outline). An exit on the outline is moved 1 mm into the
 * room first; one more than 10 mm outside it is refused (err.exitoutside). Always holds the point 500 mm (or `within`, if less) in front of the exit, when that is in the room.
 */
export function exitPoints(room, exit, { within = EXIT_DEFAULTS.within, step = EXIT_DEFAULTS.step } = {}) {
  const P = room.polygon, x = Number(exit && exit.x), y = Number(exit && exit.y), name = String((exit && exit.name) || '');
  const near = Number.isFinite(x) && Number.isFinite(y) ? nearestOnOutline(P, [x, y]) : null;
  if (!near || (!insidePoly(P, [x, y]) && near.dist > 10)) throw Object.assign(new Error('exit outside the room'), { key: 'err.exitoutside', vars: { name } });
  const c = near.dist <= 10 ? [near.point[0] + near.inward[0], near.point[1] + near.inward[1]] : [x, y];
  const r = Math.max(1, Math.min(20000, Number(within) || EXIT_DEFAULTS.within)), st = Math.max(Math.max(1, Number(step) || EXIT_DEFAULTS.step), r / 60), n = Math.floor(r / st), out = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const p = [c[0] + i * st, c[1] + j * st];
    if (Math.hypot(i * st, j * st) <= r && insidePoly(P, p)) out.push(p);
  }
  const ahead = Math.min(EXIT_DEFAULTS.front, r), front = [c[0] + near.inward[0] * ahead, c[1] + near.inward[1] * ahead];
  if (insidePoly(P, front)) out.push(front);
  return out;
}

export function runEmergency({ room, luminaires, share = 1, route = [], step = 500, routeWidth = 0, openArea = true, border = EMERGENCY_DEFAULTS.border, tasks = [], taskHeight = null, requirements = {}, obstacles = null, spacing = 0, exits = [], exitWithin = EXIT_DEFAULTS.within }) {
  const rm = cleanRoom(room);
  if (!luminaires || !luminaires.length) throw Object.assign(new Error('no emergency luminaires'), { key: 'err.noemergency' });
  const k = Math.max(0, Number(share));
  const lum = luminaires.map((L) => ({ ...L, f: undefined, scale: (L.scale ?? 1) * k }));
  const floor = (p) => directAt(lum, [p[0], p[1], 0], [0, 0, 1], obstacles);
  const seen = (p) => !hiddenByObstacle([p[0], p[1], 1], obstacles);
  const rp = routePoints(route, step).filter(seen);
  const rv = rp.map(floor), rs = rv.length ? stats(rv) : null;
  const width = Math.max(0, Number(routeWidth) || 0), bandShare = EMERGENCY_KINDS.route.bandShare;
  const bp = bandPoints(route, step, width, bandShare).filter(seen), bv = bp.map(floor), bs = bv.length ? stats([...bv, ...rv]) : null;
  let ov = [], op = [];
  if (openArea) {
    const sp = spacing > 0 ? spacing : autoSpacing(rm.polygon);
    let g = gridPoints(rm.polygon, { spacing: sp, height: 0, margin: Math.max(0, border) });
    if (!g.points.length) g = gridPoints(rm.polygon, { spacing: sp, height: 0, margin: 0 });
    op = g.points.filter(seen); ov = op.map(floor);
  }
  const os = ov.length ? stats(ov) : null;
  const num = (v, d) => (v === undefined || v === null || v === '' ? d : Number(v));
  const req = { routeMin: num(requirements.routeMin, EMERGENCY_DEFAULTS.route.min), ratio: num(requirements.ratio, EMERGENCY_DEFAULTS.route.ratio), openMin: num(requirements.openMin, EMERGENCY_DEFAULTS.open.min),
    bandMin: num(requirements.bandMin, 0), openRatio: num(requirements.openRatio, 0), taskShare: num(requirements.taskShare, EMERGENCY_KINDS.task.share), taskMin: num(requirements.taskMin, EMERGENCY_KINDS.task.min), taskRatio: num(requirements.taskRatio, 0) };
  const checks = [], ratioOf = (s) => (s.min > 0 ? s.max / s.min : Infinity);
  if (rs && req.routeMin > 0) checks.push({ key: 'e.route.min', kind: 'route', op: '>=', req: req.routeMin, found: rs.min, ok: rs.min >= req.routeMin });
  if (rs && req.ratio > 0) { const ratio = ratioOf(rs); checks.push({ key: 'e.route.ratio', kind: 'route', op: '<=', req: req.ratio, found: ratio, ok: ratio <= req.ratio }); }
  if (bs && req.bandMin > 0) checks.push({ key: 'e.band.min', kind: 'route', op: '>=', req: req.bandMin, found: bs.min, ok: bs.min >= req.bandMin });
  if (os && req.openMin > 0) checks.push({ key: 'e.open.min', kind: 'open', op: '>=', req: req.openMin, found: os.min, ok: os.min >= req.openMin });
  if (os && req.openRatio > 0) { const ratio = ratioOf(os); checks.push({ key: 'e.open.ratio', kind: 'open', op: '<=', req: req.openRatio, found: ratio, ok: ratio <= req.openRatio }); }
  // high-risk task areas: direct light on the task plane
  const th = taskHeight === null || taskHeight === undefined || !Number.isFinite(Number(taskHeight)) ? rm.workplane : Math.max(0, Number(taskHeight));
  const taskRows = cleanTasks(tasks).map((q, i) => {
    const poly = [[q.x0, q.y0], [q.x1, q.y0], [q.x1, q.y1], [q.x0, q.y1]], short = Math.min(q.x1 - q.x0, q.y1 - q.y0);
    const sp = Math.max(50, Math.min(spacing > 0 ? spacing : autoSpacing(poly), short / 4));
    const pts = gridPoints(poly, { spacing: sp, height: th, margin: 0 }).points.filter((p) => !hiddenByObstacle(p, obstacles));
    const vals = pts.map((p) => directAt(lum, p, [0, 0, 1], obstacles)), s = vals.length ? stats(vals) : null;
    const need = taskRequired(q.em, req.taskShare, req.taskMin);
    if (s && need > 0) checks.push({ key: 'e.task.min', kind: 'task', n: i + 1, name: q.name, op: '>=', req: need, found: s.min, ok: s.min >= need });
    if (s && req.taskRatio > 0) { const ratio = ratioOf(s); checks.push({ key: 'e.task.ratio', kind: 'task', n: i + 1, name: q.name, op: '<=', req: req.taskRatio, found: ratio, ok: ratio <= req.taskRatio }); }
    return { ...q, n: i + 1, required: need, points: pts, values: vals, min: s ? s.min : null, max: s ? s.max : null, avg: s ? s.avg : null };
  });
  // exits (MW.1297): the lowest value on the floor near each one
  const exitMin = num(requirements.exitMin, 0);
  const exitRows = (Array.isArray(exits) ? exits : []).slice(0, 50).map((x) => {
    const pts = exitPoints(rm, x, { within: exitWithin }).filter(seen), vals = pts.map(floor), min = vals.length ? stats(vals).min : null, name = String(x.name || '').slice(0, 60);
    if (exitMin > 0) checks.push({ key: 'exit', kind: 'exit', name, op: '>=', req: exitMin, found: min === null ? 0 : min, ok: min !== null && min >= exitMin });
    return { name, x: Number(x.x), y: Number(x.y), points: pts, values: vals, min };
  });
  if (exitRows.length) req.exitMin = exitMin;
  const notes = ['note.emergency', 'note.emergency2'];
  if (exitRows.length) notes.push('note.em.exit');
  if (width > EMERGENCY_KINDS.route.maxWidth) notes.push('note.em.wide');
  return {
    room: rm, count: lum.length, share: k, route: { points: rp, values: rv, min: rs ? rs.min : null, max: rs ? rs.max : null, avg: rs ? rs.avg : null, width },
    band: { points: bp, values: bv, min: bs ? bs.min : null, max: bs ? bs.max : null, share: bandShare, wide: width > EMERGENCY_KINDS.route.maxWidth },
    open: { points: op, values: ov, min: os ? os.min : null, max: os ? os.max : null, avg: os ? os.avg : null },
    tasks: taskRows, taskHeight: th, checks, requirements: req, notes, ...(exitRows.length ? { exits: exitRows, exitWithin: Number(exitWithin) } : {}),
  };
}
