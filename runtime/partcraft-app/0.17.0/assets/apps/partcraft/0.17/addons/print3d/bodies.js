/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file — words come from the add-on's lang/en.json (api.t); this file returns keys and numbers. */
/**
 * bodies.js — what World BIM Platform puts on the print stage (roadmap PS.7). DOM-free, so Node and the page run the same code.
 *
 * World BIM Platform's world is Y up, millimetres; the bed is Z up with its corner at 0,0, so a point (x, y, z) of the part is (x, −z, y) on the bed.
 *
 *   toPrinter([x, y, z]) → [x, −z, y]
 *   bodiesOf({ regen, part, mode, asm, builds, world, applyMat, paint? }) → { bodies: [{ id, name, tris, colors? }], left: [{ id, name, why: { kind, n } }], notBuilt: string | null }
 *       tris = printer triangles [[ [x,y,z] ×3 ]…], left where they are (not yet centred on the bed)
 *       In an assembly, bought parts and fasteners stay off the bed unless `bought`; copies a configurations row leaves out stay off.
 *       left = bodies that are not closed solids, with the first fault print3d.js finds ('open', 'nonmanifold', 'flipped', 'inverted', 'selfintersect', 'empty')
 *   centred(tris) → { tris, size } standing on 0 and centred on the origin, as the stage's place() wants them
 *   signature({ regen, part, mode, asm }) → a string that changes when the bodies may have
 */
import { meshFromTriangles, printCheck } from '../../print3d.js';
import { outSet } from '../../asm-out.js';
import { heldOff } from './have-ready.js';   // MW.1557

export const toPrinter = (p) => [p[0], -p[2], p[1]];

/** Triangles of a World BIM Platform mesh {positions, indices} (Y up) as printer triangles, only those picked by `use(triangleIndex)`. */
function trisOf(mesh, use = null, matrix = null, applyMat = null, colors = null, support = null) {
  const P = mesh.positions, I = mesh.indices, out = [], paint = [], marks = [];
  const pt = (i) => {
    let p = [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
    if (matrix && applyMat) p = applyMat(matrix, p);
    return toPrinter(p);
  };
  for (let k = 0; k < I.length / 3; k++) if (!use || use(k)) { out.push([pt(I[3 * k]), pt(I[3 * k + 1]), pt(I[3 * k + 2])]); paint.push(colors?.[k] || null); marks.push(support?.[k] || null); }
  if (support && marks.some(Boolean)) out.support = marks;   // MW.1359: 'enforce' | 'block' | null for each triangle
  if (colors && paint.some(Boolean)) out.colors = paint;   // MW.882: one color for each triangle ('#rrggbb' | null), for the purge estimate
  return out;
}

/** The first thing that makes these triangles not a closed solid, or null. Uses the same check as Check for 3D printing. */
export function closedFault(tris) {
  if (!tris.length) return { kind: 'empty', n: 0 };
  const rep = printCheck(meshFromTriangles(tris.map((p) => ({ p }))), { bed: null });
  const bad = rep.problems.find((p) => ['empty', 'open', 'nonmanifold', 'flipped', 'inverted', 'selfintersect'].includes(p.kind));
  return bad ? { kind: bad.kind, n: bad.n || 0 } : null;
}

export function bodiesOf({ regen, part, mode, asm, builds, world, applyMat, paint = null, mark = null, only = null, bought = false }) {   // bought (MW.1557): put bought parts, screws, nuts and washers on the bed too; mark (MW.1359): ({ mesh, regen, part }) → { mesh, support }; only (MW.1281): one body id, hidden or not
  const bodies = [], left = [];
  const judge = (id, name, tris) => { const why = closedFault(tris); if (why) left.push({ id, name, why }); else bodies.push({ id, name, tris, ...(tris.colors ? { colors: tris.colors } : {}), ...(tris.support ? { support: tris.support } : {}) }); };
  if (mode === 'assembly') {
    if (!asm || !builds || !world) return { bodies, left, notBuilt: 'assembly' };
    const out = outSet(asm), held = bought ? new Set() : heldOff(asm);   // MW.1557
    for (const inst of asm.instances || []) {
      if (out.has(inst.id) || held.has(inst.id)) continue;
      const b = builds.get(inst.part);
      if (!b?.mesh) return { bodies: [], left: [], notBuilt: 'assembly' };
      const of = asm.parts?.[inst.part]?.part, m = mark?.({ mesh: b.mesh, regen: b, part: of }) || { mesh: b.mesh, support: null };
      judge('i:' + inst.id, inst.name || inst.id, trisOf(m.mesh, null, world.get(inst.id), applyMat, paint?.({ mesh: m.mesh, faces: b.faces, part: of, inst }), m.support));
    }
    return { bodies, left, notBuilt: null };
  }
  const mesh = regen?.mesh;
  if (!mesh || !mesh.indices.length) {
    const bad = regen ? [...regen.results.values()].find((r) => r.status === 'error') : null;
    return { bodies, left, notBuilt: bad ? String(bad.error || bad.message || 'error') : '' };
  }
  const marked = mark?.({ mesh, regen, part }) || { mesh, support: null }, use = marked.mesh, support = marked.support;
  const info = part?.bodyInfo || {}, colors = paint?.({ mesh: use, faces: regen.faces, part, inst: null }) || null;
  if (only && regen.faceBody && mesh.triFace && (regen.bodies || []).some((b) => b.id === only)) {   // MW.1281: Send to 3D print, this body alone
    const tris = trisOf(use, (k) => regen.faceBody[use.triFace[k]] === only, null, null, colors, support);
    if (tris.length) judge('b:' + only, info[only]?.name || (part?.name || 'Part') + ' ' + only, tris);
  } else if (regen.exact && regen.faceBody && mesh.triFace && (regen.bodies || []).length > 1) {
    const ids = regen.bodies.map((b) => b.id);
    for (const id of ids) {
      if (info[id]?.hidden) continue;
      const tris = trisOf(use, (k) => regen.faceBody[use.triFace[k]] === id, null, null, colors, support);
      if (tris.length) judge('b:' + id, info[id]?.name || (part?.name || 'Part') + ' ' + id, tris);
    }
  } else {
    judge('b:part', part?.name || 'Part', trisOf(use, null, null, null, colors, support));
  }
  return { bodies, left, notBuilt: null };
}

/** Standing on 0 (lowest point) and centred on the origin in x and y. */
export function centred(tris) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const t of tris) for (const p of t) for (let k = 0; k < 3; k++) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k]; }
  const cx = (lo[0] + hi[0]) / 2, cy = (lo[1] + hi[1]) / 2;
  return { tris: tris.map((t) => t.map((p) => [p[0] - cx, p[1] - cy, p[2] - lo[2]])), size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] };
}

export function signature({ regen, part, mode, asm }) {
  if (mode === 'assembly') return 'asm:' + (asm?.instances || []).map((i) => i.id + (i.place || []).join(',')).join('|') + ':' + JSON.stringify(Object.keys(asm?.parts || {}));
  return 'part:' + (part?.name || '') + ':' + (regen?.mesh ? regen.mesh.indices.length + ':' + regen.mesh.positions.length : 'none') + ':' + JSON.stringify(part?.bodyInfo || {});
}
