/* SPDX-License-Identifier: Apache-2.0 */
/**
 * registry.js — the types that build, and the fields of a definition. The panel is made from this: a new type = one preset file in types/ and one line
 * here; a type that is not made of road edges and curb returns draws itself: own: true, resolve(), build() and its own `params` (kept in
 * def.shape[type id]) and `section` (the widths it uses); a new parameter = one line in FIELDS and its use in the engine.
 */
import tee from './types/tee.js';
import cross from './types/cross.js';
import multi from './types/multi.js';
import culdesac from './types/culdesac.js';
import knuckle from './types/knuckle.js';
import roundabout from './types/roundabout.js';
import { INTERCHANGES } from './types/interchange.js';
export const TYPES = [tee, cross, multi, culdesac, knuckle, roundabout, ...INTERCHANGES];
export const typeOf = (id) => TYPES.find((x) => x.id === id) || TYPES[0];
/** at: where in the definition. kind: degrees | station | count | length (meters in the definition) | percent | times | choice */
export const FIELDS = {
  lanes: [{ key: 'thru', kind: 'count', min: 0, max: 8 }, { key: 'left', kind: 'count', min: 0, max: 4 }, { key: 'right', kind: 'count', min: 0, max: 4 }, { key: 'out', kind: 'count', min: 1, max: 8 }],
  section: [{ key: 'lane', kind: 'length' }, { key: 'bay', kind: 'length' }, { key: 'taper', kind: 'length' }, { key: 'merge', kind: 'length' }, { key: 'median', kind: 'length' }, { key: 'shoulder', kind: 'length' }, { key: 'gutter', kind: 'length' }, { key: 'curb', kind: 'length' }, { key: 'walk', kind: 'length' }, { key: 'slope', kind: 'percent' }],
  zone: [{ key: 'radius', kind: 'length' }, { key: 'curve', kind: 'choice', choices: [1, 2, 3] }, { key: 'flat', kind: 'times', when: (z) => z.curve > 1 }, { key: 'shift', kind: 'length', when: (z) => z.curve > 1 },
    { key: 'corner', kind: 'choice', names: 'corner.', choices: ['plain', 'island', 'slip'], then: (z) => { if (z.corner !== 'plain' && z.radius < 25) z.radius = 25; } }, ...['turnw', 'gap', 'nose'].map((key) => ({ key, kind: 'length', when: (z) => z.corner === 'island' || z.corner === 'slip' }))],
};
/** Which turns exist on an approach: a tee's road that runs on has one side road, so one of its two turns leads nowhere. `ring` = engine.js resolve().ring */
export function turnsOf(ring, key) {
  const a = ring.find((q) => q.key === key), others = ring.filter((q) => q.key !== key && q.key !== a.mate);
  // coming in, the driver faces the other way: a road on the approach's outward left is on the driver's right
  const side = (q) => Math.sign(a.ux * q.uy - a.uy * q.ux);
  return { left: others.some((q) => side(q) < 0), right: others.some((q) => side(q) > 0), thru: !!a.mate };
}
export function newDefinition({ type, name, roads, preset, pack, frame, traffic = null }) {
  return { format: 1, type, name, roads, at: null, traffic, approaches: [], zones: [], beyond: preset.beyond, model: 'center', template: '', clip: true, vehicle: '', show: { offsets: true, stations: false }, pack: { id: pack.id, name: pack.name, edition: pack.edition, source: pack.source }, frame };
}
