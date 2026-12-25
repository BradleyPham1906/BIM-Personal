// V363, the field report: its record and merge (field/fr-model.js), BCF written and read (field/fr-bcf.js), and the zip
// reader (field/fr-zip.js). docs/work-orders/v363/SPEC.md; docs/research/research-field-report.md D2, D3, D6, D9.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const T = (m) => '2026-12-24T' + m + ':00.000Z';
const clean = (R) => E.frClean(JSON.parse(JSON.stringify(R)));
const base = () => {
  const it = E.frItemNew('Ann', T('08:00'));
  it.title = 'Crack at the pier cap';
  return { v: 1, pid: E.frUuid(), items: [it], days: [], edits: [], struct: null, merge: null };
};
const copy = (R) => JSON.parse(JSON.stringify(R));

test('ids are random UUID 4; a field set keeps its time, who set it and the time of the value it replaced', () => {
  const a = E.frUuid(), b = E.frUuid();
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.notEqual(a, b);
  const it = E.frItemNew('Ann', T('08:00'));
  assert.equal(E.frSet(it, 'status', 'In progress', 'Bob', T('09:00')), true);
  assert.deepEqual(it.f.status, { t: T('09:00'), by: 'Bob', b: T('08:00') }, 'the first change replaced the value it was made with');
  assert.equal(E.frSet(it, 'status', 'In progress', 'Cy', T('10:00')), false, 'the same value is no change');
  E.frSet(it, 'status', 'Resolved', 'Cy', T('10:00'));
  assert.equal(it.f.status.b, T('09:00'));
});

test('D3: the later change wins; a change made without seeing the other is listed, a change on top of it is not', () => {
  const R0 = base(), id = R0.items[0].id;
  // sequential: Bob takes Ann's change, then changes it again
  const ann = copy(R0); E.frSet(ann.items[0], 'status', 'In progress', 'Ann', T('09:00'));
  let bob = E.frMerge(clean(R0), clean(ann), 'from Ann').rec;
  assert.equal(bob.items[0].status, 'In progress');
  E.frSet(bob.items[0], 'status', 'Resolved', 'Bob', T('10:00'));
  let back = E.frMerge(clean(ann), clean(bob), 'from Bob');
  assert.equal(back.rec.items[0].status, 'Resolved');
  assert.equal(back.conflicts.length, 0, 'Bob saw Ann\'s value before he changed it');
  // concurrent: both change the title from the same start
  const a2 = copy(R0), b2 = copy(R0);
  E.frSet(a2.items[0], 'title', 'Crack, 0.3 mm', 'Ann', T('09:00'));
  E.frSet(b2.items[0], 'title', 'Spall at the pier cap', 'Bob', T('09:30'));
  const m = E.frMerge(clean(a2), clean(b2), 'from Bob');
  assert.equal(m.rec.items[0].title, 'Spall at the pier cap');
  assert.equal(m.conflicts.length, 1);
  assert.equal(m.conflicts[0].field, 'title');
  assert.equal(m.conflicts[0].lost, 'Crack, 0.3 mm');
  assert.equal(m.conflicts[0].lostBy, 'Ann');
  assert.equal(m.conflicts[0].id, id);
  // the other way round gives the same record
  assert.equal(E.frMerge(clean(b2), clean(a2), 'from Ann').rec.items[0].title, 'Spall at the pier cap');
  // a third copy that never changed the title loses nothing
  assert.equal(E.frMerge(clean(R0), clean(b2), 'from Bob').conflicts.length, 0);
});

test('D3: comments and photos are only added; a merge done twice changes nothing more', () => {
  const R0 = base(), a = copy(R0), b = copy(R0);
  E.frComment(a.items[0], 'Seen from the access platform', 'Ann', T('09:00'));
  E.frComment(b.items[0], 'Photo taken at low tide', 'Bob', T('09:05'));
  E.frPhoto(b.items[0], 'h0123456789abcdef', 2048, 1536, 'Bob', '', T('09:06'));
  const nb = E.frItemNew('Bob', T('09:10')); nb.title = 'Bearing out of line'; b.items.push(nb);
  const m = E.frMerge(clean(a), clean(b), 'from Bob');
  assert.equal(m.rec.items.length, 2);
  assert.deepEqual(m.rec.items[0].comments.map((c) => c.by), ['Ann', 'Bob'], 'both comments, in time order');
  assert.equal(m.rec.items[0].photos.length, 1);
  assert.equal(m.items.added, 1);
  assert.equal(m.items.changed, 1);
  const again = E.frMerge(clean(m.rec), clean(b), 'from Bob again');
  assert.equal(again.items.added + again.items.changed, 0);
  assert.equal(again.conflicts.length, 0);
  assert.deepEqual(clean(again.rec).items, clean(m.rec).items);
});

test('D3: a delete is a field like the others; daily report rows merge by their ids; the later stored results win', () => {
  const R0 = base();
  const d = E.frDayNew('Ann', '2026-12-24', 'F', T('07:00')); R0.days.push(d);
  const a = copy(R0), b = copy(R0);
  E.frSet(a.items[0], 'del', true, 'Ann', T('11:00'));
  const ra = E.frRowNew('crews', 'Ann', T('07:30')); ra.who = 'Keystone Steel'; ra.n = 6; a.days[0].crews.push(ra);
  const rb = E.frRowNew('crews', 'Bob', T('07:40')); rb.who = 'Valley Concrete'; rb.n = 4; b.days[0].crews.push(rb);
  E.frSet(b.days[0], 'sky', 'Overcast', 'Bob', T('08:00'));
  b.struct = { at: T('12:00'), by: 'Bob', rev: 1, ifc: 'h0000000000000001', code: 'AISC', max: 0.6, so: false, site: false, edits: [], n: 0, m: {} };
  const m = E.frMerge(clean(a), clean(b), 'from Bob');
  assert.equal(m.rec.items[0].del, true);
  assert.deepEqual(m.rec.days[0].crews.map((r) => r.who), ['Keystone Steel', 'Valley Concrete']);
  assert.equal(m.rec.days[0].sky, 'Overcast');
  assert.equal(m.rec.struct.by, 'Bob');
  assert.equal(E.frItemsShown(m.rec).length, 0, 'a deleted item is not shown, but is kept to merge');
});

test('a record read back keeps only what has the right shape', () => {
  const R = clean({
    pid: 'not-an-id',
    items: [
      { id: 'BAD', title: 'x' },
      { id: '0F8FAD5B-D9CB-469F-A165-70867728950E', c: '2026-12-24T09:00:00+01:00', by: 'Ann', title: 'T'.repeat(500), status: 'Lost', kind: 'Issue',
        pin: { at: [1, 2, 'x'] }, elem: { no: 107, cs: [10, 2, -1, 'a'], unit: 'ft' }, comments: [{ id: 'nope', text: 'x' }], photos: [{ id: E.frUuid(), h: 'notahash' }] },
    ],
  });
  assert.equal(R.pid, '');
  assert.equal(R.items.length, 1);
  const it = R.items[0];
  assert.equal(it.id, '0f8fad5b-d9cb-469f-a165-70867728950e', 'ids are kept lower case');
  assert.equal(it.c, '2026-12-24T08:00:00.000Z', 'a time with an offset is kept in UTC');
  assert.equal(it.title.length, 200);
  assert.equal(it.status, 'Open');
  assert.equal(it.pin, null);
  assert.deepEqual(it.elem, { no: 107, parent: null, unit: 'ft', cs: [10, 2, 0, 0] });
  assert.equal(E.frElemTotal(it.elem), 12);
  assert.equal(it.comments.length + it.photos.length, 0);
});

test('D10: a photo is kept at 2048 px on its long side, never enlarged', () => {
  assert.deepEqual(E.frFit(4032, 3024, 2048), [2048, 1536]);
  assert.deepEqual(E.frFit(3024, 4032, 2048), [1536, 2048]);
  assert.deepEqual(E.frFit(800, 600, 2048), [800, 600]);
});

test('D9: the CSV for the agency quotes text, keeps a teammate\'s text from running as a formula, and leaves numbers as numbers', () => {
  const R = base();
  R.items[0].title = '=HYPERLINK("x")';
  R.items[0].pin = { at: [0, 0, 0], guid: '', sta: 1234.5, soff: -2.25 };
  R.items[0].elem = { no: 107, parent: null, unit: 'ft', cs: [40, 8, 2, 1] };
  const d = E.frDayNew('Ann', '2026-12-24', 'F', T('07:00')); d.sky = 'Clear, cold'; d.temps = [{ time: '07:00', t: 28 }];
  const w = E.frRowNew('work', 'Ann', T('08:00')); w.what = 'Deck pour'; w.sta = 1200; w.soff = -3; d.work.push(w);
  R.days.push(d);
  const csv = E.frCsv(clean(R), d.id, E.bimFmtStation);
  assert.match(csv, /Daily report,Sky,"Clear, cold"/);
  assert.match(csv, /Daily report,Temperature at 07:00 \(F\),28/);
  assert.match(csv, /Item,1,"'=HYPERLINK\(""x""\)",Issue,Open,,1\+234\.50,-2\.25,107,,51,40,8,2,1,ft/);
  assert.match(csv, /Work,Deck pour,,1\+200\.00,-3/);
});

test('XML: entities, CDATA, prefixes and empty elements read; a document type refused', () => {
  const x = E.frXmlParse('<?xml version="1.0"?><!-- c --><a:Markup xmlns:a="u"><Topic Guid="g&amp;1"><Title>A &lt;b&gt; &#233;&#x20AC;</Title><Description><![CDATA[x < y]]></Description><Labels/></Topic></a:Markup>');
  const M = E.frX1(x, 'Markup'), Tp = E.frX1(M, 'Topic');
  assert.equal(Tp.a.Guid, 'g&1');
  assert.equal(E.frXt(Tp, 'Title'), 'A <b> \u00e9\u20ac');
  assert.equal(E.frXt(Tp, 'Description'), 'x < y');
  assert.ok(E.frX1(Tp, 'Labels'));
  assert.throws(() => E.frXmlParse('<!DOCTYPE x [<!ENTITY e "boom">]><x>&e;</x>'), /document type/);
  assert.throws(() => E.frXmlParse('<a><b></a>'), /not well formed/);
  assert.equal(E.frXmlEsc('a<b>&"\'\u0001'), 'a&lt;b&gt;&amp;&quot;&apos;');
});

test('D2: the app\'s camera and BCF\'s: IFC (x, y, z) is app (x, z, -y); the field of view kept within 45 to 60; read back as it was', () => {
  assert.deepEqual(E.frToIfc([12, 3.5, -5]), [12, 5, 3.5], 'column C6 of the fixture, at IFC (12, 5) m');
  assert.deepEqual(E.frFromIfc(E.frToIfc([1, 2, 3])), [1, 2, 3]);
  near(E.frCamToBcf({ yaw: 0, pitch: 0, dist: 10, tx: 0, ty: 0, tz: 0 }, 4 / 3).fov, 2 * Math.atan(4 / 3 / 2.4) * 180 / Math.PI);
  assert.equal(E.frCamToBcf({ yaw: 0, pitch: 0, dist: 10, tx: 0, ty: 0, tz: 0 }, 0.75).fov, 45);
  assert.equal(E.frCamToBcf({ yaw: 0, pitch: 0, dist: 10, tx: 0, ty: 0, tz: 0 }, 16 / 9).fov, 60);
  const cam = { yaw: 0.7, pitch: 0.35, dist: 25, tx: 6, ty: 2, tz: -2.5 }, aspect = 4 / 3, b = E.frCamToBcf(cam, aspect);
  const back = E.frCamFromBcf({ kind: 'persp', ver: '2.1', eye: b.eye, dir: b.dir, fov: b.fov }, aspect, E.frToIfc([6, 2, -2.5]));
  near(back.yaw, cam.yaw); near(back.pitch, cam.pitch); near(back.dist, cam.dist, 1e-4);
  near(back.tx, 6, 1e-4); near(back.ty, 2, 1e-4); near(back.tz, -2.5, 1e-4);
  // a 3.0 camera: vertical field of view and its aspect
  const v3 = E.frCamFromBcf({ kind: 'persp', ver: '3.0', eye: b.eye, dir: b.dir, fov: 2 * Math.atan(1 / 2.4) * 180 / Math.PI, aspect }, aspect, E.frToIfc([6, 2, -2.5]));
  near(v3.dist, 25, 1e-4);
  const o = E.frCamFromBcf({ kind: 'ortho', ver: '2.1', eye: b.eye, dir: b.dir, scale: 12 }, aspect, null);
  assert.equal(o.flat, true); near(o.dist, 14.4);
});

const sample = () => {
  const R = base(), it = R.items[0];
  it.status = 'In progress'; it.assignee = 'Bob'; it.due = '2026-12-31'; it.desc = 'Width 0.3 mm, 600 mm long';
  it.elem = { no: 107, parent: null, unit: 'ft', cs: [40, 8, 2, 1] };
  it.pin = { at: [12, 3.5, -5], guid: '1Fr363000000000000000D', off: [0, 0.1, 0], n: [0, 1, 0], name: 'Column C6', rev: 1,
    cam: { yaw: 0.7, pitch: 0.35, dist: 25, tx: 6, ty: 2, tz: -2.5, flat: false }, sta: 1234.5, soff: 2, aln: 'SR 0080', snap: 'h00000000000000aa', vp: E.frUuid() };
  E.frComment(it, 'Seen from the platform <&>', 'Ann', T('09:00'));
  E.frPhoto(it, 'h00000000000000bb', 2048, 1536, 'Ann', 'North face', T('09:01'));
  return clean(R);
};
const imgs = { h00000000000000aa: { b: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5]), ext: 'png' }, h00000000000000bb: { b: new Uint8Array([0xff, 0xd8, 0xff, 9, 9]), ext: 'jpg' } };
const files = (R) => E.frBcfFiles(R, { name: 'Bridge', ifcName: 'frame.ifc', ifcProject: '1Fr3630000000000000001', aspect: 4 / 3, fmtSta: E.bimFmtStation, imgs, sent: T('12:00'), by: 'Ann' });
const asEntries = (fs) => Object.fromEntries(fs.map((f) => [f.name, f.bytes || E.bimUtf8(f.text)]));

test('D2, D6: a BCF 2.1 topic per item, its pin a selected element and a line whose ends are one point, photos as documents', () => {
  const R = sample(), it = R.items[0], fs = files(R), names = fs.map((f) => f.name);
  assert.deepEqual(names.slice(0, 2), ['bcf.version', 'project.bcfp']);
  assert.ok(names.includes(it.id + '/markup.bcf') && names.includes(it.id + '/viewpoint.bcfv') && names.includes(it.id + '/snapshot.png'));
  assert.ok(names.includes('h00000000000000bb.jpg'), 'the photo once, at the root');
  assert.ok(!names.includes('h00000000000000aa.png'), 'the snapshot is in its topic, not twice');
  assert.equal(names[names.length - 1], 'field-report.json');
  const mk = fs.find((f) => f.name === it.id + '/markup.bcf').text, vp = fs.find((f) => f.name === it.id + '/viewpoint.bcfv').text;
  assert.match(mk, /<Topic Guid="[0-9a-f-]{36}" TopicType="Issue" TopicStatus="In progress">/);
  assert.match(mk, /<DueDate>2026-12-31T12:00:00Z<\/DueDate>/);
  assert.match(mk, /<ReferencedDocument>\.\.\/h00000000000000bb\.jpg<\/ReferencedDocument><Description>North face<\/Description>/);
  assert.match(mk, /Seen from the platform &lt;&amp;&gt;/);
  assert.match(mk, /Element condition \(SNBI\): element 107, total 51 ft, condition state 1 40, condition state 2 8, condition state 3 2, condition state 4 1\./);
  assert.match(mk, /Station 1\+234\.50, offset 2\.00 m right on SR 0080\./);
  assert.match(vp, /<Selection><Component IfcGuid="1Fr363000000000000000D"\/><\/Selection>/);
  assert.match(vp, /<Line><StartPoint><X>12<\/X><Y>5<\/Y><Z>3\.5<\/Z><\/StartPoint><EndPoint><X>12<\/X><Y>5<\/Y><Z>3\.5<\/Z><\/EndPoint><\/Line>/);
  assert.match(vp, /<FieldOfView>58\.1\d*<\/FieldOfView>/);
});

test('D2: a report written, zipped, unzipped and read back is the same report; another tool\'s file is read by its topics', async () => {
  const R = sample(), fs = files(R), zip = E.bimZipStore(fs.map((f) => ({ name: f.name, bytes: f.bytes || E.bimUtf8(f.text) })), new Date(2026, 11, 24));
  const z = await E.frUnzip(zip, null);
  assert.deepEqual(z.skipped, []);
  const read = E.frBcfRead(z.entries);
  assert.equal(read.ver, '2.1');
  assert.ok(read.sidecar);
  assert.deepEqual(clean(read.sidecar.report).items, R.items, 'the sidecar carries the record whole');
  // without the sidecar: the topics alone, as another tool's file would be read
  delete z.entries['field-report.json'];
  const t = E.frBcfRead(z.entries);
  const items = E.frBcfItems(t, 4 / 3, (p) => (p === 'h00000000000000bb.jpg' ? { h: 'h00000000000000bb', w: 2048, hgt: 1536 } : p.endsWith('snapshot.png') ? { h: 'h00000000000000aa', w: 1, hgt: 1 } : null));
  const it = items[0], src = R.items[0];
  assert.equal(it.id, src.id);
  assert.equal(it.title, src.title);
  assert.equal(it.status, 'In progress');
  assert.equal(it.assignee, 'Bob');
  assert.equal(it.due, '2026-12-31');
  assert.equal(it.comments[0].text, 'Seen from the platform <&>');
  assert.equal(it.photos[0].h, 'h00000000000000bb');
  assert.equal(it.pin.guid, '1Fr363000000000000000D');
  assert.equal(it.pin.snap, 'h00000000000000aa');
  it.pin.at.forEach((v, k) => near(v, src.pin.at[k]));
  near(it.pin.cam.yaw, src.pin.cam.yaw); near(it.pin.cam.pitch, src.pin.cam.pitch);
});

test('D2: a BCF 3.0 markup (comments and viewpoints inside the topic) is read', () => {
  const g = E.frUuid(), c = E.frUuid(), v = E.frUuid();
  const entries = {
    'bcf.version': E.bimUtf8('<Version VersionId="3.0"/>'),
    [g + '/markup.bcf']: E.bimUtf8('<Markup><Topic Guid="' + g + '" ServerAssignedId="7"><TopicType>Fault</TopicType><TopicStatus>Closed</TopicStatus><Title>Rebar exposed</Title>' +
      '<Labels><Label>Deck</Label></Labels><CreationDate>2026-12-20T10:00:00Z</CreationDate><CreationAuthor>pat@example.org</CreationAuthor>' +
      '<Comments><Comment Guid="' + c + '"><Date>2026-12-20T11:00:00Z</Date><Author>pat@example.org</Author><Comment>Patched</Comment></Comment></Comments>' +
      '<Viewpoints><ViewPoint Guid="' + v + '"><Viewpoint>' + v + '.bcfv</Viewpoint></ViewPoint></Viewpoints></Topic></Markup>'),
    [g + '/' + v + '.bcfv']: E.bimUtf8('<VisualizationInfo Guid="' + v + '"><Components><Selection><Component IfcGuid="1Fr3630000000000000008"/></Selection><Visibility DefaultVisibility="true"/></Components>' +
      '<PerspectiveCamera><CameraViewPoint><X>-10</X><Y>-10</Y><Z>5</Z></CameraViewPoint><CameraDirection><X>1</X><Y>1</Y><Z>-0.3</Z></CameraDirection><CameraUpVector><X>0</X><Y>0</Y><Z>1</Z></CameraUpVector>' +
      '<FieldOfView>60</FieldOfView><AspectRatio>1.5</AspectRatio></PerspectiveCamera></VisualizationInfo>'),
  };
  const read = E.frBcfRead(entries);
  assert.equal(read.ver, '3.0');
  const it = E.frBcfItems(read, 4 / 3, () => null)[0];
  assert.equal(it.status, 'Closed');
  assert.equal(it.kind, 'Issue');
  assert.equal(it.comments[0].text, 'Patched');
  assert.equal(it.pin.guid, '1Fr3630000000000000008');
  assert.equal(it.pin.at, null, 'no point: the receiver puts the pin on the element');
  // looking along IFC (1, 1, -0.3), app (1, -0.3, -1); with no point, a 10 m focus, moved back to show the same width
  // at the app's own field of view: 10 * (tan 30 * 1.5) / ((4 / 3) / 2.4)
  near(it.pin.cam.yaw, -Math.PI / 4);
  near(it.pin.cam.pitch, Math.asin(0.3 / Math.sqrt(2.09)));
  near(it.pin.cam.dist, 10 * Math.tan(Math.PI / 6) * 1.5 / (4 / 3 / 2.4), 1e-6);
});

test('the zip reader inflates deflated entries, checks each one\'s CRC, and refuses what is not a plain zip', async () => {
  const data = E.bimUtf8('<Version VersionId="2.1"/>'.repeat(40)), def = zlib.deflateRawSync(Buffer.from(data));
  const name = E.bimUtf8('bcf.version'), crc = E.bimCrc32(data);
  const le = (v, n) => Array.from({ length: n }, (_, i) => (v >>> (8 * i)) & 255);
  const local = [...le(0x04034b50, 4), ...le(20, 2), ...le(0, 2), ...le(8, 2), ...le(0, 4), ...le(crc, 4), ...le(def.length, 4), ...le(data.length, 4), ...le(name.length, 2), ...le(0, 2), ...name, ...def];
  const cd = [...le(0x02014b50, 4), ...le(20, 2), ...le(20, 2), ...le(0, 2), ...le(8, 2), ...le(0, 4), ...le(crc, 4), ...le(def.length, 4), ...le(data.length, 4), ...le(name.length, 2), ...le(0, 2), ...le(0, 2), ...le(0, 2), ...le(0, 2), ...le(0, 4), ...le(0, 4), ...name];
  const end = [...le(0x06054b50, 4), ...le(0, 2), ...le(0, 2), ...le(1, 2), ...le(1, 2), ...le(cd.length, 4), ...le(local.length, 4), ...le(0, 2)];
  const zip = new Uint8Array([...local, ...cd, ...end]);
  const z = await E.frUnzip(zip, null);
  assert.equal(new TextDecoder().decode(z.entries['bcf.version']), new TextDecoder().decode(data));
  const bad = zip.slice(); bad[30 + name.length + 3] ^= 0xff;
  const zb = await E.frUnzip(bad, null);
  assert.equal(zb.entries['bcf.version'], undefined);
  assert.match(zb.skipped[0], /bcf\.version: /);
  assert.ok(E.frZipList(new Uint8Array([1, 2, 3])) instanceof Error);
  await assert.rejects(E.frUnzip(new Uint8Array(40), null), /not a zip/);
  assert.equal(E.frZipSafe('../x'), false);
  assert.equal(E.frZipSafe('/etc/x'), false);
  assert.equal(E.frZipSafe('a/b.png'), true);
});

test('status, priority and a document\'s path from another tool\'s words', () => {
  assert.equal(E.frBcfStatus('InProgress'), 'In progress');
  assert.equal(E.frBcfStatus('done'), 'Resolved');
  assert.equal(E.frBcfStatus('Reopened'), 'Open');
  assert.equal(E.frBcfPriority('Major'), 'High');
  assert.equal(E.frBcfDocPath('topic1', '../x.jpg'), 'x.jpg');
  assert.equal(E.frBcfDocPath('topic1', 'a\\b.png'), 'topic1/a/b.png');
});
