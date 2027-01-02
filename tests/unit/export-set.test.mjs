// V347c: one export set (io/export-set.js): a zip of the project's files, each written by the app that owns it
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const u8 = (s) => new TextEncoder().encode(s);

test('CRC-32 is the zip one (the check value of "123456789")', () => {
  assert.equal(E.bimCrc32(u8('123456789')), 0xCBF43926);
  assert.equal(E.bimCrc32(new Uint8Array(0)), 0);
});
test('the zip holds each file as it is, with its name, size and CRC, and a central directory that finds them', () => {
  const files = [{ name: 'README.txt', bytes: u8('hello') }, { name: 'IFC/Café.ifc', bytes: u8('ISO-10303-21;') }];
  const z = E.bimZipStore(files, new Date(2026, 11, 6, 10, 30, 0));
  const v = new DataView(z.buffer);
  const end = z.length - 22;
  assert.equal(v.getUint32(end, true), 0x06054b50);
  assert.equal(v.getUint16(end + 10, true), 2);
  let c = v.getUint32(end + 16, true);
  files.forEach((f) => {
    assert.equal(v.getUint32(c, true), 0x02014b50);
    const n = v.getUint16(c + 28, true), off = v.getUint32(c + 42, true);
    assert.equal(new TextDecoder().decode(z.subarray(c + 46, c + 46 + n)), f.name);
    assert.equal(v.getUint32(c + 16, true), E.bimCrc32(f.bytes));
    assert.equal(v.getUint32(off, true), 0x04034b50);
    const ln = v.getUint16(off + 26, true), size = v.getUint32(off + 18, true);
    assert.deepEqual([...z.subarray(off + 30 + ln, off + 30 + ln + size)], [...f.bytes]);
    c += 46 + n;
  });
});
test('a folder per format, each name used once, unsafe characters replaced', () => {
  const used = {};
  assert.equal(E.bimXsetPlace('PDF', 'plan.pdf', used), 'PDF/plan.pdf');
  assert.equal(E.bimXsetPlace('PDF', 'Plan.pdf', used), 'PDF/Plan (2).pdf');
  assert.equal(E.bimXsetPlace('DWG', 'a/b:c.dwg', used), 'DWG/a_b_c.dwg');
});
test('the README names who wrote each file and why one was left out', () => {
  const t = E.bimXsetReadme('House', [{ path: 'XLSX/Takeoff.xlsx', what: 'The estimate', by: 'takeoff' }],
    [{ fmt: 'STEP', what: 'Our solids', why: 'no solids made by the solid tools' }], new Date('2026-12-06T10:30:00Z'));
  assert.match(t, /XLSX\/Takeoff\.xlsx {2}- {2}The estimate, by Takeoff \(TakeoffCraft\)/);
  assert.match(t, /Not in this set:\r\n {2}STEP {2}Our solids: no solids made by the solid tools/);
});
test('every format asked for is in the set, and each sister app\'s export is a control of its own page', () => {
  assert.deepEqual([...new Set(E.BIM_XSET.map((r) => r.fmt))].sort(), ['BCF', 'DWG', 'DXF', 'IFC', 'PDF', 'STEP', 'XLSX']);
  E.BIM_XSET.filter((r) => r.sel).forEach((r) => {
    const app = { detail: 'detailcraft', takeoff: 'takeoffcraft', parts: 'partcraft' }[r.by];
    const dir = new URL('../../runtime/' + app + '-app/', import.meta.url);   // the edition pinned now, whatever its version (each updates on its own)
    const page = fs.readFileSync(new URL(fs.readdirSync(dir).filter((x) => /^\d/.test(x)).sort().pop() + '/index.html', dir), 'utf8');
    const [kind, val] = Array.isArray(r.sel) ? r.sel[1].split(':') : /\[data-([a-z]+)="([^"]+)"\]/.exec(r.sel).slice(1);
    assert.ok(page.includes('data-' + kind + '="' + val + '"'), r.id + ': ' + kind + '=' + val);
    if (Array.isArray(r.sel)) assert.ok(E.hubCraftToolSel(r.sel[0], r.sel[1]), r.id);
  });
});
test('V426: the sheets and their markups are written by the app, and the PDFs kept from the Markup tab as they are', () => {
  const by = Object.fromEntries(E.BIM_XSET.map((r) => [r.id, r]));
  assert.equal(by['pdf-sheets'].by, 'app'); assert.equal(by['bcf-markup'].by, 'app'); assert.ok(by['pdf-markup'].kept && !by['pdf-markup'].sel);
});
