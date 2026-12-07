#!/usr/bin/env python3
"""copy_edition.py -- CivilCraft's browser edition, as released, into runtime/civilcraft-app/<version>/ (V337).

  python3 tools/civilcraft/copy_edition.py <civilcraft-browser-edition-v0.12.1.zip>
  python3 tools/civilcraft/copy_edition.py --check

The owner, 2026-12-05: "all as recommended" (docs/research/research-v336-gaps.md decision 2): CivilCraft is a block, the
owner of the civil domain, the same way as BimCraft. The copy is made by BimCraft's script (tools/bimcraft/copy_edition.py),
with the pins below: English only, the two index.html edits, and the app's name and look (TRADEMARKS.md: a changed copy
takes a name of its own). CivilCraft shares BimCraft's shell, so BimCraft's brand.css and favicon serve both.
tools/upstream_update.py rewrites the five pins when CivilCraft publishes a release."""
import importlib.util, pathlib

VERSION = '0.13.0'
TAG = 'civilcraft-v0.13.0'
ZIP_NAME = 'civilcraft-browser-edition-v0.13.0.zip'
ZIP_SHA256 = '36ea6b1381c7de941385abac27a40da0f096790ad6d092eaefd725b28a8c046f'
TOP = 'civilcraft-browser-edition-v0.13.0/'

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('bimcraft_copy', HERE.parent / 'bimcraft' / 'copy_edition.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
base.APP, base.TITLE, base.SCRIPT = 'CivilCraft', 'Civil', 'tools/civilcraft/copy_edition.py'
base.VERSION, base.TAG, base.ZIP_NAME, base.ZIP_SHA256, base.TOP = VERSION, TAG, ZIP_NAME, ZIP_SHA256, TOP
base.ZIP_URL = 'https://github.com/getcadcraft/civilcraft/releases/download/%s/%s' % (TAG, ZIP_NAME)
base.OUT = base.ROOT / 'runtime' / 'civilcraft-app' / VERSION

if __name__ == '__main__':
    base.main()
