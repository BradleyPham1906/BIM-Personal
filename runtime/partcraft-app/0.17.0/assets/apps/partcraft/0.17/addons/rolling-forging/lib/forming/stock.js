/* SPDX-License-Identifier: Apache-2.0 */
/**
 * stock.js - volume balance, flash, bar use and mass distribution (lane B). DOM-free, own code.
 * Job values are SI (m, m3, kg); losses.scalePct is in percent of mass per heat; material.scale.pct likewise.
 *
 * Sources and how far each was confirmed (2026-12-25):
 *   Flash land t (mm), w/t from the forging mass W (kg), Neuberger-Moeckel: t = 1.13 + 0.89 sqrt W - 0.017 W, w/t = 3 + 1.2 exp(-1.09 W).
 *     t CONFIRMED (Marinkovic, Jankovic, FME Transactions 45 (2017) 590, eq. 1a, there under the name H. Wolf); PARTIAL for w/t: that paper
 *     prints 1.25 where the handbook value used here (Altan et al. 2005, ch. 14) is 1.2.
 *   Vieregge: t = 0.017 D + 1/sqrt(D + 5), w/t = 30 / cbrt(D (1 + 2 D^2 / (h (2 r + D)))), mm: CONFIRMED (same paper, eq. 3a, 3b).
 *   Brukhanov-Rebelskii: t = 0.015 sqrt(Ap): PARTIAL (no printed page found). It gives no width: the Neuberger w/t is used.
 *   Gutter area (default 4 t w) is our own assumption, PARTIAL; losses.flash.gutterArea (m2) replaces it.
 *   Upset slenderness 2.5 warn, 3.0 error (ASM Handbook 14A). Stock length and bar use are arithmetic.
 */
import { makeShape, section, warning } from './rolling.js';

export const SIZES_METRIC = [6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 30, 32, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 100, 110, 120, 130, 140, 150, 160, 180, 200, 220, 250, 280, 300, 350, 400].map((v) => v / 1000);
export const SIZES_INCH = [0.25, 0.3125, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.125, 1.25, 1.375, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 9, 10, 12, 14, 16].map((v) => v * 0.0254);

export function flashLand(rule, { W = 0, D = 0, h = 0, r = 0, Ap = 0 } = {}) {
  const neu = () => ({ t: Math.max(0.5, 1.13 + 0.89 * Math.sqrt(W) - 0.017 * W), ratio: 3 + 1.2 * Math.exp(-1.09 * W) });
  let t, ratio;
  if (rule === 'neuberger') ({ t, ratio } = neu());
  else if (rule === 'vieregge') {
    const d = D * 1000, H = h * 1000, rr = r * 1000;
    t = 0.017 * d + 1 / Math.sqrt(d + 5);
    ratio = 30 / Math.cbrt(d * (1 + 2 * d * d / (H * (2 * rr + d))));
  } else if (rule === 'brukhanov') { t = 0.015 * Math.sqrt(Ap * 1e6); ratio = neu().ratio; }
  else throw new Error('stock: unknown flash rule ' + rule);
  return { t: t / 1000, w: t * ratio / 1000 };
}

/** Smallest size of `list` (numbers in m, or [a,b]) whose section holds `area`; null if none. */
export function pickSize(form, area, list) {
  const sizes = [];
  for (const s of list) {
    if (Array.isArray(s)) sizes.push(s);
    else if (form !== 'rect') sizes.push([s, s]);
    else for (const b of list) if (!Array.isArray(b) && b <= s && s <= 2 * b) sizes.push([s, b]);
  }
  const kind = form === 'round' ? 'round' : 'square';
  let best = null, bestA = Infinity;
  for (const [a, b] of sizes) {
    const A = section(kind, a, b).area;
    if (A >= area * (1 - 1e-9) && (A < bestA * (1 - 1e-9) || (A <= bestA * (1 + 1e-9) && best && a - b < best[0] - best[1]))) { best = [a, b]; bestA = A; }
  }
  return best;
}

export function barUse(L, kerf, endLoss, barLength) {
  const pieces = L > 0 ? Math.max(0, Math.floor((barLength - endLoss + kerf) / (L + kerf) + 1e-9)) : 0;
  let remnant = pieces ? barLength - endLoss - pieces * L - (pieces - 1) * kerf : barLength - endLoss;
  if (Math.abs(remnant) < 1e-9 * Math.max(1, barLength)) remnant = 0;
  return { pieces, remnant: Math.max(0, remnant) };
}

const upsets = (job) => job.route.kind === 'upset' || job.route.preform === 'upset' || (job.route.kind === 'closed-die' && job.route.preform === 'none');
const fromArea = (job) => ['cogging', 'reducer-roll'].includes(job.route.preform) || job.route.kind === 'open-die' || job.route.kind === 'roll-only';

/** Part, allowance and flash volumes with the flash land; shared by the balance and the mass distribution. */
function volumes(job) {
  const g = job.geom, rho = job.material.rho[0][1];
  const closed = job.route.kind === 'closed-die';
  const Vpart = g.volume;
  const machining = job.part?.machining ?? job.losses?.machining ?? 0;
  const surface = g.surface ?? 2 * g.projArea + g.perimeter * Vpart / g.projArea;
  const Vallow = surface * machining;
  let flash = { t: 0, w: 0, volume: 0, rule: 'none', gutterArea: 0, fill: 0 };
  if (closed) {
    const f = job.losses.flash || {}, rule = f.rule || 'neuberger';
    const W = rho * (Vpart + Vallow), D = Math.sqrt(4 * g.projArea / Math.PI), h = g.maxSection.height;
    const land = rule === 'manual' ? { t: f.t, w: f.w } : flashLand(rule, { W, D, h, r: D / 4, Ap: g.projArea });
    const gutterArea = f.gutterArea ?? 4 * land.t * land.w, fill = f.gutter ?? 0.5;
    flash = { t: land.t, w: land.w, volume: g.perimeter * (land.t * land.w + fill * gutterArea), rule, gutterArea, fill };
  }
  return { rho, Vpart, Vallow, flash, slug: job.stock.slug || 0 };
}

/** volumeBalance(job, { heats }) -> Result.stock, plus target (section the mill must deliver) and warnings. */
export function volumeBalance(job, opts = {}) {
  const st = job.stock, g = job.geom, warnings = [];
  const { rho, Vpart, Vallow, flash, slug } = volumes(job);
  const heats = Math.max(1, opts.heats ?? 1 + (job.heat?.reheats?.length || 0));
  const scale = job.losses.scalePct ?? job.material.scale?.pct?.[job.heat?.furnace?.kind || 'gas'] ?? 0;
  const keep = Math.pow(1 - scale / 100, heats);
  const net = Vpart + Vallow + flash.volume + slug;

  const form = st.form || 'round';
  const list = st.sizes === 'inch' ? SIZES_INCH : st.sizes === 'custom' ? (st.custom || []) : SIZES_METRIC;
  const slender = st.slender || 2.5;
  let size = st.size ? [st.size[0], st.size[1] ?? st.size[0]] : null;
  if (!size) {
    let need;
    if (fromArea(job)) {
      const md = distribution(job, { Vpart, Vallow, flash });
      need = Math.max(...md.Ae);
    } else {
      const d = Math.cbrt(4 * (net / keep) / (Math.PI * slender));
      need = section(form === 'round' ? 'round' : 'square', d, d).area;
    }
    size = pickSize(form, need, list);
    if (!size) {
      warnings.push(warning('no_size', 'error', 'No size in the list is large enough: add one or choose the size yourself.', { area: need }));
      const a = form === 'round' ? Math.sqrt(4 * need / Math.PI) : Math.sqrt(need);
      size = [a, a];
    }
  }
  const [a, b] = size;
  const A = section(form === 'round' ? 'round' : form, a, b).area;
  const tong = (st.tong || 0) * A;
  const vStock = (net + tong) / keep;

  // the bar that is cut: the mill's starting section when rolling is on
  const from = job.rolling?.on && job.rolling.from?.size ? job.rolling.from : null;
  const cutForm = from ? from.form : form;
  const [ca, cb] = from ? [from.size[0], from.size[1] ?? from.size[0]] : size;
  const billet = makeShape(cutForm, ca, cutForm === 'round' || cutForm === 'square' ? ca : cb, vStock);
  if (from && billet.area < A * (1 - 1e-6)) warnings.push(warning('no_size', 'error', 'The starting bar is smaller than the section the forging needs.', { have: billet.area, need: A }));
  const cutLength = billet.length;
  const kerf = st.cut === 'shear' ? 0 : st.kerf || 0;
  const bar = barUse(cutLength, kerf, st.endLoss || 0, st.barLength);
  bar.yield = Vpart / (vStock + kerf * billet.area);
  const slenderness = upsets(job) ? vStock / A / Math.min(a, b) : cutLength / Math.min(billet.a, billet.b);
  if (upsets(job) && slenderness > 3 + 1e-9) warnings.push(warning('slender', 'error', 'The billet is too slender to upset: it will buckle.', { ratio: slenderness, limit: 3 }));
  else if (upsets(job) && slenderness > slender + 1e-9) warnings.push(warning('slender', 'warn', 'The billet is close to buckling in the upset.', { ratio: slenderness, limit: slender }));

  const rows = [
    { id: 'part', volume: Vpart, rule: 'mesh', note: '' },
    { id: 'allowance', volume: Vallow, rule: 'surface x allowance', note: '' },
    { id: 'flash', volume: flash.volume, rule: flash.rule, note: '' },
    { id: 'slug', volume: slug, rule: 'entered', note: '' },
    { id: 'tong', volume: tong, rule: 'tong length x section', note: '' },
    { id: 'scale', volume: vStock - net - tong, rule: scale + ' % x ' + heats + ' heats', note: '' },
  ];
  return { rows, vStock, billet, target: makeShape(form, a, form === 'rect' ? b : a, vStock), mass: vStock * rho, cutLength,
    flash: { t: flash.t, w: flash.w, volume: flash.volume, rule: flash.rule }, bar, slender: slenderness, warnings };
}

/** Area with flash along the axis; its integral is part + allowance + flash (the end flash goes to the end stations). */
function distribution(job, v) {
  const g = job.geom, k = g.x.length, dx = g.length / k;
  const f = v.flash, wEff = f.t > 0 ? f.w + f.fill * f.gutterArea / f.t : 0;
  const Ae = Array.from(g.area, (A) => (A > 0 ? A * (1 + v.Vallow / v.Vpart) + 2 * f.t * wEff : 0));
  const want = v.Vpart + v.Vallow + f.volume;
  const sum = () => Ae.reduce((s, A) => s + A * dx, 0);
  const rest = want - sum();
  if (f.volume > 0 && rest > 0) { Ae[0] += rest / 2 / dx; Ae[k - 1] += rest / 2 / dx; }
  const factor = want / sum();                                     // takes out the slicing error
  return { Ae: Ae.map((A) => A * factor), dx };
}

/** Best split of the stations into n runs of constant diameter (least squares on d); each run keeps its volume. */
function steps(Ae, dx, n) {
  const k = Ae.length, d = Ae.map((A) => Math.sqrt(4 * A / Math.PI));
  const s1 = new Float64Array(k + 1), s2 = new Float64Array(k + 1), sA = new Float64Array(k + 1);
  for (let i = 0; i < k; i++) { s1[i + 1] = s1[i] + d[i]; s2[i + 1] = s2[i] + d[i] * d[i]; sA[i + 1] = sA[i] + Ae[i]; }
  const err = (i, j) => s2[j] - s2[i] - (s1[j] - s1[i]) ** 2 / (j - i);
  let prev = Array.from({ length: k + 1 }, (_, j) => (j ? err(0, j) : 0));
  const back = [];
  for (let m = 2; m <= n; m++) {
    const cur = new Array(k + 1).fill(Infinity), from = new Array(k + 1).fill(0);
    for (let j = m; j <= k; j++) for (let i = m - 1; i < j; i++) { const c = prev[i] + err(i, j); if (c < cur[j]) { cur[j] = c; from[j] = i; } }
    prev = cur; back.push(from);
  }
  const cuts = [k];
  for (let m = back.length - 1; m >= 0; m--) cuts.unshift(back[m][cuts[0]]);
  cuts.unshift(0);
  return cuts.slice(1).map((j, q) => { const i = cuts[q]; return { x0: i * dx, x1: j * dx, d: Math.sqrt(4 * (sA[j] - sA[i]) / (j - i) / Math.PI) }; });
}

/** massDistribution(job, stock) -> Result.massdist */
export function massDistribution(job, stock) {
  const v = volumes(job);
  if (stock?.flash && v.flash.rule !== 'none') Object.assign(v.flash, { t: stock.flash.t, w: stock.flash.w, volume: stock.flash.volume });
  const { Ae, dx } = distribution(job, v);
  const x = Array.from(job.geom.x), de = Ae.map((A) => Math.sqrt(4 * A / Math.PI));
  const n = Math.min(x.length, Math.max(2, Math.min(8, Math.round(job.reducer?.sections || 4))));
  return { x, de, ideal: x.map((xi, i) => ({ x: xi, d: de[i] })), stepped: steps(Ae, dx, n) };
}
