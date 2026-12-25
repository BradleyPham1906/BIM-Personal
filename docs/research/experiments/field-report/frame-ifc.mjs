/* frame-ifc.mjs -- V363: writes tests/fixtures/ifc/v363_frame.ifc, a small steel frame the field report's tests use.
   Two bays by one (12 m x 5 m), 3.5 m high: six W12x35 columns, seven W16x31 beams, steel A992, millimetres, IFC4.
   The project carries BimCraft's analysis settings (CadCraft_Analysis.Settings, the JSON its frame panel writes:
   frame/frame-panel.js cleanAnalysis): a dead case (self weight and 5 kN/m on the long beams), a live case (10 kN/m on
   the long beams), ASCE 7 1.2D + 1.6L (strength) and D + L (service), AISC 360 checks in A992.
   GlobalIds are fixed (1Fr363 and a number), so the tests can name an element.
     node docs/research/experiments/field-report/frame-ifc.mjs   (writes the fixture, prints its GlobalIds) */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const A64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
let gn = 0;
const guid = () => { let n = ++gn, s = ''; while (n) { s = A64[n % 64] + s; n = Math.floor(n / 64); } return '1Fr363' + s.padStart(16, '0'); };
const L = [];
let id = 100;
const add = (t) => { id++; L.push('#' + id + '=' + t + ';'); return '#' + id; };
const f = (v) => (Number.isInteger(v) ? v + '.' : String(v));
const pt = (p) => add('IFCCARTESIANPOINT((' + p.map(f).join(',') + '))');
const dir = (d) => add('IFCDIRECTION((' + d.map(f).join(',') + '))');
const head = ['ISO-10303-21;', 'HEADER;', "FILE_DESCRIPTION(('ViewDefinition [ReferenceView]'),'2;1');",
  "FILE_NAME('v363_frame.ifc','2026-12-24T00:00:00',('World BIM Platform test fixture'),(''),'','','');", "FILE_SCHEMA(('IFC4'));", 'ENDSEC;', 'DATA;'];
const o3 = pt([0, 0, 0]), z = dir([0, 0, 1]), x = dir([1, 0, 0]), ax0 = add('IFCAXIS2PLACEMENT3D(' + o3 + ',' + z + ',' + x + ')');
const units = add('IFCUNITASSIGNMENT((' + [add('IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)'), add('IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)'),
  add('IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)'), add('IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)')].join(',') + '))');
const ctx = add("IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05," + ax0 + ',$)');
const body = add("IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*," + ctx + ',$,.MODEL_VIEW.,$)');
const projG = guid(), proj = add("IFCPROJECT('" + projG + "',$,'V363 frame',$,$,$,$,(" + ctx + '),' + units + ')');
const lpSite = add('IFCLOCALPLACEMENT($,' + ax0 + ')'), site = add("IFCSITE('" + guid() + "',$,'Site',$,$," + lpSite + ',$,$,.ELEMENT.,$,$,$,$,$)');
const lpBld = add('IFCLOCALPLACEMENT(' + lpSite + ',' + ax0 + ')'), bld = add("IFCBUILDING('" + guid() + "',$,'Frame',$,$," + lpBld + ',$,$,.ELEMENT.,$,$,$)');
const lpSt = add('IFCLOCALPLACEMENT(' + lpBld + ',' + ax0 + ')'), st = add("IFCBUILDINGSTOREY('" + guid() + "',$,'Level 1',$,$," + lpSt + ',$,$,.ELEMENT.,0.)');
add("IFCRELAGGREGATES('" + guid() + "',$,$,$," + proj + ',(' + site + '))');
add("IFCRELAGGREGATES('" + guid() + "',$,$,$," + site + ',(' + bld + '))');
add("IFCRELAGGREGATES('" + guid() + "',$,$,$," + bld + ',(' + st + '))');
const p2 = add('IFCAXIS2PLACEMENT2D(' + pt([0, 0]) + ',$)');
/* AISC W shapes as BimCraft's section table holds them (shapes/sections.js findSection, in mm): a name and sizes that match a
   row are read as rolled, which its AISC 360 checks need (analysis-bim.js rolledIShape) */
const colSec = add("IFCISHAPEPROFILEDEF(.AREA.,'W12X35'," + p2 + ',166.624,317.5,7.62,13.208,7.62,$,$)');
const bmSec = add("IFCISHAPEPROFILEDEF(.AREA.,'W16X31'," + p2 + ',140.462,403.86,6.985,11.176,10.211,$,$)');
const H = 3500, xs = [0, 6000, 12000], ys = [0, 5000], els = [], out = [];
const shape = (sec, depth) => add('IFCPRODUCTDEFINITIONSHAPE($,$,(' + add("IFCSHAPEREPRESENTATION(" + body + ",'Body','SweptSolid',(" +
  add('IFCEXTRUDEDAREASOLID(' + sec + ',' + ax0 + ',' + z + ',' + f(depth) + ')') + '))') + '))');
let nc = 0, nb = 0;
for (const yy of ys) for (const xx of xs) {
  const g = guid(), name = 'Column C' + (++nc);
  const lp = add('IFCLOCALPLACEMENT(' + lpSt + ',' + add('IFCAXIS2PLACEMENT3D(' + pt([xx, yy, 0]) + ',' + z + ',' + x + ')') + ')');
  els.push(add("IFCCOLUMN('" + g + "',$,'" + name + "',$,$," + lp + ',' + shape(colSec, H) + ',$,.COLUMN.)'));
  out.push({ guid: g, name, cls: 'IfcColumn', a: [xx, yy, 0], b: [xx, yy, H] });
}
const beams = [[[0, 0], [6000, 0]], [[6000, 0], [12000, 0]], [[0, 5000], [6000, 5000]], [[6000, 5000], [12000, 5000]],
  [[0, 0], [0, 5000]], [[6000, 0], [6000, 5000]], [[12000, 0], [12000, 5000]]];
for (const [a, b] of beams) {
  const g = guid(), name = 'Beam B' + (++nb), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  const lp = add('IFCLOCALPLACEMENT(' + lpSt + ',' + add('IFCAXIS2PLACEMENT3D(' + pt([a[0], a[1], H]) + ',' + dir([dx / len, dy / len, 0]) + ',' + dir([-dy / len, dx / len, 0]) + ')') + ')');
  els.push(add("IFCBEAM('" + g + "',$,'" + name + "',$,$," + lp + ',' + shape(bmSec, len) + ',$,.BEAM.)'));
  out.push({ guid: g, name, cls: 'IfcBeam', a: [a[0], a[1], H], b: [b[0], b[1], H] });
}
add("IFCRELCONTAINEDINSPATIALSTRUCTURE('" + guid() + "',$,$,$,(" + els.join(',') + '),' + st + ')');
add("IFCRELASSOCIATESMATERIAL('" + guid() + "',$,$,$,(" + els.join(',') + '),' + add("IFCMATERIAL('Steel A992',$,$)") + ')');
const longB = out.filter((e) => e.cls === 'IfcBeam' && e.a[1] === e.b[1]).map((e) => e.guid);
const settings = { bases: 'fixed', beamEnds: 'rigid', braces: 'pinned',
  cases: [{ id: 'D', name: 'Dead', kind: 'dead', selfWeight: 1, loads: longB.map((g) => ({ type: 'udl', member: g, dir: 'Z', w: -5 })) },
    { id: 'L', name: 'Live', kind: 'live', selfWeight: 0, loads: longB.map((g) => ({ type: 'udl', member: g, dir: 'Z', w: -10 })) }],
  combos: [{ id: 'S1', name: '1.2D + 1.6L', factors: [{ case: 'D', f: 1.2 }, { case: 'L', f: 1.6 }], limit: 'strength', clause: 'ASCE 7-16 2.3.1 (2)' },
    { id: 'V1', name: 'D + L', factors: [{ case: 'D', f: 1 }, { case: 'L', f: 1 }], limit: 'service', clause: 'ASCE 7-16 Appendix C' }],
  supports: [], ends: [], design: { code: 'asce-aisc', grade: 'A992', ky: 1, kz: 1, lbRatio: 1, deflLimit: 360 } };
const json = JSON.stringify(settings).replace(/\\/g, '\\\\').replace(/'/g, "''");
add("IFCRELDEFINESBYPROPERTIES('" + guid() + "',$,$,$,(" + proj + '),' + add("IFCPROPERTYSET('" + guid() + "',$,'CadCraft_Analysis',$,(" +
  add("IFCPROPERTYSINGLEVALUE('Settings',$,IFCTEXT('" + json + "'),$)") + '))') + ')');
const text = head.concat(L, ['ENDSEC;', 'END-ISO-10303-21;']).join('\n') + '\n';
const file = path.join(root, 'tests', 'fixtures', 'ifc', 'v363_frame.ifc');
fs.writeFileSync(file, text);
console.log('wrote ' + path.relative(root, file) + ', ' + text.length + ' bytes, project ' + projG);
for (const e of out) console.log(e.guid + '  ' + e.name + '  ' + JSON.stringify(e.a) + ' -> ' + JSON.stringify(e.b));
