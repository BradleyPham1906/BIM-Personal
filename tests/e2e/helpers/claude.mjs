/* claude.mjs -- V398: the helper started as Claude starts it, and a stand-in for Claude that calls its tools. Its home is a temporary folder, its port its own. */
import { spawn } from 'node:child_process'; import crypto from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { sel, town } from './masses.mjs'; import { w } from '../../../docs/research/experiments/giraffe-snaptrude/common.mjs';
export const HELPER = fileURLToPath(new URL('../../../src/helper/bim-claude-link.mjs', import.meta.url));
const KEY = 'io.modelcontextprotocol/', META = { [KEY + 'protocolVersion']: '2026-07-28', [KEY + 'clientCapabilities']: {} };
/* paired with this page: its code, its address, and the port put into the page */
export async function pair(p, { wrong = false } = {}) {
  const port = 20000 + crypto.randomInt(20000), home = fs.mkdtempSync(path.join(os.tmpdir(), 'link-')); fs.mkdirSync(home + '/.bim-claude-link');
  const me = await p.evaluate((u) => { window.__a3dClaude.url(u); return { code: window.__a3dClaude.key(), origin: location.protocol === 'file:' ? 'null' : location.origin }; }, 'http://127.0.0.1:' + port);
  if (wrong) me.code = 'A'.repeat(20); fs.writeFileSync(home + '/.bim-claude-link/pairs.json', JSON.stringify([me])); return { port, home, env: { ...process.env, HOME: home, BIM_LINK_PORT: String(port) } };
}
export function claude(L) {
  const c = spawn(process.execPath, [HELPER], { env: L.env, stdio: ['pipe', 'pipe', 'inherit'] }), wait = new Map(); let buf = '', n = 0;
  c.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } } });
  const call = (name, args = {}) => { const id = ++n, done = new Promise((r) => { wait.set(id, (m) => { const t = m.result ? m.result.content[0].text : JSON.stringify(m.error); r(m.result && !m.result.isError ? JSON.parse(t) : { error: t }); }); }); c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args, _meta: META } }) + '\n'); done.id = id; return done; };
  return { call, cancel: (id) => c.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: id } }) + '\n'), stop: () => new Promise((r) => { c.on('exit', r); c.stdin.end(); }) };
}
/* a lot of these corners, its first side the street; no building yet */
export async function lot(p, P) {
  await town(p, [[0, 0, 10, 10, 6]]);
  await p.evaluate((P) => { const all = window.__a3dState().objs.map((o) => window.__a3dObjSnapshot(o.id)); all.push({ id: 'LOT', t: 'sketch', name: 'LOT', pos: [0, 0, 0], pts: P, closed: true, y: 0, col: '#222222', layer: all[0].layer }); window.__a3dTestSetObjs(all); window.__a3dPropertyFromSketch('LOT'); }, P);
  await p.evaluate(() => window.__a3dTestSetObjs(window.__a3dState().objs.filter((x) => x.id !== 'LOT' && x.t !== 'solid').map((x) => window.__a3dObjSnapshot(x.id)))); await sel(p, []); await w(300); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(700);
}
export const box = (W, D) => [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]];
export const SF2 = { units: 'ft', source: 'Austin code 25-2-492, 2026', district: 'SF-2', no_place: 'impervious cover, 45 percent', limits: [
  { what: 'height', value: 35, where: 'p. 16', quote: 'MAXIMUM HEIGHT: 35 FEET' }, { what: 'front_setback', value: 25, where: 'p. 16', quote: 'FRONT YARD 25' }, { what: 'side_setback', value: 5, where: 'p. 16', quote: 'INTERIOR SIDE YARD 5', condition: 'not on a corner lot' },
  { what: 'rear_setback', value: 10, where: 'p. 16', quote: 'REAR YARD 10' }, { what: 'coverage_percent', value: 40, where: 'p. 16', quote: 'MAXIMUM BUILDING COVERAGE 40%', check: true }] };
