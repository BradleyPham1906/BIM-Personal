"""e02: how many different sizes, colours, corners and layers the stylesheet uses, by file. Reads src/css only. python3 e02-style.py"""
import re, glob, collections, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..')
files = sorted(glob.glob(os.path.join(root, 'src/css/**/*.css'), recursive=True))
kinds = {'font-size': r'font-size:\s*([^;}!]+)', 'border-radius': r'border-radius:\s*([^;}!]+)', 'z-index': r'z-index:\s*(-?\d+)', 'gap': r'(?<![\w-])gap:\s*([^;}!]+)', 'box-shadow': r'box-shadow:\s*([^;}!]+)', 'font-weight': r'font-weight:\s*([^;}!]+)'}
tot = {k: collections.Counter() for k in kinds}; hexes = collections.Counter(); rgba = collections.Counter(); var = collections.Counter(); per = []; imp = 0
for f in files:
    s = re.sub(r'/\*.*?\*/', '', open(f, encoding='utf8').read(), flags=re.S)
    for k, r in kinds.items(): tot[k].update(x.strip() for x in re.findall(r, s))
    uses = re.sub(r'--[\w-]+\s*:[^;}]+', '', s)  # a colour given to a name is a definition, not a use
    h = [x.lower() for body in re.findall(r'\{([^{}]*)\}', uses) for x in re.findall(r'#[0-9a-fA-F]{3,8}\b', body)]; hexes.update(h); rgba.update(re.sub(r'\s', '', x) for x in re.findall(r'rgba?\([^)]+\)', uses)); v = re.findall(r'var\((--[\w-]+)', uses); var.update(v)
    imp += s.count('!important'); per.append((len(h), len(v), os.path.relpath(f, root)))
print(len(files), 'files;', imp, '!important')
for k, c in tot.items(): print(k, len(c), 'values;', c.most_common(14))
print('colours written out', len(hexes), 'hex in', sum(hexes.values()), 'places;', len(rgba), 'rgb in', sum(rgba.values()), 'places; colours by name', len(var), 'names in', sum(var.values()), 'places')
print('most written-out colours by file:'); [print(' ', a, 'written,', b, 'by name', c) for a, b, c in sorted(per, reverse=True)[:12]]
