# V340: the four remaining editions measured against the vendored four. python3 measure.py <folder of the four zips>, from the repository root.
import importlib.util, pathlib, hashlib, json, sys
ROOT = pathlib.Path('.')
spec = importlib.util.spec_from_file_location('b', ROOT/'tools/bimcraft/copy_edition.py'); b = importlib.util.module_from_spec(spec); spec.loader.exec_module(b)
have = {}
for fj in ROOT.glob('runtime/*-app/*/FILES.json'):
    for rel, n, h in json.loads(fj.read_text())['files']: have[h] = n
pins = dict(modelcraft='a9f9611f1b9c357da9c68be2a10444c3109386e86eb0fc4e252604e3ac0d4691', markupcraft='c766ce9ce32111b10d2f4098760416ebbe06f95d923c75540c5d7f63ae97e00b', takeoffcraft='159015cd39027245268d87d1a73e70d7778074d90dddc93be43865f9b0f97a6c', detailcraft='671a73b04e34dc416952273df647326482be0ae796c3e0a49e4f75423938115d')
seen = dict(have); tot_new = 0; pages = sum(have.values())
for app, s in pins.items():
    b.APP = app.capitalize(); b.ZIP_SHA256 = s; b.TOP = '%s-browser-edition-v0.12.1/' % app
    files, rec = b.build(pathlib.Path('%s/%s.zip' % (sys.argv[1], app)).read_bytes(), 'en')
    size = sum(len(x) for x in files.values()); new = 0; big = {}
    for rel, x in files.items():
        h = hashlib.sha256(x).hexdigest()
        if h not in seen:
            new += len(x); seen[h] = len(x)
            top = '/'.join(rel.split('/')[:4]); big[top] = big.get(top, 0) + len(x)
    tot_new += new; pages += size
    print('%-12s %5d files %6.1f MB, new %5.1f MB; biggest new: %s' % (app, len(files), size/1e6, new/1e6, ', '.join('%s %.1f' % (k, v/1e6) for k, v in sorted(big.items(), key=lambda kv: -kv[1])[:4])))
print('new to repo %.1f MB; editions as served (no dedupe) %.1f MB; unique bytes all eight %.1f MB' % (tot_new/1e6, pages/1e6, sum(seen.values())/1e6))
