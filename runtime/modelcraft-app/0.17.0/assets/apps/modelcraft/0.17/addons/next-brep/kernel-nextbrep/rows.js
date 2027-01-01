/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file: cc-kernel-nextbrep is a library; no words for people here. */
/**
 * rows.js — cc-kernel-nextbrep: the face and edge tables of the kernel contract (docs/apps/kernel.md "Face and edge rows"), made
 * from next.BREP's solid JSON with the module's own evaluators, and how far each edge lies from the faces it joins. DOM-free.
 *
 *   analyse(M, solid, nameOf, { seen?, devOnly? }) → { faces, edges, dev, size }
 *       seen: a Map that remembers what was worked out per surface (most faces pass unchanged through an operation)
 *       devOnly: only dev and size (what a Result's method needs): no tessellation, areas or rows
 *       M: the loaded module · solid: the BrepSolid object · nameOf(face, index) → the row's public name (before numbering)
 *       face row: { name, base, type, area, at, n?, o?, axis?, r?, k?, c?, R?, index, id, edges: [edge id] }
 *       edge row: { faces: [nameA, nameB] (sorted), key, at, a, b, len, type: 'line' | 'circle' | 'curve', circ?, index, id }
 *       dev: the largest distance found between an edge and a face it bounds · size: the solid's bounding diagonal
 */
import { recognize } from './recognize.js';
import { sub, add, mul, dot, cross, len, unit, dist } from './curves.js';

const vec = (p) => [p.x, p.y, p.z];
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** A point of a curve record (homogeneous control points) at parameter t: de Boor. */
export function curveAt(c, t) {
  const p = c.degree, K = c.knots, n = c.control_points.length;
  let k = p;
  while (k < n - 1 && t >= K[k + 1]) k++;
  const d = [];
  for (let j = 0; j <= p; j++) { const q = c.control_points[k - p + j]; d.push([q.x, q.y, q.z, q.w]); }
  for (let r = 1; r <= p; r++) for (let j = p; j >= r; j--) {
    const i = k - p + j, den = K[i + p - r + 1] - K[i], a = den ? (t - K[i]) / den : 0;
    d[j] = d[j].map((v, q) => (1 - a) * d[j - 1][q] + a * v);
  }
  return [d[p][0] / d[p][3], d[p][1] / d[p][3], d[p][2] / d[p][3]];
}

const GX = [-0.9602898564975363, -0.7966664774136267, -0.525532409916329, -0.1834346424956498, 0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363];
const GW = [0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.362683783378362, 0.362683783378362, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763];

/** Length of an edge's curve from t0 to t1: Gauss quadrature on eight pieces of every knot span, speeds by central difference. */
function curveLength(c, t0, t1) {
  const lo = Math.min(t0, t1), hi = Math.max(t0, t1);
  const cuts = [lo, ...new Set(c.knots.filter((k) => k > lo && k < hi)), hi].sort((a, b) => a - b);
  let total = 0;
  for (let s = 0; s + 1 < cuts.length; s++) for (let m = 0; m < 4; m++) {
    const w = (cuts[s + 1] - cuts[s]) / 4, mid = cuts[s] + w * (m + 0.5), half = w / 2, h = w * 1e-5;
    for (let g = 0; g < 8; g++) {
      const t = mid + half * GX[g];
      total += GW[g] * half * dist(curveAt(c, t + h), curveAt(c, t - h)) / (2 * h);
    }
  }
  return total;
}

/** { type: 'line' } · { type: 'circle', circ: { c, n, r } } · { type: 'curve' } from points of the curve. */
function edgeKind(pts, tol) {
  const a = pts[0], b = pts[pts.length - 1], chord = sub(b, a), l = len(chord);
  if (l > tol && pts.every((p) => len(cross(sub(p, a), chord)) / l <= tol)) return { type: 'line' };
  const i = Math.floor(pts.length / 3), j = Math.floor((2 * pts.length) / 3);
  const ab = sub(pts[i], a), ac = sub(pts[j], a), n0 = cross(ab, ac), nn = dot(n0, n0);
  if (!(nn > 1e-18 * dot(ab, ab) * dot(ac, ac))) return { type: 'curve' };
  const c = add(a, add(mul(cross(n0, ab), dot(ac, ac) / (2 * nn)), mul(cross(ac, n0), dot(ab, ab) / (2 * nn))));
  const n = unit(n0), r = dist(a, c);
  if (pts.every((p) => Math.abs(dot(sub(p, c), n)) <= tol && Math.abs(dist(p, c) - r) <= tol)) return { type: 'circle', circ: { c, n, r } };
  return { type: 'curve' };
}

/** Points and outward normals over a face's whole surface (its trims are not needed to say what the surface is). */
function sampleSurface(M, face) {
  const s = face.surface, W = new M.WasmNurbsSurface(JSON.stringify(s)), out = [];
  const range = (knots, degree) => [knots[degree], knots[knots.length - degree - 1]];
  const [u0, u1] = range(s.knots_u, s.degree_u), [v0, v1] = range(s.knots_v, s.degree_v), flip = face.same_sense ? 1 : -1;
  try {
    for (const fu of [0.07, 0.23, 0.41, 0.58, 0.79, 0.93]) for (const fv of [0.11, 0.37, 0.63, 0.89]) {
      const uv = [u0 + (u1 - u0) * fu, v0 + (v1 - v0) * fv];
      try {
        const p = Array.from(W.evaluate_many(uv)), n = unit(Array.from(W.normals_many(uv)));
        if (n) out.push({ p, n: mul(n, flip) });
      } catch (e) { if (typeof e !== 'string') throw e; }   // a pole has no normal
    }
  } finally { W.free(); }
  return out;
}

export function analyse(M, solid, nameOf, { seen = new Map(), devOnly = false } = {}) {
  const list = solid.shells.flatMap((s) => s.faces);
  const vertex = new Map(solid.vertices.map((v) => [v.id, vec(v.point)]));
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const grow = (p) => { for (let k = 0; k < 3; k++) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k]; } };
  vertex.forEach(grow);
  const known = list.map((f) => {
    const key = (f.same_sense ? '+' : '-') + JSON.stringify(f.surface);
    let k = seen.get(key);
    if (!k) { const samples = sampleSurface(M, f); k = { samples, rec: recognize(samples), far: new Map() }; if (seen.size > 5000) seen.clear(); seen.set(key, k); }
    return k;
  });
  const samples = known.map((k) => k.samples);
  samples.forEach((S) => S.forEach((s) => grow(s.p)));
  const size = list.length ? dist(lo, hi) : 0;

  // one tessellation: a point inside each face
  const inside = new Array(list.length).fill(null);
  if (list.length && !devOnly) {
    const W = new M.WasmBrepSolid(JSON.stringify(solid));
    try {
      const m = W.tessellate_watertight_buffers(Math.max(size / 400, 1e-6)), P = m.take_positions(), I = m.take_indices(), F = m.take_face_ids(), best = new Array(list.length).fill(-1);
      m.free();
      const at = (i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
      for (let t = 0; t < F.length; t++) {
        const a = at(I[3 * t]), b = at(I[3 * t + 1]), c = at(I[3 * t + 2]), area = len(cross(sub(b, a), sub(c, a)));
        if (area > best[F[t]]) { best[F[t]] = area; inside[F[t]] = mul(add(add(a, b), c), 1 / 3); }
      }
    } finally { W.free(); }
  }

  const recs = known.map((k) => k.rec);
  const project = (surface, q) => JSON.parse(M.project_surface_json(JSON.stringify({ surface, point: { x: q[0], y: q[1], z: q[2] } })));
  const faces = devOnly ? [] : list.map((f, i) => {
    const r = recs[i];
    let at = inside[i] || (samples[i][0] && samples[i][0].p) || [0, 0, 0];
    if (r.type !== 'plane') at = vec(project(f.surface, at).point);
    const metrics = JSON.parse(M.face_metrics_json(JSON.stringify(f)));
    const row = { name: nameOf(f, i), base: '', type: r.type, area: Math.abs(metrics.area), at, index: i, id: f.id, edges: [] };
    for (const k of ['n', 'o', 'axis', 'r', 'k', 'c', 'R']) if (r[k] !== undefined) row[k] = r[k];
    row.base = row.name;
    return row;
  });
  // a row name is unique: pieces of one face read name, name#1, … in order of position
  const groups = new Map();
  faces.forEach((f) => { if (!groups.has(f.base)) groups.set(f.base, []); groups.get(f.base).push(f); });
  for (const [base, g] of groups) g.slice().sort((p, q) => cmp(p.at, q.at) || p.index - q.index).forEach((f, k) => { f.name = k ? base + '#' + k : base; });

  const usedBy = new Map();
  list.forEach((f, i) => f.loops.forEach((l) => l.coedges.forEach((c) => { if (!usedBy.has(c.edge_id)) usedBy.set(c.edge_id, new Set()); usedBy.get(c.edge_id).add(i); })));
  let dev = 0;
  const edges = [], byPair = new Map();
  solid.edges.forEach((e, index) => {
    const used = usedBy.get(e.id);
    if (!used || e.degenerate) return;
    const pts = Array.from({ length: 13 }, (_, k) => curveAt(e.curve, e.t0 + ((e.t1 - e.t0) * k) / 12));
    const curve = JSON.stringify([e.curve, e.t0, e.t1]);
    for (const i of used) {
      let far = known[i].far.get(curve);
      if (far === undefined) {
        far = 0;
        for (const k of [1, 4, 6, 8, 11]) far = Math.max(far, recs[i].type === 'other' ? project(list[i].surface, pts[k]).distance : recs[i].distance(pts[k]));
        known[i].far.set(curve, far);
      }
      if (far > dev) dev = far;
    }
    if (devOnly || used.size < 2) return;                                  // a seam: one face on both sides
    const pair = [...used].map((i) => faces[i].name).sort();
    const row = { faces: pair, key: pair.join('|'), at: pts[6], a: vertex.get(e.start_vertex_id), b: vertex.get(e.end_vertex_id), len: curveLength(e.curve, e.t0, e.t1), ...edgeKind(pts, 1e-7 * Math.max(1, size)), index, id: e.id };
    for (const i of used) faces[i].edges.push(e.id);
    if (!byPair.has(row.key)) byPair.set(row.key, []);
    byPair.get(row.key).push(row); edges.push(row);
  });
  for (const [pair, g] of byPair) if (g.length > 1) g.slice().sort((p, q) => cmp(p.at, q.at) || p.index - q.index).forEach((row, k) => { row.key = pair + '#' + k; });
  return { faces, edges, dev, size };
}
