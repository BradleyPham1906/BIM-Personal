/* SPDX-License-Identifier: Apache-2.0 */
/**
 * layout.js - the automated mold creator (G3) and the automatic cooling layout. Pure functions over bounds in mm.
 *   boundsOf(nodes) -> { min, max, size }       nodes = flat xyz array in mm
 *   autoMold(bounds, { margin }) -> { size, min, max }        mold block = part bounds grown by margin on every side
 *   moldBodies(bounds, mold) -> display bodies (two plates, split across the thinnest direction)
 *   autoCooling(bounds, { diameter, pitch, offset }) -> channels [{ id, d, path }]   straight channels on both sides of the part
 *   coolingAdvice(thickness) -> { diameter, pitch, offset }   the usual rules of thumb, shown as a starting point
 */
export function boundsOf(nodes) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < nodes.length; i += 3) for (let d = 0; d < 3; d++) { const v = nodes[i + d]; if (v < min[d]) min[d] = v; if (v > max[d]) max[d] = v; }
  return { min, max, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] };
}
/** Axis order: [thin, long, wide] by size. */
export function axesOf(size) { const o = [0, 1, 2].sort((a, b) => size[a] - size[b]); return { thin: o[0], wide: o[1], long: o[2] }; }
export function autoMold(b, { margin = 40 } = {}) {
  const min = b.min.map((x) => x - margin), max = b.max.map((x) => x + margin);
  return { min, max, size: max.map((x, i) => x - min[i]) };
}
export function moldBodies(b, mold) {
  const m = mold && mold.size && mold.size.some((x) => x > 0) ? { size: mold.size, min: b.min.map((x, i) => (b.min[i] + b.max[i]) / 2 - mold.size[i] / 2), max: b.min.map((x, i) => (b.min[i] + b.max[i]) / 2 + mold.size[i] / 2) } : autoMold(b, mold || {});
  const { thin } = axesOf(b.size), mid = (b.min[thin] + b.max[thin]) / 2;
  const lo = m.min.slice(), hi = m.max.slice(), lo2 = m.min.slice(), hi2 = m.max.slice();
  hi[thin] = mid; lo2[thin] = mid;
  return [{ name: 'cavity plate', color: '#5b7a99', box: [...lo, ...hi], opacity: 0.18 }, { name: 'core plate', color: '#8a8f98', box: [...lo2, ...hi2], opacity: 0.18 }];
}
export function coolingAdvice(thickness) {
  const t = Math.max(0.5, thickness || 2), d = Math.min(14, Math.max(6, 2.5 * t + 3));
  return { diameter: Math.round(d), pitch: Math.round(3.5 * d), offset: Math.round(2 * d) };
}
export function autoCooling(b, { diameter = 8, pitch = 25, offset = 15 } = {}) {
  const { thin, wide, long } = axesOf(b.size), out = [];
  const nRows = Math.max(1, Math.floor(b.size[wide] / pitch) + 1), span = (nRows - 1) * pitch, start = (b.min[wide] + b.max[wide]) / 2 - span / 2;
  const ext = Math.min(b.size[long] * 0.15, 20);
  let n = 1;
  for (const side of [-1, 1]) {
    const c = side < 0 ? b.min[thin] - offset : b.max[thin] + offset;
    for (let r = 0; r < nRows; r++) {
      const a = [0, 0, 0], z = [0, 0, 0];
      a[thin] = c; z[thin] = c; a[wide] = start + r * pitch; z[wide] = a[wide]; a[long] = b.min[long] - ext; z[long] = b.max[long] + ext;
      out.push({ id: 'c' + n++, d: diameter, path: [a, z] });
    }
  }
  return out.slice(0, 64);
}
