

  /* ================= __acad3dV360: Paths within a slope limit, the pure part =================
     docs/research/research-adaptive-layout.md and docs/work-orders/v360/SPEC.md. Least-cost paths on a height grid refusing moves over a slope limit (8 or 16 neighbours), a minimum spanning tree joining places, and a path's slope profile. Each function is a work order,
     added below as it is built; none uses another file's names. */

  function bimPathSlope(z, nx, ny, cell, a, b, opts) {
    var moves = [[1,0], [-1,0], [0,1], [0,-1], [1,1], [1,-1], [-1,1], [-1,-1]];
    var heap = [], dist = [], prev = [], path = [], start, goal, limit, entry, u, v, k, x, y, step, next;
    if (!z || z.length !== nx * ny || !(cell > 0)) return {error: 'bad input'};
    if (opts && opts.neighbours === 16) moves.push([2,1], [1,2], [-1,2], [-2,1], [-2,-1], [-1,-2], [1,-2], [2,-1]);
    limit = opts && opts.maxSlope > 0 ? opts.maxSlope : Infinity;
    start = a[1] * nx + a[0];
    goal = b[1] * nx + b[0];
    function before(p, q) { return p.d < q.d || (p.d === q.d && p.id < q.id); }
    function push(id, d) {
      var i = heap.length, parent, item = {id: id, d: d};
      while (i > 0) {
        parent = Math.floor((i - 1) / 2);
        if (!before(item, heap[parent])) break;
        heap[i] = heap[parent];
        i = parent;
      }
      heap[i] = item;
    }
    function pop() {
      var root = heap[0], last = heap.pop(), i = 0, child;
      while (2 * i + 1 < heap.length) {
        child = 2 * i + 1;
        if (child + 1 < heap.length && before(heap[child + 1], heap[child])) child++;
        if (!before(heap[child], last)) break;
        heap[i] = heap[child];
        i = child;
      }
      if (heap.length) heap[i] = last;
      return root;
    }
    moves.forEach(function (d) { d.push(Math.sqrt(d[0] * d[0] + d[1] * d[1]) * cell); });
    dist[start] = 0;
    push(start, 0);
    while (heap.length) {
      entry = pop(); u = entry.id;
      if (entry.d !== dist[u]) continue;
      if (u === goal) {
        for (v = goal; v !== undefined; v = prev[v]) path.push([v % nx, Math.floor(v / nx)]);
        return {path: path.reverse(), length: entry.d};
      }
      for (k = 0; k < moves.length; k++) {
        x = u % nx + moves[k][0];
        y = Math.floor(u / nx) + moves[k][1];
        if (x < 0 || x >= nx || y < 0 || y >= ny) continue;
        v = y * nx + x;
        step = moves[k][2];
        next = entry.d + step;
        if (dist[v] !== undefined && next >= dist[v]) continue;
        if (z[v] === null || !isFinite(z[v])) continue;
        if (Math.abs(z[v] - z[u]) / step > limit + 1e-12) continue;
        dist[v] = next;
        prev[v] = u;
        push(v, next);
      }
    }
    return {error: 'no route within the slope limit'};
  }

  function bimPathMst(n, cost) {
    var edges = [], total = 0, joined = [], from = [], best = [], u = 0, i, next;
    while (edges.length + 1 < n) {
      joined[u] = true;
      next = -1;
      for (i = 0; i < n; i++) {
        if (joined[i]) continue;
        if (best[i] === undefined || cost[u][i] < best[i]) {
          best[i] = cost[u][i];
          from[i] = u;
        }
        if (next < 0 || best[i] < best[next]) next = i;
      }
      if (best[next] === Infinity) return {error: 'not all points can be joined'};
      edges.push([from[next], next]);
      total += best[next];
      u = next;
    }
    return {edges: edges, total: total};
  }

  function bimPathProfile(path, z, nx, cell, limit) {
    var length = 0, steepest = 0, over = 0, run = 0, longest = 0, i, a, b, dx, dy, step, slope;
    for (i = 1; i < path.length; i++) {
      a = path[i - 1]; b = path[i];
      dx = b[0] - a[0];
      dy = b[1] - a[1];
      step = Math.sqrt(dx * dx + dy * dy) * cell;
      slope = Math.abs(z[a[1] * nx + a[0]] - z[b[1] * nx + b[0]]) / step;
      length += step;
      steepest = Math.max(steepest, slope);
      if (slope > limit + 1e-12) {
        over += step;
        run += step;
        longest = Math.max(longest, run);
      } else run = 0;
    }
    return {length: length, steepest: steepest, over: over, longestRunOver: longest};
  }
export { bimPathMst, bimPathProfile, bimPathSlope };
