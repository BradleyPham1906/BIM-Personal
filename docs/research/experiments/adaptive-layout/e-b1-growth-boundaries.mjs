// E-B1: constrained growth on a grid inside real boundaries (an L-shaped plate, two columns, a fixed core),
// then the outline dragged in steps. Research data for docs/research/research-adaptive-layout/boundaries-reuse-stacking.md,
// not a test suite. Run: node docs/research/experiments/adaptive-layout/e-b1-growth-boundaries.mjs
// Method after Lopes, Tutenel, Smelik, de Kraker, Bidarra 2010 (GAME-ON, "A constrained growth method for procedural
// floor plan generation"): weighted seed placement, rectangular growth to a maximum size, L-shaped growth, gap fill.
// Our deviations, all stated in the note: deterministic choices (no random pick) unless a seed is given; the room with
// the lowest area/target ratio grows next; growth must reduce the area error; phase 2 can be capped ("cap") or fill
// every cell as Lopes does ("fill"); warm start = previous centroids as seeds.

const CELL = 1.0; // metres per cell
const DOOR = 1.0; // a required adjacency is met by a shared wall of at least this length (Merrell 2010's rule, as V236 uses)
const DAYLIGHT = 9.0; // metres from a facade edge; about 30 ft (TAMU 2023: relief span 25-35 ft; NYC practice 30 ft)

// ---------- deterministic PRNG for alternatives ----------
function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- the site ----------
// L-shape: a bar 0..W by 0..11 plus a wing 0..18 by 11..20 (metres, one cell = 1 m)
function lShape(W, opts) {
  opts = opts || {};
  const X = Math.max(W, 18), Y = 20, inside = [];
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) inside.push((y < 11 && x < W) || (y >= 11 && x < 18) ? 1 : 0);
  return { X, Y, inside, columns: opts.columns || [[7, 7], [14, 15]], core: opts.core || { x: 9, y: 9, w: 4, h: 5 } };
}
function square(n) { // a deep plate for the daylight edge
  const inside = []; for (let i = 0; i < n * n; i++) inside.push(1);
  return { X: n, Y: n, inside, columns: [], core: { x: Math.floor(n / 2) - 2, y: Math.floor(n / 2) - 3, w: 4, h: 6 } };
}

const ROOMS = [ // id, target m2, needs a window
  ['lobby', 50, false], ['open', 140, true], ['meet1', 30, true], ['meet2', 20, true], ['kitchen', 25, false],
  ['offA', 18, true], ['offB', 18, true], ['lounge', 45, true], ['wc', 14, false], ['store', 10, false],
  ['copy', 12, false], ['training', 40, true]];
const LINKS = [ // a, b, weight 1..3 ('core' is the fixed core)
  ['lobby', 'core', 3], ['lobby', 'meet1', 3], ['lobby', 'training', 3], ['lobby', 'lounge', 2], ['lobby', 'wc', 2],
  ['open', 'copy', 3], ['open', 'kitchen', 2], ['open', 'meet2', 2], ['open', 'offA', 2], ['offA', 'offB', 3],
  ['kitchen', 'lounge', 3], ['store', 'copy', 2], ['training', 'store', 1], ['wc', 'core', 2]];

// ---------- the solver ----------
function solve(site, rooms, links, o) {
  o = o || {};
  const { X, Y } = site, N = X * Y, CORE = -2, COL = -3, OUT = -9, FREE = -1;
  const g = new Int16Array(N);
  for (let i = 0; i < N; i++) g[i] = site.inside[i] ? FREE : OUT;
  const c = site.core;
  if (c) for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) if (g[y * X + x] !== OUT) g[y * X + x] = CORE;
  for (const p of site.columns) if (g[p[1] * X + p[0]] === FREE) g[p[1] * X + p[0]] = COL;
  const at = (x, y) => (x < 0 || y < 0 || x >= X || y >= Y) ? OUT : g[y * X + x];
  const R = rooms.length, idx = {}; rooms.forEach((r, i) => { idx[r[0]] = i; });
  const target = rooms.map(r => Math.round(r[1] / (CELL * CELL)));
  const W = []; for (let i = 0; i < R; i++) W.push(new Array(R + 1).fill(0)); // column R = core
  for (const l of links) { const a = l[0] === 'core' ? R : idx[l[0]], b = l[1] === 'core' ? R : idx[l[1]]; if (a < R) W[a][b] = l[2]; if (b < R) W[b][a] = l[2]; }
  const rand = o.seed ? rng(o.seed) : null;
  // distance (BFS, 4-neighbour) from the outline (cells next to OUT) through non-OUT cells: the facade distance
  const facade = new Float32Array(N).fill(1e9), q = [];
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const i = y * X + x; if (g[i] === OUT) continue; if (at(x + 1, y) === OUT || at(x - 1, y) === OUT || at(x, y + 1) === OUT || at(x, y - 1) === OUT) { facade[i] = 0.5; q.push(i); } }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % X, y = (i / X) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (at(nx, ny) === OUT || at(nx, ny) === undefined) continue; const j = ny * X + nx; if (facade[j] > facade[i] + 1) { facade[j] = facade[i] + 1; q.push(j); } } }
  // wall distance (to OUT, CORE or COL) for the seed weights
  const wall = new Float32Array(N).fill(1e9), q2 = [];
  for (let i = 0; i < N; i++) { if (g[i] !== FREE) continue; const x = i % X, y = (i / X) | 0; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) !== FREE)) { wall[i] = 0.5; q2.push(i); } }
  for (let h = 0; h < q2.length; h++) { const i = q2[h], x = i % X, y = (i / X) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (at(nx, ny) !== FREE) continue; const j = ny * X + nx; if (wall[j] > wall[i] + 1) { wall[j] = wall[i] + 1; q2.push(j); } } }
  const seeds = new Array(R).fill(-1);
  const coreC = c ? [c.x + c.w / 2, c.y + c.h / 2] : null;
  // placement order: strongest linked first, then largest
  const order = rooms.map((r, i) => i).sort((a, b) => (W[b].reduce((s, v) => s + v, 0) - W[a].reduce((s, v) => s + v, 0)) || (target[b] - target[a]) || a - b);
  const free = () => { const f = []; for (let i = 0; i < N; i++) if (g[i] === FREE) f.push(i); return f; };
  for (const r of order) {
    let best = -1, bs = -1e9; const s = Math.sqrt(target[r]);
    if (o.seedCells && o.seedCells[r] >= 0 && g[o.seedCells[r]] === FREE) { seeds[r] = o.seedCells[r]; g[seeds[r]] = r; continue; }
    if (o.warm && o.warm[r]) { // warm start: the free cell nearest the previous centroid
      const [wx, wy] = o.warm[r];
      for (const i of free()) { if (seeds.indexOf(i) >= 0) continue; const x = i % X + 0.5, y = ((i / X) | 0) + 0.5, d = -Math.hypot(x - wx, y - wy) - (g[i] !== FREE ? 1e6 : 0); let ok = true; for (let k = 0; k < R; k++) if (seeds[k] >= 0 && Math.hypot(x - (seeds[k] % X + 0.5), y - (((seeds[k] / X) | 0) + 0.5)) < 1.5) ok = false; if (ok && d > bs) { bs = d; best = i; } }
    } else {
      for (const i of free()) {
        const x = i % X + 0.5, y = ((i / X) | 0) + 0.5;
        let sc = wall[i] >= Math.min(s / 2, 3) ? 1 : 0.2; // Lopes: cells far enough from the walls weigh 1
        if (rooms[r][2]) sc += facade[i] <= s ? 1 : 0; // a room that needs a window seeds within its size of a facade
        else sc += facade[i] > 3 ? 0.5 : 0; // an inner room prefers the inside
        for (let k = 0; k <= R; k++) { // Lopes: high weights round the seeds of rooms it should touch
          const w = W[r][k]; if (!w) continue;
          let px, py, sk;
          if (k === R) { if (!coreC) continue; [px, py] = coreC; sk = 4; } else { if (seeds[k] < 0) continue; px = seeds[k] % X + 0.5; py = ((seeds[k] / X) | 0) + 0.5; sk = Math.sqrt(target[k]); }
          sc += w * Math.max(0, 1 - Math.hypot(x - px, y - py) / (0.5 * (s + sk) + 2));
        }
        let near = 1e9;
        for (let k = 0; k < R; k++) { if (seeds[k] < 0) continue; const d = Math.hypot(x - (seeds[k] % X + 0.5), y - (((seeds[k] / X) | 0) + 0.5)); near = Math.min(near, d / (0.5 * (s + Math.sqrt(target[k])))); if (d < 0.35 * (s + Math.sqrt(target[k]))) sc = -1; } // Lopes: zero round chosen seeds
        if (sc >= 0 && o.spread !== false) sc += 1.5 * Math.min(1, near / 2); // ours: prefer room to grow (Lopes gets spread from a random pick)
        if (rand) sc += 0.6 * rand();
        if (sc > bs + 1e-9) { bs = sc; best = i; }
      }
    }
    if (best < 0) return { error: 'no seed cell for ' + rooms[r][0] };
    seeds[r] = best; g[best] = r;
  }
  const area = new Array(R).fill(1);
  const bbox = seeds.map(i => [i % X, (i / X) | 0, i % X, (i / X) | 0]); // x0,y0,x1,y1 inclusive
  if (o.keep) { // incremental repair: every room keeps its previous cells that are still free floor, then grows on
    for (let r = 0; r < R; r++) for (const i of o.keep[r] || []) if (i >= 0 && i < N && g[i] === FREE) { g[i] = r; area[r]++; const x = i % X, y = (i / X) | 0, b = bbox[r]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
    for (let r = 0; r < R; r++) while (area[r] > target[r]) { // trim the cells farthest from the seed if the room is now too big
      let far = -1, fd = -1; const sx = seeds[r] % X, sy = (seeds[r] / X) | 0;
      for (let i = 0; i < N; i++) if (g[i] === r && i !== seeds[r]) { const d = Math.abs(i % X - sx) + Math.abs(((i / X) | 0) - sy); if (d > fd) { fd = d; far = i; } }
      if (far < 0) break; g[far] = FREE; area[r]--;
    }
  }
  const better = (r, gain) => Math.abs(area[r] + gain - target[r]) < Math.abs(area[r] - target[r]);
  // phase 1: rectangular growth (GrowRect), whole strips only
  let active = rooms.map((_, i) => i);
  while (active.length) {
    active.sort((a, b) => (area[a] / target[a] - area[b] / target[b]) || a - b);
    const r = active[0], b = bbox[r]; let pick = null;
    for (const d of ['E', 'W', 'N', 'S']) {
      const cells = [];
      if (d === 'E' || d === 'W') { const x = d === 'E' ? b[2] + 1 : b[0] - 1; for (let y = b[1]; y <= b[3]; y++) cells.push([x, y]); }
      else { const y = d === 'N' ? b[3] + 1 : b[1] - 1; for (let x = b[0]; x <= b[2]; x++) cells.push([x, y]); }
      if (!cells.every(([x, y]) => at(x, y) === FREE) || !better(r, cells.length)) continue;
      const w = b[2] - b[0] + 1 + (d === 'E' || d === 'W' ? 1 : 0), h = b[3] - b[1] + 1 + (d === 'N' || d === 'S' ? 1 : 0), asp = Math.max(w / h, h / w);
      const sc = (asp <= 2 ? 1000 : 0) - asp * 10 + cells.length;
      if (!pick || sc > pick.sc) pick = { d, cells, sc };
    }
    if (!pick) { active.shift(); continue; }
    for (const [x, y] of pick.cells) g[y * X + x] = r;
    area[r] += pick.cells.length;
    if (pick.d === 'E') b[2]++; else if (pick.d === 'W') b[0]--; else if (pick.d === 'N') b[3]++; else b[1]--;
  }
  // phase 2: L-shaped growth (GrowLShape): the longest run of free cells along one side
  active = rooms.map((_, i) => i);
  const cap = o.mode !== 'fill';
  while (active.length) {
    active.sort((a, b) => (area[a] / target[a] - area[b] / target[b]) || a - b);
    const r = active[0]; let pick = null;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const lines = {};
      for (let i = 0; i < N; i++) { if (g[i] !== r) continue; const x = i % X + dx, y = ((i / X) | 0) + dy; if (at(x, y) !== FREE) continue; const key = dx ? x : y; (lines[key] = lines[key] || []).push(dx ? y : x); }
      for (const key in lines) {
        const v = lines[key].sort((a, b) => a - b); let s0 = 0;
        for (let k = 1; k <= v.length; k++) if (k === v.length || v[k] !== v[k - 1] + 1) {
          const run = v.slice(s0, k); s0 = k;
          const use = cap && area[r] + run.length > target[r] ? run.slice(0, Math.max(0, target[r] - area[r])) : run; // ours: a run may be cut to the deficit
          if (!use.length || (cap && !better(r, use.length))) continue;
          if (!pick || use.length > pick.run.length) pick = { run: use, key: +key, dx };
        }
      }
    }
    if (!pick) { active.shift(); continue; }
    for (const t of pick.run) { const x = pick.dx ? pick.key : t, y = pick.dx ? t : pick.key; g[y * X + x] = r; }
    area[r] += pick.run.length;
  }
  // phase 3: gaps (FillGaps) in fill mode; in cap mode they stay as spare floor (circulation candidates)
  if (!cap) {
    let changed = true;
    while (changed) { changed = false; for (let i = 0; i < N; i++) { if (g[i] !== FREE) continue; const x = i % X, y = (i / X) | 0, cnt = {}; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = at(x + dx, y + dy); if (v >= 0) cnt[v] = (cnt[v] || 0) + 1; } let br = -1, bc = 0; for (const k in cnt) if (cnt[k] > bc) { bc = cnt[k]; br = +k; } if (br >= 0) { g[i] = br; area[br]++; changed = true; } } }
  }
  return { g, X, Y, R, area, target, facade, site, W, rooms, seeds };
}

// ---------- measures ----------
function measure(s) {
  const { g, X, Y, R, area, target, facade, W, rooms } = s;
  const at = (x, y) => (x < 0 || y < 0 || x >= X || y >= Y) ? -9 : g[y * X + x];
  const shared = []; for (let i = 0; i <= R; i++) shared.push(new Array(R + 1).fill(0));
  const facadeLen = new Array(R).fill(0), cells = []; for (let r = 0; r < R; r++) cells.push([]);
  let spare = 0, deep = [];
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
    const v = g[y * X + x]; if (v === -1) spare++;
    if (v < 0) continue; cells[v].push(y * X + x);
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const u = at(x + dx, y + dy); if (u === -9) facadeLen[v]++; else if (dx >= 0 && dy >= 0 && u !== v) { const a = u === -2 ? R : u, b = v; if (u >= 0 || u === -2) { shared[a][b]++; shared[b][a]++; } } }
  }
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const v = g[y * X + x]; if (v === -2) for (const [dx, dy] of [[-1, 0], [0, -1]]) { const u = at(x + dx, y + dy); if (u >= 0) { shared[R][u]++; shared[u][R]++; } } }
  let req = 0, met = 0, wreq = 0, wmet = 0; const unmet = [];
  for (let a = 0; a < R; a++) for (let b = a + 1; b <= R; b++) { const w = W[a][b]; if (!w) continue; req++; wreq += w; if (shared[a][b] * CELL >= DOOR) { met++; wmet += w; } else unmet.push(rooms[a][0] + '-' + (b === R ? 'core' : rooms[b][0])); }
  const err = area.map((a, r) => (a - target[r]) / target[r]);
  const noWindow = []; for (let r = 0; r < R; r++) if (rooms[r][2] && facadeLen[r] * CELL < 2) noWindow.push(rooms[r][0]);
  let rectSum = 0, nonRect = 0;
  for (let r = 0; r < R; r++) { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const i of cells[r]) { const x = i % X, y = (i / X) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } const rr = cells[r].length / ((x1 - x0 + 1) * (y1 - y0 + 1)); rectSum += rr; if (rr < 0.999) nonRect++; }
  const colIn = []; for (const p of s.site.columns) { const ns = [at(p[0] + 1, p[1]), at(p[0] - 1, p[1]), at(p[0], p[1] + 1), at(p[0], p[1] - 1)]; if (ns[0] >= 0 && ns.every(v => v === ns[0])) colIn.push(rooms[ns[0]][0] + '(' + target[ns[0]] + 'm2)'); }
  for (let r = 0; r < R; r++) { let m = 0; for (const i of cells[r]) m = Math.max(m, facade[i]); if (rooms[r][2] && m > DAYLIGHT) deep.push(rooms[r][0] + ' ' + m.toFixed(1) + 'm'); }
  const cen = cells.map(cs => { let sx = 0, sy = 0; for (const i of cs) { sx += i % X + 0.5; sy += ((i / X) | 0) + 0.5; } return [sx / cs.length, sy / cs.length]; });
  return { maxErr: Math.max(...err.map(Math.abs)), meanErr: err.reduce((t, e) => t + Math.abs(e), 0) / R, req, met, wsat: wmet / wreq, unmet, noWindow, nonRect, rectMean: rectSum / R, colIn, deep, spare, cen, cells };
}
function score(m) { return m.wsat * 10 - m.maxErr * 5 - m.noWindow.length * 2 - m.nonRect * 0.2; }

// largest axis-aligned rectangle of free floor (histogram method), for "plan v1 in the largest rectangle"
function largestRect(site) {
  const { X, Y } = site, h = new Array(X).fill(0); let best = 0;
  const blocked = (x, y) => !site.inside[y * X + x] || site.columns.some(p => p[0] === x && p[1] === y) || (site.core && x >= site.core.x && x < site.core.x + site.core.w && y >= site.core.y && y < site.core.y + site.core.h);
  for (let y = 0; y < Y; y++) { for (let x = 0; x < X; x++) h[x] = blocked(x, y) ? 0 : h[x] + 1; const st = []; for (let x = 0; x <= X; x++) { const v = x < X ? h[x] : 0; while (st.length && h[st[st.length - 1]] >= v) { const top = st.pop(), w = st.length ? x - st[st.length - 1] - 1 : x; best = Math.max(best, h[top] * w); } st.push(x); } }
  let usable = 0; for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (!blocked(x, y)) usable++;
  return { best, usable };
}

function timeIt(f, n) { const t = []; for (let k = 0; k < n; k++) { const a = process.hrtime.bigint(); f(); t.push(Number(process.hrtime.bigint() - a) / 1e6); } t.sort((a, b) => a - b); return t[Math.floor(n / 2)]; }
function line(name, m, ms) { return `${name.padEnd(30)} adj ${m.met}/${m.req} (weighted ${(m.wsat * 100).toFixed(0)}%)  area err max ${(m.maxErr * 100).toFixed(0)}% mean ${(m.meanErr * 100).toFixed(1)}%  no-window ${m.noWindow.length}  non-rect ${m.nonRect}/12  spare ${m.spare} m2  columns-in ${m.colIn.join(',') || '-'}${ms !== undefined ? '  ' + ms.toFixed(2) + ' ms' : ''}`; }
function moved(a, b) { // rooms whose centroid moved more than 1 m or whose cells overlap less than half (Jaccard)
  let n = 0, sum = 0;
  for (let r = 0; r < a.cen.length; r++) { const d = Math.hypot(a.cen[r][0] - b.cen[r][0], a.cen[r][1] - b.cen[r][1]); sum += d; const A = new Set(a.cells[r].map(i => i)), B = b.cells[r]; let inter = 0; for (const i of B) if (A.has(i)) inter++; const jac = inter / (A.size + B.length - inter); if (d > 1 || jac < 0.5) n++; }
  return { n, mean: sum / a.cen.length };
}
function remap(m, Xold, Xnew) { m.cells = m.cells.map(cs => cs.map(i => (i / Xold | 0) * Xnew + i % Xold)); return m; }

const out = [];
const log = s => { out.push(s); console.log(s); };
log('E-B1 constrained growth in real boundaries, ' + new Date().toISOString().slice(0, 10) + ', node ' + process.version);
log('Site: L-shaped plate, bar 30 x 11 m plus wing 18 x 9 m (492 m2), core 4 x 5 m fixed, 2 columns (1 cell each); 12 rooms, 422 m2 target; 14 weighted links (2 to the core).');
const site = lShape(30), lr = largestRect(site);
log(`Largest free axis-aligned rectangle: ${lr.best} m2 of ${lr.usable} m2 usable (${(100 * lr.best / lr.usable).toFixed(0)}%): what layout v1 would get if it planned only in the largest rectangle.`);
log('');
log('1. One solve, deterministic (median of 50 runs for time)');
for (const mode of ['cap', 'fill']) {
  const s = solve(site, ROOMS, LINKS, { mode }); const m = measure(s);
  log(line('mode ' + mode, m, timeIt(() => solve(site, ROOMS, LINKS, { mode }), 50)));
  log('   unmet: ' + (m.unmet.join(', ') || '-') + '   no window: ' + (m.noWindow.join(', ') || '-') + '   deeper than ' + DAYLIGHT + ' m: ' + (m.deep.join(', ') || '-'));
}
log('');
log('2. Alternatives: 30 seeded runs (Lopes: run N times, rank), cap mode, ranked by score = 10 x weighted adjacency - 5 x max area error - 2 x rooms without window - 0.2 x non-rectangular rooms');
{
  const res = []; const t0 = process.hrtime.bigint();
  for (let k = 1; k <= 30; k++) { const s = solve(site, ROOMS, LINKS, { mode: 'cap', seed: k }); if (s.error) { res.push({ k, err: s.error }); continue; } const m = measure(s); res.push({ k, m, sc: score(m) }); }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const ok = res.filter(r => r.m); ok.sort((a, b) => b.sc - a.sc);
  const det = measure(solve(site, ROOMS, LINKS, { mode: 'cap' }));
  log(`   30 runs in ${ms.toFixed(0)} ms; failed seeds ${res.length - ok.length}; deterministic score ${score(det).toFixed(2)}`);
  log('   best:   ' + line('seed ' + ok[0].k + ' score ' + ok[0].sc.toFixed(2), ok[0].m));
  log('   median: ' + line('seed ' + ok[(ok.length / 2) | 0].k + ' score ' + ok[(ok.length / 2) | 0].sc.toFixed(2), ok[(ok.length / 2) | 0].m));
  log('   worst:  ' + line('seed ' + ok[ok.length - 1].k + ' score ' + ok[ok.length - 1].sc.toFixed(2), ok[ok.length - 1].m));
  const sats = ok.map(r => r.m.met / r.m.req).sort((a, b) => a - b);
  log(`   adjacency met over the 30: min ${(sats[0] * 100).toFixed(0)}%, median ${(sats[sats.length >> 1] * 100).toFixed(0)}%, max ${(sats[sats.length - 1] * 100).toFixed(0)}%`);
}
log('');
log('3. Drag the outline: the bar\'s east edge from 30 m to 36 m and from 30 m to 24 m in 1 m steps; core and columns stay. Moved = centroid > 1 m or cell overlap (Jaccard) < 0.5 against the step before.');
const strategies = ['fresh', 'warm-centroid', 'warm-seed', 'keep'];
const tally = {}; strategies.forEach(k => { tally[k] = { moved: 0, shift: 0, adj: 0, err: 0, steps: 0 }; });
for (const dir of [1, -1]) {
  const prev = {}; let Xp = null;
  for (let W = 30; dir > 0 ? W <= 36 : W >= 24; W += dir) {
    const st = lShape(W), cells = [];
    for (const k of strategies) {
      let opt = { mode: 'cap' };
      if (prev[k]) {
        const P = prev[k], rem = i => (i / Xp | 0) * st.X + i % Xp;
        if (k === 'warm-centroid') opt.warm = P.m.cen;
        if (k === 'warm-seed') opt.seedCells = P.s.seeds.map(rem);
        if (k === 'keep') { opt.seedCells = P.s.seeds.map(rem); opt.keep = P.m.cells.map(cs => cs.map(rem)); }
      }
      const s2 = solve(st, ROOMS, LINKS, opt), m2 = measure(s2);
      if (prev[k]) { const P = prev[k], rem = i => (i / Xp | 0) * st.X + i % Xp; const mv = moved({ cen: P.m.cen, cells: P.m.cells.map(cs => cs.map(rem)) }, m2); const t = tally[k]; t.moved += mv.n; t.shift += mv.mean; t.adj += m2.met / m2.req; t.err += m2.maxErr; t.steps++; cells.push(`${k} ${mv.n}/12 (${mv.mean.toFixed(2)} m) adj ${m2.met}/${m2.req} err ${(m2.maxErr * 100).toFixed(0)}% spare ${m2.spare}`); }
      prev[k] = { s: s2, m: m2 };
    }
    log(`   W=${W}: ` + (cells.length ? cells.join(' | ') : 'start'));
    Xp = st.X;
  }
}
log('   Over the 12 steps, per strategy: rooms moved per step, mean centroid shift, mean adjacency met, mean max area error');
for (const k of strategies) { const t = tally[k]; log(`   ${k.padEnd(14)} ${(t.moved / t.steps).toFixed(2)}/12 moved, ${(t.shift / t.steps).toFixed(2)} m, adjacency ${(100 * t.adj / t.steps).toFixed(0)}%, max err ${(100 * t.err / t.steps).toFixed(0)}%`); }
log('');
log('4. Edges');
{ // too small: shrink the bar until the targets no longer fit
  for (const W of [22, 20, 18]) { const st = lShape(W), s = solve(st, ROOMS, LINKS, { mode: 'cap' }); if (s.error) { log(`   W=${W}: ${s.error}`); continue; } const m = measure(s); const usable = largestRect(st).usable; log(`   W=${W}: usable ${usable} m2 for 422 m2 of targets: max err ${(m.maxErr * 100).toFixed(0)}%, mean ${(m.meanErr * 100).toFixed(1)}%, shortfall ${422 - m.cells.reduce((t, c) => t + c.length, 0)} m2, adj ${m.met}/${m.req}`); }
}
{ // a column inside a small room: move a column into the middle of where offA/offB grow
  const base = measure(solve(site, ROOMS, LINKS, { mode: 'cap' }));
  const col = [];
  for (let y = 1; y < 19; y++) for (let x = 1; x < 29; x++) { const st = lShape(30, { columns: [[x, y], [14, 15]] }); if (!st.inside[y * st.X + x]) continue; const c = st.core; if (x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h) continue; const m = measure(solve(st, ROOMS, LINKS, { mode: 'cap' })); if (m.colIn.length) col.push(m.colIn[0]); }
  const small = col.filter(s => +s.match(/\((\d+)m2\)/)[1] < 25);
  log(`   column swept over every free cell (${col.length} positions end inside a room): inside a room under 25 m2 ${small.length} times (${[...new Set(small)].join(', ')})`);
  log(`   base layout columns inside: ${base.colIn.join(', ') || 'none'}`);
}
{ // deep plate
  for (const n of [18, 24, 30, 36]) { const st = square(n); let tot = 0, deep = 0; const s = solve(st, ROOMS, LINKS, { mode: 'cap' }); for (let i = 0; i < n * n; i++) { if (s.g[i] < -1) continue; tot++; if (s.facade[i] > DAYLIGHT) deep++; } const m = measure(s); log(`   square plate ${n} x ${n} m, core in the middle: ${(100 * deep / tot).toFixed(0)}% of the floor beyond ${DAYLIGHT} m from a facade; window rooms reaching deeper: ${m.deep.join(', ') || '-'}; no window: ${m.noWindow.join(', ') || '-'}`); }
}
if (process.argv[2] === '--write') { const fs = await import('node:fs'); fs.writeFileSync(new URL('./e-b1-results.txt', import.meta.url), out.join('\n') + '\n'); }
