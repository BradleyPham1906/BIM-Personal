/* SPDX-License-Identifier: Apache-2.0 */
/** plots.js - result plots (O1): field, color scale, range, bands, deformation scale, contour in the 3D view, fill animation, probe, XY curves, and the help block (G2). view(c) -> nodes. */
import { SCHEMES, curveSvg } from '../mold/plotmath.js';
import { helpKey, helpLines } from './help.js';

export function helpBlock(c) {
  const { S, t, ui, s } = c;
  const lines = helpLines(t, helpKey(S, s, S.tab), S.legend);
  return ui.el('div', { class: 'im-help', data: { imHelp: '1' } }, ...lines.map((l) => ui.el(l.cls === 'title' ? 'strong' : 'p', { class: 'im-help-' + l.cls, textContent: l.text })));
}
export function view(c) {
  const { app, S, t, ui, s } = c, { el, btn, num, sel, row, grid } = ui, kids = [];
  if (!S.result || !S.shell) { kids.push(el('p', { textContent: t('plot.run_first') })); kids.push(helpBlock(c)); return kids; }
  const fields = app.fields(), p = s.plot;
  if (!fields.length) { kids.push(el('p', { textContent: t('plot.no_fields') })); kids.push(helpBlock(c)); return kids; }
  const cur = fields.find((f) => f.id === p.field) ? p.field : fields[0].id;
  kids.push(grid(row(t('plot.field'), sel(fields.map((f) => [f.id, t('fld.' + f.id) === 'fld.' + f.id ? f.id : t('fld.' + f.id)]), cur, (v) => app.setPlot({ field: v }), { 'data-im-field': '' })),
    row(t('plot.scheme'), sel(Object.keys(SCHEMES).map((k) => [k, t('scheme.' + k)]), p.scheme, (v) => app.setPlot({ scheme: v }))), row(t('plot.bands'), num(p.bands, (v) => v >= 2 && app.setPlot({ bands: Math.round(v) }), { min: 2, max: 32 })),
    row(t('plot.lo'), num(p.lo, (v) => app.setPlot({ lo: v }), { placeholder: t('plot.auto') })), row(t('plot.hi'), num(p.hi, (v) => app.setPlot({ hi: v }), { placeholder: t('plot.auto') })),
    row(t('plot.scale'), num(p.scale, (v) => app.setPlot({ scale: v }), { min: 0, placeholder: t('plot.auto') })), row(t('plot.place'), sel([['on', t('plot.on')], ['beside', t('plot.beside')]], p.beside ? 'beside' : 'on', (v) => app.setPlot({ beside: v === 'beside' })))));
  kids.push(el('div', { class: 'im-row' }, btn(t('plot.show'), 'show', () => { app.setPlot({ field: cur }); app.showPlot(); }, { primary: true }), btn(t('plot.clear'), 'clear', () => app.clearPlot())));
  if (S.legend) {
    kids.push(el('div', { class: 'im-legend', data: { imLegend: '1' } }, ...S.legend.legend.map((b) => el('span', { class: 'im-sw', title: +b.lo.toPrecision(3) + ' to ' + +b.hi.toPrecision(3) + ' ' + S.legend.unit, style: 'background:' + b.color }))));
    kids.push(el('p', { textContent: t('plot.range', { name: (t('fld.' + S.legend.id) === 'fld.' + S.legend.id ? S.legend.id : t('fld.' + S.legend.id)), lo: +S.legend.lo.toPrecision(4), hi: +S.legend.hi.toPrecision(4), unit: S.legend.unit }) }));
  }
  // fill animation
  const hasFill = fields.some((f) => f.id === 'fill.frontTime');
  if (hasFill) {
    const a = S.anim;
    kids.push(el('h4', { textContent: t('anim.title') }));
    kids.push(el('div', { class: 'im-row' }, btn(t('anim.start'), 'anim-start', () => app.startAnim()),
      a ? btn(t('anim.prev'), 'anim-prev', () => app.animStep(a.i - 1)) : null, a ? btn(t('anim.next'), 'anim-next', () => app.animStep(a.i + 1)) : null, a && a.playing ? btn(t('anim.stop'), 'anim-stop', () => app.stopAnim()) : null));
    if (a) kids.push(el('p', { class: 'im-note', data: { imFrame: String(a.i + 1) }, textContent: t('anim.frame', { i: a.i + 1, n: a.n, time: +a.a.times[a.i].toPrecision(3), unit: a.a.unit }) }));
  }
  // probe
  kids.push(el('h4', { textContent: t('probe.title') }));
  const pr = [0, 0, 0];
  kids.push(el('div', { class: 'im-row' }, ...['X', 'Y', 'Z'].map((a, i) => num(S.probePt ? S.probePt[i] : null, (v) => { S.probePt = S.probePt || [0, 0, 0]; S.probePt[i] = v || 0; }, { placeholder: a + ' mm', style: 'width:5rem' })), btn(t('probe.read'), 'probe', () => app.probe(S.probePt || pr))));
  if (S.probeOut) kids.push(el('p', { data: { imProbe: '1' }, textContent: t('probe.result', { v: +S.probeOut.value.toPrecision(4), unit: S.probeOut.unit, d: +S.probeOut.distance.toPrecision(3) }) }));
  // curves
  const curves = app.curves();
  if (curves.length) kids.push(el('h4', { textContent: t('curve.title') }), ...curves.map((cv) => el('figure', {}, el('div', { html: curveSvg(cv) }), el('figcaption', { class: 'im-note', textContent: cv.id }))));
  kids.push(helpBlock(c));
  return kids;
}
