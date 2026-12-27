/* SPDX-License-Identifier: Apache-2.0 */
/**
 * geometry.js - the thin-wall Shell of the Injection Molding Simulation add-on (lane E1). DOM-free, own code, SI units (m).
 *
 * Method (matched, dual-domain style, clean-room): the host's tetrahedral mesh gives the part's boundary surface (outward triangles). For every
 * surface triangle a ray is cast inward from its centroid to the opposite wall (see step 1 in buildShell: inscribed-ball thickness); the
 * hit distance is the local wall thickness and the hit triangle is its match. Triangles that find no opposite wall within a limit (end faces, edges)
 * are not flow walls. Smooth surface patches ("facets") are grown over edge-adjacent wall triangles; the patches are paired through their matches and
 * ONE patch of each pair is kept (breadth-first from the largest patch, so a rib keeps one side, consistently). Nodes of the kept patches are moved to
 * the mid-surface by half the local thickness along the averaged inward normal. The result is the Shell of spec section 5:
 *   { nodes, tris, thickness, regionOf, area }  plus  nodeThickness, matchOf (per kept triangle: the matched triangle index in the surface list).
 *
 *   buildShell(mesh, opts) -> { shell, report }    mesh = { nodes, tets10 | tets, [btri6, tris] }  (host: tetfea.js meshJob t10 output)
 *   shellFromSurface(nodes, tris, thickness) -> Shell      (a given mid-surface and a thickness per triangle or one number)
 *   plateShell({L, W, h, nx, ny}), discShell({R, h, nr, nt})   test and primitive shells
 *   qualityReport(shell, opts) -> { stats, warnings, regions }
 *   run(job, onProgress) -> { geometry: { report, shell? }, warnings }    builds the shell when the job holds a mesh and no shell
 * opts: scale (multiplies the mesh coordinates: 1e-3 for millimeters), maxThickness [m] (auto: 3 x the area-weighted median hit distance), featureAngle [deg, 25], midplane [true], thinLimit [0.5e-3], thickLimit [4e-3].
 */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);

function triGeom(X, t) {
  const a = [X[3 * t[0]], X[3 * t[0] + 1], X[3 * t[0] + 2]], b = [X[3 * t[1]], X[3 * t[1] + 1], X[3 * t[1] + 2]], c = [X[3 * t[2]], X[3 * t[2] + 1], X[3 * t[2] + 2]];
  const n = cross(sub(b, a), sub(c, a)), A2 = len(n);
  return { a, b, c, n: A2 > 0 ? [n[0] / A2, n[1] / A2, n[2] / A2] : [0, 0, 0], area: 0.5 * A2 };
}

/** Outward boundary triangles of a tetrahedral mesh (corner nodes only). */
export function boundaryFromTets(X, tets, stride) {
  const faces = new Map();
  const loc = [[1, 2, 3, 0], [0, 3, 2, 1], [0, 1, 3, 2], [0, 2, 1, 3]];     // face (3 nodes) and the opposite local node; wound later
  const nt = tets.length / stride;
  for (let e = 0; e < nt; e++) {
    const v = [tets[stride * e], tets[stride * e + 1], tets[stride * e + 2], tets[stride * e + 3]];
    for (const [i, j, k, o] of loc) {
      const f = [v[i], v[j], v[k]], key = f.slice().sort((p, q) => p - q).join(',');
      const rec = faces.get(key);
      if (rec) rec.count++; else faces.set(key, { f, o: v[o], count: 1 });
    }
  }
  const out = [];
  for (const r of faces.values()) {
    if (r.count !== 1) continue;
    const g = triGeom(X, r.f), opp = [X[3 * r.o], X[3 * r.o + 1], X[3 * r.o + 2]];
    // outward = away from the opposite vertex
    if (dot(g.n, sub(opp, g.a)) > 0) out.push([r.f[0], r.f[2], r.f[1]]); else out.push(r.f);
  }
  return out;
}

// ----------------------------------------------------------------- building a shell from a solid's surface

const edgeKey = (a, b, n) => (a < b ? a * n + b : b * n + a);

/** Weighted median of values v with weights w. */
function wMedian(v, w) {
  const ix = v.map((_, i) => i).sort((a, b) => v[a] - v[b] || a - b); let tot = 0; for (const x of w) tot += x;
  let acc = 0; for (const i of ix) { acc += w[i]; if (acc >= 0.5 * tot) return v[i]; } return v[ix[ix.length - 1]] || 0;
}

export function buildShell(mesh, opts = {}) {
  let X = mesh.nodes;
  if (opts.scale && opts.scale !== 1) X = Float64Array.from(mesh.nodes, (v) => v * opts.scale);      // e.g. 1e-3 for a mesh in millimeters: the Shell is always meters
  let tris;
  if (mesh.tets10 || mesh.tets) tris = boundaryFromTets(X, mesh.tets10 || mesh.tets, mesh.tets10 ? 10 : 4);
  else {
    const src = mesh.btri6 ? Array.from({ length: mesh.btri6.length / 6 }, (_, i) => [mesh.btri6[6 * i], mesh.btri6[6 * i + 1], mesh.btri6[6 * i + 2]])
      : Array.from({ length: mesh.tris.length / 3 }, (_, i) => [mesh.tris[3 * i], mesh.tris[3 * i + 1], mesh.tris[3 * i + 2]]);
    // outward orientation by the sign of the enclosed volume
    let vol = 0; for (const t of src) { const g = triGeom(X, t); vol += dot(g.a, cross(g.b, g.c)) / 6; }
    tris = vol < 0 ? src.map((t) => [t[0], t[2], t[1]]) : src;
  }
  {   // a sliver with no area has no normal (found on a real housing: two of 1254 triangles) and makes every flow matrix singular: leave it out
    const ar = tris.map((t) => triGeom(X, t).area), med = Array.from(ar).sort((x, y) => x - y)[ar.length >> 1] || 0;
    if (ar.some((a) => !(a > 1e-6 * med))) tris = tris.filter((t, i) => ar[i] > 1e-6 * med);
  }
  const nN = X.length / 3, m = tris.length;
  const G = tris.map((t) => triGeom(X, t));
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < nN; i++) for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], X[3 * i + d]); hi[d] = Math.max(hi[d], X[3 * i + d]); }
  const diag = len(sub(hi, lo)) || 1, eps = 1e-7 * diag;

  // 1. local thickness by the inscribed ball (medial radius). For a surface point p with inward normal n, a ball centered at p + r n that touches the
  //    surface at p and at another surface point q has r = |q-p|^2 / (2 n.(q-p)); the largest ball that fits is the smallest such r over q ahead of p.
  //    Thickness = 2 r. This is the wall thickness of a flat wall, of a curved shell, and of a rib or boss (the cap of a rib is limited by the rib's sides,
  //    so it reads the rib thickness, not rib height + plate). A triangle is a flow wall only when a surface patch FACING it (normals within 45 degrees of
  //    opposite) is within 1.35 times that radius: end faces, rib caps and hole walls have none and are not flow walls. The facing triangle is the match.
  const SP = new Float64Array(3 * (m + nN)), ST = new Int32Array(m + nN);
  let ns = 0;
  for (let i = 0; i < m; i++) { const g = G[i]; SP[3 * ns] = (g.a[0] + g.b[0] + g.c[0]) / 3; SP[3 * ns + 1] = (g.a[1] + g.b[1] + g.c[1]) / 3; SP[3 * ns + 2] = (g.a[2] + g.b[2] + g.c[2]) / 3; ST[ns++] = i; }
  const owner = new Int32Array(nN).fill(-1); for (let i = 0; i < m; i++) for (let c = 0; c < 3; c++) owner[tris[i][c]] = i;
  for (let v = 0; v < nN; v++) if (owner[v] >= 0) { SP[3 * ns] = X[3 * v]; SP[3 * ns + 1] = X[3 * v + 1]; SP[3 * ns + 2] = X[3 * v + 2]; ST[ns++] = -1 - v; }   // node samples (vertex id coded < 0)
  const NN = new Float64Array(3 * m); for (let i = 0; i < m; i++) { NN[3 * i] = G[i].n[0]; NN[3 * i + 1] = G[i].n[1]; NN[3 * i + 2] = G[i].n[2]; }
  const vertTris = Array.from({ length: nN }, () => []); for (let i = 0; i < m; i++) for (let c = 0; c < 3; c++) vertTris[tris[i][c]].push(i);
  const RATIO = 1.35, tHit = new Float64Array(m).fill(-1), hitTri = new Int32Array(m).fill(-1);
  for (let i = 0; i < m; i++) {
    const g = G[i], nx = -g.n[0], ny = -g.n[1], nz = -g.n[2], px = (g.a[0] + g.b[0] + g.c[0]) / 3, py = (g.a[1] + g.b[1] + g.c[1]) / 3, pz = (g.a[2] + g.b[2] + g.c[2]) / 3;
    let rAll = Infinity, rAnti = Infinity, anti = -1, lim2 = Infinity;
    for (let k = 0; k < ns; k++) {
      const t = ST[k];
      if (t === i) continue;
      const dx = SP[3 * k] - px, dy = SP[3 * k + 1] - py, dz = SP[3 * k + 2] - pz, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > lim2) continue;                                   // r >= d / 2: it cannot beat the limit
      const s = nx * dx + ny * dy + nz * dz;
      if (!(s > 0) || s * s < 1e-6 * d2) continue;               // behind p, or in the plane of p (same flat patch)
      const r = d2 / (2 * s);
      if (r < rAll) { rAll = r; lim2 = 4 * RATIO * RATIO * r * r; }
      if (r < rAnti) {
        // facing patch: the sample's own triangle normal (for a node sample: any triangle at the node) opposite to this one
        let facing = false;
        if (t >= 0) facing = (NN[3 * t] * nx + NN[3 * t + 1] * ny + NN[3 * t + 2] * nz) > 0.7;
        else for (const u of vertTris[-1 - t]) if (u !== i && (NN[3 * u] * nx + NN[3 * u + 1] * ny + NN[3 * u + 2] * nz) > 0.7) { facing = true; break; }
        if (facing) { rAnti = r; anti = t >= 0 ? t : (vertTris[-1 - t].find((u) => u !== i && (NN[3 * u] * nx + NN[3 * u + 1] * ny + NN[3 * u + 2] * nz) > 0.7)); }
      }
    }
    if (Number.isFinite(rAll) && anti >= 0 && rAnti <= RATIO * rAll) { tHit[i] = 2 * rAll; hitTri[i] = anti; }
  }
  const hv = [], hw = [];
  for (let i = 0; i < m; i++) if (tHit[i] > 0) { hv.push(tHit[i]); hw.push(G[i].area); }
  const maxT = opts.maxThickness || Math.min(4 * wMedian(hv, hw), 0.35 * diag);   // a wall is thin against the part: a solid block (wall about a third of its size or more) has none
  const isWall = new Uint8Array(m); for (let i = 0; i < m; i++) isWall[i] = tHit[i] > 0 && tHit[i] <= maxT ? 1 : 0;

  // 2. facets: smooth patches of edge-adjacent wall triangles
  const emap = new Map();
  for (let i = 0; i < m; i++) for (let e = 0; e < 3; e++) {
    const k = edgeKey(tris[i][e], tris[i][(e + 1) % 3], nN), r = emap.get(k); if (r) r.push(i); else emap.set(k, [i]);
  }
  const nb = Array.from({ length: m }, () => []);
  for (const r of emap.values()) if (r.length === 2) { nb[r[0]].push(r[1]); nb[r[1]].push(r[0]); }
  const cosF = Math.cos((opts.featureAngle || 25) * Math.PI / 180), facet = new Int32Array(m).fill(-1);
  let nF = 0;
  for (let s = 0; s < m; s++) {
    if (!isWall[s] || facet[s] >= 0) continue;
    const q = [s]; facet[s] = nF;
    while (q.length) { const t = q.pop(); for (const u of nb[t]) if (isWall[u] && facet[u] < 0 && dot(G[t].n, G[u].n) >= cosF) { facet[u] = nF; q.push(u); } }
    nF++;
  }
  const fArea = new Float64Array(nF); for (let i = 0; i < m; i++) if (facet[i] >= 0) fArea[facet[i]] += G[i].area;
  // partner facet = facet holding most of the (area-weighted) matches
  const partner = new Int32Array(nF).fill(-1);
  {
    const votes = Array.from({ length: nF }, () => new Map());
    for (let i = 0; i < m; i++) if (facet[i] >= 0 && hitTri[i] >= 0 && facet[hitTri[i]] >= 0) { const f = facet[i], p = facet[hitTri[i]]; votes[f].set(p, (votes[f].get(p) || 0) + G[i].area); }
    for (let f = 0; f < nF; f++) { let bp = -1, bv = 0; for (const [p, v] of votes[f]) if (v > bv || (v === bv && p < bp)) { bv = v; bp = p; } partner[f] = bp; }
  }
  // facet adjacency
  const fAdj = Array.from({ length: nF }, () => new Set());
  for (let i = 0; i < m; i++) if (facet[i] >= 0) for (const u of nb[i]) if (facet[u] >= 0 && facet[u] !== facet[i]) fAdj[facet[i]].add(facet[u]);
  // 3. choose one facet of each matched pair, breadth-first from the largest patch of each unvisited component
  const state = new Int8Array(nF);                           // 0 free, 1 kept, 2 excluded
  // seed order: the facet group that holds the most patches first (so the kept side is the one that joins the rib patches), then the largest patch
  const comp = new Int32Array(nF).fill(-1), compSize = [];
  for (let f = 0; f < nF; f++) { if (comp[f] >= 0) continue; const q = [f]; comp[f] = compSize.length; for (let h = 0; h < q.length; h++) for (const u of fAdj[q[h]]) if (comp[u] < 0) { comp[u] = comp[f]; q.push(u); } compSize.push(q.length); }
  const order = Array.from({ length: nF }, (_, f) => f).sort((a, b) => compSize[comp[b]] - compSize[comp[a]] || fArea[b] - fArea[a] || a - b);
  for (const s of order) {
    if (state[s]) continue;
    state[s] = 1; if (partner[s] >= 0 && partner[s] !== s && !state[partner[s]]) state[partner[s]] = 2;
    const q = [s];
    for (let h = 0; h < q.length; h++) {
      for (const u of [...fAdj[q[h]]].sort((a, b) => a - b)) {
        if (state[u]) continue;
        state[u] = 1; if (partner[u] >= 0 && partner[u] !== u && !state[partner[u]]) state[partner[u]] = 2;
        q.push(u);
      }
    }
  }
  const keep = []; for (let i = 0; i < m; i++) if (facet[i] >= 0 && state[facet[i]] === 1) keep.push(i);
  if (!keep.length) throw new Error('no flow walls found: the part has no matched opposite walls (a solid block, or maxThickness too small)');

  // 4. nodes, thickness, mid-surface
  const map = new Map(), ids = [];
  const kt = new Uint32Array(3 * keep.length);
  keep.forEach((i, j) => { for (let c = 0; c < 3; c++) { const v = tris[i][c]; if (!map.has(v)) { map.set(v, ids.length); ids.push(v); } kt[3 * j + c] = map.get(v); } });
  const nodes = new Float64Array(3 * ids.length), thick = new Float64Array(keep.length);
  const nAcc = new Float64Array(3 * ids.length), tAcc = new Float64Array(ids.length), wAcc = new Float64Array(ids.length);
  keep.forEach((i, j) => {
    thick[j] = tHit[i];
    for (let c = 0; c < 3; c++) { const v = kt[3 * j + c], w = G[i].area; wAcc[v] += w; tAcc[v] += w * tHit[i]; for (let d = 0; d < 3; d++) nAcc[3 * v + d] += w * G[i].n[d]; }
  });
  const nodeThickness = new Float64Array(ids.length);
  for (let v = 0; v < ids.length; v++) {
    nodeThickness[v] = tAcc[v] / wAcc[v];
    const nn = Math.hypot(nAcc[3 * v], nAcc[3 * v + 1], nAcc[3 * v + 2]) / wAcc[v];
    for (let d = 0; d < 3; d++) {
      const p = X[3 * ids[v] + d];
      nodes[3 * v + d] = (opts.midplane === false || nn < 0.2) ? p : p - 0.5 * nodeThickness[v] * nAcc[3 * v + d] / (nn * wAcc[v]);
    }
  }
  let bridged = 0, nodesOut = nodes, ktOut = kt, ntOut = nodeThickness;
  if (opts.bridge !== false) { const b = bridgeRegions(nodes, kt, nodeThickness); nodesOut = b.nodes; ktOut = b.tris; ntOut = b.nodeThickness; bridged = b.merged; }
  // a triangle that collapsed to a line (two of its corners merged or moved onto one another) has no area and makes every flow matrix singular: leave it out
  let thickK = thick, keepK = keep;
  {
    const mk = ktOut.length / 3, ar = new Float64Array(mk); for (let e = 0; e < mk; e++) ar[e] = triGeom(nodesOut, [ktOut[3 * e], ktOut[3 * e + 1], ktOut[3 * e + 2]]).area;
    const med = Array.from(ar).sort((a, b) => a - b)[mk >> 1] || 0, okK = []; for (let e = 0; e < mk; e++) if (ar[e] > 1e-6 * med) okK.push(e);
    if (okK.length < mk) { ktOut = Uint32Array.from(okK.flatMap((e) => [ktOut[3 * e], ktOut[3 * e + 1], ktOut[3 * e + 2]])); thickK = Float64Array.from(okK.map((e) => thick[e])); keepK = okK.map((e) => keep[e]); }
  }
  // small separate patches (the side of a boss or a tab that has no flow path of its own) are not flow regions: leave them out and say so
  const dropped = dropSmallRegions(nodesOut, ktOut, thickK, keepK, opts.minRegionFraction === undefined ? 0.03 : opts.minRegionFraction);
  const shell = shellFromSurface(dropped.nodes, dropped.tris, dropped.thick);
  shell.nodeThickness = new Float64Array(dropped.nodeOf.map((o) => ntOut[o])); shell.matchOf = Int32Array.from(dropped.keep.map((i) => hitTri[i])); shell.surfaceTri = Int32Array.from(dropped.keep);
  const wallArea = G.reduce((s, g, i) => s + (isWall[i] ? g.area : 0), 0), keptArea = keep.reduce((s, i) => s + G[i].area, 0);
  const report = qualityReport(shell, opts);
  report.bridged = bridged;
  report.droppedPatches = dropped.patches;
  if (dropped.patches) report.warnings.push({ code: 'small_patches', severity: 'info', text: dropped.patches + ' small separate wall patches (sides of bosses or tabs, about ' + (100 * dropped.areaFraction).toFixed(1) + ' % of the wall area) have no flow path of their own and were left out of the flow shell; their thickness shows in the wall they stand on.' });
  if (bridged) report.warnings.push({ code: 'bridged', severity: 'info', text: bridged + ' node pairs on the seams between wall patches were merged (a rib or boss meeting a plate): the patches are joined where the plate runs under them.' });
  report.wall = { surfaceTris: m, wallTris: isWall.reduce((s, v) => s + v, 0), keptTris: keep.length, facets: nF, maxThicknessUsed: maxT, wallAreaFraction: wallArea / G.reduce((s, g) => s + g.area, 0), keptOfWallArea: keptArea / (wallArea || 1) };
  const cover = report.wall.wallAreaFraction;
  if (cover < 0.6) report.warnings.push({ code: 'few_walls', severity: 'warn', text: 'Only ' + (100 * cover).toFixed(0) + ' % of the surface was recognized as thin wall; the part may be too chunky for a shell model.' });
  return { shell, report };
}

/**
 * Join wall patches that the surface method left apart (a rib standing on a plate: the plate patch on each side of the rib is a separate surface, the plate
 * itself runs under the rib). Free-edge nodes of different edge-connected regions that lie within one local thickness of each other are merged, nearest pair
 * first, each node once; the merged node sits at their midpoint. Returns { nodes, tris, nodeThickness, merged }.
 */
function bridgeRegions(nodes, tris, nodeThickness) {
  const nN = nodes.length / 3, m = tris.length / 3;
  const regionsOf = () => {
    const par = Int32Array.from({ length: m }, (_, i) => i), find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }, emap = new Map();
    for (let e = 0; e < m; e++) for (let k = 0; k < 3; k++) { const key = edgeKey(tris[3 * e + k], tris[3 * e + (k + 1) % 3], nN), j = emap.get(key); if (j === undefined) emap.set(key, e); else { const a = find(e), b = find(j); if (a !== b) par[Math.max(a, b)] = Math.min(a, b); } }
    return { reg: Int32Array.from({ length: m }, (_, i) => find(i)), emap };
  };
  const { reg, emap } = regionsOf();
  if (new Set(reg).size < 2) return { nodes, tris, nodeThickness, merged: 0 };
  const cnt = new Map(); for (let e = 0; e < m; e++) for (let k = 0; k < 3; k++) { const key = edgeKey(tris[3 * e + k], tris[3 * e + (k + 1) % 3], nN); cnt.set(key, (cnt.get(key) || 0) + 1); }
  const free = new Map();                                       // node -> region (a node on a free edge of exactly one region)
  for (let e = 0; e < m; e++) for (let k = 0; k < 3; k++) if (cnt.get(edgeKey(tris[3 * e + k], tris[3 * e + (k + 1) % 3], nN)) === 1) for (const v of [tris[3 * e + k], tris[3 * e + (k + 1) % 3]]) { if (!free.has(v)) free.set(v, new Set()); free.get(v).add(reg[e]); }
  // every node's regions; candidates j are ANY node of another region (the rib base row is not a free edge) found through a uniform grid
  const nodeReg = Array.from({ length: nN }, () => new Set()); for (let e = 0; e < m; e++) for (let k = 0; k < 3; k++) nodeReg[tris[3 * e + k]].add(reg[e]);
  let tmax = 0; for (let i = 0; i < nN; i++) if (nodeThickness[i] > tmax) tmax = nodeThickness[i];
  const cell = tmax || 1e-3, grid = new Map(), gk = (x, y, z) => Math.floor(x / cell) + ',' + Math.floor(y / cell) + ',' + Math.floor(z / cell);
  for (let i = 0; i < nN; i++) { const k = gk(nodes[3 * i], nodes[3 * i + 1], nodes[3 * i + 2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  const list = [...free.keys()].sort((a, b) => a - b), pairs = [];
  for (const i of list) {
    const cx = Math.floor(nodes[3 * i] / cell), cy = Math.floor(nodes[3 * i + 1] / cell), cz = Math.floor(nodes[3 * i + 2] / cell), ri = free.get(i);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const j of grid.get((cx + dx) + ',' + (cy + dy) + ',' + (cz + dz)) || []) {
      if (j === i) continue; let same = false; for (const r of nodeReg[j]) if (ri.has(r)) same = true; if (same) continue;
      const d = Math.hypot(nodes[3 * i] - nodes[3 * j], nodes[3 * i + 1] - nodes[3 * j + 1], nodes[3 * i + 2] - nodes[3 * j + 2]);
      if (d <= 1.0 * Math.max(nodeThickness[i], nodeThickness[j])) pairs.push([d, i, j]);
    }
  }
  pairs.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);
  const used = new Set(), to = Int32Array.from({ length: nN }, (_, i) => i), np = Float64Array.from(nodes); let merged = 0;
  for (const [, i, j] of pairs) { if (used.has(i) || used.has(j)) continue; used.add(i); used.add(j); to[j] = i; for (let d = 0; d < 3; d++) np[3 * i + d] = 0.5 * (nodes[3 * i + d] + nodes[3 * j + d]); nodeThickness[i] = 0.5 * (nodeThickness[i] + nodeThickness[j]); merged++; }
  if (!merged) return { nodes, tris, nodeThickness, merged: 0 };
  const newId = new Int32Array(nN).fill(-1); let c = 0; for (let i = 0; i < nN; i++) if (to[i] === i) newId[i] = c++;
  const nn = new Float64Array(3 * c), nth = new Float64Array(c); for (let i = 0; i < nN; i++) if (to[i] === i) { for (let d = 0; d < 3; d++) nn[3 * newId[i] + d] = np[3 * i + d]; nth[newId[i]] = nodeThickness[i]; }
  const nt = new Uint32Array(tris.length); for (let k = 0; k < tris.length; k++) nt[k] = newId[to[tris[k]]];
  return { nodes: nn, tris: nt, nodeThickness: nth, merged };
}

/** Drop edge-connected regions whose area is under frac of the largest region. Returns compacted { nodes, tris, thick, keep, nodeOf, patches, areaFraction }. */
function dropSmallRegions(nodes, tris, thick, keep, frac) {
  const m = tris.length / 3, nN = nodes.length / 3, par = Int32Array.from({ length: m }, (_, i) => i), find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }, emap = new Map(), area = new Float64Array(m);
  for (let e = 0; e < m; e++) {
    area[e] = triGeom(nodes, [tris[3 * e], tris[3 * e + 1], tris[3 * e + 2]]).area;
    for (let k = 0; k < 3; k++) { const key = edgeKey(tris[3 * e + k], tris[3 * e + (k + 1) % 3], nN), j = emap.get(key); if (j === undefined) emap.set(key, e); else { const a = find(e), b = find(j); if (a !== b) par[Math.max(a, b)] = Math.min(a, b); } }
  }
  const ra = new Map(); let tot = 0; for (let e = 0; e < m; e++) { const r = find(e); ra.set(r, (ra.get(r) || 0) + area[e]); tot += area[e]; }
  let big = 0; for (const a of ra.values()) big = Math.max(big, a);
  const dead = new Set(); for (const [r, a] of ra) if (a < frac * big) dead.add(r);
  if (!dead.size) return { nodes, tris, thick, keep, nodeOf: Array.from({ length: nN }, (_, i) => i), patches: 0, areaFraction: 0 };
  const kt = [], th = [], kp = [], newId = new Int32Array(nN).fill(-1), nodeOf = []; let lost = 0;
  for (let e = 0; e < m; e++) {
    if (dead.has(find(e))) { lost += area[e]; continue; }
    for (let k = 0; k < 3; k++) { const v = tris[3 * e + k]; if (newId[v] < 0) { newId[v] = nodeOf.length; nodeOf.push(v); } kt.push(newId[v]); }
    th.push(thick[e]); kp.push(keep[e]);
  }
  const nd = new Float64Array(3 * nodeOf.length); nodeOf.forEach((o, i) => { for (let d = 0; d < 3; d++) nd[3 * i + d] = nodes[3 * o + d]; });
  return { nodes: nd, tris: Uint32Array.from(kt), thick: Float64Array.from(th), keep: kp, nodeOf, patches: dead.size, areaFraction: lost / (tot || 1) };
}

// ----------------------------------------------------------------- shells from a surface, primitives, quality

export function shellFromSurface(nodes, tris, thickness) {
  const nodesF = nodes instanceof Float64Array ? nodes : Float64Array.from(nodes), trisU = tris instanceof Uint32Array ? tris : Uint32Array.from(tris);
  const m = trisU.length / 3, area = new Float64Array(m), th = new Float64Array(m);
  for (let i = 0; i < m; i++) { area[i] = triGeom(nodesF, [trisU[3 * i], trisU[3 * i + 1], trisU[3 * i + 2]]).area; th[i] = typeof thickness === 'number' ? thickness : thickness[i]; }
  // regions: edge-connected components
  const nN = nodesF.length / 3, emap = new Map(), parent = Int32Array.from({ length: m }, (_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  for (let i = 0; i < m; i++) for (let e = 0; e < 3; e++) {
    const k = edgeKey(trisU[3 * i + e], trisU[3 * i + (e + 1) % 3], nN), j = emap.get(k);
    if (j === undefined) emap.set(k, i); else { const a = find(i), b = find(j); if (a !== b) parent[Math.max(a, b)] = Math.min(a, b); }
  }
  const regionOf = new Uint16Array(m), rid = new Map();
  for (let i = 0; i < m; i++) { const r = find(i); if (!rid.has(r)) rid.set(r, rid.size); regionOf[i] = rid.get(r); }
  return { nodes: nodesF, tris: trisU, thickness: th, regionOf, area };
}

/** A flat plate in the x-y plane: x in [0,L], y in [0,W], thickness h, nx by ny cells (two triangles each, alternating diagonals off: all the same). */
export function plateShell({ L, W, h, nx, ny }) {
  const nodes = new Float64Array(3 * (nx + 1) * (ny + 1)), tris = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i; nodes[3 * k] = L * i / nx; nodes[3 * k + 1] = W * j / ny; }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    if ((i + j) % 2 === 0) tris.push(a, b, d, a, d, c); else tris.push(a, b, c, b, d, c);
  }
  return shellFromSurface(nodes, tris, h);
}

/** A disc of radius R around a center node (index 0): nr rings of nt sectors, ring r at radius R r / nr; thickness h. Node of ring r (1..nr), sector k: 1 + (r-1) nt + k. */
export function discShell({ R, h, nr, nt }) {
  const nodes = [0, 0, 0], tris = [];
  for (let r = 1; r <= nr; r++) for (let k = 0; k < nt; k++) { const a = 2 * Math.PI * k / nt; nodes.push(R * r / nr * Math.cos(a), R * r / nr * Math.sin(a), 0); }
  const id = (r, k) => (r === 0 ? 0 : 1 + (r - 1) * nt + (k % nt));
  for (let k = 0; k < nt; k++) tris.push(0, id(1, k), id(1, k + 1));
  for (let r = 1; r < nr; r++) for (let k = 0; k < nt; k++) tris.push(id(r, k), id(r + 1, k), id(r + 1, k + 1), id(r, k), id(r + 1, k + 1), id(r, k + 1));
  return shellFromSurface(nodes, tris, h);
}

// ----------------------------------------------------------------- quality and warnings

export function qualityReport(shell, opts = {}) {
  const X = shell.nodes, T = shell.tris, m = T.length / 3, nN = X.length / 3, warnings = [];
  const thin = opts.thinLimit || 0.5e-3, thick = opts.thickLimit || 4e-3;
  let minAng = 180, maxAsp = 0, sumAsp = 0, tMin = Infinity, tMax = 0, vol = 0, areaSum = 0, nThin = 0, nThick = 0, degenerate = 0;
  const emap = new Map();
  for (let i = 0; i < m; i++) {
    const t = [T[3 * i], T[3 * i + 1], T[3 * i + 2]], g = triGeom(X, t);
    const e = [len(sub(g.b, g.a)), len(sub(g.c, g.b)), len(sub(g.a, g.c))], Lm = Math.max(...e);
    if (!(g.area > 1e-18 * Lm * Lm) || !(g.area > 0)) { degenerate++; continue; }
    const asp = Lm * Lm * Math.sqrt(3) / (4 * g.area); maxAsp = Math.max(maxAsp, asp); sumAsp += asp;
    const ang = (p, q, r) => Math.acos(Math.max(-1, Math.min(1, dot(sub(q, p), sub(r, p)) / (len(sub(q, p)) * len(sub(r, p)))))) * 180 / Math.PI;
    minAng = Math.min(minAng, ang(g.a, g.b, g.c), ang(g.b, g.c, g.a), ang(g.c, g.a, g.b));
    const h = shell.thickness[i]; tMin = Math.min(tMin, h); tMax = Math.max(tMax, h); vol += h * g.area; areaSum += g.area;
    if (h < thin) nThin++; if (h > thick) nThick++;
    for (let c = 0; c < 3; c++) { const k = edgeKey(t[c], t[(c + 1) % 3], nN), r = emap.get(k); if (r) r.push(i); else emap.set(k, [i]); }
  }
  let free = 0, nonman = 0, ratioBad = 0, worst = 1;
  for (const r of emap.values()) {
    if (r.length === 1) free++; else { if (r.length > 2) nonman++; const ths = r.map((i) => shell.thickness[i]), q = Math.max(...ths) / Math.min(...ths); if (q > 1.99) ratioBad++; worst = Math.max(worst, q); }
  }
  const regions = [];
  const nr = shell.regionOf.length ? Math.max(...shell.regionOf) + 1 : 0;
  for (let r = 0; r < nr; r++) regions.push({ id: r, tris: 0, area: 0, volume: 0, tMin: Infinity, tMax: 0 });
  for (let i = 0; i < m; i++) { const g = regions[shell.regionOf[i]]; g.tris++; g.area += shell.area[i]; g.volume += shell.area[i] * shell.thickness[i]; g.tMin = Math.min(g.tMin, shell.thickness[i]); g.tMax = Math.max(g.tMax, shell.thickness[i]); }
  const stats = { tris: m, nodes: nN, area: areaSum, volume: vol, thicknessMin: tMin, thicknessMax: tMax, thicknessMean: vol / (areaSum || 1), minAngleDeg: minAng, aspectMax: maxAsp, aspectMean: sumAsp / (m || 1), freeEdges: free, nonManifoldEdges: nonman, degenerate, regions: nr, worstNeighborRatio: worst };
  const W = (code, severity, text) => warnings.push({ code, severity, text });
  if (degenerate) W('degenerate_tris', 'error', degenerate + ' degenerate triangles in the shell.');
  if (nonman) W('non_manifold', 'info', nonman + ' edges are shared by more than two triangles (seams where a rib or boss joins a plate are merged this way).');
  if (nThin) W('thin_wall', 'warn', nThin + ' triangles are thinner than ' + (thin * 1e3).toFixed(2) + ' mm: short-shot and freeze-off risk.');
  if (nThick) W('thick_wall', 'warn', nThick + ' triangles are thicker than ' + (thick * 1e3).toFixed(1) + ' mm: long cooling, sink marks and voids risk.');
  if (ratioBad) W('thickness_jump', 'warn', ratioBad + ' edges join walls whose thickness differs by 2:1 or more (up to ' + worst.toFixed(1) + ':1): race-tracking and hesitation risk.');
  if (minAng < 10) W('bad_angle', 'warn', 'Smallest triangle angle is ' + minAng.toFixed(1) + ' degrees; flow results near it are less accurate.');
  if (maxAsp > 8) W('bad_aspect', 'warn', 'Worst triangle aspect ratio is ' + maxAsp.toFixed(1) + '.');
  if (nr > 1) W('regions', 'info', nr + ' separate regions (each needs its own gate).');
  return { stats, warnings, regions };
}

export function run(job, onProgress) {
  const tick = typeof onProgress === 'function' ? onProgress : () => {};
  tick({ fraction: 0, text: 'shell' });
  let shell = job.shell, report;
  if (job.mesh && (!shell || !shell.nodes)) { const r = buildShell(job.mesh, job.solver && job.solver.geometry || {}); shell = r.shell; report = r.report; }
  else report = qualityReport(shell, job.solver && job.solver.geometry || {});
  tick({ fraction: 1, text: 'shell' });
  return { geometry: { report, shell: job.shell ? undefined : shell }, warnings: report.warnings };
}
