#!/usr/bin/env python3
"""copy_edition.py -- PartCraft's browser edition, as released, into runtime/partcraft-app/<version>/ (V339).

  python3 tools/partcraft/copy_edition.py <partcraft-browser-edition-v0.12.1.zip>
  python3 tools/partcraft/copy_edition.py --check

The owner, 2026-12-05: "all as recommended" (docs/research/research-v336-gaps.md decision 8): PartCraft is the
block for parts and assemblies, a tab of the app's ribbon like Civil and CAD. The copy is made by BimCraft's script (tools/bimcraft/copy_edition.py),
with the pins below: English only, the two index.html edits, and the app's name and look (TRADEMARKS.md: a changed copy
takes a name of its own). PartCraft shares BimCraft's shell, so BimCraft's brand.css and favicon serve it too.
tools/upstream_update.py rewrites the five pins when PartCraft publishes a release."""
import importlib.util, pathlib

VERSION = '0.12.1'
TAG = 'partcraft-v0.12.1'
ZIP_NAME = 'partcraft-browser-edition-v0.12.1.zip'
ZIP_SHA256 = 'd3454a2bdbb74aaef6bed52a356b945f02c9388e901bccbf90de6d1472b333b0'
TOP = 'partcraft-browser-edition-v0.12.1/'

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('bimcraft_copy', HERE.parent / 'bimcraft' / 'copy_edition.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
base.APP, base.TITLE, base.SCRIPT = 'PartCraft', 'Parts', 'tools/partcraft/copy_edition.py'
base.VERSION, base.TAG, base.ZIP_NAME, base.ZIP_SHA256, base.TOP = VERSION, TAG, ZIP_NAME, ZIP_SHA256, TOP
base.ZIP_URL = 'https://github.com/getpartcraft/partcraft/releases/download/%s/%s' % (TAG, ZIP_NAME)
base.OUT = base.ROOT / 'runtime' / 'partcraft-app' / VERSION

if __name__ == '__main__':
    base.main()
