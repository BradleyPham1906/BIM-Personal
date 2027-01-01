/* SPDX-License-Identifier: Apache-2.0 */
/**
 * surfmesh.js - the add-on's own surface mesher (lane MESH). DOM-free, no imports (a package's files are blob: URLs, so a module here cannot import a sibling;
 * the shell builder is handed in). Units: whatever the part is in (the host gives millimeters).
 *
 * Why: a molding study is a thin-wall shell problem. The shell builder (geometry.js buildShell) reads only the part's BOUNDARY triangles (it measures the wall
 * thickness by the inscribed ball between surface patches), so a volume mesh of tetrahedra through every boss and block is wasted work, and its element count
 * is the wrong thing to cap. This module takes the part's watertight display surface, refines it to an edge length h (longest-edge bisection, conforming, no
 * volume fill), and caps what the engine really pays for: the number of surface triangles.
 *
 *   meshSurface({ positions, indices }, { h, maxTris, geometry, scale }) -> { nodes, tris, info }
 *     h          typed edge length (mm) or null for automatic (from the thinnest wall, see below)
 *     geometry   the shell builder module (buildShell) used to measure the wall for the automatic size and to check the result
 *     scale      multiplier from the surface's units to meters for buildShell (1e-3)
 *   info = { h, tris, nodes, wall (thinnest wall, mm), mode: 'manual'|'auto', why, retried, regions, volume }
 *   Failures throw an Error with .code: 'open' (surface not watertight: the caller falls back to its volume mesher), 'too_big' (.vars = { tris, cap, h }, h the size
 *   that fits), 'no_part'.
 *
 * Automatic size: a first coarse surface gives the wall thickness (the 10th percentile by area of the shell's thickness, so one thin rib does not decide alone
 * and a tiny feature cannot); the edge length is 2 x that wall (about 4 triangles across a rib height of 4 walls), never finer than the budget allows and never
 * coarser than a tenth of the part. Quality gate: if the shell then falls into more than one flow region (a curved wall split by coarse triangles), refine once
 * by 0.6 and keep the better one.
 * A later exact-solid (B-rep) path replaces ONLY the function that makes the surface (the host's surface()); the shell builder reads the same { nodes, tris }.
 */

export const MAX_TRIS = 12000;

const len3 = (P, a, b) => Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2]);

/** Weld coincident vertices, drop empty triangles. Returns { P: number[], T: [a,b,c][] } */
export function weld(positions, indices) {
  const nv = positions.length / 3, id = new Int32Array(nv), key = new Map(), P = [];
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < nv; i++) for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], positions[3 * i + d]); hi[d] = Math.max(hi[d], positions[3 * i + d]); }
  const diag = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1, q = 1e-7 * diag;
  for (let i = 0; i < nv; i++) {
    const k = [0, 1, 2].map((d) => Math.round(positions[3 * i + d] / q)).join(',');
    let v = key.get(k);
    if (v === undefined) { v = P.length / 3; key.set(k, v); P.push(positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]); }
    id[i] = v;
  }
  const T = [];
  for (let t = 0; t < indices.length / 3; t++) { const a = id[indices[3 * t]], b = id[indices[3 * t + 1]], c = id[indices[3 * t + 2]]; if (a !== b && b !== c && a !== c) T.push([a, b, c]); }
  return { P, T, diag };
}

/** True when every edge has exactly two triangles (a closed, manifold surface). */
export function watertight(T, nv) {
  const E = new Map();
  for (const t of T) for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], k = a < b ? a * nv + b : b * nv + a; E.set(k, (E.get(k) || 0) + 1); }
  for (const c of E.values()) if (c !== 2) return false;
  return true;
}

/**
 * Conforming longest-edge refinement to a maximum edge length L. Every pass marks the edges longer than L plus the longest edge of each triangle that has a
 * mark; a triangle is then bisected through its longest marked edge until no marked edge is left (so angles stay bounded). Stops with a thrown 'too_big' at
 * more than limit triangles. Returns { P, T } (new arrays).
 */
export function refine(P0, T0, L, limit = Infinity) {
  const P = P0.slice(); let T = T0.map((t) => t.slice());
  for (let pass = 0; pass < 60; pass++) {
    const K = 67108864, mid = new Map(), ek = (a, b) => (a < b ? a * K + b : b * K + a);
    let any = false;
    const mark = (a, b) => { const k = ek(a, b); if (!mid.has(k)) mid.set(k, -1); };
    for (const t of T) for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; if (len3(P, a, b) > L) { mark(a, b); any = true; } }
    if (!any) break;
    for (const t of T) {
      let has = false, bi = 0, bl = -1;
      for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; if (mid.has(ek(a, b))) has = true; const l = len3(P, a, b); if (l > bl) { bl = l; bi = e; } }
      if (has) mark(t[bi], t[(bi + 1) % 3]);
    }
    for (const [k] of mid) {
      const a = Math.floor(k / K), b = k - a * K, m = P.length / 3;
      P.push((P[3 * a] + P[3 * b]) / 2, (P[3 * a + 1] + P[3 * b + 1]) / 2, (P[3 * a + 2] + P[3 * b + 2]) / 2); mid.set(k, m);
    }
    const out = [];
    const split = (a, b, c) => {
      // the longest edge of this triangle that has a midpoint
      let bi = -1, bl = -1;
      const v = [a, b, c];
      for (let e = 0; e < 3; e++) { const x = v[e], y = v[(e + 1) % 3]; if (mid.has(ek(x, y))) { const l = len3(P, x, y); if (l > bl) { bl = l; bi = e; } } }
      if (bi < 0) { out.push([a, b, c]); return; }
      const x = v[bi], y = v[(bi + 1) % 3], z = v[(bi + 2) % 3], m = mid.get(ek(x, y));
      split(x, m, z); split(m, y, z);
    };
    for (const t of T) { split(t[0], t[1], t[2]); if (out.length > limit) { const e = new Error('too_big'); e.code = 'too_big'; e.count = out.length; throw e; } }
    T = out; flips(P, T);
  }
  return { P, T };
}


/**
 * Delaunay edge flips on nearly flat neighborhoods (the two triangles' normals within about 8 degrees of each other, so the shape of the part is kept): a flip
 * is made when the two angles opposite the edge add to more than 180 degrees. This turns the long slivers a display tessellation leaves on a flat face
 * (a fan from a hole to the outline) into compact triangles, so far fewer triangles are needed for one edge length. Changes T in place.
 */
export function flips(P, T, maxPass = 12, cosMin = 0.99) {
  const K = 67108864, ek = (a, b) => (a < b ? a * K + b : b * K + a);
  const nrm = (a, b, c) => { const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2], vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
  const cot = (o, p, q) => { const ux = P[3 * p] - P[3 * o], uy = P[3 * p + 1] - P[3 * o + 1], uz = P[3 * p + 2] - P[3 * o + 2], vx = P[3 * q] - P[3 * o], vy = P[3 * q + 1] - P[3 * o + 1], vz = P[3 * q + 2] - P[3 * o + 2]; const d = ux * vx + uy * vy + uz * vz, cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, cr = Math.hypot(cx, cy, cz); return cr > 0 ? d / cr : 0; };
  let total = 0;
  for (let pass = 0; pass < maxPass; pass++) {
    const E = new Map();
    T.forEach((t, i) => { for (let e = 0; e < 3; e++) { const k = ek(t[e], t[(e + 1) % 3]), r = E.get(k); if (r) r.push(i); else E.set(k, [i]); } });
    const touched = new Uint8Array(T.length); let n = 0;
    for (const [k, r] of E) {
      if (r.length !== 2 || touched[r[0]] || touched[r[1]]) continue;
      const t0 = T[r[0]], t1 = T[r[1]];
      let i0 = 0; for (; i0 < 3; i0++) { const a = t0[i0], b = t0[(i0 + 1) % 3]; if (ek(a, b) === k) break; }
      const a = t0[i0], b = t0[(i0 + 1) % 3], c = t0[(i0 + 2) % 3];
      let d = -1; for (let j = 0; j < 3; j++) if (t1[j] !== a && t1[j] !== b) d = t1[j];
      if (d < 0 || d === c) continue;
      if (E.has(ek(c, d))) continue;                                   // the new edge is already there
      const n0 = nrm(a, b, c), n1 = nrm(b, a, d), l0 = Math.hypot(...n0), l1 = Math.hypot(...n1);
      if (!(l0 > 0 && l1 > 0) || (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]) / (l0 * l1) < cosMin) continue;
      if (!(cot(c, a, b) + cot(d, b, a) < -1e-9)) continue;           // the angles opposite the edge add to more than 180 degrees
      const m0 = nrm(a, d, c), m1 = nrm(d, b, c);                       // the new triangles keep the winding
      const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      if (dot(m0, n0) <= 0 || dot(m1, n0) <= 0) continue;
      T[r[0]] = [a, d, c]; T[r[1]] = [d, b, c];
      touched[r[0]] = touched[r[1]] = 1; n++;
    }
    total += n; if (!n) break;
  }
  return total;
}

// ------------------------------------------------------------------------------------------------ isotropic remeshing with the part's sharp edges kept
const SHARP_COS = 0.866;      // dihedral angle over 30 degrees = a sharp edge (kept as it is, never smoothed or collapsed across)
const triN = (P, t) => { const a = t[0], b = t[1], c = t[2], ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2], vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
const cosOf = (u, v) => { const l = Math.hypot(u[0], u[1], u[2]) * Math.hypot(v[0], v[1], v[2]); return l > 0 ? (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / l : 1; };
const EK = 67108864, ekey = (a, b) => (a < b ? a * EK + b : b * EK + a);

/** vertex -> triangles, edge -> triangles, sharp edges and the sharp-edge count per vertex. */
function topology(P, T) {
  const nv = P.length / 3, vt = Array.from({ length: nv }, () => []), E = new Map();
  T.forEach((t, i) => { if (!t) return; for (let e = 0; e < 3; e++) { vt[t[e]].push(i); const k = ekey(t[e], t[(e + 1) % 3]), r = E.get(k); if (r) r.push(i); else E.set(k, [i]); } });
  const sharp = new Set(), sharpN = new Uint8Array(nv);
  for (const [k, r] of E) if (r.length !== 2 || cosOf(triN(P, T[r[0]]), triN(P, T[r[1]])) < SHARP_COS) { sharp.add(k); sharpN[Math.floor(k / EK)]++; sharpN[k - Math.floor(k / EK) * EK]++; }
  return { vt, E, sharp, sharpN };
}

/** One pass of edge collapses (edges under lo), independent of each other (a changed neighborhood is locked for the rest of the pass). Returns the number made. */
function collapsePass(P, T, lo, hi) {
  const { vt, E, sharp, sharpN } = topology(P, T), nv = P.length / 3, locked = new Uint8Array(nv);
  const edges = [];
  for (const k of E.keys()) { const a = Math.floor(k / EK), b = k - a * EK, l = len3(P, a, b); if (l < lo) edges.push([l, a, b]); }
  edges.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
  const ringOf = (v) => { const s = new Set(); for (const i of vt[v]) { const t = T[i]; if (!t) continue; for (const w of t) if (w !== v) s.add(w); } return s; };
  let n = 0;
  const tryCollapse = (a, b) => {                        // remove a, keep b
    if (locked[a] || locked[b]) return false;
    const isSharpEdge = sharp.has(ekey(a, b));
    if (sharpN[a] > 0) { if (sharpN[a] !== 2 || !isSharpEdge || sharpN[b] === 0) return false; }      // a point on a sharp edge slides only along it, corners stay
    const ra = ringOf(a), rb = ringOf(b), common = []; for (const w of ra) if (rb.has(w) && w !== b) common.push(w);
    const both = E.get(ekey(a, b)); if (!both || both.length !== 2) return false;
    if (common.length !== 2) return false;               // the link condition: a pinched or folded surface is not made
    for (const w of ra) if (w !== b && locked[w]) return false; for (const w of rb) if (w !== a && locked[w]) return false;
    // sharp edge slide: the removed point must lie close to the line through the kept one and its other sharp neighbor
    if (sharpN[a] === 2) {
      let c = -1; for (const w of ra) if (w !== b && sharp.has(ekey(a, w))) c = w;
      if (c < 0) return false;
      const ux = P[3 * c] - P[3 * b], uy = P[3 * c + 1] - P[3 * b + 1], uz = P[3 * c + 2] - P[3 * b + 2], ul = Math.hypot(ux, uy, uz), wx = P[3 * a] - P[3 * b], wy = P[3 * a + 1] - P[3 * b + 1], wz = P[3 * a + 2] - P[3 * b + 2];
      const dev = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / (ul || 1);
      if (dev > 0.04 * hi / 1.33) return false;
    }
    for (const i of vt[a]) {
      const t = T[i]; if (!t || t.includes(b)) continue;
      const nt = t.map((v) => (v === a ? b : v)), n0 = triN(P, t), n1 = triN(P, nt);
      if (!(cosOf(n0, n1) > 0.9) || Math.hypot(n1[0], n1[1], n1[2]) < 1e-9 * hi * hi) return false;
      for (const w of nt) if (w !== b && len3(P, b, w) > hi) return false;
    }
    for (const i of vt[a]) { const t = T[i]; if (!t) continue; if (t.includes(b)) T[i] = null; else for (let e = 0; e < 3; e++) if (t[e] === a) t[e] = b; }
    locked[a] = locked[b] = 1; for (const w of ra) locked[w] = 1; for (const w of rb) locked[w] = 1;
    return true;
  };
  for (const [, a, b] of edges) { if (tryCollapse(a, b) || tryCollapse(b, a)) n++; }
  return n;
}

/** Move smooth-and-flat interior points to the center of their neighbors (stays in the plane); sharp-edge points and curved patches stay. */
function smooth(P, T, rounds = 2) {
  const { vt, sharpN } = topology(P, T), nv = P.length / 3;
  for (let r = 0; r < rounds; r++) {
    const NP = P.slice();
    for (let v = 0; v < nv; v++) {
      if (sharpN[v] || !vt[v].length) continue;
      const tris = vt[v].map((i) => T[i]).filter(Boolean); if (tris.length < 3) continue;
      const n0 = triN(P, tris[0]); if (!tris.every((t) => cosOf(n0, triN(P, t)) > 0.9995)) continue;
      const ring = new Set(); for (const t of tris) for (const w of t) if (w !== v) ring.add(w);
      let x = 0, y = 0, z = 0; for (const w of ring) { x += P[3 * w]; y += P[3 * w + 1]; z += P[3 * w + 2]; }
      const k = ring.size, q = [x / k, y / k, z / k], old = [P[3 * v], P[3 * v + 1], P[3 * v + 2]];
      P[3 * v] = q[0]; P[3 * v + 1] = q[1]; P[3 * v + 2] = q[2];
      const okv = tris.every((t) => cosOf(n0, triN(P, t)) > 0.5);
      P[3 * v] = old[0]; P[3 * v + 1] = old[1]; P[3 * v + 2] = old[2];
      if (okv) { NP[3 * v] = q[0]; NP[3 * v + 1] = q[1]; NP[3 * v + 2] = q[2]; }
    }
    for (let i = 0; i < P.length; i++) P[i] = NP[i];
  }
}

/** Compact the triangle list (drop the removed ones) and the unused vertices. */
function compact(P, T) {
  const used = new Int32Array(P.length / 3).fill(-1), P2 = [], T2 = [];
  for (const t of T) { if (!t) continue; const u = t.map((v) => { if (used[v] < 0) { used[v] = P2.length / 3; P2.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]); } return used[v]; }); if (u[0] !== u[1] && u[1] !== u[2] && u[0] !== u[2]) T2.push(u); }
  return { P: P2, T: T2 };
}

/**
 * Remesh a closed surface to an edge length L: edges between about 0.8 L and 1.33 L, sharp edges (over 30 degrees) and corners kept, flat patches relaxed.
 * Split what is too long, merge what is too short, flip, smooth, a few rounds. Throws 'too_big' when the result would pass limit triangles.
 */
export function remesh(P0, T0, L, limit = Infinity) {
  const hi = 1.33 * L, lo = 0.8 * L;
  let { P, T } = compact(P0.slice(), T0.map((t) => t.slice()));
  flips(P, T);
  for (let round = 0; round < 6; round++) {
    ({ P, T } = refine(P, T, hi, limit * 4));
    let moved = 0;
    for (let k = 0; k < 6; k++) { const n = collapsePass(P, T, lo, hi); moved += n; if (n < 3) break; ({ P, T } = compact(P, T)); }
    ({ P, T } = compact(P, T));
    flips(P, T); smooth(P, T, 2);
    if (round >= 2 && !moved) break;
  }
  ({ P, T } = refine(P, T, hi, limit * 4)); flips(P, T);
  if (T.length > limit) { const e = new Error('too_big'); e.code = 'too_big'; e.count = T.length; throw e; }
  return { P, T };
}

function areaOf(P, T) { let A = 0; for (const t of T) { const a = t[0], b = t[1], c = t[2]; const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2], vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2]; A += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); } return A; }

/** Estimated triangle count of the surface remeshed to L (measured on the sample parts: area / (0.27 L^2), within about 30 %). */
export function estimateTris(P, T, L) { return areaOf(P, T) / (0.27 * L * L); }

function volumeOf(P, T) { let v = 0; for (const t of T) { const a = t[0], b = t[1], c = t[2]; v += (P[3 * a] * (P[3 * b + 1] * P[3 * c + 2] - P[3 * b + 2] * P[3 * c + 1]) - P[3 * a + 1] * (P[3 * b] * P[3 * c + 2] - P[3 * b + 2] * P[3 * c]) + P[3 * a + 2] * (P[3 * b] * P[3 * c + 1] - P[3 * b + 1] * P[3 * c])) / 6; } return Math.abs(v); }

const round3 = (x) => +x.toPrecision(3);
const flat = (P, T) => ({ nodes: Float64Array.from(P), tris: Uint32Array.from(T.flat()) });

/** The size (mm) at which the surface is expected to fill 85 % of the triangle budget. */
export function sizeForBudget(P, T, cap) { return Math.sqrt(areaOf(P, T) / (0.27 * 0.85 * cap)); }

function tooBig(P, T, L, cap, count) {
  const e = new Error('too_big'); e.code = 'too_big'; e.vars = { tris: count !== undefined ? Math.round(count) : Math.round(estimateTris(P, T, L)), cap, h: round3(sizeForBudget(P, T, cap)), typed: round3(L) }; return e;
}

/** Shell stats at an edge length: { P, T, shell, regions, wall }. wall = 10th percentile (by area) of the thickness, in the surface's units. */
function trial(P0, T0, L, cap, geometry, scale) {
  let r;
  try { r = remesh(P0, T0, L, cap); } catch (e) { if (e.code === 'too_big') throw tooBig(P0, T0, L, cap, e.count); throw e; }
  const { P, T } = r, out = { P, T, shell: null, regions: null, wall: null, error: null };
  if (!geometry || typeof geometry.buildShell !== 'function') return out;
  try {
    const { shell, report } = geometry.buildShell(flat(P, T), { scale });
    out.shell = shell; out.regions = new Set(shell.regionOf).size;
    const th = Array.from(shell.thickness), w = Array.from(shell.area), ix = th.map((_, i) => i).sort((a, b) => th[a] - th[b]);
    let tot = 0; for (const x of w) tot += x; let acc = 0; out.wall = th[ix[ix.length - 1]];
    for (const i of ix) { acc += w[i]; if (acc >= 0.1 * tot) { out.wall = th[i]; break; } }
    out.wall = out.wall / scale;       // back to the surface's units (mm)
    out.report = report;
  } catch (e) { out.error = e; }
  return out;
}

export function meshSurface(src, opts = {}) {
  const cap = opts.maxTris || MAX_TRIS, scale = opts.scale || 1e-3, geometry = opts.geometry || null;
  if (!src || !src.positions || !src.indices || !src.indices.length) { const e = new Error('no_part'); e.code = 'no_part'; throw e; }
  const { P, T, diag } = weld(src.positions, src.indices);
  if (!T.length || !watertight(T, P.length / 3)) { const e = new Error('open'); e.code = 'open'; throw e; }
  const volume = volumeOf(P, T), area = areaOf(P, T);
  const done = (tr, h, mode, why, retried) => {
    const f = flat(tr.P, tr.T);
    return { nodes: f.nodes, tris: f.tris, info: { h: round3(h), tris: tr.T.length, nodes: tr.P.length / 3, wall: tr.wall ? round3(tr.wall) : null, mode, why, retried, regions: tr.regions, cap, volume } };
  };
  if (opts.h) {                                        // typed by the person: used as typed (the budget applies; so does the one-time quality gate)
    let L = opts.h, tr = trial(P, T, L, cap, geometry, scale), retried = false;
    if (geometry && (tr.error || (tr.regions || 1) > 1)) {
      try { const t2 = trial(P, T, L * 0.6, cap, geometry, scale); retried = true; if (!t2.error && (tr.error || (t2.regions || 1) < (tr.regions || 1))) { tr = t2; L = L * 0.6; } } catch (e) { if (e.code !== 'too_big') throw e; }
    }
    return done(tr, L, 'manual', 'typed', L !== opts.h);
  }
  // automatic. Pass 1: a coarse look at the wall (about a thirtieth of the part, but within the budget).
  const L0 = Math.max(diag / 30, sizeForBudget(P, T, Math.min(cap, 3000)));
  let t1;
  try { t1 = trial(P, T, L0, cap, geometry, scale); } catch (e) { if (e.code === 'too_big') throw e; throw e; }
  if (!t1.wall) return done(t1, L0, 'auto', 'coarse', false);
  // size from the wall: 2 walls (about 4 triangles over a 4-wall rib), within the budget, never coarser than a tenth of the part
  const fit = sizeForBudget(P, T, cap), want = Math.min(2 * t1.wall, diag / 10);
  let L = want, why = 'wall';
  if (want < fit) { L = fit; why = 'budget'; }
  if (L > 3 * t1.wall && want < fit) { throw tooBig(P, T, 3 * t1.wall, cap); }   // the wall needs more triangles than the budget even at 3 walls
  let tr = trial(P, T, L, cap, geometry, scale), retried = false;
  // the wall read on the finer surface is the better one: once more at 2 x that wall when the first size was off by more than a third
  if (tr.wall && Math.abs(2 * tr.wall - L) > L / 5 && why === 'wall') {
    const L2 = Math.max(Math.min(2 * tr.wall, diag / 10), fit);
    if (Math.abs(L2 - L) > L / 8) { try { const t2 = trial(P, T, L2, cap, geometry, scale); if (!t2.error) { tr = t2; L = L2; } } catch (e) { if (e.code !== 'too_big') throw e; } }
  }
  if (geometry && (tr.error || (tr.regions || 1) > 1)) {
    const L2 = Math.max(L * 0.6, fit);
    if (L2 < L * 0.98) {
      try { const t2 = trial(P, T, L2, cap, geometry, scale); retried = true; if (!t2.error && (!tr.error && (t2.regions || 1) <= (tr.regions || 1) || tr.error)) { tr = t2; L = L2; } } catch (e) { if (e.code !== 'too_big') throw e; }
    }
  }
  if (tr.error && !tr.shell) { /* the shell builder said no: hand it over anyway, the panel shows the reason */ }
  return done(tr, L, 'auto', why, retried);
}
