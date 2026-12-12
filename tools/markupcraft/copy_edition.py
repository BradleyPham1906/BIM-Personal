#!/usr/bin/env python3
"""copy_edition.py -- MarkupCraft's browser edition, as released, into runtime/markupcraft-app/<version>/ (V342).

  python3 tools/markupcraft/copy_edition.py <markupcraft-browser-edition-v0.12.1.zip>
  python3 tools/markupcraft/copy_edition.py --check

The owner, 2026-12-06 (docs/research/research-eight-apps.md D1, D2): MarkupCraft is the block for drawing
review and markup, a tab of the app's ribbon like Civil, CAD, Parts and Takeoff. D2: its OCR data in English only
(eng.traineddata.gz, 2 MB, of 21 languages, 28.5 MB); the others can follow. The copy is made by BimCraft's script (tools/bimcraft/copy_edition.py),
with the pins below: English only, the two index.html edits, and the app's name and look (TRADEMARKS.md: a changed copy
takes a name of its own). MarkupCraft shares BimCraft's shell, so BimCraft's brand.css and favicon serve it too.
tools/upstream_update.py rewrites the five pins when MarkupCraft publishes a release."""
import importlib.util, pathlib

VERSION = '0.14.0'
TAG = 'markupcraft-v0.14.0'
ZIP_NAME = 'markupcraft-browser-edition-v0.14.0.zip'
ZIP_SHA256 = 'bc47b58ba78ac33769c8e5e7011d3f8b6646b0f0e9688eedddedeef9d8b601b0'
TOP = 'markupcraft-browser-edition-v0.14.0/'

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('bimcraft_copy', HERE.parent / 'bimcraft' / 'copy_edition.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
base.APP, base.TITLE, base.SCRIPT = 'MarkupCraft', 'Markup', 'tools/markupcraft/copy_edition.py'
base.VERSION, base.TAG, base.ZIP_NAME, base.ZIP_SHA256, base.TOP = VERSION, TAG, ZIP_NAME, ZIP_SHA256, TOP
base.ZIP_URL = 'https://github.com/getcadcraft/markupcraft/releases/download/%s/%s' % (TAG, ZIP_NAME)
base.OUT = base.ROOT / 'runtime' / 'markupcraft-app' / VERSION

# D2: of tessdata_fast's languages, English only (MarkupCraft's interface is English here too)
OCR_KEEP = {'eng'}
_left_out = base.left_out


def left_out(rel, drop):
    parts = rel.split('/')
    if 'tessdata' in parts[:-1] and parts[-1].endswith('.traineddata.gz') and parts[-1].split('.')[0] not in OCR_KEEP:
        return True
    return _left_out(rel, drop)


base.left_out = left_out

if __name__ == '__main__':
    base.main()
