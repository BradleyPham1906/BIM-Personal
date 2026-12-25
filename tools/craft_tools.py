#!/usr/bin/env python3
"""V346: every sister app's toolbar, as data, for the one search (Ctrl+K).

Reads each vendored edition's own page (runtime/<app>-app/<version>/index.html): its toolbar groups and, in each, the
buttons of its tool rows and the items of its menus, as the modes read them from the live page (each mode's
...AppModel). Writes src/js/engine/hub/craft-tools.js: HUB_CRAFT_TOOLS, one row per tool,
[tab, group, id, label, title], where id is <kind>:<value> of the button's data-<kind> attribute.

  python3 tools/craft_tools.py           write it
  python3 tools/craft_tools.py --check   fail when it is not what the vendored pages give
"""
import json, re, sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/js/engine/hub/craft-tools.js'
# tab id, app, toolbar prefix, the data attributes its tools carry (the order the modes read them in)
APPS = [('civil', 'civilcraft', 'cv', ['cmd']), ('cad', 'cadcraft', 'cc', ['cmd']), ('parts', 'partcraft', 'pc', ['cmd']),
        ('takeoff', 'takeoffcraft', 'tc', ['act', 'tool']), ('markup', 'markupcraft', 'mc', ['act', 'tool']),
        ('model', 'modelcraft', 'mc', ['act', 'tool', 'export']), ('detail', 'detailcraft', 'dc', ['act', 'tool'])]
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}


class Node:
    def __init__(self, tag, attrs, parent):
        self.tag, self.attrs, self.parent, self.kids = tag, dict(attrs), parent, []

    def cls(self):
        return (self.attrs.get('class') or '').split()

    def text(self, skip=('kbd', 'i')):
        out = []
        for k in self.kids:
            if isinstance(k, str): out.append(k)
            elif k.tag not in skip: out.append(k.text(skip))
        return ''.join(out)

    def walk(self):
        for k in self.kids:
            if isinstance(k, Node):
                yield k
                yield from k.walk()


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node('#root', [], None)
        self.cur = self.root

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.cur)
        self.cur.kids.append(n)
        if tag not in VOID: self.cur = n

    def handle_startendtag(self, tag, attrs):
        self.cur.kids.append(Node(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        n = self.cur
        while n is not self.root and n.tag != tag: n = n.parent
        if n is not self.root: self.cur = n.parent

    def handle_data(self, data):
        self.cur.kids.append(data)


def hidden(n):
    while n is not None:
        if isinstance(n, Node) and 'hidden' in n.attrs: return True
        n = n.parent
    return False


def page(app):
    found = sorted((ROOT / 'runtime' / (app + '-app')).glob('*/index.html'))
    if not found: raise SystemExit('craft_tools: no vendored page for ' + app)
    return found[-1]


def tools(tab, app, p, kinds):
    t = Tree()
    t.feed(page(app).read_text(encoding='utf-8'))
    bar = next((n for n in t.root.walk() if p + '-tools' in n.cls()), None)
    if bar is None: raise SystemExit('craft_tools: ' + app + ' has no .' + p + '-tools')
    rows = []
    for g in (n for n in bar.walk() if p + '-tool-group' in n.cls()):
        if hidden(g): continue
        title, seen = g.attrs.get('aria-label') or '', set()

        def one(b):
            kind = next((k for k in kinds if b.attrs.get('data-' + k)), None)
            if not kind: return
            tid = kind + ':' + b.attrs['data-' + kind]
            if tid in seen: return
            seen.add(tid)
            span = next((k for k in b.kids if isinstance(k, Node) and k.tag == 'span'), None)
            lab = re.sub(r'\s+', ' ', (span or b).text()).strip()
            tip = re.sub(r'\s+', ' ', b.attrs.get('title') or '').strip()
            rows.append([tab, title, tid, lab or tip or tid, tip or lab])
        for b in g.walk():
            if b.tag == 'button' and p + '-tool' in b.cls() and b.parent is not None and p + '-tool-row' in b.parent.cls(): one(b)
        for b in g.walk():
            if (b.attrs.get('role') or '').startswith('menuitem'): one(b)
    return rows


def build():
    rows = []
    for tab, app, p, kinds in APPS: rows += tools(tab, app, p, kinds)
    body = ',\n'.join('  ' + json.dumps(r, ensure_ascii=False) for r in rows)
    return ('/* craft-tools.js -- V346, written by tools/craft_tools.py from each sister app\'s own page (never edited by\n'
            '   hand): every tool of its toolbar, [tab, group, id, label, title], for the one search (Ctrl+K). */\n'
            'var HUB_CRAFT_TOOLS=[\n' + body + '\n];\n'), len(rows)


def main():
    text, n = build()
    if '--check' in sys.argv:
        # V374: BimCraft's ribbon is drawn as it runs, so tools/bim_tools.mjs reads it; here, that the edition read is the one vendored
        read = re.search(r"from:'([^']+)'", (ROOT / 'src/js/engine/hub/bim-tools.js').read_text(encoding='utf-8')).group(1)
        now = page('bimcraft').parent.name
        if read != now: raise SystemExit('craft_tools: BimCraft ' + now + ' is vendored, its tools were read from ' + read + ': run node tools/bim_tools.mjs')
        have = OUT.read_text(encoding='utf-8') if OUT.exists() else ''
        have = re.sub(r'\nexport \{[^}]*\};\n?$', '\n', have)
        if have != text: raise SystemExit('craft_tools: ' + str(OUT.relative_to(ROOT)) + ' is not what the vendored pages give: run python3 tools/craft_tools.py')
        print('craft tools: ' + str(n) + ' tools, current')
        return
    OUT.write_text(text, encoding='utf-8')
    print('craft tools: ' + str(n) + ' tools written to ' + str(OUT.relative_to(ROOT)))


if __name__ == '__main__':
    main()
