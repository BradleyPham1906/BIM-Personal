// V370 (V368 while written) E4: the palm flag's sign, from first principles (2026-12-24).
// Rerun: node docs/research/experiments/tool-ring/e4_palm_sign.mjs > docs/research/experiments/tool-ring/e4-results.txt
// The user's right hand is built from anatomy, not rendered, in the app's camera frame [the user's right, up, depth
// from the camera], which is right-handed (right x up points from the camera toward the user), and passed through the
// engine's own bimHdFrom21 and bimHdPalmFacing with the eye where hand-track.js puts it (BIM_HT_EYE). MediaPipe Tasks
// labels the user's right hand 'left' in the app's mirrored picture (V362, research-hand-calibration.md H7), and
// hand-track.js:171 passes that label; bimHfUser (hand-fit.js:182) gives the user's own hand, 'right'.
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const X = await loadEngine();
const rel = [[0,0,0],[0.02,0.02,0.005],[0.04,0.04,0.008],[0.055,0.06,0.01],[0.065,0.075,0.012],
  [0.03,0.09,0],[0.032,0.125,0.004],[0.033,0.148,0.008],[0.034,0.165,0.012],
  [0.01,0.095,0],[0.01,0.135,0.004],[0.01,0.16,0.008],[0.01,0.18,0.012],
  [-0.01,0.09,0],[-0.011,0.127,0.004],[-0.012,0.15,0.008],[-0.012,0.167,0.012],
  [-0.03,0.08,0],[-0.033,0.108,0.004],[-0.035,0.125,0.008],[-0.036,0.14,0.012]];
const at = (p, flip) => [0.05 + (flip ? -p[0] : p[0]), p[1], 0.45 + (flip ? -p[2] : p[2])];
const eye = [0, 0, 0.6];   // BIM_HT_EYE
for (const [name, flip] of [['palm to the user', false], ['palm to the camera (turned 180 about up)', true]]) {
  const J = X.bimHdFrom21(rel.map((p) => at(p, flip)));
  console.log(name.padEnd(42), "as called ('left', MediaPipe's label):", X.bimHdPalmFacing(J, 'left', eye),
    "  with the user's hand ('right'):", X.bimHdPalmFacing(J, 'right', eye));
}
