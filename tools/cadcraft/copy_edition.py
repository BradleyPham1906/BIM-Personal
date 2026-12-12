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

VERSION = '0.14.0'
TAG = 'cadcraft-v0.14.0'
ZIP_NAME = 'cadcraft-browser-edition-v0.14.0.zip'
ZIP_SHA256 = '3496bff2e866c5acc81077b90bffbcd51345d44a865a2d305d0f6ba5b83c59bf'
TOP = 'cadcraft-browser-edition-v0.14.0/'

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
