#!/usr/bin/env python3
"""build_site.py -- what GitHub Pages serves, in _site/ (the workflow runs it on every push to main).

  python3 tools/build_site.py [_site]

- index.html and app/: the newest app as separate files -- the page, its stylesheet and its scripts,
  joined from src/ by tools/build_app.py --site;
- sw.js, manifest.webmanifest and icons/: the app installable and offline (V172h, tools/build_pwa.py);
- canvas_v10.html: the same app as one file, to download and open offline;
- docs/: the user guide (built HTML, committed; tools/build_docs.py --check proves it current);
- v/<version>/index.html: any older build build_docs.kept_versions() names (none since 2026-11-07), named as on the guide's
  Versions page, so an older version stays reachable at a fixed address;
- runtime/: the Ladybug analyses' Pyodide and wheels (V172b), at the fixed address the app and every
  one-file copy load them from, checked against runtime/MANIFEST.json first (tools/check_runtime.py);
- lab/: research test pages listed in LAB, to open on a phone over https (the iPhone XR test, 2026-11-23)."""
import pathlib, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import build_docs  # noqa: E402
import build_app  # noqa: E402
import check_runtime  # noqa: E402
import build_pwa  # noqa: E402

OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / '_site'
LAB = ['docs/research/experiments/devices-xr/phone-test.html', 'docs/research/experiments/devices-xr/link-test.html',
       'docs/research/experiments/v409-first-click/sheet.html']   # V409: the watcher's sheet, on a phone


def main():
    faults, nrt, _ = check_runtime.check()
    if faults:
        print('\n'.join(faults))
        sys.exit('the runtime does not match its manifest: nothing built')
    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / 'docs').mkdir(parents=True)
    build_app.write_site(OUT)
    pwa = build_pwa.write(OUT)   # V172h: sw.js, the manifest and the icons; the page's offline tags
    shutil.copy(ROOT / 'canvas_v10.html', OUT / 'canvas_v10.html')
    for p in (ROOT / 'docs').glob('*.html'):
        shutil.copy(p, OUT / 'docs' / p.name)
    shutil.copy(ROOT / 'src' / 'look' / 'look.html', OUT / 'look.html')   # V401: what a link to look opens
    n = 0
    for lab, src in build_docs.kept_versions():
        d = OUT / 'v' / lab.lower()
        d.mkdir(parents=True)
        shutil.copy(src, d / 'index.html')
        n += 1
    shutil.copytree(ROOT / 'runtime', OUT / 'runtime')   # V172b: the Ladybug analyses' runtime, at its fixed address
    # research pages the owner opens on a phone over https (docs/research/research-devices-xr.md, part 6); they load
    # three.js and Jolt from ../runtime/, so they sit one folder down
    (OUT / 'lab').mkdir()
    for p in LAB:
        shutil.copy(ROOT / p, OUT / 'lab' / pathlib.Path(p).name)
    (OUT / '.nojekyll').touch()
    print('%s: the app, offline build %s, %d guide pages, %d older versions, the runtime (%d files)' % (OUT, pwa['build'], len(list((OUT / 'docs').glob('*.html'))), n, nrt))


if __name__ == '__main__':
    main()
