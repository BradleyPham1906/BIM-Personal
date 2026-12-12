// e-s2 (scripting-path.md, 2026-12-10): what a user's Python can reach inside Pyodide 0.29.5, and whether loadPyodide's
// jsglobals option closes the door. BimCraft's CPython-for-WASI worker has no JavaScript bridge at all (runner.js:
// "no JavaScript reachable from Python"); Pyodide has one by design (`import js`, `import pyodide_js`). Data, never a suite.
// Run: node docs/research/experiments/adaptive-layout/e-s2-pyodide-reach.mjs
import { createRequire } from 'node:module';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '../../../..');
const PYO = path.join(ROOT, 'runtime/pyodide/0.29.5/');
const require = createRequire(import.meta.url);
const { loadPyodide } = require(PYO + 'pyodide.js');

const PROBE = `
import json
r = {}
def t(name, code):
    try:
        r[name] = repr(eval(code))[:80]
    except BaseException as e:
        r[name] = 'refused: ' + type(e).__name__ + ': ' + str(e)[:60]
t('js.fetch', "__import__('js').fetch")
t('js.process', "__import__('js').process")
t('pyodide_js.globals', "__import__('pyodide_js')._api is not None")
t('pyodide_js._module', "type(__import__('pyodide_js')._module)")
t('open /etc/hostname', "open('/etc/hostname').read()[:20]")
t('socket', "__import__('socket').create_connection(('example.com', 80), 1)")
t('urllib', "__import__('urllib.request').request.urlopen('http://example.com', timeout=1)")
json.dumps(r)
`;

const out = {};
for (const [label, opts] of [['default', {}], ['jsglobals {}', { jsglobals: {} }]]) {
  const py = await loadPyodide({ indexURL: PYO, stdout: () => {}, stderr: () => {}, ...opts });
  out[label] = JSON.parse(py.runPython(PROBE));
}
console.log(JSON.stringify(out, null, 1));

// Part 2: with jsglobals {}, can a script still climb out through any JsProxy (the Function constructor)?
{
  const py = await loadPyodide({ indexURL: PYO, stdout: () => {}, stderr: () => {}, jsglobals: {} });
  let r;
  try { r = py.runPython("import pyodide_js\nstr(pyodide_js.constructor.constructor('return typeof fetch + \" \" + typeof process')())"); }
  catch (e) { r = 'refused: ' + String(e.message || e).split('\n').slice(-2).join(' ').slice(0, 160); }
  console.log(JSON.stringify({ 'jsglobals {} then Function constructor': r }));
}
