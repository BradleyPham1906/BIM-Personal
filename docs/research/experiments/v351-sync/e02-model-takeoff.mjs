// V351 e02: TakeoffCraft's own model takeoff (its shared lib/modeltakeoff, vendored in runtime/takeoffcraft-app) on BimCraft's
// own sample building. Does it give real rows for walls, doors and the classes the app's building drawing drops (H4), where do
// its numbers come from (the file's quantity sets or the shape), how long does a read take (H6), and does compare() name the
// rows that are gone after an edit (H5)? Data, not a suite. Run from any folder:
//   node e02-model-takeoff.mjs <repo root> [runs]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.argv[2];
const runs = Number(process.argv[3] || 3);
const D = path.join(root, 'runtime/takeoffcraft-app/0.13.0/assets/apps/takeoffcraft/0.13');
const imp = (p) => import(pathToFileURL(path.join(D, p)).href);
const WebIFC = await imp('ifc/api.js');
const { readModel } = await imp('modeltakeoff/read.js');
const { groupRows, quantitiesFile, compare } = await imp('modeltakeoff/rows.js');
const { t } = await imp('i18n.js');
const file = path.join(root, 'runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/samples/sample-house.ifc');
const bytes = new Uint8Array(fs.readFileSync(file));

const times = [];
let m = null;
for (let i = 0; i < runs; i++) {
  const t0 = performance.now();
  m = await readModel(WebIFC, bytes.slice(), {});
  times.push(Math.round(performance.now() - t0));
}
console.log('file:', path.basename(file), bytes.length, 'bytes; schema', m.schema, '; written by', m.project.application || '?');
console.log('read times (ms), ' + runs + ' runs, Node ' + process.version + ':', times.join(', '), '; booleans (openings cut):', m.booleans);
console.log('elements:', m.elements.length, '; storeys:', m.storeys.map((s) => s.name).join(', '));

// where each class's numbers come from: the file's own quantity sets, or the shape
const by = {};
for (const e of m.elements) {
  const c = by[e.cls] || (by[e.cls] = { n: 0, file: 0, shape: 0, size: 0, guid: 0 });
  c.n++;
  if (e.guid) c.guid++;
  if (e.size) c.size++;
  for (const k of Object.keys(e.q || {})) if (e.q[k]) c[e.q[k].from]++;
}
console.log('\nby class: elements, values from the file, from the shape, doors/windows with a size, with a GlobalId');
for (const [cls, c] of Object.entries(by).sort()) console.log('  ' + cls.padEnd(28), c.n, c.file, c.shape, c.size, c.guid);

const rows = groupRows(m, { by: 'type' });
const f = quantitiesFile(rows, { t, units: 'metric', project: 'Maple Street house', app: 'World BIM Platform', made: '2026-12-08T10:00:00Z' });
console.log('\nrows by type:', rows.length, '; items in the quantities file:', f.items.length);
for (const it of f.items.slice(0, 40)) console.log('  ' + it.key.padEnd(44) + ' ' + it.name + ' = ' + it.qty + ' ' + it.unit);
if (f.items.length > 40) console.log('  ... and', f.items.length - 40, 'more');

// an edit: every door taken out, as if deleted in the BIM mode, then compare() against the takeoff that has the first file
const existing = f.items.map((q) => ({ name: q.name, unit: q.unit, qty: q.qty, origin: { app: f.app, project: f.project, key: q.key } }));
const m2 = Object.assign({}, m, { elements: m.elements.filter((e) => e.cls !== 'IfcDoor') });
const f2 = quantitiesFile(groupRows(m2, { by: 'type' }), { t, units: 'metric', project: f.project, app: f.app, made: '2026-12-08T10:05:00Z' });
const c = compare(existing, f2);
console.log('\nafter taking the doors out: added', c.added, ', updated', c.updated, ', same', c.same, ', gone', c.gone.length);
for (const g of c.gone) console.log('  gone: ' + g);
