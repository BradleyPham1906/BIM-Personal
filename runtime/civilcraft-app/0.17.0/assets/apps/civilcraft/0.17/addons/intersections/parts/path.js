/* SPDX-License-Identifier: Apache-2.0 */
/**
 * parts/path.js — paths of straights and arcs, as points of intersection [{ x, y, r? }] (what api.civil's tx.path takes). No DOM, no project.
 *   arcPis(c, r, a0, sweep)     a circular arc as PIs (sweep + = turning left); put the arc's start before it and its end after it
 *   arcTo(c, r, p, q, left)     the arc from p to q round c → { pis, sweep }
 *   shift(pis, d)               the parallel path d to the right (− = left); null when a curve is too tight for it
 *   trace(pis, step, turn)      → [{ x, y, s, dir }] points along it, at every end of a piece, no farther apart than `step` nor turning more than `turn`
 *   roundPoly(pts, r)           → closed path [{ x, y, b? }] (b = bulge): the polygon with its corners rounded; r a number or one per corner
 *   circle(c, r)                → the same for a full circle            areaOf(pts), inside(p, ring), segCross(a, b, c, d)
 *   union(polys)                → { outer: [{x,y,z}], holes: [[…]], parts } the area the polygons cover together; z is carried along their edges
 */
const TAU = Math.PI * 2, norm = (a) => { a %= TAU; return a <= -Math.PI ? a + TAU : a > Math.PI ? a - TAU : a; };
const HAIR = 1 - 1e-7;   // arcs that touch leave a hair between them, so rounding cannot make them overlap
export function arcPis(c, r, a0, sweep) {
  const n = Math.max(1, Math.ceil(Math.abs(sweep) / 1.75)), h = sweep / n / 2, out = [];
  for (let i = 0; i < n; i++) { const a = a0 + (2 * i + 1) * h, d = r / Math.cos(h); out.push({ x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, r: r * HAIR }); }
  return out;
}
export function arcTo(c, r, p, q, left) {
  const a0 = Math.atan2(p.y - c.y, p.x - c.x), a1 = Math.atan2(q.y - c.y, q.x - c.x);
  let s = left ? (a1 - a0) % TAU : (a0 - a1) % TAU;
  if (s < 0) s += TAU;
  if (s < 1e-7 || TAU - s < 1e-7) return { pis: [], sweep: 0 };
  return { pis: arcPis(c, r, a0, left ? s : -s), sweep: left ? s : -s };
}
const dirs = (P) => P.slice(1).map((q, i) => Math.atan2(q.y - P[i].y, q.x - P[i].x));
const tidy = (P) => P.filter((q, i) => !i || Math.hypot(q.x - P[i - 1].x, q.y - P[i - 1].y) > 1e-6);
export function shift(pis, d) {
  const P = tidy(pis), D = dirs(P), nx = (i) => Math.sin(D[i]) * d, ny = (i) => -Math.cos(D[i]) * d, out = [{ x: P[0].x + nx(0), y: P[0].y + ny(0) }];
  for (let i = 1; i < P.length - 1; i++) {
    const w = norm(D[i] - D[i - 1]), k = Math.tan(w / 2) * d, r = P[i].r ? P[i].r + Math.sign(w) * d : 0;
    if (P[i].r && Math.abs(w) > 1e-6 && !(r > 1e-3)) return null;
    out.push({ x: P[i].x + nx(i - 1) + Math.cos(D[i - 1]) * k, y: P[i].y + ny(i - 1) + Math.sin(D[i - 1]) * k, ...(r > 0 ? { r } : {}) });
  }
  const n = P.length - 1; out.push({ x: P[n].x + nx(n - 1), y: P[n].y + ny(n - 1) });
  return out;
}
export function trace(pis, step = Infinity, turn = Math.PI / 60) {
  const P = tidy(pis), D = dirs(P), out = [];
  let s = 0, at = P[0];
  const put = (x, y, dir) => { const l = out[out.length - 1]; if (l) { const e = Math.hypot(x - l.x, y - l.y); if (e < 1e-7) { l.dir = dir; return; } } out.push({ x, y, s, dir }); };
  const run = (q, dir) => { const l = Math.hypot(q.x - at.x, q.y - at.y), n = Number.isFinite(step) ? Math.max(1, Math.ceil(l / step)) : 1, s0 = s, a = at; for (let i = 1; i <= n; i++) { s = s0 + (l * i) / n; put(a.x + ((q.x - a.x) * i) / n, a.y + ((q.y - a.y) * i) / n, dir); } at = q; };
  put(at.x, at.y, D[0]);
  for (let i = 1; i < P.length; i++) {
    const w = i < D.length ? norm(D[i] - D[i - 1]) : 0, r = P[i].r || 0;
    if (!(r > 0) || Math.abs(w) < 1e-9) { run(P[i], D[i - 1]); continue; }
    const T = r * Math.tan(Math.abs(w) / 2), pc = { x: P[i].x - Math.cos(D[i - 1]) * T, y: P[i].y - Math.sin(D[i - 1]) * T }, g = Math.sign(w);
    run(pc, D[i - 1]);
    const c = { x: pc.x - Math.sin(D[i - 1]) * r * g, y: pc.y + Math.cos(D[i - 1]) * r * g }, a0 = Math.atan2(pc.y - c.y, pc.x - c.x), n = Math.max(1, Math.ceil(Math.max(Math.abs(w) / turn, (Math.abs(w) * r) / step))), s0 = s;
    for (let k = 1; k <= n; k++) { const a = a0 + (w * k) / n; s = s0 + (r * Math.abs(w) * k) / n; put(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, D[i - 1] + (w * k) / n); }
    at = { x: c.x + Math.cos(a0 + w) * r, y: c.y + Math.sin(a0 + w) * r };
  }
  return out;
}
export const areaOf = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += (p.x - P[0].x) * (q.y - P[0].y) - (q.x - P[0].x) * (p.y - P[0].y); } return a / 2; };
export function inside(p, R) { let k = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const a = R[i], b = R[j]; if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) k = !k; } return k; }
export function roundPoly(pts, r) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a.x - p.x, a.y - p.y), lb = Math.hypot(b.x - p.x, b.y - p.y);
    const u = { x: (a.x - p.x) / la, y: (a.y - p.y) / la }, v = { x: (b.x - p.x) / lb, y: (b.y - p.y) / lb }, w = Math.PI - Math.acos(Math.max(-1, Math.min(1, u.x * v.x + u.y * v.y)));
    const R = Array.isArray(r) ? r[i] : r;
    if (!(R > 0) || w < 0.02) { out.push({ x: p.x, y: p.y }); continue; }
    const T = Math.min(R * Math.tan(w / 2), la * 0.45, lb * 0.45), left = -u.x * v.y + u.y * v.x > 0;
    out.push({ x: p.x + u.x * T, y: p.y + u.y * T, b: Math.tan(w / 4) * (left ? 1 : -1) }, { x: p.x + v.x * T, y: p.y + v.y * T });
  }
  return out;
}
export const circle = (c, r, n = 8) => Array.from({ length: n }, (_, i) => ({ x: c.x + r * Math.cos((i * TAU) / n), y: c.y + r * Math.sin((i * TAU) / n), b: Math.tan(Math.PI / n / 2) }));
export function segCross(a, b, c, d) { const x = b.x - a.x, y = b.y - a.y, p = d.x - c.x, q = d.y - c.y, m = x * q - y * p; if (Math.abs(m) < 1e-14) return null; const u = ((c.x - a.x) * q - (c.y - a.y) * p) / m; return { x: a.x + x * u, y: a.y + y * u, u }; }

export function union(polys, tol = 1e-4) {
  const N = [], grid = new Map(), cell = tol * 4, S = [];
  const node = (x, y, z) => {
    const i = Math.round(x / cell), j = Math.round(y / cell);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const k of grid.get(a + ',' + b) || []) if (Math.hypot(N[k].x - x, N[k].y - y) <= tol) return k;
    N.push({ x, y, z }); const key = i + ',' + j; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(N.length - 1); return N.length - 1;
  };
  const box = polys.map((P) => ({ x0: Math.min(...P.map((q) => q.x)), x1: Math.max(...P.map((q) => q.x)), y0: Math.min(...P.map((q) => q.y)), y1: Math.max(...P.map((q) => q.y)) }));
  for (const P of polys) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (Math.hypot(a.x - b.x, a.y - b.y) > tol) S.push([a, b]); }
  const cuts = S.map(() => [0, 1]);
  for (let i = 0; i < S.length; i++) {
    const [a, b] = S[i], dx = b.x - a.x, dy = b.y - a.y, l1 = Math.hypot(dx, dy), ax = Math.min(a.x, b.x) - tol, bx = Math.max(a.x, b.x) + tol, ay = Math.min(a.y, b.y) - tol, by = Math.max(a.y, b.y) + tol;
    for (let j = i + 1; j < S.length; j++) {
      const [c, d] = S[j];
      if (Math.max(c.x, d.x) < ax || Math.min(c.x, d.x) > bx || Math.max(c.y, d.y) < ay || Math.min(c.y, d.y) > by) continue;
      const ex = d.x - c.x, ey = d.y - c.y, l2 = Math.hypot(ex, ey), den = dx * ey - dy * ex;
      const on = (p, q, wx, wy, l, k) => { const u = ((p.x - q.x) * wx + (p.y - q.y) * wy) / (l * l); if (u > 0 && u < 1 && Math.abs((p.x - q.x) * wy - (p.y - q.y) * wx) / l <= tol) cuts[k].push(u); };
      on(c, a, dx, dy, l1, i); on(d, a, dx, dy, l1, i); on(a, c, ex, ey, l2, j); on(b, c, ex, ey, l2, j);
      if (Math.abs(den) < 1e-12 * l1 * l2) continue;
      const u = ((c.x - a.x) * ey - (c.y - a.y) * ex) / den, v = ((c.x - a.x) * dy - (c.y - a.y) * dx) / den;
      if (u > 0 && u < 1 && v > 0 && v < 1) { cuts[i].push(u); cuts[j].push(v); }
    }
  }
  const E = new Map();
  S.forEach(([a, b], i) => { let was = -1; for (const u of cuts[i].sort((m, n) => m - n)) { const k = node(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * u); if (was >= 0 && k !== was) E.set(Math.min(k, was) + ',' + Math.max(k, was), [k, was]); was = k; } });
  // an edge is on the outline when one side of it is covered and the other is not
  const covered = (x, y) => polys.some((P, i) => x >= box[i].x0 && x <= box[i].x1 && y >= box[i].y0 && y <= box[i].y1 && inside({ x, y }, P)), next = new Map(), h = tol * 3;
  for (const [i, j] of E.values()) {
    const a = N[i], b = N[j], l = Math.hypot(b.x - a.x, b.y - a.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, nx = (-(b.y - a.y) / l) * h, ny = ((b.x - a.x) / l) * h, L = covered(mx + nx, my + ny), R = covered(mx - nx, my - ny);
    if (L === R) continue;
    const [f, g] = L ? [i, j] : [j, i];   // the covered side on the left
    if (!next.has(f)) next.set(f, []); next.get(f).push(g);
  }
  const loops = [];
  for (const [s] of next) while (next.get(s)?.length) {
    const loop = []; let k = s, from = null;
    for (let i = 0; i < E.size + 2; i++) {
      const w = next.get(k); if (!w?.length) break;
      let at = 0;
      if (from !== null && w.length > 1) { const b0 = Math.atan2(N[from].y - N[k].y, N[from].x - N[k].x); let best = Infinity; w.forEach((m, q) => { let a = b0 - Math.atan2(N[m].y - N[k].y, N[m].x - N[k].x); while (a <= 1e-9) a += TAU; if (a < best) { best = a; at = q; } }); }
      const m = w.splice(at, 1)[0]; loop.push(k); from = k; k = m;
      if (k === s) break;
    }
    if (loop.length > 2 && k === s) loops.push(loop.map((q) => ({ ...N[q] })));
  }
  const out = loops.filter((L) => areaOf(L) > tol).sort((a, b) => areaOf(b) - areaOf(a));
  return { outer: out[0] || null, parts: out.length, holes: loops.filter((L) => areaOf(L) < -tol).map((L) => L.reverse()) };
}
