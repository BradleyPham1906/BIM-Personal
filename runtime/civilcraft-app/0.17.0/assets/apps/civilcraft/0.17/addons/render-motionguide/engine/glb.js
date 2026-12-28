/* SPDX-License-Identifier: MIT */
/**
 * glb.js — the hand-off's scene.glb → the renderer's triangles (engine/api.hpp's 44-byte Triangle), in Z up. Reads what our own
 * glTF writer writes: node matrices, triangle primitives, plain (not sparse) accessors, base color factors and textures, COLOR_0.
 * Triangle words: color = 0xAARRGGBB (AA 0 = solid, 1–255 = glass opacity); group = object number | feature edges << 24
 * (bit 24: edge a–b, 25: b–c, 26: c–a), so the wireframe shows the model's edges and not the triangulation's.
 */
const COMP = { 5121: [Uint8Array, 1, 255], 5123: [Uint16Array, 2, 65535], 5125: [Uint32Array, 4, 1], 5126: [Float32Array, 4, 1] };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const lin2srgb = (c) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)));
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function chunks(glb) {
  const u8 = glb instanceof Uint8Array ? glb : new Uint8Array(glb);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.length < 20 || dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a .glb file');
  let json = null, bin = new Uint8Array(0);
  for (let at = 12; at + 8 <= u8.length;) {
    const n = dv.getUint32(at, true), type = dv.getUint32(at + 4, true), body = u8.subarray(at + 8, at + 8 + n);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(body));
    else if (type === 0x004e4942) bin = body;
    at += 8 + n;
  }
  if (!json) throw new Error('not a .glb file');
  return { json, bin };
}

/** The mean color of an embedded picture (where the platform can decode one), else gray: this engine does not map textures. */
async function meanColor(g, bin, index) {
  const tex = g.textures?.[index], img = g.images?.[tex?.source ?? tex?.extensions?.EXT_texture_webp?.source];
  const view = img && g.bufferViews[img.bufferView];
  if (!view || typeof createImageBitmap !== 'function' || typeof OffscreenCanvas !== 'function') return [180, 180, 180];
  try {
    const bmp = await createImageBitmap(new Blob([bin.slice(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)], { type: img.mimeType }));
    const c = new OffscreenCanvas(16, 16).getContext('2d');
    c.drawImage(bmp, 0, 0, 16, 16);
    const d = c.getImageData(0, 0, 16, 16).data, sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += d[i + k];
    return sum.map((v) => Math.round(v / 256));
  } catch { return [180, 180, 180]; }
}

export async function readGlb(glb, manifest = {}) {
  const { json: g, bin } = chunks(glb);
  const glass = new Map();   // gltf material name → see-through weight, from the manifest's materials
  for (const m of manifest.materials || []) if (m.openpbr?.transmission_weight > 0 && String(m.key).startsWith('mat:')) glass.set('Material ' + m.key.slice(4), m.openpbr.transmission_weight);

  const read = (i) => {
    const a = g.accessors[i], v = g.bufferViews[a.bufferView], [Type, size] = COMP[a.componentType], n = WIDTH[a.type];
    const stride = v.byteStride || n * size, start = (v.byteOffset || 0) + (a.byteOffset || 0);
    if (start + (a.count - 1) * stride + n * size > bin.length) throw new Error('.glb: data runs past its end');
    const out = new Type(a.count * n), dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
    const get = { 5121: (o) => dv.getUint8(o), 5123: (o) => dv.getUint16(o, true), 5125: (o) => dv.getUint32(o, true), 5126: (o) => dv.getFloat32(o, true) }[a.componentType];
    for (let k = 0; k < a.count; k++) for (let j = 0; j < n; j++) out[k * n + j] = get(start + k * stride + j * size);
    return { data: out, n, count: a.count, scale: COMP[a.componentType][2] };
  };

  const mats = [];
  for (const m of g.materials || []) {
    const pbr = m.pbrMetallicRoughness || {}, f = pbr.baseColorFactor || [1, 1, 1, 1];
    let color = [lin2srgb(f[0]), lin2srgb(f[1]), lin2srgb(f[2])];
    if (pbr.baseColorTexture) color = await meanColor(g, bin, pbr.baseColorTexture.index);
    else if (!pbr.baseColorFactor) color = [205, 205, 205];   // unpainted
    const see = glass.get(m.name) ?? (m.alphaMode === 'BLEND' ? 1 - f[3] : 0);
    mats.push({ color, alpha: see > 0 ? Math.max(1, Math.round(255 * (1 - 0.68 * Math.min(1, see)))) : 0 });
  }

  // every node that draws a mesh, with its world matrix
  const drawn = [];
  const walk = (i, parent, depth) => {
    const node = g.nodes[i];
    if (!node || depth > 80) return;
    const m = node.matrix ? mul(parent, node.matrix) : parent;
    if (node.mesh !== undefined) drawn.push({ mesh: g.meshes[node.mesh], m });
    for (const c of node.children || []) walk(c, m, depth + 1);
  };
  for (const i of g.scenes?.[g.scene || 0]?.nodes || []) walk(i, IDENT, 0);

  let count = 0;
  for (const d of drawn) for (const p of d.mesh.primitives) if ((p.mode ?? 4) === 4) count += Math.floor((p.indices !== undefined ? g.accessors[p.indices].count : g.accessors[p.attributes.POSITION].count) / 3);
  if (count > 12e6) throw Object.assign(new Error('too_big'), { code: 'too_big' });
  const data = new ArrayBuffer(count * 44), F = new Float32Array(data), U = new Uint32Array(data);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let t = 0, object = 0;
  for (const d of drawn) {
    object++;
    const m = d.m;
    const tris = [];   // of this object, all primitives: their edges are matched by position
    for (const p of d.mesh.primitives) {
      if ((p.mode ?? 4) !== 4) continue;
      const pos = read(p.attributes.POSITION), idx = p.indices !== undefined ? read(p.indices).data : null;
      const col = p.attributes.COLOR_0 !== undefined ? read(p.attributes.COLOR_0) : null;
      const mat = mats[p.material] || { color: [205, 205, 205], alpha: 0 };
      const world = new Array(pos.count);
      for (let v = 0; v < pos.count; v++) {
        const x = pos.data[v * 3], y = pos.data[v * 3 + 1], z = pos.data[v * 3 + 2];
        const wx = m[0] * x + m[4] * y + m[8] * z + m[12], wy = m[1] * x + m[5] * y + m[9] * z + m[13], wz = m[2] * x + m[6] * y + m[10] * z + m[14];
        world[v] = [wx, -wz, wy];   // glTF Y up → the stage's Z up
      }
      const n = idx ? idx.length : pos.count;
      for (let k = 0; k + 2 < n; k += 3) {
        const iv = [0, 1, 2].map((q) => (idx ? idx[k + q] : k + q));
        let color = mat.color;
        if (col) color = color.map((c, j) => Math.round(c * lin2vertex(col, iv, j)));
        tris.push({ v: iv.map((i) => world[i]), color: (mat.alpha << 24 | color[0] << 16 | color[1] << 8 | color[2]) >>> 0 });
      }
    }
    const edges = new Map(), key = (p) => p[0].toFixed(5) + ',' + p[1].toFixed(5) + ',' + p[2].toFixed(5);
    for (const tri of tris) {
      const [a, b, c] = tri.v;
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      tri.n = [nx / l, ny / l, nz / l];
      const k = tri.v.map(key);
      tri.e = [0, 1, 2].map((q) => { const a1 = k[q], b1 = k[(q + 1) % 3]; return a1 < b1 ? a1 + '|' + b1 : b1 + '|' + a1; });
      for (const e of tri.e) { const list = edges.get(e); if (list) list.push(tri); else edges.set(e, [tri]); }
    }
    for (const tri of tris) {
      let mask = 0;
      tri.e.forEach((e, q) => {
        const list = edges.get(e);
        // an edge of the model: open, shared by more than two faces, or a crease over about 15 degrees
        if (list.length !== 2 || Math.abs(list[0].n[0] * list[1].n[0] + list[0].n[1] * list[1].n[1] + list[0].n[2] * list[1].n[2]) < 0.966) mask |= 1 << q;
      });
      const at = t * 11;
      for (let q = 0; q < 3; q++) for (let j = 0; j < 3; j++) { const x = tri.v[q][j]; F[at + q * 4 + j] = x; if (x < min[j]) min[j] = x; if (x > max[j]) max[j] = x; }
      U[at + 3] = tri.color;
      U[at + 7] = ((object & 0xffffff) | (mask << 24)) >>> 0;
      t++;
    }
  }
  return { data, count: t, objects: object, min, max };
}

/** One channel of a triangle's mean vertex color, as an sRGB multiplier (COLOR_0 is linear). */
function lin2vertex(col, iv, j) {
  return lin2srgb((col.data[iv[0] * col.n + j] + col.data[iv[1] * col.n + j] + col.data[iv[2] * col.n + j]) / 3 / col.scale) / 255;
}
