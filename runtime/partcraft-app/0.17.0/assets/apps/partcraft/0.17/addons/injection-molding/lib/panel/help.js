/* SPDX-License-Identifier: Apache-2.0 */
/**
 * help.js - the dynamic help panel (G2): says what the shown result is, what it measures and what to look for, from the language file.
 * helpKey(S, setup, tab) -> key base; the panel reads <base>.title / .what / .read / .watch. Field ids map to 'help.f.<phase>_<name>'.
 */
import { KNOWN_FIELDS } from '../mold/plotmath.js';
import { WIZARD, TABS } from './app.js';
/** Result ids that share the help text of another one (the lang file has one text per idea). */
export const HELP_ALIAS = { 'fill.pressureMax': 'fill_pressure', 'fill.tempAtFill': 'fill_temp', 'fill.frozen': 'cool_frozenFraction', 'fill.frozenAtFill': 'cool_frozenFraction', 'fill.stress': 'fill_shearStress', 'fill.volShrink': 'fill_volShrinkage',
  'pack.pressure': 'fill_pressure', 'pack.temp': 'fill_temp', 'pack.shrinkVol': 'pack_volShrinkage', 'cool.wallTop': 'cool_partTemp', 'cool.wallBot': 'cool_partTemp', 'cool.tEject': 'cool_timeToEject', 'warp.mag': 'warp_total',
  'crystal.alpha': 'crystal_relative', 'crystal.degree': 'crystal_relative', 'cure.alpha': 'cure_conversion', 'birefringence.flowRetardation': 'birefringence_retardation', 'birefringence.fringeOrder': 'birefringence_retardation', 'birefringence.thermalDeltaN': 'birefringence_retardation', 'birefringence.thermalRetardation': 'birefringence_retardation' };
/** The help texts the lang file has (help.f.<name>.title|what|read|watch); a result with none of its own and no alias reads help.f.generic. */
export const HELP_FIELDS = ['fill_frontTime', 'fill_pressure', 'fill_temp', 'fill_shear', 'fill_shearStress', 'fill_volShrinkage', 'pack_volShrinkage', 'cool_partTemp', 'cool_moldTemp', 'cool_timeToEject', 'cool_frozenFraction', 'warp_total', 'warp_differentialCooling',
  'warp_differentialShrinkage', 'warp_orientation', 'warp_corner', 'sink_depth', 'crystal_relative', 'fiber_a11', 'birefringence_retardation', 'cure_conversion', 'fill_weldAngle'];
export function helpKey(S, setup, tab) {
  if ((tab === 'plots' || tab === 'results') && setup.plot && S.result) {
    const k = HELP_ALIAS[String(setup.plot.field)] || String(setup.plot.field).replace('.', '_');
    return tab === 'plots' ? (HELP_FIELDS.includes(k) ? 'help.f.' + k : 'help.f.generic') : 'help.t.results';
  }
  if (tab === 'wizard') return 'help.s.' + (WIZARD.includes(setup.step) ? setup.step : 'part');
  return 'help.t.' + (TABS.includes(tab) ? tab : 'wizard');
}
/** The help block's lines: [{ cls, text }]; `vars` fills {lo} {hi} {unit} from the legend on screen. */
export function helpLines(t, base, legend) {
  const vars = legend ? { lo: +legend.lo.toPrecision(4), hi: +legend.hi.toPrecision(4), unit: legend.unit || '' } : { lo: '', hi: '', unit: '' };
  const out = [{ cls: 'title', text: t(base + '.title', vars) }, { cls: 'what', text: t(base + '.what', vars) }, { cls: 'read', text: t(base + '.read', vars) }, { cls: 'watch', text: t(base + '.watch', vars) }];
  if (legend && base.startsWith('help.f.')) out.push({ cls: 'range', text: t('help.range', vars) });
  return out;
}
