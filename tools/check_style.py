#!/usr/bin/env python3
"""The interface is drawn with the names of src/css/shell/tokens.css (V403). This counts what is still written out: text sizes, corners, layers from 90 up,
shadows that float, and colours, in src/css and in the style="" strings of src/js/engine. A count may only go down.

    python3 tools/check_style.py            fail when a count is over tools/style_budget.json, and say where
    python3 tools/check_style.py --write    keep today's counts as the budget; refused when one is higher, unless --raise
Left out: tokens.css, the boards and the sheets (they are printed: their colours are data), and the vendored reader. Standard library only.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RULES = {
    "text size": r"(?:font-size\s*:\s*|font\s*:[^;}\"']*?)(\d[\d.]*px)",
    "corner": r"border-radius\s*:\s*([^;}\"']*\b[1-9]\d*px)",
    "layer": r"z-index\s*:\s*(9\d|[1-9]\d{2,})\b",
    "shadow": r"box-shadow\s*:\s*(-?\d+(?:px)? -?\d+(?:px)? (?:1[2-9]|[2-9]\d)px)",
    "colour": r"(#[0-9a-fA-F]{3,8})\b",
}
OUT = re.compile(r"/(tokens|boards|boards-arranged|boards-design|layouts-pages-present|layout-draw)\.css$")


def places(name, text, inline):
    """[(rule, line, value)] for one file: declarations only, so a selector's #id is not a colour."""
    text = re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), text, flags=re.S)
    blocks = [(m.start(1), m.group(1)) for m in re.finditer(r'style="([^"]*)"' if inline else r"\{([^{}]*)\}", text)]
    out = []
    for at, body in blocks:
        for rule, rx in RULES.items():
            for m in re.finditer(rx, body):
                out.append((rule, text.count("\n", 0, at + m.start(1)) + 1, m.group(1)))
    return out


def scan(root):
    found = {r: [] for r in RULES}
    files = [(p, False) for p in sorted((root / "src/css").rglob("*.css"))] + [(p, True) for p in sorted((root / "src/js/engine").rglob("*.js"))]
    for p, inline in files:
        rel = p.relative_to(root).as_posix()
        if OUT.search(rel):
            continue
        for rule, line, value in places(rel, p.read_text(encoding="utf-8"), inline):
            found[rule].append((rel, line, value))
    return found


def by_file(rows):
    out = {}
    for rel, _line, _value in rows:
        out[rel] = out.get(rel, 0) + 1
    return out


def main(argv, root=ROOT):
    path = root / "tools/style_budget.json"
    found = scan(root)
    now = {r: by_file(v) for r, v in found.items()}
    was = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    over = [(r, f, n, was.get(r, {}).get(f, 0)) for r in now for f, n in now[r].items() if n > was.get(r, {}).get(f, 0)]
    if "--write" in argv:
        if over and was and "--raise" not in argv:
            print("style: not written, some counts are higher; use a name of tokens.css instead")
        else:
            path.write_text(json.dumps(now, indent=1, sort_keys=True) + "\n", encoding="utf-8")
            over = []
    for r, f, n, b in over:
        print("style: %s has %d written-out %s values, %d allowed; use a name of src/css/shell/tokens.css" % (f, n, r, b))
        for rel, line, value in found[r]:
            if rel == f:
                print("  %s:%d  %s" % (rel, line, value))
    print("style: " + ", ".join("%d %s" % (sum(now[r].values()), r) for r in RULES) + " written out")
    if not over and any(sum(now[r].values()) < sum(was.get(r, {}).values()) for r in RULES):
        print("style: fewer than the budget; keep it so with --write")
    return 1 if over else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
