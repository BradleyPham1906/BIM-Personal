/* V276 WO-11: the simulated hand's Jolt adapter (src/js/engine/xr/hand-physics.js), driven with the committed runtime
   (runtime/jolt/1.1.1/bim-jolt.min.js) and the walkthrough's world (walk/walk-physics.js), as walk-physics.test.mjs does. */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
const NAMES = ['bimWalkPhys', 'bimWalkPhysMesh', 'bimHpMass', 'bimWalkPhysBuild', 'bimWalkPhysFree', 'bimHpAxisQuat', 'bimHpPose', 'bimHpHand', 'bimHpDrive',
  'bimHpStep', 'bimHpWhere', 'bimHpBox', 'bimHpHold', 'bimHpLetGo', 'bimHpDropBody', 'bimHpResting'];
let J = null, P = null;
before(async () => {
  const ctx = vm.createContext({ WebAssembly, console, setTimeout, clearTimeout, TextDecoder, TextEncoder, Uint8Array, atob, performance });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'runtime/jolt/1.1.1/bim-jolt.min.js'), 'utf8') + '\n;this.BIMJOLT=BIMJOLT;', ctx);
  J = await ctx.BIMJOLT.default();
  P = new Function(src('src/js/engine/walk/walk-physics.js') + src('src/js/engine/xr/hand-physics.js') + '\nreturn {' + NAMES.map((n) => n + ':' + n).join(',') + '};')();
});
function box(out, x0, y0, z0, x1, y1, z1) {
  const v = [[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  for (const f of [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[3,7,6],[3,6,2],[0,4,7],[0,7,3],[1,2,6],[1,6,5]]) for (const k of f) out.push(...v[k]);
}
const cap = (a, b, r) => ({ from: 0, to: 1, a, b, r: r || 0.01 });

test('the capsule\'s turn takes +Y onto its bone', () => {
  for (const d of [[1, 0, 0], [0, 0, -1], [0.6, 0.8, 0], [0, -1, 0], [0, 1, 0]]) {
    const [x, y, z, w] = P.bimHpAxisQuat(d);
    // +Y rotated: the second column of the rotation matrix
    const v = [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)];
    v.forEach((c, i) => assert.ok(Math.abs(c - d[i]) < 1e-9, d + ' gave ' + v));
  }
  const p = P.bimHpPose([0, 0, 0], [0, 0, -0.04]);
  assert.deepEqual(p.c, [0, 0, -0.02]); assert.ok(Math.abs(p.half - 0.02) < 1e-12);
});

test('a fingertip driven into a wall stops on it, by velocity, under the cap', () => {
  const W = P.bimWalkPhys(J), t = [];
  box(t, 0.1, -1, -1, 0.3, 1, 1); P.bimWalkPhysMesh(W, 'wall', 's', new Float32Array(t)); P.bimWalkPhysBuild(W);
  const B = P.bimHpHand(W, [cap([-0.02, 0, 0], [0, 0, 0])]);
  let x = 0;
  for (let i = 0; i < 120; i++) {   // the tracked bone goes 8 cm into the wall over two seconds (inside the 10 cm reset)
    x = Math.min(0.18, x + 0.003);
    P.bimHpDrive(W, B, [cap([x - 0.02, 0, 0], [x, 0, 0])], 1 / 60, 1);
    P.bimHpStep(W, 1 / 60);
  }
  const at = P.bimHpWhere(W, B[0].id);
  assert.ok(at[0] < 0.1, 'the capsule stayed outside the wall: centre x ' + at[0]);
  assert.ok(at[0] > 0.05, 'and reached it: ' + at[0]);
  P.bimHpDropBody(W, B[0].id); P.bimWalkPhysFree(W);
});

test('a body more than 10 cm behind is put back on its bone; one close is moved by velocity', () => {
  const W = P.bimWalkPhys(J), B = P.bimHpHand(W, [cap([0, 0, 0], [0, 0, 0.02])]);
  assert.equal(P.bimHpDrive(W, B, [cap([0, 0.5, 0], [0, 0.5, 0.02])], 1 / 60, 1), 1, 'put back');
  const at = P.bimHpWhere(W, B[0].id);
  assert.ok(Math.abs(at[1] - 0.5) < 1e-6);
  assert.equal(P.bimHpDrive(W, B, [cap([0, 0.52, 0], [0, 0.52, 0.02])], 1 / 60, 1), 0, 'driven');
  P.bimHpStep(W, 1 / 60);
  assert.ok(Math.abs(P.bimHpWhere(W, B[0].id)[1] - 0.52) < 1e-3, 'it got there in a step');
  // the cap: 5 m/s, so a 9 cm jump takes more than one step
  P.bimHpDrive(W, B, [cap([0, 0.61, 0], [0, 0.61, 0.02])], 1 / 60, 1); P.bimHpStep(W, 1 / 60);
  const y = P.bimHpWhere(W, B[0].id)[1];
  assert.ok(y < 0.61 && Math.abs(y - (0.52 + 5 / 60)) < 2e-3, 'capped at 5 m/s: ' + y);
  P.bimHpDropBody(W, B[0].id); P.bimWalkPhysFree(W);
});

test('a held box follows the hand; let go, it drops where it is onto the floor (V372: it kept the speed before)', () => {
  const W = P.bimWalkPhys(J), t = [];
  box(t, -5, -0.1, -5, 5, 0, 5); P.bimWalkPhysMesh(W, 'floor', 's', new Float32Array(t)); P.bimWalkPhysBuild(W);
  const B = P.bimHpHand(W, [cap([0, 1, 0], [0, 1, 0.02])]);
  const E = P.bimHpBox(W, [-0.1, 1.03, -0.1, 0.1, 1.23, 0.1]);
  const c = P.bimHpHold(W, B[0].body, E.body);
  for (let i = 0; i < 60; i++) { P.bimHpDrive(W, B, [cap([i * 0.005, 1, 0], [i * 0.005, 1, 0.02])], 1 / 60, 1); P.bimHpStep(W, 1 / 60); }
  const held = P.bimHpWhere(W, E.id);
  assert.ok(held[0] > 0.2, 'carried with the hand: ' + held);
  assert.ok(held[1] > 1, 'held up against gravity: ' + held);
  P.bimHpLetGo(W, c, E.id);
  for (let i = 0; i < 240; i++) P.bimHpStep(W, 1 / 60);
  const rest = P.bimHpWhere(W, E.id);
  // the owner, 2026-12-25: "Drop on release". Its speed is taken away, so it falls straight down
  assert.ok(Math.abs(rest[0] - held[0]) < 1e-3 && Math.abs(rest[2] - held[2]) < 1e-3, 'it dropped where it was let go: ' + held + ' to ' + rest);
  assert.ok(Math.abs(rest[1] - 0.1) < 0.02, 'it rests on the floor: ' + rest);
  assert.ok(P.bimHpResting(W, E.id));
  P.bimHpDropBody(W, E.id); P.bimHpDropBody(W, B[0].id); P.bimWalkPhysFree(W);
});

test('the hand passes through what it holds and lets go; only the model stops it (V372)', () => {
  // a hand drawn 67 times life size (a model seen from 30 m) has capsules a metre thick: before V372 they shoved what
  // they had just let go hundreds of metres along the ground (V276's check: 167.76 m, 306.52 m with D2's filter)
  const W = P.bimWalkPhys(J), t = [];
  box(t, -5, -0.1, -5, 5, 0, 5); P.bimWalkPhysMesh(W, 'floor', 's', new Float32Array(t)); P.bimWalkPhysBuild(W);
  const E = P.bimHpBox(W, [-0.1, 0, -0.1, 0.1, 0.2, 0.1]);
  for (let i = 0; i < 30; i++) P.bimHpStep(W, 1 / 60);
  const at0 = P.bimHpWhere(W, E.id);
  const tip = (x) => [cap([x, 0.1, -0.01], [x, 0.1, 0.01], 0.03)];
  const B = P.bimHpHand(W, tip(-0.4));
  for (let i = 0; i <= 40; i++) { P.bimHpDrive(W, B, tip(-0.4 + i * 0.02), 1 / 60, 1); P.bimHpStep(W, 1 / 60); }
  const at1 = P.bimHpWhere(W, E.id);
  assert.ok(P.bimHpWhere(W, B[0].id)[0] > 0.35, 'the fingertip went through the box: ' + P.bimHpWhere(W, B[0].id));
  assert.ok(Math.abs(at1[0] - at0[0]) < 1e-3 && Math.abs(at1[2] - at0[2]) < 1e-3, 'the box was not pushed: ' + at0 + ' to ' + at1);
  assert.ok(Math.abs(at1[1] - 0.1) < 0.02 && P.bimHpResting(W, E.id), 'it still rests on the floor: ' + at1);
  P.bimHpDropBody(W, E.id); P.bimHpDropBody(W, B[0].id); P.bimWalkPhysFree(W);
});
