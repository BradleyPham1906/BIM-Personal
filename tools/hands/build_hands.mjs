// tools/hands/build_hands.mjs -- V276: the hand input's runtimes, MediaPipe's hand tracking and the generic hands.
//
// @mediapipe/tasks-vision (Apache-2.0, github.com/google-ai-edge/mediapipe) is published as ES modules; the engine is
// ES5 in one closure, so its vision_bundle.mjs is bundled, unchanged, by esbuild into one classic script whose only
// global is BIMMP, beside its WebAssembly (vision_wasm_internal.js and .wasm, copied unchanged) and the float16 hand
// landmarker model (hand_landmarker.task, from MediaPipe's model storage, pinned by SHA-256 in the spec). The generic
// hand models (left.glb, right.glb) of @webxr-input-profiles/assets (MIT, Copyright (c) 2019 Amazon) are copied
// unchanged. The licences, fetched from the upstream repositories, are kept beside this script and copied with them.
// runtime/MANIFEST.json pins every file by size and SHA-256 (tools/check_runtime.py); this script writes the entries.
//
//   cd tools/hands && npm ci --ignore-scripts     (the versions are pinned in package.json and its lock)
//   node build_hands.mjs            writes runtime/mediapipe/1.2.3/, runtime/webxr-hands/1.0.20/ and the entries
//   node build_hands.mjs --check    builds the bundle in memory and fails when the committed one differs
//
// The model is fetched once into tools/hands/cache/ (ignored by git) and refused unless its SHA-256 is the pinned one.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const MP = '1.2.3', HANDS = '1.0.20';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const MODEL_SHA = 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const mod = path.join(here, 'node_modules');
const read = (p) => fs.readFileSync(p, 'utf8');
const pkg = (n) => JSON.parse(read(path.join(mod, n, 'package.json')));
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
if (!fs.existsSync(path.join(mod, '@mediapipe', 'tasks-vision'))) { console.error('Run npm ci --ignore-scripts in tools/hands first'); process.exit(2); }
if (pkg('@mediapipe/tasks-vision').version !== MP) { console.error('@mediapipe/tasks-vision is not ' + MP); process.exit(2); }
if (pkg('@webxr-input-profiles/assets').version !== HANDS) { console.error('@webxr-input-profiles/assets is not ' + HANDS); process.exit(2); }

const src = path.join(mod, '@mediapipe', 'tasks-vision');
const r = await esbuild.build({
  entryPoints: [path.join(src, 'vision_bundle.mjs')],
  bundle: true, format: 'iife', globalName: 'BIMMP', target: 'es2020', platform: 'browser',
  minify: true, legalComments: 'none', charset: 'ascii', write: false, logLevel: 'warning'
});
const banner =
  '/* __acad3dV276: MediaPipe Tasks Vision ' + MP + ' (github.com/google-ai-edge/mediapipe, Apache-2.0, Copyright The MediaPipe\n' +
  '   Authors), vision_bundle.mjs unchanged, as published on npm, bundled into one classic script by esbuild ' + pkg('esbuild').version + '\n' +
  '   (tools/hands/build_hands.mjs). Its only global is BIMMP. The licence is beside this file. */\n';
const text = banner + r.outputFiles[0].text;
const mpDir = path.join(root, 'runtime', 'mediapipe', MP);
const out = path.join(mpDir, 'bim-mediapipe.min.js');

if (process.argv.includes('--check')) {
  const have = fs.existsSync(out) ? read(out) : '';
  if (have !== text) { console.error('runtime/mediapipe/' + MP + '/bim-mediapipe.min.js is not what this script builds'); process.exit(1); }
  console.log('runtime/mediapipe/' + MP + '/bim-mediapipe.min.js is what tools/hands builds: ' + Buffer.byteLength(text) + ' bytes');
  process.exit(0);
}

// the model: cached, checked
const cache = path.join(here, 'cache', 'hand_landmarker.task');
if (!fs.existsSync(cache)) {
  const res = await fetch(MODEL_URL);
  if (!res.ok) { console.error('the model could not be fetched: HTTP ' + res.status); process.exit(1); }
  fs.mkdirSync(path.dirname(cache), { recursive: true });
  fs.writeFileSync(cache, Buffer.from(await res.arrayBuffer()));
}
if (sha(fs.readFileSync(cache)) !== MODEL_SHA) { console.error('hand_landmarker.task is not the pinned file'); process.exit(1); }

fs.mkdirSync(mpDir, { recursive: true });
fs.writeFileSync(out, text);
fs.copyFileSync(path.join(src, 'wasm', 'vision_wasm_internal.js'), path.join(mpDir, 'vision_wasm_internal.js'));
fs.copyFileSync(path.join(src, 'wasm', 'vision_wasm_internal.wasm'), path.join(mpDir, 'vision_wasm_internal.wasm'));
fs.copyFileSync(cache, path.join(mpDir, 'hand_landmarker.task'));
fs.copyFileSync(path.join(here, 'mediapipe-LICENSE'), path.join(mpDir, 'LICENSE'));
const hDir = path.join(root, 'runtime', 'webxr-hands', HANDS);
fs.mkdirSync(hDir, { recursive: true });
['left.glb', 'right.glb'].forEach((f) => fs.copyFileSync(path.join(mod, '@webxr-input-profiles', 'assets', 'dist', 'profiles', 'generic-hand', f), path.join(hDir, f)));
fs.copyFileSync(path.join(here, 'webxr-assets-LICENSE.md'), path.join(hDir, 'LICENSE.md'));

// the manifest's entries, replaced in place
const manPath = path.join(root, 'runtime', 'MANIFEST.json');
const man = JSON.parse(read(manPath));
const lock = JSON.parse(read(path.join(here, 'package-lock.json')));
const integ = (n) => (lock.packages['node_modules/' + n] || {}).integrity || '';
const entry = (rel, from, licence) => {
  const b = fs.readFileSync(path.join(root, 'runtime', rel));
  return { path: rel, bytes: b.length, sha256: sha(b), from, licence };
};
const APL = 'Apache-2.0 (MediaPipe)', MIT = 'MIT (webxr-input-profiles assets, Copyright (c) 2019 Amazon)';
const T = 'npm @mediapipe/tasks-vision@' + MP + ' (the tarball ' + integ('@mediapipe/tasks-vision') + ')';
const H = 'npm @webxr-input-profiles/assets@' + HANDS + ' (the tarball ' + integ('@webxr-input-profiles/assets') + ')';
const mine = [
  entry('mediapipe/' + MP + '/LICENSE', 'github.com/google-ai-edge/mediapipe, LICENSE', APL),
  entry('mediapipe/' + MP + '/bim-mediapipe.min.js', T + ', vision_bundle.mjs bundled unchanged by esbuild ' + pkg('esbuild').version + ': tools/hands/build_hands.mjs', APL),
  entry('mediapipe/' + MP + '/vision_wasm_internal.js', T + ', wasm/vision_wasm_internal.js unchanged', APL),
  entry('mediapipe/' + MP + '/vision_wasm_internal.wasm', T + ', wasm/vision_wasm_internal.wasm unchanged', APL),
  entry('mediapipe/' + MP + '/hand_landmarker.task', MODEL_URL + ' (float16, version 1)', APL),
  entry('webxr-hands/' + HANDS + '/LICENSE.md', 'github.com/immersive-web/webxr-input-profiles, packages/assets/LICENSE.md', MIT),
  entry('webxr-hands/' + HANDS + '/left.glb', H + ', dist/profiles/generic-hand/left.glb unchanged', MIT),
  entry('webxr-hands/' + HANDS + '/right.glb', H + ', dist/profiles/generic-hand/right.glb unchanged', MIT)
];
man.mediapipe = MP; man['webxr-hands'] = HANDS;
man.files = man.files.filter((f) => !/^(mediapipe|webxr-hands)\//.test(f.path)).concat(mine);
fs.writeFileSync(manPath, JSON.stringify(man, null, 1) + '\n');
mine.forEach((e) => console.log(e.path + ': ' + e.bytes + ' bytes, sha256 ' + e.sha256));
