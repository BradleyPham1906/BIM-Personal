/* SPDX-License-Identifier: Apache-2.0 */
/**
 * clips-ui.js — the Your clips window of the Harness in 3-D panel (0.16 MW.1400): add, change, remove, save to a file, load from a file.
 *
 * clipsWindow({ t, list: () => [definition], setList(next), download(name, text, type) }) → { open(), close() }
 * The panel owns the list: every change goes through setList.
 */
import * as C from './clips.js';
import { el, field, grid, note, button, table, openFile, tips, untips } from './ui.js';

const BLANK = { name: '', size: 12, width: 6, wall: 1.5, base: 1.5 };

export function clipsWindow({ t, list, setList, download }) {
  let box = null, form = { ...BLANK }, editing = '', said = '', bad = false;
  const say = (text, isBad = false) => { said = text; bad = isBad; };
  const words = (r) => t('yc.err.' + r.error, r.vars || {});
  function close() { if (!box) return; const b = box; box = null; untips(b); if (b.open) b.close(); b.remove(); }
  function save() {
    const now = list();
    const r = C.checkClip({ ...form, id: editing || C.newId() }, now.filter((c) => c.id !== editing));
    if (r.error) { say(words(r), true); draw(); return; }
    if (!editing && now.length >= C.MAX_CLIPS) { say(t('yc.err.many', { max: C.MAX_CLIPS }), true); draw(); return; }
    const was = now.some((c) => c.id === editing);
    setList(was ? now.map((c) => (c.id === editing ? r.clip : c)) : [...now, r.clip]);
    say(t(was ? 'yc.changed' : 'yc.added', { name: r.clip.name }));
    form = { ...BLANK }; editing = ''; draw();
  }
  function load() {
    openFile('.json,application/json', (text) => {
      const r = C.readListText(text);
      if (r.error) { say(words(r), true); draw(); return; }
      const m = C.mergeList(list(), r.clips);
      if (m.error) { say(words(m), true); draw(); return; }
      setList(m.list); say(t('yc.loaded', { added: m.added, replaced: m.replaced })); editing = ''; form = { ...BLANK }; draw();
    });
  }
  function draw() {
    if (!box) return;
    untips(box);
    const num = (key, name) => field({ label: t(name), unit: 'mm', value: form[key], min: C.RANGES[key][0], data: 'yc.' + key, onchange: (v) => { form[key] = v; } });
    const rows = list().map((c) => [c.name, String(c.size), String(c.width), String(c.wall), String(c.base), el('div', { className: 'ecp-row', 'data-yc-row': c.id },
      button(t('yc.change'), () => { editing = c.id; form = { ...c }; say(''); draw(); }, { icon: 'pencil', data: 'yc.change' }),
      button(t('act.remove'), () => { setList(list().filter((x) => x.id !== c.id)); if (editing === c.id) { editing = ''; form = { ...BLANK }; } say(t('yc.removed', { name: c.name })); draw(); }, { icon: 'trash', data: 'yc.remove' }))]);
    box.replaceChildren(el('div', { className: 'ecp', 'data-yc': '' },
      el('h4', {}, t('yc.title')), note(t('yc.intro')),
      rows.length ? table(rows, [t('col.name'), t('yc.f.size'), t('yc.f.width'), t('yc.f.wall'), t('yc.f.base'), '']) : note(t('yc.none')),
      el('h4', {}, t(editing ? 'yc.changing' : 'yc.new')),
      grid(field({ label: t('col.name'), type: 'text', value: form.name, data: 'yc.name', wide: true, onchange: (v) => { form.name = v; } }),
        num('size', 'yc.f.size'), num('width', 'yc.f.width'), num('wall', 'yc.f.wall'), num('base', 'yc.f.base')),
      el('div', { className: 'ecp-row' }, button(t(editing ? 'yc.savechange' : 'yc.add'), save, { icon: editing ? 'check' : 'plus', data: 'yc.save' }),
        editing ? button(t('yc.cancel'), () => { editing = ''; form = { ...BLANK }; say(''); draw(); }, { icon: 'x-circle', data: 'yc.cancel' }) : null),
      el('p', { className: 'ecp-note' + (bad ? ' ecp-err' : ''), role: 'status', 'data-yc-status': '' }, said),
      el('div', { className: 'ecp-row' },
        button(t('yc.savefile'), () => { if (!list().length) { say(t('yc.none'), true); draw(); return; } download('harness' + C.FILE_EXT, C.listText(list()), 'application/json'); say(t('yc.saved')); draw(); }, { icon: 'download', data: 'yc.savefile' }),
        button(t('yc.loadfile'), load, { icon: 'folder2-open', data: 'yc.loadfile' }),
        button(t('yc.close'), close, { icon: 'x-lg', data: 'yc.close' }))));
    for (const td of box.querySelectorAll('.ecp-table td:nth-child(3)')) td.style.minWidth = '0';   // a number, not the panel table's long text column
    tips(box);
  }
  return {
    open() {
      close();
      box = el('dialog', { 'data-harness3d-clips': '', 'aria-label': t('yc.title'), style: 'width:min(34rem,94vw);max-height:90vh;overflow:auto;padding:1rem;border:1px solid rgba(128,128,128,.5);border-radius:8px;background:var(--sheet-2,Canvas);color:var(--ink,CanvasText)' });
      // typing here is not a command of the app; Esc closes the window only
      box.addEventListener('keydown', (e) => { e.stopPropagation(); });
      box.addEventListener('close', close);
      document.body.append(box);
      form = { ...BLANK }; editing = ''; say(''); draw();
      box.showModal();
    },
    close,
  };
}
