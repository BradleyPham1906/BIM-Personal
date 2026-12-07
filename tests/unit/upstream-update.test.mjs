/* tools/upstream_update.py (V329): the parts of an automatic upstream update that decide what is merged -- a licence
   that changes or appears blocks it; BimCraft's new commands are listed; the loaders' SRIs follow the new files. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PY = process.platform === 'win32' ? 'python' : 'python3';

function py(body, arg) {
  const code = 'import sys, json, pathlib; sys.path.insert(0, "tools"); import upstream_update as U; a = json.loads(sys.argv[1])\n' + body;
  const r = spawnSync(PY, ['-c', code, JSON.stringify(arg || {})], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

test('licences: a new one the rule allows is noted and does not block; a GPL one and an unknown one block', () => {
  const v = py('out = []\nfor t in a["n"]:\n    notes = {"licences": []}\n    out.append([U.lic_verdict(U.lic_tokens(a["o"]), U.lic_tokens(t), notes), notes["licences"]])\nprint(json.dumps(out))',
    { o: 'MIT and Apache-2.0, ISC', n: ['ISC; MIT; Apache-2.0', 'MIT Apache-2.0 ISC Zlib 0BSD PSF-2.0', 'MIT GPL-3.0-only', 'MIT SSPL-1.0'] });
  assert.deepEqual(v[0], [[], []]);
  assert.deepEqual(v[1][0], [], 'Zlib, 0BSD and PSF-2.0 are allowed: nothing blocks (2026-12-06, the 0.13.0 editions)');
  assert.equal(v[1][1].length, 3); assert.match(v[1][1].join(' '), /0BSD/);
  assert.match(v[2][0][0], /GPL-3\.0-only \(not one the library rule allows\)/);
  assert.match(v[3][0][0], /SSPL-1\.0 \(not one/);
});

test('every browser check an update runs is a file in tests/e2e', () => {
  const v = py('print(json.dumps(sorted({f for x in U.E2E.values() for f in x})))', {});
  for (const f of v) assert.ok(fs.existsSync(path.join('tests', 'e2e', f)), f + ' (an update would fail on a check that is gone)');
});

test("an edition's core folder is the one folder under assets/apps/<app>/, whatever it is named", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'core-'));
  fs.mkdirSync(path.join(d, 'a', 'assets', 'apps', 'modelcraft', '0.13'), { recursive: true });
  fs.mkdirSync(path.join(d, 'b', 'assets', 'apps', 'modelcraft', '0.12.1'), { recursive: true });
  fs.mkdirSync(path.join(d, 'b', 'assets', 'apps', 'modelcraft', '0.13'), { recursive: true });
  const v = py('print(json.dumps([U.core_dir(pathlib.Path(a["d"]) / x, "modelcraft") for x in ("a", "b", "c")]))', { d });
  assert.deepEqual(v, ['0.13', null, null]);
});

test("BimCraft's commands and add-ons are read from an edition folder", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-'));
  const app = path.join(d, 'assets', 'apps', 'bimcraft', '0.1');
  fs.mkdirSync(path.join(app, 'addons'), { recursive: true });
  fs.writeFileSync(path.join(app, 'input-bimcraft.js'), "C('build.wall', 'model'),\n  C('build.pad', 'model'), notC('x')");
  fs.writeFileSync(path.join(app, 'addons', 'index.json'), '{"addons": ["pointcloud", "regs"]}');
  const v = py('c, ad = U.commands_of(pathlib.Path(a["d"])); print(json.dumps([sorted(c), sorted(ad)]))', { d });
  assert.deepEqual(v, [['build.pad', 'build.wall'], ['pointcloud', 'regs']]);
});

test('an SRI is the file\'s SHA-256 in base64, as the loaders pin it', () => {
  const v = py('print(json.dumps(U.sri(b"abc")))');
  assert.equal(v, 'sha256-ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=');
});

test('set_const changes exactly one pin and refuses a missing or doubled one', () => {
  const rel = path.join('tests', 'unit', '.tmp-pins-' + process.pid + '.py');
  const f = path.join(ROOT, rel);
  fs.writeFileSync(f, "VERSION = '0.11.0'\nTAG = 'bimcraft-v0.11.0'\nX = 1\nX2 = 'a'\nX2 = 'b'\n");
  try {
    const v = py('U.set_const(a["f"], "TAG", "bimcraft-v0.12.1")\nout = []\n' +
      'for n in ("NOPE", "X2"):\n    try:\n        U.set_const(a["f"], n, "z"); out.append("changed")\n    except U.Failed as e:\n        out.append(str(e))\n' +
      'print(json.dumps([pathlib.Path(U.ROOT / a["f"]).read_text(), out]))', { f: rel });
    assert.match(v[0], /^VERSION = '0\.11\.0'\nTAG = 'bimcraft-v0\.12\.1'\n/);
    assert.match(v[1][0], /NOPE found 0 times/);
    assert.match(v[1][1], /X2 found 2 times/);
  } finally { fs.unlinkSync(f); }
});

test('V337: every vendored edition (BimCraft, CivilCraft, CadCraft, PartCraft, TakeoffCraft) has its five pins once, a runtime folder and a browser check', () => {
  const v = py('import re\nout = {}\n' +
    'for uid, E in U.EDITIONS.items():\n' +
    '    s = (U.ROOT / E["script"]).read_text()\n' +
    '    pins = {k: len(re.findall(r"^%s = \'" % k, s, re.M)) for k in ("VERSION", "TAG", "ZIP_NAME", "ZIP_SHA256", "TOP")}\n' +
    '    ver = re.search(r"^VERSION = \'([^\']+)\'", s, re.M).group(1)\n' +
    '    out[uid] = [E["name"], E["dir"], pins, (U.RT / E["dir"] / ver / "FILES.json").exists(), U.E2E.get(uid, [])]\n' +
    'print(json.dumps(out))');
  assert.deepEqual(Object.keys(v).sort(), ['bimcraft-edition', 'cadcraft-edition', 'civilcraft-edition', 'detailcraft-edition', 'markupcraft-edition', 'modelcraft-edition', 'partcraft-edition', 'takeoffcraft-edition']);
  for (const [uid, [name, dir, pins, copied, e2e]] of Object.entries(v)) {
    assert.equal(dir, uid.replace('-edition', '-app'));
    assert.deepEqual(pins, { VERSION: 1, TAG: 1, ZIP_NAME: 1, ZIP_SHA256: 1, TOP: 1 }, name);
    assert.ok(copied, name + ': the runtime copy');
    assert.ok(e2e.length > 0, name + ': its browser check');
  }
});
