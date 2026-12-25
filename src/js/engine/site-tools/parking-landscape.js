

  /* ================= __acad3dV359: Parking-lot landscape, the pure part =================
     docs/research/research-adaptive-layout.md and docs/work-orders/v359/SPEC.md. Stall depth and width along the aisle by angle, trees required by an ordinance's rule, islands in a row, and the solver that adds islands until the trees fit. Each function is a work order,
     added below as it is built; none uses another file's names. */

  function bimStallDepth(L, W, deg) {
    var a = deg * Math.PI / 180;
    if (!(L > 0 && W > 0 && deg > 0 && deg <= 90)) return NaN;
    return deg === 90 ? L : L * Math.sin(a) + W * Math.cos(a);
  }

  function bimStallAlongAisle(W, deg) {
    if (!(W > 0 && deg > 0 && deg <= 90)) return NaN;
    return deg === 90 ? W : W / Math.sin(deg * Math.PI / 180);
  }

  function bimTreesRequired(spaces, rule) {
    var r;
    if (!(spaces >= 0 && rule && rule.perSpaces > 0)) return NaN;
    if (typeof rule.minSpaces === 'number' && isFinite(rule.minSpaces) && spaces < rule.minSpaces) return 0;
    r = spaces / rule.perSpaces;
    if (r <= 0) return 0;
    if (rule.round === 'half-up') return Math.floor(r + 0.5);
    if (rule.round === 'down') return Math.floor(r);
    return Math.max(0, Math.ceil(r - 1e-9));
  }

  function bimRowIslands(positions, maxRun, minRow) {
    var ends = positions > 0 && positions >= minRow, islands = [], run = 0, k;
    if (!(positions >= 0) || !isFinite(positions)) return {error: 'bad input'};
    if (ends) islands.push(0);
    for (k = ends ? 1 : 0; k < (ends ? positions - 1 : positions); k++) {
      if (run === maxRun) {
        islands.push(k);
        run = 0;
      } else run++;
    }
    if (ends && positions > 1) islands.push(positions - 1);
    return {stalls: positions - islands.length, islands: islands};
  }

  function bimIslandSolve(rows, rule, treesPerIsland, trace) {
    var stalls = 0, islands = 0, added = 0, need, longest, chosen, index, position;
    var layouts = rows.map(function (row) {
      stalls += row.positions - row.islands.length;
      islands += row.islands.length;
      return row.islands.slice().sort(function (a, b) { return a - b; });
    });
    if (!(treesPerIsland > 0)) treesPerIsland = 1;
    while (true) {
      need = bimTreesRequired(stalls, rule);
      if (islands * treesPerIsland >= need) return {stalls: stalls, islands: islands, trees: need, added: added};
      longest = 0;
      layouts.forEach(function (line, r) {
        var k, end, start = 0;
        for (k = 0; k <= line.length; k++) {
          end = k === line.length ? rows[r].positions : line[k];
          if (end - start > longest) {
            longest = end - start;
            chosen = line;
            index = k;
            position = start + Math.floor((longest - 1) / 2);
          }
          start = end + 1;
        }
      });
      if (!longest) return {error: 'no stall left to make an island'};
      if (trace) trace(layouts.indexOf(chosen), position);
      chosen.splice(index, 0, position);
      added++;
      islands++;
      stalls--;
    }
  }
export { bimIslandSolve, bimTreesRequired };
