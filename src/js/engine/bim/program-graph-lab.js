

  /* ================= __acad3dV235: Graph analysis and user paths, the pure part =================
     docs/research/research-program-to-plan.md, its anthropocity-features.md and algorithms.md, and
     docs/work-orders/v235/SPEC.md. The programme read as a network: bridges and articulation points, hubs, depth,
     clusters (Louvain with a resolution), user paths and their coverage, walk-through rooms, the shape of a building's
     rooms. Each function is a work order, added below as it is built; none uses another file's names. */

function bimGlEdges(ids, links) {
  var pairs = Object.create(null), edges = [];
  ids.forEach(function (id) { pairs[id] = Object.create(null); });
  links.forEach(function (link) {
    if (!link || typeof link !== 'object' || link.status === 'rejected') return;
    var a = link.a, b = link.b, tmp;
    if (a === b || !pairs[a] || !pairs[b]) return;
    if (a > b) { tmp = a; a = b; b = tmp; }
    if (pairs[a][b]) return;
    pairs[a][b] = true;
    edges.push({a: a, b: b, w: link.strength === 1 ? 3 : link.strength === 3 ? 1 : 2});
  });
  return edges;
}

function bimGlBlocks(ids, links, minSep) {
  var adj = Object.create(null), seen = Object.create(null), low = Object.create(null);
  var cut = Object.create(null), time = 0, bridges = [], sorted = ids.slice().sort();
  minSep = minSep > 0 ? minSep : 1;
  ids.forEach(function (id) { adj[id] = []; });
  bimGlEdges(ids, links).forEach(function (e) { adj[e.a].push(e.b); adj[e.b].push(e.a); });
  function visit(u, parent, pending) {
    var children = 0, size = 1;
    low[u] = seen[u] = ++time;
    adj[u].sort().forEach(function (v) {
      if (v === parent) return;
      if (seen[v]) { low[u] = Math.min(low[u], seen[v]); return; }
      children++;
      var sub = visit(v, u, pending);
      size += sub;
      low[u] = Math.min(low[u], low[v]);
      if (parent !== null && low[v] >= seen[u]) cut[u] = true;
      if (low[v] > seen[u]) pending.push({u: u, v: v, sub: sub});
    });
    if (parent === null && children > 1) cut[u] = true;
    return size;
  }
  sorted.forEach(function (root) {
    if (seen[root]) return;
    var pending = [], total = visit(root, null, pending);
    pending.forEach(function (p) {
      var other = total - p.sub;
      if (Math.min(other, p.sub) < minSep) return;
      bridges.push(p.u < p.v ? {a: p.u, b: p.v, sides: [other, p.sub]} :
                               {a: p.v, b: p.u, sides: [p.sub, other]});
    });
  });
  bridges.sort(function (p, q) {
    var a = p.a + '|' + p.b, b = q.a + '|' + q.b;
    return a < b ? -1 : a > b ? 1 : 0;
  });
  return {articulation: sorted.filter(function (id) { return cut[id]; }), bridges: bridges};
}

function bimGlHubs(ids, links) {
  var hub = {}, top = null, max = 0, sum = 0;
  ids.forEach(function (id) {
    Object.defineProperty(hub, id, {value: 0, writable: true, enumerable: true, configurable: true});
  });
  bimGlEdges(ids, links).forEach(function (e) { hub[e.a] += e.w; hub[e.b] += e.w; });
  ids.slice().sort().forEach(function (id) {
    if (top === null || hub[id] > max) { max = hub[id]; top = id; }
    sum += hub[id];
  });
  return {hub: hub, top: top, max: max, avg: ids.length ? sum / ids.length : 0};
}

function bimGlDepth(ids, links) {
  var adj = Object.create(null), seen = Object.create(null), largest = [];
  var result = {centre: null, depth: {}, avg: 0, max: 0};
  ids.forEach(function (id) { adj[id] = []; });
  bimGlEdges(ids, links).forEach(function (e) { adj[e.a].push(e.b); adj[e.b].push(e.a); });
  function walk(start) {
    var q = [start], depth = Object.create(null), sum = 0, i, d;
    depth[start] = 0;
    for (i = 0; i < q.length; i++) {
      d = depth[q[i]];
      adj[q[i]].forEach(function (v) {
        if (depth[v] != null) return;
        depth[v] = d + 1; sum += d + 1; q.push(v);
      });
    }
    return {q: q, depth: depth, max: d, avg: sum / Math.max(1, q.length - 1)};
  }
  ids.slice().sort().forEach(function (id) {
    if (seen[id]) return;
    var part = walk(id).q;
    part.forEach(function (v) { seen[v] = true; });
    if (part.length > largest.length) largest = part;
  });
  largest.sort().forEach(function (id) {
    var r = walk(id);
    if (result.centre !== null && r.max >= result.max) return;
    result = {centre: id, depth: r.depth, max: r.max, avg: r.avg};
  });
  var depths = {};
  largest.forEach(function (id) {
    Object.defineProperty(depths, id, {value: result.depth[id], enumerable: true, writable: true, configurable: true});
  });
  result.depth = depths;
  return result;
}

function bimGlLouvain(ids, links, gamma) {
  var names = ids.slice().sort(), index = Object.create(null), n = names.length, m = 0;
  var membership = [], adj = [], community = {}, count = 0, degrees = [], inside = [], modularity = 0;
  gamma = gamma > 0 ? gamma : 1;
  names.forEach(function (id, i) { index[id] = i; membership[i] = i; adj[i] = []; });
  var original = bimGlEdges(ids, links).map(function (e) {
    var a = index[e.a], b = index[e.b];
    adj[a].push(b); adj[b].push(a); m += e.w;
    return {a: a, b: b, w: e.w};
  });
  function level(size, edges) {
    var group = [], neighbours = [], degree = [], total, i, moved, changed = false;
    var labels = [], next = 0, combined = [], lookup = Object.create(null);
    for (i = 0; i < size; i++) { group[i] = i; neighbours[i] = []; degree[i] = 0; }
    edges.forEach(function (e) {
      degree[e.a] += e.w; degree[e.b] += e.w;
      // A loop contributes twice to degree, but is constant for all candidate moves.
      if (e.a === e.b) return;
      neighbours[e.a].push({to: e.b, w: e.w});
      neighbours[e.b].push({to: e.a, w: e.w});
    });
    total = degree.slice();
    function move(u) {
      var old = group[u], k = degree[u], weights = Object.create(null), best = old, gain = -Infinity;
      total[old] -= k;
      weights[old] = 0;
      neighbours[u].forEach(function (e) {
        var c = group[e.to];
        weights[c] = (weights[c] || 0) + e.w;
      });
      Object.keys(weights).sort(function (a, b) { return a - b; }).forEach(function (c) {
        var score = weights[c] - gamma * total[c] * k / (2 * m);
        if (score > gain + 1e-12) { best = +c; gain = score; }
      });
      group[u] = best; total[best] += k;
      if (best !== old) moved = changed = true;
    }
    do {
      moved = false;
      for (i = 0; i < size; i++) move(i);
    } while (moved);
    if (!changed) return null;
    group = group.map(function (g) {
      if (labels[g] == null) labels[g] = next++;
      return labels[g];
    });
    membership = membership.map(function (g) { return group[g]; });
    if (next === size) return null;
    edges.forEach(function (e) {
      var a = Math.min(group[e.a], group[e.b]), b = Math.max(group[e.a], group[e.b]), key = a + ':' + b;
      if (!lookup[key]) { lookup[key] = {a: a, b: b, w: 0}; combined.push(lookup[key]); }
      lookup[key].w += e.w;
    });
    return {size: next, edges: combined};
  }
  var graph = {size: n, edges: original}, part = [];
  while (m && graph) graph = level(graph.size, graph.edges);
  // Number connected pieces in original room order, even if a move split a community.
  names.forEach(function (name, start) {
    if (part[start] != null) return;
    var q = [start], i;
    part[start] = count; degrees[count] = inside[count] = 0;
    for (i = 0; i < q.length; i++) {
      adj[q[i]].forEach(function (v) {
        if (part[v] == null && membership[v] === membership[start]) { part[v] = count; q.push(v); }
      });
    }
    count++;
  });
  names.forEach(function (name, i) {
    Object.defineProperty(community, name, {value: part[i], enumerable: true, writable: true, configurable: true});
  });
  original.forEach(function (e) {
    var a = part[e.a], b = part[e.b];
    degrees[a] += e.w; degrees[b] += e.w;
    if (a === b) inside[a] += e.w;
  });
  if (m) degrees.forEach(function (k, c) {
    modularity += inside[c] / m - gamma * Math.pow(k / (2 * m), 2);
  });
  return {community: community, count: count, modularity: modularity};
}

function bimGlCoverage(paths, ids) {
  var seen = Object.create(null);
  paths.forEach(function (p) {
    if (p && Array.isArray(p.rooms)) p.rooms.forEach(function (id) { seen[id] = true; });
  });
  var missing = ids.filter(function (id) { return !seen[id]; });
  return {covered: ids.length - missing.length, total: ids.length, missing: missing};
}

function bimGlOpenGuess(name) {
  var open = /^(lobby|foyer|waiting|reception|atrium|entrance|entry|concourse|lounge|corridor|circulation|vestibule)$/;
  var words = String(name || '').toLowerCase().split(/[^a-z]+/);
  return words.some(function (word) { return open.test(word); }) ? 'open' : 'closed';
}

function bimGlAxes(points) {
  var x = 0, y = 0, xx = 0, xy = 0, yy = 0, angle, c, s, major, minor, t;
  var xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
  function numeric(v) { return typeof v === 'number' && isFinite(v); }
  var pts = points.filter(function (p) { return p && numeric(p[0]) && numeric(p[1]); });
  if (pts.length < 2) return {major: 0, minor: 0, aspect: null, angle: 0};
  pts.forEach(function (p) { x += p[0]; y += p[1]; });
  x /= pts.length; y /= pts.length;
  pts.forEach(function (p) {
    var dx = p[0] - x, dy = p[1] - y;
    xx += dx * dx; xy += dx * dy; yy += dy * dy;
  });
  angle = 0.5 * Math.atan2(2 * xy, xx - yy);
  c = Math.cos(angle); s = Math.sin(angle);
  pts.forEach(function (p) {
    var dx = p[0] - x, dy = p[1] - y, u = c * dx + s * dy, v = c * dy - s * dx;
    xmin = Math.min(xmin, u); xmax = Math.max(xmax, u);
    ymin = Math.min(ymin, v); ymax = Math.max(ymax, v);
  });
  major = xmax - xmin; minor = ymax - ymin;
  if (minor > major) {
    t = major; major = minor; minor = t;
    angle += angle > 0 ? -Math.PI / 2 : Math.PI / 2;
  }
  return {major: major, minor: minor, aspect: minor > 1e-12 ? major / minor : null, angle: angle};
}

function bimGlSuggestPath(ids, links, start) {
  var adj = Object.create(null), seen = Object.create(null), rooms = [start], i;
  ids.forEach(function (id) { adj[id] = []; });
  if (!adj[start]) return null;
  links.forEach(function (e) {
    if (!e || e.status === 'rejected' || e.a === e.b || !adj[e.a] || !adj[e.b]) return;
    adj[e.a].push({id: e.b, strength: e.strength || 2});
    adj[e.b].push({id: e.a, strength: e.strength || 2});
  });
  seen[start] = true;
  for (i = 0; i < rooms.length; i++) {
    adj[rooms[i]].sort(function (a, b) {
      return a.strength - b.strength || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    }).forEach(function (e) {
      if (!seen[e.id]) { seen[e.id] = true; rooms.push(e.id); }
    });
  }
  return {name: 'Suggested from ' + start, rooms: rooms, freq: 'primary', status: 'suggested'};
}
