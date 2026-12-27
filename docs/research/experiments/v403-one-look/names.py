"""V403 C-03, C-04: the values written out in src/css replaced by the names of tokens.css. Run once, kinds in order; prints what it left.
python3 names.py text corners layers shadows colours"""
import re, glob, sys, collections, colorsys, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
KINDS = sys.argv[1:] or ['text', 'corners', 'layers', 'shadows', 'colours']
OUT = {'tokens.css', 'boards.css', 'boards-arranged.css', 'boards-design.css'}          # print colours: data
left = collections.Counter(); done = collections.Counter()

def size(v):
    m = re.fullmatch(r'([\d.]+)px', v)
    if not m: return None
    n = float(m.group(1))
    if n == 16: return 'var(--t-touch)'
    if n == 0 or n > 26 or n in (17, 18): return None
    return 'var(--t-%s)' % ('note' if n < 11.5 else 'small' if n < 12.5 else 'body' if n < 14 else 'head' if n < 16 else 'title')
def weight(v): 
    n = int(v); return 'var(--w-%s)' % ('body' if n < 450 else 'name' if n < 600 else 'head')
def text(p, v):
    if p == 'font-size': return size(v)
    if p == 'font-weight' and v.isdigit(): return weight(v)
    if p == 'font' and v != 'inherit':
        m = re.fullmatch(r'(?:(\d00|\d50)\s+)?([\d.]+px)(/[\d.]+)?\s+(.+)', v)
        if not m or not size(m.group(2)): return None
        fam = m.group(4); fam = 'var(--font)' if re.search(r'Inter|Segoe|system-ui', fam) and 'mono' not in fam else fam
        if fam == 'inherit': return None
        return ((weight(m.group(1)) + ' ') if m.group(1) else '') + size(m.group(2)) + (m.group(3) or '') + ' ' + fam
def corners(p, v):
    if p != 'border-radius': return None
    def one(x):
        m = re.fullmatch(r'(\d+)px', x)
        if not m or int(m.group(1)) > 14: return x
        n = int(m.group(1)); return 'var(--r-%s)' % ('field' if n < 6 else 'button' if n < 10 else 'panel')
    n = ' '.join(one(x) for x in v.split()); return n if n != v else None
Z = {9500:'drawing',9550:'page',9560:'page+1',9590:'page+2',9600:'zone',9615:'zone+1',9620:'zone+2',9640:'zone+3',9650:'card',9655:'card+1',9660:'card+2',9700:'menu',
     9980:'window-4',9985:'window-3',9990:'window-2',10000:'window',10040:'window+1',10050:'window+2',10060:'window+3',10070:'window+4',10080:'window+5',
     20000:'report',20001:'report+1',20005:'report+2',30000:'report+3',99980:'top',99990:'top+1',100000:'top+2'}
def layers(p, v):
    if p != 'z-index' or not v.isdigit() or int(v) not in Z: return None
    m = re.fullmatch(r'(\w+)([+-]\d)?', Z[int(v)]); return 'var(--z-%s)' % m.group(1) if not m.group(2) else 'calc(var(--z-%s) %s %s)' % (m.group(1), m.group(2)[0], m.group(2)[1])
def shadows(p, v):
    if p != 'box-shadow': return None
    m = re.fullmatch(r'-?\d+(?:px)? -?\d+(?:px)? (\d+)px rgba\((\d+),(\d+),(\d+),(0?\.\d+)\)', v.replace(', ', ','))
    if not m or int(m.group(1)) < 12: return None
    return 'var(--e-%s)' % ('menu' if int(m.group(1)) < 36 else 'window')

HX = re.compile(r'#[0-9a-fA-F]{3,8}\b')
def rgb(h):
    h = h[1:]; h = ''.join(c * 2 for c in h) if len(h) == 3 else h
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) if len(h) == 6 else None
def lum(c): return .299 * c[0] + .587 * c[1] + .114 * c[2]
def onfill(body):
    b = ' '.join(re.findall(r'background(?:-color)?\s*:\s*([^;]+)', body)); m = [colour('background', h, False, '') for h in HX.findall(b)]
    return any(x in (None, 'var(--m-on)', 'var(--m-soft)') for x in m) or 'var(--m-on)' in b or 'var(--cs-on)' in b
def colour(p, h, light, body):
    c = rgb(h)
    if not c: return None
    hh, l, s = colorsys.rgb_to_hls(*[x / 255 for x in c]); hue = hh * 360; ch = max(c) - min(c); L = lum(c)
    ink = p in ('color', 'fill', 'stroke', 'caret-color', '-webkit-text-fill-color'); line = p.startswith('border') or p.startswith('outline') or p == 'box-shadow'
    grey = ch <= 34 and (s < .30 or L < 55 or L > 215)
    if grey:
        if ink:
            if L > 250: return 'var(--n-white)' if light or onfill(body) else 'var(--n-ink)'     # white words stay white only on a colour
            if light: return None if L > 200 else 'var(--n-ink)' if L < 72 else 'var(--n-dim)'
            if L < 70: return None                                                       # dark words on a bright ground, in both looks
            return 'var(--n-ink)' if L > 186 else 'var(--n-dim)'
        if light:
            if line: return 'var(--n-line)' if L > 150 else None
            return None if L < 190 else 'var(--n-1)' if L > 250 else 'var(--n-2)' if L > 246 else 'var(--n-0)' if L > 240 else 'var(--n-3)' if L > 218 else 'var(--n-line)'
        if line: return 'var(--n-line)' if 34 < L < 110 else None
        if L > 110: return None                                                          # paper, a knob: light in both looks
        return 'var(--n-0)' if L < 27 else 'var(--n-1)' if L < 38.5 else 'var(--n-2)' if L < 47 else 'var(--n-3)' if L < 62 else 'var(--n-line)'
    if 195 <= hue <= 228 and s > .3:
        if ink: return ('var(--m-onink)' if L < 150 else None) if light else ('var(--m-onink)' if L > 125 and ch > 60 else None)
        if line: return 'var(--m-onink)' if (L < 185 if light else L > 125 and ch > 60) else None
        if light: return 'var(--m-soft)' if L > 200 else 'var(--m-on)' if L < 140 and ch > 60 else None
        return 'var(--m-on)' if 70 < L < 125 and ch > 70 else 'var(--m-soft)' if L < 75 and ch < 90 else None
    if ink and s > .35:
        ok = L < 130 if light else L > 125
        if ok and 100 <= hue <= 165: return 'var(--m-good)'
        if ok and 18 <= hue <= 50: return 'var(--m-care)'
        if ok and (hue < 16 or hue > 345): return 'var(--m-wrong)'
    return None

def decl(sel, body, f):
    light = 'light-theme' in sel; paint = f not in OUT and not re.search(r'a3d-clb|@page|a3d-slideshow|a3d-pg\b|a3d-sheet(?!view)', sel)
    # the colours of a block go together or not at all: its ground stays, so its words do
    bg = re.findall(r'background(?:-color)?\s*:\s*([^;]+)', body); keep = False
    for b in bg:
        for h in HX.findall(b):
            if colour('background', h, light, body) is None: keep = True
    def one(m):
        p, v = m.group(2).lower(), m.group(3); imp = ''
        k = re.search(r'\s*!important\s*$', v)
        if k: imp = v[k.start():]; v = v[:k.start()]
        v = v.strip()
        for kind, fn in (('text', text), ('corners', corners), ('layers', layers), ('shadows', shadows)):
            if kind in KINDS and (paint or kind == 'layers'):
                n = fn(p, v)
                if n: done[kind] += 1; return m.group(1) + p + ':' + n + imp
        if 'colours' in KINDS and paint and not p.startswith('--') and HX.search(v):
            def h(x):
                n = None if keep and p in ('color', 'background', 'background-color') else colour(p, x.group(0), light, body)
                if n: done['colours'] += 1; return n
                left[(p.split('-')[0], x.group(0).lower(), 'light' if light else 'dark')] += 1; return x.group(0)
            return m.group(1) + p + ':' + HX.sub(h, v) + imp
        return m.group(0)
    return re.sub(r'(^|;|\s)([a-zA-Z-]+)\s*:\s*((?:"[^"]*"|\'[^\']*\'|\([^)]*\)|[^;"\'(])+)', one, body)

for f in sorted(glob.glob('src/css/*/*.css')):
    if os.path.basename(f) == 'tokens.css': continue
    s = open(f, encoding='utf-8').read(); C = []
    s2 = re.sub(r'/\*.*?\*/', lambda m: C.append(m.group(0)) or '\x00%d\x00' % (len(C) - 1), s, flags=re.S)
    s2 = re.sub(r'([^{}]*)\{([^{}]*)\}', lambda m: m.group(1) + '{' + decl(re.sub(r'\x00\d+\x00', '', m.group(1)), m.group(2), os.path.basename(f)) + '}', s2)
    s2 = re.sub(r'\x00(\d+)\x00', lambda m: C[int(m.group(1))], s2)
    if s2 != s: open(f, 'w', encoding='utf-8').write(s2)
print(dict(done)); print('colours left', sum(left.values()), left.most_common(60))
