// V329: the four bugs of docs/research/duplication-audit.md section 2 that were Claude's (2, 3, 4, 6)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();

test('bug 2: a history version keeps the building model as one of its parts', () => {
  const st = { objs: [], bimModel: { ifc: 'ISO-10303-21;', name: 'house', rev: 3 } };
  const keys = E.bimHistTreeOf(st).tree.map((r) => r[0]);
  assert.ok(keys.includes('@bimModel'), 'the tree has the building: ' + keys.join(' '));
});

test('bug 3: a typed building command maps back to its ribbon action, which the hub hands off', () => {
  assert.equal(E.bimCmdActOf('wall'), 'bim:wall');
  assert.equal(E.bimCmdActOf('gridline'), 'bim:grid');
  assert.equal(E.bimCmdActOf('join'), 'bim:mergewalls');
  assert.equal(E.bimCmdActOf('nosuchcommand'), null);
});

test('bug 4: grid, join walls, tag all rooms and classification are BimCraft\'s in the building', () => {
  const pairs = [['bim:grid', 'grid'], ['bim:joinwalls', 'wall.join'], ['bim:mergewalls', 'wall.join'],
    ['bim:tagallrooms', 'room.tagall'], ['bim:classification', 'classification']];
  for (const [act, cap] of pairs) {
    const m = E.HUB_MANIFESTS.find((x) => x.block === 'app' && x.act === act);
    assert.ok(m, act + ' is in the app manifest');
    assert.equal(m.cap, cap);
    assert.equal(E.hubPick(E.HUB_MANIFESTS, E.HUB_WINNERS, cap, 'building'), 'bimcraft', cap);
    assert.ok(E.HUB_MANIFESTS.find((x) => x.block === 'bimcraft' && x.cap === cap && x.press), cap + ' has a BimCraft button');
  }
});

test('bug 6: the site place as IfcCompoundPlaneAngleMeasure, every part with the sign', () => {
  assert.equal(E.bimCraftAppDms(52.5), '(52,30,0,0)');
  assert.equal(E.bimCraftAppDms(-33.8688), '(-33,-52,-7,-680000)');
  assert.equal(E.bimCraftAppDms(0), '(0,0,0,0)');
  const back = (s) => { const a = s.slice(1, -1).split(',').map(Number); return a[0] + a[1] / 60 + (a[2] + a[3] / 1e6) / 3600; };
  for (const d of [151.2093, -0.1276, 10.999999999, -179.5]) assert.ok(Math.abs(back(E.bimCraftAppDms(d)) - d) < 1e-9, String(d));
});

test('bug 6: the IFC sent to BIM carries the site place in its IfcSite, other attributes untouched', () => {
  const site = "#20=IFCSITE('0abc',#2,'Site, north (a)','it''s ok',$,#21,$,$,.ELEMENT.,$,$,$,$,$);";
  const ifc = 'DATA;\n#1=IFCPROJECT($);\n' + site + '\n#30=IFCBUILDING($);\nENDSEC;';
  const out = E.bimCraftAppSiteGeo(ifc, 51.5, -0.125);
  assert.equal(out, ifc.replace(".ELEMENT.,$,$,", '.ELEMENT.,(51,30,0,0),(0,-7,-30,0),'));
  const had = E.bimCraftAppSiteGeo(out, 10, 20);
  assert.match(had, /\.ELEMENT\.,\(10,0,0,0\),\(20,0,0,0\),\$,\$,\$\);/);
  assert.equal(E.bimCraftAppSiteGeo('#1=IFCPROJECT($);', 1, 2), '#1=IFCPROJECT($);');
  assert.equal(E.bimCraftAppSiteGeo(ifc, NaN, 2), ifc);
});
