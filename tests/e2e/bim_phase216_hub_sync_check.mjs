/* bim_phase216_hub_sync_check.mjs -- V216 browser check: Manage, Share & Sync (history/hub-sync.js) against an in-memory
   GitHub (refs, commits, trees, blobs; the branch moves only forward): push, their change taken, a moved branch compared
   first, a delete against a change decided, a broken reference fixed, the token never saved.
     node tests/e2e/bim_phase216_hub_sync_check.mjs
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const errs = [];
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
import crypto from 'node:crypto';
/* the in-memory repository */
const G = { blobs: {}, trees: {}, commits: {}, refs: {}, auth: [], patches: 0 };
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex');
const putBlob = (c) => { const s = sha('blob ' + c); G.blobs[s] = c; return s; };
const putTree = (map) => { const s = sha('tree ' + JSON.stringify(Object.entries(map).sort())); G.trees[s] = map; return s; };
const putCommit = (tree, parents, message) => { const s = sha('commit ' + tree + parents.join() + message + Math.random()); G.commits[s] = { tree, parents, message }; return s; };
G.refs.main = putCommit(putTree({ 'README.md': putBlob('# shared\n') }), [], 'first');
const files = () => { const t = G.trees[G.commits[G.refs.main].tree], o = {}; for (const p in t) o[p] = G.blobs[t[p]]; return o; };
/* another person's commit: change, add or delete files by path */
const theirCommit = (edit) => { const t = { ...G.trees[G.commits[G.refs.main].tree] }; for (const [p, c] of Object.entries(edit)) { if (c === null) delete t[p]; else t[p] = putBlob(c); } G.refs.main = putCommit(putTree(t), [G.refs.main], 'theirs'); };
const isAncestor = (a, b) => { const q = [b]; while (q.length) { const c = q.shift(); if (c === a) return true; q.push(...(G.commits[c] ? G.commits[c].parents : [])); } return false; };
const api = async (route) => {
  const req = route.request(), u = new URL(req.url()), p = u.pathname.replace(/^\/repos\/acme\/proj/, ''), m = req.method();
  G.auth.push(req.headers()['authorization'] || '');
  const send = (status, body) => route.fulfill({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });
  if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' } });
  const body = req.postData() ? JSON.parse(req.postData()) : null;
  let r;
  if (m === 'GET' && (r = p.match(/^\/git\/ref\/heads\/(.+)$/))) return G.refs[r[1]] ? send(200, { object: { sha: G.refs[r[1]] } }) : send(404, { message: 'Not Found' });
  if (m === 'GET' && (r = p.match(/^\/git\/commits\/(\w+)$/))) return send(200, { sha: r[1], tree: { sha: G.commits[r[1]].tree } });
  if (m === 'GET' && (r = p.match(/^\/git\/trees\/(\w+)$/))) return send(200, { truncated: false, tree: Object.entries(G.trees[r[1]]).map(([path, s]) => ({ path, type: 'blob', sha: s })) });
  if (m === 'GET' && (r = p.match(/^\/git\/blobs\/(\w+)$/))) return send(200, { encoding: 'base64', content: Buffer.from(G.blobs[r[1]], 'utf8').toString('base64') });
  if (m === 'POST' && p === '/git/trees') { const t = { ...G.trees[body.base_tree] }; for (const e of body.tree) { if (e.sha === null) delete t[e.path]; else t[e.path] = e.content !== undefined ? putBlob(e.content) : e.sha; } return send(201, { sha: putTree(t) }); }
  if (m === 'POST' && p === '/git/commits') return send(201, { sha: putCommit(body.tree, body.parents, body.message) });
  if (m === 'PATCH' && (r = p.match(/^\/git\/refs\/heads\/(.+)$/))) { G.patches++; if (body.force !== false || !isAncestor(G.refs[r[1]], body.sha)) return send(422, { message: 'Update is not a fast forward' }); G.refs[r[1]] = body.sha; return send(200, { object: { sha: body.sha } }); }
  return send(404, { message: 'Not Found ' + m + ' ' + p });
};
await page.route('https://api.github.com/**', api);
const boot = async () => {
  await page.goto(base + '/canvas_v10.html');
  await page.waitForFunction(() => window.__a3dHubSync && window.__a3dCurvedWall && window.__a3dDoorAt && window.__a3dAdd && window.__a3dRunAct && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V216 check, Chromium ' + browser.version());
await boot();
const H = (f, ...a) => page.evaluate(([f, a]) => window.__a3dHubSync[f](...a), [f, a]);
const objs = () => page.evaluate(() => window.__a3dState().objs);

// 1. the ribbon opens the panel; a push needs a repository and a token
await page.evaluate(() => window.__a3dRunAct('bim:hubsync'));
ck(await page.locator('#a3d-hub').isVisible(), 'Manage, Share & Sync opens the panel');
ck(await H('push') === false && /repository/.test(await H('msg')), 'a push without a repository is refused, with the reason');
await H('set', 'owner', 'acme'); await H('set', 'repo', 'proj');
ck(await H('push') === false && /token/.test(await H('msg')), 'a push without a token is refused');
await H('set', 'token', 'test-token-1');

// 2. the first push: one file per element, project.json and manifest.json, one commit
const wall = await page.evaluate(() => window.__a3dCurvedWall([[0, 0], [10, 0]], [0], 0.2, 3, 'center', false));
const box = await page.evaluate(() => { window.__a3dAdd('box', { Length: 4, Width: 4, Height: 2 }); return window.__a3dState().objs.slice(-1)[0].id; });
ck(await H('push') === true, 'the first push succeeds: ' + await H('msg'));
let F = files();
const man = JSON.parse(F['manifest.json']);
ck(Object.keys(F).some((p) => p.startsWith('elements/') && p.endsWith('/' + wall + '.json')) && Object.keys(F).some((p) => p.endsWith('/' + box + '.json')), 'each element is its own file');
ck(F['project.json'] && man.schema === 1 && man.elements[wall] && man.elements._project, 'project.json and the manifest with each hash');
ck(G.auth.every((a) => a === 'Bearer test-token-1'), 'every request carries the token');
ck(!(await page.evaluate(() => JSON.stringify(window.__a3dState()) + window.__a3dHubSync.saved())).includes('test-token-1') && (await H('saved')).includes('"repo":"proj"'), 'the repository is saved with the project, the token is not');
ck(await H('push') === true && /nothing to push/.test(await H('msg')), 'a second push with no change writes nothing');

// 3. they change the box; we add a box: our push compares first, takes theirs, keeps ours
const boxPath = Object.keys(F).find((p) => p.endsWith('/' + box + '.json'));
const theirBox = JSON.parse(F[boxPath]); theirBox.prm.Height = 5; theirBox.name = 'Their box';
const m2 = JSON.parse(F['manifest.json']);
const tf = await H('file', theirBox); m2.elements[box] = tf.hash;
theirCommit({ [boxPath]: tf.text, 'manifest.json': JSON.stringify(m2) + '\n' });
const box2 = await page.evaluate(() => { window.__a3dAdd('cyl', {}); return window.__a3dState().objs.slice(-1)[0].id; });
await H('push');
let M = await H('merge');
ck(M && M.taken.includes(box) && M.conflicts.length === 0 && M.orphans.length === 0, 'the moved branch is compared, not overwritten: their box taken, no conflict');
ck(G.patches === 1, 'no ref update was tried over their commit');
ck(await H('apply') === true, 'the merge is applied');
let O = await objs();
ck(O.find((o) => o.id === box).name === 'Their box' && O.find((o) => o.id === box).prm.Height === 5 && O.some((o) => o.id === box2), 'their box change is in, our new object is kept');
await page.evaluate(() => window.__a3dRunCmd('undo'));
O = await objs();
ck(O.find((o) => o.id === box).prm.Height === 2 && (await H('state')).sha !== G.refs.main, 'one undo takes the merge back, and the last sync with it');
await page.evaluate(() => window.__a3dRunCmd('redo'));
ck((await H('state')).sha === G.refs.main, 'redo brings the merge back');
ck(await H('push') === true && files()[Object.keys(files()).find((p) => p.endsWith('/' + box2 + '.json'))], 'then our push goes forward with our new object: ' + await H('msg'));

// 4. they delete the wall; we put a door in it: a delete against a change, and a broken reference
F = files();
const wallPath = Object.keys(F).find((p) => p.endsWith('/' + wall + '.json'));
const m3 = JSON.parse(F['manifest.json']); delete m3.elements[wall];
theirCommit({ [wallPath]: null, 'manifest.json': JSON.stringify(m3) + '\n' });
const door = await page.evaluate((w) => window.__a3dDoorAt(w, [5, 0]), wall);
ck(!!door, 'a door in the wall');
await H('pull');
M = await H('merge');
const ci = M ? M.conflicts.findIndex((c) => c.id === wall) : -1;
ck(ci >= 0 && M.conflicts[ci].kind === 'deleted', 'their delete against our changed wall is a conflict');
await H('choose', ci, 'theirs');
M = await H('merge');
ck(M.orphans.some((o) => o.id === door && o.field === 'hostWallId' && o.missing === wall), 'taking their delete would orphan the door: shown as a broken reference');
ck(await H('apply') === false && await page.locator('#a3d-hub [data-hubact="apply"][disabled]').count() === 1, 'Apply is refused while a reference is broken');
await page.locator('#a3d-hub [data-hubact="restore:' + wall + '"]').click();
M = await H('merge');
ck(M.orphans.length === 0, 'bringing the wall back fixes it');
ck(await H('apply') === true, 'the merge is applied');
O = await objs();
ck(O.some((o) => o.id === wall) && O.some((o) => o.id === door), 'the wall and its door are both in the model');
ck(await H('push') === true && files()[wallPath], 'our push puts the wall back on the branch');

// 5. phone, tablet, desktop: it fits
for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  const b = await page.locator('#a3d-hub').boundingBox();
  ck(b && b.x >= 0 && b.x + b.width <= w + 1, 'the panel fits on ' + nm + ' (' + Math.round(b.x) + ',' + Math.round(b.width) + ',' + w + ')');
}
await H('close');
ck(await page.locator('#a3d-hub').count() === 0, 'Close removes the panel');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
await browser.close(); srv.close();
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
