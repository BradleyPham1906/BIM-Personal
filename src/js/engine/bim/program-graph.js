

  /* ================= __acad3dV234: The programme graph engine, the pure part =================
     docs/research/research-program-to-plan.md, its anthropocity-features.md and algorithms.md, and
     docs/work-orders/v234/SPEC.md. Bubble-diagram nodes from the programme, links from weighted parameters (Gower),
     building-level links, containment in a building outline, and a deterministic force simulation (the d3-force model
     in our own code). Each function is a work order, added below as it is built; none uses another file's names. */

function bimPgNodes(items, opts) {
  opts = opts || {};
  var nodes = [], counts = Object.create(null), sum = 0, scale = opts.scale > 0 ? opts.scale : 1;
  function numeric(v) { return typeof v === 'number' && isFinite(v); }
  function point(p) { return Array.isArray(p) && p.length === 2 && numeric(p[0]) && numeric(p[1]); }
  function round(x) { return Math.round(x * 1e6) / 1e6; }
  items.forEach(function (item) {
    if (!item || typeof item.id !== 'string' || !item.id) return;
    var count = numeric(item.count) ? Math.max(1, Math.floor(item.count)) : 1;
    var lo = item.areaMin, hi = item.areaMax, area, r, i;
    area = numeric(lo) ? (numeric(hi) ? (lo + hi) / 2 : lo) : hi;
    if (!numeric(area) || area <= 0) area = 10;
    r = Math.sqrt(area / Math.PI) * scale;
    for (i = 1; i <= count; i++) {
      nodes.push({id: count > 1 ? item.id + '#' + i : item.id, item: item.id,
        building: typeof item.building === 'string' ? item.building : '',
        area: area, r: r, x: 0, y: 0, vx: 0, vy: 0, fx: null, fy: null});
      sum += r;
    }
  });
  nodes.sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
  nodes.forEach(function (n) {
    var j = counts[n.building] || 0, angle = j * Math.PI * (3 - Math.sqrt(5));
    var radius = sum / nodes.length * Math.sqrt(0.5 + j);
    var centre = (opts.centers || {})[n.building], pin = (opts.pins || {})[n.id], saved = (opts.saved || {})[n.id];
    counts[n.building] = j + 1;
    if (!point(centre)) centre = [0, 0];
    if (point(pin)) { n.x = n.fx = pin[0]; n.y = n.fy = pin[1]; }
    else if (point(saved)) { n.x = saved[0]; n.y = saved[1]; }
    else {
      n.x = round(centre[0] + radius * Math.cos(angle));
      n.y = round(centre[1] + radius * Math.sin(angle));
    }
  });
  return nodes;
}

function bimPgGower(a, b, weights, ranges) {
  if (!a || !b) return null;
  var sum = 0, total = 0;
  function numeric(v) { return typeof v === 'number' && isFinite(v); }
  Object.keys(weights).forEach(function (key) {
    var w = weights[key], span = ranges[key];
    if (!numeric(w) || w <= 0 || !numeric(a[key]) || !numeric(b[key])) return;
    sum += w * (span > 0 ? 1 - Math.abs(a[key] - b[key]) / span : 1);
    total += w;
  });
  return total ? sum / total : null;
}

function bimPgParamLinks(items, weights, opts) {
  opts = opts || {};
  var k = opts.k == null ? 2 : opts.k, floor = opts.floor == null ? 0.7 : opts.floor;
  var bands = opts.bands || [0.9, 0.8], ranges = Object.create(null), pairs = [], parent = [], rank = [];
  var rooms = items.filter(function (it) {
    return it && typeof it.id === 'string' && it.id && it.params && Object.keys(it.params).length;
  }).sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
  function byKey(a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; }
  function root(i) {
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
    return i;
  }
  Object.keys(weights).forEach(function (key) {
    var lo = Infinity, hi = -Infinity;
    rooms.forEach(function (r) {
      var x = r.params[key];
      if (typeof x === 'number' && isFinite(x)) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
    });
    ranges[key] = hi > lo ? hi - lo : 0;
  });
  rooms.forEach(function (room, i) {
    var j, score;
    parent[i] = i; rank[i] = 0;
    for (j = i + 1; j < rooms.length; j++) {
      score = bimPgGower(room.params, rooms[j].params, weights, ranges);
      if (score !== null) pairs.push({i: i, j: j, s: score, key: room.id + '|' + rooms[j].id});
    }
  });
  // One descending scan gives both the local rankings and Kruskal's maximum spanning forest.
  pairs.sort(function (a, b) { return b.s - a.s || byKey(a, b); });
  return pairs.filter(function (edge) {
    var a = root(edge.i), b = root(edge.j);
    var near = edge.s >= floor && (rank[edge.i] < k || rank[edge.j] < k);
    rank[edge.i]++; rank[edge.j]++;
    if (a !== b) parent[b] = a;
    return near || a !== b;
  }).sort(byKey).map(function (edge) {
    return {a: rooms[edge.i].id, b: rooms[edge.j].id, kind: 'desired', rel: 'next', nearM: 15,
      strength: edge.s >= bands[0] ? 1 : edge.s >= bands[1] ? 2 : 3,
      reason: 'similar parameters ' + edge.s.toFixed(2), status: 'suggested'};
  });
}

function bimPgCollapse(relations, buildingOf) {
  var pairs = Object.create(null), out = [];
  relations.forEach(function (link) {
    if (!link || link.status === 'rejected') return;
    var a = buildingOf[link.a], b = buildingOf[link.b], t, key, pair;
    if (!a || !b || typeof a !== 'string' || typeof b !== 'string' || a === b) return;
    if (a > b) { t = a; a = b; b = t; }
    key = JSON.stringify([a, b]);
    pair = pairs[key];
    if (!pair) {
      pair = pairs[key] = {a: a, b: b, strength: Infinity, count: 0};
      out.push(pair);
    }
    pair.count++;
    pair.strength = Math.min(pair.strength, link.strength == null ? 2 : link.strength);
  });
  return out.sort(function (p, q) {
    var a = p.a + '|' + p.b, b = q.a + '|' + q.b;
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

function bimPgContain(p, r, poly) {
  if (poly.length < 3) return p.slice();
  var i, a, b, dx, dy, len2, t, x, y, d2, nx, ny, px, py, sign;
  var inside = false, best = Infinity, winding = 0;
  for (i = 0; i < poly.length; i++) {
    a = poly[(i + poly.length - 1) % poly.length]; b = poly[i];
    dx = b[0] - a[0]; dy = b[1] - a[1];
    winding -= dx * (a[1] + b[1]);
    len2 = dx * dx + dy * dy;
    if (len2 < 1e-18) continue;
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + (p[1] - a[1]) * dx / dy) inside = !inside;
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
    x = a[0] + t * dx; y = a[1] + t * dy;
    d2 = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
    if (d2 < best) {
      best = d2; px = x; py = y;
      nx = -dy / Math.sqrt(len2); ny = dx / Math.sqrt(len2);
    }
  }
  if (best === Infinity || (inside && best >= r * r)) return p.slice();
  sign = winding > 0 ? 1 : -1;
  return [px + sign * nx * r, py + sign * ny * r];
}

function bimPgTick(sim) {
  var opts = sim.opts || {}, parents = sim.parents || {}, links = sim.links || [];
  function option(name, fallback) { return opts[name] == null ? fallback : opts[name]; }
  var charge = option('charge', -5), gap = option('gap', 0.5), pull = option('pull', 0.05);
  var keep = option('keep', 0.6), alpha = sim.alpha * (1 - option('decay', 0.0228));
  var byId = Object.create(null), degree = Object.create(null), centres = Object.create(null);
  var nodes = sim.nodes.map(function (source) {
    var n = {};
    Object.keys(source).forEach(function (k) { n[k] = source[k]; });
    byId[n.id] = n; degree[n.id] = 0;
    return n;
  });
  var edges = links.filter(function (e) {
    if (!e || !byId[e.a] || !byId[e.b] || e.a === e.b) return false;
    degree[e.a]++; degree[e.b]++;
    return true;
  });
  edges.forEach(function (e, i) {
    var a = byId[e.a], b = byId[e.b], da = degree[e.a], db = degree[e.b];
    var dx = (b.x + b.vx) - (a.x + a.vx), dy = (b.y + b.vy) - (a.y + a.vy);
    var s = (e.strength === 1 ? 1 : e.strength === 3 ? 0.25 : 0.5) / Math.min(da, db);
    var d, w, bias = da / (da + db);
    if (!dx && !dy) dx = 1e-6 * (i + 1);
    d = Math.sqrt(dx * dx + dy * dy);
    w = (d - (a.r + b.r + gap)) / d * alpha * s;
    b.vx -= dx * w * bias; b.vy -= dy * w * bias;
    a.vx += dx * w * (1 - bias); a.vy += dy * w * (1 - bias);
  });
  Object.keys(parents).forEach(function (key) {
    var p = parents[key], x = 0, y = 0;
    if (p.poly && p.poly.length) {
      p.poly.forEach(function (q) { x += q[0]; y += q[1]; });
      centres[key] = [x / p.poly.length, y / p.poly.length];
    } else if (!p.poly) centres[key] = [p.cx, p.cy];
  });
  nodes.forEach(function (a, i) {
    var j, b, dx, dy, w, centre = centres[a.building];
    for (j = 0; j < nodes.length; j++) {
      if (j === i) continue;
      b = nodes[j]; dx = b.x - a.x; dy = b.y - a.y;
      if (!dx && !dy) dx = 1e-6 * (j - i);
      w = charge * alpha / Math.max(1, dx * dx + dy * dy);
      a.vx += dx * w; a.vy += dy * w;
    }
    if (centre) {
      a.vx += (centre[0] - a.x) * pull * alpha;
      a.vy += (centre[1] - a.y) * pull * alpha;
    }
  });
  // Resolve predicted overlaps once per unordered pair, weighted by bubble area.
  nodes.forEach(function (a, i) {
    var j, b, dx, dy, d, ov, f;
    for (j = i + 1; j < nodes.length; j++) {
      b = nodes[j]; dx = (b.x + b.vx) - (a.x + a.vx); dy = (b.y + b.vy) - (a.y + a.vy);
      if (!dx && !dy) dx = 1e-6 * (j - i);
      d = Math.sqrt(dx * dx + dy * dy);
      if (d >= a.r + b.r) continue;
      ov = (a.r + b.r - d) / d;
      f = b.r * b.r / (a.r * a.r + b.r * b.r);
      a.vx -= dx * ov * f; a.vy -= dy * ov * f;
      b.vx += dx * ov * (1 - f); b.vy += dy * ov * (1 - f);
    }
  });
  nodes.forEach(function (n) {
    var p = parents[n.building], pos, dx, dy, d, limit;
    if (n.fx != null) { n.x = n.fx; n.y = n.fy; n.vx = n.vy = 0; return; }
    n.vx *= keep; n.vy *= keep; n.x += n.vx; n.y += n.vy;
    if (!centres[n.building]) return;
    if (p.poly) pos = bimPgContain([n.x, n.y], n.r, p.poly);
    else {
      dx = n.x - p.cx; dy = n.y - p.cy;
      d = Math.sqrt(dx * dx + dy * dy); limit = Math.max(0, p.R - n.r);
      if (d <= limit) return;
      pos = [p.cx + dx * limit / d, p.cy + dy * limit / d];
    }
    if (pos[0] !== n.x || pos[1] !== n.y) { n.x = pos[0]; n.y = pos[1]; n.vx = n.vy = 0; }
  });
  return {nodes: nodes, links: links, parents: parents, opts: opts, alpha: alpha};
}

function bimPgSettle(sim, max) {
  var opts = sim.opts || {}, min = opts.alphaMin == null ? 0.001 : opts.alphaMin, ticks = 0;
  max = max > 0 && isFinite(max) ? Math.floor(max) : 300;
  while (ticks < max && sim.alpha >= min) { sim = bimPgTick(sim); ticks++; }
  return {sim: sim, ticks: ticks, settled: sim.alpha < min};
}
