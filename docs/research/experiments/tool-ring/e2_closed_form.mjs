/* e2_closed_form.mjs -- V372 (V368 while written) research, E2's check (data, not a suite): the closed form of section 2.3 against the
   Monte Carlo's 'dir' crossing errors in e2-results.json.
     node docs/research/experiments/tool-ring/e2_closed_form.mjs [e2-results.json] > e2-closedform.txt
   P_wrong(N) = 2 [1 - Phi((180 / N) / sigma_theta)], sigma_theta^2 = sigma_human^2 + (off / R)^2 + (jit / r0)^2
   + (centre / r0)^2: the per-trial offset grows with the move (off * s at radius R * s), so its angle is off / R
   whatever the radius; the white jitter is read at r0 = R / 2; the frozen centre keeps the calm filter's residual,
   jit * sqrt(alpha / (2 - alpha)) at 0.5 Hz and 30 frames a second (0.223). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const res = JSON.parse(fs.readFileSync(process.argv[2] || path.join(HERE, 'e2-results.json'), 'utf8'));
const R = res.R_px, r0 = R / 2, R2D = 180 / Math.PI;
/* the standard normal's cumulative distribution (Abramowitz and Stegun 7.1.26 through erf, error under 1.5e-7) */
function Phi(z) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}
const fcAlpha = (fc) => 1 / (1 + 1 / (2 * Math.PI * fc) / (1 / 30)), a05 = fcAlpha(0.5), calmLeft = Math.sqrt(a05 / (2 - a05));
let worst = 0;
console.log('N  track  human  sigma_theta  closed%  E2cross%  diff');
for (const N of [6, 8, 10, 12]) for (const tr of Object.keys(res.track)) for (const hu of Object.keys(res.human)) {
  const T = res.track[tr], H = res.human[hu];
  const st = Math.sqrt(H.dir ** 2 + (T.off / R * R2D) ** 2 + (T.jit / r0 * R2D) ** 2 + (T.jit * calmLeft / r0 * R2D) ** 2);
  const closed = 2 * (1 - Phi((180 / N) / st));
  const mc = res.dir.find((d) => d.N === N && d.track === tr && d.human === hu && d.hystDeg === 0).errCross;
  const diff = (mc - closed) * 100; if (Math.abs(diff) > Math.abs(worst)) worst = diff;
  console.log(`${String(N).padStart(2)} ${tr.padEnd(6)} ${hu.padEnd(5)} ${st.toFixed(2).padStart(6)} ${(closed * 100).toFixed(2).padStart(7)} ${(mc * 100).toFixed(2).padStart(7)} ${diff.toFixed(2).padStart(6)}`);
}
console.log('largest difference, points:', worst.toFixed(2), '| calm filter residual factor', calmLeft.toFixed(3));
