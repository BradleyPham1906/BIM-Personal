/* V400: a Revit file (src/js/engine/io/revit-file.js): where it goes, what its window says, and the bundled reader on a file made here. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
import { revit } from './helpers/revit.mjs';
const E = loadEngine(), plain = (o) => JSON.parse(JSON.stringify(o));
const { readRevit } = await import('../../runtime/bimcraft-app/0.16.0/assets/apps/bimcraft/0.16/rvt-reader.js');

test('every kind of Revit file goes to its own window, not to Takeoff, which refuses it', () => {
  for (const k of ['rvt', 'rfa', 'rte', 'rft']) assert.deepEqual(plain(E.bimRouteTargets(E.bimRouteKind('A.' + k.toUpperCase(), ''))), ['revit']);
});
test('the release and the project are read; what Revit fills in by itself is left out', async () => {
  const f = revit({ release: 2024, project: { 'Project Name': 'Mill Street', 'Client Name': 'Owner', 'Project Address': 'Enter address here', 'Project Number': '24-07' }, links: 2 });
  const C = plain(E.bimRvtCard('Mill.rvt', await readRevit(f, 'Mill.rvt', { partial: true })));
  assert.deepEqual(C.rows, [['Kind', 'Project'], ['Saved in', 'Revit 2024'], ['Project', 'Mill Street'], ['Number', '24-07'], ['Linked files', '2, each to export on its own']]); assert.equal(C.cut, false); assert.match(C.steps[1], /Export, IFC/);
});
test('a file cut short says so; one that cannot be read still gets the way in', async () => {
  const f = revit({ release: 2025, project: { 'Project Name': 'Mill Street' } });
  const cut = await readRevit(f.subarray(0, f.length - 512), 'Mill.rvt', { partial: true }).catch((e) => (e.code === 'truncated' ? { partial: true } : null)); assert.equal(E.bimRvtCard('Mill.rvt', cut).cut, true);
  const C = plain(E.bimRvtCard('x.rfa', null)); assert.deepEqual(C.rows, [['Kind', 'Family']]); assert.equal(C.bad, true); assert.match(C.steps[0], /load the family/);
});
test('nothing written in the file becomes markup', () => {
  const C = E.bimRvtCard('a.rvt', { release: '2024', project: { groups: [{ params: [{ name: 'Project Name', value: '<img src=x onerror=alert(1)>' }] }] } });
  assert.doesNotMatch(E.bimRvtHtml('<b>.rvt', C, null), /<img|<b>/);
});
