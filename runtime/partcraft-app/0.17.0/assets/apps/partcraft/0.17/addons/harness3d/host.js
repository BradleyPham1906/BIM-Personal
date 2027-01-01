/* SPDX-License-Identifier: Apache-2.0 */
/**
 * host.js — the Harness in 3-D adapter for World BIM Platform (copied from tools/panels/src/harness3d/hosts/partcraft.js by tools/panels/sync.mjs). 0.12 EC.3.2.
 * Reads the open part's mesh (api.part.mesh(), World BIM Platform's own Y-up millimetres) as the obstacle, and shows each routed bundle as a tube of display bodies
 * (api.model.addBodies, one undo step, replaced on the next run). The model itself is never changed. If this build cannot give the mesh the panel says so
 * and an OBJ or STL file can be read instead.
 */
import { groupMesh, clipMesh, dashMesh } from './lib/harness.js';

const COLORS = ['#c2410c', '#1f6fd0', '#2e9a48', '#7d4bc2', '#b45309', '#0e7490'];

/** World BIM Platform's mesh (positions + indices, or a list of them) as a body of triangles. */
function meshToBody(m) {
  const list = Array.isArray(m) ? m : [m];
  const tris = [];
  for (const x of list) {
    const pos = x && (x.positions || x.vertices), idx = x && (x.indices || x.index);
    if (!pos || !pos.length) continue;
    const P = (i) => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]];
    if (idx && idx.length) for (let i = 0; i + 2 < idx.length; i += 3) tris.push([P(idx[i]), P(idx[i + 1]), P(idx[i + 2])]);
    else for (let i = 0; i + 8 < pos.length; i += 9) tris.push([[pos[i], pos[i + 1], pos[i + 2]], [pos[i + 3], pos[i + 4], pos[i + 5]], [pos[i + 6], pos[i + 7], pos[i + 8]]]);
  }
  if (!tris.length) return null;
  const b = { x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity };
  for (const tr of tris) for (const p of tr) { b.x0 = Math.min(b.x0, p[0]); b.x1 = Math.max(b.x1, p[0]); b.y0 = Math.min(b.y0, p[1]); b.y1 = Math.max(b.y1, p[1]); b.z0 = Math.min(b.z0, p[2]); b.z1 = Math.max(b.z1, p[2]); }
  return { name: 'part', tris, box: b };
}

/** A placed part of an assembly as a body in the assembly's axes (world: 16 numbers, column by column). */
function placedBody(p) {
  const P = p.mesh.positions, m = p.world, pos = new Array(P.length);
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) pos[i + k] = m[k] * P[i] + m[4 + k] * P[i + 1] + m[8 + k] * P[i + 2] + m[12 + k];
  const body = meshToBody({ positions: pos, indices: p.mesh.indices });
  return body && { ...body, id: p.id, name: p.name };
}

export function makeHost(api) {
  const t = api.t;
  // 0.14 MW.520 (add-on API 1.8): in an assembly the placed parts are the obstacle, and the harness is kept in the assembly file
  const asm = api.assembly;
  const inAssembly = () => !!asm && asm.open();
  const bodiesNow = () => asm.parts().map(placedBody).filter(Boolean);
  return {
    id: 'partcraft', notes: [t('harness3d.part.note')],
    // add-on API 1.7: one click on the model. World BIM Platform answers in its own millimeters, Y up, which are the panel's axes here (the open part is read the same way).
    pickPoint: api.model && typeof api.model.pickPoint === 'function' ? async (opts) => {
      if (inAssembly() && asm.pick) { const h = await asm.pick(opts); return h ? { inst: h.inst, at: h.point, normal: h.normal } : null; }   // MW.433: the part clicked, so the point stays on it
      const hit = await api.model.pickPoint(opts); return hit ? { at: hit.point, normal: hit.normal } : null;
    } : undefined,
    /** Where the placed parts are now (instance id → 16 numbers), or null outside an assembly: the panel reads them again before each route. */
    pose: asm ? () => (inAssembly() ? new Map(asm.parts().map((p) => [p.id, p.world])) : null) : undefined,
    // 0.14 MW.433: cables on moving parts (only where this build's api.assembly has joints)
    ...(asm && asm.joints ? {
      parts: () => (inAssembly() ? asm.parts().map((p) => ({ id: p.id, name: p.name, world: p.world, positions: p.mesh.positions, indices: p.mesh.indices })) : []),
      token: () => asm.token(),
      exists: (id) => asm.ids().includes(id),
      joints: () => (inAssembly() ? asm.joints() : []),
      studies: () => (inAssembly() ? asm.studies() : []),
      posesAt: (joint, key, values) => asm.posesAt(joint, key, values),
      goTo: (joint, key, value) => asm.pose(joint, key, value),
      goBack: () => asm.unpose(),
      onParts: (fn) => asm.onChange(fn),
      pickPart: asm.pick ? async (opts) => { const h = await asm.pick(opts); return h ? { inst: h.inst, at: h.point, normal: h.normal } : null; } : undefined,
      lines: (groups, clips, dashed) => {
        if (!inAssembly() || !groups || !groups.length) { asm.draw(null); return; }
        const bodies = groups.map((g, i) => ({ name: g.from + ' - ' + g.to, color: COLORS[i % COLORS.length], mesh: dashed ? dashMesh(g.points, Math.max(0.6, g.od / 2)) : groupMesh(g) }));
        for (const c of clips) bodies.push({ name: c.id, color: '#475569', mesh: clipMesh(c.at, c.normal, c.along, c.size, c.base, c.wall, c.width) });
        asm.draw(bodies);
      },
    } : {}),
    keep: asm ? (data, { quiet = false } = {}) => {
      if (!inAssembly()) return '';
      const changed = asm.data.set(data, t('harness3d.part.keep'), { quiet });
      return data && changed ? t('harness3d.part.kept') : '';
    } : undefined,
    kept: asm ? () => (inAssembly() ? asm.data.get() : null) : undefined,
    async readAssembly() {
      if (inAssembly()) {
        const bodies = bodiesNow();
        if (!bodies.length) throw new Error(t('harness3d.part.asmempty'));
        return { bodies, name: t('harness3d.part.asmname') };
      }
      if (!api.part || typeof api.part.mesh !== 'function') throw new Error(t('harness3d.part.nomesh'));
      const body = meshToBody(await api.part.mesh());
      if (!body) throw new Error(t('harness3d.part.empty'));
      return { bodies: [body], name: t('harness3d.part.name') };
    },
    async show(groups, options, clips = []) {
      if (inAssembly()) throw new Error(t('harness3d.part.asmshow'));   // display bodies belong to a part
      if (!api.model || typeof api.model.addBodies !== 'function') throw new Error(t('harness3d.part.nobodies'));
      const bodies = groups.map((g, i) => ({ name: g.from + ' - ' + g.to, color: COLORS[i % COLORS.length], mesh: groupMesh(g) }));
      if (!bodies.length) throw new Error(t('harness3d.part.nopaths'));
      for (const c of clips) bodies.push({ name: (c.name || t('harness3d.via.clip', { size: c.size })) + ' ' + c.id, color: '#475569', mesh: clipMesh(c.at, c.normal, c.along, c.size, c.base, c.wall, c.width) });
      const n = await api.model.addBodies('harness', bodies, { name: t('harness3d.part.group'), label: t('harness3d.part.label'), fit: false });
      void options;
      return t('harness3d.part.shown', { n: groups.length });
    },
  };
}
