/* SPDX-License-Identifier: Apache-2.0 */
// The plain scripted look (no AI). The function below is the same text as pageLook in tools/ai-visual-tester/look.mjs; bin/test-ai-eye.mjs fails when they differ.
/** Runs in the page. Returns raw findings (without severity: report.mjs adds it from CHECKS). Capped so a broken page cannot make a huge report. */
export function pageLook() {
  const out = [];
  const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null; const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return null; if (r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) return null; return r; };
  const name = (el) => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; else if (el.getAttribute('data-cmd')) s += '[data-cmd="' + el.getAttribute('data-cmd') + '"]'; else if (typeof el.className === 'string' && el.className.trim()) s += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.'); return s; };
  const add = (check, el, actual) => { if (out.filter((o) => o.check === check).length < 8) out.push({ check, where: name(el), actual }); };
  for (const img of document.images) if (vis(img) && img.complete && img.naturalWidth === 0) add('broken-image', img, 'picture did not load: ' + (img.getAttribute('src') || '').slice(0, 120));
  for (const b of document.querySelectorAll('button, [role=button], a.btn')) {
    if (!vis(b)) continue;
    { const r = b.getBoundingClientRect(), t = document.elementFromPoint ? document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))) : b; if (t && t !== b && !b.contains(t) && !t.contains(b)) continue; }   // clipped or covered: not on screen
    const label = (b.innerText || '').trim() || (b.textContent || '').trim() || b.getAttribute('aria-label') || b.getAttribute('title') || b.getAttribute('data-hint');
    if (!label) add('empty-button', b, 'a button with no name');
    const ic = b.querySelector('i[class*="bi-"]');
    if (ic && !(b.innerText || '').trim() && !(b.textContent || '').trim()) { const c = getComputedStyle(ic, '::before').content; if (!c || c === 'none' || c === 'normal' || c === '""') add('empty-button', b, 'an icon button whose icon draws nothing'); }
  }
  const leaves = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
  for (let n = walker.nextNode(); n && leaves.length < 400; n = walker.nextNode()) {
    if (['SCRIPT', 'STYLE', 'CANVAS', 'SVG', 'NOSCRIPT', 'OPTION'].includes(n.tagName.toUpperCase())) continue;
    const own = [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim().length > 1);
    if (!own) continue;
    const r = vis(n); if (!r) continue;
    { const d = n.closest && n.closest('details:not([open])'); if (d && !n.closest('summary')) continue; }   // a closed fold still has boxes, but nobody sees them
    // scrolled or folded away inside a panel: its centre is outside a box that hides what runs past it, so a person does not see it
    let away = false;
    for (let p = n.parentElement; p && p !== document.body && !away; p = p.parentElement) {
      const o = getComputedStyle(p); if (!/(auto|scroll|hidden|clip)/.test((o.overflowX || '') + ' ' + (o.overflowY || ''))) continue;
      const q = p.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      away = x < q.left || x > q.right || y < q.top || y > q.bottom;
    }
    if (away) continue;
    const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
    const top = document.elementFromPoint ? document.elementFromPoint(cx, cy) : n;
    if (top && top !== n && !n.contains(top) && !top.contains(n)) { if (top.closest && !leaves.some((l) => l.n === top)) { /* covered by something else: a hidden or clipped item, or a real cover; only the cover itself is reported below */ } continue; }
    leaves.push({ n, r });
    const s = getComputedStyle(n);
    if (n.scrollWidth > n.clientWidth + 2 && /hidden|clip/.test(s.overflowX) && s.textOverflow !== 'ellipsis' && n.clientWidth > 0 && !/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName)) add('clipped-text', n, 'text is ' + n.scrollWidth + ' px wide in a ' + n.clientWidth + ' px box: "' + n.textContent.trim().slice(0, 40) + '"');
  }
  for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) {
    const a = leaves[i], b = leaves[j];
    if (a.n.contains(b.n) || b.n.contains(a.n)) continue;
    const FLOAT = 'dialog, [role=dialog], [role=menu], [role=listbox], [role=tooltip], [popover], [aria-modal=true]';   // a pop-up covering the page is meant to
    if ((a.n.closest && a.n.closest(FLOAT)) || (b.n.closest && b.n.closest(FLOAT))) continue;
    const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (w <= 4 || h <= 4) continue;
    const ia = w * h, small = Math.min(a.r.width * a.r.height, b.r.width * b.r.height);
    if (ia / small > 0.3) add('overlap', a.n, '"' + a.n.textContent.trim().slice(0, 30) + '" overlaps "' + b.n.textContent.trim().slice(0, 30) + '" (' + name(b.n) + ')');
  }
  if (document.documentElement.scrollWidth > innerWidth + 2) add('page-overflow', document.documentElement, 'page is ' + document.documentElement.scrollWidth + ' px wide in a ' + innerWidth + ' px window');
  return out;
}
