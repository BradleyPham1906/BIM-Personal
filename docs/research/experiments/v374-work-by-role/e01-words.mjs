/* e01-words.mjs -- V374: what Find a tool answers to the words each role would type. The shipped build, served, a project open.
     node docs/research/experiments/v374-work-by-role/e01-words.mjs > e01-result.txt
   It prints the first three answers and how many there are; whether an answer is right is read by a person (research note, part 2). */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright'), root = path.resolve(import.meta.dirname, '../../../..');
const WORDS = {
  architect: ['wall', 'door', 'stairs', 'elevation', 'floor plan', 'section', 'room area', 'render', 'print', 'title block', 'north arrow', 'zoning', 'setback', 'sun study'],
  structural: ['beam', 'column', 'steel connection', 'rebar', 'footing', 'load', 'moment', 'retaining wall', 'pile', 'truss', 'deflection', 'base plate'],
  civil: ['grading', 'contour', 'cut and fill', 'earthwork', 'road', 'alignment', 'storm drain', 'manhole', 'pipe', 'parking', 'culvert', 'curb', 'detention pond'],
  geotechnical: ['boring', 'borehole', 'soil', 'bearing capacity', 'slope stability', 'settlement', 'groundwater'],
  survey: ['survey points', 'traverse', 'benchmark', 'property line', 'point cloud', 'coordinates'],
  mep: ['duct', 'electrical', 'outlet', 'light fixture', 'plumbing', 'hvac', 'sprinkler', 'panel schedule', 'heat load'],
  site: ['punch list', 'daily log', 'daily report', 'photo', 'rfi', 'measure', 'as-built', 'checklist', 'safety', 'snag'],
  manager: ['cost', 'estimate', 'quantity takeoff', 'price', 'schedule', 'gantt', 'submittal', 'change order', 'meeting', 'task', 'issue', 'transmittal', 'clash', 'compare revisions'],
};
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const b = await chromium.launch(), page = await b.newPage(); await page.goto('http://127.0.0.1:' + srv.address().port + '/canvas_v10.html'); await page.waitForTimeout(2000);
const all = await page.evaluate(() => { const L = window.__a3dCommandSearch('', 0), n = {}; L.forEach((x) => { const k = x.kind === 'craft' ? x.id.split(':')[1] : 'app'; n[k] = (n[k] || 0) + 1; }); return n; });
console.log('In the search: ' + JSON.stringify(all));
let none = 0, sum = 0;
for (const [role, L] of Object.entries(WORDS)) { console.log('\n' + role); for (const w of L) { const r = await page.evaluate((q) => window.__a3dCommandSearch(q, 0).map((x) => x.name + ' [' + (x.kind === 'craft' ? x.id.split(':')[1] : 'app') + ']' + (x.off ? ' off' : '') + (x.typo ? ' typo' : '')), w); sum++; if (!r.length) none++; console.log('  ' + w.padEnd(20) + String(r.length).padStart(4) + '  ' + r.slice(0, 3).join(' | ')); } }
console.log('\n' + none + ' of ' + sum + ' find nothing'); await b.close(); srv.close();
