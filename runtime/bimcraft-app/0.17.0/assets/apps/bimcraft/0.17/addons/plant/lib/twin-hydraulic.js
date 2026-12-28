/* SPDX-License-Identifier: Apache-2.0 */
/**
 * twin-hydraulic.js — FX.1356: the pressure and flow solver of the process twin. DOM-free. The plant graph is turned into a network and solved with the
 * process piping solver (process/equip/network.js: global gradient method, Darcy-Weisbach friction), water at 20 C. A screening calculation, to be
 * checked by an engineer.
 *
 *   solveHydraulics(structure, { valves, pumps, levels }, settings, geometry) → { ok, flows Map line → m3/h (signed from → to), pressures { line: bar gauge },
 *                                                                               velocity { line: m/s }, pumps { tag: { q, head } }, assumed [codes] }
 *     geometry: { nozzles: { "TAG/nozzle": [x, y, z mm] }, runs: { guid: [[x, y, z mm]…] } } (both optional)
 *
 * What it assumes, and reports in `assumed` when used: tanks and vessels are open to the atmosphere; a line end on no nozzle opens to the atmosphere;
 * a line with no size is 100 mm, with no length 10 m; other equipment adds no loss; a stopped pump and a shut valve pass nothing.
 */
import { solveNetwork, G } from '../../../process/equip/network.js';
import { insideDiameter } from '../../../process/hydraulics.js';

export const HYD_DEFAULTS = { pumpShutoff: 30, pumpFlow: 40, pumpHead: 22, tankHeight: 3 };   // m, m3/h, m, m
const ATM = 101325, RHO = 998, MU = 1.0e-3;
const TANKISH = new Set(['tank', 'vessel']);

export function cleanHydraulic(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const pos = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.min(Number(v), 1e5) : d);
  const out = {};
  for (const [k, d] of Object.entries(HYD_DEFAULTS)) out[k] = pos(r[k], d);
  if (out.pumpHead >= out.pumpShutoff) out.pumpHead = out.pumpShutoff * 0.75;   // a falling curve: the rated head is under the head at no flow
  return out;
}

/** Elbows of a run: one for each change of direction over 30 degrees. */
export function bendsOf(points) {
  let n = 0;
  for (let i = 1; i + 1 < (points || []).length; i++) {
    const a = points[i].map((v, k) => v - points[i - 1][k]), b = points[i + 1].map((v, k) => v - points[i][k]);
    const la = Math.hypot(...a), lb = Math.hypot(...b);
    if (la > 1 && lb > 1 && (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / la / lb < Math.cos(Math.PI / 6)) n++;
  }
  return n;
}

const isSuction = (nz, name) => (nz && nz.flow ? nz.flow === 'SINK' : /suc|in\b|inlet/i.test(name || ''));

export function solveHydraulics(S, state = {}, settings = {}, geometry = {}) {
  const cfg = cleanHydraulic(settings), valves = state.valves || new Map(), pumps = state.pumps || new Map(), levels = state.levels || new Map();
  const equip = new Map(S.equipment.map((e) => [e.tag, e])), assumed = new Set();
  const nozP = (end) => (end ? geometry.nozzles?.[end.equip + '/' + end.nozzle] : null);
  const zOfTag = (tag) => {
    const zs = Object.entries(geometry.nozzles || {}).filter(([k]) => k.startsWith(tag + '/')).map(([, p]) => (p[2] || 0) / 1000);
    return zs.length ? Math.min(...zs) : 0;
  };
  const nodes = new Map(), links = [], lineEnds = new Map(), pumpSides = new Map();
  const node = (id, z, fixed) => { if (!nodes.has(id)) nodes.set(id, { id, z, ...(fixed ? { P: ATM } : {}) }); return id; };
  const endNode = (line, end, which) => {
    const pts = geometry.runs?.[line.run];
    const runZ = pts && pts.length ? ((which === 'from' ? pts[0] : pts[pts.length - 1])[2] || 0) / 1000 : 0;
    const e = end && equip.get(end.equip);
    if (!e) { assumed.add('open-end'); return node('open:' + line.number + ':' + which, runZ, true); }
    const p = nozP(end), z = p ? (p[2] || 0) / 1000 : runZ;
    if (TANKISH.has(e.kind)) {
      // open to the air: the head is the surface, or the nozzle when it is above the surface
      const surface = zOfTag(e.tag) + (levels.get(e.tag) ?? 0.5) * cfg.tankHeight;
      return node('tank:' + e.tag + ':' + end.nozzle, Math.max(surface, z), true);
    }
    if (e.kind === 'pump') {
      const side = isSuction((e.nozzles || []).find((n) => n.name === end.nozzle), end.nozzle) ? 'in' : 'out';
      const id = node('pump:' + e.tag + ':' + side, z, false);
      pumpSides.set(e.tag, { ...(pumpSides.get(e.tag) || { z }), [side]: id });
      return id;
    }
    return node('eq:' + e.tag, z, false);
  };
  for (const line of S.lines) {
    let from = endNode(line, line.from, 'from');
    const to = endNode(line, line.to, 'to');
    let D = insideDiameter(line.size);
    if (!D) { D = 0.1; assumed.add('size'); }
    let L = (Number(line.length) || 0) / 1000;
    if (!(L > 0)) { L = 10; assumed.add('length'); }
    const parts = [];
    let shut = false;
    for (const v of S.items.filter((i) => i.cls === 'valve' && i.line === line.id)) {
      const open = valves.get(v.tag) ?? 1;
      if (open <= 0) { shut = true; continue; }
      const mm = D * 1000, control = v.kind === 'control';
      const mid = node('mid:' + line.number + ':' + v.tag, nodes.get(from).z, false);
      links.push({ id: 'v:' + v.tag, a: from, b: mid, kind: 'cvalve', D, L: 0, Kv: (control ? 0.016 : 0.04) * mm * mm, charact: control ? 'equal' : 'linear', opening: open, line: line.number });
      parts.push('v:' + v.tag); from = mid;
    }
    const pts = geometry.runs?.[line.run];
    links.push({ id: 'l:' + line.number, a: from, b: to, kind: 'pipe', D, L, fittings: { elbow90: bendsOf(pts) }, K: 1, line: line.number, shut });
    lineEnds.set(line.number, { link: 'l:' + line.number, first: parts.length ? links.find((l) => l.id === parts[0]).a : from, to });
  }
  // the pumps: a side with no line opens to the atmosphere
  for (const e of S.equipment.filter((x) => x.kind === 'pump')) {
    const s = pumpSides.get(e.tag);
    if (!s) continue;
    for (const side of ['in', 'out']) if (!s[side]) { s[side] = node('open:' + e.tag + ':' + side, s.z, true); assumed.add('open-end'); }
    if (pumps.get(e.tag) !== false) links.push({ id: 'p:' + e.tag, a: s.in, b: s.out, kind: 'pump', D: 0.1, L: 0, curve: [[0, cfg.pumpShutoff], [cfg.pumpFlow / 3600, cfg.pumpHead]] });
  }
  // solve, then shut any line an empty tank would be drawn from, and solve again
  const shut = new Set(links.filter((l) => l.shut).map((l) => l.id));
  let res = null;
  for (let pass = 0; pass <= S.lines.length; pass++) {
    res = solveParts(nodes, links.filter((l) => !shut.has(l.id)));
    let changed = false;
    for (const line of S.lines) {
      const q = res.q.get('l:' + line.number) || 0;
      for (const [end, leaving] of [[line.from, q > 1e-7], [line.to, q < -1e-7]]) {
        if (leaving && end && TANKISH.has(equip.get(end.equip)?.kind) && (levels.get(end.equip) ?? 0.5) <= 0.001 && !shut.has('l:' + line.number)) { shut.add('l:' + line.number); changed = true; }
      }
    }
    if (!changed) break;
  }
  // under the vapor pressure of water at 20 C (about -0.99 bar gauge) the water boils: the figures there do not hold
  if ([...res.P.values()].some((p) => p - ATM < -98000)) assumed.add('vapor');
  const flows = new Map(), pressures = {}, velocity = {};
  const gauge = (id) => (res.P.has(id) ? (res.P.get(id) - ATM) / 1e5 : null);
  for (const line of S.lines) {
    const ends = lineEnds.get(line.number), id = ends.link, q = res.q.get(id) || 0, D = insideDiameter(line.size) || 0.1;
    flows.set(line.number, q * 3600);
    velocity[line.number] = Math.abs(q) / (Math.PI * D * D / 4);
    const ps = [gauge(ends.first), gauge(ends.to)].filter((v) => v !== null);
    pressures[line.number] = ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 0;
  }
  const duty = {};
  for (const [tag, s] of pumpSides) {
    const q = res.q.get('p:' + tag) || 0;
    duty[tag] = { q: q * 3600, head: res.q.has('p:' + tag) ? (res.head.get(s.out) || 0) - (res.head.get(s.in) || 0) : 0 };
  }
  return { ok: res.ok, flows, pressures, velocity, pumps: duty, assumed: [...assumed] };
}

/** Each connected part on its own; a part with no open point (no fixed pressure) carries no flow. */
function solveParts(nodes, links) {
  const root = new Map(), find = (a) => { while (root.has(a) && root.get(a) !== a) a = root.get(a); return a; };
  for (const l of links) for (const n of [l.a, l.b]) if (!root.has(n)) root.set(n, n);
  for (const l of links) root.set(find(l.a), find(l.b));
  const parts = new Map();
  for (const l of links) { const r = find(l.a); if (!parts.has(r)) parts.set(r, []); parts.get(r).push(l); }
  const q = new Map(), P = new Map(), head = new Map();
  let ok = true;
  for (const mine of parts.values()) {
    const ids = [...new Set(mine.flatMap((l) => [l.a, l.b]))], list = ids.map((id) => nodes.get(id));
    if (!list.some((n) => n.P != null)) continue;
    const r = solveNetwork({ fluid: { kind: 'liquid', rho: RHO, mu: MU }, nodes: list, links: mine }, { tol: 1e-7, maxIter: 300 });
    ok = ok && r.ok;
    for (const [id, l] of Object.entries(r.links)) q.set(id, Math.abs(l.Q) < 1e-7 ? 0 : l.Q);
    for (const [id, n] of Object.entries(r.nodes)) { P.set(id, n.P); head.set(id, n.P / (RHO * G) + (nodes.get(id).z || 0)); }
  }
  return { ok, q, P, head };
}
