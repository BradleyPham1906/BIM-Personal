#!/usr/bin/env python3
"""copy_edition.py -- BimCraft's whole browser edition, as released, into runtime/bimcraft-app/<version>/ (V309).

  python3 tools/bimcraft/copy_edition.py <bimcraft-browser-edition-v0.11.0.zip>
  python3 tools/bimcraft/copy_edition.py --check

The owner, 2026-11-28: "i want everything ... i want all those files"; then "Everything, English help": every code
file, library and add-on of the release, with English words and help only (the other 75 languages are 330 MB, and the
same script adds them back with --languages all). The zip is the one getcadcraft/bimcraft publishes for the tag
bimcraft-v0.11.0, pinned by its SHA-256 below. Its files are copied byte for byte, except:
  - the language files of the other languages (assets/lang/shell/<l>.json, .../lang/<l>.json, help/help.<l>.js);
  - index.html, two mechanical edits, so the page does not ask for the files that are not there: the Settings
    language list keeps Automatic and English, and the "Save for offline" list (#cc-offline) drops the files left out.
FILES.json records every file's size and SHA-256, the zip's, what was left out and index.html's original SHA-256;
tools/check_runtime.py checks the folder against it, and --check here proves FILES.json is what this script writes.

V310, the owner, 2026-11-29: "i don't like seeing BIMcraft stuff in the BIM mode, we gotta somehow make it our own".
BimCraft's TRADEMARKS.md: a changed copy that is shared takes a name of its own and loses the CadCraft logo. So the
copy is rebranded (brand()): in every text file of the app (not its legal files, not assets/vendor), the names BimCraft
and CadCraft become the app's name (BRAND), in what a person reads and in what an exported file says made it; IFC data
names (CadCraft_..., Qto_CadCraft...) stay, as files depend on them. The favicon (their logo) is the app's own, the
page's title the app's, and brand.css (the app's look; BimCraft's own bar hidden) is linked last. LICENSE, NOTICE,
PROVENANCE.md, THIRD_PARTY.md and TRADEMARKS.md stay as released: the credit Apache-2.0 asks for."""
import argparse, hashlib, io, json, pathlib, re, sys, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
VERSION = '0.14.0'
TAG = 'bimcraft-v0.14.0'
ZIP_NAME = 'bimcraft-browser-edition-v0.14.0.zip'
ZIP_URL = 'https://github.com/getcadcraft/bimcraft/releases/download/%s/%s' % (TAG, ZIP_NAME)
ZIP_SHA256 = '73990ae9a53431777c53a421d940ad8d015d7b5761aa6311002d2a10b2998fb3'
TOP = 'bimcraft-browser-edition-v0.14.0/'
OUT = ROOT / 'runtime' / 'bimcraft-app' / VERSION
KEEP_LANGS = {'en'}
BRAND = 'World BIM Platform'
APP = 'BimCraft'          # the program's name in its own files (V337: tools/civilcraft/copy_edition.py sets CivilCraft)
TITLE = 'BIM'             # after the app's name in the page's title
HERE = pathlib.Path(__file__).resolve().parent
SCRIPT = 'tools/bimcraft/copy_edition.py'
LEGAL = {'LICENSE', 'NOTICE', 'PROVENANCE.md', 'THIRD_PARTY.md', 'TRADEMARKS.md', 'README.md', 'INSTALL.md'}
TEXT = ('.html', '.js', '.json', '.css', '.txt', '.md', '.svg', '.xml', '.ifc')
CADCRAFT = re.compile(r'(?<!_)CadCraft(?![_A-Za-z0-9])')


def sha(b):
    return hashlib.sha256(b).hexdigest()


def locales(names):
    """The edition's languages: the shell's own files, assets/lang/shell/<l>.json."""
    out = set()
    for n in names:
        m = re.match(r'assets/lang/shell/([A-Za-z-]+)\.json$', n)
        if m:
            out.add(m.group(1))
    return out


def left_out(rel, drop):
    """True for a file of a language that is not kept."""
    parts = rel.split('/')
    name = parts[-1]
    if 'lang' in parts[:-1]:
        m = re.match(r'([A-Za-z-]+)\.json$', name)
        if m and m.group(1) in drop:
            return True
    if 'help' in parts[:-1]:
        m = re.match(r'help\.([A-Za-z-]+)\.js$', name)
        if m and m.group(1) in drop:
            return True
        i = parts.index('help')
        if len(parts) > i + 2 and parts[i + 1] in drop:      # help/<l>/... (left-over drafts of translations)
            return True
    return False


def patch_index(s, drop, gone):
    """The two edits to index.html: the language list, and the offline list without the files left out."""
    n0 = len(s)
    opts = re.compile(r'\s*<option value="([A-Za-z-]+)" lang="[^"]*">[^<]*</option>')
    k = [0]

    def opt(m):
        if m.group(1) in drop:
            k[0] += 1
            return ''
        return m.group(0)
    i = s.index('id="shell-lang"')
    j = s.index('</select>', i)
    s = s[:i] + opts.sub(opt, s[i:j]) + s[j:]
    a = s.index('<script type="application/json" id="cc-offline">') + len('<script type="application/json" id="cc-offline">')
    b = s.index('</script>', a)
    off = json.loads(s[a:b])
    before = len(off['urls'])
    off['urls'] = [u for u in off['urls'] if u.split('?')[0] not in gone]
    s = s[:a] + json.dumps(off, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + s[b:]
    return s, {'language options removed': k[0], 'offline urls before': before, 'offline urls after': len(off['urls']),
               'bytes before': n0, 'bytes after': len(s.encode('utf-8'))}


def rebrand_text(t):
    """The names in one text: BimCraft, and CadCraft where it is the program (not an IFC data name)."""
    t = t.replace('CadCraft ' + APP, BRAND).replace(APP, BRAND).replace('CadCraft BimCraft', BRAND).replace('BimCraft', BRAND)
    return CADCRAFT.sub(BRAND, t)


def brand(files):
    """V310: the copy under the app's own name and look (TRADEMARKS.md). Changes files in place; → counts."""
    n = 0
    for rel in list(files):
        name = rel.split('/')[-1]
        if rel in LEGAL or name in ('LICENSE', 'NOTICE') or rel.startswith('assets/vendor/') or not rel.endswith(TEXT):
            continue
        try:
            t = files[rel].decode('utf-8')
        except UnicodeDecodeError:
            continue
        u = rebrand_text(t)
        if u != t:
            files[rel] = u.encode('utf-8')
            n += 1
    for icon in ('favicon.ico', 'favicon-32.png'):
        files.pop(icon, None)
    files['favicon.svg'] = (HERE / 'favicon.svg').read_bytes()
    files['assets/css/brand.css'] = (HERE / 'brand.css').read_bytes()
    page = files['index.html'].decode('utf-8').replace('"favicon-32.png","favicon.ico",', '')   # the offline list
    page = re.sub(r'<title>[^<]*</title>', '<title>' + BRAND + ' - ' + TITLE + '</title>', page, count=1)
    assert page.count('</head>') == 1
    page = page.replace('</head>', '<link rel="stylesheet" href="./assets/css/brand.css">\n</head>')
    files['index.html'] = page.encode('utf-8')
    return {'text files renamed': n, 'name': BRAND}


def build(zbytes, langs):
    if sha(zbytes) != ZIP_SHA256:
        sys.exit('the zip has SHA-256 %s, not the release\'s %s' % (sha(zbytes), ZIP_SHA256))
    z = zipfile.ZipFile(io.BytesIO(zbytes))
    names = [n[len(TOP):] for n in z.namelist() if n.startswith(TOP) and not n.endswith('/')]
    all_l = locales(names)
    drop = set() if langs == 'all' else all_l - KEEP_LANGS
    files, gone = {}, set()
    for rel in names:
        if left_out(rel, drop):
            gone.add(rel)
            continue
        files[rel] = z.read(TOP + rel)
    orig = files['index.html']
    text, edits = patch_index(orig.decode('utf-8'), drop, gone)
    files['index.html'] = text.encode('utf-8')
    branded = brand(files)
    rec = {
        'what': '%s\'s browser edition %s (getcadcraft/%s, Apache-2.0), from the release zip, byte for byte '
                'but for the languages left out, two edits to index.html, and the app\'s name and look (V310): '
                '%s' % (APP, VERSION, APP.lower(), SCRIPT),
        'zip': ZIP_URL, 'zip_sha256': ZIP_SHA256, 'zip_files': len(names),
        'languages_kept': sorted(all_l - drop), 'languages_left_out': sorted(drop), 'files_left_out': len(gone),
        'index_html_original_sha256': sha(orig), 'index_html_edits': edits, 'brand': branded,
        'files': [[rel, len(files[rel]), sha(files[rel])] for rel in sorted(files)],
    }
    return files, rec


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('zip', nargs='?')
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--languages', default='en', choices=['en', 'all'])
    a = ap.parse_args()
    fj = OUT / 'FILES.json'
    if a.check:
        rec = json.loads(fj.read_text(encoding='utf-8'))
        faults = []
        want = {r[0]: r for r in rec['files']}
        have = {p.relative_to(OUT).as_posix() for p in OUT.rglob('*') if p.is_file()} - {'FILES.json'}
        faults += ['%s is not in FILES.json' % r for r in sorted(have - set(want))]
        for rel, r in sorted(want.items()):
            p = OUT / rel
            if not p.is_file():
                faults.append('%s is missing' % rel)
                continue
            b = p.read_bytes()
            if len(b) != r[1] or sha(b) != r[2]:
                faults.append('%s is not the copied file' % rel)
        if faults:
            print('\n'.join(faults[:40]))
            sys.exit(1)
        print('%s is the copied edition: %d files, %d bytes' % (OUT.relative_to(ROOT).as_posix(), len(want), sum(r[1] for r in want.values())))
        return
    if not a.zip:
        sys.exit('give the release zip (%s)' % ZIP_URL)
    files, rec = build(pathlib.Path(a.zip).read_bytes(), a.languages)
    if OUT.exists():
        for p in sorted(OUT.rglob('*'), reverse=True):
            p.unlink() if p.is_file() else p.rmdir()
    for rel, b in files.items():
        p = OUT / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(b)
    fj.write_text(json.dumps(rec, indent=0, ensure_ascii=False) + '\n', encoding='utf-8')
    print('copied %d of %d files (%d bytes), left out %d files of %d languages; index.html: %s; brand: %s'
          % (len(files), rec['zip_files'], sum(len(b) for b in files.values()), rec['files_left_out'],
             len(rec['languages_left_out']), rec['index_html_edits'], rec['brand']))


if __name__ == '__main__':
    main()
