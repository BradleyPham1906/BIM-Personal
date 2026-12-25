

  /* ================= __acad3dV354: The adjacency calculation, the pure part =================
     docs/research/research-adaptive-layout.md and docs/work-orders/v354/SPEC.md. REL letters and their values by method (Muther, ALDEP, CORELAP), the programme's relations as letters, TCR, touching on a cell grid, centroids, flow times distance, CORELAP's order, CRAFT's estimated savings, the QAP cost and pairwise exchange. Each function is a work order,
     added below as it is built; none uses another file's names. */

  var BIM_REL_SCALES = {
    muther: {A: 4, E: 3, I: 2, O: 1, U: 0, X: -1},
    aldep: {A: 64, E: 16, I: 4, O: 1, U: 0, X: -1024},
    corelap: {A: 6, E: 5, I: 4, O: 3, U: 2, X: 1}
  };
  function bimRelValue(letter, scale) {
    var own = Object.prototype.hasOwnProperty, table;
    if (scale === undefined) scale = 'muther';
    if (!own.call(BIM_REL_SCALES, scale)) return NaN;
    table = BIM_REL_SCALES[scale];
    return own.call(table, letter) ? table[letter] : NaN;
  }

  function bimRelLetter(r) {
    if (!r || r.status === 'rejected') return 'U';
    if (r.kind === 'required') return 'A';
    if (r.kind === 'forbidden') return 'X';
    if (r.kind !== 'desired') return 'U';
    return r.strength === 1 ? 'E' : r.strength === 2 ? 'I' : r.strength === 3 ? 'O' : 'U';
  }

  function bimRelMatrix(ids, relations) {
    var rank = 'XAEIOU', matrix = ids.map(function (_, i) {
      return ids.map(function (_, j) { return i === j ? null : 'U'; });
    });
    relations.forEach(function (r) {
      var letter = bimRelLetter(r), a, b;
      if (letter === 'U') return;
      a = ids.indexOf(r.a);
      b = ids.indexOf(r.b);
      if (a < 0 || b < 0 || a === b) return;
      if (rank.indexOf(letter) < rank.indexOf(matrix[a][b])) matrix[a][b] = matrix[b][a] = letter;
    });
    return matrix;
  }

  function bimRelTcr(M, scale) {
    return M.map(function (row, i) {
      return row.reduce(function (sum, letter, j) {
        return i === j ? sum : sum + bimRelValue(letter, scale);
      }, 0);
    });
  }

  function bimGridTouch(g, n, corners) {
    var touch = [], i, j;
    function link(a, b) {
      if (b !== null && b >= 0 && b < n && b !== a) touch[a][b] = touch[b][a] = 1;
    }
    for (i = 0; i < n; i++) {
      touch[i] = [];
      for (j = 0; j < n; j++) touch[i][j] = 0;
    }
    g.forEach(function (row, y) {
      row.forEach(function (a, x) {
        if (a === null || a < 0 || a >= n) return;
        link(a, row[x + 1]);
        if (!y) return;
        link(a, g[y - 1][x]);
        if (corners) {
          link(a, g[y - 1][x - 1]);
          link(a, g[y - 1][x + 1]);
        }
      });
    });
    return touch;
  }

  function bimGridCentroids(g, n, side) {
    var count = [], sums = [], i;
    for (i = 0; i < n; i++) {
      count.push(0);
      sums.push([0, 0]);
    }
    g.forEach(function (row, y) {
      row.forEach(function (id, x) {
        if (id === null || id < 0 || id >= n) return;
        count[id]++;
        sums[id][0] += x + 0.5;
        sums[id][1] += y + 0.5;
      });
    });
    return sums.map(function (p, id) {
      return count[id] ? [p[0] * side / count[id], p[1] * side / count[id]] : null;
    });
  }

  function bimFlowDistance(cent, F) {
    var i, j, a, b, cost = 0;
    for (i = 0; i < cent.length; i++) {
      a = cent[i];
      if (!a) continue;
      for (j = i + 1; j < cent.length; j++) {
        b = cent[j];
        if (b && F[i][j]) cost += F[i][j] * (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]));
      }
    }
    return cost;
  }

  function bimRelLayoutScore(touch, M, scale) {
    var i, j, score = 0;
    for (i = 0; i < M.length; i++) {
      for (j = i + 1; j < M.length; j++) {
        if (touch[i][j]) score += bimRelValue(M[i][j], scale);
      }
    }
    return score;
  }

  function bimCorelapOrder(M, areas) {
    var tcr = bimRelTcr(M, 'corelap'), placed = [], left = M.map(function (_, i) { return i; });
    var letters = 'AEIO', k, p, i, pick;
    left.sort(function (a, b) { return tcr[b] - tcr[a] || areas[b] - areas[a] || a - b; });
    while (left.length) {
      // The first match within a link group is best because left stays in priority order.
      pick = -1;
      for (k = 0; k < letters.length && pick < 0; k++) {
        for (p = 0; p < placed.length && pick < 0; p++) {
          for (i = 0; i < left.length; i++) {
            if (M[placed[p]][left[i]] === letters[k]) {
              pick = i;
              break;
            }
          }
        }
      }
      placed.push(left.splice(Math.max(0, pick), 1)[0]);
    }
    return placed;
  }

  function bimCraftSavings(g, n, F, side) {
    var cent = bimGridCentroids(g, n, side), base = bimFlowDistance(cent, F);
    var touch = bimGridTouch(g, n, false), area = cent.map(function () { return 0; });
    var pairs = [], i, j, trial;
    g.forEach(function (row) {
      row.forEach(function (id) { if (id !== null && id >= 0 && id < n) area[id]++; });
    });
    for (j = 1; j < n; j++) {
      for (i = 0; i < j; i++) {
        if (!cent[i] || !cent[j] || (area[i] !== area[j] && !touch[i][j])) continue;
        trial = cent.slice();
        trial[i] = cent[j];
        trial[j] = cent[i];
        pairs.push({a: i, b: j, saving: base - bimFlowDistance(trial, F)});
      }
    }
    return pairs;
  }

  function bimQapCost(F, D, p) {
    var cost = 0, i, j;
    for (i = 0; i < p.length; i++) {
      for (j = 0; j < p.length; j++) cost += F[i][j] * D[p[i]][p[j]];
    }
    return cost;
  }

  function bimQapPairwise(F, D, p0) {
    var p = p0.slice(), cost = bimQapCost(F, D, p), best, i, j, trial, next, winner;
    while (true) {
      best = cost;
      for (i = 0; i < p.length; i++) {
        for (j = i + 1; j < p.length; j++) {
          trial = p.slice();
          trial[i] = p[j];
          trial[j] = p[i];
          next = bimQapCost(F, D, trial);
          if (next < best && cost - next > 1e-9) {
            best = next;
            winner = trial;
          }
        }
      }
      if (best === cost) return {p: p, cost: cost};
      cost = best;
      p = winner;
    }
  }
export {
  BIM_REL_SCALES, bimCorelapOrder, bimCraftSavings, bimFlowDistance, bimGridCentroids, bimQapPairwise,
  bimRelMatrix, bimRelTcr, bimRelValue
};
