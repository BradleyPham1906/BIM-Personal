/* SPDX-License-Identifier: Apache-2.0 */
/**
 * sweep.js — the turning movements of an intersection and whether a design vehicle fits them. No DOM; the vehicle is driven by the app
 * (api.civil.sweep). Approaches are taken as straight near the crossing. All lengths in drawing units.
 *   movements(value) → [{ id 'A-C', from, to, turn 'left' | 'right' | 'thru' }]
 *   pathOf(value, move, vehicle, extra) → [{x, y}] the line the front axle follows
 *   clearance(value, move, ring, swept) → { wheels, body (least distance inside the pavement edge, negative = outside), over (how far across the centerline) }
 */
const byKey = (v, k) => v.approaches.find((a) => a.key === k);
const flow = (v) => (v.traffic === 'left' ? -1 : 1);   // incoming traffic is on the approach's outward left (1) or right (-1)
const count = (a) => a.lanes.thru + a.lanes.left + a.lanes.right;

export function movements(v) {
  const out = [];
  for (const a of v.approaches) for (const b of v.approaches) {
    if (a === b || !count(a) || !(b.lanes.out > 0)) continue;
    const dx = -a.ux, dy = -a.uy, th = Math.atan2(dx * b.uy - dy * b.ux, dx * b.ux + dy * b.uy) * 180 / Math.PI;
    if (Math.abs(th) > 172) continue;   // a U-turn
    out.push({ id: a.key + '-' + b.key, from: a.key, to: b.key, turn: Math.abs(th) < 35 ? 'thru' : th > 0 ? 'left' : 'right' });
  }
  return out;
}

export function pathOf(v, move, vehicle, extra) {
  const a = byKey(v, move.from), b = byKey(v, move.to), f = flow(v), X = v.at;
  const curbTurn = move.turn === (f > 0 ? 'right' : 'left');
  const med = (q) => (q.section.median || 0) / 2, n = (q) => ({ x: -q.uy, y: q.ux });
  // which lane, counted from the centerline
  const turnLanes = f > 0 ? { curb: a.lanes.right, cross: a.lanes.left } : { curb: a.lanes.left, cross: a.lanes.right };
  const inLane = move.turn === 'thru' ? turnLanes.cross + 0.5 : curbTurn ? Math.max(0.5, turnLanes.cross + a.lanes.thru + turnLanes.curb - 0.5) : 0.5;
  const outLane = curbTurn ? b.lanes.out - 0.5 : 0.5;
  const ei = (med(a) + inLane * a.section.lane) * f, eo = -(med(b) + outLane * b.section.lane) * f;
  const P1 = { x: X.x + n(a).x * ei, y: X.y + n(a).y * ei }, P2 = { x: X.x + n(b).x * eo, y: X.y + n(b).y * eo };
  const lead = vehicle.wheelbase + vehicle.front + vehicle.trailers.reduce((s, q) => s + q.wheelbase, 0);
  const at = (P, q, d) => ({ x: P.x + q.ux * d, y: P.y + q.uy * d });
  const far1 = a.reach + lead, far2 = b.reach + lead + extra;
  const den = a.ux * b.uy - a.uy * b.ux;
  if (Math.abs(den) < 0.05) return [at(P1, a, far1), at(P1, a, a.stop), at(P2, b, b.stop), at(P2, b, far2)];
  const s = ((P2.x - P1.x) * b.uy - (P2.y - P1.y) * b.ux) / den, C = { x: P1.x + a.ux * s, y: P1.y + a.uy * s };   // the two lane lines meet
  const inner = Math.acos(Math.max(-1, Math.min(1, a.ux * b.ux + a.uy * b.uy)));   // angle between the two approaches
  const Rv = vehicle.wheelbase / Math.sin((vehicle.maxSteer * Math.PI) / 180);
  const zone = v.zones.find((z) => z.between.includes(a.key) && z.between.includes(b.key));
  const lane = a.section.lane;
  let R = curbTurn && zone ? zone.radiusU + Math.max(0, Math.min((f > 0 ? a.half.l : a.half.r) - Math.abs(ei), (f > 0 ? b.half.r : b.half.l) - Math.abs(eo))) : Math.max(a.stop, b.stop);
  R = Math.max(R, Rv * 1.02, lane);
  const T = R / Math.tan(inner / 2), T1 = at(C, a, T), T2 = at(C, b, T);
  const bis = { x: a.ux + b.ux, y: a.uy + b.uy }, bl = Math.hypot(bis.x, bis.y), h = R / Math.sin(inner / 2), O = { x: C.x + (bis.x / bl) * h, y: C.y + (bis.y / bl) * h };
  const a0 = Math.atan2(T1.y - O.y, T1.x - O.x);
  let d = Math.atan2(T2.y - O.y, T2.x - O.x) - a0;
  while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  const steps = Math.max(8, Math.ceil(Math.abs(d) * 36)), arc = [];
  for (let i = 0; i <= steps; i++) arc.push({ x: O.x + R * Math.cos(a0 + (d * i) / steps), y: O.y + R * Math.sin(a0 + (d * i) / steps) });
  const along = (p, q, P) => (p.x - P.x) * q.ux + (p.y - P.y) * q.uy;
  return [at(C, a, Math.max(T + 1, far1 - along(C, a, P1) + along(P1, a, P1))), ...arc, at(C, b, Math.max(T + 1, far2 - along(C, b, P2)))];
}

function inside(p, ring) {
  let c = false, d = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j], dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
    if ((a.y > p.y) !== (b.y > p.y) && p.x < a.x + (dx * (p.y - a.y)) / (b.y - a.y)) c = !c;
    const u = L ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L)) : 0;
    d = Math.min(d, Math.hypot(p.x - a.x - dx * u, p.y - a.y - dy * u));
  }
  return c ? d : -d;
}

export function clearance(v, move, ring, swept) {
  const X = v.at, ends = [byKey(v, move.from), byKey(v, move.to)], f = flow(v);
  const drawn = (p) => !ends.some((a) => (p.x - X.x) * a.ux + (p.y - X.y) * a.uy > a.reach - a.section.lane * 0.25 && Math.abs((p.x - X.x) * -a.uy + (p.y - X.y) * a.ux) < 3 * Math.max(a.half.l, a.half.r));
  const least = (paths) => { let m = Infinity; for (const P of paths) for (const p of P) if (drawn(p)) m = Math.min(m, inside(p, ring)); return m; };
  let over = 0;
  for (const P of swept.corners) for (const p of P) {
    if (!drawn(p)) continue;
    for (const [i, a] of ends.entries()) {
      const along = (p.x - X.x) * a.ux + (p.y - X.y) * a.uy;
      if (along <= a.stop) continue;
      const left = (p.x - X.x) * -a.uy + (p.y - X.y) * a.ux, wrong = (i === 0 ? -left : left) * f;   // past the centerline, on the other direction's side
      if (wrong > over && wrong < a.stop) over = wrong;
    }
  }
  const wheels = least(swept.wheels), body = least(swept.corners);
  return { wheels: Number.isFinite(wheels) ? wheels : null, body: Number.isFinite(body) ? body : null, over };
}
