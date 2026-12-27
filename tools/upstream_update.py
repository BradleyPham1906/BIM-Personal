#!/usr/bin/env python3
"""upstream_update.py -- take an upstream's new release into the app, by the steps of docs/dev/UPSTREAM.md (V329).

  python3 tools/upstream_update.py --list            the updates waiting, as JSON ([{id, from, to}])
  python3 tools/upstream_update.py ID [--to VER]     take one: thatopen, bimcraft-edition, civilcraft-edition, cadcraft-edition, partcraft-edition, takeoffcraft-edition,
                                                     markupcraft-edition, modelcraft-edition,
                                                     detailcraft-edition or bimcraft-core
  python3 tools/upstream_update.py ID --skip-e2e     the same, without the browser checks

The owner, 2026-12-05: "is there a way this can be updated automatically when a repo integration got update and it auto
update to our codebase?", then "i want everything automatic. im too lazy to update and click". .github/workflows/
upstream.yml runs this every day for each upstream that is behind, opens a pull request with the report this writes
(upstream-update.md), and merges it when the result is "ready".

What one update does: the pins (tools/), the runtime copy (runtime/, MANIFEST.json), the version in the app's loaders
and tests, every SRI of a changed runtime file in src/js, the old folder removed, canvas_v10.html rebuilt; then the
checks: tools/check_runtime.py, npm run check, npm test, and the browser checks of what the upstream runs.

The result (the last line printed, and the report's first line):
  ready    every check passed and nothing blocks: merge it;
  blocked  a LICENSE file changed, or a licence appeared that the library rule does not allow: the owner decides
           (CLAUDE.md, Third-party libraries); a new one the rule allows (LIC_OK) is listed and does not block;
  failed   a step or a check failed: the report names it; the app's adapters may need a change (UPSTREAM.md).
New BimCraft commands and add-ons are listed for the duplication audit (docs/research/duplication-audit.md, part 8);
they do not stop the update."""
import argparse, base64, hashlib, io, json, os, pathlib, re, shutil, subprocess, sys, tempfile, time, urllib.request, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
RT = ROOT / 'runtime'
sys.path.insert(0, str(ROOT / 'tools'))
import upstream_check  # noqa: E402

BIMCRAFT_REPO = upstream_check.BIMCRAFT_REPO
LIC_TOKEN = re.compile(r'\b(MIT|ISC|BSD-[23]-Clause|Apache-2\.0|MPL-2\.0|A?L?GPL-[0-9.]+[a-z+-]*|OFL-1\.1|Unlicense|'
                       r'PSF-2\.0|Zlib|0BSD|CC0-1\.0|CC-BY[-0-9.A-Z]*|BUSL[-0-9.]*|SSPL[-0-9.]*)\b')
LIC_OK = {'MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', 'MPL-2.0', 'OFL-1.1', 'Unlicense', 'PSF-2.0', 'Zlib',
          '0BSD', 'CC0-1.0'}
E2E = {'thatopen': ['bim_phase334_ifc_check.mjs'],   # V334 removed Review and its check; Import IFC reads through That Open
       'bimcraft-edition': ['bim_phase309_bimcraft_check.mjs', 'bim_phase327_handoff_check.mjs', 'bim_phase331_building_tools_check.mjs',
                            'bim_phase373_first_press_check.mjs'],
       'bimcraft-core': ['bim_phase332_design_gone_check.mjs', 'bim_phase329_fixes_check.mjs'],
       'civilcraft-edition': ['bim_phase337_civilcraft_check.mjs'],
       'cadcraft-edition': ['bim_phase338_cadcraft_check.mjs'],
       'partcraft-edition': ['bim_phase339_partcraft_check.mjs'],
       'takeoffcraft-edition': ['bim_phase341_takeoffcraft_check.mjs'],
       'markupcraft-edition': ['bim_phase342_markupcraft_check.mjs'],
       'modelcraft-edition': ['bim_phase343_modelcraft_check.mjs'],
       'detailcraft-edition': ['bim_phase344_detailcraft_check.mjs']}
# each browser edition: its name, repository, copy script and runtime folder (V337: CivilCraft beside BimCraft)
EDITIONS = {uid: {'name': name, 'repo': repo, 'script': script, 'dir': uid.replace('-edition', '-app')}
            for uid, name, repo, script in upstream_check.EDITIONS}


class Failed(Exception):
    pass


def failed_lines(out, last=25, most=40):
    """The last lines of a failed command, after any line further up that says what failed."""
    lines = out.strip().splitlines()
    up = [x for x in lines[:-last] if re.match(r'\s*(FAIL\b|not ok\b)', x)][:most]
    return '\n'.join(up + (['...'] if up else []) + lines[-last:])


def run(cmd, cwd=ROOT, log=None):
    """Runs a command; raises Failed with its last lines when it fails."""
    # V374c: the browser checks are written in metres; a US English browser starts a new project in feet
    p = subprocess.run(cmd, cwd=str(cwd), capture_output=True, text=True, env=dict(os.environ, LANGUAGE='en_GB'))
    out = (p.stdout or '') + (p.stderr or '')
    if log is not None:
        log.append('$ ' + ' '.join(cmd) + '\n' + '\n'.join(out.strip().splitlines()[-12:]))
    if p.returncode:
        raise Failed('`%s` failed:\n%s' % (' '.join(cmd), failed_lines(out)))
    return out


def sha_hex(b):
    return hashlib.sha256(b).hexdigest()


def sri(b):
    return 'sha256-' + base64.b64encode(hashlib.sha256(b).digest()).decode()


def sri_map(folder):
    """{relative path: SRI} of every file under runtime/<folder>, to find the SRIs the loaders pin."""
    d = RT / folder
    return {p.relative_to(d).as_posix(): sri(p.read_bytes()) for p in d.rglob('*') if p.is_file()} if d.is_dir() else {}


def text_files(*dirs):
    for d in dirs:
        for p in (ROOT / d).rglob('*'):
            if p.is_file() and p.suffix in ('.js', '.mjs', '.cjs', '.py', '.json', '.html') and 'node_modules' not in p.parts:
                yield p


def replace_all(pairs, dirs=('src/js', 'tests/unit', 'tests/e2e')):
    """Every old -> new string pair, in the app's source and its tests; returns the files changed."""
    changed = []
    for p in text_files(*dirs):
        s = p.read_text(encoding='utf-8', errors='surrogateescape')
        t = s
        for a, b in pairs:
            if a and a != b:
                t = t.replace(a, b)
        if t != s:
            p.write_text(t, encoding='utf-8', errors='surrogateescape')
            changed.append(p.relative_to(ROOT).as_posix())
    return changed


def core_dir(edition, app):
    """The edition's core folder, assets/apps/<app>/<name>: the one folder there (0.12.1 named it by the full version,
    0.13.0 by major.minor, "0.13"); None when there is not exactly one."""
    d = edition / 'assets' / 'apps' / app
    subs = [x.name for x in d.iterdir() if x.is_dir()] if d.is_dir() else []
    return subs[0] if len(subs) == 1 else None


def resri(old, new):
    """The loaders' SRIs: each old file's SRI replaced by the SRI of the file of the same name in the new copy."""
    pairs = [(old[k], new[k]) for k in old if k in new and old[k] != new[k]]
    return replace_all(pairs, dirs=('src/js',))


def set_const(path, name, value, pattern=None):
    """NAME = 'value' (Python) or the given pattern with one group; exactly one occurrence."""
    p = ROOT / path
    s = p.read_text(encoding='utf-8')
    rx = re.compile(pattern or (r"^(%s = ')[^']*(')" % re.escape(name)), re.M)
    t, n = rx.subn(lambda m: m.group(1) + value + m.group(2), s)
    if n != 1:
        raise Failed('%s: %s found %d times, expected once' % (path, name, n))
    p.write_text(t, encoding='utf-8')


def get(url, binary=False):
    req = urllib.request.Request(url, headers={'User-Agent': 'upstream-update', 'Accept': '*/*'})
    tok = os.environ.get('GITHUB_TOKEN')
    if tok and url.startswith('https://api.github.com/'):
        req.add_header('Authorization', 'Bearer ' + tok)
    with urllib.request.urlopen(req, timeout=300) as r:
        b = r.read()
    return b if binary else json.loads(b.decode('utf-8'))


def lic_tokens(text):
    return set(LIC_TOKEN.findall(text or ''))


def lic_verdict(old, new, notes=None):
    """The lines that block: a licence not there before that the library rule (CLAUDE.md, LIC_OK) does not allow.
    A new one the rule allows does not stop the update (2026-12-06: every 0.13.0 edition was held for naming 0BSD,
    BSD-2-Clause and PSF-2.0, all approved); it is listed in notes['licences'] for the record."""
    out = []
    for t in sorted(new - old):
        if t in LIC_OK:
            if notes is not None:
                notes['licences'].append('a licence not there before, one the library rule allows: %s' % t)
        else:
            out.append('a licence not there before: %s (not one the library rule allows)' % t)
    return out


def commands_of(folder):
    """BimCraft's commands (C('id', ...) in its input registry) and add-ons, from an edition folder."""
    cmds, addons = set(), set()
    for p in (folder / 'assets' / 'apps').rglob('input-*.js'):
        cmds |= set(re.findall(r"\bC\('([a-z0-9.:_-]+)'", p.read_text(encoding='utf-8', errors='replace')))
    for p in (folder / 'assets' / 'apps').rglob('addons/index.json'):
        try:
            addons |= set(json.loads(p.read_text(encoding='utf-8')).get('addons', []))
        except ValueError:
            pass
    return cmds, addons


# ---- what is waiting ----

def waiting():
    rows, out = upstream_check.check(), []
    npm = [r for r in rows if r['where'].startswith('tools/thatopen') and r['state'] == 'behind']
    if npm:
        out.append({'id': 'thatopen', 'from': {r['what']: r['have'] for r in npm}, 'to': {r['what']: r['latest'] for r in npm}})
    for r in rows:
        if r['state'] != 'behind':
            continue
        if r.get('id') in EDITIONS:
            out.append({'id': r['id'], 'from': r['have'], 'to': r['latest']})
        elif r['what'] == 'BimCraft source core':
            out.append({'id': 'bimcraft-core', 'from': r['have'], 'to': r['latest']})
    return out


# ---- That Open, web-ifc, three.js and the rest of the npm group ----

def check_three_imports(modules, version):
    # Check the actual installed pair. A later Three or components-front release
    # that restores compatibility can proceed without changing a version denylist.
    front = modules / '@thatopen/components-front/dist/index.js'
    if not front.exists():
        return  # other package layouts still have to pass the real build
    imports = set(re.findall(r'''from\s*["']three/(examples/jsm/[^"']+\.js)["']''', front.read_text(encoding='utf-8')))
    missing = sorted(path for path in imports if not (modules / 'three' / path).is_file())
    if missing:
        raise Failed('Incompatible Three.js %s and @thatopen/components-front. Missing: %s. '
                     'Keep the working versions until a compatible pair passes the bundle and IFC checks.'
                     % (version, ', '.join(missing)))


def update_thatopen(to, log, notes):
    pkg_p = ROOT / 'tools' / 'thatopen' / 'package.json'
    pkg = json.loads(pkg_p.read_text())
    dev = pkg['devDependencies']
    old = dict(dev)
    old_comp, old_three = old['@thatopen/components'], old.get('three')
    for n, v in to.items():
        reg_old = get('https://registry.npmjs.org/%s/%s' % (n.replace('/', '%2f'), old[n]))
        reg_new = get('https://registry.npmjs.org/%s/%s' % (n.replace('/', '%2f'), v))
        lo, ln = str(reg_old.get('license', '')), str(reg_new.get('license', ''))
        notes['licences'].append('%s: %s -> %s' % (n, lo or '?', ln or '?'))
        if lo != ln:
            notes['blocked'].append('%s changed its licence from %s to %s' % (n, lo, ln))
        dev[n] = v
    pkg_p.write_text(json.dumps(pkg, indent=2) + '\n')
    bt = ROOT / 'tools' / 'thatopen' / 'build_thatopen.mjs'
    s = bt.read_text()
    for n, v in to.items():
        key = "'%s'" % n if not re.match(r'^[a-z]+$', n) else n
        s2, k = re.subn(r"(%s: ')[^']*(')" % re.escape(key), lambda m: m.group(1) + v + m.group(2), s, count=1)
        if not k:
            raise Failed('PINS in build_thatopen.mjs has no %s' % n)
        s = s2
    bt.write_text(s)
    new_comp, new_three = dev['@thatopen/components'], dev.get('three')
    olds = sri_map('thatopen/' + old_comp)
    olds_three = sri_map('three/' + old_three) if old_three else {}
    run(['npm', 'install', '--ignore-scripts', '--no-audit', '--no-fund'], cwd=ROOT / 'tools' / 'thatopen', log=log)
    check_three_imports(ROOT / 'tools/thatopen/node_modules', new_three)
    run(['node', 'build_thatopen.mjs'], cwd=ROOT / 'tools' / 'thatopen', log=log)
    if new_comp != old_comp:
        shutil.rmtree(RT / 'thatopen' / old_comp, ignore_errors=True)
        replace_all([("thatopen/%s/" % old_comp, "thatopen/%s/" % new_comp), ("ver:'%s'" % old_comp, "ver:'%s'" % new_comp)])
    resri(olds, sri_map('thatopen/' + new_comp))
    if new_three != old_three:
        tp = ROOT / 'tools' / 'three' / 'package.json'
        tj = json.loads(tp.read_text())
        tj['devDependencies']['three'] = new_three
        tp.write_text(json.dumps(tj, indent=2) + '\n')
        set_const('tools/three/build_three.mjs', 'WANT', new_three, r"^(const WANT = ')[^']*(')")
        run(['npm', 'install', '--ignore-scripts', '--no-audit', '--no-fund'], cwd=ROOT / 'tools' / 'three', log=log)
        run(['node', 'build_three.mjs'], cwd=ROOT / 'tools' / 'three', log=log)
        shutil.rmtree(RT / 'three' / old_three, ignore_errors=True)
        replace_all([("BIM_RV_VER='%s'" % old_three, "BIM_RV_VER='%s'" % new_three), ("three/%s/" % old_three, "three/%s/" % new_three),
                     ("'three', '%s'" % old_three, "'three', '%s'" % new_three)])
        resri(olds_three, sri_map('three/' + new_three))
    notes['title'] = 'That Open group: ' + ', '.join('%s %s -> %s' % (n, old[n], v) for n, v in sorted(to.items()))
    notes['links'] += ['https://www.npmjs.com/package/%s/v/%s' % (n, v) for n, v in sorted(to.items())]


# ---- BimCraft's browser edition ----

def update_edition(uid, tag, log, notes):
    E = EDITIONS[uid]
    ce = (ROOT / E['script']).read_text()
    old_ver = re.search(r"^VERSION = '([^']+)'", ce, re.M).group(1)
    rel = get('https://api.github.com/repos/%s/releases/tags/%s' % (E['repo'], tag))
    asset = [a for a in rel.get('assets', []) if re.match(E['name'].lower() + r'-browser-edition-.*\.zip$', a['name'])]
    if len(asset) != 1:
        raise Failed('release %s has %d browser-edition zips' % (tag, len(asset)))
    name = asset[0]['name']
    zb = get(asset[0]['browser_download_url'], binary=True)
    z = zipfile.ZipFile(io.BytesIO(zb))
    tops = {n.split('/')[0] for n in z.namelist() if '/' in n}
    if len(tops) != 1:
        raise Failed('the zip has %d top folders' % len(tops))
    top = tops.pop() + '/'
    m = re.search(r'v(\d+\.\d+\.\d+)', tag)
    if not m:
        raise Failed('no version in the tag %s' % tag)
    ver = m.group(1)
    old_dir, new_dir = RT / E['dir'] / old_ver, RT / E['dir'] / ver
    # licences: the edition's LICENSE and the licences named in its THIRD_PARTY.md, against ours
    old_lic = (old_dir / 'LICENSE').read_bytes() if (old_dir / 'LICENSE').exists() else b''
    new_lic = z.read(top + 'LICENSE') if (top + 'LICENSE') in z.namelist() else b''
    if sha_hex(old_lic) != sha_hex(new_lic):
        notes['blocked'].append('%s\'s LICENSE file changed' % E['name'])
    old_tp = (old_dir / 'THIRD_PARTY.md').read_text(errors='replace') if (old_dir / 'THIRD_PARTY.md').exists() else ''
    new_tp = z.read(top + 'THIRD_PARTY.md').decode('utf-8', 'replace') if (top + 'THIRD_PARTY.md') in z.namelist() else ''
    notes['blocked'] += lic_verdict(lic_tokens(old_tp), lic_tokens(new_tp), notes)
    notes['licences'].append(E['name'] + ' LICENSE %s; libraries: %s' % ('unchanged' if sha_hex(old_lic) == sha_hex(new_lic) else 'CHANGED',
                                                                      ', '.join(sorted(lic_tokens(new_tp))) or '?'))
    old_cmds, old_add = commands_of(old_dir)
    app = E['dir'][:-len('-app')]
    old_core = core_dir(old_dir, app)
    # the pins, the copy, FILES.json in the manifest
    for k, v in (('VERSION', ver), ('TAG', tag), ('ZIP_NAME', name), ('ZIP_SHA256', sha_hex(zb)), ('TOP', top)):
        set_const(E['script'], k, v)
    with tempfile.TemporaryDirectory() as td:
        zp = pathlib.Path(td) / name
        zp.write_bytes(zb)
        run([sys.executable, E['script'], str(zp)], log=log)
    run([sys.executable, E['script'], '--check'], log=log)
    fj = new_dir / 'FILES.json'
    rec = json.loads(fj.read_text(encoding='utf-8'))
    b = fj.read_bytes()
    man_p = RT / 'MANIFEST.json'
    man = json.loads(man_p.read_text(encoding='utf-8'))
    olde = [f for f in man['files'] if f.get('tree') == E['dir'] + '/' + old_ver]
    entry = dict(olde[0]) if olde else {'licence': 'Apache-2.0 (%s): THIRD_PARTY.md in the folder' % E['name']}
    entry.update({'path': '%s/%s/FILES.json' % (E['dir'], ver), 'bytes': len(b), 'sha256': sha_hex(b), 'tree': E['dir'] + '/' + ver,
                  'from': '%s (SHA-256 %s), English only, under the app\'s name and look (V310), copied by '
                          '%s; its FILES.json pins each of its %s files'
                          % (asset[0]['browser_download_url'], sha_hex(zb), E['script'], format(len(rec['files']), ','))})
    man['files'] = [f for f in man['files'] if f.get('tree') != E['dir'] + '/' + old_ver] + [entry]
    man_p.write_text(json.dumps(man, indent=1) + '\n')
    new_cmds, new_add = commands_of(new_dir)
    new_core = core_dir(new_dir, app)
    if not new_core:
        raise Failed('the edition has no single core folder under assets/apps/%s/' % app)
    if ver != old_ver:
        shutil.rmtree(old_dir, ignore_errors=True)
        replace_all([('%s/%s' % (E['dir'], old_ver), '%s/%s' % (E['dir'], ver)), ("version:'%s',dir:'%s/" % (old_ver, E['dir']), "version:'%s',dir:'%s/" % (ver, E['dir']))])
    if old_core and old_core != new_core:
        # the paths into the edition's core (the adapters' modules, the tests' samples, craft-docs' host.js): 2026-12-06,
        # 0.13.0 named it "0.13", and the loaders that still asked for 0.12.1/ failed with 404s
        replace_all([('apps/%s/%s/' % (app, old_core), 'apps/%s/%s/' % (app, new_core))])
    notes['title'] = '%s browser edition %s -> %s' % (E['name'], old_ver, ver)
    notes['links'].append(rel.get('html_url', ''))
    notes['new'] = {'commands added': sorted(new_cmds - old_cmds), 'commands removed': sorted(old_cmds - new_cmds),
                    'add-ons added': sorted(new_add - old_add), 'add-ons removed': sorted(old_add - new_add)}


# ---- BimCraft's source core ----

def update_core(rev, log, notes):
    rm = (ROOT / 'tools' / 'bimcraft' / 'roots.mjs').read_text()
    old = re.search(r"export const REV = '([0-9a-f]+)'", rm).group(1)
    with tempfile.TemporaryDirectory() as td:
        clone = pathlib.Path(td) / 'bimcraft'
        run(['git', 'clone', '--filter=blob:none', '--quiet', 'https://github.com/%s' % BIMCRAFT_REPO, str(clone)], log=log)
        if rev == 'HEAD':
            rev = run(['git', '-C', str(clone), 'rev-parse', 'HEAD']).strip()
        run(['git', '-C', str(clone), 'checkout', '--quiet', rev], log=log)
        rev = run(['git', '-C', str(clone), 'rev-parse', 'HEAD']).strip()[:8]
        vend = ROOT / 'vendor' / 'bimcraft'
        old_lic = (vend / 'LICENSE').read_bytes() if (vend / 'LICENSE').exists() else b''
        old_tp = (vend / 'THIRD_PARTY.md').read_text(errors='replace') if (vend / 'THIRD_PARTY.md').exists() else ''
        new_lic = (clone / 'LICENSE').read_bytes() if (clone / 'LICENSE').exists() else b''
        new_tp = (clone / 'THIRD_PARTY.md').read_text(errors='replace') if (clone / 'THIRD_PARTY.md').exists() else ''
        if sha_hex(old_lic) != sha_hex(new_lic):
            notes['blocked'].append('BimCraft\'s LICENSE file changed')
        notes['blocked'] += lic_verdict(lic_tokens(old_tp), lic_tokens(new_tp), notes)
        notes['licences'].append('BimCraft LICENSE %s' % ('unchanged' if sha_hex(old_lic) == sha_hex(new_lic) else 'CHANGED'))
        set_const('tools/bimcraft/roots.mjs', 'REV', rev, r"^(export const REV = ')[0-9a-f]+(')")
        olds = sri_map('bimcraft/' + old)
        run(['node', 'tools/bimcraft/copy_upstream.mjs', str(clone)], log=log)
    run(['npm', 'ci', '--ignore-scripts', '--no-audit', '--no-fund'], cwd=ROOT / 'tools' / 'bimcraft', log=log)
    run(['node', 'tools/bimcraft/build_bimcraft.mjs'], log=log)
    if rev != old:
        shutil.rmtree(RT / 'bimcraft' / old, ignore_errors=True)
        replace_all([("bimcraft/%s/" % old, "bimcraft/%s/" % rev), ("rev:'%s'" % old, "rev:'%s'" % rev)])
    resri(olds, sri_map('bimcraft/' + rev))
    notes['title'] = 'BimCraft source core %s -> %s' % (old, rev)
    notes['links'].append('https://github.com/%s/compare/%s...%s' % (BIMCRAFT_REPO, old, rev))


# ---- the checks and the report ----

def checks(uid, skip_e2e, log, notes):
    # V346: a new edition's toolbar is written into the one search's index before the build
    build = [['node', 'tools/engine_modules.cjs'], [sys.executable, 'tools/build_app.py']]
    steps = [[sys.executable, 'tools/check_runtime.py'], [sys.executable, 'tools/craft_tools.py']]
    if uid == 'bimcraft-edition' and not skip_e2e:
        # The live ribbon must be read from a build pointing at the new edition.
        # Its generated module must then go into the final build, before validation.
        steps += build + [['node', 'tools/bim_tools.mjs']]
    steps += build + [['npm', 'run', '-s', 'check'], ['npm', 'test']]
    if not skip_e2e:
        # V377: on the full screen, as they were written, and as upstream-checks.yml runs them
        steps += [['node', '--import', './tests/e2e/full_screen/full_screen.mjs', 'tests/e2e/' + f] for f in E2E[uid]]
    for c in steps:
        try:
            run(c, log=log)
            notes['checks'].append('passed: `%s`' % ' '.join(c))
        except Failed as e:
            notes['checks'].append('FAILED: `%s`' % ' '.join(c))
            notes['failed'].append(str(e))


def failure_reason(errors):
    # Only publish fixed labels and local command names in the tracking issue.
    if any('Incompatible Three.js' in err for err in errors):
        return 'Three.js is missing modules required by That Open. Waiting for a compatible pair.'
    commands = [m.group(1) for err in errors if (m := re.match(r"`([a-zA-Z0-9_./ -]+)` failed:", err))]
    return 'failed: ' + ', '.join('`' + name + '`' for name in commands) if commands else 'failed, see the PR or run log'


def report(uid, notes, verdict, log):
    out = [verdict, '', '## %s' % (notes.get('title') or uid), '',
           'Taken automatically by `tools/upstream_update.py` (`.github/workflows/upstream.yml`), by the steps of '
           '`docs/dev/UPSTREAM.md`.', '']
    if os.environ.get('RUNNER_TEMP') and verdict == 'failed':
        reason = pathlib.Path(os.environ['RUNNER_TEMP']) / 'upstream-reason'
        reason.write_text(failure_reason(notes['failed']) + '\n', encoding='utf-8')
    if os.environ.get('GITHUB_RUN_ID'):
        url = '{GITHUB_SERVER_URL}/{GITHUB_REPOSITORY}/actions/runs/{GITHUB_RUN_ID}'.format(**os.environ)
        out += ['**Last attempt:** [%s UTC](%s)' % (time.strftime('%Y-%m-%d %H:%M', time.gmtime()), url), '']
    if notes['links']:
        out += ['**Upstream:** ' + ' '.join(l for l in notes['links'] if l), '']
    out += ['**Result:** %s' % {'ready': 'all required checks passed and licences are clear. Eligible for automatic merge.',
                                'blocked': 'a licence changed: not merged. The owner decides (CLAUDE.md, Third-party libraries).',
                                'failed': 'a step or a check failed: not merged. See below; the adapters may need a change '
                                          '(docs/dev/UPSTREAM.md, Checks).'}[verdict], '']
    out += ['### Checks', ''] + ['- ' + c for c in notes['checks']] + ['']
    out += ['### Licences', ''] + ['- ' + c for c in notes['licences']] + ['- ' + c for c in notes['blocked']] + ['']
    if notes.get('new'):
        out += ['### New in the edition (for the duplication audit, docs/research/duplication-audit.md part 8)', '']
        for k, v in notes['new'].items():
            out.append('- %s: %s' % (k, ', '.join(v) if v else 'none'))
        out.append('')
    if notes['failed']:
        out += ['### What failed', ''] + ['```\n%s\n```' % f[:3000] for f in notes['failed']] + ['']
    out += ['<details><summary>Log</summary>', '', '```', '\n\n'.join(log)[-20000:], '```', '', '</details>']
    (ROOT / 'upstream-update.md').write_text('\n'.join(out) + '\n')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('id', nargs='?', choices=['thatopen', 'bimcraft-core'] + sorted(EDITIONS))
    ap.add_argument('--to', help='the version, tag or revision to take (default: what upstream_check.py finds)')
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--skip-e2e', action='store_true')
    a = ap.parse_args()
    if a.list or not a.id:
        print(json.dumps(waiting(), indent=1))
        return 0
    w = {} if a.to else {x['id']: x for x in waiting()}
    to = a.to or (w.get(a.id) or {}).get('to')
    if a.id == 'thatopen' and a.to:
        to = json.loads(a.to)
    if not to:
        print('%s is current or could not be checked' % a.id)
        return 0
    log, notes = [], {'title': '', 'links': [], 'licences': [], 'blocked': [], 'checks': [], 'failed': [], 'new': None}
    try:
        if a.id in EDITIONS:
            update_edition(a.id, to, log, notes)
        else:
            {'thatopen': update_thatopen, 'bimcraft-core': update_core}[a.id](to, log, notes)
        checks(a.id, a.skip_e2e, log, notes)
    except Failed as e:
        notes['failed'].append(str(e))
    except Exception as e:   # a network fault or a changed release layout: reported, never merged
        notes['failed'].append('%s: %s' % (type(e).__name__, e))
    verdict = 'failed' if notes['failed'] else ('blocked' if notes['blocked'] else 'ready')
    report(a.id, notes, verdict, log)
    print(notes.get('title') or a.id)
    print(verdict)
    return 0


if __name__ == '__main__':
    sys.exit(main())
