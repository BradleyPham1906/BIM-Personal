#!/usr/bin/env python3
"""copy_edition.py -- CadCraft's browser edition, as released, into runtime/cadcraft-app/<version>/ (V338).

  python3 tools/cadcraft/copy_edition.py <cadcraft-browser-edition-v0.12.1.zip>
  python3 tools/cadcraft/copy_edition.py --check

The owner, 2026-12-05: "all as recommended" (docs/research/research-v336-gaps.md decisions 5 to 7): CadCraft is the
drawing block, a tab of the app's ribbon like Civil. The copy is made by BimCraft's script (tools/bimcraft/copy_edition.py),
with the pins below: English only, the two index.html edits, and the app's name and look (TRADEMARKS.md: a changed copy
takes a name of its own). CadCraft shares BimCraft's shell, so BimCraft's brand.css and favicon serve it too.
tools/upstream_update.py rewrites the five pins when CadCraft publishes a release."""
import importlib.util, pathlib

VERSION = '0.15.1'
TAG = 'cadcraft-v0.15.1'
ZIP_NAME = 'cadcraft-browser-edition-v0.15.1.zip'
ZIP_SHA256 = '192b2ff5786553b3b9277fc1ca7e3bb697ab34666a9e8a98178151bdcb2f05fc'
TOP = 'cadcraft-browser-edition-v0.15.1/'

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('bimcraft_copy', HERE.parent / 'bimcraft' / 'copy_edition.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
base.APP, base.TITLE, base.SCRIPT = 'CadCraft', 'CAD', 'tools/cadcraft/copy_edition.py'
base.VERSION, base.TAG, base.ZIP_NAME, base.ZIP_SHA256, base.TOP = VERSION, TAG, ZIP_NAME, ZIP_SHA256, TOP
base.ZIP_URL = 'https://github.com/getcadcraft/cadcraft/releases/download/%s/%s' % (TAG, ZIP_NAME)
base.OUT = base.ROOT / 'runtime' / 'cadcraft-app' / VERSION

if __name__ == '__main__':
    base.main()
