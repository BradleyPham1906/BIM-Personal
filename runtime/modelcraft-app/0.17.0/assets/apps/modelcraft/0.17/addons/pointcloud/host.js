/* SPDX-License-Identifier: Apache-2.0 */
/**
 * hosts/model.js — the World BIM Platform adapter of the Point clouds add-on (MW.974; copied to modelcraft/dev/addons/pointcloud/host.js by
 * tools/pointcloud-adapters/sync.mjs). World BIM Platform's view is Z up in metres with its own Camera (window.modelcraft), so the glue is:
 *   the view      the cloud hangs in view.scene under a group scaled by the cloud file's unit; view.draw() is wrapped so tiles are picked each frame;
 *                 the model's section cut and section box cut the cloud too
 *   the picking   snapExtra on the tools' host: a scan point (or a plane fitted to the points around the pointer) as an inference
 *   the file      openScan(file): what File > Import and drag-and-drop call for scan files
 *   the model     a link to the open cloud and its place is kept in the model file (window.ccDocData('pointcloud')), and reopened with it;
 *                 by the person's choice the scan file itself too (compressed), so another computer can rebuild the cloud from the model file
 * The file readers World BIM Platform does not have are the add-on's own copies in app/. No ground classification here (ground = false).
 */
import * as THREE from 'three';
import * as las from './app/las.js';
import { setT } from './app/i18n.js';
import { placement } from './common.js';
import { KEEP_MAX, packScan, unpackScan } from './keep.js';
import { pickCloud, fitPlane, squareUp } from './snap.js';
import { boxContains } from '../../section-box.js';
import { mmul, invert, apply, translation, rotation, scaling } from '../../vec.js';
import { worldTriangles } from '../../model.js';

export const ground = false;
export const noteKey = 'pcx.note.model';
export const accept = '.las,.laz,.e57,.ply,.obj,.usdz,.usdc,.glb,.pcd,.ptx,.xyz,.pts,.splat,.spz,.ksplat';
export const engineDeps = () => ({ las });
export const readers = () => import('./app/pointcloud.js');
export const e57 = () => import('./app/e57.js');

const UNIT_M = { m: 1, ft: 0.3048, ftUS: 1200 / 3937, usft: 1200 / 3937 };
/** Metres in one unit of the open cloud (what its file states, or what was answered when it was built). */
const unitOf = (c) => (c && c.meta && UNIT_M[c.meta.unit]) || 1;
const mc = () => window.modelcraft || null;

let current = null;   // { view, host }
let link = null;      // the model file's saved link: { id, file, T, how, unit }
const cache = new Map();

// ------------------------------------------------------------------ where the person put the scan
const PLACE0 = Object.freeze({ x: 0, y: 0, z: 0, turn: 0, scale: 1, hidden: false });
let place = { ...PLACE0 };
/** A saved or typed adjustment, made safe. */
function cleanPlace(p) {
  const n = (v, d) => (Number.isFinite(Number(v)) && Math.abs(Number(v)) < 1e9 ? Number(v) : d);
  return { x: n(p?.x, 0), y: n(p?.y, 0), z: n(p?.z, 0), turn: n(p?.turn, 0), scale: n(p?.scale, 1) > 0 ? n(p?.scale, 1) : 1, hidden: !!p?.hidden };
}
/** Engine scene (file units) → model meters: the file's unit, then the person's scale and turn about the middle of the scan, then their move. */
function sceneMatrix(ctx) {
  const c = ctx.cloud, k = unitOf(c);
  if (!c) return scaling(k);
  const T = placementOf(ctx).T;
  const mid = [0, 1, 2].map((i) => k * ((c.bounds.min[i] + c.bounds.max[i]) / 2 - c.origin[i] + T[i]));
  const turned = mmul(rotation([0, 0, 1], (place.turn * Math.PI) / 180, mid), scaling(place.scale, mid));
  return mmul(translation([place.x, place.y, place.z]), mmul(turned, scaling(k)));
}

/** World BIM Platform's camera as the engine sees it: every point and length taken back through M. */
function engineCamera(cam, ctx) {
  const M = sceneMatrix(ctx), inv = invert(M), k = unitOf(ctx.cloud) * place.scale;
  const down = (p) => apply(inv, p), up = (p) => apply(M, p);
  return {
    get eye() { return down(cam.eye); }, set eye(p) { cam.eye = up(p); },
    get target() { return down(cam.target); }, set target(p) { cam.target = up(p); },
    get fov() { return cam.fov; }, get persp() { return cam.persp; }, get w() { return cam.w; }, get h() { return cam.h; },
    get height() { return cam.height / k; },
    viewProj() { return mmul(cam.viewProj(), M); },
    clip(r) { cam.clip(Math.max(r * k, current?.view.radius || 20)); },
    ray(x, y) { const r = cam.ray(x, y), o = down(r.o), q = down([r.o[0] + r.d[0], r.o[1] + r.d[1], r.o[2] + r.d[2]]), d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(...d) || 1; return { o, d: d.map((v) => v / l) }; },
    fit(bb, dir) {
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < 8; i++) {
        const p = up([(i & 1 ? bb.max : bb.min)[0], (i & 2 ? bb.max : bb.min)[1], (i & 4 ? bb.max : bb.min)[2]]);
        for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], p[a]); max[a] = Math.max(max[a], p[a]); }
      }
      cam.fit({ min, max }, dir);
    },
    orbit(dx, dy) { cam.orbit(dx, dy || 0); },
  };
}

const group = () => current && current.view.scene.children.find((o) => o.name === 'pointcloud-units');

/** The cloud's own shader learns the view's clipping planes (the section cut and the section box). */
function clipMaterial(m, planes) {
  if (typeof m.vertexShader !== 'string') { m.clippingPlanes = planes; return; }   // a built-in material (the compared points) clips by itself
  if (!m.userData.ccClip) {
    m.userData.ccClip = true;
    m.vertexShader = '#include <clipping_planes_pars_vertex>\n' + m.vertexShader.replace(/vec4 mv = modelViewMatrix \* vec4\(position, 1\.0\);/, 'vec4 mv = modelViewMatrix * vec4(position, 1.0); vec4 mvPosition = mv;\n    #include <clipping_planes_vertex>\n   ');
    m.fragmentShader = '#include <clipping_planes_pars_fragment>\n' + m.fragmentShader.replace('void main(){', 'void main(){\n    #include <clipping_planes_fragment>\n    ');
    m.clipping = true;
    m.needsUpdate = true;
  }
  m.clippingPlanes = planes;
}

function build(app, ctx) {
  const view = app.view, bound = view.draw.bind(view);
  const wrap = new THREE.Group(); wrap.name = 'pointcloud-units';
  let radiusFn = null;
  wrap.matrixAutoUpdate = false;
  const refresh = () => { wrap.matrix.fromArray(sceneMatrix(ctx)); wrap.matrixWorldNeedsUpdate = true; wrap.visible = !place.hidden; wrap.updateMatrixWorld(true); };
  const host = {
    id: 'model', renderer: view.renderer, canvas: view.gl, frames: 0,
    get cam() { refresh(); return engineCamera(app.cam, ctx); },
    scene: { add: (g) => { if (!wrap.parent) view.scene.add(wrap); wrap.add(g); }, remove: (g) => { wrap.remove(g); if (!wrap.children.length) wrap.removeFromParent(); } },
    get data() { const o = ctx.cloud ? ctx.cloud.origin : [0, 0, 0], T = ctx.cloud ? placementOf(ctx).T : [0, 0, 0]; return { origin: { x: o[0] - T[0], y: o[1] - T[1], z: o[2] - T[2] }, exag: 1 }; },
    get draw() { return bound; },
    set draw(fn) {
      if (fn === bound) { delete view.draw; return; }
      view.draw = function () {
        if (radiusFn && ctx.cloud) view.radius = Math.max(view.radius || 20, radiusFn() * unitOf(ctx.cloud));
        refresh();
        wrap.traverse((o) => { if (o.isPoints) clipMaterial(o.material, view.clip); });
        fn();
      };
    },
    get radius() { return radiusFn || (() => (view.radius || 20) / unitOf(ctx.cloud)); },
    set radius(fn) { radiusFn = fn === host._r0 ? null : fn; },
    invalidate: () => view.invalidate(),
  };
  host._r0 = host.radius;
  return { view, host, wrap };
}

export function app(ctx) {
  const a = mc();
  if (!a || !a.view) return null;   // no WebGL: World BIM Platform has no 3D view to draw in
  return {
    show3D: async () => {},
    get view3d() {
      if (!current || current.view !== a.view) {
        current = build(a, ctx);
        a.view.gl.parentElement?.setAttribute('data-view3d', '');   // the add-on's lasso and box tools look for the 3D area by this
      }
      return { view: current.host };
    },
  };
}

/** The model's box in the cloud's units, or null while it is empty. */
function hostBox(k) {
  const b = mc()?.model.bbox();
  return b && b.min && Number.isFinite(b.min[0]) && b.max[0] >= b.min[0] ? { min: b.min.map((v) => v / k), max: b.max.map((v) => v / k) } : null;
}
export function placementOf(ctx) {
  const c = ctx.cloud;
  if (!c) return { T: [0, 0, 0], how: 'centre' };
  if (!cache.has(c.id)) {
    // a model that already knows where this scan sits keeps it there, whatever has been drawn since
    const kept = link && (link.id === c.id || link.file === (c.meta?.name || c.id)) && Array.isArray(link.T) && link.T.every(Number.isFinite);
    cache.set(c.id, kept ? { T: link.T.slice(), how: link.how === 'model' ? 'model' : 'centre' } : placement(c.origin, c.bounds, hostBox(unitOf(c))));
  }
  return cache.get(c.id);
}

// ------------------------------------------------------------------ snapping
const MODEL_KINDS = new Set(['end', 'mid', 'center', 'guidept', 'origin', 'edge', 'guide']);   // the model's own points and lines win
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function tiles() {
  const g = group(), out = [];
  if (!g) return out;
  g.traverseVisible((o) => {
    if (!o.isPoints) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    out.push({ pos: o.geometry.attributes.position.array, m: o.matrixWorld.elements, box: { min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z] } });
  });
  return out;
}

/** What the section cut or box leaves of the model is what can be snapped to. */
function keeper() {
  const m = mc().model, box = m.activeBox?.(), cut = m.activeCut?.();
  return box ? (p) => boxContains(box, p, 1e-6) : cut ? (p) => dot(sub(p, cut.p), cut.n) <= 1e-9 : null;
}

/**
 * The inference at pixel (ev.x, ev.y) with the scan taken into account: `r` is what the model alone gave. A scan point under the
 * pointer is a point snap; with none close enough but a flat patch of points around, the plane through them is.
 */
function snap(ctx, ev, r, opts) {
  const a = mc();
  if (!ctx.cloud || !a || MODEL_KINDS.has(r.kind)) return r;
  const cam = a.cam, radius = opts.radius || 12;
  const got = pickCloud(tiles(), cam.viewProj(), cam.w, cam.h, ev.x, ev.y, radius, keeper());
  if (!got) return r;
  const ray = cam.ray(ev.x, ev.y), depth = (p) => dot(sub(p, ray.o), ray.d);
  let p = got.point, kind = 'cloud';
  const around = p || got.near[0], reach = 3 * radius * cam.pixelSize(around);
  const fit = fitPlane(got.near.filter((q) => Math.hypot(...sub(q, around)) <= reach));
  const flat = fit && fit.flatness < 0.2 ? squareUp(fit.n) : null;
  if (!p) {
    if (!flat) return r;
    const den = dot(ray.d, flat);
    if (Math.abs(den) < 0.05) return r;
    const s = dot(sub(fit.c, ray.o), flat) / den;
    if (!(s > 0)) return r;
    p = [ray.o[0] + ray.d[0] * s, ray.o[1] + ray.d[1] * s, ray.o[2] + ray.d[2] * s];
    kind = 'cloudplane';
  }
  if (r.kind === 'face' && depth(p) > depth(r.p) * 1.001 + 0.01) return r;   // behind a face of the model: hidden
  const n = flat || null, face = n ? { n, plane: { n, d: dot(n, p) }, tris: [] } : undefined;
  if (r.kind === 'lock' && opts.from && r.dir) {
    const s = dot(sub(p, opts.from), r.dir);
    return { ...r, p: [opts.from[0] + r.dir[0] * s, opts.from[1] + r.dir[1] * s, opts.from[2] + r.dir[2] * s] };
  }
  return { p, kind, tip: ctx.t(kind === 'cloud' ? 'pcx.snap.point' : 'pcx.snap.plane'), face };
}

// ------------------------------------------------------------------ opening a scan, and the model's link to it
/** Read a scan file, tile it into this browser's storage and show it. */
export async function openScan(ctx, file) {
  const info = await ctx.PC.inspect(file);
  let unit = info.unit || (info.crs && info.crs.unit && info.crs.unit !== 'deg' ? info.crs.unit : null);
  if (!unit && /\.e57$/i.test(file.name)) unit = 'm';   // the format is in metres
  if (!unit && window.ccImportUnits) {
    const a = await window.ccImportUnits.resolve({ file, format: ctx.t('pc.units.format'), stated: null, choices: ['m', 'ft', 'usft'], suggest: 'm', say: (s) => ctx.status(s) });
    if (!a) return null;
    unit = a.unit === 'usft' ? 'ftUS' : a.unit;
  }
  const id = 'c' + Date.now().toString(36), name = file.name;
  ctx.status(ctx.t('pc.progress.start'));
  await ctx.PC.buildCloud(file, ctx.getStore(), { id, name, unit: unit || null, progress: (f) => ctx.status(Math.round(f * 100) + ' %') });
  const cloud = await ctx.PC.openCloud(ctx.getStore(), id);
  await ctx.setCloud(cloud);
  ctx.status(ctx.t('pc.opened', { name, count: cloud.count.toLocaleString('en-US') }) + ' ' + ctx.t('pc.opened.units', { unit: ctx.unitWord() }));
  ctx.refreshCloudList?.();
  return cloud;
}

/** Write the link and the place into the model file (an unchanged link changes nothing). */
function keep(ctx) {
  const c = ctx.cloud, doc = window.ccDocData?.('pointcloud');
  if (!c || !doc) return;
  const at = placementOf(ctx);
  link = { id: c.id, file: c.meta?.name || c.id, T: at.T.slice(), how: at.how, place: { ...place } };
  doc.setData('link', link);
}

// ------------------------------------------------------------------ keeping the scan itself in the model file (by choice)
export { KEEP_MAX, packScan, unpackScan };
const files = new Map();   // cloud id → the scan file it was built from, while this page is open
const docData = () => window.ccDocData?.('pointcloud') || null;
/** The kept scan of this cloud, or null. */
function keptFor(c) {
  const k = docData()?.data('scan');
  return k && typeof k.name === 'string' && c && (k.id === c.id || k.name === (c.meta?.name || c.id)) ? k : null;
}
function pickScanFile() {
  return new Promise((done) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.setAttribute('data-pcx-keepfile', ''); i.hidden = true;
    i.addEventListener('change', () => { i.remove(); done(i.files[0] || null); });
    i.addEventListener('cancel', () => { i.remove(); done(null); });
    document.body.append(i); i.click();
  });
}
/** Put the open cloud's scan file into the model file. → true when it is there. */
export async function keepScan(ctx, given) {
  const c = ctx.cloud, doc = docData();
  if (!c || !doc) return false;
  const name = c.meta?.name || c.id;
  const file = given || files.get(c.id) || await pickScanFile();
  if (!file) return false;
  if (file.name !== name) { ctx.status(ctx.t('pcx.keep.other', { file: name })); return false; }
  const data = await packScan(file);
  if (ctx.cloud !== c) return false;
  if (!data || !doc.setData('scan', { id: c.id, name, unit: c.meta?.unit || null, data })) { ctx.status(ctx.t('pcx.keep.big', { file: name })); return false; }
  ctx.status(ctx.t('pcx.keep.done', { file: name, size: (data.length / 1e6).toFixed(1) }));
  return true;
}

/** "Place the scan": show or hide it, move, turn about the vertical and scale it. The panel puts this among its folds. */
export function mountTurnFold(ctx) {
  const box = document.createElement('details');
  box.className = 'pc-fold'; box.open = true; box.setAttribute('data-pcx-place', '');
  const sum = document.createElement('summary'); sum.textContent = ctx.t('pcx.place.title'); box.append(sum);
  const row = (key, input) => { const l = document.createElement('label'); l.className = 'pc-field'; const s = document.createElement('span'); s.className = 'pc-field-l'; s.textContent = ctx.t('pcx.place.' + key); l.append(s, input); box.append(l); };
  const changed = () => { keep(ctx); current?.view.invalidate(); };
  const show = document.createElement('input'); show.type = 'checkbox'; show.setAttribute('data-pcx-show', '');
  show.addEventListener('change', () => { place.hidden = !show.checked; changed(); });
  row('show', show);
  const inputs = {};
  for (const key of ['x', 'y', 'z', 'turn', 'scale']) {
    const i = document.createElement('input'); i.type = 'number'; i.step = 'any'; i.setAttribute('data-pcx-' + key, '');
    i.addEventListener('change', () => { place = cleanPlace({ ...place, [key]: i.value === '' ? PLACE0[key] : i.value }); sync(); changed(); });
    inputs[key] = i; row(key, i);
  }
  const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'btn-line'; reset.setAttribute('data-pcx-reset', ''); reset.textContent = ctx.t('pcx.place.reset');
  reset.addEventListener('click', () => { place = { ...PLACE0 }; sync(); changed(); });
  box.append(reset);
  const kept = document.createElement('input'); kept.type = 'checkbox'; kept.setAttribute('data-pcx-keep', '');
  kept.addEventListener('change', async () => {
    if (!kept.checked) { docData()?.setData('scan', null); return; }
    kept.disabled = true;
    try { await keepScan(ctx); } catch (e) { ctx.status(ctx.err(e)); }
    kept.disabled = false; sync();
  });
  row('keep', kept);
  const note = document.createElement('p'); note.className = 'pc-note'; note.textContent = ctx.t('pcx.keep.note'); box.append(note);
  function sync() { box.hidden = !ctx.cloud; kept.checked = !!keptFor(ctx.cloud); show.checked = !place.hidden; for (const [k, i] of Object.entries(inputs)) i.value = String(place[k]); }
  ctx.on('cloud', sync); ctx.on('placed', sync); sync();
  return box;
}

// ------------------------------------------------------------------ the scan in a rendered picture (MW.1190)
const RENDER_LIMIT = 2000000;
let packed = null;   // the cloud's points as the Render dialog draws them: { id, key, positions (relative to the cloud's origin), colors | null, spacing (scan units) }

/** The closest-neighbour distance, median over a sample of points (brute force: a few dozen points against all of them). */
function spacingOf(P) {
  const n = P.length / 3;
  if (n < 2) return 0.05;
  const probes = Math.min(48, n), d = [];
  for (let q = 0; q < probes; q++) {
    const i = Math.floor((q * n) / probes), x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
    let best = Infinity;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const dx = P[3 * j] - x, dy = P[3 * j + 1] - y, dz = P[3 * j + 2] - z, e = dx * dx + dy * dy + dz * dz;
      if (e < best && e > 0) best = e;
    }
    if (best < Infinity) d.push(Math.sqrt(best));
  }
  d.sort((a, b) => a - b);
  return d.length ? d[d.length >> 1] : 0.05;
}

/** Read the open cloud once for pictures, thinned evenly to the limit (the picture can hold about two million dots). */
async function prepareRender(ctx) {
  const c = ctx.cloud;
  if (!c) { packed = null; return; }
  const key = c.id + '|' + c.count + '|' + (c.edits && c.edits.count ? c.edits.count() : 0);
  if (packed && packed.key === key) return;
  const ratio = Math.min(1, RENDER_LIMIT / Math.max(1, c.count)), cap = Math.min(c.count, RENDER_LIMIT) + c.nodeCountTotal + 16;
  let positions = new Float32Array(3 * cap), colors = null, m = 0, acc = 0;
  for (const i of c.nodesIn(null)) {
    const nd = await c.readNode(i, { attrs: ['rgb'] });
    if (nd.rgb && !colors) { colors = new Uint8Array(3 * cap).fill(160); }
    for (let k = 0; k < nd.n; k++) {
      acc += ratio;
      if (acc < 1) continue;
      acc -= 1;
      if (m >= cap) break;
      positions[3 * m] = nd.pos[3 * k]; positions[3 * m + 1] = nd.pos[3 * k + 1]; positions[3 * m + 2] = nd.pos[3 * k + 2];
      if (nd.rgb && colors) { colors[3 * m] = nd.rgb[3 * k]; colors[3 * m + 1] = nd.rgb[3 * k + 1]; colors[3 * m + 2] = nd.rgb[3 * k + 2]; }
      m++;
    }
  }
  positions = positions.slice(0, 3 * m); if (colors) colors = colors.slice(0, 3 * m);
  packed = { id: c.id, key, positions, colors, spacing: spacingOf(positions) };
}

/** What the Render dialog asks for: prepare() once (async), then scans() as often as it likes (sync), info() for the dialog's group. */
function renderExtra(ctx) {
  return {
    prepare: () => prepareRender(ctx),
    info: () => (ctx.cloud && !place.hidden ? { count: ctx.cloud.count } : null),
    scans() {
      const c = ctx.cloud;
      if (!c || place.hidden || !packed || packed.id !== c.id) return [];
      const T = placementOf(ctx).T, matrix = mmul(sceneMatrix(ctx), translation(T));
      const k = Math.hypot(matrix[0], matrix[1], matrix[2]);   // model metres in one scan unit
      return [{ id: c.id, positions: packed.positions, colors: packed.colors, matrix, spacing: packed.spacing * k * 1000, count: c.count }];
    },
  };
}

/** Called once when the add-on goes on. */
export function attach(ctx, api) {
  const a = mc();
  if (!a) return;
  setT(api.t);
  // the panel's Build button and openScan both come through here: remember the file, in case it is to be kept in the model
  const build0 = ctx.PC;
  ctx.PC = { ...build0, buildCloud: async (file, store, o) => { const out = await build0.buildCloud(file, store, o); if (o?.id && typeof file?.name === 'string') files.set(o.id, file); return out; } };
  ctx.openScan = (file) => (ctx.openSplat ? import('../../io/meshfmt/read-splat.js').then((M) => M.isSplatFile(file)).catch(() => false) : Promise.resolve(false)).then((isS) => (isS ? ctx.openSplat(file) : openScan(ctx, file))).catch((e) => { ctx.status(ctx.err(e)); a.host.print?.(ctx.err(e)); return null; });
  a.host.snapExtra = (ev, r, opts) => snap(ctx, ev, r, opts);
  a.host.renderExtra = renderExtra(ctx);
  ctx.on('cloud', () => { packed = null; });
  const doc = window.ccDocData ? window.ccDocData('pointcloud') : null;
  let loading = false;
  ctx.on('cloud', (c) => {
    if (!c) return;
    // a scan that is not the one the model knows starts where it lies
    const name = c.meta?.name || c.id;
    if (!link || (link.id !== c.id && link.file !== name)) place = { ...PLACE0 };
    keep(ctx);
    // the model file keeps one scan: another one opened takes the first out, and says so
    const held = doc?.data('scan');
    if (held && !keptFor(c)) { doc.setData('scan', null); ctx.status(ctx.t('pcx.keep.dropped', { file: String(held.name).slice(0, 200) })); ctx.emit('placed'); }
  });
  const reopen = async () => {
    const saved = doc.data('link');
    cache.clear();
    if (!saved || typeof saved.id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(saved.id)) {
      link = null; place = { ...PLACE0 };
      if (ctx.cloud) await ctx.setCloud(null);
      return;
    }
    link = { id: saved.id, file: String(saved.file || '').slice(0, 200), T: saved.T, how: saved.how, place: cleanPlace(saved.place) };
    place = { ...link.place };
    ctx.emit('placed');
    if (ctx.cloud && ctx.cloud.id === link.id) { current?.view.invalidate(); return; }
    if (loading) return;
    loading = true;
    try {
      if (ctx.cloud) await ctx.setCloud(null);
      const meta = await ctx.getStore().get('cct/' + link.id + '/cloud.json');
      if (!meta) {   // not in this browser: build it again from the scan the model file keeps, if it does
        const k = doc.data('scan');
        const file = k && k.id === link.id ? await unpackScan(k.data, link.file) : null;
        if (!file) throw new Error('missing');   // i18n-ignore: caught below
        ctx.status(ctx.t('pc.progress.start'));
        await ctx.PC.buildCloud(file, ctx.getStore(), { id: link.id, name: link.file, unit: typeof k.unit === 'string' && Object.hasOwn(UNIT_M, k.unit) ? k.unit : null });
      }
      const cloud = await ctx.PC.openCloud(ctx.getStore(), link.id);
      await ctx.view.attach();
      await ctx.setCloud(cloud);
    } catch (e) {
      const msg = ctx.t('pcx.link.missing', { file: link.file });
      ctx.status(msg); a.host.print?.(msg);
    } finally { loading = false; }
  };
  if (doc) { ctx.api.onDeactivate(doc.onOpen(() => { reopen(); })); if (doc.data('link')) reopen(); }
}


// ------------------------------------------------------------------ Gaussian splat captures (MW.1213; splat-ui.js draws them in this view)
/** The view a splat capture is drawn in, or null while World BIM Platform has none. `ok` false: this view cannot draw splats (no WebGL2), the capture opens as points. */
export function splat() {
  const a = mc();
  if (!a || !a.view || !a.view.renderer || !a.view.scene) return null;
  const view = a.view, gl2 = !!(view.renderer.capabilities && view.renderer.capabilities.isWebGL2) && !!view.gl && view.gl.isConnected;
  return {
    ok: gl2, why: 'spl.why.nogl2', parent: view.scene, renderer: view.renderer,
    invalidate: () => view.invalidate(), clipPlanes: () => view.clip,
    up: [0, 0, 1], fromModel: (v) => v,
    rotation: (ydown) => (ydown ? new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1) : new THREE.Matrix4()),   // captures are mostly Y down: (x, y, z) → (x, z, −y), Z up
    anchor: (b) => [-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2, -b.min[2]],   // centered on the origin, standing on the ground plane
    fit: (box) => { a.cam.fit(box); view.invalidate(); },
    undo: (label, undo, redo) => a.model.sideStep(label, () => { undo(); view.invalidate(); }, () => { redo(); view.invalidate(); }),
    doc: () => (window.ccDocData ? window.ccDocData('pointcloud') : null),
    print: (m) => a.host.print?.(m),
  };
}
/** The model file's link to the captures: brought back when a model opens. */
export function splatAttach(ctx, api) {
  const d = window.ccDocData ? window.ccDocData('pointcloud') : null;
  if (!d) return;
  ctx.api.onDeactivate(d.onOpen(() => { api.restore().catch(() => {}); }));
  if (d.data('splats')) api.restore().catch(() => {});
}

export function dispose() {
  const a = mc();
  if (a) delete a.host.snapExtra;
  if (a) delete a.host.renderExtra;
  packed = null;
  window.ccPointCloud?.splats?.dispose?.();
  group()?.removeFromParent();
  a?.view?.gl.parentElement?.removeAttribute('data-view3d');
  current = null; link = null; place = { ...PLACE0 }; cache.clear(); files.clear();
}

// ------------------------------------------------------------------ Compare with model (ORS4.41)
/**
 * The model's parts as triangles in the cloud's frame, in metres: each group or component placed at the top (all that is inside it),
 * and the loose faces as one more. `key` is the placement's id ('' = the loose faces).
 */
export function model(ctx) {
  const a = mc();
  if (!a || !ctx?.cloud) return null;
  const M = a.model, inv = invert(sceneMatrix(ctx)), k = unitOf(ctx.cloud);
  const tris = (list) => { const out = new Float32Array(list.length * 9); let n = 0; for (const t of list) for (const p of t.p) { const q = apply(inv, p); out[n++] = q[0] * k; out[n++] = q[1] * k; out[n++] = q[2] * k; } return out; };
  const elements = [];
  for (const [id, inst] of M.root.insts) {
    const d = M.defs.get(inst.def);
    if (!d || inst.hidden) continue;
    const list = worldTriangles(M, { def: d, m: inst.m });
    if (list.length) elements.push({ key: String(id), name: inst.name || d.name || '', guid: '', tris: tris(list) });
  }
  // the loose faces: the model without anything placed in it
  const loose = worldTriangles({ walk: (cb) => cb(M.root, scaling(1), [], null) });
  if (loose.length) elements.push({ key: '', name: ctx.t('pcx.cmp.loose'), guid: '', tris: tris(loose) });
  return elements.length ? { elements } : null;
}
/** The cloud as the comparison reads it, in metres (positions are the file's own units otherwise). */
export function metres(ctx, cloud, T) {
  const k = unitOf(cloud);
  if (k === 1) return { cloud, offset: T };
  const scale = (a) => Float64Array.from(a, (v) => v * k);
  return { cloud: { count: cloud.count, nodesIn: (q) => cloud.nodesIn(q), readNode: async (n, o) => { const r = await cloud.readNode(n, o); return { ...r, pos: scale(r.pos) }; } }, offset: scale(T) };
}
export function modelBounds(ctx) {
  const b = mc()?.model.bbox();
  if (!b || !ctx?.cloud || !(b.max[0] >= b.min[0])) return null;
  const inv = invert(sceneMatrix(ctx)), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < 8; i++) { const q = apply(inv, [0, 1, 2].map((j) => (i >> j & 1 ? b.max[j] : b.min[j]))); for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], q[j]); hi[j] = Math.max(hi[j], q[j]); } }
  return { min: lo, max: hi };
}
let sampleLayer = null;
export function clearSample() {
  if (!sampleLayer) return;
  sampleLayer.removeFromParent(); sampleLayer.geometry.dispose(); sampleLayer.material.dispose(); sampleLayer = null;
  mc()?.view.invalidate();
}
/** The compared points, coloured by distance, hung with the cloud. */
export function showSample(ctx, report, rgb) {
  clearSample();
  if (!current) app(ctx)?.view3d;
  if (!current) return;
  const k = unitOf(ctx.cloud), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(report.sample.pos, (v) => v / k), 3));
  g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(rgb, (c) => c / 255), 3));
  sampleLayer = new THREE.Points(g, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true }));
  sampleLayer.frustumCulled = false; sampleLayer.name = 'pointcloud-compare';
  if (!current.wrap.parent) current.view.scene.add(current.wrap);
  current.wrap.add(sampleLayer);
  current.view.invalidate();
}
export function select(keys) {
  const a = mc();
  if (!a) return;
  a.host.setSel(keys.filter((k) => k !== '').map((k) => ({ t: 'i', id: a.model.root.insts.has(k) ? k : Number(k) })));
}
