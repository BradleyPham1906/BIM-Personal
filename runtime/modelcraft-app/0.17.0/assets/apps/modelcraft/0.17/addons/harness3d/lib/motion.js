/* SPDX-License-Identifier: Apache-2.0 */
/**
 * motion.js — cables on moving parts (0.14 MW.433). DOM-free, mm, 64-bit numbers.
 *
 * A held point is a connector or a clip with `on` (the id of a placed part of the open assembly) and `lx, ly, lz` (its place in that part's own frame,
 * and `ln` its way out of the face in that frame). A pose is a Map(instance id → 4x4 matrix, 16 numbers, column major, rigid).
 *
 *   toWorld(m, p) · toLocal(m, p) · turn(m, v) · unturn(m, v)
 *   hold(item, instId, m, at, normal?)     holds a row at a world point of a part
 *   follow(state, pose, exists?) → { moved, freed: [ids] }   the held rows of state.connectors and state.via are put where their parts are now;
 *                                          a row whose part is gone stays where it was and is no longer held; a part that exists but has no
 *                                          placement just now (still building, unloaded) keeps its rows as they are
 *   poseBoxes(parts, pose, cell) → [box]   parts: [{ id, positions, indices }] in each part's own frame
 *   poseTris(parts, pose) → [[a, b, c]] · radiusFits(points) → [{ index, angle, radius }] · clearanceOf(points, tris, radius, skip) → mm (negative: they overlap) or null
 *   stepStats(result, …) · summarize(steps, options) → per bundle: longest, shortest, tightest bend, smallest clearance, failing steps, cut length, slack
 */
import { meshBoxes, boxOfTris, dist, pathLength } from './geom.js';
import { segSeg } from './route.js';

export const turn = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]];
export const unturn = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[4] * v[0] + m[5] * v[1] + m[6] * v[2], m[8] * v[0] + m[9] * v[1] + m[10] * v[2]];
export const toWorld = (m, p) => { const q = turn(m, p); return [q[0] + m[12], q[1] + m[13], q[2] + m[14]]; };
export const toLocal = (m, p) => unturn(m, [p[0] - m[12], p[1] - m[13], p[2] - m[14]]);

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** Hold a row (a connector or a point / clip) at the world point `at` of placed part `instId`, whose matrix now is `m`. */
export function hold(item, instId, m, at, normal = null) {
  const l = toLocal(m, at);
  Object.assign(item, { x: at[0], y: at[1], z: at[2], on: instId, lx: l[0], ly: l[1], lz: l[2] });
  if (normal) item.ln = unturn(m, normal); else delete item.ln;
  return item;
}
export function release(item) { for (const k of ['on', 'lx', 'ly', 'lz', 'ln']) delete item[k]; return item; }

/** The way out of a held row's face, in the world. null when it has none. */
export const worldNormal = (item, pose) => { const m = item.on ? pose.get(item.on) : null; return m && item.ln ? turn(m, item.ln) : null; };

/** Every held row of state.connectors and state.via moved with its part. → { moved, freed: [row ids] } (state is changed). */
export function follow(state, pose, exists = () => false) {
  let moved = false;
  const freed = [];
  for (const rows of [state.connectors || [], state.via || []]) for (const it of rows) {
    if (!it.on) continue;
    const m = pose.get(it.on);
    if (!m && exists(it.on)) continue;
    if (!m || !isNum(it.lx)) { freed.push(it.id); release(it); continue; }
    const p = toWorld(m, [it.lx, it.ly, it.lz]).map((v) => Math.round(v * 1e9) / 1e9);   // to a millionth of a micrometer
    if (p[0] !== it.x || p[1] !== it.y || p[2] !== it.z) { it.x = p[0]; it.y = p[1]; it.z = p[2]; moved = true; }
    // a clip's direction turns with its part
    if (it.ln && it.size) { const n = turn(m, it.ln); const k = n.findIndex((c) => Math.abs(c) > 0.999999); it.face = k < 0 ? '' : (n[k] > 0 ? '+' : '-') + 'xyz'[k]; [it.nx, it.ny, it.nz] = k < 0 ? n : ['', '', '']; }
  }
  return { moved, freed };
}

/** A matrix whose turn takes axes to axes (a quarter turn or none): a box stays a box. */
export const axisAligned = (m) => [0, 1, 2, 4, 5, 6, 8, 9, 10].every((i) => Math.abs(m[i]) < 1e-9 || Math.abs(Math.abs(m[i]) - 1) < 1e-9);

function trisOf(part, m) {
  const pos = part.positions, idx = part.indices, out = [];
  const P = (i) => toWorld(m, [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]]);
  if (idx && idx.length) for (let i = 0; i + 2 < idx.length; i += 3) out.push([P(idx[i]), P(idx[i + 1]), P(idx[i + 2])]);
  else for (let i = 0; i + 8 < pos.length; i += 9) out.push([P(i / 3), P(i / 3 + 1), P(i / 3 + 2)]);
  return out;
}
export function poseTris(parts, pose) {
  const out = [];
  for (const p of parts) { const m = pose.get(p.id); if (m) out.push(...trisOf(p, m)); }
  return out;
}
/**
 * The parts as boxes for the router. A part turned by whole quarter turns (or not at all) is its own bounding box (grid cells when `cell` is given);
 * a part at another angle is the grid cells its faces touch, so that it does not become a much larger box. cell 0 = chosen from the part's size.
 */
export function poseBoxes(parts, pose, cell = 0) {
  const out = [];
  for (const p of parts) {
    const m = pose.get(p.id);
    if (!m) continue;
    const tris = trisOf(p, m);
    if (!tris.length) continue;
    if (cell > 0) { out.push(...meshBoxes(tris, cell)); continue; }
    if (axisAligned(m)) { out.push(boxOfTris(tris)); continue; }
    const loc = boxOfTris(trisOf(p, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
    const ext = [loc.x1 - loc.x0, loc.y1 - loc.y0, loc.z1 - loc.z0];
    out.push(...meshBoxes(tris, Math.max(Math.min(...ext) / 2, Math.max(...ext) / 40, 0.5)));
  }
  return out;
}

/**
 * The largest bend radius that fits at each corner of a way: a turn of angle θ takes R·tan(θ/2) of straight run on each side, and two corners share the
 * run between them (the same rule as route.js bends, solved for R). A way that goes back on itself has radius 0.
 */
export function radiusFits(points) {
  const tn = [];
  for (let i = 1; i < points.length - 1; i++) {
    const u = points[i].map((v, k) => v - points[i - 1][k]), w = points[i + 1].map((v, k) => v - points[i][k]);
    const cos = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / ((Math.hypot(...u) * Math.hypot(...w)) || 1);
    const th = Math.acos(Math.max(-1, Math.min(1, cos)));
    tn[i] = th < 1e-6 ? 0 : th > Math.PI - 1e-6 ? Infinity : Math.tan(th / 2);
  }
  const out = [];
  for (let i = 1; i < points.length - 1; i++) {
    if (!tn[i]) continue;
    const before = dist(points[i - 1], points[i]) / (tn[i] + (tn[i - 1] || 0)), after = dist(points[i], points[i + 1]) / (tn[i] + (tn[i + 1] || 0));
    out.push({ index: i, angle: (2 * Math.atan(tn[i]) * 180) / Math.PI, radius: Math.min(before, after) || 0 });
  }
  return out;
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Distance from p to the triangle's face when p lies over it, else Infinity (the edges are measured apart). */
function overFace(p, a, b, c, n) {
  const d = dot(sub(p, a), n), q = [p[0] - n[0] * d, p[1] - n[1] * d, p[2] - n[2] * d];
  const side = (u, v) => dot(cross(sub(v, u), sub(q, u)), n) >= -1e-12;
  return side(a, b) && side(b, c) && side(c, a) ? Math.abs(d) : Infinity;
}
function segTri(p, q, [a, b, c]) {
  const n0 = cross(sub(b, a), sub(c, a)), l = Math.hypot(...n0);
  let best = Infinity;
  for (const [u, v] of [[a, b], [b, c], [c, a]]) best = Math.min(best, segSegDist(p, q, u, v));
  if (l < 1e-12) return best;
  const n = n0.map((x) => x / l), dp = dot(sub(p, a), n), dq = dot(sub(q, a), n);
  if (dp * dq < 0) { const f = dp / (dp - dq), h = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]; if (overFace(h, a, b, c, n) !== Infinity) return 0; }
  return Math.min(best, overFace(p, a, b, c, n), overFace(q, a, b, c, n));
}
const segSegDist = (p1, q1, p2, q2) => segSeg(p1, q1, p2, q2).d;

/** A way cut into the pieces that stay at least `skip` of run from both ends and from each point of `near`. */
function inner(points, skip, near) {
  const out = [], total = pathLength(points);
  let s = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1], L = dist(a, b);
    if (L > 1e-12) {
      const lo = Math.max(skip, s) - s, hi = Math.min(total - skip, s + L) - s;
      if (hi > lo) {
        const at = (t) => a.map((v, k) => v + (b[k] - v) * (t / L));
        let spans = [[lo, hi]];
        for (const c of near) {
          const t = dot(sub(c, a), sub(b, a)) / L, off = dist(c, at(t));
          if (off >= skip) continue;
          const h = Math.sqrt(skip * skip - off * off);
          spans = spans.flatMap(([x, y]) => [[x, Math.min(y, t - h)], [Math.max(x, t + h), y]].filter(([u, v]) => v > u));
        }
        for (const [x, y] of spans) out.push([at(x), at(y)]);
      }
    }
    s += L;
  }
  return out;
}
/**
 * The smallest gap between the bundle's skin and the faces of the parts, away from its connectors and clips (which sit on the parts).
 * → mm, negative when they overlap, or null when nothing is left to measure.
 */
export function clearanceOf(points, tris, radius, { skip = 0, near = [] } = {}) {
  const segs = inner(points, skip, near);
  if (!segs.length || !tris.length) return null;
  const boxes = tris.map((t) => boxOfTris([t]));
  let best = Infinity;
  for (const [p, q] of segs) {
    for (let i = 0; i < tris.length; i++) {
      const b = boxes[i];
      const gx = Math.max(0, b.x0 - Math.max(p[0], q[0]), Math.min(p[0], q[0]) - b.x1), gy = Math.max(0, b.y0 - Math.max(p[1], q[1]), Math.min(p[1], q[1]) - b.y1), gz = Math.max(0, b.z0 - Math.max(p[2], q[2]), Math.min(p[2], q[2]) - b.z1);
      if (gx * gx + gy * gy + gz * gz >= best * best) continue;
      best = Math.min(best, segTri(p, q, tris[i]));
    }
  }
  return best === Infinity ? null : best - radius;
}

/** What one step of a routed result says, per bundle. `tris` = the parts' faces in this pose, clips = world points of this pose's clips. */
export function stepStats(result, tris, { bendFactor = 4, clearance = 2, clips = [] } = {}) {
  return result.groups.map((g) => {
    const od = g.od, radius = g.kind === 'ribbon' || g.kind === 'strip' ? g.thickness / 2 : od / 2;
    const min = g.kind ? g.radius || 0 : bendFactor * od;
    if (!g.ok) return { key: g.key, ok: false, noroute: true, length: null, bend: null, min, gap: null };
    const fits = radiusFits(g.points);
    const bend = fits.length ? Math.min(...fits.map((f) => f.radius)) : null;   // null: no bend at all
    const gap = clearanceOf(g.points, tris, radius, { skip: 2 * (radius + clearance) + min + 1, near: clips });
    return { key: g.key, ok: true, noroute: false, length: g.length, bend, min, gap };
  });
}

/** The steps of a run → one row per bundle. steps: [{ value, bundles: stepStats() }]. cutOf(length) = the cut length with the allowances. */
export function summarize(steps, { slack = 3, allow = 15, loop = 0 } = {}) {
  const cutOf = (len) => len * (1 + slack / 100) + 2 * allow + loop;
  const keys = [...new Set(steps.flatMap((s) => s.bundles.map((b) => b.key)))];
  return keys.map((key) => {
    const rows = steps.map((s, i) => ({ i, value: s.value, ...s.bundles.find((b) => b.key === key) })).filter((r) => r.key === key);
    const best = (f, better) => rows.reduce((m, r) => { const v = f(r); return v === null || v === undefined || (m && !better(v, m.v)) ? m : { v, step: r.i, value: r.value }; }, null);
    const longest = best((r) => r.length, (a, b) => a > b + 1e-9), shortest = best((r) => r.length, (a, b) => a < b - 1e-9);
    const bend = best((r) => r.bend, (a, b) => a < b - 1e-9), gap = best((r) => r.gap, (a, b) => a < b - 1e-9);
    const failed = rows.map((r) => ({ step: r.i, value: r.value, why: r.noroute ? 'noroute' : r.bend !== null && r.bend < r.min - 1e-9 ? 'bend' : r.gap !== null && r.gap < -1e-6 ? 'rub' : '' })).filter((r) => r.why);
    return { key, longest, shortest, bend, min: rows[0]?.min ?? 0, gap, failed, cut: longest ? cutOf(longest.v) : null, slack: longest && shortest ? cutOf(longest.v) - cutOf(shortest.v) : null };
  });
}
