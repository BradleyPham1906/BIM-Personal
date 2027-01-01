/* SPDX-License-Identifier: LGPL-2.1-or-later */
/**
 * main.js — Contracted braille for World BIM Platform: gives the Braille tool a Grade 2 translator (api.braille.translator). The library and its
 * tables (lib/, liblouis) are loaded from this folder the first time a text is translated, not when the app starts.
 */
import { createTranslator } from './translate.js';

export function activate(api) {
  if (!api.braille?.translator) return;
  api.braille.translator(createTranslator({
    loadLibrary: async () => (await import(api.url('lib/liblouis.js'))).default,
    readTable: async (name) => {
      const res = await fetch(api.url('lib/tables/' + name));
      if (!res.ok) throw new Error('table ' + name + ': ' + res.status);
      return new Uint8Array(await res.arrayBuffer());
    },
    t: (key, vars) => api.t(key, vars),
  }));
}
