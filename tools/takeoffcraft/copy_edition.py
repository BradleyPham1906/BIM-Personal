#!/usr/bin/env python3
"""copy_edition.py -- TakeoffCraft's browser edition, as released, into runtime/takeoffcraft-app/<version>/ (V341).

  python3 tools/takeoffcraft/copy_edition.py <takeoffcraft-browser-edition-v0.12.1.zip>
  python3 tools/takeoffcraft/copy_edition.py --check

The owner, 2026-12-06 (docs/research/research-eight-apps.md D1): TakeoffCraft is the block for quantity takeoff
and estimating, a tab of the app's ribbon like Civil, CAD and Parts. The copy is made by BimCraft's script (tools/bimcraft/copy_edition.py),
with the pins below: English only, the two index.html edits, and the app's name and look (TRADEMARKS.md: a changed copy
takes a name of its own). TakeoffCraft shares BimCraft's shell, so BimCraft's brand.css and favicon serve it too.
tools/upstream_update.py rewrites the five pins when TakeoffCraft publishes a release."""
import importlib.util, pathlib

VERSION = '0.12.1'
TAG = 'takeoffcraft-v0.12.1'
ZIP_NAME = 'takeoffcraft-browser-edition-v0.12.1.zip'
ZIP_SHA256 = '159015cd39027245268d87d1a73e70d7778074d90dddc93be43865f9b0f97a6c'
TOP = 'takeoffcraft-browser-edition-v0.12.1/'

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('bimcraft_copy', HERE.parent / 'bimcraft' / 'copy_edition.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
base.APP, base.TITLE, base.SCRIPT = 'TakeoffCraft', 'Takeoff', 'tools/takeoffcraft/copy_edition.py'
base.VERSION, base.TAG, base.ZIP_NAME, base.ZIP_SHA256, base.TOP = VERSION, TAG, ZIP_NAME, ZIP_SHA256, TOP
base.ZIP_URL = 'https://github.com/getcadcraft/takeoffcraft/releases/download/%s/%s' % (TAG, ZIP_NAME)
base.OUT = base.ROOT / 'runtime' / 'takeoffcraft-app' / VERSION

if __name__ == '__main__':
    base.main()
