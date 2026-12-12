// e-s1 (scripting-path.md, 2026-12-10): the two Python runtimes the app already carries, measured in Node.
// 1. Pyodide 0.29.5 (runtime/pyodide/0.29.5, committed): cold start, numpy load, a small "definition" run with
//    declared inputs that returns keyed elements, a second run (warm), and whether shapely is committed.
// 2. CPython for WASI as BimCraft uses it (runtime/bimcraft-app/0.13.0/.../cpython-wasi): does this engine have JSPI
//    (WebAssembly.Suspending and WebAssembly.promising), which its runner needs?
// Data, never a suite. Run: node docs/research/experiments/adaptive-layout/e-s1-python-runtimes.mjs [runs]
import { createRequire } from 'node:module';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '../../../..');
const PYO = path.join(ROOT, 'runtime/pyodide/0.29.5/');
const WASI = path.join(ROOT, 'runtime/bimcraft-app/0.13.0/assets/vendor/cpython-wasi/3.14.7/');
const require = createRequire(import.meta.url);
const out = { node: process.version, v8: process.versions.v8, when: new Date().toISOString() };

out.jspi = { Suspending: typeof WebAssembly.Suspending, promising: typeof WebAssembly.promising };
out.sizes = {};
for (const f of ['pyodide.asm.wasm', 'pyodide.asm.js', 'python_stdlib.zip', 'numpy-2.2.5-cp313-cp313-pyemscripten_2025_0_wasm32.whl']) out.sizes['pyodide/' + f] = statSync(PYO + f).size;
for (const f of ['python.wasm', 'python-stdlib.zip']) out.sizes['cpython-wasi/' + f] = statSync(WASI + f).size;
const lock = JSON.parse(readFileSync(PYO + 'pyodide-lock.json', 'utf8')).packages;
out.lockHas = Object.fromEntries(['numpy', 'shapely', 'scipy', 'networkx', 'sympy'].map((k) => [k, !!lock[k]]));
out.committed = Object.fromEntries(['numpy', 'shapely'].map((k) => [k, !!lock[k] && existsSync(PYO + lock[k].file_name)]));

// A definition with a declared interface: inputs with types and ranges, outputs as keyed elements (V228's key shape).
const DEF = `
INTERFACE = {
  "name": "bay-rooms", "version": "1.0.0",
  "inputs": {"width": {"type": "number", "min": 6, "max": 60, "default": 24},
             "depth": {"type": "number", "min": 6, "max": 30, "default": 12},
             "bay": {"type": "number", "min": 3, "max": 9, "default": 6}},
  "outputs": {"rooms": {"type": "elements", "kind": "room"}}}
def run(width, depth, bay):
    n = max(1, round(width / bay))
    b = width / n
    return {"rooms": [{"key": "bay-rooms|bay:%d" % i, "kind": "room",
                       "outline": [[i*b, 0], [(i+1)*b, 0], [(i+1)*b, depth], [i*b, depth]]} for i in range(n)]}
`;

const runs = Number(process.argv[2] || 3);
out.pyodide = [];
const { loadPyodide } = require(PYO + 'pyodide.js');
for (let r = 0; r < runs; r++) {
  const t0 = performance.now();
  const py = await loadPyodide({ indexURL: PYO, stdout: () => {}, stderr: () => {} });
  const t1 = performance.now();
  py.runPython(DEF);
  const a = JSON.parse(py.runPython('import json\njson.dumps(run(24, 12, 6))'));
  const t2 = performance.now();
  const b = JSON.parse(py.runPython('json.dumps(run(25, 12, 6))'));
  const t3 = performance.now();
  let np = null;
  try { await py.loadPackage(PYO + lock.numpy.file_name, { messageCallback: () => {} }); np = py.runPython('import numpy\nnumpy.__version__'); } catch (e) { np = 'failed: ' + String(e.message || e).slice(0, 120); }
  const t4 = performance.now();
  out.pyodide.push({ coldStartMs: Math.round(t1 - t0), firstRunMs: Math.round(t2 - t1), secondRunMs: Math.round((t3 - t2) * 10) / 10,
    numpyLoadMs: Math.round(t4 - t3), numpy: np, keysA: a.rooms.map((x) => x.key), keysB: b.rooms.map((x) => x.key), version: py.version });
}
console.log(JSON.stringify(out, null, 1));
