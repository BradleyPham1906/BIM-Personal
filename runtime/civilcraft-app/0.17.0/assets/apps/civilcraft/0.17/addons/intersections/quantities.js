/* SPDX-License-Identifier: Apache-2.0 */
/**
 * quantities.js — what the drawing of an intersection amounts to. No DOM; all in drawing units (areas and volumes in their squares and cubes).
 *   quantities(analysis, value) → [{ key (string key), name?, value, dim 1 | 2 | 3 }]        csv(rows, head, label, unit) → text
 */
export function quantities(A, v) {
  const out = [], sum = (re) => Object.entries(A.lines).filter(([r]) => re.test(r)).reduce((s, [, L]) => s + L, 0);
  const add = (key, value, dim, name) => { if (value > 1e-9) out.push({ key, value, dim, ...(name ? { name } : {}) }); };
  if (A.surface) { add('q.pave', A.surface.area2d, 2); add('q.pave3d', A.surface.area3d, 2); }
  add('q.edge', sum(/^(edge|return):/), 1);
  add('q.curb', sum(/^curb:/), 1);
  add('q.gutter', sum(/^gutter:/), 1);
  add('q.walk', sum(/^walk:/), 1);
  // a walk line is the walk's outer edge: its width times its length (the corners count along the outer curve, so a little high)
  const width = (w) => v.approaches.reduce((s, a) => s + (a.section[w] || 0), 0) / v.approaches.length;
  add('q.walkarea', sum(/^walk:/) * width('walk'), 2);
  add('q.median', v.approaches.reduce((s, a) => s + (a.section.median || 0) * Math.max(0, a.reach - a.stop), 0), 2);
  for (const l of A.layers) add('q.layer', l.volume, 3, l.name + (l.material ? ' (' + l.material + ')' : ''));
  if (A.earth) { if (A.earth.cut > 1e-9) add('q.cut', A.earth.cut, 3); if (A.earth.fill > 1e-9) add('q.fill', A.earth.fill, 3); add('q.eartharea', A.earth.area, 2); }
  return out;
}
const cell = (s) => { let v = String(s); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
export function csv(rows) { return rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'; }
