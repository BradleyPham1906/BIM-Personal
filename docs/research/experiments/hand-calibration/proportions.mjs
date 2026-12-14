/* proportions.mjs -- V362 E4 (data, not a suite): can the user's bone proportions be learned from MediaPipe's world
   points? From render_mp.html's raw answer: each frame's 20 bone lengths over their sum. The rendered hand's joints
   are not where MediaPipe puts its points (the generic hand's tip joints sit short of the visible tip: a first run
   against them gave 130 to 160 percent on the distal bones, a difference of definition), so the measure is the
   spread: each bone's coefficient of variation over the sweep (the hand turned 0 to 180 degrees and back), and how
   far the median of the first n frames is from the median of all (a calibration of n frames).
   node docs/research/experiments/hand-calibration/proportions.mjs <e3-raw.json> */
import fs from 'node:fs';
const R = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const B = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[0,9],[9,10],[10,11],[11,12],[0,13],[13,14],[14,15],[15,16],[0,17],[17,18],[18,19],[19,20]];
const d = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
const ratios = P => { const L = B.map(([a, b]) => d(P[a], P[b])), s = L.reduce((x, y) => x + y, 0); return L.map(x => x / s); };
const frames = R.sweep.filter(f => f.mp.length).map(f => ratios(f.mp[0].wld));
const NAMES = ['thumb CMC','thumb MCP','thumb IP','thumb tip','wrist-index','index 1','index 2','index 3','wrist-middle','middle 1','middle 2','middle 3','wrist-ring','ring 1','ring 2','ring 3','wrist-pinky','pinky 1','pinky 2','pinky 3'];
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const cv = B.map((_, i) => { const v = frames.map(r => r[i]), m = v.reduce((x, y) => x + y, 0) / v.length;
  return +(Math.sqrt(v.reduce((x, y) => x + (y - m) * (y - m), 0) / v.length) / m * 100).toFixed(1); });
const all = B.map((_, i) => med(frames.map(r => r[i])));
const out = { frames: frames.length, cv_pct: Object.fromEntries(NAMES.map((n, i) => [n, cv[i]])), calibration: [] };
for (const n of [5, 10, 20, 30]) {
  const e = B.map((_, i) => Math.abs(med(frames.slice(0, n).map(r => r[i])) - all[i]) / all[i] * 100);
  out.calibration.push({ frames: n, turnCoveredDeg: Math.min(180, (n - 1) * 6), meanBoneVsAll_pct: +(e.reduce((x, y) => x + y, 0) / e.length).toFixed(1),
    worstBoneVsAll_pct: +Math.max(...e).toFixed(1), worst: NAMES[e.indexOf(Math.max(...e))] });
}
console.log(JSON.stringify(out, null, 1));
