/* SPDX-License-Identifier: Apache-2.0 */
/**
 * select.js — select parts, nets and the sheet from outside, and hear what a person picks. Offered to other add-ons of the page as the service
 * 'circuit.editor' (api.services); the Board design add-on's browser uses it. It works on the circuit window's sheet and on the circuit on the drawing.
 *
 *   state()                       → { open, window, drawn, name }  open = the window is shown or the drawing holds circuit parts; name = the sheet's name
 *   select({ refs, nets, sheet, keep }) → { unknown: [refs, nets, sheet not found], drawn: [drawing ids selected], box: { min, max } | null }
 *       refs are board reference designators (a source V1 is 'JV1' on a board; 'V1' works too); nets are net names ('GND' is the ground net);
 *       sheet is the circuit's name (a circuit has one sheet): all of it is shown. `keep` are drawing ids that stay selected beside the circuit's.
 *   onSelection(fn) → stop        fn({ refs, surface: 'window' | 'drawing' }) when a PERSON picks parts, never for what select() did
 *   follow(on)                    someone follows: the circuit window then opens beside the drawing instead of over it
 * The page event 'cc:circuit-editor' (window, no detail) is sent when state() may have changed, also when the add-on starts and stops.
 */
import * as NET from './netlist.js';
import { scanDrawing, connectivity, pinKey } from './fromdrawing.js';
import { boxOf } from './panelsdata.js';

export const EVENT = 'cc:circuit-editor';
const clean = (tag) => String(tag || '').replace(/[^A-Za-z0-9_]/g, '');
/** The names a board may use for a symbol: its tag, and 'J' + tag for a source (lib/pcb/circuitnet.js puts a source on the board as a header). */
export const refsOfSymbol = (s) => { const c = clean(s.tag); return !c ? [] : /^[VI]/.test(s.type) ? ['J' + c, c] : [c]; };
/** A node name as the board netlist spells it (lib/pcb/circuitnet.js toNetlist). */
export const boardNet = (node) => (node === '0' ? 'GND' : String(node).replace(/[\s,*%]/g, '_').slice(0, 40));

/** refs → { ids: symbol ids in the order of refs, unknown: refs with no symbol }. */
export function symbolsOfRefs(sheet, refs) {
  const at = new Map();
  for (const s of sheet.symbols) for (const r of refsOfSymbol(s)) if (!at.has(r)) at.set(r, s.id);
  const ids = [], unknown = [];
  for (const r of refs || []) { const id = at.get(String(r)); if (id === undefined) unknown.push(String(r)); else if (!ids.includes(id)) ids.push(id); }
  return { ids, unknown };
}

/** net names → { wires: wire ids, pins: pin refs 'sym.pin', unknown: names with no net }. */
export function netsOnSheet(sheet, nets) {
  const wires = [], pins = [], unknown = [];
  if (!nets || !nets.length) return { wires, pins, unknown };
  const { nodeOf } = NET.buildCircuit(sheet), by = new Map();
  for (const [ref, node] of nodeOf) { const n = boardNet(node); if (!by.has(n)) by.set(n, new Set()); by.get(n).add(ref); }
  for (const name of nets) {
    const set = by.get(String(name));
    if (!set) { unknown.push(String(name)); continue; }
    pins.push(...set);
    for (const w of sheet.wires) if (set.has(w.from) && !wires.includes(w.id)) wires.push(w.id);
  }
  return { wires, pins, unknown };
}

export function createSelectService(api, { ed, windowOpen }) {
  const heard = new Set();
  let busy = 0, followed = false, lastPick = '';
  const announce = () => { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVENT)); };
  const space = () => (api.doc ? { map: api.doc.space, blocks: api.doc.blocks } : null);
  const scan = () => (space() ? scanDrawing(space()) : { parts: [], wires: [], names: [] });
  const name = () => String(ed.sheet.name || 'circuit');
  const tell = (refs, surface) => { if (!refs.length) return; busy++; try { for (const fn of [...heard]) { try { fn({ refs: [...refs], surface }); } catch (e) { api.log('selection listener', e); } } } finally { busy--; } };

  /** The same on the drawing: the circuit's inserts and wires. The reference sheet names the nets; the drawing's own connections find the wires. */
  function drawnIds({ refs, nets, sheet }) {
    const sc = scan(), ids = new Set(), found = new Set();
    if (!sc.parts.length) return { ids: [], found, any: false };
    const whole = sheet !== undefined && sheet !== null && String(sheet) === name();
    if (whole) { for (const p of sc.parts) ids.add(p.id); for (const w of sc.wires) ids.add(w.id); return { ids: [...ids], found, any: true }; }
    const tagged = sc.parts.map((p) => ({ p, names: refsOfSymbol({ tag: p.attrs.TAG, type: p.type }) }));
    for (const r of refs || []) for (const x of tagged) if (x.names.includes(String(r))) { ids.add(x.p.id); found.add(String(r)); }
    if (nets && nets.length) {
      const sch = ed.sheet, c = connectivity(sc);
      for (const net of nets) {
        for (const ref of netsOnSheet(sch, [net]).pins) {
          const i = ref.lastIndexOf('.'), sym = sch.symbol(ref.slice(0, i)), pin = ref.slice(i + 1);
          const tag = sym && clean(sym.tag);
          if (!tag) continue;
          const part = sc.parts.find((p) => clean(p.attrs.TAG) === tag && p.type === sym.type), at = part && part.pins.find((q) => q.id === pin);
          if (!at) continue;
          const group = c.groups.get(c.find(pinKey(part, at)));
          for (const w of (group && group.wires) || []) { ids.add(w.id); found.add(String(net)); }
        }
      }
    }
    return { ids: [...ids], found, any: true };
  }

  const state = () => { const win = windowOpen(), drawn = scan().parts.length > 0; return { open: win || drawn, window: win, drawn, name: name() }; };

  function select({ refs = [], nets = [], sheet = null, keep = [] } = {}) {
    const whole = sheet !== null && String(sheet) === name(), st = state();
    const sym = symbolsOfRefs(ed.sheet, refs), net = netsOnSheet(ed.sheet, nets);
    let drawn = [], box = null;
    const d = drawnIds({ refs, nets, sheet });
    busy++;
    try {
      if (st.window) ed.showSelection({ symbols: sym.ids, wires: net.wires, all: whole });
      if (d.ids.length) { drawn = d.ids; api.select([...new Set([...keep, ...d.ids])]); box = boxOf(api.doc, d.ids); }
    } finally { busy--; }
    lastPick = [...api.selection()].join(',');
    const unknown = [...sym.unknown.filter((r) => !d.found.has(r)), ...net.unknown.filter((n) => !d.found.has(n))];
    if (sheet !== null && !whole) unknown.push(String(sheet));
    return { unknown, drawn, box: box ? { min: { x: box.x0, y: box.y0 }, max: { x: box.x1, y: box.y1 } } : null };
  }

  // picks a person makes: in the window (the editor reports them) and on the drawing (the drawing's selection)
  ed.onPick((symId) => { if (busy) return; const s = symId && ed.sheet.symbol(symId); if (s) tell(refsOfSymbol(s).slice(0, 1), 'window'); });
  if (typeof api.onSelection === 'function') api.onSelection((ids) => {
    const key = ids.join(',');
    if (busy || !heard.size || key === lastPick) return;
    lastPick = key;
    if (!ids.length) return;
    const want = new Set(ids), refs = [];
    for (const p of scan().parts) if (want.has(p.id)) { const r = refsOfSymbol({ tag: p.attrs.TAG, type: p.type })[0]; if (r) refs.push(r); }
    tell(refs, 'drawing');
  });
  if (api.drawing && api.drawing.afterChange) api.drawing.afterChange(() => queueMicrotask(announce));

  return {
    state, select,
    onSelection(fn) { heard.add(fn); return () => heard.delete(fn); },
    follow(on) { followed = !!on; },
    followed: () => followed,
    announce,
  };
}
