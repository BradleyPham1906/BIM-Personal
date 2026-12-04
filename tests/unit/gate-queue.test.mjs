/* tools/gate.py refuses a phase the owner dropped or parked in docs/work-orders/QUEUE.md
   (2026-11-29: v240 and v241 shipped after they were dropped). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PY = process.platform === 'win32' ? 'python' : 'python3';

function verdicts(phases, text) {
  const code = 'import sys, json; sys.path.insert(0, "tools"); import gate; ' +
    'a = json.loads(sys.argv[1]); print(json.dumps([gate.queue_verdict(p, a["text"]) for p in a["phases"]]))';
  const r = spawnSync(PY, ['-c', code, JSON.stringify({ phases, text })], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

const QUEUE = [
  '## Ready for Cline, in order',
  '| Phase | What | Tasks | Where | Tests |',
  '|---|---|---|---|---|',
  '| v202 | Site context C3 | WO-01 to WO-05 (5) | `v202/TASKS.md` | `v202/v202.test.mjs` |',
  '## Dropped and parked',
  '| Phase | What | Verdict | Why |',
  '|---|---|---|---|',
  '| v241 | Earthquake loads | Dropped | BimCraft does it |',
  '| v305 | OB1, IFC identity | Parked | the building is BimCraft\'s |',
].join('\n');

test('gate queue_verdict: Dropped and Parked phases, a ready phase and an unlisted one', () => {
  assert.deepEqual(verdicts(['v241', 'v305', 'v202', 'v999', 'V241'], QUEUE), ['Dropped', 'Parked', null, null, 'Dropped']);
});