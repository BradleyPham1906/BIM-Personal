/* SPDX-License-Identifier: Apache-2.0 */
/**
 * findings.js — the findings list: what the connected AI filed, kept in this browser (IndexedDB "cc-ai-eye"; memory when storage is blocked).
 * Nothing is sent anywhere. Also the export as one self-contained HTML page or JSON.
 */
export const SEVERITIES = ['high', 'medium', 'low'];
export const KINDS = ['overlapping-text', 'missing-icon', 'wrong-geometry', 'broken-save', 'too-many-steps', 'hard-to-find', 'wrong-or-unclear-words', 'does-not-work', 'other'];

const mem = new Map();
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res) => {
    try {
      const q = indexedDB.open('cc-ai-eye', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('findings', { keyPath: 'id' });
      q.onsuccess = () => res(q.result);
      q.onerror = () => res(null);
    } catch { res(null); }
  });
  return dbp;
}
const tx = async (mode, fn) => {
  const d = await db();
  if (!d) return null;
  return new Promise((res) => { const t = d.transaction('findings', mode); const q = fn(t.objectStore('findings')); t.oncomplete = () => res(q && q.result !== undefined ? q.result : true); t.onerror = () => res(null); });
};
export async function all() { const r = await tx('readonly', (s) => s.getAll()); return (Array.isArray(r) ? r : [...mem.values()]).sort((a, b) => (a.date < b.date ? -1 : 1)); }
export async function put(f) { if ((await tx('readwrite', (s) => s.put(f))) === null) mem.set(f.id, f); return f; }
export async function remove(id) { mem.delete(id); await tx('readwrite', (s) => s.delete(id)); }

export const fingerprint = (kind, title) => (kind + '|' + String(title).toLowerCase().replace(/\d+/g, '#').replace(/[^a-z#]+/g, ' ').trim()).slice(0, 160);

const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const safePic = (p) => (typeof p === 'string' && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(p) ? p : '');

export function reportHtml(list, runs, meta) {
  const f = list.map((x, i) => `<section><h2>${i + 1}. [${esc(x.severity)}] ${esc(x.title)}</h2><p><b>${esc(x.kind)}</b> · task ${esc(x.task || 'none')} · filed by ${esc(x.assistant)} · ${esc(x.date)}${x.duplicateOf ? ' · seen before' : ''}</p>
<dl><dt>Expected</dt><dd>${esc(x.expected)}</dd><dt>Actual</dt><dd>${esc(x.actual)}</dd><dt>Steps</dt><dd><ol>${(x.steps || []).map((s) => '<li>' + esc(s) + '</li>').join('')}</ol></dd><dt>Suggested fix</dt><dd>${esc(x.suggested_fix)}</dd></dl>
${safePic(x.picture) ? `<img alt="Screen at the time of finding ${i + 1}" src="${safePic(x.picture)}">` : '<p>No picture.</p>'}</section>`).join('\n');
  const r = runs.map((x) => `<tr><td>${esc(x.task)}</td><td>${x.passed} of ${x.total}</td><td>${x.clicks}</td><td>${x.typed}</td><td>${x.modelCalls}</td><td>${x.seconds} s</td><td>${esc(x.date)}</td></tr>`).join('');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>AI-eye Visual Tester findings</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem}img{max-width:100%;border:1px solid #999}td,th{border:1px solid #999;padding:2px 8px}table{border-collapse:collapse}</style>
<h1>AI-eye Visual Tester findings</h1><p>${esc(meta)}. Made by an AI: read each finding before acting on it.</p>
<h2>Task runs</h2><table><tr><th>Task</th><th>Checks</th><th>Clicks</th><th>Typed</th><th>Direct model calls</th><th>Time</th><th>Date</th></tr>${r}</table>
${f || '<p>No findings.</p>'}</html>`;
}
