

  /* ================= __acad3dV358: Adaptive reuse and stacking, the pure part =================
     docs/research/research-adaptive-layout.md and docs/work-orders/v358/SPEC.md. Depth from the exterior walls, the screen before a layout, a unit's width against its depth, the stacking cost and the assignment of departments to floors. Each function is a work order,
     added below as it is built; none uses another file's names. */

  function bimReuseDepth(X, Y, usable, cell, limit) {
    var steps = [], queue = [], i, k, depth, maxDepth = 0, deep = 0;
    if (!usable || usable.length !== X * Y || !(cell > 0)) return {error: 'bad input'};
    function visit(j) {
      if (usable[j] && !steps[j]) {
        steps[j] = steps[k] + 1;
        queue.push(j);
      }
    }
    for (i = 0; i < usable.length; i++) {
      if (!usable[i]) continue;
      if (i % X === 0 || i % X === X - 1 || !usable[i - 1] || !usable[i + 1] || !usable[i - X] || !usable[i + X]) {
        steps[i] = 0.5;
        queue.push(i);
      }
    }
    for (i = 0; i < queue.length; i++) {
      k = queue[i];
      depth = steps[k] * cell;
      maxDepth = Math.max(maxDepth, depth);
      if (limit > 0 && depth > limit) deep++;
      if (k % X) visit(k - 1);
      if (k % X < X - 1) visit(k + 1);
      visit(k - X);
      visit(k + X);
    }
    return {maxDepth: maxDepth, deepShare: queue.length ? deep / queue.length : 0};
  }

  function bimReuseScreen(b, rules) {
    var findings = [];
    function known(v) { return typeof v === 'number' && isFinite(v); }
    if (known(rules.minStoreyHeight) && known(b.storeyHeight)) {
      findings.push({check: 'storey height', ok: b.storeyHeight >= rules.minStoreyHeight,
        value: b.storeyHeight, limit: rules.minStoreyHeight});
    }
    if (known(rules.maxDepth) && known(b.depth)) {
      findings.push({check: 'depth from core to exterior wall', ok: b.depth <= rules.maxDepth,
        value: b.depth, limit: rules.maxDepth});
    }
    if (b.slab === 'post-tensioned') {
      findings.push({check: 'post-tensioned slab: openings need scanning', ok: false, value: b.slab, limit: null});
    }
    if (b.zoningEligible === false) findings.push({check: 'zoning eligibility', ok: false, value: false, limit: true});
    return findings;
  }

  function bimUnitWidthOk(w, d, ratio) {
    return w > 0 && d > 0 && ratio > 0 && w >= ratio * d - 1e-9;
  }

  function bimStackCost(floors, V) {
    var i, j, cost = 0;
    for (i = 0; i < floors.length; i++) {
      for (j = i + 1; j < floors.length; j++) {
        if (V[i][j]) cost += V[i][j] * Math.abs(floors[i] - floors[j]);
      }
    }
    return cost;
  }

  function bimStackAssign(areas, caps, V) {
    var order = areas.map(function (_, i) { return i; }), floors = [], free = caps.slice();
    var k, i, j, f, winner, best, cost, trial, a, b, delta, first, second;
    order.sort(function (p, q) { return areas[q] - areas[p] || p - q; });
    for (k = 0; k < order.length; k++) {
      i = order[k];
      best = Infinity;
      winner = -1;
      for (f = 0; f < free.length; f++) {
        if (free[f] < areas[i]) continue;
        trial = 0;
        for (j = 0; j < floors.length; j++) {
          if (floors[j] !== undefined) trial += V[i][j] * Math.abs(f - floors[j]);
        }
        if (trial < best - 1e-9) {
          best = trial;
          winner = f;
        }
      }
      if (winner < 0) return {error: 'does not fit: department ' + i};
      floors[i] = winner;
      free[winner] -= areas[i];
    }
    cost = bimStackCost(floors, V);
    while (true) {
      best = cost;
      for (i = 0; i < floors.length; i++) {
        for (j = i + 1; j < floors.length; j++) {
          a = floors[i];
          b = floors[j];
          delta = areas[i] - areas[j];
          if (a === b || free[a] + delta < 0 || free[b] - delta < 0) continue;
          floors[i] = b;
          floors[j] = a;
          trial = bimStackCost(floors, V);
          floors[i] = a;
          floors[j] = b;
          if (trial < best && cost - trial > 1e-9) {
            best = trial;
            first = i;
            second = j;
          }
        }
      }
      if (best === cost) return {floors: floors, cost: cost};
      a = floors[first];
      b = floors[second];
      free[a] += areas[first] - areas[second];
      free[b] += areas[second] - areas[first];
      floors[first] = b;
      floors[second] = a;
      cost = best;
    }
  }
export { bimReuseDepth, bimReuseScreen, bimStackAssign, bimUnitWidthOk };
