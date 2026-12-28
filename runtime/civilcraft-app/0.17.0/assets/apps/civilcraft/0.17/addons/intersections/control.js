/* SPDX-License-Identifier: Apache-2.0 */
/** control.js — a definition to the drawing and back. DOM-free. builder / draw (new), rebuild (the same objects), absorb (changes by hand into the definition). */
import { build as atGrade, resolve as meet, clone } from './engine.js';
import { typeOf } from './registry.js';
import { startSet } from './packs.js';
export const packOf = (ctx, def) => ctx.packs.find((p) => p.id === def.pack?.id) || ctx.packs[0];
export const presetOf = (ctx, def) => startSet(packOf(ctx, def), ctx.civil.units(), ctx.civil.metersPerUnit());
/** Nobody has said which side people drive on: the starting pack's side if it names one, else the right (the panel shows it and asks). */
export const trafficOf = (ctx, def) => def.traffic || ctx.civil.traffic() || packOf(ctx, def).traffic || 'right';
/** The drawing and the matching of any type: its own, else the at-grade engine's. */
export const resolveOf = (tx, t, def, type, preset, k) => (type.own ? type.resolve(tx, t, def, preset, k) : meet(tx, t, def, type, preset, k));
export const build = (tx, t, def, type, preset, o) => (type.own ? type.build(tx, t, def, preset, o) : atGrade(tx, t, def, type, preset, o));
export const builder = (ctx, def) => (tx) => { const v = build(tx, ctx.t, def, typeOf(def.type), presetOf(ctx, def), { traffic: trafficOf(ctx, def), k: ctx.civil.metersPerUnit() }); return v; };
export const draw = (ctx, def) => ctx.civil.change(ctx.t('undo.create', { name: def.name }), builder(ctx, def));
export function rebuild(ctx, x, { def, over }, { join = false, label = null } = {}) {
  return ctx.civil.change(label || ctx.t('undo.rebuild', { name: def.name }), builder(ctx, def), { corridor: x.id, over, join });
}
/** Changes by hand: a curb return's radius and kind belong to its connection zone; the rest is kept beside the definition and put back at every build. */
export function absorb(ctx, x, edits) {
  const def = clone(x.def), over = clone(x.over || {}), k = ctx.civil.metersPerUnit();
  for (const [role, e] of Object.entries(edits)) {
    const z = /^return:/.test(role) && 'r' in e ? def.zones.find((q) => q.key === role.slice(7)) : null, rest = { ...e };
    if (z && !(e.kind === 3 && (Math.abs(e.r[0] - e.r[2]) > 1e-9 || Math.abs(e.o[0] - e.o[1]) > 1e-9))) {
      const tight = e.kind === 1 ? e.r[0] : e.r[1];
      z.radius = tight * k; z.curve = e.kind; if (e.kind > 1) { z.flat = e.r[0] / tight; z.shift = e.o[0] * k; }
      for (const f of ['kind', 'r', 'o']) { delete rest[f]; if (over[role]) delete over[role][f]; }
    }
    if (Object.keys(rest).length) over[role] = { ...(over[role] || {}), ...rest };
    if (over[role] && !Object.keys(over[role]).length) delete over[role];
  }
  return { def, over };
}
