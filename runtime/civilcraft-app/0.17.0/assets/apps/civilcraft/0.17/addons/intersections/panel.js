/* SPDX-License-Identifier: Apache-2.0 */
/**
 * panel.js — the Intersections panel: the list, and the editor of one intersection, made from the fields in registry.js. A new intersection shows its
 * plan as you choose and is drawn by Create; an existing one changes in the drawing as you type, one undo step a change.
 * mountPanel(ctx, body) → { heard() (the project changed), start(), edit(id), close() }
 * `[data-ixa]` new, edit, rebuild, explode (also typed commands), type, create, erase; `[data-ixa-road]`, `[data-ixa-field="A.lanes.thru"]`, `[data-ixa-pic]`.
 */
import { el as baseEl } from '../../ui-util.js';
import { clone } from './engine.js';
import { shapeOf } from './parts/way.js';
import { TYPES, typeOf, FIELDS, turnsOf, newDefinition } from './registry.js';
import { cleanPack } from './packs.js';
import { resolveOf, builder, draw, rebuild, absorb, presetOf, packOf, trafficOf } from './control.js';
import { picture } from './preview.js';
import { engineering } from './eng-panel.js';
import { packRef, keepPack, removePack } from './pack-store.js';

const el = (tag, attrs, ...kids) => { const n = baseEl(tag, attrs, ...kids); if (n.tagName === 'SELECT' || (n.tagName === 'INPUT' && !/^(checkbox|file)$/.test(n.type))) n.classList.add('field-cc'); return n; };
const SAMPLE = { tee: [[-1, 0, 1, 0], [0, 0, 0, -1]], cross: [[-1, 0, 1, 0], [0, 1, 0, -1]], multi: [[0, 0, 0, 1], [0, 0, -0.87, -0.5], [0, 0, 0.87, -0.5]] };

export function mountPanel(ctx, body) {
  const { civil, t } = ctx, root = el('div', { className: 'ixa', 'data-ixa-panel': '' });
  let cur = null, note = '';   // { id: corridor id | null, def, over }
  const openSecs = new Set(['roads', 'app0', 'zones', 'shape']);
  body.append(root);
  const k = () => civil.metersPerUnit(), U = () => civil.units(), round = (v) => Math.round(v * 1e4) / 1e4;
  const btn = (label, run, data, cls = '') => el('button', { type: 'button', className: 'btn-line btn-xs-cc' + cls, 'data-ixa': data, onclick: run }, label);
  const field = (label, node) => el('label', { className: 'ixa-f' }, el('span', {}, label), node);
  const pickSel = (value, opts, set, data) => { const s = el('select', { 'data-ixa': data }, ...opts.map(([v, l]) => el('option', { value: String(v), selected: String(v) === String(value) }, l))); s.addEventListener('change', () => set(s.value)); return s; };
  const show = () => { root.closest('details')?.setAttribute('open', ''); for (let p = root.parentElement; p && p !== document.body; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) { p.scrollTop += root.getBoundingClientRect().top - p.getBoundingClientRect().top - 40; break; } };   // the panel's own scroller only: scrollIntoView moved the whole app page
  const say = (m) => { note = m; civil.say(m); };

  const sample = (def) => { const r = U() === 'm' ? 260 : 850, S = typeOf(def.type).sample || SAMPLE[def.type]; return { roads: S.map((_, i) => 'a' + (i + 1)), alignments: S.map((q, i) => { const pis = []; for (let j = 0; j < q.length; j += 2) pis.push({ x: q[j] * r, y: q[j + 1] * r }); const z = typeOf(def.type).sampleZ?.[i] || 0; return { id: 'a' + (i + 1), name: t('road.n', { n: i + 1 }), pis, start: 0, pvis: [{ sta: 0, z }, { sta: r * 4, z }] }; }) }; };
  const picked = (def) => def.roads.length >= typeOf(def.type).roads[0] && def.roads.every(Boolean);
  /** The definition matched to its roads (or to sample roads), and what it draws. */
  function look(def) {
    if (typeOf(def.type).params) shapeOf(typeOf(def.type), def, k());   // its own values are there before the roads are
    const real = picked(def), S = real ? null : sample(def), d = real ? def : { ...def, roads: S.roads, at: null, approaches: def.approaches.filter((a) => a.road < S.roads.length) }, preset = presetOf(ctx, def);
    const R = civil.trial((tx) => { const x = { ...d, roads: d.roads.map((id) => (/^f\d/.test(id) ? tx.alignmentFrom(id) : id)) }; return resolveOf(tx, t, x, typeOf(def.type), preset, k()); }, S ? { alignments: S.alignments } : {});
    if (!R.ok) return { ok: false, real, errors: R.errors, ring: null };
    const ring = R.value.ring;
    for (const a of R.value.def.approaches) { const can = turnsOf(ring, a.key); if (!can.left) a.lanes.left = 0; if (!can.right) a.lanes.right = 0; }   // a turn that leads nowhere has no lane
    Object.assign(def, { approaches: R.value.def.approaches, zones: R.value.def.zones, ...(R.value.def.shape ? { shape: R.value.def.shape } : {}), ...(real ? { at: R.value.at } : {}) });
    const B = civil.trial(builder(ctx, { ...def, roads: d.roads, at: d.at ?? null }), { ...(S ? { alignments: S.alignments } : {}), ...(cur?.id && real ? { corridor: cur.id, over: cur.over } : {}) });
    if (B.value) B.value.at = R.value.at;
    return { ok: B.ok, real, errors: B.errors, notes: B.notes, trial: B, ring, angle: R.value.angle, roads: R.value.roads };
  }
  /** After a change of the definition. */
  function apply() {
    if (cur.id && picked(cur.def)) {
      const x = civil.corridors().find((q) => q.id === cur.id);
      if (x) { look(cur.def); const r = rebuild(ctx, x, { def: cur.def, over: cur.over }, { label: t('undo.edit', { name: cur.def.name }) }); if (r.ok) { ctx.stale.delete(cur.id); note = ''; } }
    }
    render();
  }

  function start() {
    const pack = ctx.packs[0], preset = presetOf(ctx, { pack }), list = civil.corridors();
    cur = { id: null, over: {}, def: newDefinition({ type: 'tee', name: t('default', { n: list.length + 1 }), roads: ['', ''], preset, pack, frame: civil.frame() }) };
    note = ''; render(); show();
  }
  function edit(id) {
    const x = civil.corridors().find((q) => q.id === id);
    if (!x) { say(t('none')); return; }
    const a = absorb(ctx, x, civil.edits(id));
    cur = { id, ...a }; note = ''; render(); show();
  }
  /** The intersection a command means: the one being edited, the selected line's, or the only one. */
  function target() {
    const L = civil.corridors(), s = civil.selection();
    return L.find((x) => x.id === cur?.id) || L.find((x) => s && (x.parts.includes(s.id) || x.id === s.id)) || (L.length === 1 ? L[0] : null);
  }
  const need = (fn) => { const x = target(); if (!x) { say(t('none')); render(); show(); return; } fn(x); };
  const doRebuild = (x) => { const r = rebuild(ctx, x, absorb(ctx, x, civil.edits(x.id))); if (r.ok) ctx.stale.delete(x.id); say(r.ok ? t('rebuilt', { name: x.name }) : r.errors[0]); if (cur?.id === x.id) edit(x.id); else render(); };
  const doRelease = (x) => { civil.release(x.id, t('undo.explode', { name: x.name })); if (cur?.id === x.id) cur = null; say(t('exploded', { name: x.name })); render(); };
  const doErase = (x) => { civil.erase(x.id, t('undo.erase', { name: x.name })); if (cur?.id === x.id) cur = null; say(t('erased', { name: x.name })); render(); };

  // ------------------------------------------------------------------ fields from registry.js
  function input(f, holder, path, onset) {
    const label = f.label || t('f.' + (f.as || f.key)), id = path + '.' + f.key, v = holder[f.key];
    if (f.kind === 'choice') return field(label, Object.assign(pickSel(v, f.choices.map((c) => [c, t((f.names || 'curve.') + c)]), (x) => { holder[f.key] = f.names ? x : Number(x); f.then?.(holder, k()); onset(); }, 'choice'), { id: 'ixa-' + id.replace(/\./g, '-') }));
    if (f.kind === 'count') { const s = pickSel(v, Array.from({ length: f.max - f.min + 1 }, (_, i) => [f.min + i, String(f.min + i)]), (x) => { holder[f.key] = Number(x); onset(); }, 'count'); s.setAttribute('data-ixa-field', id); return field(label, s); }
    if (f.kind === 'station') { const n = el('input', { type: 'text', inputMode: 'decimal', value: Number.isFinite(v) ? String(round(v)) : '', 'data-ixa-field': id }); n.addEventListener('change', () => { const x = Number(String(n.value).replace(',', '.').replace('+', '')); if (n.value.trim() && !Number.isFinite(x)) { n.setAttribute('aria-invalid', 'true'); civil.say(t('err.number', { what: label })); return; } holder[f.key] = n.value.trim() ? x : null; onset(); }); return field(label, n); }
    const shown = f.kind === 'length' ? v / k() : f.kind === 'percent' ? v * 100 : v, n = el('input', { type: 'text', inputMode: 'decimal', value: String(round(shown)), 'data-ixa-field': id });
    n.addEventListener('change', () => { const x = Number(String(n.value).replace(',', '.')); if (!n.value.trim() || !Number.isFinite(x) || (f.kind !== 'percent' && x < 0)) { n.setAttribute('aria-invalid', 'true'); civil.say(t('err.number', { what: label })); return; } holder[f.key] = f.kind === 'length' ? x * k() : f.kind === 'percent' ? x / 100 : x; onset(); });
    return field(label + (f.kind === 'length' ? ' (' + U() + ')' : ''), n);
  }
  const sec = (key, title, ...kids) => { const d = el('details', { className: 'ixa-sec', open: openSecs.has(key) }, el('summary', {}, title), ...kids); d.addEventListener('toggle', () => { if (d.open) openSecs.add(key); else openSecs.delete(key); }); return d; };

  function roadRow(def, i, type) {
    const als = civil.alignments(), lines = cur.id ? [] : civil.lines(), v = def.roads[i] || '';
    const s = el('select', { 'data-ixa-road': String(i), 'aria-label': t('road.n', { n: i + 1 }) }, el('option', { value: '' }, t('choose')), el('optgroup', { label: t('aligns') }, ...als.map((a) => el('option', { value: a.id, selected: a.id === v }, a.name))), ...(lines.length ? [el('optgroup', { label: t('lines') }, ...lines.map((a) => el('option', { value: a.id, selected: a.id === v }, a.name)))] : []));
    const set = (id) => { def.roads[i] = id; def.at = null; apply(); };
    s.addEventListener('change', () => set(s.value));
    return el('div', { className: 'ixa-road' }, field(t('road.n', { n: i + 1 }), s), btn(t('pick'), async () => { const id = await civil.pickLine(t('pick.road', { n: i + 1 })); if (id) set(id); }, 'pick' + i),
      def.roads.length > type.roads[0] ? btn(t('drop.road', { n: i + 1 }), () => { def.roads.splice(i, 1); def.approaches = def.approaches.filter((a) => a.road !== i).map((a) => ({ ...a, road: a.road > i ? a.road - 1 : a.road })); def.at = null; apply(); }, 'drop' + i) : '');
  }
  function editor() {
    const def = cur.def, type = typeOf(def.type), L = look(def), out = [], T = trafficOf(ctx, def), on = apply;
    const nm = el('input', { type: 'text', value: def.name, maxLength: 80, 'data-ixa': 'name' }); nm.addEventListener('change', () => { def.name = nm.value.trim().slice(0, 80) || def.name; on(); });
    out.push(field(t('type'), pickSel(def.type, TYPES.map((x) => [x.id, t('type.' + x.id)]), (v) => { def.type = v; const n = typeOf(v).roads; def.roads = def.roads.slice(0, n[1]); while (def.roads.length < n[0]) def.roads.push(''); on(); }, 'type')), field(t('label'), nm));
    const pic = L.trial ? picture(L.trial, t('preview')) : null;
    out.push(el('div', { className: 'ixa-view', 'data-ixa-pic': L.real ? 'real' : 'sample' }, pic || '', L.real ? '' : el('p', { className: 'ixa-note' }, t('preview.sample'))));
    for (const e of L.errors || []) out.push(el('p', { className: 'ixa-err', role: 'alert', 'data-ixa-error': '' }, e));
    if (L.real) for (const n of L.notes || []) out.push(el('p', { className: 'ixa-note', 'data-ixa-note': '' }, n));
    out.push(el('p', { className: 'ixa-note', 'data-ixa-disclaimer': '' }, t('disclaimer')));
    out.push(sec('roads', t('roads'), ...def.roads.map((_, i) => roadRow(def, i, type)), def.roads.length > 1 || type.roads[1] > 1 ? el('p', { className: 'ixa-note' }, t('roads.note')) : '',
      ...(L.real && L.ring ? [el('p', { className: 'ixa-note', 'data-ixa-facts': '' }, (L.roads.length > 1 ? t('fact.angle', { deg: round(L.angle).toFixed(2) }) + ' ' : '') + L.roads.map((r) => t('fact.sta', { name: r.name, sta: station(r.sta) })).join('; '))] : []),
      ...(L.real && L.trial?.value?.facts?.length ? L.trial.value.facts.map(([key, v]) => el('p', { className: 'ixa-note', 'data-ixa-fact': key }, t(key, Object.fromEntries(Object.entries(v).map(([q, x]) => [q, typeof x === 'number' ? round(Number(x.toFixed(2))) + ' ' + U() : x]))))) : []),
      el('div', { className: 'ixa-row' }, def.roads.length < type.roads[1] ? btn(t('add.road'), () => { def.roads.push(''); on(); }, 'addroad') : '', def.type === 'cross' ? btn(t('swap'), () => { def.roads.reverse(); for (const a of def.approaches) a.road = 1 - a.road; def.at = null; on(); }, 'swap') : '')));
    const check = (key, holder, label) => { const c = el('input', { type: 'checkbox', checked: holder[key] !== false && !!holder[key], 'data-ixa-check': key }); c.addEventListener('change', () => { holder[key] = c.checked; on(); }); return el('label', { className: 'ixa-check' }, c, ' ', label); };
    const side = civil.traffic();
    out.push(field(t('traffic'), pickSel(def.traffic || '', [['', t('traffic.projectnow', { side: side ? t('traffic.' + side) : t('traffic.unset') + ', ' + t('traffic.' + T) })], ['right', t('traffic.right')], ['left', t('traffic.left')]], (v) => { def.traffic = v || null; on(); }, 'traffic')));
    if (side !== T) out.push(btn(t('traffic.set') + ': ' + t('traffic.' + T), () => { def.traffic = null; civil.setTraffic(T); on(); }, 'settraffic'));
    if (L.ring) def.approaches.forEach((a, i) => {
      const can = turnsOf(L.ring, a.key), way = t(a.dir < 0 ? 'way.start' : 'way.end'), road = L.roads[a.road]?.name || '';
      const lanes = FIELDS.lanes.filter((f) => (f.key === 'left' ? can.left : f.key === 'right' ? can.right : true)).map((f) => (f.key === 'thru' && !can.thru ? { ...f, as: 'shared' } : f));
      out.push(sec('app' + i, t('approach.of', { key: a.key, road, way }), el('div', { className: 'ixa-grid' }, ...lanes.map((f) => input(f, a.lanes, a.key + '.lanes', on))),
        sec('sec' + i, t('section'), el('div', { className: 'ixa-grid' }, ...FIELDS.section.filter((f) => !type.section || type.section.includes(f.key)).map((f) => input(f, a.section, a.key + '.section', on))), el('p', { className: 'ixa-note' }, t('horizontal')), def.approaches.length < 2 ? '' : btn(t('copy'), () => { for (const b of def.approaches) b.section = clone(a.section); on(); }, 'copy' + a.key))));
    });
    if (type.params && def.shape?.[type.id]) out.push(sec('shape', t('shape'), el('div', { className: 'ixa-grid' }, ...type.params.filter((f) => !f.when || f.when(def.shape[type.id])).map((f) => input({ ...f, as: null, label: t('p.' + f.key), ...(f.kind === 'choice' ? { names: 'o.' + f.key + '.' } : {}) }, def.shape[type.id], type.id, on))), type.about ? el('p', { className: 'ixa-note' }, t(type.about)) : ''));
    if (def.zones.length) out.push(sec('zones', t('zones'), ...def.zones.map((z) => el('div', { className: 'ixa-grid ixa-zone-row' }, el('strong', {}, t('zone', { key: z.key, a: z.between[0], b: z.between[1] })), ...FIELDS.zone.filter((f) => !f.when || f.when(z)).map((f) => input(f, z, z.key, on))))));
    const closed = civil.closedLines?.() || [], isles = def.islands || [];
    out.push(sec('isles', t('isles'), type.own ? '' : check('medians', def, t('medians')), ...isles.map((id) => el('div', { className: 'ixa-result' }, el('span', {}, closed.find((c) => c.id === id)?.name || t('note.island.gone')), btn(t('isle.drop'), () => { def.islands = isles.filter((x) => x !== id); on(); }, 'dropisle' + id))),
      closed.some((c) => !isles.includes(c.id)) ? field(t('isle.add'), pickSel('', [['', t('isle.choose')], ...closed.filter((c) => !isles.includes(c.id)).map((c) => [c.id, c.name])], (v) => { if (v) { def.islands = [...isles, v]; on(); } }, 'addisle')) : '', el('p', { className: 'ixa-note' }, t('isle.note'))));
    const pack = packOf(ctx, def), file = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
    file.addEventListener('change', async () => { let o = null; try { o = JSON.parse(await file.files[0].text()); } catch { o = null; } const r = cleanPack(o); if (!r.pack) { say(t('pack.err.' + r.error, { what: r.what || '' })); render(); return; } if (ctx.builtin.has(r.pack.id)) { say(t('pack.err.name')); render(); return; } const kept = keepPack(ctx, r.pack); def.pack = packRef(ctx, r.pack); say(t(kept ? 'pack.added' : 'pack.notkept', { name: r.pack.name })); apply(); });
    out.push(sec('pack', t('pack'), field(t('pack'), pickSel(pack.id, ctx.packs.map((p) => [p.id, p.name]), (v) => { def.pack = packRef(ctx, ctx.packs.find((q) => q.id === v)); apply(); }, 'pack')), pack.source ? el('p', { className: 'ixa-note', 'data-ixa-pack': pack.id }, t('pack.source', { source: pack.source })) : '', el('p', { className: 'ixa-note' }, t('disclaimer')),
      el('div', { className: 'ixa-row' }, btn(t('pack.use'), () => { const s = presetOf(ctx, def); for (const a of def.approaches) for (const q of Object.keys(a.section)) a.section[q] = s[q]; for (const z of def.zones) z.radius = s.radius; def.beyond = s.beyond; on(); }, 'usepack'), btn(t('pack.import'), () => file.click(), 'importpack'), btn(t('pack.export'), () => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' })), download: pack.id + '.intersection-pack.json' }); document.body.append(a); a.click(); a.remove(); }, 'exportpack'),
        ctx.builtin.has(pack.id) ? '' : btn(t('pack.remove'), () => { removePack(ctx, pack.id); def.pack = packRef(ctx, ctx.packs[0]); say(t('pack.removed', { name: pack.name })); apply(); }, 'removepack', ' btn-danger'), file),
      ctx.builtin.has(pack.id) ? '' : el('p', { className: 'ixa-note' }, t(ctx.kept?.has(pack.id) ? 'pack.kept' : 'pack.fromdrawing'))));
    out.push(...engineering({ ctx, cur, def, look: L, el, sec, field, pickSel, btn, on, render, say: (m) => civil.say(m) }));
    out.push(sec('more', t('more'), input({ key: 'beyond', kind: 'length', as: 'beyond' }, def, 'def', on), type.edge ? field(t('model'), pickSel(def.model, ['center', 'edge'].map((v) => [v, t('model.' + v)]), (v) => { def.model = v; on(); }, 'model')) : '',
      field(t('template'), pickSel(def.template, [['', t('template.none')], ...civil.templates('terrain').map((x) => [x.id, x.name])], (v) => { def.template = v; on(); }, 'template')), check('clip', def, t('clip')),
      field(t('vehicle'), pickSel(def.vehicle || '', ['', 'car', 'rigid', 'bus', 'semi'].map((v) => [v, t('vehicle.' + v)]), (v) => { def.vehicle = v; on(); }, 'vehicle')), el('p', { className: 'ixa-note' }, t('vehicle.note')), check('offsets', def.show, t('show.offsets')), check('stations', def.show, t('show.stations'))));
    if (cur.id) {
      const over = Object.entries(cur.over); if (over.length) out.push(sec('over', t('over'), el('ul', {}, ...over.map(([r, o]) => el('li', {}, t('over.row', { part: o.name || r, what: Object.keys(o).join(', ') })))), btn(t('over.clear'), () => { cur.over = {}; const x = civil.corridors().find((q) => q.id === cur.id); if (x) rebuild(ctx, x, { def: cur.def, over: {} }); render(); }, 'overclear')));
      out.push(el('p', { className: 'ixa-note' }, t('update')), el('div', { className: 'ixa-row' }, btn(t('back'), () => { cur = null; render(); }, 'back'), btn(t('erase'), () => need(doErase), 'erase', ' btn-danger')));
    } else out.push(el('div', { className: 'ixa-row' }, el('button', { type: 'button', className: 'btn-plot btn-xs-cc', 'data-ixa': 'create', disabled: !(L.real && L.ok), onclick: () => {
      const r = draw(ctx, cur.def); if (!r.ok) { say(r.errors[0]); render(); return; }
      const lines = civil.corridors().find((q) => q.id === r.corridor); say(t('created', { name: cur.def.name })); cur = { id: r.corridor, def: lines.def, over: {} }; render(); if (r.edge) civil.fit(r.edge);
    } }, t('create')), btn(t('back'), () => { cur = null; render(); }, 'back')));
    return out;
  }
  const station = (s) => { const L = U() === 'm' ? 1000 : 100, a = Math.abs(s), d = U() === 'm' ? 3 : 2, r = Number(a.toFixed(d)), b = Math.floor(r / L + 1e-9); return (s < 0 ? '-' : '') + b + '+' + (r - b * L).toFixed(d).padStart((U() === 'm' ? 3 : 2) + d + 1, '0'); };

  function render() {
    const f = root.contains(document.activeElement) ? document.activeElement : null, key = f && ['data-ixa-field', 'data-ixa-road', 'data-ixa', 'data-ixa-check'].map((a) => [a, f.getAttribute(a)]).find((q) => q[1] !== null);
    const list = civil.corridors();
    if (cur?.id && !list.some((x) => x.id === cur.id)) cur = null;
    root.replaceChildren(el('div', { className: 'ixa-row' }, btn(t('new'), start, 'new'), btn(t('edit'), () => need((x) => edit(x.id)), 'edit'), btn(t('rebuild'), () => need(doRebuild), 'rebuild'), btn(t('explode'), () => need(doRelease), 'explode')),
      ...(note ? [el('p', { className: 'ixa-note', role: 'status', 'data-ixa-status': '' }, note)] : []),
      ...(cur ? editor() : [el('p', { className: 'ixa-note' }, t('lead')), el('p', { className: 'ixa-note' }, t('explode.note')), ...(list.length ? [el('ul', { className: 'ixa-list' }, ...list.map((x) => el('li', { 'data-ixa-item': x.id }, el('button', { type: 'button', className: 'btn-link-cc', onclick: () => edit(x.id) }, x.name), ctx.stale.has(x.id) ? el('p', { className: 'ixa-err' }, t('stale', { name: x.name, why: ctx.stale.get(x.id) })) : '')))] : [el('p', { className: 'ixa-note' }, t('list.none'))])]));
    if (key) root.querySelector('[' + key[0] + '="' + CSS.escape(key[1]) + '"]')?.focus({ preventScroll: true });
  }
  render();
  return { start, edit, close() { root.remove(); }, heard() {
    if (!root.isConnected) return;
    if (cur?.id) { const x = civil.corridors().find((q) => q.id === cur.id); if (x) Object.assign(cur, absorb(ctx, x, civil.edits(x.id))); }
    if (root.contains(document.activeElement) && document.activeElement.matches('input[type=text]')) return;   // never under the person's typing
    render();
  }, get state() { return cur; } };
}

const STYLE_TEXT = `
.ixa{display:grid;gap:.5rem;padding:.5rem .6rem;font-size:.75rem;line-height:1.4}
.ixa :is(input,select,label,summary,button,p,th,td){font-size:.75rem}
.ixa-row,.ixa-road{display:flex;flex-wrap:wrap;gap:.4rem;align-items:end}
.ixa-road .ixa-f{flex:1 1 10rem}
.ixa-f{display:grid;grid-template-rows:1fr auto;gap:.15rem;min-width:0}
.ixa-f input,.ixa-f select{width:100%;box-sizing:border-box}
.ixa-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(7.5rem,1fr));gap:.4rem;margin:.3rem 0}
.ixa-zone-row strong{grid-column:1/-1}
.ixa-sec{padding:.2rem 0;display:block}
.ixa-sec>*+*{margin-top:.35rem}
.ixa-sec .ixa-sec{padding-inline-start:.6rem}
.ixa-sec>summary{cursor:pointer;font-weight:600}
.ixa-note{margin:.15rem 0;opacity:.85}
.ixa-err{margin:.15rem 0;color:var(--bad,#c0392b);font-weight:600}
.ixa-list{margin:0;padding-inline-start:1.1rem}
.ixa-checks{margin:0;padding:0;list-style:none;display:grid;gap:.45rem}
.ixa-st{display:inline-block;padding:0 .35rem;border:1px solid currentColor;border-radius:3px;font-size:.85em}
.ixa-st-pass{color:var(--good,#2e7d32)}
.ixa-st-warn{color:var(--warn,#a86500)}
.ixa-st-fail{color:var(--bad,#c0392b)}
.ixa-src{font-size:.85em}
.ixa-result{display:flex;gap:.4rem;align-items:center;justify-content:space-between}
.ixa-table{width:100%}
.ixa-table th{text-align:start;font-weight:400}
.ixa-table td{text-align:end;white-space:nowrap}
.ixa-pic{display:block;width:100%;height:auto;max-height:17rem}
.ixa-pave{fill:currentColor;opacity:.12}
.ixa-l{fill:none;stroke:currentColor}
.ixa-isle{fill:currentColor;opacity:.3}
.ixa-return{stroke:var(--action,#2f6fda)}
.ixa-turn{stroke:var(--action,#2f6fda);stroke-dasharray:6 4;opacity:.8}
.ixa-end,.ixa-gutter,.ixa-walk{opacity:.5}
.ixa-key{fill:currentColor;font-weight:700}
.ixa-zone{fill:var(--action,#2f6fda)}
`;
export function ensureStyle() { if (!document.getElementById('ixa-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'ixa-css', textContent: STYLE_TEXT })); }
export function removeStyle() { document.getElementById('ixa-css')?.remove(); }
