

  /* ================= __acad3dV236: The layout view, the pure part =================
     docs/research/research-program-to-plan.md, its layout-methods.md, anthropocity-features.md and algorithms.md, and
     docs/work-orders/v236/SPEC.md. Rooms on a bay grid in two bands, small rooms clustered, the wall graph, corridors
     routed from user paths (direct legs, a spine, spurs), the stair, and the scorecard every study carries. Each
     function is a work order, added below as it is built; none uses another file's names. */
/* WO-01: the bay width with the least area error over the range (audited 2026-12-10: the defaults and the guards added;
   with no step the first pass never ended) */
function bimPlBayWidth(areas, depth, bmin, bmax, step) {
  var sum = 0, best = null, i, n, b, k, err;
  areas = areas || [];
  for (i = 0; i < areas.length; i++) sum += areas[i] > 0 ? areas[i] : 0;
  if (!(depth > 0) || !(sum > 0)) return null;
  if (!(bmin > 0)) bmin = 3;
  if (!(step > 0)) step = 0.3;
  if (!(bmax >= bmin)) bmax = bmin;
  for (n = 0; ; n++) {
    b = Math.round((bmin + n * step) * 1e6) / 1e6;
    if (b > bmax + 1e-9) break;
    k = []; err = 0;
    for (i = 0; i < areas.length; i++) { k.push(Math.max(1, Math.round(areas[i] / (b * depth)))); err += Math.abs(k[i] * b * depth - areas[i]); }
    err /= sum;
    if (best === null || err < best.error - 1e-12) best = { bay: b, bays: k, error: err };
  }
  return best;
}

/* WO-02: small rooms clustered with their most strongly linked earlier small room (the least strength), up to maxPer
   (audited 2026-12-10: the first pass took the weakest link, read the wrong cluster's size and used Array.find) */
function bimPlSmall(rooms, links, bay, depth, t, maxPer) {
  var lim, small = {}, of = {}, cl = [], i, j, r, L, o, st, best, bs, bid, c, x;
  if (!(t > 0)) t = 0.6;
  if (!(maxPer > 0)) maxPer = 3;
  lim = t * bay * depth;
  rooms = rooms || []; links = links || [];
  function strength(a, b) {
    var m = null, k, l, v;
    for (k = 0; k < links.length; k++) {
      l = links[k];
      if (!l || l.status === 'rejected') continue;
      if (!((l.a === a && l.b === b) || (l.a === b && l.b === a))) continue;
      v = typeof l.strength === 'number' ? l.strength : 2;
      if (m === null || v < m) m = v;
    }
    return m;
  }
  for (i = 0; i < rooms.length; i++) {
    r = rooms[i];
    if (!(r.area < lim)) { of[r.id] = cl.length; cl.push({ ids: [r.id], area: r.area, small: false }); continue; }
    best = -1; bs = null; bid = null;
    for (j = 0; j < i; j++) {
      o = rooms[j];
      if (!(o.area < lim)) continue;
      st = strength(r.id, o.id);
      if (st === null) continue;
      c = of[o.id];
      if (cl[c].ids.length >= maxPer) continue;
      if (bs === null || st < bs || (st === bs && String(o.id) < String(bid))) { bs = st; best = c; bid = o.id; }
    }
    if (best >= 0) { cl[best].ids.push(r.id); cl[best].area += r.area; of[r.id] = best; }
    else { of[r.id] = cl.length; cl.push({ ids: [r.id], area: r.area, small: true }); }
  }
  return cl;
}

/* WO-03: bimPlBands(units, bay, depth, corridor) - 40 lines */
function bimPlBands(units, bay, depth, corridor) {
  /* SPEC 5 WO-03, as written: side A takes units, in order, while its bays are below half the total (rounded up); the
     rest go to side B. K, the larger side's bays, sets the length. Side A runs from x = 0 rightwards in the band
     y 0 to depth; side B from x = L leftwards in the band depth + corridor to 2 depth + corridor. A unit's rooms are
     stacked across its band in proportion to their areas (1 each when missing or not above 0), the first by the
     corridor. Lengths rounded to the micrometre so that sums such as 6.8 + 3.75 read as written. */
  var total = 0, half, i, j, bA = 0, bB = 0, onA = true, sideA = [], sideB = [], rooms = [], K, L, x;
  function r6(v) { return Math.round(v * 1e6) / 1e6; }
  function stack(u, x0, y0, up) {
    var ids = u.ids || [], a = [], sum = 0, w = u.k * bay, y = y0, h, v;
    for (j = 0; j < ids.length; j++) { v = (u.areas && u.areas[j] > 0) ? u.areas[j] : 1; a.push(v); sum += v; }
    for (j = 0; j < ids.length; j++) {
      h = depth * a[j] / sum;
      if (up) { rooms.push({ id: ids[j], x: r6(x0), y: r6(y), w: r6(w), h: r6(h) }); y += h; }
      else { y -= h; rooms.push({ id: ids[j], x: r6(x0), y: r6(y), w: r6(w), h: r6(h) }); }
    }
  }
  for (i = 0; i < units.length; i++) total += units[i].k;
  half = Math.ceil(total / 2);
  for (i = 0; i < units.length; i++) {
    if (onA && bA < half) { sideA.push(units[i]); bA += units[i].k; }
    else { onA = false; sideB.push(units[i]); bB += units[i].k; }
  }
  K = Math.max(bA, bB); L = K * bay;
  x = 0;
  for (i = 0; i < sideA.length; i++) { stack(sideA[i], x, depth, false); x += sideA[i].k * bay; }   /* the first room by the corridor, at y = depth */
  x = L;
  for (i = 0; i < sideB.length; i++) { x -= sideB[i].k * bay; stack(sideB[i], x, depth + corridor, true); }
  return { rooms: rooms, length: r6(L), spare: [K - bA, K - bB], corridor: { x: 0, y: depth, w: r6(L), h: corridor } };
}
/* WO-04: the wall graph, corners and T-junctions, one edge per wall piece, exterior walls dearer */
function bimPlWallGraph(rects, ext) {
  if (!(ext > 0)) ext = 3;
  var v = [], vKey = {}, e = [], eKey = {}, cover = {}, roomV = {}, roomE = {}, all = [], i, s, c, id;
  function rd(n) { return Math.round(n * 1e6) / 1e6; }
  function corners(r) { return [[rd(r.x), rd(r.y)], [rd(r.x + r.w), rd(r.y)], [rd(r.x + r.w), rd(r.y + r.h)], [rd(r.x), rd(r.y + r.h)]]; }
  function vert(p) { var k = p[0] + ',' + p[1]; if (vKey[k] === undefined) { vKey[k] = v.length; v.push([p[0], p[1]]); } return vKey[k]; }
  function edge(a, b, len) {
    if (a > b) { var t = a; a = b; b = t; }
    var k = a + ',' + b;
    if (eKey[k] !== undefined) { cover[k]++; return eKey[k]; }
    eKey[k] = e.length; cover[k] = 1; e.push({ a: a, b: b, len: len, ext: true, cost: len * ext });
    return eKey[k];
  }
  for (i = 0; i < rects.length; i++) all = all.concat(corners(rects[i]));
  for (i = 0; i < rects.length; i++) {
    var cs = corners(rects[i]), ci = [];
    id = rects[i].id;
    for (c = 0; c < 4; c++) ci.push(vert(cs[c]));
    roomV[id] = ci.slice().sort(function (a, b) { return a - b; });
    roomE[id] = [];
    for (s = 0; s < 4; s++) {
      var p0 = cs[s], p1 = cs[(s + 1) % 4], ax = p0[0] === p1[0] ? 1 : 0, lo = Math.min(p0[ax], p1[ax]), hi = Math.max(p0[ax], p1[ax]);
      var dir = p1[ax] > p0[ax] ? 1 : -1, seen = {}, pts = [];
      for (c = 0; c < all.length; c++) {
        var q = all[c], k = q[0] + ',' + q[1];
        if (q[1 - ax] === p0[1 - ax] && q[ax] > lo && q[ax] < hi && !seen[k]) { seen[k] = true; pts.push(q); }
      }
      pts.sort(function (a, b) { return dir * (a[ax] - b[ax]); });
      var ids = [p0].concat(pts, [p1]).map(function (p) { return vert(p); });
      for (c = 0; c + 1 < ids.length; c++) roomE[id].push(edge(ids[c], ids[c + 1], Math.abs(v[ids[c + 1]][ax] - v[ids[c]][ax])));
    }
  }
  for (i = 0; i < e.length; i++) { e[i].ext = cover[e[i].a + ',' + e[i].b] <= 1; e[i].cost = e[i].len * (e[i].ext ? ext : 1); }
  for (id in roomE) roomE[id].sort(function (a, b) { return a - b; });
  return { v: v, e: e, roomV: roomV, roomE: roomE };
}
/* WO-05: Dijkstra by cost from every vertex of room `from` to the first vertex of room `to` taken */
function bimPlRoute(g, from, to, allowed) {
  var fv = g.roomV[from], tv = g.roomV[to], n = g.v.length, cost = [], done = [], pe = [], pv = [], adj = [], i, u;
  if (!fv || !fv.length || !tv || !tv.length) return null;
  for (i = 0; i < n; i++) { cost[i] = Infinity; done[i] = false; pe[i] = -1; adj[i] = []; }
  for (i = 0; i < fv.length; i++) cost[fv[i]] = 0;
  for (i = 0; i < g.e.length; i++) if (!allowed || allowed[i] !== undefined) { adj[g.e[i].a].push(i); adj[g.e[i].b].push(i); }
  for (;;) {
    u = -1;
    for (i = 0; i < n; i++) if (!done[i] && cost[i] < Infinity && (u < 0 || cost[i] < cost[u])) u = i;
    if (u < 0) return null;
    done[u] = true;
    if (tv.indexOf(u) >= 0) {
      var path = [], c = u;
      while (pe[c] >= 0) { path.unshift(pe[c]); c = pv[c]; }
      return { cost: cost[u], edges: path, end: u };
    }
    for (i = 0; i < adj[u].length; i++) {
      var ed = g.e[adj[u][i]], w = ed.a === u ? ed.b : ed.a;
      if (!done[w] && cost[u] + ed.cost < cost[w] - 1e-12) { cost[w] = cost[u] + ed.cost; pe[w] = adj[u][i]; pv[w] = u; }
    }
  }
}
/* WO-06: corridors from user paths: direct legs, routed legs with their ends attached, use counts, the spine, spurs */
function bimPlCorridors(g, paths, opts) {
  opts = opts || {};
  var spine = opts.spine > 0 ? opts.spine : 2, door = opts.door > 0 ? opts.door : 0.9, W = { primary: 3, secondary: 2, occasional: 1 };
  var use = {}, direct = [], failed = [], spurs = [], net = {}, rooms = [], left = [], i, j, k, r;
  function setOf(list) { var o = {}; for (var q = 0; q < list.length; q++) o[list[q]] = true; return o; }
  function wall(id, set) { var re = g.roomE[id] || [], t = 0; for (var q = 0; q < re.length; q++) if (set[re[q]]) t += g.e[re[q]].len; return t; }
  function attach(id, vtx, list) {   /* the room's edge at vtx: interior first, then the longest, then the first */
    if (wall(id, setOf(list)) >= door) return list;
    var re = g.roomE[id], best = -1, q, e, b;
    for (q = 0; q < re.length; q++) {
      e = g.e[re[q]]; b = g.e[best];
      if ((e.a === vtx || e.b === vtx) && (best < 0 || (!e.ext && b.ext) || (e.ext === b.ext && e.len > b.len))) best = re[q];
    }
    return best < 0 ? list : list.concat([best]);
  }
  for (i = 0; i < paths.length; i++) {
    var p = paths[i].rooms || [], w = W[paths[i].freq] || 1, seen = {};
    for (j = 0; j + 1 < p.length; j++) {
      var A = p[j], B = p[j + 1];
      if (!g.roomE[A] || !g.roomE[B]) { failed.push([A, B]); continue; }
      if (wall(B, setOf(g.roomE[A])) >= door) { direct.push([A, B]); continue; }
      r = bimPlRoute(g, A, B);
      if (!r) { failed.push([A, B]); continue; }
      var e0 = g.e[r.edges[0]], start = !e0 ? r.end : g.roomV[A].indexOf(e0.a) >= 0 ? e0.a : e0.b;
      var legs = attach(A, start, r.edges).concat(attach(B, r.end, r.edges).slice(r.edges.length));
      for (k = 0; k < legs.length; k++) {
        if (seen[legs[k]]) continue;
        seen[legs[k]] = true;
        use[legs[k]] = use[legs[k]] || { count: 0, weight: 0 };
        use[legs[k]].count++; use[legs[k]].weight += w;
      }
    }
  }
  for (k in use) { use[k].spine = use[k].count >= spine; net[k] = true; }
  for (r in g.roomE) rooms.push(r);
  rooms.sort();
  for (i = 0; i < rooms.length; i++) if (wall(rooms[i], net) < door) left.push(rooms[i]);
  while (left.length && Object.keys(net).length) {
    var rv = { ' net': [] }, best = null;
    for (k in g.roomV) rv[k] = g.roomV[k];
    for (k in net) rv[' net'].push(g.e[k].a, g.e[k].b);
    for (i = 0; i < left.length; i++) {
      var t = bimPlRoute({ v: g.v, e: g.e, roomV: rv }, ' net', left[i]);
      if (t && (!best || t.cost < best.cost)) { best = t; best.room = left[i]; }
    }
    if (!best) break;
    var add = attach(best.room, best.end, best.edges), len = 0;
    for (k = 0; k < add.length; k++) if (!net[add[k]]) { net[add[k]] = true; len += g.e[add[k]].len; }
    spurs.push({ room: best.room, edges: add, length: len });
    left = left.filter(function (id) { return id !== best.room && wall(id, net) < door; });
  }
  return { edges: use, direct: direct, spurs: spurs, noAccess: Object.keys(net).length ? left : rooms.slice(), failed: failed };
}
/* WO-07: the stair, over the network's edges: the candidate least far from the rooms by demand, or with the shortest worst leg */
function bimPlStair(g, net, cands, demand, mode) {
  var allowed = {}, rooms = [], best = null, i, j, r;
  for (i = 0; i < net.length; i++) allowed[net[i]] = true;
  for (r in g.roomE) if (demand[r] > 0) rooms.push(r);
  rooms.sort();
  if (!rooms.length) return null;
  function cmp(a, b) { return Math.abs(a - b) <= 1e-9 ? 0 : a - b; }
  for (i = 0; i < cands.length; i++) {
    var rv = { ' stair': [cands[i]] }, sum = 0, worst = 0, ok = true;
    for (j = 0; j < rooms.length && ok; j++) {
      rv[rooms[j]] = g.roomV[rooms[j]];
      var rt = bimPlRoute({ v: g.v, e: g.e, roomV: rv }, ' stair', rooms[j], allowed);
      if (!rt) ok = false; else { sum += demand[rooms[j]] * rt.cost; worst = Math.max(worst, demand[rooms[j]] * rt.cost); }
    }
    if (!ok) continue;
    var c = { vertex: cands[i], sum: sum, worst: worst };
    if (!best) { best = c; continue; }
    var d = mode === 'centre' ? cmp(c.worst, best.worst) || cmp(c.sum, best.sum) : cmp(c.sum, best.sum) || cmp(c.worst, best.worst);
    if (d < 0 || (d === 0 && c.vertex < best.vertex)) best = c;
  }
  return best;
}
/* WO-08: the scorecard: fill, corridor share, area deviation, required adjacency met, forbidden broken */
function bimPlScore(rects, items, relations, corridorArea, floorArea) {
  var area = {}, total = 0, deviation = {}, worst = 0, required = 0, met = 0, forbidden = 0, i, r, t, d;
  function shared(a, b) {   /* the wall length rooms a and b share */
    var s = 0, j, k, p, q;
    for (j = 0; j < rects.length; j++) for (k = 0; k < rects.length; k++) {
      p = rects[j]; q = rects[k];
      if (p.id !== a || q.id !== b) continue;
      if (Math.abs(p.x + p.w - q.x) < 1e-9 || Math.abs(q.x + q.w - p.x) < 1e-9) s += Math.max(0, Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y));
      if (Math.abs(p.y + p.h - q.y) < 1e-9 || Math.abs(q.y + q.h - p.y) < 1e-9) s += Math.max(0, Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x));
    }
    return s;
  }
  for (i = 0; i < rects.length; i++) { r = rects[i]; area[r.id] = (area[r.id] || 0) + r.w * r.h; total += r.w * r.h; }
  for (i = 0; i < items.length; i++) {
    r = items[i];
    t = r.areaMin !== undefined && r.areaMax !== undefined ? (r.areaMin + r.areaMax) / 2 : r.areaMax !== undefined ? r.areaMax : r.areaMin;
    if (t > 0) { d = deviation[r.id] = (area[r.id] || 0) / t - 1; if (Math.abs(d) > Math.abs(worst)) worst = d; }
  }
  for (i = 0; i < relations.length; i++) {
    r = relations[i];
    if (r.status === 'rejected' || (r.rel !== undefined && r.rel !== null && r.rel !== 'next')) continue;
    if (r.kind === 'required') { required++; if (shared(r.a, r.b) >= 1) met++; }
    else if (r.kind === 'forbidden' && shared(r.a, r.b) >= 1) forbidden++;
  }
  return { fill: floorArea > 0 ? total / floorArea : null, corridorShare: floorArea > 0 ? corridorArea / floorArea : null, deviation: deviation,
    worst: worst, required: required, met: met, adjacency: required ? met / required : null, forbidden: forbidden };
}
export { bimPlBands, bimPlBayWidth, bimPlCorridors, bimPlScore, bimPlSmall, bimPlStair, bimPlWallGraph };
