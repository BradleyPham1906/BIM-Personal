// V403 (docs/work-orders/v403/SPEC.md): the check that the interface is drawn with names, and the names themselves.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const run = (dir, ...a) => spawnSync('python3', ['-c', `import sys; sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'tools'))}); import check_style, pathlib; sys.exit(check_style.main(${JSON.stringify(a)}, pathlib.Path(${JSON.stringify(dir)})))`], { encoding: 'utf8' });

test('each rule broken once is found, in its place; names, a selector and a comment are not', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'style-')); for (const f of ['src/css/shell', 'src/js/engine', 'tools']) fs.mkdirSync(path.join(d, f), { recursive: true });
  const css = path.join(d, 'src/css/shell/a.css'), good = '#a3d-abc{color:var(--n-ink);z-index:3;border-radius:50%} /* #123456 12px */\n';
  fs.writeFileSync(css, good); fs.writeFileSync(path.join(d, 'src/js/engine/a.js'), "var h='<i style=\"color:var(--n-ink)\">';\n");
  assert.equal(run(d).status, 0); assert.match(run(d).stdout, /0 text size, 0 corner, 0 layer, 0 shadow, 0 colour/);
  for (const [bad, what] of [['font-size:14px', 'text size'], ['font:600 14px/1 x', 'text size'], ['border-radius:7px', 'corner'], ['z-index:9700', 'layer'], ['box-shadow:0 8px 24px rgba(0,0,0,.4)', 'shadow'], ['color:#123456', 'colour']]) {
    fs.writeFileSync(css, good + 'b{' + bad + '}\n'); const r = run(d); assert.equal(r.status, 1, bad); assert.match(r.stdout, new RegExp('1 written-out ' + what)); assert.match(r.stdout, /a\.css:2 /);
  }
  assert.equal(run(d, '--write').status, 0); assert.equal(run(d).status, 0, 'what is there now is the budget');
  fs.writeFileSync(css, good + 'b{color:#123456;background:#fff}\n'); assert.equal(run(d, '--write').status, 1, 'and it is not raised in passing');
  fs.writeFileSync(css, good); assert.match(run(d).stdout, /fewer than the budget/);
  fs.rmSync(d, { recursive: true });
});
test('both looks: words 4.5 to 1 on every ground, and white on what is on', () => {
  const s = fs.readFileSync(path.join(ROOT, 'src/css/shell/tokens.css'), 'utf8'), names = (b) => Object.fromEntries([...b.matchAll(/--([nm]-\w+):(#[0-9a-f]+)/g)].map((m) => [m[1], m[2]]));
  const dark = names(s.slice(s.indexOf(':root'), s.indexOf('body.light-theme'))), light = { ...dark, ...names(s.slice(s.indexOf('body.light-theme'))) };
  const L = (h) => { h = h.slice(1); if (h.length === 3) h = [...h].map((c) => c + c).join(''); const f = (i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(0) + 0.7152 * f(2) + 0.0722 * f(4); };
  const R = (a, b) => (Math.max(L(a), L(b)) + 0.05) / (Math.min(L(a), L(b)) + 0.05);
  for (const [look, N] of [['dark', dark], ['light', light]]) {
    for (const g of ['n-0', 'n-1', 'n-2', 'n-3']) for (const i of ['n-ink', 'n-dim', 'm-onink', 'm-good', 'm-care', 'm-wrong']) assert.ok(R(N[i], N[g]) >= 4.5, `${look}: ${i} on ${g} ${R(N[i], N[g]).toFixed(2)}`);
    assert.ok(R(N['n-white'], N['m-on']) >= 4.5, look); assert.ok(R(N['n-ink'], N['m-soft']) >= 4.5, look);
  }
});
