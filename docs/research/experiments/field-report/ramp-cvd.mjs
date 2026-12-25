// V363 research experiment (data, never a suite): how BimCraft 0.13's two result colour ramps read for a viewer with
// full deuteranopia. Lightness L* (CIELAB, D65) along each ramp, and the colour difference dE*ab (CIE76) between the
// stops a site reader must tell apart, for normal vision and simulated deuteranopia (Machado, Oliveira and Fernandes
// 2009, severity 100, the matrix as colorspacious/cvd.py gives it, applied to linear sRGB).
// Run: node docs/research/experiments/field-report/ramp-cvd.mjs
const base = new URL('../../../../runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/frame/', import.meta.url);
const { RAMP } = await import(new URL('frame-draw.js', base));
const { utilRamp } = await import(new URL('frame-design.js', base));
const D100 = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]];
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => { c = Math.max(0, Math.min(1, c)); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
function lab(rgb) {
  const [r, g, b] = rgb.map(lin);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
function deut(rgb) { const l = rgb.map(lin); return D100.map((row) => gam(row[0] * l[0] + row[1] * l[1] + row[2] * l[2])); }
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const r1 = (x) => Math.round(x * 10) / 10;
console.log('RAMP (diagrams), t: L* normal / L* deuteranopia');
for (const t of [0, 0.25, 0.5, 0.75, 1]) console.log(' ', t, r1(lab(RAMP(t))[0]), r1(lab(deut(RAMP(t)))[0]));
console.log('utilRamp (utilisation), u: L* normal / L* deuteranopia');
for (const u of [0, 0.5, 0.85, 0.95, 1.0, 1.05, 1.5]) console.log(' ', u, r1(lab(utilRamp(u))[0]), r1(lab(deut(utilRamp(u)))[0]));
console.log('dE*ab between stops: normal / deuteranopia');
for (const [a, b] of [[0.5, 0.85], [0.85, 1.0], [1.0, 1.05], [0.95, 1.05], [0.5, 1.05], [0, 1.05]]) {
  const A = utilRamp(a), B = utilRamp(b);
  console.log(`  util ${a} vs ${b}:`, r1(dE(A, B)), '/', r1(dE(deut(A), deut(B))));
}
for (const [a, b] of [[0, 1], [0.33, 0.67], [0.67, 1]]) console.log(`  RAMP ${a} vs ${b}:`, r1(dE(RAMP(a), RAMP(b))), '/', r1(dE(deut(RAMP(a)), deut(RAMP(b)))));
