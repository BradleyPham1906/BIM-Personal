// V332: BimCraft's source core (bim/bimcraft-core.js), which draws the project's building into the model: its loader's
// pin against runtime/MANIFEST.json and vendor/bimcraft (moved from the retired DESIGN's tests, V308).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
test('the building engine (BimCraft core) is pinned: the loader checks runtime/MANIFEST.json\'s hash; the vendored copy is BimCraft @ the same revision', () => {
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'runtime/MANIFEST.json'), 'utf8'));
  const m = man.files.find((f) => f.path === E.BIM_CRAFT.dir + E.BIM_CRAFT.file);
  assert.ok(m, 'pinned');
  assert.equal(E.BIM_CRAFT.sri, 'sha256-' + Buffer.from(m.sha256, 'hex').toString('base64'));
  assert.equal(man.bimcraft, E.BIM_CRAFT.rev);
  assert.match(fs.readFileSync(path.join(ROOT, 'vendor/bimcraft/FILES.txt'), 'utf8'), new RegExp('^# BimCraft @ ' + E.BIM_CRAFT.rev));
  assert.deepEqual(E.bimCoreSources('https:', 'https://x/runtime/'), [{ u: 'https://x/runtime/bimcraft/' + E.BIM_CRAFT.rev + '/bim-craft.min.js', sri: true }]);
  assert.equal(E.bimCoreSources('file:', 'https://x/runtime/')[0].sri, false, 'beside a copy on a disk first');
});
