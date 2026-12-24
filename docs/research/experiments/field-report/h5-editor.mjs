/* h5-editor.mjs -- V363, H5 through BimCraft's own editor: does an element keep its GlobalId when BimCraft edits the model
   and saves it as IFC? BimCraft's IfcEditor (ifc-edit.js, the editor behind the BIM mode's Save as IFC, which the Bring
   button catches) is run here unchanged, with no page, on tests/fixtures/ifc/v363_frame.ifc: Column C1 renamed, beam B2
   deleted, the analysis settings written again (a property set on the project, as the Analysis tab writes it), then
   save(), the bytes opened again by a fresh engine, and every element's GlobalId compared.
   (BimCraft's Move takes only its own walls, floors, columns, stairs and placed items, h5-globalids.mjs, so the fixture's
   I-section members are edited here through the paths that take any element.)
     node docs/research/experiments/field-report/h5-editor.mjs */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const B = path.join(root, 'runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/');
const imp = (p) => import('file://' + B + p);
const W = await imp('ifc/api.js');
const { IfcModel } = await imp('ifc-model.js');
const { IfcEditor } = await imp('ifc-edit.js');
const { writeAnalysis, readAnalysis } = await imp('analysis-bim.js');
const bytes = new Uint8Array(fs.readFileSync(path.join(root, 'tests/fixtures/ifc/v363_frame.ifc')));
const list = (api, mid) => {
  const out = new Map();
  for (const code of [W.IFCCOLUMN, W.IFCBEAM]) { const v = api.GetLineIDsWithType(mid, code); for (let i = 0; i < v.size(); i++) { const l = api.GetLine(mid, v.get(i), false); out.set(l.GlobalId.value, { id: v.get(i), name: l.Name && l.Name.value }); } }
  return out;
};
const model = await IfcModel.create(W, null);
await model.load(bytes, () => {}, { worker: false });
const ed = new IfcEditor(W, model);
const before = list(ed.api, ed.mid);
const byName = (n) => [...before].find(([, e]) => e.name === n);
const [gC1, c1] = byName('Column C1'), [gB2, b2] = byName('Beam B2');
ed.setAttribute(c1.id, 'Name', 'Column C1 (checked on site)');
const rem = ed.removeElements([b2.id], { label: 'delete B2' });
const A = readAnalysis(W, ed.api, ed.mid);
A.cases[1].loads.push({ type: 'udl', member: gC1, dir: 'X', w: 1 });
ed.modelChange(writeAnalysis(JSON.stringify(A)), { label: 'analysis' });
const saved = ed.save();
const api2 = new W.IfcAPI(); await api2.Init();
const mid2 = api2.OpenModel(saved, { COORDINATE_TO_ORIGIN: true });
const after = list(api2, mid2);
const kept = [...before.keys()].filter((g) => after.has(g));
console.log('edits: C1 renamed, B2 removed (' + JSON.stringify(rem && rem.removed ? rem.removed.length : rem) + '), analysis settings written again; saved ' + saved.length + ' bytes');
console.log('before ' + before.size + ' members, after ' + after.size + '; GlobalIds kept ' + kept.length + ' (every one but B2: ' + (kept.length === before.size - 1 && !after.has(gB2)) + ')');
console.log('C1 after: ' + JSON.stringify(after.get(gC1)) + ' (same GlobalId ' + gC1 + ', express id ' + c1.id + ' -> ' + (after.get(gC1) || {}).id + ')');
console.log('express ids that changed: ' + [...before].filter(([g, e]) => after.has(g) && after.get(g).id !== e.id).length);
const A2 = readAnalysis(W, api2, mid2);
console.log('settings read back: live loads ' + A2.cases[1].loads.length + ' (was ' + (A.cases[1].loads.length - 1) + ' + 1), the new one on ' + A2.cases[1].loads[A2.cases[1].loads.length - 1].member);
