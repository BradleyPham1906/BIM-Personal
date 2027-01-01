/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file — the template names come from the add-on's language file; the generator scripts are code. */
/**
 * main.js — lab sample add-on (0.16 MW.1332): brings two code templates to World BIM Platform's Part from a code with api.codeTemplates.
 * Each template is the object the help topic "Part from a code" documents; the generator scripts run as any template's script does.
 */
const STANDOFF = [
  '% A round standoff: a tube of the outside diameter, hole and length you give.',
  '% @generator Sample standoff',
  '% @input od: mm = 10 [4 .. 60] "Outside diameter"',
  '% @input hole: mm = 3.2 [1 .. 50] "Hole"',
  '% @input len: mm = 12 [2 .. 150] "Length"',
  'if hole >= od - 1',
  "  error('the hole must leave a wall of at least 0.5 mm');",
  'end',
  'h = max(min(0.4, (od - hole) / 8), od / 80);',
  'f = field_subtract(field_cylinder([0 0 0], [0 0 len], od / 2), field_cylinder([0 0 -1], [0 0 len + 1], hole / 2));',
  'fb = field_bake(f, h);',
  '[body, info] = to_body(fb, h);',
  '',
].join('\n');

const RING = [
  '% A flat spacer ring of the outer and inner diameter and thickness you give.',
  '% @generator Sample spacer ring',
  '% @input od: mm = 16 [4 .. 100] "Outside diameter"',
  '% @input id: mm = 8 [1 .. 90] "Inside diameter"',
  '% @input thick: mm = 3 [0.5 .. 20] "Thickness"',
  '% @input mat: = alu {alu, steel, nylon} "Material"',
  'if id >= od - 1',
  "  error('the inside diameter must leave a wall of at least 0.5 mm');",
  'end',
  'h = max(min(0.3, (od - id) / 8), od / 100);',
  'f = field_subtract(field_cylinder([0 0 0], [0 0 thick], od / 2), field_cylinder([0 0 -1], [0 0 thick + 1], id / 2));',
  'fb = field_bake(f, h);',
  '[body, info] = to_body(fb, h);',
  '',
].join('\n');

const num = (sets, min, max) => ({ kind: 'number', sets, min, max, unit: 'mm' });
const dash = { kind: 'text', text: '-' };

export const templates = (name) => [
  { cadcraft: 'part-code-template', v: 1, name: name('standoff'), target: { kind: 'generator', script: { lang: 'craft', text: STANDOFF } },
    fields: [{ kind: 'text', text: 'SX-' }, num('od', 4, 60), dash, num('hole', 1, 50), dash, num('len', 2, 150)] },
  { cadcraft: 'part-code-template', v: 1, name: name('ring'), target: { kind: 'generator', script: { lang: 'craft', text: RING } },
    fields: [{ kind: 'text', text: 'SR-' }, num('od', 4, 100), dash, num('id', 1, 90), dash, num('thick', 0.5, 20), dash,
      { kind: 'choice', sets: 'mat', options: [{ code: 'A', value: 'alu' }, { code: 'S', value: 'steel' }, { code: 'N', value: 'nylon' }] }] },
];

export function activate(api) {
  if (!api.codeTemplates) return;
  for (const tpl of templates((key) => api.t(key))) api.codeTemplates.add(tpl);
}
