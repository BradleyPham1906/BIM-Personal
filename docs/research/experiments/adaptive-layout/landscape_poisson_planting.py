"""H5 experiment 1: Poisson-disc planting in a polygon, two species mixes, counted.

2026-12-10, research-adaptive-layout/landscape-automation.md, part 6.
Python 3 standard library only; no input files; deterministic seeds. Run: python3 -I landscape_poisson_planting.py

What it measures, per bed and per mix, over 20 seeds:
  - Bridson (2007) Poisson-disc sampling inside a polygon at a minimum spacing r (k = 30 tries), species then
    assigned to the points by the mix's shares (largest remainder), and a multi-class variant where each
    candidate is given a species first and must keep (r_i + r_j) / 2 from every other plant;
  - the counts against the quantity rules practice uses: area / s^2 (square), area * 2 / (sqrt(3) s^2)
    (triangular), each at the on-centre spacing s;
  - the closest pair (the rule kept), the achieved shares, and the spacing scale that makes a Poisson-disc
    bed carry the triangular quantity.
"""
import math
import random

def area(poly):
    a = 0.0
    for i in range(len(poly)):
        x0, y0 = poly[i]; x1, y1 = poly[(i + 1) % len(poly)]
        a += x0 * y1 - x1 * y0
    return abs(a) / 2.0

def inside(poly, x, y):
    c = False; n = len(poly); j = n - 1
    for i in range(n):
        xi, yi = poly[i]; xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c

def bbox(poly):
    xs = [p[0] for p in poly]; ys = [p[1] for p in poly]
    return min(xs), min(ys), max(xs), max(ys)

def bridson(poly, r, rng, k=30):
    """Bridson 2007, steps 0-2, restricted to the polygon (a candidate outside is rejected)."""
    x0, y0, x1, y1 = bbox(poly)
    cell = r / math.sqrt(2)
    nx = int((x1 - x0) / cell) + 1; ny = int((y1 - y0) / cell) + 1
    grid = [-1] * (nx * ny)
    pts = []
    def gi(x, y):
        return int((x - x0) / cell), int((y - y0) / cell)
    def ok(x, y):
        if not (x0 <= x <= x1 and y0 <= y <= y1) or not inside(poly, x, y):
            return False
        cx, cy = gi(x, y)
        for j in range(max(0, cy - 2), min(ny, cy + 3)):
            for i in range(max(0, cx - 2), min(nx, cx + 3)):
                q = grid[j * nx + i]
                if q >= 0 and (pts[q][0] - x) ** 2 + (pts[q][1] - y) ** 2 < r * r:
                    return False
        return True
    while True:  # step 1: a first sample inside the polygon
        x = rng.uniform(x0, x1); y = rng.uniform(y0, y1)
        if inside(poly, x, y):
            break
    pts.append((x, y)); cx, cy = gi(x, y); grid[cy * nx + cx] = 0
    active = [0]
    while active:
        a = rng.randrange(len(active)); px, py = pts[active[a]]
        found = False
        for _ in range(k):
            ang = rng.uniform(0, 2 * math.pi); rad = math.sqrt(rng.uniform(r * r, 4 * r * r))  # uniform in the annulus
            x = px + rad * math.cos(ang); y = py + rad * math.sin(ang)
            if ok(x, y):
                pts.append((x, y)); cx, cy = gi(x, y); grid[cy * nx + cx] = len(pts) - 1
                active.append(len(pts) - 1); found = True
                break
        if not found:
            active[a] = active[-1]; active.pop()
    return pts

def shares(mix, n):
    """Largest remainder: n plants split by the mix's percentages, summing exactly to n."""
    tot = sum(p for _, p in mix)
    raw = [p / tot * n for _, p in mix]
    out = [int(math.floor(v)) for v in raw]
    rest = n - sum(out)
    order = sorted(range(len(mix)), key=lambda i: -(raw[i] - out[i]))
    for i in order[:rest]:
        out[i] += 1
    return out

def multiclass(poly, mix, radii, rng, k=30):
    """Each candidate is drawn a species by the mix's shares, then must keep (r_i + r_j)/2 from each plant.
    A plain O(n^2) check (beds here are small); a method sketch, not Wei (2010)'s algorithm, which was not read."""
    x0, y0, x1, y1 = bbox(poly)
    names = [m[0] for m in mix]; tot = sum(m[1] for m in mix)
    cum = []; c = 0.0
    for _, p in mix:
        c += p / tot; cum.append(c)
    def draw():
        u = rng.random()
        for i, v in enumerate(cum):
            if u <= v:
                return i
        return len(cum) - 1
    pts = []
    def ok(x, y, s):
        if not inside(poly, x, y):
            return False
        for (qx, qy, qs) in pts:
            d = (radii[s] + radii[qs]) / 2
            if (qx - x) ** 2 + (qy - y) ** 2 < d * d:
                return False
        return True
    while True:
        x = rng.uniform(x0, x1); y = rng.uniform(y0, y1)
        if inside(poly, x, y):
            break
    pts.append((x, y, draw())); active = [0]
    rmax = max(radii)
    while active:
        a = rng.randrange(len(active)); px, py, ps = pts[active[a]]
        found = False
        for _ in range(k):
            s = draw(); d = (radii[s] + radii[ps]) / 2
            ang = rng.uniform(0, 2 * math.pi); rad = math.sqrt(rng.uniform(d * d, 4 * d * d))
            x = px + rad * math.cos(ang); y = py + rad * math.sin(ang)
            if ok(x, y, s):
                pts.append((x, y, s)); active.append(len(pts) - 1); found = True
                break
        if not found:
            active[a] = active[-1]; active.pop()
    counts = [0] * len(mix)
    for p in pts:
        counts[p[2]] += 1
    return pts, counts

def closest(pts):
    best = float('inf')
    for i in range(len(pts)):
        for j in range(i + 1, len(pts)):
            d = math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1])
            if d < best:
                best = d
    return best

def tri_grid_count(poly, s):
    """Plants of a triangular (equilateral) grid at spacing s whose centres fall in the polygon, grid origin at the bbox corner."""
    x0, y0, x1, y1 = bbox(poly); h = s * math.sqrt(3) / 2; n = 0; row = 0; y = y0 + 1e-9
    while y <= y1:
        x = x0 + (s / 2 if row % 2 else 0) + 1e-9
        while x <= x1:
            if inside(poly, x, y):
                n += 1
            x += s
        y += h; row += 1
    return n

BEDS = {
    # an L-shaped shrub bed 20 m x 12 m less a 8 m x 6 m notch: 192 m2
    'L-bed 192 m2': [(0, 0), (20, 0), (20, 6), (12, 6), (12, 12), (0, 12)],
    # a long thin parking-island bed 2.4 m x 30 m: 72 m2 (edges dominate)
    'strip 72 m2': [(0, 0), (30, 0), (30, 2.4), (0, 2.4)],
}
MIXES = {
    # shrubs on 1.0 m centres: three species 50 / 30 / 20 %
    'shrubs s=1.0 m, 50/30/20': ([('Ilex glabra', 50), ('Itea virginica', 30), ('Clethra alnifolia', 20)], 1.0),
    # groundcover on 0.45 m centres (18 in): two species 70 / 30 %
    'groundcover s=0.45 m, 70/30': ([('Pachysandra procumbens', 70), ('Phlox stolonifera', 30)], 0.45),
}

def main():
    runs = 20
    print('runs per case:', runs, '| Bridson k = 30')
    for bname, poly in BEDS.items():
        A = area(poly)
        for mname, (mix, s) in MIXES.items():
            sq = A / (s * s); tri = A * 2 / (math.sqrt(3) * s * s); trig = tri_grid_count(poly, s)
            counts = []; mins = []
            for seed in range(runs):
                pts = bridson(poly, s, random.Random(seed))
                counts.append(len(pts))
                if seed < 3:
                    mins.append(closest(pts))
            mean = sum(counts) / runs
            sd = math.sqrt(sum((c - mean) ** 2 for c in counts) / (runs - 1))
            print('\n== %s | %s | area %.1f m2' % (bname, mname, A))
            print('  rule, square   A/s^2            = %.1f' % sq)
            print('  rule, triangle 2A/(sqrt3 s^2)   = %.1f   (a triangular grid laid in the bed: %d)' % (tri, trig))
            print('  Poisson-disc at r = s: mean %.1f, sd %.1f, min %d, max %d  -> %.3f of the triangular rule, %.3f of the square rule'
                  % (mean, sd, min(counts), max(counts), mean / tri, mean / sq))
            print('  closest pair, first 3 seeds: %s (rule kept: >= %.3f)' % (', '.join('%.3f' % m for m in mins), s))
            print('  shares of the mean count by largest remainder:', dict(zip([m[0] for m in mix], shares(mix, round(mean)))))
            # spacing scale so the Poisson bed carries the triangular quantity
            scale = math.sqrt(mean / tri)
            c2 = [len(bridson(poly, s * scale, random.Random(100 + seed))) for seed in range(runs)]
            print('  r = %.3f s (= sqrt(mean / triangular)): mean %.1f, %.3f of the triangular rule'
                  % (scale, sum(c2) / runs, sum(c2) / runs / tri))
        # multi-class: shrubs at 1.0 m and a larger accent at 1.8 m, 80/20
        mix = [('Ilex glabra', 80), ('Viburnum dentatum', 20)]; radii = [1.0, 1.8]
        res = [multiclass(poly, mix, radii, random.Random(seed)) for seed in range(runs)]
        tot = [sum(c) for _, c in res]; acc = [c[1] / sum(c) for _, c in res]
        mean = sum(tot) / runs
        # the quantity a rule-based count would give: A / sum(share_i * tri-area_i)
        per = sum(p / 100.0 * (math.sqrt(3) / 2) * r * r for (_, p), r in zip(mix, radii))
        print('\n== %s | multi-class 80/20 at 1.0 m and 1.8 m, (ri + rj)/2 between species' % bname)
        print('  plants mean %.1f (min %d, max %d); accent share achieved mean %.3f (asked 0.200, min %.3f, max %.3f)'
              % (mean, min(tot), max(tot), sum(acc) / runs, min(acc), max(acc)))
        print('  triangular rule on the mix (A / sum share_i * (sqrt3/2) r_i^2) = %.1f -> Poisson %.3f of it' % (A / per, mean / (A / per)))
        # largest first: the accent's quota placed first (a dart throw at its own spacing, stopped at the quota),
        # then the shrubs fill around it at (r_i + r_j)/2; the quota is the share of the count the first pass gave
        res2 = []
        for seed in range(runs):
            rng = random.Random(500 + seed)
            quota = int(round(0.2 * mean))
            acc_pts = [p for p in bridson(poly, radii[1], rng)]
            rng.shuffle(acc_pts); acc_pts = acc_pts[:quota]
            pts = [(x, y, 1) for x, y in acc_pts]
            fill = bridson(poly, radii[0], rng)
            for x, y in fill:
                if all((x - qx) ** 2 + (y - qy) ** 2 >= ((radii[0] + radii[qs]) / 2) ** 2 for qx, qy, qs in pts):
                    pts.append((x, y, 0))
            n = len(pts); res2.append((n, len(acc_pts) / n))
        print('  largest first (accent quota %d placed, shrubs fill): plants mean %.1f; accent share mean %.3f (min %.3f, max %.3f)'
              % (int(round(0.2 * mean)), sum(r[0] for r in res2) / runs, sum(r[1] for r in res2) / runs,
                 min(r[1] for r in res2), max(r[1] for r in res2)))

if __name__ == '__main__':
    main()
