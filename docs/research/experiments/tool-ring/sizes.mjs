/* sizes.mjs -- V372 (V368 while written) research, section 2.5's table (data, not a suite): the ring's radius on screen and the spacing of its
   items along it, from the app's projection: bimHdToWorld scales the camera-frame hand by k about the view's eye and
   toScreen projects with a focal of 1.2 H, so k cancels and a length R at the webcam depth Z is R * 1.2 H / Z pixels
   (perspective); the webcam's own picture has R * 554.26 / Z (bimHdFocal(640, 60)).
     node docs/research/experiments/tool-ring/sizes.mjs > docs/research/experiments/tool-ring/sizes.txt */
const F_CAM = 320 / Math.tan(30 * Math.PI / 180), ZS = [0.3, 0.45, 0.6, 0.8];
console.log('camera focal', F_CAM.toFixed(2), 'px; screen px per camera px', [600, 800, 1080].map((H) => H + ': ' + (1.2 * H / F_CAM).toFixed(2)).join(', '));
console.log('H     R cm | Z 0.3 | Z 0.45 | Z 0.6 | Z 0.8   (radius px / spacing for 8 items / for 12 items)');
for (const H of [800, 1080]) for (const R of [0.08, 0.10, 0.12]) {
  const cells = ZS.map((Z) => { const r = R * 1.2 * H / Z; return Math.round(r) + ' / ' + Math.round(2 * Math.PI * r / 8) + ' / ' + Math.round(2 * Math.PI * r / 12); });
  console.log(String(H).padEnd(5), String(R * 100).padStart(4), '|', cells.join(' | '));
}
console.log('camera px radius for R 12 cm:', ZS.map((Z) => 'Z ' + Z + ': ' + (0.12 * F_CAM / Z).toFixed(1)).join(', '));
console.log('flat (orthographic) view, any depth, H 800: R 12 cm =', Math.round(0.12 * 1.2 * 800 / 0.45), 'px');
console.log('the 0.4 H clamp (H 800, 320 px) binds the 12 cm ring closer than Z =', (0.12 * 1.2 * 800 / 320).toFixed(2), 'm');
console.log('hand length 0.178 m on screen, H 800:', ZS.map((Z) => 'Z ' + Z + ': ' + Math.round(0.178 * 960 / Z)).join(', '), 'px');
