#!/usr/bin/env python3
"""copy_edition.py -- DetailCraft's browser edition, as released, into runtime/detailcraft-app/<version>/ (V344).

  python3 tools/detailcraft/copy_edition.py <detailcraft-browser-edition-v0.12.1.zip>
  python3 tools/detailcraft/copy_edition.py --check

The owner, 2026-12-06 (docs/research/research-eight-apps.md D1): DetailCraft is the block for steel detailing
(connections, plates, bolts and welds, shop drawings and NC1 files), a tab of the app's ribbon like Civil, CAD, Parts,
Takeoff, Markup and Model. The copy is made by BimCraft's script (tools/bimcraft/copy_edition.py),
with the pins below: English only, the two index.html edits, and the app's name and look (TRADEMARKS.md: a changed copy
takes a name of its own). DetailCraft shares BimCraft's shell, so BimCraft's brand.css and favicon serve it too.
tools/upstream_update.py rewrites the five pins when DetailCraft publishes a release."""
import importlib.util, pathlib

VERSION = '0.14.0'
TAG = 'detailcraft-v0.14.0'
ZIP_NAME = 'detailcraft-browser-edition-v0.14.0.zip'
ZIP_SHA256 = '4288eb0bbfd5452ca63972bcc01158fe59f1a780991dc2ac46cad556712bc386'
TOP = 'detailcraft-browser-edition-v0.14.0/'

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('bimcraft_copy', HERE.parent / 'bimcraft' / 'copy_edition.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
base.APP, base.TITLE, base.SCRIPT = 'DetailCraft', 'Detail', 'tools/detailcraft/copy_edition.py'
base.VERSION, base.TAG, base.ZIP_NAME, base.ZIP_SHA256, base.TOP = VERSION, TAG, ZIP_NAME, ZIP_SHA256, TOP
base.ZIP_URL = 'https://github.com/getcadcraft/detailcraft/releases/download/%s/%s' % (TAG, ZIP_NAME)
base.OUT = base.ROOT / 'runtime' / 'detailcraft-app' / VERSION

if __name__ == '__main__':
    base.main()
