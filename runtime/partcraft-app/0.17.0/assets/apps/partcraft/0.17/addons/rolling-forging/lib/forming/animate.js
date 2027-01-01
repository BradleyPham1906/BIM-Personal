/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file — geometry and colors only. */
/**
 * animate.js - workpiece and tool display bodies for the 3D view (addon-bodies.js body: { name, color, opacity?, mesh | box }).
 * Output in mm, Y up, the work's axis along X; shapes and steps come in SI. Upset shapes stand with their axis along Y.
 *
 *   shapeMesh(shape, { segs }) -> { positions, indices }   closed, outward, volume equal to shape.volume
 *   toolBodies(step, job) -> [body]     rolls for a pass, simple flat blocks as dies for a hit
 *   frames(result, job, { n, bands, scheme }) -> [{ i, t, bodies }]
 *
 * The work is one body colored by the band of its surface temperature (the thermal model has no temperature along the length).
 * shape.barrel, when it is a number above 0, is read as the diameter at mid height (m) of an upset shape.
 */
const sectionPoint = (kind, k, N) => {
  const th = (2 * Math.PI * k) / N, c = Math.cos(th), s = Math.sin(th);
  if (kind === 'square' || kind === 'rect') { const m = Math.max(Math.abs(c), Math.abs(s)); return [c / m / 2, s / m / 2]; }
  if (kind === 'diamond') { const m = Math.abs(c) + Math.abs(s); return [c / m / 2, s / m / 2]; }
  if (kind === 'octagon') { const step = Math.PI / 4, a = Math.floor(th / step) * step, p = [Math.cos(a), Math.sin(a)], q = [Math.cos(a + step), Math.sin(a + step)];
    const u = (c * p[1] - s * p[0]) / ((c * p[1] - s * p[0]) - (c * q[1] - s * q[0]) || 1); return [(p[0] + u * (q[0] - p[0])) / 2, (p[1] + u * (q[1] - p[1])) / 2]; }
  return [c / 2, s / 2];
};
const ring = (x, kind, a, b, N) => ({ x, pts: Array.from({ length: N }, (_, k) => { const p = sectionPoint(kind, k, N); return [p[0] * a, p[1] * b]; }) });

function loft(rings) {
  const N = rings[0].pts.length, P = [], I = [];
  for (const r of rings) for (const [u, v] of r.pts) P.push(r.x, v, -u);
  for (let j = 0; j + 1 < rings.length; j++) for (let k = 0; k < N; k++) {
    const a = j * N + k, b = j * N + ((k + 1) % N), c = a + N, d = b + N;
    I.push(a, b, d, a, d, c);
  }
  const cap = (j, end) => {
    const centre = P.length / 3; P.push(rings[j].x, 0, 0);
    for (let k = 0; k < N; k++) { const a = j * N + k, b = j * N + ((k + 1) % N); if (end) I.push(centre, a, b); else I.push(centre, b, a); }
  };
  cap(0, false); cap(rings.length - 1, true);
  return { positions: P, indices: I };
}
export function meshVolume({ positions: P, indices: I }) {
  let v = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2];
    v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]);
  }
  return v / 6;
}

export function shapeMesh(shape, { segs = 32 } = {}) {
  const N = Math.max(16, Math.min(128, Math.round(segs / 8) * 8));
  const mm = 1000, vol = shape.volume * 1e9;
  const a = shape.a * mm, b = (shape.b ?? shape.a) * mm, L = shape.length * mm;
  let mesh, upright = false;
  if (shape.kind === 'upset') {
    upright = true;
    const d = a, H = vol / (Math.PI * d * d / 4), mid = shape.barrel > 0 ? shape.barrel * mm : d, steps = 8;
    mesh = loft(Array.from({ length: steps + 1 }, (_, j) => { const u = j / steps, dd = d + (mid - d) * 4 * u * (1 - u); return ring((u - 0.5) * H, 'round', dd, dd, N); }));
  } else if (shape.sections && shape.sections.length) {
    const x0 = shape.sections[0].x0, x1 = shape.sections[shape.sections.length - 1].x1, mid = (x0 + x1) / 2, rings = [];
    for (const s of shape.sections) for (const x of [s.x0, s.x1]) {
      const r = ring((x - mid) * mm, s.kind || 'round', s.a * mm, (s.b ?? s.a) * mm, N), prev = rings[rings.length - 1];
      if (prev && Math.abs(prev.x - r.x) < 1e-9 && prev.pts.every((p, k) => Math.abs(p[0] - r.pts[k][0]) + Math.abs(p[1] - r.pts[k][1]) < 1e-9)) continue;
      rings.push(r);
    }
    mesh = loft(rings);
  } else {
    const kind = shape.kind === 'final' || shape.kind === 'stepped' ? (Math.abs(a - b) < 1e-9 ? 'round' : 'rect') : shape.kind;
    mesh = loft([ring(-L / 2, kind, a, kind === 'round' ? a : b, N), ring(L / 2, kind, a, kind === 'round' ? a : b, N)]);
  }
  const v0 = meshVolume(mesh);
  if (v0 > 0 && vol > 0) {                     // match the volume exactly: scale the cross-section (upset: all but the height)
    const f = Math.sqrt(vol / v0);
    for (let i = 0; i < mesh.positions.length; i += 3) { mesh.positions[i + 1] *= f; mesh.positions[i + 2] *= f; }
  }
  if (upright) {                               // turn the axis from X to Y (a proper rotation keeps the faces outward)
    const P = mesh.positions;
    for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1]; P[i] = -y; P[i + 1] = x; }
  }
  return mesh;
}

function cylinderZ(cx, cy, r, len, N = 48) {
  const m = loft([ring(-len / 2, 'round', 2 * r, 2 * r, N), ring(len / 2, 'round', 2 * r, 2 * r, N)]), P = m.positions;
  for (let i = 0; i < P.length; i += 3) { const x = P[i], z = P[i + 2]; P[i] = -z + cx; P[i + 1] += cy; P[i + 2] = x; }
  return m;
}
const halfHeight = (s) => (s.kind === 'upset' ? s.volume / (Math.PI * s.a * s.a / 4) : (s.b ?? s.a)) * 500;

export function toolBodies(step, job = {}) {
  const s = step.shape;
  if (!s) return [];
  const mm = 1000;
  if (step.kind === 'pass') {
    const mill = (job.rolling && job.rolling.mill) || {}, r = ((mill.rollDia || 0.3) * mm) / 2, len = (mill.barrel || 0.5) * mm;
    const gap = Number.isFinite(step.gap) ? step.gap * mm : 2 * halfHeight(s);
    const y = Math.max(gap / 2, halfHeight(s)) + r;
    return [{ name: 'Upper roll', color: '#6f7783', mesh: cylinderZ(0, y, r, len) }, { name: 'Lower roll', color: '#6f7783', mesh: cylinderZ(0, -y, r, len) }];
  }
  if (step.kind === 'hit') {
    const dies = (job.forging && job.forging.dies) || {}, w = (dies.width || 0.1) * mm, x = (step.x || 0) * mm - (s.kind === 'upset' || step.x === undefined ? 0 : (s.length * mm) / 2);
    const half = halfHeight(s), depth = Math.max(w, (s.a || 0) * mm * 1.6), t = Math.max(20, half * 0.6);
    return [{ name: 'Upper die', color: '#4d5560', box: [x - w / 2, half, -depth / 2, x + w / 2, half + t, depth / 2] },
      { name: 'Lower die', color: '#4d5560', box: [x - w / 2, -half - t, -depth / 2, x + w / 2, -half, depth / 2] }];
  }
  return [];
}

const RAMPS = {
  heat: ['#5b5e66', '#7a1f12', '#b3300f', '#dc5a0c', '#f08c12', '#f8bd2a', '#fde27a', '#fff6cf'],
  gray: ['#3a3a3a', '#555555', '#6f6f6f', '#8a8a8a', '#a4a4a4', '#bfbfbf', '#dadada', '#f2f2f2'],
};
export function bandColor(T, job, bands = 6, scheme = 'heat') {
  const ramp = RAMPS[scheme] || RAMPS.heat, lo = 773.15, hi = (job.heat && job.heat.startT) || 1473.15, k = Math.max(2, Math.min(12, bands | 0));
  if (!(T > lo)) return ramp[0];
  const band = Math.min(k - 1, Math.floor(((T - lo) / Math.max(1, hi - lo)) * k));
  return ramp[1 + Math.round((band / (k - 1)) * (ramp.length - 2))];
}

export function frames(result, job = {}, { n = 120, bands = 6, scheme = 'heat' } = {}) {
  const all = (result.timeline || []).filter((s) => s.shape);
  const key = all.filter((s) => ['cut', 'heat', 'reheat', 'pass', 'hit', 'trim', 'pierce', 'cool'].includes(s.kind));
  const count = Math.max(1, Math.min(Math.round(n), key.length));
  const pick = count >= key.length ? key : Array.from({ length: count }, (_, k) => key[Math.round((k * (key.length - 1)) / Math.max(1, count - 1))]);
  return pick.map((s) => ({
    i: s.i, t: (s.t0 || 0) + (s.dt || 0),
    bodies: [{ name: 'Work', color: bandColor(s.Tsurf, job, bands, scheme), mesh: shapeMesh(s.shape, { segs: 32 }) }, ...toolBodies(s, job)],
  }));
}
