// V345 experiment (docs/research/research-one-project-file.md): each sister app's own Save collected and opened again in a fresh page.
// Serve the repository at 127.0.0.1:8765 (python3 -m http.server 8765), then: node docs/research/experiments/<this file>
import { createRequire } from 'node:module'; const require=createRequire(import.meta.url); const { chromium } = createRequire('/home/user/BIM-Personal/tests/e2e/')('playwright');
const base = 'http://127.0.0.1:8765/runtime/';
const apps=['markupcraft']; const PDF=require('fs').readFileSync(new URL('../../../runtime/markupcraft-app/0.12.1/assets/apps/markupcraft/0.12.1/samples/markupcraft-sample.pdf', import.meta.url)).toString('base64');
const b = await chromium.launch();
async function open(a) {
  const ctx = await b.newContext(); const p = await ctx.newPage(); p._errs = [];
  p.on('pageerror', e => p._errs.push(String(e)));
  await p.goto(base + a + '-app/0.12.1/index.html');
  await p.waitForFunction((a) => !!window[a], a, { timeout: 30000 }); await p.waitForTimeout(1200);
  return p;
}
const CAP = async ([a]) => {
  const m = await import(new URL('assets/apps/' + a + '/0.12.1/host.js', location.href).href); const H = m.getHost({ app: a });
  const got = []; const o1 = H.control.files.takeSave, o2 = H.download;
  H.control.files.takeSave = async (data, name) => { got.push({ data, name }); return { ok: true, how: 'written', name, path: null }; };
  H.download = (data, name) => { got.push({ data, name }); };
  const pend=[]; const catcher=(e)=>{const t=e.target; if(t&&t.tagName==='A'&&t.hasAttribute('download')){e.preventDefault(); pend.push(fetch(t.href).then(r=>r.blob()).then(bl=>got.push({data:bl,name:t.getAttribute('download')})));}}; document.addEventListener('click',catcher,true);
  try {
    if (a === 'civilcraft') got.push({ data: JSON.stringify(window.civilcraft.project.toJSON()), name: 'x.civilcraft.json' });
    else if (a === 'markupcraft') await window.markupcraft.saveFiles('all');
    else document.dispatchEvent(new KeyboardEvent('keydown', { key: 's', code: 'KeyS', ctrlKey: true, bubbles: true }));
    for (let i = 0; i < 80 && !got.length && !pend.length; i++) await new Promise(r => setTimeout(r, 100));
    await new Promise(r => setTimeout(r, 300)); await Promise.all(pend);
  } finally { document.removeEventListener('click',catcher,true); H.control.files.takeSave = o1; H.download = o2; }
  const out = [];
  for (const g of got) { let d = g.data; if (typeof d === 'string') d = new TextEncoder().encode(d); else if (d instanceof Blob) d = new Uint8Array(await d.arrayBuffer()); else if (d instanceof ArrayBuffer) d = new Uint8Array(d); else d = new Uint8Array(d.buffer, d.byteOffset, d.byteLength); out.push({ name: g.name, b64: btoa(Array.from(d, c => String.fromCharCode(c)).join('')) }); }
  return out;
};
const DELIVER = async ([a, files]) => {
  const m = await import(new URL('assets/apps/' + a + '/0.12.1/host.js', location.href).href); const H = m.getHost({ app: a });
  const hf = files.map((f) => { const u = Uint8Array.from(atob(f.b64), c => c.charCodeAt(0)); const file = new File([u], f.name); return { id: 'x' + Math.random(), name: f.name, size: u.length, lastModified: Date.now(), type: '', path: null, handle: null, writable: false, file: async () => file, bytes: async () => u, text: async () => new TextDecoder().decode(u) }; });
  const r = await Promise.allSettled(H.openHandlers.map((fn) => fn(hf)));
  return r.map(x => x.status + (x.reason ? ':' + x.reason : ''));
};
const MARK = { // make a change so the file has content
  detailcraft: () => window.detailcraft.model.change('t', (tx) => { tx.addMember({ kind: 'column', profile: 'W8x31', start: [0,0,0], end: [0,0,3000] }); }),
  modelcraft: () => null, cadcraft: () => null, partcraft: () => null, takeoffcraft: () => null, civilcraft: () => null,
  markupcraft: async () => { /* open a 1-page pdf */ const pdf = '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 100]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF'; await window.markupcraft.openFiles([new File([pdf], 'sheet.pdf', { type: 'application/pdf' })]); },
};
for (const a of apps) {
  try {
    const p1 = await open(a); await p1.evaluate(async (b64)=>{const u=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)); await window.markupcraft.openFiles([new File([u],'sheet.pdf',{type:'application/pdf'})]); for(let i=0;i<100&&!window.markupcraft.files.length;i++) await new Promise(r=>setTimeout(r,100)); return window.markupcraft.files.length;}, PDF).then(n=>console.log(' opened',n)).catch(e => console.log(' mark', a, String(e).slice(0, 120))); await p1.waitForTimeout(800);
    const c1 = await p1.evaluate(CAP, [a]);
    const p2 = await open(a); const d = await p2.evaluate(DELIVER, [a, c1]); await p2.waitForTimeout(4000);
    const c2 = await p2.evaluate(CAP, [a]);
    const extra = a === 'markupcraft' ? await p2.evaluate(() => window.markupcraft.files.length+' files '+window.markupcraft.sheets.length+' sheets') : a === 'detailcraft' ? await p2.evaluate(() => window.detailcraft.model.state.members.length) : '';
    console.log(a, JSON.stringify(c1.map(f => f.name + ':' + f.b64.length)), '->', d.join(','), JSON.stringify(c2.map(f => f.name + ':' + f.b64.length)), extra, p1._errs.concat(p2._errs).slice(0, 2).join(' | ').slice(0, 300));
  } catch (e) { console.log(a, 'ERR', String(e).slice(0, 200)); }
}
await b.close();
