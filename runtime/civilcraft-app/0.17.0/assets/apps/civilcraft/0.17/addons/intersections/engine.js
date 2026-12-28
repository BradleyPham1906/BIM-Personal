/* SPDX-License-Identifier: Apache-2.0 */
/**
 * engine.js — draws an at-grade intersection from its definition. No DOM, no canvas; it only talks to `tx` (api.civil, ADDONS-SPEC §5.8).
 *
 * The definition is the source of truth; what is drawn can always be made again from it. LENGTHS ARE METERS in it whatever the drawing uses.
 *   def = { format 1, type, name,
 *     roads: [alignment id, …]            the first gives the elevation where they meet; nothing else depends on the order
 *     at: { x, y } | null                 the crossing, in drawing units (roads can cross more than once)
 *     traffic: 'right' | 'left' | null    null = the project's setting
 *     approaches: [{ key, road (index), dir, lanes: { thru, left, right, out }, section: { lane, median, shoulder, gutter, curb, walk, slope, bay, taper, merge } }]
 *     zones: [{ key, between: [key, key], radius, curve 1 | 2 | 3 centers, flat (times the radius), shift }]      one per pair of neighbors, any number
 *     beyond (road drawn past the curves), model 'center' | 'edge', template, clip, vehicle,
 *     show: { offsets, stations }, pack: { id, name, edition, source }, frame: { unit, crs } }
 *   Later phases add keys beside these (vertical: grading mode; islands; checks); keys this version does not know are kept.
 *
 *   resolve(tx, t, def, type, preset) → { def (approaches and zones matched to the roads as they are now), around, at, angle }
 *   build(tx, t, def, type, preset) → { angle, approaches: [{ key, name, sta, bearing, reach }] }
 */
import { meeting, around, sideOf, sgn, lanesOf, inSide } from './parts/approaches.js';
import { halves, rows, join, half } from './parts/edges.js';
import { returnSpec } from './parts/returns.js';
import { cornerIsland, medianIsland } from './parts/islands.js';
import { drawnIslands } from './parts/site.js';
import { way } from './parts/way.js';
import { gradingOf, gradeField, pointPlace } from './grading.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const clone = (v) => JSON.parse(JSON.stringify(v));
export const pairOf = (a, b) => [a, b].sort().join('-');
export const newApproach = (key, road, dir, preset) => ({ key, road, dir, lanes: { thru: 1, left: 0, right: 0, out: 1 }, section: { lane: preset.lane, median: preset.median, shoulder: preset.shoulder, gutter: preset.gutter, curb: preset.curb, walk: preset.walk, slope: preset.slope, bay: preset.bay, taper: preset.taper, merge: preset.merge } });
export const newZone = (key, between, preset) => ({ key, between, radius: preset.radius, curve: 1, flat: 3, shift: preset.lane / 4 });

export function resolve(tx, t, given, type, preset, k = 1) {
  const def = clone(given), m = meeting(tx, t, def.roads, def.at, k), ways = type.ways(tx, t, m, k);
  def.at = { x: m.x, y: m.y };
  const had = def.approaches || [], used = new Set(had.map((a) => a.key));
  const free = () => { const c = [...LETTERS].find((x) => !used.has(x)); used.add(c); return c; };
  const list = ways.map((w) => { const road = def.roads.indexOf(w.line), a = had.find((q) => q.road === road && q.dir === w.dir); return { way: w, a: a || newApproach(null, road, w.dir, preset) }; });
  for (const q of list) if (!q.a.key) q.a.key = free();
  def.approaches = list.map((q) => q.a);
  const ring = around(list.map((q) => ({ ...q.way, key: q.a.key, def: q.a }))), zones = def.zones || [], taken = new Set(zones.map((z) => z.key));
  def.zones = [];
  for (const a of ring) {
    if (a.next === a.mate) continue;   // the road runs on: no opening on this side
    const has = zones.find((z) => pairOf(...z.between) === pairOf(a.key, a.next));
    let key = has?.key;
    if (!key) { let n = 1; while (taken.has('Z' + n)) n++; key = 'Z' + n; taken.add(key); }
    def.zones.push({ corner: 'plain', turnw: k === 1 ? 5 : 16 * k, gap: k === 1 ? 0.6 : 2 * k, nose: k === 1 ? 0.5 : 1.5 * k, ...(has || newZone(key, [a.key, a.next], preset)) });
  }
  return { def, ring, at: def.at, angle: m.angle, roads: m.roads };
}

export function build(tx, t, given, type, preset, { traffic = 'right', k = 1 } = {}) {
  const start = clone(given);
  start.roads = start.roads.map((id) => (/^f\d/.test(id) ? tx.alignmentFrom(id) : id));
  const { def, ring, at, angle, roads } = resolve(tx, t, start, type, preset, k), u = (v) => Math.round((v / k) * 1e9) / 1e9;   // meters → drawing units
  const by = Object.fromEntries(ring.map((a) => [a.key, a])), T = def.traffic || traffic, X = { x: at.x, y: at.y }, name = def.name;
  for (const a of ring) {
    a.lanes = a.def.lanes; a.section = Object.fromEntries(Object.entries(a.def.section).map(([q, v]) => [q, q === 'slope' ? v : u(v)]));
    const L = lanesOf(a.lanes, T);
    if (L.thru + L.cross + L.curb < 1) tx.fail(t('err.nolane', { leg: a.key }));
    if (!(a.section.lane > 0)) tx.fail(t('err.lane', { leg: a.key }));
  }
  for (const a of ring) if (a.next !== a.mate) {
    const deg = Math.round((a.gap * 180) / Math.PI);
    if (deg < 15) tx.fail(t('err.flat', { a: a.key, b: a.next, deg })); if (deg > 170) tx.fail(t('err.wide', { a: a.key, b: a.next, deg }));
  }
  for (const a of ring) a.half = halves(a, a.mate ? by[a.mate] : null, T, { l: a.next !== a.mate, r: a.prev !== a.mate });
  // each side of each approach; a closed side is one line shared with the road beyond
  const sides = [];
  for (const a of ring) for (const lr of ['l', 'r']) {
    const nb = lr === 'l' ? a.next : a.prev, closed = nb === a.mate && !!a.mate, S = sideOf(a, lr);
    const have = closed && sides.find((q) => q.closed && q.line === a.line && q.S === S);
    if (have) { have.of.push([a, lr]); a[lr] = have; continue; }
    const q = { line: a.line, S, closed, of: [[a, lr]] }; sides.push(q); a[lr] = q;
  }
  for (const q of sides) { q.keys = q.of.map(([a]) => a.key).sort().join(''); q.tag = q.keys + ':' + q.S; }
  const back = (a, n) => a.section.gutter * (n > 0) + a.section.curb * (n > 1) + a.section.walk * (n > 2);   // behind the pavement edge: 1 gutter, 2 curb, 3 sidewalk
  const LAYERS = [['gutter', 1], ['curb', 2], ['walk', 3]], has = (a, w) => a.section[w] > 1e-9;
  const label = (q) => ({ name, leg: q.keys, side: t('side.' + q.S) }), show = def.show?.offsets !== false, stn = def.show?.stations === true;
  const edgeRec = (q, d, title) => { const [a, lr] = q.of[0]; return { name: title, parent: q.line, hz: [{ sta: a.sta, off: sgn(q.S) * (a.half[lr].near + d) }], on: show, stn }; };
  const cross = (q) => [{ sta: 0, slope: -sgn(q.S) * q.of[0][0].section.slope }];

  // 1. pavement edges at their full width at the crossing, then the curves that join them
  for (const q of sides) q.id = tx.offsetAlignment('edge:' + q.tag, { ...edgeRec(q, 0, t('n.edge', label(q))), vt: cross(q) });
  const zone = {};
  for (const a of ring) if (a.next !== a.mate) {
    const b = by[a.next], z = def.zones.find((q) => pairOf(...q.between) === pairOf(a.key, b.key)), main = b.line === def.roads[0] ? [b, 'r', a, 'l'] : [a, 'l', b, 'r'];
    const [p, pl, q, ql] = main, sp = returnSpec(z, u);
    const id = tx.curveReturn('return:' + z.key, { name: t('n.return', { name, zone: z.key }), a: p[pl].id, sa: p[pl].S, b: q[ql].id, sb: q[ql].S, near: X, ...sp, stn });
    zone[z.key] = { z, p, pl, q, ql, id }; a.zl = zone[z.key]; b.zr = zone[z.key];
  }
  const endOf = (Z, a) => (Z.p === a ? 'start' : 'end');
  const plan = def.roads.some((id) => { const L = tx.line(id); return L.elevationAt((L.start + L.end) / 2) === null; });   // no design profile: horizontal only
  const grading = gradingOf(def), graded = !plan && grading.mode !== 'all' && (grading.mode !== 'points' || grading.points.length > 0);
  // 2. how far each approach is drawn: past its curves, its bays and its tapers
  for (const a of ring) {
    const L = tx.line(a.line), Zs = [a.zl, a.zr].filter(Boolean);
    a.ends = Zs.map((Z) => [Z.id, endOf(Z, a)]);
    a.stop = Math.max(...Zs.map((Z) => { const e = tx.returnEnd(Z.id, endOf(Z, a)), s = L.stationOffset(e.x, e.y); return s ? (s.sta - a.sta) * a.dir : 0; }));
    if (!(a.stop > 0)) tx.fail(t('err.corner', { leg: a.key }));
    a.run = 0;
    for (const lr of ['l', 'r']) { const h = a.half[lr]; if (Math.abs(h.near - h.far) > 1e-9) { if (h.bay && !(a.section.taper > 0)) tx.fail(t('err.taper', { leg: a.key })); if (!h.bay && !(a.section.merge > u(0.1))) tx.fail(t('err.taper', { leg: a.key })); a.run = Math.max(a.run, h.bay ? a.section.bay + a.section.taper : a.section.merge); } }
    a.reach = a.stop + Math.max(a.run, u(def.beyond || 0), graded ? u(grading.blend) : 0);
    if (a.reach > a.len + 1e-6) tx.fail(t('err.short', { leg: a.key, name: L.name, need: Math.ceil(a.reach), have: Math.max(0, Math.floor(a.len)) }));
    a.limit = a.run ? { x: a.other, near: X, d: a.dir * a.reach } : { opp: a.ends, pick: a.dir > 0 ? 'max' : 'min', d: a.dir * (a.reach - a.stop) };
    a.hold = { x: a.other, near: X, d: a.dir * a.stop };
  }
  // 3. bays and tapers into the tables, and each line drawn only where it is used
  const slack = u(0.05);   // the curb return ends on a straight piece, never on the bend itself
  const tieOf = (a) => ({ x: a.other, near: X, sta: a.sta });
  const table = (q, d) => join(...q.of.map(([a, lr]) => { const h = a.half[lr]; return rows(a, h.near + d(a), h.far + d(a), a.stop + (h.bay ? a.section.bay : slack), h.bay ? a.section.taper : a.section.merge - slack, lr); }));
  const span = (q, rt) => { if (q.closed) { const lo = q.of.find(([a]) => a.dir < 0)[0], hi = q.of.find(([a]) => a.dir > 0)[0]; return { from: lo.limit, to: hi.limit }; } const [a, lr] = q.of[0], Z = lr === 'l' ? a.zl : a.zr, id = rt || Z.id; return { from: { opp: [[id, endOf(Z, a)]], pick: 'min' }, to: a.limit }; };
  const dress = (id, q, d, rt) => { const hz = table(q, d); tx.setOffsets(id, hz, hz.length > 1 ? tieOf(q.of[0][0]) : null); tx.limit(id, span(q, rt)); };
  for (const q of sides) dress(q.id, q, () => 0);
  // 4. gutter, curb and sidewalk lines behind the edges and round the corners
  const extra = [];
  for (const [w, n] of LAYERS) {
    const L = {};
    for (const q of sides) if (q.of.some(([a]) => has(a, w))) { L[q.tag] = tx.offsetAlignment(w + ':' + q.tag, { ...edgeRec(q, back(q.of[0][0], n), t('n.' + w, label(q))), vt: cross(q) }); extra.push(L[q.tag]); }
    const rt = {};
    for (const Z of Object.values(zone)) {
      const ea = L[Z.p[Z.pl].tag], eb = L[Z.q[Z.ql].tag];
      if (!ea || !eb) continue;
      const d = Math.max(back(Z.p, n), back(Z.q, n)), sp = returnSpec(Z.z, u, d);
      if (!(Math.min(...sp.r) > 1e-3)) tx.fail(t('err.back', { zone: Z.z.key }));
      rt[Z.z.key] = tx.curveReturn(w + ':' + Z.z.key, { name: t('n.r' + w, { name, zone: Z.z.key }), a: ea, sa: Z.p[Z.pl].S, b: eb, sb: Z.q[Z.ql].S, near: X, ...sp, stn }); extra.push(rt[Z.z.key]);
    }
    for (const q of sides) if (L[q.tag]) { const [a, lr] = q.of[0], Z = lr === 'l' ? a.zl : a.zr; dress(L[q.tag], q, (x) => back(x, n), q.closed ? null : rt[Z.z.key]); }
  }
  // 5. the middle of each turn lane, and the sides of a median
  for (const a of ring) {
    const L = lanesOf(a.lanes, T), lr = inSide(T), S = sideOf(a, lr), cut = (to) => ({ from: a.hold, to });
    const turn = (hand, i, off) => { const id = tx.offsetAlignment('turn:' + a.key + ':' + hand + ':' + i, { name: t('n.turn.' + hand, { name, leg: a.key, n: i }), parent: a.line, hz: [{ sta: a.sta, off: sgn(S) * off }], vt: [{ sta: 0, slope: -sgn(S) * a.section.slope }], on: show, stn }); tx.limit(id, cut({ x: a.other, near: X, d: a.dir * (a.stop + a.section.bay) })); extra.push(id); };
    if ((L.cross || L.curb) && !(a.section.bay > 0)) tx.fail(t('err.taper', { leg: a.key }));
    for (let i = 1; i <= L.cross; i++) turn(T === 'left' ? 'right' : 'left', i, half(a.section) + (i - 0.5) * a.section.lane);
    for (let i = 1; i <= L.curb; i++) turn(T === 'left' ? 'left' : 'right', i, half(a.section) + (L.cross + L.thru + i - 0.5) * a.section.lane);
    if (a.section.median > 0 && a.reach - a.stop > 1e-6) for (const s of ['L', 'R']) { const id = tx.offsetAlignment('median:' + a.key + ':' + s, { name: t('n.median', { name, leg: a.key, side: t('side.' + s) }), parent: a.line, hz: [{ sta: a.sta, off: sgn(s) * half(a.section) }], vt: [{ sta: 0, slope: -sgn(s) * a.section.slope }], on: show, stn }); tx.limit(id, cut(a.limit)); extra.push(id); }
  }
  // the turning roadway beside a corner island
  const isles = [];
  for (const Z of Object.values(zone)) if (Z.z.corner === 'island' || Z.z.corner === 'slip') {
    const leg = (a, lr) => { const L = lanesOf(a.lanes, T), s = a.section, come = lr === inSide(T), e = (come ? half(s) + (L.cross + L.thru) * s.lane : a.half[lr].near - s.shoulder) + u(Z.z.gap); return { W: way(tx, a.line, a.sta, a.dir), e: lr === 'l' ? e : -e }; };
    const w = u(Z.z.turnw), C = cornerIsland(tx, { curve: Z.id, w, nose: u(Z.z.nose), p: leg(Z.p, Z.pl), q: leg(Z.q, Z.ql), far: Math.max(Z.p.stop, Z.q.stop) + w }), key = Z.z.key;
    if (Z.z.corner === 'slip') for (const [what, pis] of [['inner', C.inner], ['middle', C.middle]]) if (pis) extra.push(tx.path('slip:' + key + ':' + what, { name: t('n.slip.' + what, { name, zone: key }), pis, on: show, stn }));
    if (C.island) isles.push({ role: 'island:' + key, name: t('n.isle', { name, zone: key }), pts: C.island }); else tx.note(t('note.corner', { zone: key }));
  }
  if (def.medians) for (const a of ring) if (a.section.median > 0 && a.reach - a.stop > u(3)) isles.push({ role: 'island:median:' + a.key, name: t('n.medisle', { name, leg: a.key }), pts: medianIsland(way(tx, a.line, a.sta, a.dir), a.stop + u(1), a.reach - u(0.5), a.section.median) });
  // 6. the corridor: centerlines, edges, curves and the ruled lines across the ends
  const members = [], keep = [], main = def.roads[0], mine = (line) => ring.filter((a) => a.line === line);
  const edgeOnly = def.model === 'edge' && type.edge && mine(main).length === 2 && ring.length === 3, stem = edgeOnly ? ring.find((a) => a.line !== main) : null;
  const open = edgeOnly ? sides.filter((q) => q.line === main && !q.closed)[0].S : null;
  let base = main, baseW = 0;
  if (edgeOnly) {   // the first road's own corridor keeps running: this one stops at the edge of its lanes
    baseW = Math.min(...mine(main).map((a) => { const h = a.half[sideOf(a, 'l') === open ? 'l' : 'r']; return Math.min(h.near, h.far); }));
    base = tx.offsetAlignment('through', { name: t('n.through', { name }), parent: main, hz: [{ sta: roads[0].sta, off: sgn(open) * baseW }], vt: [{ sta: 0, slope: -sgn(open) * mine(main)[0].section.slope }], on: show, stn });
  }
  const crown = {};   // graded: a road's own line cannot take new elevations (its profile is the road's), so its crown gets a line of its own
  for (const [i, line] of def.roads.entries()) {
    const w = mine(line), lo = w.find((a) => a.dir < 0), hi = w.find((a) => a.dir > 0), at0 = { x: line === main ? w[0].other : base, near: X };
    const span0 = { from: lo ? lo.limit : at0, to: hi ? hi.limit : at0 };
    if (graded && !(line === main && (edgeOnly || grading.mode === 'first'))) {
      crown[line] = tx.offsetAlignment('crown:' + i, { name: t('n.crown', { name, road: roads.find((r) => r.line === line).name }), parent: line, hz: [{ sta: w[0].sta, off: 0 }], on: show, stn });
      tx.limit(crown[line], span0);
      members.push({ kind: 'offset', id: crown[line], ...span0 });
    } else members.push({ kind: 'offset', id: line === main ? base : line, ...span0, ...(line === main || graded ? {} : { meet: base }) });
  }
  for (const q of sides) { if (edgeOnly && q.line === main && q.S !== open) { keep.push(q.id); continue; } members.push({ kind: 'offset', id: q.id, ...span(q) }); }
  for (const Z of Object.values(zone)) members.push({ kind: 'curve', id: Z.id });
  for (const a of ring) for (const lr of ['l', 'r']) {
    const on1 = a.line === main, S = sideOf(a, lr), h = a.half[lr];
    if (edgeOnly && on1 && (S !== open || !(Math.abs((a.run ? h.far : h.near) - baseW) > 1e-6))) continue;
    members.push({ kind: 'line', id: tx.ruledLine('end:' + a.key + ':' + S, { name: t('n.end', { name, leg: a.key, side: t('side.' + S) }), a: { on: crown[a.line] || (on1 ? base : a.line), at: a.limit }, b: { on: a[lr].id, at: a.limit } }) });
  }
  for (const id of [...keep, ...extra]) members.push({ kind: /^rt/.test(id) ? 'curve' : 'offset', id, plan: true });
  if (graded && grading.mode === 'points') for (const [i, q] of grading.points.entries()) {   // a vertex in the surface where the elevation is given
    const P = pointPlace(tx, ring, q, u);
    if (!P) tx.fail(t('err.point.off', { n: i + 1 }));
    const z = u(q.z), h = u(0.1);
    members.push({ kind: 'line', id: tx.feature('control:' + i, { name: t('n.control', { name, n: i + 1 }), pts: [{ x: P.x - h, y: P.y, z }, { x: P.x, y: P.y, z }, { x: P.x + h, y: P.y, z }] }) });
  }
  tx.corridor({ name, members, plan, about: { type: def.type, traffic: T, vehicle: def.vehicle || '' } });
  if (!plan && def.template) tx.terrainTemplate({ name, tpl: def.template });
  if (!plan && def.clip) tx.clip({ name, alignments: edgeOnly ? [stem.line] : def.roads });
  if (graded) { const field = gradeField({ grading, ring, main, at, u, tx, fail: (k, v) => tx.fail(t(k, v)) }); if (field) tx.grade(field); }
  for (const q of isles) if (!tx.island(q.role, q)) tx.note(t('note.island', { name: q.name }));
  tx.define(def, [...def.roads, ...drawnIslands(tx, t, def)]);
  return { angle, approaches: ring.map((a) => ({ key: a.key, name: roads.find((r) => r.line === a.line).name, sta: a.sta, bearing: a.bearing, ux: a.ux, uy: a.uy, reach: a.reach, stop: a.stop, line: a.line, dir: a.dir, lanes: a.lanes, section: a.section, half: { l: a.half.l.near, r: a.half.r.near } })), traffic: T, main: def.roads[0], at, plan, zones: def.zones };
}
