// V225 WO-05: OpenBridge's palettes in the app (ui/openbridge-ui.js): the colours are the vendored kit's, and every
// text colour of every mode meets WCAG AA against its background
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const css = fs.readFileSync(new URL('../../vendor/openbridge/tokens.scoped.css', import.meta.url), 'utf8');

test('the table is the vendored kit\'s tokens, day, dusk and night', () => {
  const want = {};
  for (const [, mode, body] of css.matchAll(/data-obc-theme="(\w+)"\]\s*\{([^}]*)\}/g)) {
    if (!['day', 'dusk', 'night'].includes(mode)) continue;
    for (const [, k, r, g, b] of body.matchAll(/--([a-z0-9-]+):\s*rgb\((\d+),\s*(\d+),\s*(\d+)\)/g))
      (want[k] = want[k] || {})[mode] = '#' + [r, g, b].map((x) => (+x).toString(16).padStart(2, '0')).join('');
  }
  assert.equal(Object.keys(want).length, 28);
  assert.deepEqual(JSON.parse(JSON.stringify(E.BIM_OB_TOKENS)), want);
});
test('every text colour of every mode meets AA against its background', () => {
  for (const m of ['day', 'dusk', 'night']) {
    const C = E.bimObCheck(m);
    assert.equal(C.ok, true, m);
    for (const r of C.roles) assert.ok(r.ratio >= 4.5, m + ' ' + r.name + ' ' + r.ratio);
  }
});
test('the stylesheet is scoped to the app with the palette on, and uses the mode\'s colours', () => {
  const C = E.bimObCheck('night'), s = E.bimObCss(C);
  assert.ok(s.split('\n').filter((l) => l.includes('{')).every((l) => l.startsWith('body.a3d-ob ')));
  assert.ok(s.includes(C.theme['container-background-color']) && s.includes(C.theme['raised-enabled-background-color']));
});
