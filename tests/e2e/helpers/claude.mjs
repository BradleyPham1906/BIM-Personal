/* claude.mjs -- V398: the helper started as Claude starts it, and a stand-in for Claude that calls its tools. Its home is a temporary folder, its port its own. */
import { spawn } from 'node:child_process'; import crypto from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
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
