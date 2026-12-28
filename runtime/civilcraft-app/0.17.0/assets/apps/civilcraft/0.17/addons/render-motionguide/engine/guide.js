/* SPDX-License-Identifier: MIT */
/**
 * guide.js — the hand-off package → the wasm renderer → RGBA pixels. No DOM; runs in the worker, on the page, and under Node.
 * Everything is in the manifest's space (the USD stage: Z up); the glTF's Y up is turned back here.
 */
import { readGlb } from './glb.js';

export const QUALITY = { low: [1, 1024], medium: [2, 2048], high: [3, 3072], extreme: [4, 4096] };   // [samples per pixel side, sun shadow map side]
export const PASSES = ['shaded', 'wire', 'depth', 'ids'];
const BAND = 32;   // output rows per call: progress, cancel, and bounded memory at any size

const fail = (code) => Object.assign(new Error(code), { code });
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const rgb = (hex, d) => (/^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) : d);
const toSrgb = (c) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)));

/** The renderer's parameter block (the order is `enum P` in guide.cpp) for a manifest, a picture size and the scene's bounds. */
export function params(manifest, width, height, pass, ss, min, max) {
  const cam = manifest.camera || {};
  if (cam.projection !== 'perspective' && cam.projection !== 'orthographic') throw fail('no_camera');
  const ortho = cam.projection === 'orthographic';
  const forward = unit(cam.forward), right = unit(cross(forward, cam.up)), up = cross(right, forward);
  const P = cam.proj, W = width * ss, H = height * ss;
  const focal = ortho ? (P ? Math.abs(P[5]) * H / 2 : H / cam.orthoHeight) : (P ? Math.abs(P[5]) * H / 2 : H / 2 / Math.tan((cam.fovY * Math.PI) / 360));
  // a shifted lens (two-point views): the projection's own centre
  const cx = (W / 2) * (1 + (P ? (ortho ? P[12] : -P[8]) : 0)), cy = (H / 2) * (1 - (P ? (ortho ? P[13] : -P[9]) : 0));
  const centre = [0, 1, 2].map((i) => (min[i] + max[i]) / 2), radius = Math.hypot(...sub(max, min)) / 2 || 1;
  const zc = dot(sub(centre, cam.position), forward);
  const sun = manifest.sun && manifest.sun.on ? unit(manifest.sun.dir) : [0, 0, 1];
  const sky = manifest.sky || {};
  const ground = manifest.ground && Number.isFinite(manifest.scene?.groundZ);
  const g = (manifest.materials || []).find((m) => m.key === '__ground')?.openpbr?.base_color;
  return Float64Array.from([
    width, height, ss, PASSES.indexOf(pass), ortho ? 1 : 0, focal, cx, cy,
    ...cam.position, ...right, ...up, ...forward, ...sun, manifest.sun && manifest.sun.on ? 1 : 0,
    ...rgb(sky.zenith, [117, 133, 150]), ...rgb(sky.horizon, [232, 225, 206]),
    ...(g ? g.map(toSrgb) : rgb(sky.ground, [143, 138, 128])),
    ground ? 1 : 0, ground ? manifest.scene.groundZ : 0,
    ...centre, radius,
    Math.max(radius * 1e-4, 1e-4),   // near
    zc - radius, zc + radius,        // the depth picture's white and black
    Math.max(90, (Math.abs(zc) + radius) * 8),   // haze distance
  ]);
}

export async function renderPackage({ wasm, glb, manifest, width, height, opts = {} }, { signal, onProgress } = {}) {
  if (!(width >= 1 && height >= 1 && width <= 8192 && height <= 8192)) throw fail('too_big');
  const pass = PASSES.includes(opts.pass) ? opts.pass : 'shaded';
  const [ss, shadowSide] = QUALITY[opts.quality] || QUALITY.low;
  const scene = await readGlb(glb, manifest);
  if (!scene.count) throw fail('no_scene');
  const p = params(manifest, width, height, pass, ss, scene.min, scene.max);
  const { instance } = await WebAssembly.instantiate(wasm, {});
  const x = instance.exports;
  const alloc = (bytes) => { const at = x.alloc(bytes) >>> 0; if (!at) throw fail('too_big'); return at; };
  const triAt = alloc(scene.count * 44), pAt = alloc(p.byteLength);
  new Uint8Array(x.memory.buffer, triAt, scene.count * 44).set(new Uint8Array(scene.data, 0, scene.count * 44));
  new Float64Array(x.memory.buffer, pAt, p.length).set(p);
  if (!x.setup(pAt, triAt, scene.count, pass === 'shaded' && manifest.sun?.on ? shadowSide : 0, BAND)) throw fail('too_big');
  const out = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += BAND) {
    if (signal?.aborted) throw fail('cancelled');
    const rows = Math.min(BAND, height - y);
    const at = x.band(y, rows) >>> 0;
    out.set(new Uint8Array(x.memory.buffer, at, width * rows * 4), y * width * 4);
    onProgress?.((y + rows) / height);
    await new Promise((r) => setTimeout(r));   // lets an abort through when this runs on the page's thread
  }
  return { rgba: out, width, height, triangles: scene.count, objects: scene.objects };
}
