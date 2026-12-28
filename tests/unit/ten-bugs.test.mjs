// V413 (docs/work-orders/v413/SPEC.md): the ten faults of the full regression, the parts that need no page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine(), read = (f) => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('the version the app says is the newest phase of the engineering log', () => {
  const all = [...read('docs/dev/canvas_v10_STATUS.md').matchAll(/^## Phase \d+ \(V(\d+)\).*\((\d{4}-\d\d-\d\d)\)/gm)].map((m) => [+m[1], m[2]]);
  const top = all.reduce((a, b) => (b[0] > a[0] ? b : a));
  assert.deepEqual([E.BIM_APP_VERSION.v, E.BIM_APP_VERSION.date], ['V' + top[0], top[1]]);
});

test('the guide\'s command list is this version\'s: python3 tools/dump_catalog.py, then tools/build_docs.py', () => {
  assert.equal(JSON.parse(read('docs/data/catalog.json')).version.v, E.BIM_APP_VERSION.v);
});

test('a shaped roof has its rise back, and a lidar plane its own fit', () => {
  const P = [[0, 0], [10, 0], [10, 6], [0, 6]], n = { gabled: 2, hipped: 4, pyramidal: 4, skillion: 1 };
  for (const shape of Object.keys(n)) {
    const r = E.bimOsmRoof(P, { 'roof:shape': shape, 'roof:height': '3' }, 0, 8, 'height'), H = r.mesh.v.map((v) => v[1]);
    assert.equal(r.info.faces, n[shape], shape); assert.ok(Math.abs(Math.max(...H) - 8) < 1e-6, shape + ' reaches its top'); assert.ok(H.some((h) => Math.abs(h - 5) < 1e-6), shape + ' has eaves');
  }
  const p = E.bimRoofPlane([[0, 0, 0], [1, 0, 1], [0, 1, 0], [1, 1, 1]]);
  assert.ok(p, 'the lidar one fits points');
});

test('a new project nobody worked on is empty, and work kept beside the model is not', () => {
  const made = () => ({ objs: [], grids: [], sheets: [], views: [], levels: [{}], layers: [{}], buildings: [{}], classifications: [], dataFeatures: {}, resultLayers: [], counts: {},
    site: { name: 'Site', diag: { runs: {}, layers: {} } }, titleBlock: { project: 'Project12', client: '', drawnBy: '', checkedBy: '' }, history: { v: 1, head: null, commits: [], blobs: {}, branches: { main: null }, branch: 'main' },
    pres: { boards: [], order: [] }, sheet: { cells: {}, aliases: {}, binds: [] }, bimModel: null, crafts: null, workflow: null, splats: [], proforma: { lines: [], opex: null, cap: null, costs: [] },
    field: { decl: 0, sights: [], steps: [] }, freport: { v: 1, pid: 'x', items: [], days: [], edits: [], struct: null, merge: null }, sdkApps: [], acl: [], tiles: [], matCards: [] });
  assert.equal(E.bimRecordEmpty(made()), true);
  for (const [what, change] of [
    ['its own name', (r) => { r.titleBlock.project = 'Project Tower'; }], ['a building in Building', (r) => { r.bimModel = { ifc: 'a' }; }], ['a sister app\'s work', (r) => { r.crafts = { cad: 'a' }; }],
    ['a note', (r) => { r.workflow = { notes: [{ id: 'n' }] }; }], ['a cost', (r) => { r.proforma.costs.push({ id: 'c' }); }], ['a site report', (r) => { r.freport.items.push({ id: 'i' }); }],
    ['a sight', (r) => { r.field.sights.push({ id: 's' }); }], ['a cell', (r) => { r.sheet.cells.A1 = '1'; }], ['a drainage run', (r) => { r.site.diag.runs.a = { v: 1 }; }], ['a map layer', (r) => { r.tiles.push({ id: 't' }); }],
  ]) { const r = made(); change(r); assert.equal(E.bimRecordEmpty(r), false, what); }
});

test('Join is the drawing\'s own for lines, and Building\'s for its walls', () => {
  const line = (id) => ({ id, t: 'sketch', closed: false, pts: [[0, 0], [1, 0]] }), box = (id) => ({ id, t: 'box' });
  E.A3D.objs = [line('a'), line('b'), box('m')];
  const sel = (...ids) => { E.A3D.selSet = ids; E.A3D.sel = ids[0] || null; return E.bimJoinOurs(); };
  assert.equal(sel('a', 'b'), true, 'two lines'); assert.equal(sel('a'), true, 'one line: told what it needs'); assert.equal(sel(), false, 'nothing: Building\'s wall join, as before');
  assert.equal(sel('m'), false, 'a building goes to Building');
});

test('a schedule\'s columns are as wide as their text and stay on the sheet', () => {
  const sum = (L) => L.cols.reduce((s, c) => s + c.w, 0);
  let L = E.bimScCols([50, 30, 90], 260, 0.7);
  assert.equal(L.k, 1); assert.ok(Math.abs(sum(L) - 260) < 1e-9); L.cols.forEach((c, i) => assert.ok(c.w >= [50, 30, 90][i])); assert.equal(L.cols[2].x, L.cols[0].w + L.cols[1].w);
  L = E.bimScCols([100, 100, 200], 320, 0.7); assert.equal(L.k, 0.8); assert.ok(Math.abs(sum(L) - 320) < 1e-9); L.cols.forEach((c, i) => assert.ok(c.w >= [100, 100, 200][i] * L.k - 1e-9));
  L = E.bimScCols([100, 300], 100, 0.7); assert.equal(L.k, 0.7); assert.ok(Math.abs(sum(L) - 100) < 1e-9, 'too narrow for all of it: nothing runs off');
  const len = (t) => t.length; assert.equal(E.bimScCut('Occupant Load', 20, len), 'Occupant Load'); assert.equal(E.bimScCut('Occupant Load', 8, len), 'Occupan\u2026');
});
