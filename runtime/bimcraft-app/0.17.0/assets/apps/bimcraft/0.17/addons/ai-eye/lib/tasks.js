/* SPDX-License-Identifier: Apache-2.0 */
/**
 * tasks.js — the engineering tasks of the AI-eye Visual Tester and their checks. A check reads the open model and changes nothing.
 * reader = { levels(), equipment(), runs(), ports(), analytical() → Promise<model|null> }. Each check → { id, label, ok, detail }.
 */
const TOL = 100;   // mm
const near = (a, b, t = TOL) => Math.abs(a - b) <= t;

export const TASKS = [
  {
    id: 'hvac-supply', discipline: 'HVAC', title: 'Supply air to three diffusers',
    goal: 'Start a new building with one level, 3000 mm high. Place one air handling unit at (2000, 2000) and three supply diffusers at (6000, 1000), (6000, 3000) and (9000, 2000), in mm. Give each diffuser 150 L/s and connect all of them to the air handler with ducts. Work through the interface where you can, and look at the screen after each stage.',
  },
  {
    id: 'frame-bay', discipline: 'Structural', title: 'One framed bay: four columns and four beams',
    goal: 'Start a new building with two levels, 3000 mm apart. On the lower level place four columns at (0, 0), (6000, 0), (6000, 4000) and (0, 4000), in mm, and join their tops with four beams, one along each side of the bay. Work through the interface where you can, and look at the screen after each stage.',
  },
];
export const taskById = (id) => TASKS.find((t) => t.id === id) || null;

const row = (id, label, ok, detail) => ({ id, label, ok: !!ok, detail: String(detail) });

async function hvac(r) {
  const levels = r.levels();
  const eq = r.equipment(), ahu = eq.filter((e) => e.kind === 'ahu'), dif = eq.filter((e) => e.kind === 'diffuser');
  const runs = r.runs().filter((x) => x.kind === 'duct');
  const ports = r.ports();
  const joined = (e) => ports.some((p) => p.ownerGuid === e.guid && p.kind === 'duct' && p.connectedTo !== null && p.connectedTo !== undefined);
  const flows = r.airflows(dif.map((d) => d.id));
  const at = [[6000, 1000], [6000, 3000], [9000, 2000]];
  const placed = at.filter(([x, y]) => dif.some((d) => near(d.x, x, 300) && near(d.y, y, 300))).length;
  return [
    row('level', 'A building with a level is open', levels.length >= 1, levels.length + ' level(s)'),
    row('ahu', 'One air handling unit', ahu.length === 1, ahu.length + ' placed'),
    row('diffusers', 'Three diffusers at the given points (within 300 mm)', dif.length === 3 && placed === 3, dif.length + ' placed, ' + placed + ' at the given points'),
    row('ducts', 'Duct runs are in the model', runs.length >= 1, runs.length + ' run(s)'),
    row('diffusers-joined', 'Every diffuser is connected to a duct', dif.length > 0 && dif.every(joined), dif.filter(joined).length + ' of ' + dif.length + ' connected'),
    row('ahu-joined', 'The air handling unit is connected to a duct', ahu.length > 0 && ahu.every(joined), ahu.filter(joined).length + ' of ' + ahu.length + ' connected'),
    row('airflow', 'Each diffuser has 150 L/s', dif.length > 0 && flows.every((f) => near(f, 150, 1)), 'airflows: ' + (flows.map((f) => f || 'none').join(', ') || 'none')),
  ];
}

async function frame(r) {
  const levels = r.levels();
  const am = await r.analytical();
  const nodes = new Map((am?.nodes || []).map((n) => [n.id, n]));
  const P = (id) => { const n = nodes.get(id); return n ? [n.x, n.y, n.z] : null; };   // the file's units are mm
  // one element can be several members (split where another meets it): take the two ends farthest apart
  const byElement = new Map();
  for (const m of am?.members || []) { const key = m.element || m.id; if (!byElement.has(key)) byElement.set(key, []); byElement.get(key).push(...(m.ends || []).map(P).filter(Boolean)); }
  const span = (pts) => { let best = null, d = -1; for (const a of pts) for (const b of pts) { const x = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (x > d) { d = x; best = { i: a, j: b }; } } return best; };
  const members = [...byElement.values()].map(span).filter(Boolean);
  const vertical = (m) => Math.abs(m.i[2] - m.j[2]) > 1000 && near(m.i[0], m.j[0]) && near(m.i[1], m.j[1]);
  const cols = members.filter(vertical), beams = members.filter((m) => !vertical(m) && near(m.i[2], m.j[2], 300));
  const corners = [[0, 0], [6000, 0], [6000, 4000], [0, 4000]];
  const atCorner = corners.filter(([x, y]) => cols.some((c) => near(c.i[0], x) && near(c.i[1], y))).length;
  const tops = cols.map((c) => (c.i[2] > c.j[2] ? c.i : c.j));
  const onColumn = (e) => tops.some((t) => near(e[0], t[0], 200) && near(e[1], t[1], 200) && near(e[2], t[2], 350));
  const held = beams.filter((b) => onColumn(b.i) && onColumn(b.j)).length;
  const sides = corners.map((c, i) => [c, corners[(i + 1) % 4]]).filter(([a, b]) => beams.some((m) => (near(m.i[0], a[0], 300) && near(m.i[1], a[1], 300) && near(m.j[0], b[0], 300) && near(m.j[1], b[1], 300)) || (near(m.j[0], a[0], 300) && near(m.j[1], a[1], 300) && near(m.i[0], b[0], 300) && near(m.i[1], b[1], 300)))).length;
  return [
    row('levels', 'Two levels 3000 mm apart', levels.length >= 2 && near(Math.abs(levels[1].elevation - levels[0].elevation), 3000, 10), levels.length + ' level(s)'),
    row('columns', 'Four columns, one at each corner', cols.length === 4 && atCorner === 4, cols.length + ' column(s), ' + atCorner + ' of 4 corners'),
    row('beams', 'Four beams, one along each side', beams.length === 4 && sides === 4, beams.length + ' beam(s), ' + sides + ' of 4 sides'),
    row('supported', 'Both ends of every beam land on a column top', beams.length > 0 && held === beams.length, held + ' of ' + beams.length + ' beams'),
  ];
}

export async function runChecks(id, reader) {
  if (!taskById(id)) throw new Error('There is no task "' + String(id).slice(0, 40) + '".');
  if (!reader.hasModel()) return [row('level', 'A building model is open', false, 'no model is open')];
  return id === 'hvac-supply' ? hvac(reader) : frame(reader);
}
