"""H5 experiment 2: a least-cost path across a small slope raster with a 1:20 running-slope limit.

2026-12-10, research-adaptive-layout/landscape-automation.md, part 6.
Python 3 standard library only; deterministic. Run: python3 -I landscape_slope_path.py

The ground: 120 x 60 cells of 1 m, a ridge 2.5 m high and 50 m wide across the middle between two points A (west)
and B (east), and a saddle (a pass at 30% of the ridge's height) near the north edge. Dijkstra on the cells, moves to 8 or 16 neighbours, cost =
horizontal length of the move (a path's length). A move's running slope = |dz| / length, dz from the heights at
its two ends (the steepest point along a long 16-neighbour move is not checked: a stated simplification).
Cases:
  free       no slope limit (the shortest path)
  1:20       moves steeper than 5% refused, as Esri's Binary vertical factor refuses moves outside its cut
             angles (atan 0.05 = 2.862 degrees)
  1:12       moves steeper than 8.33% refused (an ADA ramp run's slope; landings and the 30 in rise are not modelled)
  ABA trail  a cost, not a wall: moves over 5% cost more, over 8.33% more again, over 12% refused (a stand-in that
             keeps steep stretches short; ABA 1017.7.1's segment lengths and its 30% share are then checked on the result)
Reported: whether a path exists, its length, the straight distance, its steepest move, and its share over 1:20 and 1:12.
"""
import heapq
import math

NX, NZ = 120, 60

def height(i, j):
    # a ridge along x = 60, 2.5 m high, 25 m half-width (a cosine bump), lowered to 30% of it in a saddle about row 52
    x = i + 0.5; z = j + 0.5
    d = abs(x - 60.0)
    ridge = 2.5 * (0.5 + 0.5 * math.cos(math.pi * d / 25.0)) if d < 25 else 0.0
    saddle = 1.0 - 0.7 * max(0.0, 1.0 - abs(z - 52.0) / 10.0)   # 1 far from the saddle, 0.3 at its middle
    return ridge * saddle

H = [[height(i, j) for j in range(NZ)] for i in range(NX)]
N8 = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)]
N16 = N8 + [(2, 1), (1, 2), (-1, 2), (-2, 1), (-2, -1), (-1, -2), (1, -2), (2, -1)]

def cost_of(slope, mode):
    if mode == 'free':
        return 1.0
    if mode == '1:20':
        return 1.0 if slope <= 0.05 + 1e-12 else None
    if mode == '1:12':
        return 1.0 if slope <= 1 / 12 + 1e-12 else None
    if mode == 'ABA':
        if slope <= 0.05 + 1e-12:
            return 1.0
        if slope <= 1 / 12 + 1e-12:
            return 3.0
        if slope <= 0.12 + 1e-12:
            return 10.0
        return None

def solve(a, b, nb, mode):
    dist = {a: 0.0}; prev = {}; pq = [(0.0, a)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == b:
            break
        if d > dist.get(u, float('inf')):
            continue
        for di, dj in nb:
            v = (u[0] + di, u[1] + dj)
            if not (0 <= v[0] < NX and 0 <= v[1] < NZ):
                continue
            L = math.hypot(di, dj); s = abs(H[v[0]][v[1]] - H[u[0]][u[1]]) / L
            f = cost_of(s, mode)
            if f is None:
                continue
            nd = d + L * f
            if nd < dist.get(v, float('inf')):
                dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
    if b not in dist:
        return None
    path = [b]
    while path[-1] != a:
        path.append(prev[path[-1]])
    return path[::-1]

def describe(path):
    L = 0.0; smax = 0.0; over20 = 0.0; over12 = 0.0; runs = []; cur = 0.0
    for u, v in zip(path, path[1:]):
        l = math.hypot(v[0] - u[0], v[1] - u[1]); s = abs(H[v[0]][v[1]] - H[u[0]][u[1]]) / l
        L += l; smax = max(smax, s)
        if s > 0.05 + 1e-12:
            over20 += l; cur += l
        else:
            if cur:
                runs.append(cur)
            cur = 0.0
        if s > 1 / 12 + 1e-12:
            over12 += l
    if cur:
        runs.append(cur)
    return L, smax, over20, over12, max(runs) if runs else 0.0

def main():
    A = (10, 20); B = (109, 20)
    straight = math.hypot(B[0] - A[0], B[1] - A[1])
    print('ground %d x %d cells of 1 m; ridge max %.2f m; saddle min %.2f m; A %s B %s; straight %.1f m'
          % (NX, NZ, max(max(r) for r in H), min(H[60][j] for j in range(NZ)), A, B, straight))
    # the ridge's own steepest gradient, for reference
    g = 0.0
    for i in range(NX - 1):
        g = max(g, abs(H[i + 1][20] - H[i][20]))
    print('steepest gradient across the ridge on row 20: %.3f (%.1f%%)' % (g, 100 * g))
    for nbname, nb in (('8 neighbours', N8), ('16 neighbours', N16)):
        for mode in ('free', '1:20', '1:12', 'ABA'):
            p = solve(A, B, nb, mode)
            if p is None:
                print('%-13s %-5s no path' % (nbname, mode)); continue
            L, smax, o20, o12, run = describe(p)
            ys = [q[1] for q in p]
            print('%-13s %-5s length %6.1f m (%.3f x straight); steepest move %.1f%%; over 1:20 %.1f m, over 1:12 %.1f m, '
                  'longest run over 1:20 %.1f m; northmost cell row %d'
                  % (nbname, mode, L, L / straight, 100 * smax, o20, o12, run, max(ys)))

if __name__ == '__main__':
    main()
