

  /* ================= __acad3dV357: Layout in real boundaries: grid growth, the pure part =================
     docs/research/research-adaptive-layout.md and docs/work-orders/v357/SPEC.md. Constrained growth after Lopes et al. 2010: the cell grid with columns and cores, distances to the facade and walls, the fit check, seeds, rectangular and L-shaped growth, the measures, the largest free rectangle. Each function is a work order,
     added below as it is built; none uses another file's names. */

  function bimGrowRng(seed) {
    var a = seed >>> 0;
    return function () {
      var t;
      a = (a + 0x6D2B79F5) >>> 0;
      t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var BIM_GROW_FREE = -1, BIM_GROW_CORE = -2, BIM_GROW_COL = -3, BIM_GROW_OUT = -9;
  function bimGrowGrid(site) {
    var X = site && site.X, Y = site && site.Y, g = [], i;
    if (!(X > 0 && Y > 0) || !site.inside || site.inside.length !== X * Y) return {error: 'bad site'};
    for (i = 0; i < X * Y; i++) g.push(site.inside[i] ? BIM_GROW_FREE : BIM_GROW_OUT);
    (site.cores || []).forEach(function (c) {
      var x, y;
      for (y = Math.max(0, c.y); y < Math.min(Y, c.y + c.h); y++) {
        for (x = Math.max(0, c.x); x < Math.min(X, c.x + c.w); x++) {
          if (g[y * X + x] !== BIM_GROW_OUT) g[y * X + x] = BIM_GROW_CORE;
        }
      }
    });
    (site.columns || []).forEach(function (p) {
      var cell = p[1] * X + p[0];
      if (p[0] >= 0 && p[0] < X && g[cell] === BIM_GROW_FREE) g[cell] = BIM_GROW_COL;
    });
    return {X: X, Y: Y, g: g};
  }

  function bimGrowDist(grid, kind) {
    var X = grid.X, g = grid.g, queue = [], dist = [], i, head, cell;
    function open(k) {
      return k >= 0 && k < g.length && (kind === 'facade' ? g[k] !== BIM_GROW_OUT : g[k] === BIM_GROW_FREE);
    }
    function visit(k) {
      if (open(k) && dist[k] > dist[cell] + 1) {
        dist[k] = dist[cell] + 1;
        queue.push(k);
      }
    }
    for (i = 0; i < g.length; i++) {
      dist[i] = 1e9;
      if (!open(i)) continue;
      if (i % X === 0 || i % X === X - 1 || !open(i - 1) || !open(i + 1) || !open(i - X) || !open(i + X)) {
        dist[i] = 0.5;
        queue.push(i);
      }
    }
    for (head = 0; head < queue.length; head++) {
      cell = queue[head];
      if (cell % X) visit(cell - 1);
      if (cell % X < X - 1) visit(cell + 1);
      visit(cell - X);
      visit(cell + X);
    }
    return dist;
  }

  function bimGrowFit(grid, targets) {
    var free = grid.g.reduce(function (n, v) { return v === BIM_GROW_FREE ? n + 1 : n; }, 0);
    var needed = targets.reduce(function (sum, a) { return sum + a; }, 0);
    return {free: free, needed: needed, fits: needed <= free, short: Math.max(0, needed - free)};
  }

  function bimGrowSeeds(grid, rooms, W, opts) {
    var X = grid.X, g = grid.g.slice(), n = rooms.length, seeds = [], points = [];
    var facade = bimGrowDist(grid, 'facade'), wall = bimGrowDist(grid, 'wall');
    var strength = W.map(function (row) { return row.reduce(function (sum, w) { return sum + w; }, 0); });
    var order = rooms.map(function (_, i) { return i; }), core = opts && opts.core;
    var rand = opts && opts.seed !== undefined ? bimGrowRng(opts.seed) : null;
    var j, r, size, i, x, y, k, p, dx, dy, d, reach, score, near, best, pick, crowded;
    if (core) points[n] = {x: core.x + core.w / 2, y: core.y + core.h / 2, size: 4};
    order.sort(function (a, b) {
      return strength[b] - strength[a] || rooms[b].target - rooms[a].target || a - b;
    });
    for (j = 0; j < n; j++) {
      r = order[j];
      size = Math.sqrt(rooms[r].target);
      best = -Infinity;
      pick = -1;
      for (i = 0; i < g.length; i++) {
        if (g[i] !== BIM_GROW_FREE) continue;
        x = i % X + 0.5;
        y = Math.floor(i / X) + 0.5;
        score = wall[i] >= Math.min(size / 2, 3) ? 1 : 0.2;
        if (rooms[r].window && facade[i] <= size) score++;
        if (!rooms[r].window && facade[i] > 3) score += 0.5;
        near = Infinity;
        crowded = false;
        for (k = 0; k <= n; k++) {
          p = points[k];
          if (!p) continue;
          dx = x - p.x;
          dy = y - p.y;
          d = Math.sqrt(dx * dx + dy * dy);
          reach = (size + p.size) / 2;
          if (W[r][k]) score += W[r][k] * Math.max(0, 1 - d / (reach + 2));
          if (k === n) continue;
          near = Math.min(near, d / reach);
          if (d < 0.35 * (size + p.size)) crowded = true;
        }
        if (crowded) score = -1;
        if (score >= 0) score += 1.5 * Math.min(1, near / 2);
        if (rand) score += 0.6 * rand();
        if (score > best + 1e-9) {
          best = score;
          pick = i;
        }
      }
      if (pick < 0) return {error: 'no seed cell for room ' + r};
      g[pick] = r;
      seeds[r] = pick;
      points[r] = {x: pick % X + 0.5, y: Math.floor(pick / X) + 0.5, size: size};
    }
    return {seeds: seeds};
  }

  function bimGrowRect(grid, seeds, targets) {
    var X = grid.X, Y = grid.Y, g = grid.g.slice(), area = [], active = [];
    var boxes = seeds.map(function (cell, r) {
      var x = cell % X, y = Math.floor(cell / X);
      g[cell] = r;
      area.push(1);
      active.push(r);
      return [x, x, y, y];
    });
    var r, box, strip, grown, score;
    function priority(a, b) { return area[a] / targets[a] - area[b] / targets[b] || a - b; }
    function consider(edge, step) {
      var b = box.slice(), cells = [], x, y, w, h, aspect, value;
      b[edge] += step;
      if (b[0] < 0 || b[1] >= X || b[2] < 0 || b[3] >= Y) return;
      for (y = edge < 2 ? b[2] : b[edge]; y <= (edge < 2 ? b[3] : b[edge]); y++) {
        for (x = edge < 2 ? b[edge] : b[0]; x <= (edge < 2 ? b[edge] : b[1]); x++) {
          if (g[y * X + x] !== BIM_GROW_FREE) return;
          cells.push(y * X + x);
        }
      }
      if (Math.abs(area[r] + cells.length - targets[r]) >= Math.abs(area[r] - targets[r])) return;
      w = b[1] - b[0] + 1;
      h = b[3] - b[2] + 1;
      aspect = Math.max(w / h, h / w);
      value = (aspect <= 2 ? 1000 : 0) - 10 * aspect + cells.length;
      if (value > score) {
        score = value;
        strip = cells;
        grown = b;
      }
    }
    while (active.length) {
      r = active.sort(priority)[0];
      box = boxes[r];
      score = -Infinity;
      strip = null;
      consider(1, 1);
      consider(0, -1);
      consider(3, 1);
      consider(2, -1);
      if (!strip) {
        active.shift();
        continue;
      }
      strip.forEach(function (cell) { g[cell] = r; });
      area[r] += strip.length;
      boxes[r] = grown;
    }
    return {g: g, area: area};
  }

  function bimGrowL(grid, st, targets, fill) {
    var X = grid.X, g = st.g.slice(), area = st.area.slice(), r, pick, changed;
    var active = targets.map(function (_, i) { return i; });
    function priority(a, b) { return area[a] / targets[a] - area[b] / targets[b] || a - b; }
    function scan(dx, dy) {
      var lines = [], order = [], i, x, y, key, cell, step = dx ? X : 1;
      // Row-major traversal visits positions on each line in ascending order.
      for (i = 0; i < g.length; i++) {
        if (g[i] !== r) continue;
        x = i % X + dx;
        y = Math.floor(i / X) + dy;
        cell = y * X + x;
        if (x < 0 || x >= X || g[cell] !== BIM_GROW_FREE) continue;
        key = dx ? x : y;
        if (!lines[key]) {
          lines[key] = [];
          order.push(lines[key]);
        }
        lines[key].push(cell);
      }
      order.forEach(function (line) {
        var start = 0, end, length;
        for (end = 1; end <= line.length; end++) {
          if (line[end] === line[end - 1] + step) continue;
          length = end - start;
          if (!fill) length = Math.min(length, Math.max(0, Math.floor(targets[r] - area[r])));
          if (length > pick.length) pick = line.slice(start, start + length);
          start = end;
        }
      });
    }
    while (active.length) {
      r = active.sort(priority)[0];
      pick = [];
      if (fill || area[r] < targets[r]) {
        scan(1, 0);
        scan(-1, 0);
        scan(0, 1);
        scan(0, -1);
      }
      if (!pick.length) active.shift();
      else {
        pick.forEach(function (cell) { g[cell] = r; });
        area[r] += pick.length;
      }
    }
    changed = fill;
    while (changed) {
      changed = false;
      g.forEach(function (v, cell) {
        var counts = {}, order = [], best = -1;
        if (v !== BIM_GROW_FREE) return;
        function count(id) {
          if (!(id >= 0)) return;
          if (!counts[id]) order.push(id);
          counts[id] = (counts[id] || 0) + 1;
        }
        if (cell % X < X - 1) count(g[cell + 1]);
        if (cell % X) count(g[cell - 1]);
        count(g[cell + X]);
        count(g[cell - X]);
        order.forEach(function (id) { if (best < 0 || counts[id] > counts[best]) best = id; });
        if (best < 0) return;
        g[cell] = best;
        area[best]++;
        changed = true;
      });
    }
    return {g: g, area: area};
  }

  function bimGrowMeasure(grid, g, W, targets, windows) {
    var X = grid.X, n = targets.length, area = targets.map(function () { return 0; });
    var facade = area.slice(), shared = [], noWindow = [], spare = 0, maxError = 0;
    var required = 0, met = 0, total = 0, weight = 0, i, j, w;
    for (i = 0; i <= n; i++) shared.push([]);
    function at(x, y) {
      return x < 0 || x >= X || y < 0 || y >= grid.Y ? BIM_GROW_OUT : g[y * X + x];
    }
    function link(a, b) {
      if (b === BIM_GROW_CORE) b = n;
      if (b < 0 || a === b) return;
      shared[a][b] = shared[b][a] = (shared[a][b] || 0) + 1;
    }
    g.forEach(function (r, cell) {
      var x = cell % X, y = Math.floor(cell / X), neighbours;
      if (r === BIM_GROW_FREE) spare++;
      if (r === BIM_GROW_CORE) {
        link(n, at(x - 1, y));
        link(n, at(x, y - 1));
      }
      if (r < 0) return;
      area[r]++;
      neighbours = [at(x + 1, y), at(x, y + 1), at(x - 1, y), at(x, y - 1)];
      neighbours.forEach(function (v) { if (v === BIM_GROW_OUT) facade[r]++; });
      link(r, neighbours[0]);
      link(r, neighbours[1]);
    });
    for (i = 0; i < n; i++) {
      if (windows[i] && facade[i] < 2) noWindow.push(i);
      maxError = Math.max(maxError, Math.abs(area[i] - targets[i]) / targets[i]);
      for (j = i + 1; j <= n; j++) {
        w = W[i][j];
        if (!w) continue;
        required++;
        total += w;
        if (shared[i][j]) {
          met++;
          weight += w;
        }
      }
    }
    return {required: required, met: met, weighted: total ? weight / total : 1,
      maxAreaError: maxError, spare: spare, noWindow: noWindow, area: area};
  }

  function bimGrowLargestRect(grid) {
    var X = grid.X, heights = [], usable = 0, area = 0, stack, x, y, h, top, width;
    for (y = 0; y < grid.Y; y++) {
      stack = [];
      for (x = 0; x <= X; x++) {
        h = 0;
        if (x < X && grid.g[y * X + x] === BIM_GROW_FREE) {
          h = (heights[x] || 0) + 1;
          usable++;
        }
        heights[x] = h;
        while (stack.length && heights[stack[stack.length - 1]] >= h) {
          top = stack.pop();
          width = stack.length ? x - stack[stack.length - 1] - 1 : x;
          area = Math.max(area, heights[top] * width);
        }
        stack.push(x);
      }
    }
    return {area: area, usable: usable};
  }
export {
  BIM_GROW_COL, BIM_GROW_CORE, BIM_GROW_FREE, BIM_GROW_OUT, bimGrowDist, bimGrowFit, bimGrowGrid, bimGrowL,
  bimGrowMeasure, bimGrowRect, bimGrowSeeds
};
