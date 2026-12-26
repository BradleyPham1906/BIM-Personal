#!/usr/bin/env python3
"""upstream_check.py -- are the vendored upstreams behind their latest releases? (V321)

  python3 tools/upstream_check.py            a Markdown report on stdout
  python3 tools/upstream_check.py --json     the same as JSON
  python3 tools/upstream_check.py --out F    also write the Markdown report to F

The owner, 2026-11-29: "what if our tool need updates from their repos? how do we sync everytime they update their
codes on their repos? like BIMcraft and that open they work on it all the time". The app runs pinned copies (runtime/,
MANIFEST.json); nothing is fetched at run time, so an upstream change never reaches the app by itself. This script only
reads: it compares each pin with what upstream has published and says what is newer. Since V329 the update itself is
taken by tools/upstream_update.py, which .github/workflows/upstream.yml runs daily (docs/dev/UPSTREAM.md); this report
keeps the "Upstream updates" issue current.

Pins read from the repository (never typed twice):
  - That Open and web-ifc: tools/thatopen/package.json devDependencies, against the npm registry's latest;
  - each getcadcraft browser edition (EDITIONS: BimCraft, CivilCraft since V337): TAG in its copy_edition.py, against
    its repository's latest release;
  - BimCraft's source core: REV in tools/bimcraft/roots.mjs, against the head of its default branch.
GITHUB_TOKEN, when set, is sent to api.github.com only (a higher rate limit). A source that cannot be reached is
reported as such, never as current."""
import argparse, json, os, pathlib, re, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
BIMCRAFT_REPO = 'getcadcraft/bimcraft'
# the vendored getcadcraft browser editions: (id, name, repository, the copy script that pins its TAG)
EDITIONS = [('bimcraft-edition', 'BimCraft', BIMCRAFT_REPO, 'tools/bimcraft/copy_edition.py'),
            ('civilcraft-edition', 'CivilCraft', 'getcadcraft/civilcraft', 'tools/civilcraft/copy_edition.py'),
            ('cadcraft-edition', 'CadCraft', 'getcadcraft/cadcraft', 'tools/cadcraft/copy_edition.py'),
            ('partcraft-edition', 'PartCraft', 'getcadcraft/partcraft', 'tools/partcraft/copy_edition.py'),
            ('takeoffcraft-edition', 'TakeoffCraft', 'getcadcraft/takeoffcraft', 'tools/takeoffcraft/copy_edition.py'),
            ('markupcraft-edition', 'MarkupCraft', 'getcadcraft/markupcraft', 'tools/markupcraft/copy_edition.py'),
            ('modelcraft-edition', 'ModelCraft', 'getcadcraft/modelcraft', 'tools/modelcraft/copy_edition.py'),
            ('detailcraft-edition', 'DetailCraft', 'getcadcraft/detailcraft', 'tools/detailcraft/copy_edition.py')]
NPM_WATCH = ['@thatopen/components', '@thatopen/components-front', '@thatopen/fragments', 'web-ifc', 'three',
             'camera-controls', 'potree-core']


def get_json(url):
    req = urllib.request.Request(url, headers={'Accept': 'application/json', 'User-Agent': 'upstream-check'})
    tok = os.environ.get('GITHUB_TOKEN')
    if tok and url.startswith('https://api.github.com/'):
        req.add_header('Authorization', 'Bearer ' + tok)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode('utf-8'))


def pins():
    pkg = json.loads((ROOT / 'tools' / 'thatopen' / 'package.json').read_text())
    dev = pkg.get('devDependencies', {})
    rm = (ROOT / 'tools' / 'bimcraft' / 'roots.mjs').read_text()
    tags = {}
    for uid, name, repo, script in EDITIONS:
        t = re.search(r"^TAG = '([^']+)'", (ROOT / script).read_text(), re.M)
        tags[uid] = t.group(1) if t else None
    rev = re.search(r"export const REV = '([0-9a-f]+)'", rm)
    return {'npm': {n: dev[n] for n in NPM_WATCH if n in dev},
            'editions': tags,
            'bimcraft_rev': rev.group(1) if rev else None}


def vkey(v):
    return [int(x) if x.isdigit() else x for x in re.split(r'[.\-+]', v)]


def check():
    p, rows = pins(), []
    for name, have in p['npm'].items():
        row = {'what': name, 'where': 'tools/thatopen/package.json', 'have': have}
        try:
            row['latest'] = get_json('https://registry.npmjs.org/' + name.replace('/', '%2f') + '/latest')['version']
            row['state'] = 'current' if row['latest'] == have else ('behind' if vkey(row['latest']) > vkey(have) else 'ahead')
        except Exception as e:
            row['latest'], row['state'] = None, 'unreachable (%s)' % type(e).__name__
        rows.append(row)
    for uid, name, repo, script in EDITIONS:
        row = {'what': name + ' browser edition', 'id': uid, 'where': script + ' TAG', 'have': p['editions'][uid]}
        try:
            rel = get_json('https://api.github.com/repos/%s/releases/latest' % repo)
            row['latest'] = rel.get('tag_name')
            row['state'] = 'current' if row['latest'] == row['have'] else 'behind'
            row['url'] = rel.get('html_url')
        except Exception as e:
            row['latest'], row['state'] = None, 'unreachable (%s)' % type(e).__name__
        rows.append(row)
    row = {'what': 'BimCraft source core', 'where': 'tools/bimcraft/roots.mjs REV', 'have': p['bimcraft_rev']}
    try:
        head = get_json('https://api.github.com/repos/%s/commits?per_page=1' % BIMCRAFT_REPO)[0]
        row['latest'] = head['sha'][:8]
        row['state'] = 'current' if head['sha'].startswith(row['have'] or '-') else 'behind'
        row['url'] = 'https://github.com/%s/compare/%s...%s' % (BIMCRAFT_REPO, row['have'], head['sha'][:12])
    except Exception as e:
        row['latest'], row['state'] = None, 'unreachable (%s)' % type(e).__name__
    rows.append(row)
    return rows


def markdown(rows):
    behind = [r for r in rows if r['state'] == 'behind']
    unknown = [r for r in rows if r['state'].startswith('unreachable')]
    out = ['# Upstream updates', '',
           ('%d pinned upstream(s) have a newer release.' % len(behind)) if behind else ('Some releases could not be checked.' if unknown else 'Every pinned upstream is current.'),
           '', '| Upstream | Pinned in | Ours | Latest | State |', '|---|---|---|---|---|']
    for r in rows:
        latest = r['latest'] or '-'
        if r.get('url') and r['state'] == 'behind':
            latest = '[%s](%s)' % (latest, r['url'])
        out.append('| %s | `%s` | %s | %s | %s |' % (r['what'], r['where'], r['have'], latest, r['state']))
    out += ['', 'Updates are taken automatically by `.github/workflows/upstream.yml` (`docs/dev/UPSTREAM.md`).']
    return '\n'.join(out) + '\n'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--out')
    a = ap.parse_args()
    rows = check()
    md = markdown(rows)
    if a.out:
        pathlib.Path(a.out).write_text(md)
    sys.stdout.write(json.dumps(rows, indent=1) + '\n' if a.json else md)


if __name__ == '__main__':
    main()
