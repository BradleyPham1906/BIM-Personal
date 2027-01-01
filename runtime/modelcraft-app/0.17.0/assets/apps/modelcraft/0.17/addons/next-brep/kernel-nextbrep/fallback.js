/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file: cc-kernel-nextbrep is a library; its errors are codes (krn.err.*), the host words them. */
/**
 * fallback.js — cc-kernel-nextbrep: the `nextbrep` engine as the SECOND engine behind another exact engine of the kernel contract
 * (docs/apps/kernel.md). LAB ONLY, part of the `next-brep` add-on; no app and no core library imports it. The first engine (in
 * the apps: `smlib`) is always asked first and what it builds is returned untouched. Only when it REFUSES a sweep of a solid
 * (krn.err.failed, krn.err.unsupported, krn.err.not_exact; never bad arguments, a crash or a stale handle) is the sweep asked of
 * next.BREP — through its public API alone — and its answer is handed back to the first engine as a solid of that engine. The
 * returned solid is checked INDEPENDENTLY of next.BREP before it is accepted, and one that fails a check is refused (cause
 * `fallback_unverified`): nothing unverified is ever handed out.
 *
 *   createFallback({ primary, secondary, courier, nurbs, agree? }) → F
 *     primary    the first engine (holds the solids before and after)       secondary  the `nextbrep` engine (ready)
 *     courier    the `nurbs` engine (lib/kernel engine-nurbs.js): it reads next.BREP's STEP and writes 'krn.nurbs', the exact
 *                form the first engine takes. nurbs: the cc-nurbs namespace the courier wraps (face names carried by place).
 *     F.feature(name, solid, args, opts) → the first engine's Result; for 'sweepSolid' after a refusal the fallback's Result:
 *       { …the first engine's import Result (solid, method, why, volume, area, faces …), builtBy: 'nextbrep', fallback: {
 *           from, refused: { code, cause }, op, tool: 'polyhedron' | 'revolved', methodThere,
 *           verified: { volume: rel, area: rel, centroid: rel, closed, mesh: rel, swept: { inside, cover, undecided, h, times } },
 *           lost: { faceNames, analyticFaces, splineFaces, fittedEdges, trimTol, method } } }
 *       A Result of the first engine carries builtBy = its id. A call the fallback cannot take (the tool is not a convex
 *       polyhedron or a whole solid of revolution, the motion is not one it has) throws the FIRST engine's own refusal, with
 *       vars.fallback = why the second engine was not asked or what it answered.
 *     F.second(solid, args, opts, first error) → the same Result, for a host whose first engine STOPPED on the sweep (a crash is
 *       never taken as a refusal by F.feature: the engine's solids are gone); the host loads the engine again, brings the tool
 *       in again and asks here.
 *     F.handOver(solid of next.BREP, { expect?, name? }) → { solid, result, lost, verified }   (the same hand-over and the same
 *       closed / measure checks for any solid next.BREP holds; no swept-set check)
 *
 *   The checks (all must hold):
 *     closed      the first engine's own tessellation of the handed-over solid (chord: a thousandth of its size) is a closed
 *                 mesh whose volume is within MESH_AGREE of that engine's measure
 *     measures    volume, area and centroid as measured by the first engine on the solid it now holds agree with next.BREP's
 *                 own measure of the solid it built, within AGREE (relative; the centroid against the solid's size)
 *     swept set   (sweeps) sweptCheck below: points inside the tool, carried through the motion, lie inside the result; points
 *                 inside the result are covered by the tool at some moment of the motion. Both are read off the FIRST engine's
 *                 triangles of the tool and of the result and our own evaluation of the motion: next.BREP takes no part.
 *
 *   toolOf(faces, edges) → next.BREP's description of a tool from the contract's face and edge rows (throws ToolRefused(why))
 *   motionOf(motion) → { op, motion, pose(t) → 16 numbers row by row, turn (radians in all) } | null
 *   sweptCheck(tool mesh, result mesh, pose, opts) → { ok, why?, inside, cover, undecided, h, times }
 */
import { sub, add, mul, dot, cross, len, unit } from './curves.js';

/** How near the two engines' measures must come (relative). */
export const AGREE = 1e-6;
/** How near the first engine's closed mesh must come to its measure (relative volume; the gate's display line). */
export const MESH_AGREE = 2e-2;

export class KernelError extends Error {
  constructor(code, vars = {}) { super(code); this.name = 'KernelError'; this.code = code; this.vars = vars; }
}
export class ToolRefused extends Error {
  constructor(why) { super(why); this.name = 'ToolRefused'; this.why = why; }
}
const no = (why) => { throw new ToolRefused(why); };
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const isVec = (p) => Array.isArray(p) && p.length === 3 && p.every(isNum);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
/** Is this a refusal of the engine (and not bad arguments, a crash, a stale handle or a bug)? */
export const isRefusal = (e) => !!e && typeof e.code === 'string' && ['krn.err.failed', 'krn.err.unsupported', 'krn.err.not_exact'].includes(e.code) && !(e.vars && e.vars.cause === 'engine_crash');

// ------------------------------------------------------------------------------------------------ the tool
function sizeOf(points) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of points) for (let k = 0; k < 3; k++) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k]; }
  return Math.max(len(sub(hi, lo)), 1e-12);
}

/** A flat-faced solid as next.BREP's convex polyhedron: corners, and each face as one loop of corner numbers. */
function polyhedronOf(faces, edges) {
  if (!edges.every((e) => e.type === 'line' && e.faces.length === 2 && e.faces[0] !== e.faces[1])) no('tool_edges');
  const size = sizeOf(edges.flatMap((e) => [e.a, e.b])), eps = 1e-9 * size, vertices = [];
  const vid = (p) => { let i = vertices.findIndex((q) => len(sub(p, q)) <= eps); if (i < 0) { i = vertices.length; vertices.push(p.slice()); } return i; };
  const ends = edges.map((e) => [vid(e.a), vid(e.b)]);
  const loops = [];
  for (const f of faces) {
    const mine = ends.filter((_, i) => edges[i].faces.includes(f.name));
    if (mine.length < 3) no('tool_face');
    // one closed loop through every edge of the face
    const loop = [mine[0][0], mine[0][1]], left = mine.slice(1);
    while (left.length) {
      const last = loop[loop.length - 1], k = left.findIndex(([a, b]) => a === last || b === last);
      if (k < 0) no('tool_face_holes');
      const [a, b] = left.splice(k, 1)[0], next = a === last ? b : a;
      if (left.length) { if (loop.includes(next)) no('tool_face_holes'); loop.push(next); } else if (next !== loop[0]) no('tool_face_holes');
    }
    loops.push(loop);
    // convex: no corner beyond the plane of a face
    for (const v of vertices) if (dot(sub(v, f.o), f.n) > 1e-7 * size) no('tool_concave');
  }
  return { kind: 'polyhedron', vertices, faces: loops };
}

/** A whole solid of revolution as next.BREP's meridian: lines and arcs round the region in the half-plane (distance from the
 *  axis, height along it), counter-clockwise. */
function revolvedOf(faces, edges) {
  if (!edges.every((e) => e.type === 'circle' && e.circ)) no('tool_edges');
  // the axis: a face that has one; a ball cut by planes: the planes' normal through its centre; a ball alone: any line through it
  const withAxis = faces.find((f) => f.axis && ['cylinder', 'cone', 'torus'].includes(f.type)), ball = faces.find((f) => f.type === 'sphere'), flat = faces.find((f) => f.type === 'plane');
  let O, d;
  if (withAxis) { O = withAxis.axis.o; d = unit(withAxis.axis.d); }
  else if (ball) { O = ball.c; d = flat ? unit(flat.n) : edges.length ? unit(edges[0].circ.n) : [0, 0, 1]; }
  else no('tool_axis');
  const all = [O, ...edges.map((e) => e.circ.c), ...faces.map((f) => f.at)], size = Math.max(sizeOf(all), ...faces.map((f) => f.r || 0), ...edges.map((e) => e.circ.r)), eps = 1e-8 * size;
  const z = (p) => dot(sub(p, O), d), rho = (p) => len(sub(sub(p, O), mul(d, z(p)))), along = (v) => len(cross(unit(v), d)) <= 1e-9;
  const onAxis = (p) => rho(p) <= eps;
  const nodes = [];
  const node = (r, h) => { let i = nodes.findIndex((q) => Math.hypot(q[0] - r, q[1] - h) <= eps); if (i < 0) { i = nodes.length; nodes.push([r, h]); } return i; };
  const ring = edges.map((e) => { if (!along(e.circ.n) || !onAxis(e.circ.c)) no('tool_axis'); return node(e.circ.r, z(e.circ.c)); });
  const pieces = [];   // { a, b (node numbers), piece(from a to b), back(from b to a) }
  const line = (a, b) => pieces.push({ a, b, go: () => ({ kind: 'line', from: nodes[a], to: nodes[b] }), back: () => ({ kind: 'line', from: nodes[b], to: nodes[a] }) });
  const arc = (a, b, centre, radius, t0, t1) => pieces.push({ a, b, go: () => ({ kind: 'arc', centre, radius, start: t0, end: t1 }), back: () => ({ kind: 'arc', centre, radius, start: t1, end: t0 }) });
  for (const f of faces) {
    const own = [...new Set(ring.filter((_, i) => edges[i].faces.includes(f.name)))], at = [rho(f.at), z(f.at)];
    if (f.type === 'plane') {
      if (!along(f.n)) no('tool_axis');
      const h = z(f.o);
      if (own.length === 1) line(node(0, h), own[0]); else if (own.length === 2) line(own[0], own[1]); else no('tool_face');
    } else if (f.type === 'cylinder') {
      if (!along(f.axis.d) || !onAxis(f.axis.o) || own.length !== 2) no('tool_face');
      line(own[0], own[1]);
    } else if (f.type === 'cone') {
      if (!along(f.axis.d) || !onAxis(f.axis.o)) no('tool_axis');
      if (own.length === 1) line(node(0, z(f.axis.o)), own[0]); else if (own.length === 2) line(own[0], own[1]); else no('tool_face');
    } else if (f.type === 'sphere') {
      if (!onAxis(f.c)) no('tool_axis');
      const c = [0, z(f.c)], ang = (q) => Math.atan2(q[1] - c[1], q[0]), ta = ang(at), H = Math.PI / 2;
      const south = () => node(0, c[1] - f.r), north = () => node(0, c[1] + f.r);
      if (own.length === 0) arc(south(), north(), c, f.r, -H, H);
      else if (own.length === 1) { const t = ang(nodes[own[0]]); if (ta > t) arc(own[0], north(), c, f.r, t, H); else arc(south(), own[0], c, f.r, -H, t); }
      else if (own.length === 2) { const [p, q] = ang(nodes[own[0]]) < ang(nodes[own[1]]) ? own : [own[1], own[0]]; arc(p, q, c, f.r, ang(nodes[p]), ang(nodes[q])); }
      else no('tool_face');
    } else if (f.type === 'torus') {
      if (!along(f.axis.d) || !onAxis(f.axis.o)) no('tool_axis');
      const c = [f.R, z(f.axis.o)], T = 2 * Math.PI, ang = (q) => Math.atan2(q[1] - c[1], q[0] - c[0]);
      if (own.length === 0) { const s = node(c[0] + f.r, c[1]); arc(s, s, c, f.r, 0, T); }
      else if (own.length === 2) {
        // of the two arcs between the circles, the one the face's own point lies on
        const t0 = ang(nodes[own[0]]), up = (t) => { let x = t - t0; while (x < 0) x += T; while (x >= T) x -= T; return x; }, t1 = up(ang(nodes[own[1]])), ta = up(ang(at));
        if (ta < t1) arc(own[0], own[1], c, f.r, t0, t0 + t1); else arc(own[1], own[0], c, f.r, t0 + t1, t0 + T);
      } else no('tool_face');
    } else no('tool_surface');
  }
  // the region's boundary runs along the axis between its points there, in pairs from the lowest up
  const axisNodes = nodes.map((q, i) => i).filter((i) => nodes[i][0] <= eps).sort((p, q) => nodes[p][1] - nodes[q][1]);
  if (axisNodes.length % 2) no('tool_meridian');
  for (let i = 0; i < axisNodes.length; i += 2) line(axisNodes[i], axisNodes[i + 1]);
  // one closed loop through every piece
  const loop = [], left = pieces.slice();
  let first = left.shift(), at = first.b;
  loop.push(first.go());
  const start = first.a;
  while (at !== start) {
    const k = left.findIndex((p) => p.a === at || p.b === at);
    if (k < 0) no('tool_meridian');
    const p = left.splice(k, 1)[0];
    if (p.a === at) { loop.push(p.go()); at = p.b; } else { loop.push(p.back()); at = p.a; }
  }
  if (left.length) no('tool_meridian_loops');
  // counter-clockwise: the sign of the area of the loop, its arcs taken in small steps
  const pts = loop.flatMap((p) => (p.kind === 'line' ? [p.from] : [...Array(32).keys()].map((i) => { const t = p.start + (p.end - p.start) * i / 32; return [p.centre[0] + p.radius * Math.cos(t), p.centre[1] + p.radius * Math.sin(t)]; })));
  let area = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }
  if (!(Math.abs(area) > 1e-12 * size * size)) no('tool_meridian');
  const meridian = area > 0 ? loop : loop.reverse().map((p) => (p.kind === 'line' ? { kind: 'line', from: p.to, to: p.from } : { ...p, start: p.end, end: p.start }));
  const radial = unit(Math.abs(d[0]) < 0.9 ? cross(d, [1, 0, 0]) : cross(d, [0, 1, 0]));
  return { kind: 'revolved', axis_origin: O.slice(), axis_direction: d, radial, meridian };
}

/** The tool as next.BREP's public sweeps take one, read from the contract's face and edge rows of the solid. */
export function toolOf(faces, edges) {
  if (!Array.isArray(faces) || !faces.length || !Array.isArray(edges)) no('tool_rows');
  if (faces.every((f) => f.type === 'plane')) return polyhedronOf(faces, edges);
  if (faces.every((f) => ['plane', 'cylinder', 'cone', 'sphere', 'torus'].includes(f.type))) return revolvedOf(faces, edges);
  return no('tool_surface');
}

// ------------------------------------------------------------------------------------------------ the motion
const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** Row-major 4 × 4: a turn of `angle` about the line through `o` along the unit vector `u`, then `advance` along it. */
function screwMatrix(o, u, angle, advance) {
  const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c, [x, y, z] = u;
  const R = [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
  const p = [0, 1, 2].map((i) => o[i] - (R[i][0] * o[0] + R[i][1] * o[1] + R[i][2] * o[2]) + advance * u[i]);
  return [...R[0], p[0], ...R[1], p[1], ...R[2], p[2], 0, 0, 0, 1];
}
const mat = (a, b) => { const m = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) m[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + a[i * 4 + 3] * b[12 + j]; return m; };
export const moved = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
/** A rigid motion undone: p ↦ Rᵀ (p − t). */
const movedBack = (m, p) => { const q = [p[0] - m[3], p[1] - m[7], p[2] - m[11]]; return [m[0] * q[0] + m[4] * q[1] + m[8] * q[2], m[1] * q[0] + m[5] * q[1] + m[9] * q[2], m[2] * q[0] + m[6] * q[1] + m[10] * q[2]]; };

/** The contract's motion of 'sweepSolid' as next.BREP's own, with our evaluation of it for the check; null = one it has not. */
export function motionOf(m) {
  if (!m || typeof m !== 'object') return null;
  const step = (o, u, turn, advance) => ({ axis_origin: o.slice(), axis_direction: u, turn, advance });
  const one = (o, u, turn, advance) => ({ op: 'sweep_solid', motion: { steps: [step(o, u, turn, advance)], from: 0, to: 1 }, pose: (t) => screwMatrix(o, u, turn * t, advance * t), turn: Math.abs(turn) });
  if (m.kind === 'translate') return isVec(m.vector) && len(m.vector) > 0 ? one([0, 0, 0], unit(m.vector), 0, len(m.vector)) : null;
  if (m.kind === 'rotate') return isVec(m.base) && isVec(m.axis) && len(m.axis) > 0 && isNum(m.angle) && m.angle !== 0 ? one(m.base, unit(m.axis), m.angle, 0) : null;
  if (m.kind === 'screw') {
    if (!(isVec(m.base) && isVec(m.axis) && len(m.axis) > 0 && isNum(m.pitch) && m.pitch >= 0 && isNum(m.turns) && m.turns !== 0)) return null;
    // as the contract says it: the advance runs along the axis as turns > 0 whichever the hand
    return one(m.base, unit(m.axis), m.turns * 2 * Math.PI * (m.leftHanded ? -1 : 1), m.pitch * m.turns);
  }
  if (m.kind === 'general' && Array.isArray(m.steps)) {
    // a turn whose angle is a0 + a1·t (a third, quadratic number must be nothing): next.BREP's steps are rate·τ, so every step's
    // a0 : a1 must be the same number, the moment τ the motion starts at
    const lin = (s) => s && s.turn && isVec(s.turn.base) && isVec(s.turn.axis) && len(s.turn.axis) > 0 && Array.isArray(s.turn.angle) && (s.turn.angle.length === 2 || s.turn.angle.length === 3) && s.turn.angle.every(isNum)
      && !s.turn.angle[2] && s.turn.angle[1] !== 0;
    if (!(m.steps.length === 1 || m.steps.length === 2) || !m.steps.every(lin)) return null;
    const st = m.steps.map((s) => ({ o: s.turn.base, u: unit(s.turn.axis), a0: s.turn.angle[0], w: s.turn.angle[1] }));
    const from = st[0].a0 / st[0].w;
    if (st.some((x) => Math.abs(x.a0 - x.w * from) > 1e-12 * Math.max(1, Math.abs(x.a0)))) return null;
    if (st.length === 1) {
      const [a] = st;
      return { op: 'sweep_solid', motion: { steps: [step(a.o, a.u, a.w, 0)], from, to: from + 1 }, pose: (t) => screwMatrix(a.o, a.u, a.a0 + a.w * t, 0), turn: Math.abs(a.w) };
    }
    // two turns, the first applied to the tool first; both axes stay where they are
    const [a, b] = st;
    return { op: 'sweep_solid_tumbled', motion: { axes: [[a.o.slice(), a.u], [b.o.slice(), b.u]], rates: [a.w, b.w], from, to: from + 1 },
      pose: (t) => mat(screwMatrix(b.o, b.u, b.a0 + b.w * t, 0), screwMatrix(a.o, a.u, a.a0 + a.w * t, 0)), turn: Math.abs(a.w) + Math.abs(b.w) };
  }
  return null;
}

// ------------------------------------------------------------------------------------------------ the swept-set check
/** A closed mesh ready for inside tests: its triangles, their outward normals and centres, a ball that holds it. */
function prepared({ positions: P, indices: I }) {
  const n = I.length / 3, tri = new Float64Array(n * 9), nor = new Float64Array(n * 3), mid = new Float64Array(n * 3);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  let volume = 0;
  for (let t = 0; t < n; t++) {
    for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) { const v = P[I[t * 3 + k] * 3 + c]; tri[t * 9 + k * 3 + c] = v; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
    const a = [tri[t * 9], tri[t * 9 + 1], tri[t * 9 + 2]], b = [tri[t * 9 + 3], tri[t * 9 + 4], tri[t * 9 + 5]], c = [tri[t * 9 + 6], tri[t * 9 + 7], tri[t * 9 + 8]];
    const w = cross(sub(b, a), sub(c, a)), l = len(w);
    volume += dot(a, cross(b, c)) / 6;
    for (let k = 0; k < 3; k++) { nor[t * 3 + k] = l > 0 ? w[k] / l : 0; mid[t * 3 + k] = (a[k] + b[k] + c[k]) / 3; }
  }
  const centre = mul(add(lo, hi), 0.5), radius = len(sub(hi, lo)) / 2;
  // the mesh may be wound inside out as a whole: outward is then the other way
  return { n, tri, nor, mid, centre, radius, size: 2 * radius, sign: volume < 0 ? -1 : 1 };
}
const RAYS = [unit([0.5381, 0.6412, 0.5469]), unit([-0.3319, 0.7718, -0.5423]), unit([0.7071, -0.2113, -0.6748])];
/** Crossings of the ray from p along d with the mesh's triangles: odd = inside. */
function crossings(m, p, d) {
  const T = m.tri;
  let hits = 0;
  for (let t = 0, o = 0; t < m.n; t++, o += 9) {
    const e1x = T[o + 3] - T[o], e1y = T[o + 4] - T[o + 1], e1z = T[o + 5] - T[o + 2], e2x = T[o + 6] - T[o], e2y = T[o + 7] - T[o + 1], e2z = T[o + 8] - T[o + 2];
    const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
    if (det > -1e-300 && det < 1e-300) continue;
    const inv = 1 / det, tx = p[0] - T[o], ty = p[1] - T[o + 1], tz = p[2] - T[o + 2], u = (tx * px + ty * py + tz * pz) * inv;
    if (u < 0 || u > 1) continue;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) * inv;
    if (v < 0 || u + v > 1) continue;
    if ((e2x * qx + e2y * qy + e2z * qz) * inv > 0) hits++;
  }
  return hits;
}
/** Inside the closed mesh? Three rays, two must agree (a ray through an edge or a corner counts wrong). */
function inside(m, p) {
  if (len(sub(p, m.centre)) > m.radius) return false;
  const a = crossings(m, p, RAYS[0]) & 1, b = crossings(m, p, RAYS[1]) & 1;
  return a === b ? !!a : !!(crossings(m, p, RAYS[2]) & 1);
}
/** About `count` points a depth `h` under the mesh's surface, spread over it by area (a large flat face gets several), each one
 *  truly inside. */
function under(m, h, count) {
  const T = m.tri, areas = new Float64Array(m.n);
  let total = 0;
  for (let t = 0, o = 0; t < m.n; t++, o += 9) {
    const u = [T[o + 3] - T[o], T[o + 4] - T[o + 1], T[o + 5] - T[o + 2]], v = [T[o + 6] - T[o], T[o + 7] - T[o + 1], T[o + 8] - T[o + 2]];
    areas[t] = len(cross(u, v)) / 2; total += areas[t];
  }
  const out = [];
  if (!(total > 0)) return out;
  let owed = 0, n = 0;
  for (let t = 0, o = 0; t < m.n; t++, o += 9) {
    owed += count * areas[t] / total;
    while (owed >= 1) {
      owed -= 1; n++;
      // a point of the triangle from a fixed low-discrepancy pair (folded into the triangle)
      let a = (n * 0.7548776662466927) % 1, b = (n * 0.5698402909980532) % 1;
      if (a + b > 1) { a = 1 - a; b = 1 - b; }
      const c = 1 - a - b, p = [0, 1, 2].map((k) => c * T[o + k] + a * T[o + 3 + k] + b * T[o + 6 + k] - m.sign * h * m.nor[t * 3 + k]);
      if (inside(m, p)) out.push(p);
    }
  }
  return out;
}

/**
 * Is `result` what `tool` passes through under pose(t), t in [0, 1]? Read off two closed meshes (of ONE engine) and the motion:
 *   inside   every point a depth h inside the tool, at `times` moments of the motion, is inside the result
 *            (a point of the swept set at least h from its boundary; a result that misses part of the sweep fails here)
 *   cover    every point a depth 2h inside the result is inside the tool at some moment
 *            (a result that holds more than the sweep fails here)
 * h is far above the meshes' chord error (opts.tol) and small against the solid. Points no moment of the grid covers are asked
 * again on a grid eight times finer before they count; fewer than 20 points looked at, or more than 1 in 50 left without an
 * answer, is `undecided` and refused like a failure.
 */
export function sweptCheck(toolMesh, resultMesh, pose, opts = {}) {
  const tool = prepared(toolMesh), res = prepared(resultMesh), size = res.size;
  const h = Math.max(10 * (opts.tol || 0), 5e-3 * size), samples = opts.samples || 120;
  const out = { ok: false, inside: 0, cover: 0, undecided: 0, h, times: 0 };
  if (!(tool.n > 3 && res.n > 3)) return { ...out, why: 'no_mesh' };
  // inside: the tool's own points through the motion
  const K = opts.times || 16, pts = under(tool, Math.min(h, 0.2 * tool.size), samples);
  for (let k = 0; k <= K; k++) {
    const M = pose(k / K);
    for (const p of pts) { out.inside++; if (!inside(res, moved(M, p))) return { ...out, why: 'swept_is_outside', at: moved(M, p), t: k / K }; }
  }
  // cover: the result's own points, each at some moment inside the tool. The grid follows how far the tool travels: a step moves
  // no point of the tool further than h
  let travel = 0;
  { const far = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((u) => add(tool.centre, mul(u, tool.radius))); let was = far.map((p) => moved(pose(0), p));
    for (let k = 1; k <= 256; k++) { const M = pose(k / 256), at = far.map((p) => moved(M, p)); travel += Math.max(...at.map((p, i) => len(sub(p, was[i])))); was = at; } }
  const grid = Math.min(4096, Math.max(64, Math.ceil(travel / h)));
  out.times = grid;
  const poses = new Map(), poseAt = (n, k) => { const key = k / n; let M = poses.get(key); if (!M) { M = pose(key); poses.set(key, M); } return M; };
  const covered = (q, n) => {
    // coarse moments first: most points are found within a few
    for (let stepN = Math.min(n, 16); ; stepN = Math.min(n, stepN * 2)) {
      for (let k = 0; k <= stepN; k++) { if (stepN > 16 && k % 2 === 0) continue; if (inside(tool, movedBack(poseAt(stepN, k), q))) return true; }
      if (stepN === n) return false;
    }
  };
  const round = (n) => { let x = 16; while (x < n) x *= 2; return x; };
  for (const q of under(res, 2 * h, samples)) {
    out.cover++;
    if (covered(q, round(grid))) continue;
    if (covered(q, round(grid) * 8)) continue;
    return { ...out, why: 'inside_is_not_swept', at: q };
  }
  if (out.cover < 20 || pts.length < 20) return { ...out, undecided: 1, why: 'undecided' };
  return { ...out, ok: true };
}

// ------------------------------------------------------------------------------------------------ the fallback
const rel = (a, b) => Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), 1e-300);

export function createFallback({ primary: P, secondary: B, courier: C, nurbs: N = null, agree = AGREE } = {}) {
  if (!P || !B || !C || typeof C.importSolid !== 'function') throw new KernelError('krn.err.args', { arg: 'engines' });
  const drop = (E, h) => { if (h) { try { E.dispose(h); } catch { /* gone */ } } };
  const unverified = (check, vars = {}) => new KernelError('krn.err.failed', { cause: 'fallback_unverified', vars: { check, ...vars } });

  /** next.BREP's solid as a solid of the first engine: STEP → the courier → 'krn.nurbs' → the first engine. Face names by place. */
  function cross(nb, name) {
    const data = B.exportSolid(nb, { as: ['step', 'krn.nextbrep'] });
    if (!data.step) throw new KernelError('krn.err.failed', { cause: 'fallback_handover', vars: { at: 'step' } });
    const names = ((data['krn.nextbrep'] || {}).names || []).map((n) => String(n));
    let g = null, h = null, named = false;
    try {
      g = C.importSolid({ format: 'krn-solid', v: 1, engine: data.engine, name: name || data.name || '', step: data.step }, { measure: false });
      h = g.solid;
      // the file keeps the faces in next.BREP's order, so its names go on by place; when the counts differ they are lost
      if (N && typeof C.docOf === 'function' && typeof C.adopt === 'function' && names.length) {
        try {
          const d = C.docOf(g.solid), its = N.solid.facesOf(d.doc, d.id), topo = N.solid.topologyOf(d.doc, d.id);
          if (its.length === names.length && topo) {
            const by = new Map(its.map((it, i) => [it.id, names[i]])), items = d.doc.items.map((it) => (by.has(it.id) ? { ...it, name: by.get(it.id) } : it));
            const mine = items.filter((it) => by.has(it.id));
            const doc = { ...d.doc, items, solids: d.doc.solids.map((b) => (b.id === d.id ? { ...b, brep: { ...N.brep.withSig(topo, mine), ...(b.brep && b.brep.tol ? { tol: b.brep.tol } : {}) } } : b)) };
            const again = C.adopt(doc, d.id);
            drop(C, h); h = again; named = true;
          }
        } catch (e) { if (!e || typeof e.code !== 'string') throw e; /* the names are lost, the solid still crosses */ }
      }
      const exact = C.exportSolid(h, { as: ['krn.nurbs'] });
      if (!exact['krn.nurbs']) throw new KernelError('krn.err.failed', { cause: 'fallback_handover', vars: { at: 'krn.nurbs', why: (exact.notes || {})['krn.nurbs'] || '' } });
      const r = P.importSolid(exact, {});
      return { r, named, courier: { method: g.method, why: g.why || '' } };
    } finally { drop(C, h); if (g && g.solid !== h) drop(C, g.solid); }
  }

  /** The closed and measure checks of a handed-over solid `r.solid` against next.BREP's `nb`. Returns what was measured. */
  function checked(nb, r, tol) {
    const there = B.measure(nb), here = P.measure(r.solid, { verify: true });
    if (!(isNum(there.volume) && isNum(here.volume) && there.volume > 0 && here.volume > 0)) throw unverified('volume', { there: there.volume, here: here.volume });
    const v = { volume: rel(there.volume, here.volume), area: rel(there.area, here.area), centroid: 0, closed: false, mesh: 0 };
    if (!(v.volume <= agree)) throw unverified('volume', { there: there.volume, here: here.volume, rel: v.volume });
    if (!(v.area <= agree)) throw unverified('area', { there: there.area, here: here.area, rel: v.area });
    // the solid's size from a first mesh, then the mesh the checks read: its chord a thousandth of that size
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], Q = P.tessellate(r.solid, tol ? { tol } : {}).mesh.positions;
    for (let i = 0; i < Q.length; i++) { const k = i % 3; if (Q[i] < lo[k]) lo[k] = Q[i]; if (Q[i] > hi[k]) hi[k] = Q[i]; }
    const size = Math.max(len(sub(hi, lo)), 1e-12), chord = size / 1000, t = P.tessellate(r.solid, { tol: chord });
    v.closed = !!t.closed;
    if (!t.closed) throw unverified('closed', {});
    if (isVec(there.centroid) && isVec(here.centroid)) { v.centroid = len(sub(there.centroid, here.centroid)) / size; if (!(v.centroid <= agree)) throw unverified('centroid', { there: there.centroid, here: here.centroid, rel: v.centroid }); }
    v.mesh = rel(t.volume, here.volume);
    if (!(v.mesh <= MESH_AGREE)) throw unverified('mesh', { mesh: t.volume, measure: here.volume, rel: v.mesh });
    return { v, mesh: t.mesh, size, chord };
  }
  const lostOf = (r, named, methodThere) => ({ faceNames: !named, analyticFaces: !!(r.splineFaces || r.freeFacesIn), splineFaces: r.splineFaces || 0, fittedEdges: (r.splineEdgesIn || 0) + (r.fittedOnImport || 0),
    trimTol: r.trimTol || 0, method: methodThere !== r.method ? `${methodThere} -> ${r.method}` : '' });

  function handOver(nb, opts = {}) {
    const { r, named } = cross(nb, opts.name);
    try {
      const c = checked(nb, r, opts.tol), methodThere = B.measure(nb).method;
      return { solid: r.solid, result: r, verified: c.v, lost: lostOf(r, named, methodThere) };
    } catch (e) { drop(P, r.solid); throw e; }
  }

  function sweepSolid(solid, args, opts, first) {
    const t0 = now(), why = (fallback) => { first.vars = { ...(first.vars || {}), fallback }; return first; };
    if (!B.loaded) throw why('not_loaded');
    const m = motionOf(args && args.motion);
    if (!m) throw why('motion');
    let tool;
    try { tool = toolOf(P.faces(solid).faces, P.edges(solid).edges); } catch (e) { if (e instanceof ToolRefused) throw why(e.why); throw e; }
    let made;
    try { made = B.op(m.op, { tool, motion: m.motion, name: typeof args.name === 'string' && args.name ? args.name : 'sweepSolid' }, {}); }
    catch (e) { if (!isRefusal(e)) throw e; throw why({ refused: e.code, cause: (e.vars && (e.vars.cause || e.vars.cap)) || '', message: String((e.vars && e.vars.vars && e.vars.vars.message) || '').slice(0, 200) }); }
    const all = made.results ? made.results.map((x) => x.solid) : [made.solid];
    try {
      if (all.length !== 1) throw why('parts');
      const nb = all[0];
      let got;
      try { got = cross(nb, args.name); } catch (e) { if (!e || typeof e.code !== 'string' || !/^(krn|nurbs)\.err\./.test(e.code) || (e.vars && e.vars.cause === 'engine_crash')) throw e; throw why({ handover: e.code, cause: (e.vars && (e.vars.cause || e.vars.why)) || '' }); }
      const r = got.r;
      try {
        const c = checked(nb, r, opts && opts.tol);
        // the swept set, on the first engine's own triangles of the tool and of the result
        const tm = P.tessellate(solid, { tol: c.chord });
        if (!tm.closed) throw unverified('closed', { tool: false });
        const s = sweptCheck(tm.mesh, c.mesh, m.pose, { tol: c.chord });
        if (!s.ok) throw unverified('swept', { why: s.why, at: s.at, t: s.t, inside: s.inside, cover: s.cover });
        const methodThere = made.method;
        return { ...r, ms: now() - t0, builtBy: B.id, fallback: { from: P.id, refused: { code: first.code, cause: (first.vars && (first.vars.cause || first.vars.cap || first.vars.why)) || '' }, op: m.op, tool: tool.kind, methodThere,
          verified: { ...c.v, swept: { inside: s.inside, cover: s.cover, undecided: s.undecided, h: s.h, times: s.times } }, lost: lostOf(r, got.named, methodThere) } };
      } catch (e) { drop(P, r.solid); throw e; }
    } finally { for (const x of all) drop(B, x); }
  }

  return {
    primary: P, secondary: B,
    feature(name, solid, args = {}, opts = {}) {
      let r;
      try { r = P.feature(name, solid, args, opts); } catch (e) {
        if (name !== 'sweepSolid' || !isRefusal(e)) throw e;
        return sweepSolid(solid, args, opts, e);
      }
      // (a Promise from an engine that answers later is handed on as it is: the fallback is for engines that answer at once)
      return r && typeof r === 'object' && typeof r.then !== 'function' && r.builtBy === undefined ? { ...r, builtBy: P.id } : r;
    },
    /** The second engine's half alone, for a host that has put the first engine back on its feet after it stopped (cause
     *  engine_crash: its solids are gone with it, so `solid` is the tool brought in again): the same build, hand-over and checks. */
    second(solid, args = {}, opts = {}, first) {
      if (!first || typeof first.code !== 'string') throw new KernelError('krn.err.args', { arg: 'first' });
      return sweepSolid(solid, args, opts, first);
    },
    handOver,
  };
}
