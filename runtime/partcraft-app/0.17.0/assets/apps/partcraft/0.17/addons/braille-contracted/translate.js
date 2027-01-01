/* SPDX-License-Identifier: LGPL-2.1-or-later */
/**
 * translate.js — our own small wrapper round the compiled liblouis: text → lines of six-dot cells, Unified English Braille Grade 2.
 * DOM-free: the loaders are passed in, so the Node test reads the same files from disk.
 */
const TABLE = 'en-ueb-g2.ctb';
/** The table and every table it includes, in lib/tables/. */
export const TABLES = [TABLE, 'en-ueb-g1.ctb', 'en-ueb-chardefs.uti', 'latinLetterDef8Dots.uti', 'en-ueb-math.ctb', 'braille-patterns.cti'];
const DOTS_IO = 4, UC_BRL = 128;   // translation modes of liblouis 3.2: give dots, as Unicode braille (U+2800 block)
const DIR = '/tables';

/**
 * loadLibrary() → the compiled module · readTable(name) → Uint8Array · t(key, vars) → the add-on's own words.
 * → translate(text) → { ok: true, cells: [line: [cell: [dot 1…6]]] } or { ok: false, why }. Nothing is loaded before the first call.
 */
export function createTranslator({ loadLibrary, readTable, t }) {
  let loading = null;
  const load = () => {
    loading ||= (async () => {
      const lib = await loadLibrary();
      const files = await Promise.all(TABLES.map(async (n) => [n, await readTable(n)]));
      try { lib.FS.mkdir(DIR); } catch { /* made by an earlier try */ }
      for (const [n, bytes] of files) lib.FS.writeFile(`${DIR}/${n}`, bytes, { encoding: 'binary' });
      if (!lib.ccall('lou_checkTable', 'number', ['string'], [`${DIR}/${TABLE}`])) throw new Error('table');
      return lib;
    })().catch((e) => { loading = null; throw e; });   // a failed load is tried again next time
    return loading;
  };

  /** One line → the Unicode braille string, or null when the library fails or does not take all of it. */
  const run = (lib, line) => {
    const n = line.length, max = n * 16 + 32;
    const mem = [(n + 1) * 2, max * 2, 4, 4].map((bytes) => lib._malloc(bytes));
    const [inbuf, outbuf, inlen, outlen] = mem;
    try {
      for (let i = 0; i < n; i++) lib.HEAPU16[(inbuf >> 1) + i] = line.charCodeAt(i);
      lib.HEAPU16[(inbuf >> 1) + n] = 0;
      lib.HEAP32[inlen >> 2] = n;
      lib.HEAP32[outlen >> 2] = max;
      const done = lib.ccall('lou_translateString', 'number', ['string', 'number', 'number', 'number', 'number', 'number', 'number', 'number'],
        [`${DIR}/${TABLE}`, inbuf, inlen, outbuf, outlen, 0, 0, DOTS_IO | UC_BRL]);
      if (!done || lib.HEAP32[inlen >> 2] !== n) return null;
      let out = '';
      for (let i = 0; i < lib.HEAP32[outlen >> 2]; i++) out += String.fromCharCode(lib.HEAPU16[(outbuf >> 1) + i]);
      return out;
    } finally { for (const p of mem) lib._free(p); }
  };

  /** A Unicode braille string → cells, or null when something in it is not a six-dot cell (how the library writes a character it does not know). */
  const cells = (out) => {
    const list = [];
    for (const c of out) {
      const bits = c.charCodeAt(0) - 0x2800;
      if (bits < 0 || bits > 0x3f) return null;
      list.push([1, 2, 3, 4, 5, 6].filter((d) => bits & (1 << (d - 1))));
    }
    return list;
  };

  return async function translate(text) {
    let lib;
    try { lib = await load(); } catch (e) { console.warn('braille-contracted: load failed', e); return { ok: false, why: t('err.load') }; }
    try {
      const lines = [];
      for (const line of String(text).normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, ' ').split('\n')) {
        const out = line ? run(lib, line) : '';
        const got = out === null ? null : cells(out);
        if (!got) {
          const bad = [...new Set([...line].filter((ch) => { const o = run(lib, ch); return o === null || !cells(o); }))];
          return { ok: false, why: bad.length ? t('err.chars', { chars: bad.join(' ') }) : t('err.translate') };
        }
        lines.push(got);
      }
      return { ok: true, cells: lines };
    } catch (e) { console.warn('braille-contracted: translation failed', e); return { ok: false, why: t('err.translate') }; }
  };
}
