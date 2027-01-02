/* old-markup.mjs -- V426: what the Markup tab left behind, which is gone. tests/fixtures/markup/ holds a PDF of ours that MarkupCraft 0.16.0 marked up and saved itself, and the copy
   it kept in the browser of the same work before it was saved. */
import { readFileSync } from 'node:fs';
const F = (n) => readFileSync(new URL('../../fixtures/markup/' + n, import.meta.url));
function hash(s) { let a = 0x811c9dc5, b = 0x01000193 ^ s.length; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519 | 0); } const x = (v) => (v >>> 0).toString(16).padStart(8, '0'); return 'h' + x(a) + x(b); }
export const MARKED = F('plans-marked.pdf');
/* the project on screen as a file saved with that PDF in its Markup tab, and opened */
export async function oldProject(p) {
  const b = MARKED.toString('base64'), h = hash(b);
  await p.evaluate(({ b, h }) => { const e = JSON.parse(window.__a3dProjectEnvelope()); e.data.crafts = { v: 1, apps: { markup: { files: [{ h, name: 'plans (marked up).pdf', n: 39115 }], at: '2026-12-20T10:00:00Z' } }, links: { markup: { sent: 1 } } }; e.crafts = { [h]: b }; window.__a3dImportProject(JSON.stringify(e), 'old.acad3d.json'); }, { b, h });
}
/* the browser as it was after it closed on work that was not saved */
export async function neverSaved(p) {
  await p.evaluate(async (D) => {
    const back = (v) => v && v.$blob ? new Blob([Uint8Array.from(atob(v.$blob), (c) => c.charCodeAt(0))], { type: v.type }) : Array.isArray(v) ? v.map(back) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, back(x)])) : v;
    const db = await new Promise((y, n) => { const q = indexedDB.open('cadcraft-autosave', 1); q.onupgradeneeded = () => { q.result.createObjectStore('index', { keyPath: 'key' }).createIndex('app', 'app'); q.result.createObjectStore('data'); q.result.createObjectStore('sessions', { keyPath: 'key' }); }; q.onsuccess = () => y(q.result); q.onerror = () => n(q.error); });
    await new Promise((y, n) => { const t = db.transaction(['index', 'data'], 'readwrite'); D.index.forEach((r) => t.objectStore('index').put(back(r[1]))); D.data.forEach((r) => t.objectStore('data').put(back(r[1]), r[0])); t.oncomplete = y; t.onerror = () => n(t.error); }); db.close();
  }, JSON.parse(F('plans-never-saved.json')));
}
