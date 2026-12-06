// V342: MARKUP, MarkupCraft's whole browser edition in a frame (markup/markupcraft-app.js): its addresses, the sheet our
// plan is sent as, the hub's markup domain, the ribbon's Markup tab, and the English-only OCR data
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const V = /markupcraft-app\/([^/]+)\//.exec(E.markupCraftAppUrl('https:', ''))[1];
const root = new URL('../../runtime/markupcraft-app/' + V + '/', import.meta.url);
const page = fs.readFileSync(new URL('index.html', root), 'utf8');

test('the edition opens only over http(s), under the runtime', () => {
  assert.strictEqual(E.markupCraftAppUrl('file:', 'https://x/runtime/'), null);
  assert.strictEqual(E.markupCraftAppUrl('https:', 'https://h/r/'), 'https://h/r/markupcraft-app/' + V + '/index.html');
});
test('each sending of our plan is a sheet of its own, named for the project and the time', () => {
  const a = E.markupCraftAppSheetName('House', new Date(2026, 11, 6, 9, 5, 7));
  assert.strictEqual(a, 'House-plan-2026-12-06-090507.pdf');
  assert.notStrictEqual(a, E.markupCraftAppSheetName('House', new Date(2026, 11, 6, 9, 5, 8)));
  assert.strictEqual(E.markupCraftAppSheetName('a/b:c', new Date(2026, 0, 1)), 'a-b-c-plan-2026-01-01-000000.pdf');
  assert.match(E.markupCraftAppSheetName('', new Date(2026, 0, 1)), /^Project-plan-/);
  assert.match(E.markupCraftAppSheetName('x', new Date()), /\.pdf$/i, 'MarkupCraft opens it as a PDF by its name');
});
test('the plan is a PDF MarkupCraft takes: one page, its image', () => {
  const rgb = new Uint8Array(4 * 3 * 3).fill(200);
  const pdf = Buffer.from(E.bimBuildSimplePdf(4, 3, rgb)).toString('latin1');
  assert.ok(pdf.startsWith('%PDF-1.'));
  assert.ok(pdf.trimEnd().endsWith('%%EOF'));
  assert.match(pdf, /\/Count 1/);
  assert.match(pdf, /\/MediaBox \[0 0 4 3\]/);
});
test('the markup domain is MarkupCraft\'s: every line of it can be pressed in its vendored page', () => {
  const C = E.HUB_MANIFESTS.filter((m) => m.block === 'markupcraft');
  assert.ok(C.length >= 12, 'its tools are listed');
  for (const m of C) {
    assert.strictEqual(m.domain, 'markup', m.cap);
    assert.ok(page.includes(m.press.slice(1, -1)), m.press);
    assert.strictEqual(E.hubPick(E.HUB_MANIFESTS, E.HUB_WINNERS, m.cap, 'markup'), 'markupcraft', m.cap);
  }
  assert.ok(page.includes('data-help-open') && page.includes('data-settings-open'));
  assert.ok(page.includes('class="mc-tools"') && page.includes('class="mc-tool-group"') && page.includes('class="mc-tool-row"'), 'the toolbar the ribbon reads');
  assert.strictEqual(E.hubCollisions(E.HUB_MANIFESTS).filter((x) => x.domain === 'markup').length, 0);
  assert.strictEqual(E.markupCraftAppSel('act:compare'), '.mc-tools [data-act="compare"]');
  assert.strictEqual(E.markupCraftAppSel('tool:cloud'), '.mc-tools [data-tool="cloud"]');
  assert.strictEqual(E.markupCraftAppSel('other:x'), null);
});
test('Markup is a tab of the app\'s ribbon after Takeoff, and leaving it goes back to the app\'s tab', () => {
  const m = E.hubRibbonModel([{ id: 'arch', name: 'Architecture', panels: [] }], E.HUB_MANIFESTS, E.HUB_CRAFTS);
  const t = m.find((x) => x.id === 'markup');
  assert.ok(t && t.craft.rail === 'markupcraft');
  const ids = m.map((x) => x.id);
  assert.strictEqual(ids.indexOf('markup'), ids.indexOf('takeoff') + 1);
  assert.deepStrictEqual(t.panels.map((x) => x.title), ['File', 'Revise', 'Annotate', 'Measure']);
  assert.strictEqual(E.bimRibPrev('markupcraft'), 'browser');
});
test('OCR data in English only (D2): the other languages are left out of the copy', () => {
  const dir = (p) => fs.readdirSync(p, { withFileTypes: true });
  const found = [];
  const walk = (p) => { for (const d of dir(p)) { const q = new URL(d.name + (d.isDirectory() ? '/' : ''), p); if (d.isDirectory()) walk(q); else if (/\.traineddata(\.gz)?$/.test(d.name)) found.push(d.name); } };
  walk(root);
  assert.deepStrictEqual(found.sort(), ['eng.traineddata.gz']);
});
