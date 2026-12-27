/* e01: what a live session would have to carry. A project's envelope, one object, and what a move, a push and a storey change alter, in bytes of JSON
   and deflated. Changes nothing.   node docs/research/experiments/live-editing/e01_sizes.mjs */
import zlib from 'node:zlib'; import { open, w } from '../giraffe-snaptrude/common.mjs';
const z = (s) => zlib.deflateRawSync(Buffer.from(s)).length, row = (n, s) => console.log(n.padEnd(46) + String(s.length).padStart(9) + String(z(s)).padStart(9));
const { page: p, close } = await open(); console.log('what'.padEnd(46) + '    JSON'.padStart(9) + ' deflated');
const objs = () => p.evaluate(() => Object.fromEntries(window.__a3dState().objs.map((o) => [o.id, JSON.stringify(window.__a3dObjSnapshot(o.id))])));
const step = async (k) => { await p.locator('#a3d-path [data-pa="' + k + '"]').click(); await w(350); };
const diff = (a, b) => { const out = []; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k]) { if (!b[k]) { out.push([k, null]); continue; } const x = a[k] ? JSON.parse(a[k]) : {}, y = JSON.parse(b[k]), d = {}; for (const f of Object.keys(y)) if (JSON.stringify(x[f]) !== JSON.stringify(y[f])) d[f] = y[f]; out.push([k, d]); } return JSON.stringify(out); };
await step('mass'); await p.locator('#a3d-pacard button', { hasText: 'Mixed use' }).first().click(); await w(900); await p.keyboard.press('Escape');
let a = await objs(), ids = Object.keys(a).filter((k) => JSON.parse(a[k]).t === 'solid'); row('one mass', a[ids[0]]);
await p.evaluate((i) => { window.__a3dSelectFor([i]); window.__a3dTestObjSet(i, 'pos', [6.25, 0, 3.1]); }, ids[1]); let b = await objs(); row('moved: the properties that changed', diff(a, b));
await p.evaluate((i) => { const o = window.__a3dObjSnapshot(i), m = o.mesh, t = Math.max(...m.v.map((v) => v[1])); m.v = m.v.map((v) => (v[1] > t - 1e-6 ? [v[0], v[1] + 3, v[2]] : v)); window.__a3dTestObjSet(i, 'mesh', m); }, ids[1]); a = await objs(); row('made a storey higher: what changed', diff(b, a));
await step('building'); await p.locator('#a3d-pacard button', { hasText: 'Make building' }).click(); for (let i = 0; i < 80 && !(await p.evaluate(() => window.__a3dPath.facts().p.building)); i++) { const d = p.locator('#a3d-filedlg .a3d-btn-pri'); if (await d.count()) await d.first().click().catch(() => 0); await w(500); }
b = await objs(); console.log('objects once it is a building: ' + Object.keys(b).length); row('all its objects', JSON.stringify(b)); const L = Object.values(b).sort((x, y) => x.length - y.length); row('the middle one of them', L[L.length >> 1]); row('the largest', L[L.length - 1]); row('made into a building: what changed', diff(a, b));
row('a pointer: who, where, what is chosen', JSON.stringify({ u: 7, p: [123.45, 0, -67.89], s: [ids[0]] })); await close(); process.exit(0);
