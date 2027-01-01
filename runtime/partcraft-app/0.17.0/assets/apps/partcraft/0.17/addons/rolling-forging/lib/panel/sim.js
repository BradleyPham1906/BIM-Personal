/* SPDX-License-Identifier: Apache-2.0 */
/** sim.js - Simulation: which model made the numbers (T1 slab or T2 finite element), the finite element pictures, XY curves, the comparison and the animation. */
import { curveSvg, meshSvg } from '../forming/report.js';
import { femInput } from '../forming/study.js';
import { round, progressBar } from './wizard.js';

export const FIELDS = ['strain', 'rate', 'temp', 'pressure'];
export function curves(t, res) {
  const out = [], tl = res.timeline;
  const sim = res.sim;
  if (sim && sim.curve && sim.curve.force.length > 1) out.push(['fem', { x: sim.curve.stroke.map((v) => v * 1e3), y: sim.curve.force.map((v) => v * 1e-3) }, t('curve.force_stroke'), 'mm', 'kN']);
  if (res.thermal) out.push(['temperature', { x: res.thermal.t, y: res.thermal.Tmean.map((v) => v - 273.15) }, t('curve.temperature'), 's', 'C'], ['surface', { x: res.thermal.t, y: res.thermal.Tsurf.map((v) => v - 273.15) }, t('curve.surface'), 's', 'C']);
  const shaped = tl.filter((s) => s.shape);
  out.push(['section', { x: shaped.map((_, i) => i + 1), y: shaped.map((s) => s.shape.area * 1e6) }, t('curve.section'), t('curve.step'), 'mm2']);
  const passes = tl.filter((s) => s.kind === 'pass'), hits = tl.filter((s) => s.kind === 'hit');
  if (passes.length > 1) out.push(['power', { x: passes.map((_, i) => i + 1), y: passes.map((s) => s.power * 1e-3) }, t('curve.power'), t('curve.pass'), 'kW']);
  if (hits.length > 1) out.push(['hits', { x: hits.map((_, i) => i + 1), y: hits.map((s) => s.force * 1e-3) }, t('curve.hit_force'), t('curve.hit'), 'kN']);
  return out;
}

export function view(c) {
  const { app, S, t, ui, s } = c, { el, btn, sel, num, row, grid } = ui, kids = [];
  if (!S.result) return [el('p', { textContent: t('results.none') }), el('div', { class: 'rf-row' }, btn(t('run.plan'), 'run', () => app.oneClick(), { primary: true, disabled: S.busy || S.readOnly }))];
  const res = S.result, hits = res.forging.hits, sim = res.sim;
  kids.push(el('p', { data: { rfBadge: sim ? 't2' : 't1' }, textContent: sim ? t('sim.badge_t2') : t('sim.badge_t1') }));
  const usable = hits.map((h, k) => [k, h]).filter(([, h]) => h.op === 'upset' || h.op === 'cog');
  if (usable.length) {
    kids.push(grid(row(t('sim.step'), sel(usable.slice(0, 400).map(([k, h]) => [String(k), t('sim.hit', { n: k + 1, op: t('op.' + h.op), gap: round(h.gap * 1e3, 1) })]), String(S.simHit ?? usable[0][0]), (v) => { S.simHit = Number(v); S.onRender?.(); }, { 'data-rf-simhit': '' })),
      row(t('plot.field'), sel(FIELDS.map((f) => [f, t('field.' + f)]), s.plot.field, (v) => app.set('plot.field', v))),
      row(t('plot.scheme'), sel(['heat', 'gray'].map((x) => [x, t('scheme.' + x)]), s.plot.scheme === 'gray' ? 'gray' : 'heat', (v) => app.set('plot.scheme', v))),
      row(t('plot.lo'), num(s.plot.lo, (v) => app.set('plot.lo', v), { placeholder: t('auto') })), row(t('plot.hi'), num(s.plot.hi, (v) => app.set('plot.hi', v), { placeholder: t('auto') })), row(t('plot.bands'), num(s.plot.bands, (v) => v >= 2 && app.set('plot.bands', Math.round(v)), { min: 2, max: 8 }))));
    const k = S.simHit ?? usable[0][0];
    kids.push(el('div', { class: 'rf-row' }, btn(t('sim.run'), 'run-sim', () => app.runSim(k), { primary: true, disabled: S.busy || S.readOnly || !femInput(S.job, res, k) }), btn(t('act.cancel'), 'cancel', () => app.cancel(), { disabled: !S.busy })));
    kids.push(...progressBar(c));
  } else kids.push(el('p', { textContent: t('sim.none') }));
  if (sim) {
    if (sim.stopped) kids.push(el('p', { role: 'alert', data: { rfStopped: sim.stopped }, textContent: app.simStoppedText(sim) }));
    if (sim.deep) kids.push(el('p', { textContent: t('sim.upper') }));
    const field = FIELDS.includes(s.plot.field) ? s.plot.field : 'strain', pic = meshSvg(sim, field, { bands: s.plot.bands, lo: s.plot.lo, hi: s.plot.hi, scheme: s.plot.scheme === 'gray' ? 'gray' : 'heat' });
    if (pic) {
      const scale = field === 'temp' ? [pic.lo - 273.15, pic.hi - 273.15] : field === 'pressure' ? [pic.lo * 1e-6, pic.hi * 1e-6] : [pic.lo, pic.hi];
      kids.push(el('p', { textContent: t('field.' + field) + ': ' + round(scale[0], 2) + ' - ' + round(scale[1], 2) }), el('div', { class: 'rf-legend' }, ...pic.colors.map((col) => el('span', { class: 'rf-sw', style: 'background:' + col }))), el('div', { data: { rfMesh: field }, html: pic.svg }), el('p', { class: 'rf-note', textContent: t('sim.quarter') }));
    }
    if (sim.t2Force) kids.push(el('p', { data: { rfCompare: '1' }, textContent: t('sim.compare', { t1: round(sim.t1Force * 1e-3, 0), t2: round(sim.t2Force * 1e-3, 0) }) + ' ' + t('sim.schedule_force', { v: round(sim.hitForce * 1e-3, 0) }) }));
  }
  const all = curves(t, res), cur = all.find((x) => x[0] === S.plotCurve) || all[0];
  if (cur) kids.push(el('h4', { textContent: t('curve.title') }), grid(row(t('curve.pick'), sel(all.map((x) => [x[0], x[2]]), cur[0], (v) => { S.plotCurve = v; S.onRender?.(); }))), el('div', { html: curveSvg(cur[1], { title: cur[2], xLabel: cur[3], yLabel: cur[4] }) }));
  // animation
  const a = S.anim;
  kids.push(el('h4', { textContent: t('anim.title') }), el('div', { class: 'rf-row' }, btn(t('anim.show'), 'anim-start', () => app.startAnim({ play: false }), { disabled: S.busy }),
    a ? btn(a.playing ? t('anim.pause') : t('anim.play'), 'anim-play', () => (a.playing ? app.stopAnim() : app.playAnim())) : null, a ? btn(t('anim.prev'), 'anim-prev', () => app.animStep(a.i - 1)) : null, a ? btn(t('anim.next'), 'anim-next', () => app.animStep(a.i + 1)) : null, a ? btn(t('anim.clear'), 'anim-clear', () => app.clearAnim()) : null));
  if (a) {
    const slider = el('input', { type: 'range', min: 0, max: a.n - 1, value: String(a.i), 'aria-label': t('anim.slider'), data: { rfSlider: '1' } });
    slider.addEventListener('input', () => { app.stopAnim(); app.animStep(Number(slider.value)); });
    kids.push(slider, el('p', { class: 'rf-note', textContent: t('anim.frame', { i: a.i + 1, n: a.n }) }), grid(row(t('anim.speed'), num(s.plot.speed, (v) => v > 0 && app.set('plot.speed', v), { min: 0.1, max: 20 }))));
  }
  return kids;
}
