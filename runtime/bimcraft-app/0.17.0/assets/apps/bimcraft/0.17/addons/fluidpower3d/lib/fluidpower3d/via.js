/* SPDX-License-Identifier: Apache-2.0 */
/**
 * via.js — a rigid tube led through clips and pipe supports (MW.1500). DOM-free, mm, 64-bit numbers.
 *
 * A pass-through point is { id, at: [x, y, z] (where the centre line must be), axis?: [x, y, z], clip?: { size, width, name, normal?, base?, wall?, id? }, support?, name? }.
 * The tube passes STRAIGHT through each: a straight piece of h = width / 2 + od each side of `at` along the axis. With no axis the router picks
 * it (the fewest bends, a model axis first; a clip's axis stays in the plane of its face). Between two of them the corners are found so that each
 * bend turns at most 90 degrees and every straight is long enough for the two tangents and, between two bends, the bender's minimum.
 * Between two pass-through points the tube is not looped back on itself: the run is at most 3 x their distance + 6 x the bend radius.
 */
import { add, sub, mul, dot, cross, unit, len, dist, perp, rotate, DEG } from './geom.js';
import { problem, r1, say } from './words.js';

export const MAX_BENDS = 60;
const EPS = 1e-7;
const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const isAxis = (d) => Math.abs(d[0]) > 1 - 1e-9 || Math.abs(d[1]) > 1 - 1e-9 || Math.abs(d[2]) > 1 - 1e-9;
const angle = (a, b) => Math.atan2(len(cross(a, b)), dot(a, b));

/** The direction a clip's tube takes on a face with normal n, turned `deg` degrees about the normal from the face's reference direction. */
export const clipAxis = (normal, deg) => { const n = unit(normal); return unit(rotate(perp(n), n, (Number(deg) || 0) * DEG)); };
export const straightEach = (v, od) => (Number(v.clip && v.clip.width) || 0) / 2 + od;
export const viaName = (v) => (v.clip ? v.clip.name || say('fp3d.clip.sized', { size: v.clip.size }) : v.name || v.id);
/** As a message names it: its mark in the list and its name. */
export const viaLabel = (v) => (viaName(v) === v.id ? v.id : v.id + ' (' + viaName(v) + ')');

/** x with [c0 c1 c2] x = r, or null. */
function solve3(c0, c1, c2, r) {
  const det = dot(c0, cross(c1, c2));
  if (Math.abs(det) < 1e-9) return null;
  return [dot(r, cross(c1, c2)) / det, dot(c0, cross(r, c2)) / det, dot(c0, cross(c1, r)) / det];
}

/**
 * A path from P (leaving in d0) to Q (arriving in d1) → { corners, bends, length, cost } | null. e0 / e1 = the straight needed at a tube end beyond the bend's tangent.
 */
export function connect(P, d0, Q, d1, { clr, minStraight = 0, e0 = 0, e1 = 0, maxLength = Infinity }) {
  let best = null;
  const gap = sub(Q, P);
  /** Test the polyline P, corners…, Q and keep it when it is the cheapest that can be bent. */
  const take = (corners) => {
    const pts = [P, ...corners, Q], dirs = [], lens = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const v = sub(pts[i + 1], pts[i]), l = len(v);
      if (l < EPS) return;
      dirs.push(mul(v, 1 / l)); lens.push(l);
    }
    if (angle(d0, dirs[0]) > 1e-6 || angle(dirs[dirs.length - 1], d1) > 1e-6) return;
    const T = [0];
    for (let i = 0; i + 1 < dirs.length; i++) {
      const a = angle(dirs[i], dirs[i + 1]);
      if (a > Math.PI / 2 + 1e-7 || a < 1e-6) return;
      T.push(clr * Math.tan(a / 2));
    }
    T.push(0);
    const n = corners.length;
    for (let i = 0; i < dirs.length; i++) {
      const extra = n === 0 ? 0 : i === 0 ? e0 : i === n ? e1 : minStraight;
      if (lens[i] < T[i] + T[i + 1] + extra - 1e-7) return;
    }
    const length = lens.reduce((s, l) => s + l, 0), skew = dirs.filter((d) => !isAxis(d)).length;
    if (length > maxLength) return;
    const cost = n * 1e9 + skew * 1e6 + length;
    if (!best || cost < best.cost - 1e-9) best = { corners, bends: n, length, cost };
  };
  // no corner
  if (angle(d0, d1) < 1e-6) {
    const l = dot(gap, d0);
    if (l > -EPS && len(sub(gap, mul(d0, l))) < 1e-6) return { corners: [], bends: 0, length: Math.max(0, l), cost: Math.max(0, l) };
  }
  // one corner: the two straights cross
  {
    const n = cross(d0, d1), n2 = dot(n, n);
    if (n2 > 1e-12) {
      const s = dot(cross(gap, d1), n) / n2, t = dot(cross(gap, d0), n) / n2;
      const C = add(P, mul(d0, s));
      if (dist(C, sub(Q, mul(d1, t))) < 1e-6 && s > 0 && t > 0) take([C]);
    }
  }
  if (best) return best;
  // the straight run before the first bend: what the bend takes, or what brings the next corner square to it
  const runs = (e, along) => {
    const out = [];
    for (const k of [clr * Math.tan(15 * DEG), clr * Math.tan(22.5 * DEG), clr, 2 * clr, 4 * clr]) out.push(e + k);
    for (const k of [along, along - clr, along - 2 * clr - minStraight, along / 2, along / 3]) if (k > e + EPS) out.push(k);
    return out;
  };
  const S = runs(e0, dot(gap, d0)), U = runs(e1, dot(gap, d1));
  // two corners, any middle direction
  for (const s of S) for (const t of U) take([add(P, mul(d0, s)), sub(Q, mul(d1, t))]);
  // two corners, a middle straight along a model axis
  for (const m of AXES) {
    const x = solve3(d0, m, d1, gap);
    if (x && x[0] > 0 && x[1] > 0 && x[2] > 0) take([add(P, mul(d0, x[0])), sub(Q, mul(d1, x[2]))]);
  }
  if (best) return best;
  // three corners: two middle straights along model axes
  for (const m1 of AXES) for (const m2 of AXES) {
    if (Math.abs(dot(m1, m2)) > 0.5) continue;
    for (const s of S) {
      const x = solve3(m1, m2, d1, sub(gap, mul(d0, s)));
      if (x && x[0] > 0 && x[1] > 0 && x[2] > 0) { const c1 = add(P, mul(d0, s)); take([c1, add(c1, mul(m1, x[0])), sub(Q, mul(d1, x[2]))]); }
    }
    // the same with the straight before the last bend fixed too, for two middle straights in one plane with d1
    for (const s of S) for (const t of U) {
      const c1 = add(P, mul(d0, s)), c3 = sub(Q, mul(d1, t)), v = sub(c3, c1), x = dot(v, m1), y = dot(v, m2);
      if (x > 0 && y > 0 && len(sub(v, add(mul(m1, x), mul(m2, y)))) < 1e-6) take([c1, add(c1, mul(m1, x)), c3]);
    }
  }
  if (best) return best;
  // four corners: three middle straights along model axes
  for (const m1 of AXES) for (const m2 of AXES) for (const m3 of AXES) {
    if (Math.abs(dot(m1, m2)) > 0.5 || Math.abs(dot(m2, m3)) > 0.5) continue;
    for (const s of S) for (const t of U) {
      const c1 = add(P, mul(d0, s)), c4 = sub(Q, mul(d1, t)), x = solve3(m1, m2, m3, sub(c4, c1));
      if (x && x[0] > 0 && x[1] > 0 && x[2] > 0) { const c2 = add(c1, mul(m1, x[0])); take([c1, c2, add(c2, mul(m2, x[1])), c4]); }
    }
  }
  return best;
}

/** The directions the tube may take through one pass-through point. */
function choices(v, before, after) {
  if (v.axis && len(v.axis) > 0) { const d = unit(v.axis); return v.oneWay ? [d] : [d, mul(d, -1)]; }   // oneWay: the person flipped it
  const out = AXES.map((a) => a.slice()), chord = sub(after, before);
  if (len(chord) > EPS) out.push(unit(chord));
  const n = v.clip && v.clip.normal && len(v.clip.normal) > 0 ? unit(v.clip.normal) : null;
  if (!n) return out;
  const flat = [];
  for (let d of out) {
    d = sub(d, mul(n, dot(d, n)));
    if (len(d) < 0.3) continue;
    d = unit(d);
    if (!flat.some((x) => dist(x, d) < 1e-6)) flat.push(d);
  }
  if (flat.length < 4) for (const k of [0, 90, 180, 270]) { const d = clipAxis(n, k); if (!flat.some((x) => dist(x, d) < 1e-6)) flat.push(d); }
  return flat;
}

/** The fit rule of a clip for this tube: the harness's (the clip must hold the whole diameter). */
export function clipProblems(via, od, tag = '') {
  const out = [];
  for (const v of via) {
    if (!v.clip) continue;
    const size = Number(v.clip.size), name = viaLabel(v), about = [{ kind: 'tube', id: tag }];
    if (!(size >= 1 && size <= 200)) out.push(problem('tube.clipSize', 'error', { tag, name, size: v.clip.size }, about));
    else if (od > size + 1e-9) out.push(problem('tube.clipSmall', 'error', { tag, name, size, od: r1(od) }, about));
  }
  return out;
}

/**
 * routeThrough({ a, b, aDir, bDir, via, od, clr, minStraight, minFirst }) → { ok, points (corners, ends included), axes [one per via], problems }
 */
export function routeThrough({ a, b, aDir = null, bDir = null, via, od, clr, minStraight = 0, minFirst = 0, tag = '' }) {
  const about = [{ kind: 'tube', id: tag }];
  const fail = (code, vars) => ({ ok: false, points: [], axes: [], problems: [problem(code, 'error', { tag, ...vars }, about)] });
  const bad = clipProblems(via, od, tag);
  if (bad.length) return { ok: false, points: [], axes: [], problems: bad };
  const n = via.length, h = via.map((v) => straightEach(v, od));
  const at = [a, ...via.map((v) => v.at), b];
  const ends = (d, chord) => (d ? [unit(d)] : [...(len(chord) > EPS ? [unit(chord)] : []), ...AXES]);
  const states = [ends(aDir, sub(at[1], a)), ...via.map((v, i) => choices(v, at[i], at[i + 2])), ends(bDir ? mul(bDir, -1) : null, sub(b, at[n]))];
  const names = ['', ...via.map(viaLabel), ''];
  /** One leg of the tube: from point i (direction d0) to point i + 1 (direction d1); shift moves the far point (to find the least distance). */
  const leg = (i, d0, d1, far = null) => {
    const P = i === 0 ? a : add(at[i], mul(d0, h[i - 1])), to = far || at[i + 1], Q = i === n ? to : sub(to, mul(d1, h[i]));
    // between two clips the tube is not looped round to get from one to the other: at most three times their distance and six bend radii
    const maxLength = i > 0 && i < n ? 3 * dist(at[i], to) + 6 * clr : Infinity;
    return connect(P, d0, Q, d1, { clr, minStraight, e0: i === 0 ? minFirst : 0, e1: i === n ? minFirst : 0, maxLength });
  };
  let row = states[0].map((d) => ({ cost: 0, d, path: [], axes: [] }));
  for (let i = 0; i <= n; i++) {
    const next = [];
    for (const d1 of states[i + 1]) {
      let best = null;
      for (const s of row) {
        if (best && s.cost >= best.cost) continue;
        const r = leg(i, s.d, d1);
        if (r && (!best || s.cost + r.cost < best.cost)) best = { cost: s.cost + r.cost, d: d1, path: [...s.path, ...r.corners], axes: i < n ? [...s.axes, d1] : s.axes };
      }
      if (best) next.push(best);
    }
    if (!next.length) {
      // say the least distance between the two that can be bent: move the far one out along the line between them
      const from = at[i], line = sub(at[i + 1], from), now = len(line), u = now > EPS ? mul(line, 1 / now) : (states[i][0] || [1, 0, 0]);
      const works = (D) => row.some((s) => states[i + 1].some((d1) => leg(i, s.d, d1, add(from, mul(u, D)))));
      let lo = now, hi = Math.max(now, clr, 10), found = false;
      for (let k = 0; k < 12 && !found; k++) { hi *= 2; found = works(hi); if (!found) lo = hi; }
      const name = names[i + 1] || names[i] || say('fp3d.clip.end');
      if (!found) return fail('tube.clipAxis', { name });
      for (let k = 0; k < 24 && hi - lo > 0.05; k++) { const mid = (lo + hi) / 2; if (works(mid)) hi = mid; else lo = mid; }
      return fail('tube.clipsClose', { a: names[i] || say('fp3d.clip.startend'), b: names[i + 1] || say('fp3d.clip.finishend'), need: Math.ceil(hi), have: r1(now) });
    }
    row = next;
  }
  const win = row.reduce((m, s) => (!m || s.cost < m.cost ? s : m), null);
  let points = [a, ...win.path, b];
  points = points.filter((p, i) => i === 0 || dist(p, points[i - 1]) > 1e-6);
  if (points.length - 2 > MAX_BENDS) return fail('tube.manyBends', { n: points.length - 2, max: MAX_BENDS });
  return { ok: true, points, axes: win.axes, problems: [] };
}

/** The pass-through points as kept with the tube. */
export function viaRecord(via, axes = []) {
  const R = (p) => p.map((v) => Math.round(v * 1e6) / 1e6);
  const clips = via.filter((v) => v.clip);
  return {
    ViaMm: JSON.stringify(via.map((v) => R(v.at))),
    ClipNames: JSON.stringify(clips.map(viaName)),
    ClipSizes: JSON.stringify(clips.map((v) => Number(v.clip.size))),
    Via: JSON.stringify(via.map((v, i) => ({ ...v, at: R(v.at), along: axes[i] ? R(axes[i]) : v.along }))),
  };
}
