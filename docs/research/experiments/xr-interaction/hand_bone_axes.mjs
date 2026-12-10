// V276 WO-10 (2026-12-10): which local axis of each bone of the generic hand (webxr-input-profiles assets 1.0.20)
// points along the bone toward its child, and which points out of the back of the hand, in the bind pose.
// node docs/research/experiments/xr-interaction/hand_bone_axes.mjs   (needs tools/three's node_modules)
import fs from 'node:fs';
import * as T from '../../../../tools/three/node_modules/three/build/three.module.js';
for (const side of ['left', 'right']) {
  const b = fs.readFileSync('runtime/webxr-hands/1.0.20/' + side + '.glb');
  const len = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + len).toString('utf8'));
  const N = J.nodes, world = new Array(N.length), parent = new Array(N.length).fill(-1);
  N.forEach((n, i) => (n.children || []).forEach((c) => { parent[c] = i; }));
  const local = (n) => new T.Matrix4().compose(new T.Vector3(...(n.translation || [0, 0, 0])), new T.Quaternion(...(n.rotation || [0, 0, 0, 1])), new T.Vector3(...(n.scale || [1, 1, 1])));
  const W = (i) => world[i] || (world[i] = parent[i] < 0 ? local(N[i]) : W(parent[i]).clone().multiply(local(N[i])));
  const idx = (name) => N.findIndex((n) => n.name === name);
  const pos = (i) => new T.Vector3().setFromMatrixPosition(W(i));
  const axes = (i) => { const m = W(i), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(); m.extractBasis(x, y, z); return { x: x.normalize(), y: y.normalize(), z: z.normalize() }; };
  // the back of the hand: (index knuckle - wrist) x (pinky knuckle - wrist), reversed for the left
  const w = pos(idx('wrist')), ik = pos(idx('index-finger-phalanx-proximal')), pk = pos(idx('pinky-finger-phalanx-proximal'));
  const n = new T.Vector3().crossVectors(ik.clone().sub(w), pk.clone().sub(w)).normalize();
  const palm = side === 'left' ? n.clone().negate() : n;   // out of the palm, as bimHdPalmFacing's normal
  for (const [a, c] of [['index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate'], ['middle-finger-metacarpal', 'middle-finger-phalanx-proximal'], ['thumb-phalanx-proximal', 'thumb-phalanx-distal']]) {
    const i = idx(a), dir = pos(idx(c)).sub(pos(i)).normalize(), A = axes(i);
    console.log(side, a, 'along: x', A.x.dot(dir).toFixed(2), 'y', A.y.dot(dir).toFixed(2), 'z', A.z.dot(dir).toFixed(2),
      '| out of palm: x', A.x.dot(palm).toFixed(2), 'y', A.y.dot(palm).toFixed(2), 'z', A.z.dot(palm).toFixed(2));
  }
}
