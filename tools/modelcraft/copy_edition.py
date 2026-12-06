#!/usr/bin/env python3
"""copy_edition.py -- ModelCraft's browser edition, as released, into runtime/modelcraft-app/<version>/ (V343).

  python3 tools/modelcraft/copy_edition.py <modelcraft-browser-edition-v0.12.1.zip>
  python3 tools/modelcraft/copy_edition.py --check

The owner, 2026-12-06 (docs/research/research-eight-apps.md D1, D3): ModelCraft is the block for free-form 3D
modelling (push/pull, components, follow me, solid tools), a tab of the app's ribbon like Civil, CAD, Parts, Takeoff and
Markup, beside the app's own modeller: both kept. The copy is made by BimCraft's script (tools/bimcraft/copy_edition.py),
with the pins below: English only, the two index.html edits, and the app's name and look (TRADEMARKS.md: a changed copy
takes a name of its own). ModelCraft shares BimCraft's shell, so BimCraft's brand.css and favicon serve it too.
tools/upstream_update.py rewrites the five pins when ModelCraft publishes a release."""
import importlib.util, pathlib

VERSION = '0.12.1'
TAG = 'modelcraft-v0.12.1'
ZIP_NAME = 'modelcraft-browser-edition-v0.12.1.zip'
ZIP_SHA256 = 'a9f9611f1b9c357da9c68be2a10444c3109386e86eb0fc4e252604e3ac0d4691'
TOP = 'modelcraft-browser-edition-v0.12.1/'

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('bimcraft_copy', HERE.parent / 'bimcraft' / 'copy_edition.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
base.APP, base.TITLE, base.SCRIPT = 'ModelCraft', 'Model', 'tools/modelcraft/copy_edition.py'
base.VERSION, base.TAG, base.ZIP_NAME, base.ZIP_SHA256, base.TOP = VERSION, TAG, ZIP_NAME, ZIP_SHA256, TOP
base.ZIP_URL = 'https://github.com/getcadcraft/modelcraft/releases/download/%s/%s' % (TAG, ZIP_NAME)
base.OUT = base.ROOT / 'runtime' / 'modelcraft-app' / VERSION

if __name__ == '__main__':
    base.main()
