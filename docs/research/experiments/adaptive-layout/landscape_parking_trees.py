"""H5 experiment 3: parking-lot islands and trees by two ordinances' rules, and the stall geometry by angle.

2026-12-10, research-adaptive-layout/landscape-automation.md, part 6.
Python 3 standard library only; deterministic. Run: python3 -I landscape_parking_trees.py

Rules, as read at the source on 2026-12-10 (paraphrased; the note cites the sections):
  NYC Zoning Resolution 37-922 (last amended 2023-12-06): lots of 36+ spaces or 12,000+ sq ft; one tree per 8
    spaces, a fraction of one half or more counts as one; each tree in an island of 150+ sq ft of pervious area, the
    tree centred in an 8 x 8 ft planted area, trees in one island 25+ ft apart; each end space of a row of 5+ abuts an
    island or the perimeter; at most 15 spaces between islands; lots of 150,000+ sq ft also need a continuous 8 ft
    island along every other row.
  Henderson County NC Land Development Code 42-170 to 42-173: lots of 10+ spaces; one tree per 5 spaces (the text
    gives no rounding: both readings are shown); trees in the lot or within 20 ft of it; every space within 60 ft of
    a tree trunk; with several bays, one third of the trees in islands of 130+ sq ft per tree and 8+ ft wide.
  CivilCraft 0.13 parking.js defaults (read as code): an island every 10 stalls (maxRun) and at both row ends, each
    island as wide as a whole number of stalls (islandW 6 ft rounds up to one 9 ft stall), one tree per island.
The lot: 90-degree stalls 9 x 18 ft, 24 ft two-way aisles, two double-loaded bays = 4 rows, each row a run of n
stalls' worth of length (islands take stall positions).
"""
import math

def round_half_up(x):
    return int(math.floor(x + 0.5))

def nyc_row(positions):
    """Islands for one row of `positions` stall-widths: both ends, then at most 15 stalls between islands.
    Returns (stalls, islands, island_index_list)."""
    isl = [0, positions - 1] if positions >= 5 + 2 else []
    stalls_between = []
    marks = set(isl)
    run = 0; k = 1 if isl else 0
    last = positions - 1 if isl else positions
    while k < last:
        if run == 15:
            marks.add(k); run = 0
        else:
            run += 1
        k += 1
    stalls = positions - len(marks)
    return stalls, sorted(marks)

def civil_row(positions, max_run=10):
    marks = {0, positions - 1} if positions >= 4 else set()
    n = 0; k = 0
    while k < positions:
        if k in marks:
            n = 0; k += 1; continue
        n += 1
        if n == max_run and k + 1 < positions - 2:
            marks.add(k + 1); k += 2; n = 0; continue
        k += 1
    return positions - len(marks), sorted(marks)

def coverage(rows, trees, radius_ft):
    """Share of stalls whose nearest corner is within radius of a tree trunk (Henderson's 60 ft test: 'any portion')."""
    ok = 0; tot = 0
    for stalls in rows:
        for (x0, y0, x1, y1) in stalls:
            tot += 1
            corners = [(x0, y0), (x1, y0), (x0, y1), (x1, y1)]
            # nearest point of the stall rectangle to each tree
            hit = False
            for tx, ty in trees:
                nx = min(max(tx, x0), x1); ny = min(max(ty, y0), y1)
                if math.hypot(nx - tx, ny - ty) <= radius_ft:
                    hit = True; break
            ok += hit
    return ok, tot

def lot(positions, rule):
    W, L, AISLE = 9.0, 18.0, 24.0
    # rows' y: row0 0-18, aisle 18-42, row1 42-60 | row2 60-78, aisle 78-102, row3 102-120
    ys = [(0, 18), (42, 60), (60, 78), (102, 120)]
    rows = []; trees = []; islands = 0; stalls = 0
    for (y0, y1) in ys:
        if rule == 'nyc':
            n, marks = nyc_row(positions)
        else:
            n, marks = civil_row(positions)
        row = []
        for k in range(positions):
            if k in marks:
                trees.append((k * W + W / 2, (y0 + y1) / 2))
            else:
                row.append((k * W, y0, k * W + W, y1))
        rows.append(row); islands += len(marks); stalls += n
    return stalls, islands, rows, trees

def main():
    print('== Stall geometry by angle: stall 9 x 18 ft (the vehicle projection perpendicular to the aisle and the')
    print('   width along the aisle), against the Salt Lake City F1.c2 table (9 ft stall) and Burr Ridge App. V (9 x 19 ft)')
    slc = {45: (16 + 10 / 12, 12 + 6 / 12, 46 + 4 / 12), 60: (18 + 3 / 12, 14 + 7 / 12, 51 + 1 / 12), 75: (18 + 6 / 12, 17 + 10 / 12, 54 + 10 / 12), 90: (17 + 6 / 12, 22 + 7 / 12, 57 + 7 / 12)}
    burr = {45: (20, 13, 53), 60: (21, 17, 59), 90: (18, 24, 60)}
    for a in (45, 60, 75, 90):
        t = math.radians(a)
        for (w, l, tag) in ((9, 18, '9x18'), (9, 19, '9x19')):
            depth = l * math.sin(t) + w * math.cos(t); along = w / math.sin(t)
            line = '  %2d deg %s: depth %.2f ft, width along aisle %.2f ft' % (a, tag, depth, along)
            if tag == '9x19' and a in burr:
                d, ai, m = burr[a]
                line += ' | Burr Ridge depth %d, aisle %d, wall-to-wall %d = 2 x %d + %d -> %s' % (d, ai, m, d, ai, 'adds up' if 2 * d + ai == m else 'differs')
            if tag == '9x18' and a in slc:
                p, ai, m = slc[a]
                line += ' | SLC projection %.2f, aisle %.2f, module %.2f = 2p + aisle %.2f' % (p, ai, m, 2 * p + ai)
            print(line)
    print()
    for positions in (12, 24, 40):
        print('== Lot: 4 rows x %d stall positions (%d positions)' % (positions, 4 * positions))
        for rule in ('nyc', 'civil'):
            stalls, islands, rows, trees = lot(positions, rule)
            area = positions * 9 * 120
            if rule == 'nyc':
                need = round_half_up(stalls / 8.0)
                applies = stalls >= 36 or area >= 12000
                cap = islands  # one tree per one-stall island: 9 x 18 = 162 sq ft >= 150, 9 ft >= 8 ft for the 8 x 8 area
                print('  NYC 37-922 (applies: %s): stalls %d, islands %d (each 9 x 18 = 162 sq ft), trees required %d, '
                      'island places %d -> %s' % (applies, stalls, islands, need, cap, 'enough' if cap >= need else 'short by %d' % (need - cap)))
            else:
                print('  CivilCraft defaults: stalls %d, islands %d, one tree each = %d trees' % (stalls, islands, islands))
                need_nyc = round_half_up(stalls / 8.0)
                print('    against NYC: %d required -> %s' % (need_nyc, 'meets' if islands >= need_nyc else 'short by %d' % (need_nyc - islands)))
            # Henderson County
            hc_ceil = math.ceil(stalls / 5.0); hc_floor = stalls // 5; hc_isl = math.ceil(hc_ceil / 3.0)
            ok, tot = coverage(rows, trees, 60.0)
            print('    Henderson 42-171/173: trees %d (rounded up) or %d (down); in islands at least %d; trees placed %d; '
                  'stalls within 60 ft of a trunk %d of %d; island 162 sq ft >= 130 per tree, 9 ft >= 8 ft'
                  % (hc_ceil, hc_floor, hc_isl, len(trees), ok, tot))
        print()

if __name__ == '__main__':
    main()
