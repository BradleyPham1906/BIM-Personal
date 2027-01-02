/* V425 research: are the markups in a PDF that the Markup tab saved readable, whole, without MarkupCraft? Written with its own writer, read with pdf-lib alone. */
import fs from 'node:fs';
const R = new URL('../../../../runtime/markupcraft-app/0.16.0/assets/', import.meta.url), A = new URL('apps/markupcraft/0.16/', R);
const lib = await import(new URL('vendor/pdf-lib/' + fs.readdirSync(new URL('vendor/pdf-lib/', R))[0] + '/pdf-lib.esm.min.js', R));
const { writeMarkedUp } = await import(new URL('pdf-write.js', A)), { makeMarkup } = await import(new URL('model.js', A));
const src = await lib.PDFDocument.create(); const pg = src.addPage([612, 792]); pg.drawRectangle({ x: 50, y: 50, width: 200, height: 100 }); const bytes = await src.save();
const b = (o) => makeMarkup({ sheet: 's', author: 'A', status: 'Accepted', comment: 'why', replies: [{ id: 'r1', author: 'B', date: '2026-12-01T10:00:00Z', text: 'ok' }], ...o }), P = [[100, 100], [200, 100], [200, 180]];
const M = [b({ type: 'cloudrect', rect: [60, 60, 200, 160] }), b({ type: 'cloud', pts: P }), b({ type: 'callout', rect: [300, 300, 420, 340], pts: [[250, 250]], text: 'Look' }), b({ type: 'highlight', pts: P }), b({ type: 'pen', pts: P }),
  b({ type: 'note', pts: [[80, 300]], text: 'n' }), b({ type: 'stamp', rect: [300, 60, 420, 100], label: 'Approved' }), b({ type: 'measure', pts: [[10, 10], [110, 10]] }), b({ type: 'area', pts: P }), b({ type: 'rect', rect: [10, 400, 90, 450] }),
  b({ type: 'ellipse', rect: [10, 500, 90, 550] }), b({ type: 'line', pts: P.slice(0, 2) }), b({ type: 'arrow', pts: P.slice(0, 2) }), b({ type: 'polyline', pts: P }), b({ type: 'polygon', pts: P }), b({ type: 'text', rect: [200, 500, 300, 540], text: 'words' }),
  b({ type: 'angle', pts: P }), b({ type: 'count', pts: [[500, 500]], label: 'Doors' }), b({ type: 'count', pts: [[520, 500]], label: 'Doors' })];
const r = await writeMarkedUp(lib, bytes, { pages: [{ index: 0, key: 's', markups: M, cal: null }] }), out = r.bytes || r;
const doc = await lib.PDFDocument.load(out), got = [], N = lib.PDFName.of;
for (const p of doc.getPages()) { const L = p.node.Annots(); for (let i = 0; L && i < L.size(); i++) { const d = L.lookup(i), v = d.get(N('World BIM Platform')); got.push([String(d.get(N('Subtype'))), v ? JSON.parse(doc.context.lookup(v).decodeText()) : null, d.has(N('IRT'))]); } }
const whole = got.filter((g) => g[1]); console.log('written', M.length, 'annotations', got.length, 'with our record', whole.length, 'replies', got.filter((g) => g[2]).length);
console.log([...new Set(whole.map((g) => g[1].type + '=' + g[0]))].join(' ')); console.log(JSON.stringify(whole[0][1]).slice(0, 900)); console.log(JSON.stringify((whole.find((g) => /count/.test(JSON.stringify(g[1])))||[])[1]).slice(0, 500));
