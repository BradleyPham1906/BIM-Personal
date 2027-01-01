/* SPDX-License-Identifier: Apache-2.0 */
/**
 * plotmath.js - result plots (O1) as pure functions: which fields a result holds, their display units, color scales and ranges, contour bodies on the
 * shell, the fill animation frames, probes and XY curves. DOM-free. The shell is in meters (engine SI); bodies are in mm.
 */
export const SCHEMES = {
  rainbow: ['#2b3fb5', '#2a8bd0', '#27b0a0', '#6cc04a', '#e3d33a', '#f08a2c', '#d32f2f'],
  viridis: ['#440154', '#3b528b', '#21918c', '#5ec962', '#fde725'],
  heat: ['#1a0a0a', '#7a1f1f', '#d1442a', '#f0a030', '#fff3b0'],
  gray: ['#202020', '#6a6a6a', '#e8e8e8'],
  bluered: ['#2a5bd0', '#9db8f0', '#f2f2f2', '#f0a0a0', '#d02a2a'],
};
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function colorAt(scheme, u) {
  const st = SCHEMES[scheme] || SCHEMES.rainbow, x = Math.min(1, Math.max(0, Number.isFinite(u) ? u : 0)) * (st.length - 1), i = Math.min(st.length - 2, Math.floor(x)), f = x - i;
  const a = hex(st[i]), b = hex(st[i + 1]);
  return '#' + a.map((v, k) => Math.round(v + (b[k] - v) * f).toString(16).padStart(2, '0')).join('');
}
/** Unit classes: engine SI -> display. */
export const CLASSES = { time: { unit: 's', k: 1, off: 0 }, pressure: { unit: 'MPa', k: 1e-6, off: 0 }, temp: { unit: 'degC', k: 1, off: -273.15 }, rate: { unit: '1/s', k: 1, off: 0 },
  stress: { unit: 'MPa', k: 1e-6, off: 0 }, pct: { unit: '%', k: 100, off: 0 }, length: { unit: 'mm', k: 1e3, off: 0 }, none: { unit: '', k: 1, off: 0 }, dtemp: { unit: 'K', k: 1, off: 0 }, density: { unit: 'kg/m3', k: 1, off: 0 }, angle: { unit: 'deg', k: 1, off: 0 }, ratio: { unit: '', k: 1, off: 0 } };
/** Fields the panel knows by name (id = phase.key in the Result, read from what the engines write: schema.js RESULT_FLOW); others found in a result are shown with class none. */
export const KNOWN_FIELDS = {
  'fill.frontTime': 'time', 'fill.pressure': 'pressure', 'fill.pressureMax': 'pressure', 'fill.temp': 'temp', 'fill.tempAtFill': 'temp', 'fill.frozen': 'ratio', 'fill.frozenAtFill': 'ratio',
  'fill.shear': 'rate', 'fill.stress': 'stress', 'fill.volShrink': 'pct',
  'pack.pressure': 'pressure', 'pack.temp': 'temp', 'pack.density': 'density', 'pack.shrinkVol': 'pct',
  'cool.wallTop': 'temp', 'cool.wallBot': 'temp', 'cool.wallDelta': 'dtemp', 'cool.tEject': 'time',
  'sink.depth': 'length', 'sink.voidFrac': 'pct', 'sink.deficit': 'ratio', 'sink.skinFraction': 'ratio',
  'warp.mag': 'length', 'crystal.alpha': 'ratio', 'crystal.degree': 'ratio', 'crystal.shrinkVol': 'pct', 'crystal.shrinkLin': 'pct', 'cure.alpha': 'ratio', 'cure.shrinkLin': 'pct',
  'fiber.a11': 'ratio', 'birefringence.flowRetardation': 'none', 'birefringence.fringeOrder': 'none', 'birefringence.thermalDeltaN': 'none', 'birefringence.thermalRetardation': 'none',
};
/** The result that is drawn with the part deformed: warp.disp holds the 3 displacement components of every node. */
export const warpFieldIds = ['warp.mag'];
const isArr = (v) => v && (Array.isArray(v) || ArrayBuffer.isView(v)) && typeof v[0] === 'number';
/** Every per-node or per-triangle array of a result: [{ id, where, cls, values }]. */
export function discover(result, shell) {
  const nn = shell ? shell.nodes.length / 3 : -1, nt = shell ? shell.tris.length / 3 : -1, out = [];
  for (const [phase, body] of Object.entries(result || {})) {
    if (!body || typeof body !== 'object' || Array.isArray(body) || ArrayBuffer.isView(body)) continue;
    for (const [key, v] of Object.entries(body)) {
      if (!isArr(v)) continue;
      const where = v.length === nn ? 'node' : v.length === nt ? 'tri' : null;
      if (!where) continue;
      const id = phase + '.' + key;
      out.push({ id, where, cls: KNOWN_FIELDS[id] || (result.units && result.units[id]) || 'none', values: v });
    }
  }
  return out;
}
export function display(field) {
  const c = CLASSES[field.cls] || CLASSES.none, v = field.values, o = new Float64Array(v.length);
  for (let i = 0; i < v.length; i++) o[i] = (v[i] + 0) * c.k + c.off;
  return { values: o, unit: c.unit };
}
export function rangeOf(values, lo = null, hi = null) {
  let a = Infinity, b = -Infinity;
  for (let i = 0; i < values.length; i++) { const x = values[i]; if (Number.isFinite(x)) { if (x < a) a = x; if (x > b) b = x; } }
  if (!(b >= a)) return null;
  const L = lo !== null && lo !== undefined ? lo : a, H = hi !== null && hi !== undefined ? hi : b;
  return { lo: L, hi: H > L ? H : L + 1e-12 * Math.max(1, Math.abs(L)) + 1e-30, min: a, max: b };
}
const triValues = (shell, f, vals) => {
  const nt = shell.tris.length / 3, o = new Float64Array(nt);
  if (f.where === 'tri') { for (let t = 0; t < nt; t++) o[t] = vals[t]; return o; }
  for (let t = 0; t < nt; t++) o[t] = (vals[shell.tris[3 * t]] + vals[shell.tris[3 * t + 1]] + vals[shell.tris[3 * t + 2]]) / 3;
  return o;
};
const bbox = (X) => { const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < X.length; i += 3) for (let d = 0; d < 3; d++) { if (X[i + d] < mn[d]) mn[d] = X[i + d]; if (X[i + d] > mx[d]) mx[d] = X[i + d]; } return { mn, mx }; };
/** Auto deformation scale: the largest displacement drawn as 5 % of the part's size. */
export function autoScale(disp, size) { let m = 0; for (let i = 0; i < disp.length; i += 3) m = Math.max(m, Math.hypot(disp[i], disp[i + 1], disp[i + 2])); return m > 0 ? 0.05 * size / m : 1; }
/**
 * Contour bodies: the triangles cut into `bands` groups by value, one body per color. opts: { scheme, bands, lo, hi, beside, disp, scale, maxTime (fill animation: only
 * triangles whose `time` value <= maxTime), time }. Returns { bodies, legend[{lo,hi,color}], lo, hi, min, max, unit, triangles } or null.
 */
/**
 * A result drawn on the part's own surface: for each triangle and vertex of the displayed surface mesh (positions in mm, indices) the nearest shell triangle and node.
 * The shell is what the physics runs on; on a thin curved wall with ribs and bosses its mid-surface is ragged, so a result is shown on the clean surface of the part.
 */
const nearCache = new WeakMap();
function nearestOnShell(shell, surf) {
  const hit = nearCache.get(shell); if (hit && hit.src === surf.indices && hit.pos === surf.positions) return hit;
  const X = shell.nodes, T = shell.tris, nt = T.length / 3, nn = X.length / 3, cen = new Float64Array(3 * nt);
  for (let t = 0; t < nt; t++) for (let c = 0; c < 3; c++) cen[3 * t + c] = (X[3 * T[3 * t] + c] + X[3 * T[3 * t + 1] + c] + X[3 * T[3 * t + 2] + c]) / 3 * 1e3;
  const bb = bbox(cen), ext = Math.max(bb.mx[0] - bb.mn[0], bb.mx[1] - bb.mn[1], bb.mx[2] - bb.mn[2]) || 1, cell = ext / Math.max(4, Math.cbrt(nt) * 1.2), key = (i, j, k) => i + ',' + j + ',' + k;
  const grid = new Map(), cellOf = (v, a) => Math.floor((v - bb.mn[a]) / cell);
  for (let t = 0; t < nt; t++) { const k = key(cellOf(cen[3 * t], 0), cellOf(cen[3 * t + 1], 1), cellOf(cen[3 * t + 2], 2)); (grid.get(k) || grid.set(k, []).get(k)).push(t); }
  const nodeGrid = new Map(); for (let v = 0; v < nn; v++) { const k = key(cellOf(X[3 * v] * 1e3, 0), cellOf(X[3 * v + 1] * 1e3, 1), cellOf(X[3 * v + 2] * 1e3, 2)); (nodeGrid.get(k) || nodeGrid.set(k, []).get(k)).push(v); }
  const find = (g, P, px, py, pz, pos) => {
    const ci = cellOf(px, 0), cj = cellOf(py, 1), ck = cellOf(pz, 2); let best = -1, bd = Infinity;
    for (let r = 1; r < 40 && best < 0; r++) {
      for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) for (let k = ck - r; k <= ck + r; k++) {
        const l = g.get(key(i, j, k)); if (!l) continue;
        for (const e of l) { const d = (P(e, 0) - px) ** 2 + (P(e, 1) - py) ** 2 + (P(e, 2) - pz) ** 2; if (d < bd) { bd = d; best = e; } }
      }
    }
    return best;
  };
  const triP = (e, c) => cen[3 * e + c], nodeP = (v, c) => X[3 * v + c] * 1e3, I = surf.indices, V = surf.positions, nst = I.length / 3, nsv = V.length / 3;
  const triNear = new Int32Array(nst), vertNear = new Int32Array(nsv).fill(-1);
  for (let t = 0; t < nst; t++) {
    let px = 0, py = 0, pz = 0; for (let c = 0; c < 3; c++) { const v = I[3 * t + c]; px += V[3 * v] / 3; py += V[3 * v + 1] / 3; pz += V[3 * v + 2] / 3; }
    triNear[t] = Math.max(0, find(grid, triP, px, py, pz));
  }
  for (let v = 0; v < nsv; v++) vertNear[v] = Math.max(0, find(nodeGrid, nodeP, V[3 * v], V[3 * v + 1], V[3 * v + 2]));
  const out = { src: surf.indices, pos: surf.positions, triNear, vertNear }; nearCache.set(shell, out); return out;
}
export function contour(shell, field, opts = {}) {
  const d = display(field), r = rangeOf(d.values, opts.lo, opts.hi);
  if (!r) return null;
  const n = opts.bands || 10, scheme = opts.scheme || 'rainbow', tv = triValues(shell, field, d.values);
  const X = shell.nodes, nn = X.length / 3, bb = bbox(X), size = Math.hypot(bb.mx[0] - bb.mn[0], bb.mx[1] - bb.mn[1], bb.mx[2] - bb.mn[2]) || 1;
  const off = opts.beside ? [(bb.mx[0] - bb.mn[0]) * 1.25 + 0.1 * size, 0, 0] : [0, 0, 0];
  const disp = opts.disp && opts.disp.length === 3 * nn ? opts.disp : null, k = disp ? (opts.scale !== null && opts.scale !== undefined ? opts.scale : autoScale(disp, size)) : 0;
  const P = new Float64Array(3 * nn);
  for (let i = 0; i < nn; i++) for (let c = 0; c < 3; c++) P[3 * i + c] = (X[3 * i + c] + (disp ? k * disp[3 * i + c] : 0)) * 1e3 + off[c] * 1e3;
  const tt = opts.time ? triValues(shell, { where: opts.timeWhere || 'node' }, opts.time) : null;
  const groups = Array.from({ length: n }, () => ({ pos: [], idx: [], map: new Map() }));
  let count = 0;
  const S = opts.surface && opts.surface.indices && opts.surface.positions ? opts.surface : null, nr = S ? nearestOnShell(shell, S) : null;
  if (S) {   // the clean surface of the part, colored from the nearest shell triangle (and moved by the nearest shell node's displacement)
    const SV = S.positions, SI = S.indices, SP = new Float64Array(SV.length);
    for (let v = 0; v < SV.length / 3; v++) { const q = nr.vertNear[v]; for (let c = 0; c < 3; c++) SP[3 * v + c] = SV[3 * v + c] + off[c] * 1e3 + (disp ? k * disp[3 * q + c] * 1e3 : 0); }
    for (let t = 0; t < SI.length / 3; t++) {
      const e = nr.triNear[t]; if (tt && !(tt[e] <= opts.maxTime)) continue;
      const b = Math.min(n - 1, Math.max(0, Math.floor((tv[e] - r.lo) / (r.hi - r.lo) * n))), g = groups[Number.isFinite(b) ? b : 0];
      for (let c = 0; c < 3; c++) { const q = SI[3 * t + c]; let id = g.map.get(q); if (id === undefined) { id = g.pos.length / 3; g.map.set(q, id); g.pos.push(SP[3 * q], SP[3 * q + 1], SP[3 * q + 2]); } g.idx.push(id); }
      count++;
    }
  }
  for (let t = 0; t < (S ? 0 : tv.length); t++) {
    if (tt && !(tt[t] <= opts.maxTime)) continue;
    const b = Math.min(n - 1, Math.max(0, Math.floor((tv[t] - r.lo) / (r.hi - r.lo) * n))), g = groups[Number.isFinite(b) ? b : 0];
    for (let c = 0; c < 3; c++) {
      const q = shell.tris[3 * t + c]; let id = g.map.get(q);
      if (id === undefined) { id = g.pos.length / 3; g.map.set(q, id); g.pos.push(P[3 * q], P[3 * q + 1], P[3 * q + 2]); }
      g.idx.push(id);
    }
    count++;
  }
  const bodies = [], legend = [];
  groups.forEach((g, b) => {
    const color = colorAt(scheme, n === 1 ? 0 : b / (n - 1));
    legend.push({ lo: r.lo + (r.hi - r.lo) * b / n, hi: r.lo + (r.hi - r.lo) * (b + 1) / n, color });
    if (g.idx.length) bodies.push({ name: 'band ' + (b + 1), color, mesh: { positions: g.pos, indices: g.idx } });
  });
  return { bodies, legend, lo: r.lo, hi: r.hi, min: r.min, max: r.max, unit: d.unit, triangles: count, scale: k };
}
/** Fill animation: `frames` times from 0 to the last front time; frame(i) is a contour of the triangles reached by then, colored by arrival time. */
export function fillAnimation(shell, field, opts = {}) {
  const d = display(field), r = rangeOf(d.values);
  if (!r) return null;
  const n = opts.frames || 12, times = []; for (let i = 1; i <= n; i++) times.push(r.min + (r.max - r.min) * i / n);
  return { times, unit: d.unit, frame: (i) => contour(shell, field, { ...opts, lo: r.min, hi: r.max, time: field.where === 'node' ? d.values : d.values, timeWhere: field.where, maxTime: times[Math.min(n - 1, Math.max(0, i))] }) };
}
/** Value at the node nearest to p (mm) for a field: { value, unit, node, distance (mm) }. */
export function probe(shell, field, p) {
  const X = shell.nodes, nn = X.length / 3, d = display(field);
  let best = 0, bd = Infinity;
  for (let i = 0; i < nn; i++) { const q = Math.hypot(X[3 * i] * 1e3 - p[0], X[3 * i + 1] * 1e3 - p[1], X[3 * i + 2] * 1e3 - p[2]); if (q < bd) { bd = q; best = i; } }
  let v;
  if (field.where === 'node') v = d.values[best]; else { let s = 0, c = 0; for (let t = 0; t < shell.tris.length / 3; t++) for (let k = 0; k < 3; k++) if (shell.tris[3 * t + k] === best) { s += d.values[t]; c++; } v = c ? s / c : NaN; }
  return { value: v, unit: d.unit, node: best, distance: bd };
}
/** XY curves a result holds: arrays named curves[] = { id, x, y, xUnit, yUnit } anywhere under a phase. */
export function curvesOf(result) {
  const out = [];
  for (const [phase, body] of Object.entries(result || {})) {
    if (!body || typeof body !== 'object') continue;
    const list = Array.isArray(body.curves) ? body.curves : [];
    for (const c of list) if (c && isArr(c.x) && isArr(c.y) && c.x.length === c.y.length) out.push({ id: phase + '.' + (c.id || 'curve'), x: c.x, y: c.y, xUnit: c.xUnit || 's', yUnit: c.yUnit || '' });
  }
  return out;
}
/** Filled area (percent of the shell's area) against time, from the arrival times - always available when a fill result exists. */
export function fillProgress(shell, frontTime, points = 40) {
  const nt = shell.tris.length / 3, area = shell.area, T = new Float64Array(nt);
  let tot = 0, tmax = 0;
  for (let t = 0; t < nt; t++) { T[t] = (frontTime[shell.tris[3 * t]] + frontTime[shell.tris[3 * t + 1]] + frontTime[shell.tris[3 * t + 2]]) / 3; tot += area[t]; if (Number.isFinite(T[t])) tmax = Math.max(tmax, T[t]); }
  const x = [], y = [];
  for (let i = 0; i <= points; i++) { const tm = tmax * i / points; let a = 0; for (let t = 0; t < nt; t++) if (T[t] <= tm) a += area[t]; x.push(tm); y.push(tot ? 100 * a / tot : 0); }
  return { id: 'fill.progress', x, y, xUnit: 's', yUnit: '%' };
}
/** A small SVG for one curve (the panel draws it; the report embeds it). */
export function curveSvg(c, { w = 320, h = 140 } = {}) {
  const xs = Array.from(c.x), ys = Array.from(c.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad = 28;
  const sx = (v) => pad + (x1 > x0 ? (v - x0) / (x1 - x0) : 0) * (w - pad - 6), sy = (v) => h - 18 - (y1 > y0 ? (v - y0) / (y1 - y0) : 0) * (h - 28);
  const pts = xs.map((v, i) => sx(v).toFixed(1) + ',' + sy(ys[i]).toFixed(1)).join(' ');
  const f = (v) => (Math.abs(v) >= 1000 || (v !== 0 && Math.abs(v) < 0.01) ? v.toExponential(1) : String(+v.toPrecision(3)));
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img"><rect width="' + w + '" height="' + h + '" fill="none" stroke="#8884"/>'
    + '<polyline fill="none" stroke="#2a8bd0" stroke-width="1.5" points="' + pts + '"/><g font-size="9" fill="currentColor"><text x="' + pad + '" y="' + (h - 5) + '">' + f(x0) + '</text><text x="' + (w - 6) + '" y="' + (h - 5) + '" text-anchor="end">' + f(x1) + ' ' + c.xUnit + '</text>'
    + '<text x="2" y="' + (h - 18) + '">' + f(y0) + '</text><text x="2" y="12">' + f(y1) + ' ' + c.yUnit + '</text></g></svg>';
}
