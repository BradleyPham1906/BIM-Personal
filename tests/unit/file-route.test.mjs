// V347a: open any file (io/file-route.js): a file's kind, the apps that read it, and that each sister app's list is
// what its own page's Open takes
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const APP = { civil: 'civilcraft', cad: 'cadcraft', parts: 'partcraft', takeoff: 'takeoffcraft', markup: 'markupcraft', model: 'modelcraft', detail: 'detailcraft' };
const page = (app) => { const d = new URL('../../runtime/' + app + '-app/', import.meta.url); const v = fs.readdirSync(d).filter((x) => /^\d/.test(x)).sort().pop(); return fs.readFileSync(new URL(v + '/index.html', d), 'utf8'); };

test('a file\'s kind: by its name, and for JSON by what it starts with', () => {
  assert.strictEqual(E.bimRouteKind('House.acad3d.json', ''), 'project');
  assert.strictEqual(E.bimRouteKind('x.json', '{"app":"acad3d-project","formatVersion":2'), 'project');
  assert.strictEqual(E.bimRouteKind('House.acad3d.json.gz', ''), 'project');
  assert.strictEqual(E.bimRouteKind('site.civilcraft.json', '{'), 'civilcraft');
  assert.strictEqual(E.bimRouteKind('a.city.json', '{'), 'cityjson');
  assert.strictEqual(E.bimRouteKind('a.json', '{"type":"FeatureCollection"'), 'geojson');
  assert.strictEqual(E.bimRouteKind('Plan.DWG', ''), 'dwg');
  assert.strictEqual(E.bimRouteKind('noext', ''), '');
});
test('a file one app owns goes there; a shared one lists every app that reads it, the last choice first', () => {
  assert.deepStrictEqual(E.bimRouteTargets('project'), ['project']);
  assert.deepStrictEqual(E.bimRouteTargets('detailcraft'), ['detail']);
  assert.deepStrictEqual(E.bimRouteTargets('bcf'), ['markup', 'field'], 'V363: Markup and the Field report both read BCF');
  assert.deepStrictEqual(E.bimRouteTargets('bcfzip', 'field'), ['field', 'markup']);
  assert.deepStrictEqual(E.bimRouteTargets('dwg'), ['app', 'civil', 'cad', 'takeoff', 'model']);
  assert.deepStrictEqual(E.bimRouteTargets('dwg', 'cad'), ['cad', 'app', 'civil', 'takeoff', 'model']);
  assert.deepStrictEqual(E.bimRouteTargets('pdf'), ['sheets', 'civil', 'takeoff', 'markup'], 'V424: a PDF\'s pages can be sheets');
  assert.deepStrictEqual(E.bimRouteTargets('ifc', 'gone'), ['app', 'civil', 'takeoff', 'detail']);
  assert.deepStrictEqual(E.bimRouteTargets('zzz'), []);
});
test('each sister app\'s list is what its own page\'s Open takes', () => {
  for (const [tab, app] of Object.entries(APP)) {
    const acc = (page(app).match(/accept="[^"]*"/g) || []).join(',').toLowerCase();
    for (const ext of E.BIM_ROUTE_READS[tab]) if (ext === 'partcraft') assert.ok(acc.includes('.json'), 'a .partcraft.json is a .json to its page'); else assert.ok(acc.includes('.' + ext + ',') || acc.includes('.' + ext + '"'), tab + ' .' + ext);
  }
});
test('the app\'s own list is what its import reads', () => {
  const src = fs.readFileSync(new URL('../../src/js/engine/io/import-entry.js', import.meta.url), 'utf8');
  for (const ext of E.BIM_ROUTE_READS.app) assert.ok(src.includes("ext==='" + ext + "'"), '.' + ext);
});
