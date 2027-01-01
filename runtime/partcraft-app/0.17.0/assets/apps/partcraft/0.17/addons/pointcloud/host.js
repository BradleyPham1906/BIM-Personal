/* SPDX-License-Identifier: Apache-2.0 */
/**
 * hosts/part.js — the World BIM Platform adapter of the Point clouds add-on (ORS4.41; copied to partcraft/dev/addons/pointcloud/host.js by
 * tools/pointcloud-adapters/sync.mjs). World BIM Platform's view is millimetres, Y up, a three.js camera (window.partcraft.view3d), so the glue is:
 *   the view      the cloud hangs in view.scene under a group whose matrix takes the file's units (Z up) to the part's (mm, Y up);
 *                 renderer.render is wrapped so tiles are picked for each frame; the section cut cuts the cloud too
 *   the part      compare: the points colored by their distance from the part, a table per body; or the part colored by its distance from the points
 *   measure       two clicks on scan points (they snap to the nearest point)
 *   fit           a flat, cylindrical or spherical face fitted to the points around a click, added to the Surfaces set (reverse.js fitPoints)
 *   the file      a link to the open cloud and its place is kept in the part file (api.file), and by the person's choice the scan itself too
 * The file readers World BIM Platform does not have are the add-on's own copies in app/. No ground classification here (ground = false).
 */
import * as THREE from 'three';
import * as las from './app/las.js';
import { setT } from './app/i18n.js';
import { placement } from './common.js';
import { packScan, unpackScan } from './keep.js';
import { el, field, numInput } from './ui.js';
import * as N from '../../nurbs/index.js';
import { fitPoints } from '../../nurbs/reverse.js';

export const ground = false;
export const noteKey = 'pcx.note.part';
export const accept = '.las,.laz,.e57,.ply,.obj,.usdz,.usdc,.glb,.pcd,.ptx,.xyz,.pts';
export const engineDeps = () => ({ las });
export const readers = () => import('./app/pointcloud.js');
export const e57 = () => import('./app/e57.js');

/** A part file holds at most 4 million characters of one add-on's data. */
export const PART_KEEP_MAX = 3800000;
const UNIT_M = { m: 1, ft: 0.3048, ftUS: 1200 / 3937, usft: 1200 / 3937 };
const unitOf = (c) => (c && c.meta && UNIT_M[c.meta.unit]) || 1;
const pc = () => window.partcraft || null;
const view3 = () => pc()?.view3d || null;

let API = null;
let current = null;   // { view, host, wrap, undo }
let link = null;      // the part file's saved link: { id, file, T, how, place }
const cache = new Map();
const files = new Map();   // cloud id → the scan file it was built from, while this page is open
const overlays = new Set();

// ------------------------------------------------------------------ where the person put the scan
const PLACE0 = Object.freeze({ x: 0, y: 0, z: 0, turn: 0, scale: 1, hidden: false });
let place = { ...PLACE0 };
function cleanPlace(p) {
  const n = (v, d) => (Number.isFinite(Number(v)) && Math.abs(Number(v)) < 1e9 ? Number(v) : d);
  return { x: n(p?.x, 0), y: n(p?.y, 0), z: n(p?.z, 0), turn: n(p?.turn, 0), scale: n(p?.scale, 1) > 0 ? n(p?.scale, 1) : 1, hidden: !!p?.hidden };
}
/** File coordinates (Z up) → the part's axes (Y up): (x, y, z) → (x, z, −y). */
const Z_UP = () => new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
/** Engine scene (file units, Z up) → the part (mm, Y up): units and axes, then the person's scale and turn about the middle of the scan, then their move. */
function sceneMatrix(ctx) {
  const c = ctx.cloud, k = unitOf(c) * 1000;
  const M = Z_UP().multiply(new THREE.Matrix4().makeScale(k, k, k));
  if (!c) return M;
  const T = placementOf(ctx).T;
  const mid = new THREE.Vector3(...[0, 1, 2].map((i) => (c.bounds.min[i] + c.bounds.max[i]) / 2 - c.origin[i] + T[i])).applyMatrix4(M);
  const about = new THREE.Matrix4().makeTranslation(mid.x, mid.y, mid.z)
    .multiply(new THREE.Matrix4().makeRotationY((place.turn * Math.PI) / 180))
    .multiply(new THREE.Matrix4().makeScale(place.scale, place.scale, place.scale))
    .multiply(new THREE.Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z));
  return new THREE.Matrix4().makeTranslation(place.x, place.y, place.z).multiply(about).multiply(M);
}

/** The part view's camera as the engine sees it: every point and length taken back into the cloud's scene. */
function engineCamera(view, ctx) {
  const M = sceneMatrix(ctx), inv = M.clone().invert(), k = unitOf(ctx.cloud) * 1000 * place.scale;
  const cam = view.camera, down = (v) => v.applyMatrix4(inv).toArray();
  cam.updateMatrixWorld();
  const height = cam.isPerspectiveCamera ? 2 * cam.position.distanceTo(view.controls.target) * Math.tan((cam.fov * Math.PI) / 360) / cam.zoom : (cam.top - cam.bottom) / cam.zoom;
  const fwd = cam.getWorldDirection(new THREE.Vector3());
  // a parallel view has no eye: one very far back with a matching narrow angle gives the engine the right size of a pixel
  const far = height * 1000, D = cam.isPerspectiveCamera ? cam.position.distanceTo(view.controls.target) : far;
  const eye = cam.isPerspectiveCamera ? cam.position.clone() : view.controls.target.clone().addScaledVector(fwd, -far);
  const viewProj = () => new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(M).elements.slice();
  return {
    eye: down(eye), target: down(view.controls.target.clone()), fov: (2 * Math.atan(height / 2 / D) * 180) / Math.PI,
    persp: !!cam.isPerspectiveCamera, w: view.w, h: view.h, height: height / k, viewProj,
    /** The near and far planes are widened so the whole scan is drawn. */
    clip(r) {
      const R = r * k, d = cam.position.distanceTo(view.controls.target);
      const nearW = cam.isPerspectiveCamera ? cam.near : Math.min(cam.near, d - 2 * R), farW = Math.max(cam.far, d + 2 * R);
      if (nearW !== cam.near || farW !== cam.far) { cam.near = nearW; cam.far = farW; cam.updateProjectionMatrix(); }
    },
    ray(x, y) {
      const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((x / view.w) * 2 - 1, 1 - (y / view.h) * 2), cam);
      const o = down(rc.ray.origin.clone()), q = down(rc.ray.origin.clone().add(rc.ray.direction)), d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(...d) || 1;
      return { o, d: d.map((v) => v / l) };
    },
    fit(bb) {
      const box = new THREE.Box3(new THREE.Vector3(...bb.min), new THREE.Vector3(...bb.max)).applyMatrix4(M);
      if (view.mesh) box.union(view.box);   // the part stays in the picture with the scan
      view.frameBox(box.min.toArray(), box.max.toArray(), 0);
    },
    orbit(dx) { view.orbitBy(dx, 0); },
  };
}

/** The cloud's own shader learns the view's section plane. */
function clipMaterial(m, planes) {
  if (typeof m.vertexShader !== 'string') { m.clippingPlanes = planes; return; }
  if (!m.userData.ccClip) {
    m.userData.ccClip = true;
    m.vertexShader = '#include <clipping_planes_pars_vertex>\n' + m.vertexShader.replace(/vec4 mv = modelViewMatrix \* vec4\(position, 1\.0\);/, 'vec4 mv = modelViewMatrix * vec4(position, 1.0); vec4 mvPosition = mv;\n    #include <clipping_planes_vertex>\n   ');
    m.fragmentShader = '#include <clipping_planes_pars_fragment>\n' + m.fragmentShader.replace('void main(){', 'void main(){\n    #include <clipping_planes_fragment>\n    ');
    m.clipping = true;
    m.needsUpdate = true;
  }
  if ((m.clippingPlanes?.length || 0) !== planes.length) m.needsUpdate = true;
  m.clippingPlanes = planes;
}

function build(view, ctx) {
  const wrap = new THREE.Group(); wrap.name = 'pointcloud-units';
  wrap.matrixAutoUpdate = false;
  const refresh = () => { wrap.matrix.copy(sceneMatrix(ctx)); wrap.matrixWorldNeedsUpdate = true; wrap.visible = !place.hidden; wrap.updateMatrixWorld(true); };
  const none = () => {};
  let drawFn = none, radiusFn = null;
  const own = Object.prototype.hasOwnProperty.call(view.renderer, 'render') ? view.renderer.render : null;
  const render0 = view.renderer.render.bind(view.renderer);
  view.renderer.render = (scene, camera) => {
    if (scene === view.scene && drawFn !== none) {
      refresh();
      const plane = view.sectionPlane();
      wrap.traverse((o) => { if (o.isPoints) clipMaterial(o.material, plane ? [plane] : []); });
      drawFn();
    }
    return render0(scene, camera);
  };
  const radius0 = () => (view.size || 100) / (unitOf(ctx.cloud) * 1000);
  const host = {
    id: 'part', renderer: view.renderer, canvas: view.canvas, frames: 0,
    get cam() { refresh(); return engineCamera(view, ctx); },
    scene: { add: (g) => { if (!wrap.parent) view.scene.add(wrap); wrap.add(g); }, remove: (g) => { wrap.remove(g); if (!wrap.children.length) wrap.removeFromParent(); } },
    get data() { const o = ctx.cloud ? ctx.cloud.origin : [0, 0, 0], T = ctx.cloud ? placementOf(ctx).T : [0, 0, 0]; return { origin: { x: o[0] - T[0], y: o[1] - T[1], z: o[2] - T[2] }, exag: 1 }; },
    get draw() { return none; },
    set draw(fn) { drawFn = fn; },
    get radius() { return radiusFn || radius0; },
    set radius(fn) { radiusFn = fn === radius0 ? null : fn; },
    invalidate: () => view.render(),
  };
  return { view, host, wrap, undo: () => { if (own) view.renderer.render = own; else delete view.renderer.render; wrap.removeFromParent(); view.render(); } };
}

export function app(ctx) {
  const view = view3();
  if (!view || !view.renderer) return null;
  return {
    show3D: async () => {},
    get view3d() {
      if (!current || current.view !== view) {
        current = build(view, ctx);
        view.canvas.parentElement?.setAttribute('data-view3d', '');   // the add-on's lasso and box tools look for the 3D area by this
      }
      return { view: current.host };
    },
  };
}

// ------------------------------------------------------------------ the part as the cloud sees it
const mesh = () => { const m = pc()?.regen?.mesh; return m && m.indices && m.indices.length >= 3 ? m : null; };
function meshBox() {
  const m = mesh();
  if (!m) return null;
  const b = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0; i < m.positions.length; i += 3) b.expandByPoint(v.set(m.positions[i], m.positions[i + 1], m.positions[i + 2]));
  return b;
}
/** The part's box in the cloud's scene (file units, Z up), or null while the part is empty. */
function hostBox(k) {
  const b = meshBox();
  if (!b) return null;
  const s = 1 / (1000 * k);
  return { min: [b.min.x * s, -b.max.z * s, b.min.y * s], max: [b.max.x * s, -b.min.z * s, b.max.y * s] };
}
export function placementOf(ctx) {
  const c = ctx.cloud;
  if (!c) return { T: [0, 0, 0], how: 'centre' };
  if (!cache.has(c.id)) {
    // a part that already knows where this scan sits keeps it there, whatever has been made since
    const kept = link && (link.id === c.id || link.file === (c.meta?.name || c.id)) && Array.isArray(link.T) && link.T.every(Number.isFinite);
    cache.set(c.id, kept ? { T: link.T.slice(), how: link.how === 'model' ? 'model' : 'centre' } : placement(c.origin, c.bounds, hostBox(unitOf(c))));
  }
  return cache.get(c.id);
}

/** The part's bodies: [{ key, name, tris: triangle numbers, faces: face numbers }]. */
function bodies() {
  const r = pc()?.regen, m = mesh();
  if (!m) return [];
  const by = new Map();
  const count = m.indices.length / 3;
  for (let t = 0; t < count; t++) {
    const f = m.triFace ? m.triFace[t] : -1, id = (r.faceBody && f >= 0 && r.faceBody[f]) || '';
    let g = by.get(id);
    if (!g) by.set(id, (g = { key: String(id), tris: [], faces: new Set() }));
    g.tris.push(t);
    if (f >= 0) g.faces.add(f);
  }
  return [...by.values()].map((g, i) => ({ ...g, faces: [...g.faces], name: (r.bodies || []).find((b) => String(b.id) === g.key)?.name || API.t('pcx.part.body', { n: i + 1 }) }));
}
/** The part's bodies as triangles in the cloud's frame, in metres. */
export function model(ctx) {
  const m = mesh();
  if (!m || !ctx?.cloud) return null;
  const inv = sceneMatrix(ctx).invert(), k = unitOf(ctx.cloud), v = new THREE.Vector3();
  const elements = bodies().map((g) => {
    const tris = new Float32Array(g.tris.length * 9);
    let n = 0;
    for (const t of g.tris) for (let c = 0; c < 3; c++) {
      const i = m.indices[3 * t + c];
      v.set(m.positions[3 * i], m.positions[3 * i + 1], m.positions[3 * i + 2]).applyMatrix4(inv);
      tris[n++] = v.x * k; tris[n++] = v.y * k; tris[n++] = v.z * k;
    }
    return { key: g.key, name: g.name, guid: '', tris };
  });
  return elements.length ? { elements } : null;
}
/** The cloud as the comparison reads it, in metres. */
export function metres(ctx, cloud, T) {
  const k = unitOf(cloud);
  if (k === 1) return { cloud, offset: T };
  const scale = (a) => Float64Array.from(a, (v) => v * k);
  return { cloud: { count: cloud.count, nodesIn: (q) => cloud.nodesIn(q), readNode: async (n, o) => { const r = await cloud.readNode(n, o); return { ...r, pos: scale(r.pos) }; } }, offset: scale(T) };
}
export function modelBounds(ctx) {
  const b = meshBox();
  if (!b || !ctx?.cloud) return null;
  const out = b.clone().applyMatrix4(sceneMatrix(ctx).invert()), k = unitOf(ctx.cloud);
  return { min: out.min.toArray().map((v) => v * k), max: out.max.toArray().map((v) => v * k) };
}

function overlay(key, obj) {
  const view = view3();
  if (!view) return;
  const id = 'pointcloud:' + key;
  view.setOverlay(id, obj);
  if (obj) overlays.add(id); else overlays.delete(id);
  view.render();
}
let sample = false;
export function clearSample() {
  if (!sample) return;
  sample = false;
  overlay('compare', null);
}
/** The compared points, colored by distance. */
export function showSample(ctx, report, rgb) {
  clearSample();
  const k = unitOf(ctx.cloud), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(report.sample.pos, (v) => v / k), 3));
  g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(rgb, (c) => c / 255), 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true }));
  pts.frustumCulled = false; pts.name = 'pointcloud-compare';
  pts.matrixAutoUpdate = false; pts.matrix.copy(sceneMatrix(ctx));
  overlay('compare', pts);
  sample = true;
}
export function select(keys) {
  const want = new Set(keys.map(String));
  view3()?.setMarks({ faces: bodies().filter((b) => want.has(b.key)).flatMap((b) => b.faces) });
  view3()?.render();
}

// ------------------------------------------------------------------ the cloud's points in the part's millimetres
/** Up to `limit` points of the open cloud as flat xyz in the part's axes; `keep` (x, y, z) thins to a region. */
async function cloudPoints(ctx, limit, keep = null) {
  const c = ctx.cloud, M = sceneMatrix(ctx), T = placementOf(ctx).T, v = new THREE.Vector3(), out = [];
  const step = keep ? 1 : Math.max(1, c.count / limit);
  let acc = 0;
  for (const i of c.nodesIn(null)) {
    const r = await c.readNode(i, { attrs: [] });
    for (let k = 0; k < r.n; k++) {
      if (++acc < step) continue;
      acc -= step;
      v.set(r.pos[3 * k] + T[0], r.pos[3 * k + 1] + T[1], r.pos[3 * k + 2] + T[2]).applyMatrix4(M);
      if (keep && !keep(v)) continue;
      out.push(v.x, v.y, v.z);
    }
    if (out.length >= 3 * limit) break;
  }
  return Float64Array.from(out);
}
/** A nearest-point lookup over flat xyz: (x, y, z) → distance, Infinity past `reach`. */
export function nearest(P, reach) {
  const cell = reach / 4, grid = new Map(), key = (a, b, c) => a + ',' + b + ',' + c;
  for (let i = 0; i < P.length; i += 3) { const k = key(Math.floor(P[i] / cell), Math.floor(P[i + 1] / cell), Math.floor(P[i + 2] / cell)); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
  return (x, y, z) => {
    const a = Math.floor(x / cell), b = Math.floor(y / cell), c = Math.floor(z / cell);
    let best = Infinity;
    for (let ring = 0; ring <= 4; ring++) {
      for (let i = -ring; i <= ring; i++) for (let j = -ring; j <= ring; j++) for (let k = -ring; k <= ring; k++) {
        if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== ring) continue;
        for (const q of grid.get(key(a + i, b + j, c + k)) || []) { const d = (P[q] - x) ** 2 + (P[q + 1] - y) ** 2 + (P[q + 2] - z) ** 2; if (d < best) best = d; }
      }
      if (Math.sqrt(best) <= ring * cell) break;
    }
    return Math.sqrt(best) <= reach ? Math.sqrt(best) : Infinity;
  };
}
/** The part's triangles cut until no edge is longer than `edge` (at most `max` triangles): flat xyz, three corners each. */
export function fineTriangles(positions, indices, edge, max = 120000) {
  const out = [], stack = [];
  const at = (i) => [positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]];
  for (let t = 0; t < indices.length; t += 3) stack.push([at(indices[t]), at(indices[t + 1]), at(indices[t + 2])]);
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  while (stack.length) {
    const t = stack.pop(), l = [len(t[0], t[1]), len(t[1], t[2]), len(t[2], t[0])];
    const i = l.indexOf(Math.max(...l));
    if (l[i] <= edge || out.length + stack.length >= max) { for (const p of t) out.push(...p); continue; }
    const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    stack.push([a, m, c], [m, b, c]);
  }
  return out;
}
const BANDS = [[1, [46, 160, 67]], [2, [214, 188, 40]], [5, [232, 128, 32]], [Infinity, [208, 52, 52]]];
const NONE = [150, 150, 150];

// ------------------------------------------------------------------ the fold: color the part, measure, fit a face
function canvasClick(fn) {
  const view = view3(), canvas = view.canvas;
  let down = null;
  const pd = (e) => { down = e.button === 0 ? [e.clientX, e.clientY] : null; };
  const pu = (e) => { if (!down || e.button !== 0 || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const r = canvas.getBoundingClientRect(); fn(e.clientX - r.left, e.clientY - r.top); };
  canvas.addEventListener('pointerdown', pd, true); canvas.addEventListener('pointerup', pu, true);
  return () => { canvas.removeEventListener('pointerdown', pd, true); canvas.removeEventListener('pointerup', pu, true); };
}
let stopClick = null;
const endClick = () => { stopClick?.(); stopClick = null; };
/** A file point (absolute, as pickPoint answers) in the part's millimetres. */
const inPart = (ctx, a) => new THREE.Vector3(...a.map((v, i) => v - ctx.cloud.origin[i] + placementOf(ctx).T[i])).applyMatrix4(sceneMatrix(ctx));
const marker = (points, color = 0x9a1f86) => {
  const g = new THREE.BufferGeometry().setFromPoints(points), group = new THREE.Group();
  const top = { depthTest: false, transparent: true };
  const dots = new THREE.Points(g, new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, color, ...top }));
  dots.renderOrder = 20; group.add(dots);
  if (points.length > 1) { const line = new THREE.Line(g.clone(), new THREE.LineBasicMaterial({ color, ...top })); line.renderOrder = 19; group.add(line); }
  return group;
};
const f2 = (v) => (Math.abs(v) < 100 ? v.toFixed(2) : v.toFixed(1));

export function mountTurnFold(ctx) {
  const t = ctx.t;
  const box = el('div', { 'data-pcx-part': '' });
  const fold = (key, open, ...kids) => { const d = el('details', { className: 'pc-fold', 'data-pcx-fold': key }, el('summary', {}, t('pcx.' + key + '.title')), ...kids); d.open = open; box.append(d); return d; };
  const note = (text, attrs = {}) => el('p', { className: 'pc-note', ...attrs }, text);

  // ---- place
  const inputs = {};
  const show = el('input', { type: 'checkbox', 'data-pcx-show': '', onchange: () => { place.hidden = !show.checked; changed(); } });
  const changed = () => { keep(ctx); clearSample(); view3()?.render(); };
  const rows = ['x', 'y', 'z', 'turn', 'scale'].map((key) => {
    const i = el('input', { type: 'number', step: 'any', ['data-pcx-' + key]: '', onchange: () => { place = cleanPlace({ ...place, [key]: i.value === '' ? PLACE0[key] : i.value }); sync(); changed(); } });
    inputs[key] = i;
    return field(t('pcx.place.' + key), i);
  });
  const reset = el('button', { type: 'button', className: 'btn-line', 'data-pcx-reset': '', onclick: () => { place = { ...PLACE0 }; cache.clear(); link = null; sync(); changed(); } }, t('pcx.place.reset'));
  const kept = el('input', { type: 'checkbox', 'data-pcx-keep': '', onchange: async () => {
    if (!kept.checked) { save({ scan: null }); return; }
    kept.disabled = true;
    try { await keepScan(ctx); } catch (e) { ctx.status(ctx.err(e)); }
    kept.disabled = false; sync();
  } });
  fold('place', false, field(t('pcx.place.show'), show), ...rows, reset, field(t('pcx.place.keep'), kept), note(t('pcx.keep.note')));

  // ---- color the part by its distance from the scan
  const tol = numInput(0.5, { min: 0.01, step: 'any', 'data-pcx-paint-tol': '' });
  const paintOut = el('div', { className: 'pc-note', role: 'status', 'data-pcx-paint-out': '' });
  const legend = el('ul', { className: 'pc-list', 'data-pcx-paint-legend': '' });
  const paint = el('button', { type: 'button', className: 'btn-plot', 'data-pcx-paint': '', onclick: () => paintPart() }, t('pcx.paint.run'));
  const unpaint = el('button', { type: 'button', className: 'btn-line', 'data-pcx-unpaint': '', onclick: () => { overlay('paint', null); paintOut.textContent = ''; legend.replaceChildren(); } }, t('pcx.paint.clear'));
  async function paintPart() {
    const m = mesh();
    if (!ctx.cloud || !m) { paintOut.textContent = t('pcx.paint.nothing'); return; }
    paint.disabled = true; paintOut.textContent = t('pc.v.working');
    try {
      const size = meshBox().getSize(new THREE.Vector3()).length() || 1, limit = Math.max(1e-6, Number(tol.value) || 0.5);
      const reach = Math.max(limit * 10, size * 0.05);
      const find = nearest(await cloudPoints(ctx, 1500000), reach);
      const tris = fineTriangles(m.positions, m.indices, size / 80);
      const colors = new Float32Array(tris.length), shares = [0, 0, 0, 0], seen = { n: 0, sum: 0, max: 0, none: 0 };
      for (let i = 0; i < tris.length; i += 3) {
        const d = find(tris[i], tris[i + 1], tris[i + 2]);
        let rgb = NONE;
        if (d === Infinity) seen.none++;
        else { const b = BANDS.findIndex(([f]) => d <= f * limit); shares[b]++; rgb = BANDS[b][1]; seen.n++; seen.sum += d; if (d > seen.max) seen.max = d; }
        colors[i] = rgb[0] / 255; colors[i + 1] = rgb[1] / 255; colors[i + 2] = rgb[2] / 255;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(tris), 3));
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const obj = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      const plane = view3().sectionPlane(); if (plane) obj.material.clippingPlanes = [plane];
      overlay('paint', obj);
      const all = seen.n + seen.none, pct = (n) => Math.round((100 * n) / Math.max(1, all));
      paintOut.textContent = seen.n ? t('pcx.paint.done', { tol: f2(limit), within: pct(shares[0]), mean: f2(seen.sum / seen.n), max: f2(seen.max), none: pct(seen.none) }) : t('pcx.paint.far', { mm: f2(reach) });
      const names = [t('pcx.paint.band.first', { mm: f2(limit) }), t('pcx.paint.band.between', { a: f2(limit), b: f2(2 * limit) }), t('pcx.paint.band.between', { a: f2(2 * limit), b: f2(5 * limit) }), t('pcx.paint.band.beyond', { mm: f2(5 * limit) })];
      const swatch = (c) => el('span', { style: `display:inline-block;width:.8em;height:.8em;margin-right:.4em;background:rgb(${c.join(',')})` });
      legend.replaceChildren(...names.map((n, i) => el('li', {}, swatch(BANDS[i][1]), n + ' · ' + pct(shares[i]) + ' %')), el('li', {}, swatch(NONE), t('pcx.paint.noscan') + ' · ' + pct(seen.none) + ' %'));
    } catch (e) { paintOut.textContent = ctx.err(e); }
    finally { paint.disabled = !ctx.cloud; }
  }
  fold('paint', false, note(t('pcx.paint.what')), field(t('pcx.paint.tol'), tol), el('div', { className: 'pc-row' }, paint, unpaint), paintOut, legend);

  // ---- measure between two scan points
  const measureOut = el('div', { className: 'pc-note', role: 'status', 'data-pcx-measure-out': '' });
  const measure = el('button', { type: 'button', className: 'btn-line', 'aria-pressed': 'false', 'data-pcx-measure': '', onclick: () => (measure.getAttribute('aria-pressed') === 'true' ? stopAll() : startMeasure()) }, t('pcx.measure.run'));
  let ends = [];
  function startMeasure() {
    stopAll();
    if (!ctx.cloud) return;
    ends = []; measure.setAttribute('aria-pressed', 'true'); measureOut.textContent = t('pcx.measure.first');
    stopClick = canvasClick((x, y) => {
      const hit = ctx.view.pickPoint(x, y, 14);
      if (!hit) { measureOut.textContent = t('pcx.pick.miss'); return; }
      if (ends.length === 2) ends = [];
      ends.push(inPart(ctx, hit));
      overlay('measure', marker(ends));
      if (ends.length === 1) { measureOut.textContent = t('pcx.measure.second'); return; }
      const d = ends[1].clone().sub(ends[0]);
      measureOut.textContent = t('pcx.measure.done', { d: f2(d.length()), x: f2(Math.abs(d.x)), y: f2(Math.abs(d.y)), z: f2(Math.abs(d.z)) });
    });
  }
  fold('measure', false, note(t('pcx.measure.what')), measure, measureOut);

  // ---- fit a face to the points
  const kind = el('select', { className: 'select-cc', 'data-pcx-fit-kind': '' }, ...['plane', 'cylinder', 'sphere'].map((k) => el('option', { value: k }, t('pcx.fit.k.' + k))));
  const radius = numInput('', { min: 0.1, step: 'any', 'data-pcx-fit-radius': '', placeholder: t('pcx.fit.auto') });
  const within = numInput('', { min: 0.001, step: 'any', 'data-pcx-fit-tol': '', placeholder: t('pcx.fit.auto') });
  const fitOut = el('div', { className: 'pc-note', role: 'status', 'data-pcx-fit-out': '' });
  const fitBtn = el('button', { type: 'button', className: 'btn-plot', 'aria-pressed': 'false', 'data-pcx-fit': '', onclick: () => (fitBtn.getAttribute('aria-pressed') === 'true' ? stopAll() : startFit()) }, t('pcx.fit.run'));
  const addBtn = el('button', { type: 'button', className: 'btn-line', disabled: true, 'data-pcx-fit-add': '', onclick: () => addFace() }, t('pcx.fit.add'));
  let face = null;
  function startFit() {
    stopAll();
    if (!ctx.cloud) return;
    fitBtn.setAttribute('aria-pressed', 'true'); fitOut.textContent = t('pcx.fit.click');
    stopClick = canvasClick(async (x, y) => {
      const hit = ctx.view.pickPoint(x, y, 14);
      if (!hit) { fitOut.textContent = t('pcx.pick.miss'); return; }
      await fitAt(inPart(ctx, hit));
    });
  }
  async function fitAt(p) {
    fitOut.textContent = t('pc.v.working'); face = null; addBtn.disabled = true;
    try {
      const span = new THREE.Box3(new THREE.Vector3(...ctx.cloud.bounds.min), new THREE.Vector3(...ctx.cloud.bounds.max)).getSize(new THREE.Vector3()).length() * unitOf(ctx.cloud) * 1000 * place.scale;
      const r = Number(radius.value) > 0 ? Number(radius.value) : span / 10, eps = Number(within.value) > 0 ? Number(within.value) : Math.max(0.05, span / 1000);
      const pts = await cloudPoints(ctx, 200000, (v) => v.distanceToSquared(p) <= r * r);
      const got = fitPoints(pts, kind.value, { tol: eps });
      face = got;
      const s = got.stats, m = got.model;
      fitOut.textContent = t('pcx.fit.done', { kind: t('pcx.fit.k.' + got.kind), n: s.n.toLocaleString('en-US'), used: Math.round(100 * s.used), rms: f2(s.rms), max: f2(s.max), within: Math.round(100 * s.within), tol: f2(eps) })
        + (m.r !== undefined ? ' ' + t('pcx.fit.radius', { r: f2(m.r) }) : '');
      addBtn.disabled = false;
      overlay('fit', marker([p]));
    } catch (e) { fitOut.textContent = e && e.code === 'nurbs.err.scan_flat' ? t('pcx.fit.none') : ctx.err(e); overlay('fit', null); }
  }
  function addFace() {
    if (!face) return;
    let doc = N.doc.newDoc();
    doc = N.doc.add(doc, 'surface', face.surface, { name: t('pcx.fit.name', { kind: t('pcx.fit.k.' + face.kind) }) }).doc;
    stopAll();
    const r = pc().surfaces.receive(doc, t('pcx.fit.undo'));
    fitOut.textContent = r && r.ok === false ? ctx.err(r.error) : t('pcx.fit.added');
    addBtn.disabled = true;
  }
  fold('fit', false, note(t('pcx.fit.what')), field(t('pcx.fit.kind'), kind), field(t('pcx.fit.within'), radius), field(t('pcx.fit.tol'), within), el('div', { className: 'pc-row' }, fitBtn, addBtn), fitOut, note(t('pcx.fit.mesh'), { 'data-pcx-fit-mesh': '' }));

  function stopAll() {
    endClick();
    measure.setAttribute('aria-pressed', 'false'); fitBtn.setAttribute('aria-pressed', 'false');
    overlay('measure', null); overlay('fit', null);
  }
  function sync() {
    box.hidden = !ctx.cloud;
    kept.checked = !!keptFor(ctx.cloud); show.checked = !place.hidden;
    for (const [k, i] of Object.entries(inputs)) i.value = String(place[k]);
    paint.disabled = !ctx.cloud; measure.disabled = !ctx.cloud; fitBtn.disabled = !ctx.cloud;
  }
  ctx.on('cloud', () => { stopAll(); overlay('paint', null); paintOut.textContent = ''; legend.replaceChildren(); measureOut.textContent = ''; fitOut.textContent = ''; face = null; addBtn.disabled = true; sync(); });
  ctx.on('placed', sync);
  sync();
  return box;
}

// ------------------------------------------------------------------ the part file's link to the scan
const data = () => { try { return API?.file.get() || {}; } catch { return {}; } };
function save(patch) {
  if (pc()?.mode === 'assembly') return false;
  const was = data(), next = { ...was, ...patch };
  for (const k of Object.keys(next)) if (next[k] === null) delete next[k];
  if (JSON.stringify(next) === JSON.stringify(was)) return true;
  try { API.file.set(Object.keys(next).length ? next : null, API.t('pcx.link.undo')); return true; } catch { return false; }
}
function keep(ctx) {
  const c = ctx.cloud;
  if (!c) return;
  const at = placementOf(ctx);
  link = { id: c.id, file: c.meta?.name || c.id, T: at.T.slice(), how: at.how, place: { ...place } };
  save({ link });
}
function keptFor(c) {
  const k = data().scan;
  return k && typeof k.name === 'string' && c && (k.id === c.id || k.name === (c.meta?.name || c.id)) ? k : null;
}
function pickScanFile() {
  return new Promise((done) => {
    const i = el('input', { type: 'file', accept, 'data-pcx-keepfile': '' }); i.hidden = true;
    i.addEventListener('change', () => { i.remove(); done(i.files[0] || null); });
    i.addEventListener('cancel', () => { i.remove(); done(null); });
    document.body.append(i); i.click();
  });
}
async function keepScan(ctx) {
  const c = ctx.cloud;
  if (!c) return false;
  const name = c.meta?.name || c.id, file = files.get(c.id) || await pickScanFile();
  if (!file) return false;
  if (file.name !== name) { ctx.status(ctx.t('pcx.keep.other', { file: name })); return false; }
  const packed = await packScan(file, PART_KEEP_MAX);
  if (ctx.cloud !== c) return false;
  if (!packed || !save({ scan: { id: c.id, name, unit: c.meta?.unit || null, data: packed } })) { ctx.status(ctx.t('pcx.keep.big', { file: name })); return false; }
  ctx.status(ctx.t('pcx.keep.done', { file: name, size: (packed.length / 1e6).toFixed(1) }));
  return true;
}

/** Called once when the add-on goes on. */
export function attach(ctx, api) {
  API = api;
  setT(api.t);
  // World BIM Platform's page is cross-origin isolated (COEP require-corp): a worker loaded straight from its URL is refused, so the node decoder
  // (cloud-view.js) is started from a blob: stub that imports it, as World BIM Platform's own workers are.
  if (globalThis.crossOriginIsolated) {
    const url0 = api.url.bind(api);
    let stub = null;
    api.url = (p) => (p === 'worker.js' ? (stub ||= URL.createObjectURL(new Blob(['import ' + JSON.stringify(new URL(url0(p), location.href).href) + ';\n'], { type: 'text/javascript' }))) : url0(p));
  }
  const build0 = ctx.PC;
  ctx.PC = { ...build0, buildCloud: async (file, store, o) => { const out = await build0.buildCloud(file, store, o); if (o?.id && typeof file?.name === 'string') files.set(o.id, file); return out; } };
  ctx.on('cloud', (c) => {
    clearSample();
    if (!c) return;
    const name = c.meta?.name || c.id;
    if (!link || (link.id !== c.id && link.file !== name)) place = { ...PLACE0 };
    keep(ctx);
    if (data().scan && !keptFor(c)) { const was = String(data().scan.name).slice(0, 200); save({ scan: null }); ctx.status(ctx.t('pcx.keep.dropped', { file: was })); ctx.emit('placed'); }
  });
  let loading = false;
  const reopen = async () => {
    const saved = data().link;
    if (!saved || typeof saved.id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(saved.id)) {
      if (!link) return;   // nothing was linked: a cloud just opened stays
      link = null; place = { ...PLACE0 }; cache.clear();
      if (ctx.cloud) await ctx.setCloud(null);
      return;
    }
    const same = link && JSON.stringify(link) === JSON.stringify(saved);
    if (same && (ctx.cloud?.id === saved.id || loading)) return;
    cache.clear();
    link = { id: saved.id, file: String(saved.file || '').slice(0, 200), T: saved.T, how: saved.how, place: cleanPlace(saved.place) };
    place = { ...link.place };
    ctx.emit('placed');
    if (ctx.cloud && ctx.cloud.id === link.id) { view3()?.render(); return; }
    if (loading) return;
    loading = true;
    try {
      if (ctx.cloud) await ctx.setCloud(null);
      if (!(await ctx.getStore().get('cct/' + link.id + '/cloud.json'))) {   // not in this browser: built again from the scan the part keeps, if it does
        const k = data().scan;
        const file = k && k.id === link.id ? await unpackScan(k.data, link.file) : null;
        if (!file) throw new Error('missing');   // i18n-ignore: caught below
        ctx.status(ctx.t('pc.progress.start'));
        await ctx.PC.buildCloud(file, ctx.getStore(), { id: link.id, name: link.file, unit: typeof k.unit === 'string' && Object.hasOwn(UNIT_M, k.unit) ? k.unit : null });
      }
      const cloud = await ctx.PC.openCloud(ctx.getStore(), link.id);
      await ctx.view.attach();
      await ctx.setCloud(cloud);
    } catch { ctx.status(ctx.t('pcx.link.missing', { file: link.file })); }
    finally { loading = false; }
  };
  api.part.onChange(() => { reopen(); view3()?.render(); });
  if (data().link) reopen();
}

export function dispose() {
  endClick();
  for (const id of [...overlays]) view3()?.setOverlay(id, null);
  overlays.clear(); sample = false;
  current?.undo();
  view3()?.canvas.parentElement?.removeAttribute('data-view3d');
  current = null; link = null; place = { ...PLACE0 }; cache.clear(); files.clear();
}
