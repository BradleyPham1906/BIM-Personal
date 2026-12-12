/* V361's work-order tests (docs/work-orders/v361/SPEC.md): the pure functions of src/js/engine/site-tools/bioretention.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v361/v361.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v361/v361.test.mjs
   A function not built yet fails its own cases and no others. The file is read as text.
   Expected numbers come from the research's worked examples (docs/research/research-physical-world/ and
   docs/research/experiments/physical-world/), not from the implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NAMES = ['bimWqv', 'bimBioArea'];
function load() {
  let src = fs.readFileSync(path.join(ROOT, 'src/js/engine/site-tools/bioretention.js'), 'utf8');
  if (process.env.V361_REF) src += fs.readFileSync(process.env.V361_REF, 'utf8');
  src = src.replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/site-tools/bioretention.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);

/* New York State Stormwater Management Design Manual, 2015 (ch. 4, 6.4) and 2024-07-31, read 2026-12-10. */
test('WO-01 the water quality volume: WQv = P Rv A / 12, Rv = 0.05 + 0.009 I', () => {
  const w = fn('bimWqv'), r = w(1.2, 60, 2.5);
  near(r.Rv, 0.59, 1e-12); near(r.acreFeet, 0.1475, 1e-12); near(r.cubicFeet, 6425.1, 1e-9); assert.equal(r.P, 1.2);
  near(w(0.9, 60, 2.5, 1.0).acreFeet, 1.0 * 0.59 * 2.5 / 12, 1e-12, '2024: P is at least 1.0 in');
  assert.equal(w(0.9, 60, 2.5).P, 0.9, 'no minimum given, none applied');
  near(w(1, 0, 1).Rv, 0.05, 1e-12); near(w(1, 100, 1).Rv, 0.95, 1e-12);
  assert.deepEqual(w(1, 101, 1), { error: 'bad input' }); assert.deepEqual(w(-1, 50, 1), { error: 'bad input' });
});
test('WO-02 the bioretention filter area, Af = WQv df / (k (hf + df) tf): the 2024 edition halves it', () => {
  const b = fn('bimBioArea');
  const a15 = b(6425.1, 2.5, 0.5, '2015'), a24 = b(6425.1, 2.5, 0.5, '2024');
  near(a15.area, 6425.1 * 2.5 / (0.5 * 3 * 2), 1e-9); assert.equal(a15.k, 0.5); assert.equal(a15.tf, 2);
  near(a24.area, a15.area / 2, 1e-9); assert.equal(a24.k, 1);
  assert.deepEqual(b(6425.1, 2.5, 0.75, '2024'), { error: 'hf above 0.5 ft in this edition' });
  near(b(6425.1, 2.5, 0.75, '2015').area, 6425.1 * 2.5 / (0.5 * 3.25 * 2), 1e-9, '2015 had no hf limit');
  assert.deepEqual(b(100, 2.5, 0.5, '2019'), { error: 'unknown edition' }); assert.deepEqual(b(100, 0, 0.5, '2015'), { error: 'bad input' });
});
