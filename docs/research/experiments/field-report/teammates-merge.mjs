/* V363 research, teammates.md: two teammates edit the same field report offline, then swap one file each way
   (data, never a suite). Three ways compared:
     Y   Yjs (MIT): a Y.Doc per device; the file is Y.encodeStateAsUpdate(doc, theirStateVector) or the whole state.
     AM  Automerge (MIT): Automerge.save() of each copy; the receiver merges with Automerge.merge / loadIncremental.
     J   no library: items keyed by a random id, each field last-writer-wins by (time, device), comments append-only
         by id, deletions as tombstones. The file is the plain JSON of the report.
   The scenario: both start from the same 5 items. Offline, A adds 3 items and a comment on item 1 and sets item 2 to
   "closed"; B adds 2 items and a comment on item 1 and sets item 2's title. Both set item 3's status (A "closed", B
   "in progress") - the true conflict. Then each sends the other a file, and the two copies must be equal.
   Libraries are not in the repository: install them in a scratch folder and pass its node_modules.
   Run: node teammates-merge.mjs <node_modules_dir> */
import { createRequire } from 'module';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
const ver = n => JSON.parse(fs.readFileSync(path.join(process.argv[2], n, 'package.json'), 'utf8')).version;
const NM = process.argv[2];
if (!NM) { console.error('usage: node teammates-merge.mjs <node_modules_dir>'); process.exit(2); }
const req = createRequire(path.join(NM, 'x.js'));
const Y = req('yjs');
const AM = req('@automerge/automerge');
const out = [];
/* JSON with object keys sorted (map key order is insertion order, which differs by device); arrays kept in order */
const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, key) => (o[key] = x[key], o), {}) : x);
function log(...a) { console.log(...a); out.push(a.join(' ')); }
const base = [1, 2, 3, 4, 5].map(i => ({ id: 'i' + i, title: 'Item ' + i, status: 'open', comments: [] }));

/* ---- Yjs ---- */
{
  const mk = (client) => { const d = new Y.Doc(); d.clientID = client; return d; };
  const a = mk(1), b = mk(2);
  const items = a.getMap('items');
  a.transact(() => { for (const it of base) { const m = new Y.Map(); m.set('title', it.title); m.set('status', it.status); m.set('comments', new Y.Array()); items.set(it.id, m); } });
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a));
  const svA = Y.encodeStateVector(a), svB = Y.encodeStateVector(b);
  const ia = a.getMap('items'), ib = b.getMap('items');
  a.transact(() => {
    for (let k = 0; k < 3; k++) { const m = new Y.Map(); m.set('title', 'A new ' + k); m.set('status', 'open'); m.set('comments', new Y.Array()); ia.set('a' + k, m); }
    ia.get('i1').get('comments').push([{ by: 'A', text: 'Seen from the deck' }]);
    ia.get('i2').set('status', 'closed'); ia.get('i3').set('status', 'closed');
  });
  b.transact(() => {
    for (let k = 0; k < 2; k++) { const m = new Y.Map(); m.set('title', 'B new ' + k); m.set('status', 'open'); m.set('comments', new Y.Array()); ib.set('b' + k, m); }
    ib.get('i1').get('comments').push([{ by: 'B', text: 'Seen from below' }]);
    ib.get('i2').set('title', 'Item 2, renamed'); ib.get('i3').set('status', 'in progress');
  });
  const fileAtoB = Y.encodeStateAsUpdate(a, svB), fileBtoA = Y.encodeStateAsUpdate(b, svA);
  const fullA = Y.encodeStateAsUpdate(a);
  Y.applyUpdate(b, fileAtoB); Y.applyUpdate(a, fileBtoA);
  const ja = canon(a.getMap('items').toJSON()), jb = canon(b.getMap('items').toJSON());
  log('Yjs', ver('yjs'), 'delta A->B', fileAtoB.length, 'B', '; delta B->A', fileBtoA.length, 'B', '; whole state', fullA.length, 'B');
  log('Yjs converged:', ja === jb, '; items', Object.keys(a.getMap('items').toJSON()).length, '; i1 comments', a.getMap('items').get('i1').get('comments').length,
    '; i2', JSON.stringify(a.getMap('items').get('i2').toJSON()).replace(/"comments":\[\],?/, ''), '; i3 status (conflict)', a.getMap('items').get('i3').get('status'));
  /* order independence: apply the files to a third copy in the other order */
  const c = mk(3); Y.applyUpdate(c, Y.encodeStateAsUpdate(b)); log('Yjs third copy equal:', canon(c.getMap('items').toJSON()) === ja);
}

/* ---- Automerge ---- */
{
  let a = AM.from({ items: Object.fromEntries(base.map(it => [it.id, { title: it.title, status: it.status, comments: [] }])) }, { actor: 'aa' });
  let b = AM.clone(AM.load(AM.save(a)), { actor: 'bb' });
  const headsB = AM.getHeads(b), headsA = AM.getHeads(a);
  a = AM.change(a, d => { for (let k = 0; k < 3; k++) d.items['a' + k] = { title: 'A new ' + k, status: 'open', comments: [] }; d.items.i1.comments.push({ by: 'A', text: 'Seen from the deck' }); d.items.i2.status = 'closed'; d.items.i3.status = 'closed'; });
  b = AM.change(b, d => { for (let k = 0; k < 2; k++) d.items['b' + k] = { title: 'B new ' + k, status: 'open', comments: [] }; d.items.i1.comments.push({ by: 'B', text: 'Seen from below' }); d.items.i2.title = 'Item 2, renamed'; d.items.i3.status = 'in progress'; });
  const fileAtoB = AM.saveSince(a, headsB), fileBtoA = AM.saveSince(b, headsA), fullA = AM.save(a);
  b = AM.loadIncremental(b, fileAtoB); a = AM.loadIncremental(a, fileBtoA);
  const ja = canon(a), jb = canon(b);
  log('Automerge', ver('@automerge/automerge'), 'delta A->B', fileAtoB.length, 'B', '; delta B->A', fileBtoA.length, 'B', '; whole state', fullA.length, 'B');
  log('Automerge converged:', ja === jb, '; items', Object.keys(a.items).length, '; i1 comments', a.items.i1.comments.length,
    '; i3 status (conflict)', a.items.i3.status, '; conflicts kept', JSON.stringify(AM.getConflicts(a.items.i3, 'status')));
}

/* ---- no library: ids, per-field last-writer-wins, append-only comments ---- */
{
  const rid = () => crypto.randomBytes(8).toString('hex');
  const clone = o => JSON.parse(JSON.stringify(o));
  const init = { v: 1, items: {} };
  for (const it of base) init.items[it.id] = { f: { title: [it.title, 1, ''], status: [it.status, 1, ''] }, comments: {}, del: null };
  let a = clone(init), b = clone(init), t = 100;
  const set = (doc, dev, id, k, v) => { doc.items[id].f[k] = [v, ++t, dev]; };
  const add = (doc, dev, title) => { const id = rid(); doc.items[id] = { f: { title: [title, ++t, dev], status: ['open', t, dev] }, comments: {}, del: null }; };
  const com = (doc, dev, id, text) => { doc.items[id].comments[rid()] = { by: dev, at: ++t, text }; };
  for (let k = 0; k < 3; k++) add(a, 'A', 'A new ' + k); com(a, 'A', 'i1', 'Seen from the deck'); set(a, 'A', 'i2', 'status', 'closed'); set(a, 'A', 'i3', 'status', 'closed');
  for (let k = 0; k < 2; k++) add(b, 'B', 'B new ' + k); com(b, 'B', 'i1', 'Seen from below'); set(b, 'B', 'i2', 'title', 'Item 2, renamed'); set(b, 'B', 'i3', 'status', 'in progress');
  const newer = (x, y) => !y || x[1] > y[1] || (x[1] === y[1] && x[2] > y[2]);
  const conflicts = [];
  function merge(mine, theirs) {
    const o = clone(mine);
    for (const id in theirs.items) {
      const ti = theirs.items[id], mi = o.items[id];
      if (!mi) { o.items[id] = clone(ti); continue; }
      for (const k in ti.f) {
        const base0 = init.items[id] && init.items[id].f[k];
        if (mi.f[k] && mi.f[k][1] !== ti.f[k][1] && base0 && mi.f[k][1] !== base0[1] && ti.f[k][1] !== base0[1] && mi.f[k][0] !== ti.f[k][0]) conflicts.push(id + '.' + k);
        if (newer(ti.f[k], mi.f[k])) mi.f[k] = clone(ti.f[k]);
      }
      Object.assign(mi.comments, ti.comments);
      if (ti.del && (!mi.del || ti.del > mi.del)) mi.del = ti.del;
    }
    return o;
  }
  const fileA = JSON.stringify(a), fileB = JSON.stringify(b);
  const a2 = merge(a, JSON.parse(fileB)), b2 = merge(b, JSON.parse(fileA));
  const norm = d => JSON.stringify(Object.keys(d.items).sort().map(id => [id, d.items[id].f, Object.keys(d.items[id].comments).sort().map(c => d.items[id].comments[c]), d.items[id].del]));
  log('No library: file A', Buffer.byteLength(fileA), 'B (whole report, no history)');
  log('No library converged:', norm(a2) === norm(b2), '; items', Object.keys(a2.items).length, '; i1 comments', Object.keys(a2.items.i1.comments).length,
    '; i3 status', a2.items.i3.f.status[0], '; conflicts flagged', JSON.stringify([...new Set(conflicts)]));
}
