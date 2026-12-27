/* V398: the helper as Claude runs it (src/helper/bim-claude-link.mjs): both kinds of MCP, only the paired page is answered, two of them at once, setup and remove. On this computer only. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(new URL('../../src/helper/bim-claude-link.mjs', import.meta.url)), CODE = 'ABCDEFGHIJKLMNOPQRST', FROM = 'https://app.example', KEY = 'io.modelcontextprotocol/';
const META = { _meta: { [KEY + 'protocolVersion']: '2026-07-28', [KEY + 'clientCapabilities']: {} } }, sleep = (n) => new Promise((r) => setTimeout(r, n));
function home(pairs = [{ code: CODE, origin: FROM }]) { const h = fs.mkdtempSync(path.join(os.tmpdir(), 'link-')); if (pairs) { fs.mkdirSync(h + '/.bim-claude-link'); fs.writeFileSync(h + '/.bim-claude-link/pairs.json', JSON.stringify(pairs)); } return h; }
const env = (h, port, more) => ({ PATH: h + '/bin', HOME: h, USERPROFILE: h, BIM_LINK_PORT: String(port), ...more }), port = () => 20000 + crypto.randomInt(20000);
/* one helper, and what Claude would write to it. One left by a test that failed is ended, or the run would wait for it */
const kids = []; after(() => kids.forEach((c) => c.kill()));
function start(h, at) {
  const c = spawn(process.execPath, [FILE], { env: env(h, at), stdio: ['pipe', 'pipe', 'inherit'] }), wait = new Map(); let buf = '', n = 0; const loose = []; kids.push(c);
  c.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } else loose.push(m); } });
  const ask = (method, params, id = ++n) => new Promise((r) => { wait.set(id, r); c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
  return { ask, loose, note: (method, params) => c.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n'), raw: (s) => c.stdin.write(s), tool: (name, args = {}, id) => ask('tools/call', { ...META, name, arguments: args }, id), stop: () => new Promise((r) => { c.on('exit', r); c.stdin.end(); }) };
}
/* a request as a browser's page would make it (fetch in Node may not set these) */
const web = (at, url, m = {}, head = {}, method = 'POST') => new Promise((res, rej) => {
  const q = http.request({ host: '127.0.0.1', port: at, path: url, method, headers: { origin: FROM, 'x-bim-code': CODE, 'content-type': 'application/json', ...head } }, (r) => { let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => res({ status: r.statusCode, head: r.headers, o: b ? JSON.parse(b) : null })); });
  if (head.origin === null) q.removeHeader('origin'); q.on('error', rej); q.end(method === 'POST' ? JSON.stringify(m) : undefined);
});
const up = async (at) => { for (let i = 0; i < 60; i++) { try { return await web(at, '/hello', { page: 'P1' }); } catch { await sleep(50); } } throw new Error('the helper did not start'); };

test('MCP: the version of now, the ones before, and what is not right', async () => {
  const h = home(), at = port(), A = start(h, at), B = start(home(), port());
  let r = await A.ask('server/discover', META); assert.deepEqual(r.result.supportedVersions, ['2026-07-28']); assert.equal(r.result.resultType, 'complete'); assert.equal(r.result._meta[KEY + 'serverInfo'].name, 'bim-personal'); assert.ok(r.result.ttlMs > 0);
  r = await A.ask('tools/list', META); assert.deepEqual(r.result.tools.map((t) => t.name), ['read_project', 'compare_options', 'suggest_limits', 'place_mass', 'set_storeys', 'remove_mass', 'new_option', 'open_option', 'read_program', 'suggest_rooms', 'make_rooms', 'read_building', 'copy_storey', 'add_storeys', 'set_storey_height', 'remove_storey', 'make_building', 'read_analysis', 'lay_out_parking', 'study_sun', 'read_sheets', 'make_sheets', 'write_summary']); assert.ok(r.result.tools.every((t) => t.inputSchema.type === 'object' && t.description));
  assert.equal((await A.ask('tools/list', {})).error.code, -32602); assert.equal((await A.ask('tools/list', { _meta: { [KEY + 'protocolVersion']: '2026-07-28' } })).error.code, -32602);
  r = await A.ask('tools/list', { _meta: { [KEY + 'protocolVersion']: '1900-01-01', [KEY + 'clientCapabilities']: {} } }); assert.equal(r.error.code, -32022); assert.deepEqual(r.error.data, { supported: ['2026-07-28'], requested: '1900-01-01' });
  assert.equal((await A.ask('resources/list', META)).error.code, -32601); assert.equal((await A.tool('delete_everything')).error.code, -32602);
  A.raw('not json\n'); await sleep(80); assert.equal(A.loose[0].error.code, -32700);
  /* an older Claude: the handshake first */
  assert.ok((await B.ask('server/discover', {})).error); r = await B.ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'x', version: '1' } }); assert.equal(r.result.protocolVersion, '2025-06-18'); assert.ok(r.result.capabilities.tools);
  B.note('notifications/initialized'); r = await B.ask('tools/list', {}); assert.equal(r.result.tools.length, 23); assert.equal(r.result.resultType, undefined); assert.deepEqual((await B.ask('ping')).result, {});
  assert.equal((await B.ask('initialize', { protocolVersion: '2099-01-01' })).result.protocolVersion, '2025-11-25');
  await A.stop(); await B.stop();
});
test('only the paired page is answered, and Claude gets its answer', async () => {
  const at = port(), A = start(home(), at); assert.equal((await up(at)).o.app, 'bim-claude-link');
  assert.equal((await web(at, '/hello', {}, { 'x-bim-code': 'ABCDEFGHIJKLMNOPQRSZ' })).status, 403); assert.equal((await web(at, '/next', {}, { 'x-bim-code': '' })).status, 403);
  let r = await web(at, '/hello', {}, { origin: 'https://bad.example' }); assert.equal(r.status, 403); assert.equal(r.head['access-control-allow-origin'], undefined); assert.equal((await web(at, '/hello', {}, { origin: 'null' })).status, 403);
  assert.equal((await web(at, '/hello', {}, { host: 'evil.example:' + at })).status, 403, 'another name for this computer'); assert.equal((await web(at, '/call', { name: 'read_project' }, { origin: null, 'x-bim-code': 'x' })).status, 403); assert.equal((await web(at, '/next', { page: 'P1' }, {}, 'GET')).status, 403);
  r = await web(at, '/next', {}, { 'access-control-request-method': 'POST', 'x-bim-code': '' }, 'OPTIONS'); assert.equal(r.status, 204); assert.equal(r.head['access-control-allow-origin'], FROM); assert.equal((await web(at, '/next', {}, { origin: 'https://bad.example' }, 'OPTIONS')).status, 403);
  const work = web(at, '/next', { page: 'P1' }), said = A.tool('read_project', { a: 1 }), m = (await work).o; assert.equal(m.name, 'read_project'); assert.deepEqual(m.args, { a: 1 });
  await web(at, '/done', { page: 'P1', id: m.id, out: { project: 'House' } }); r = (await said).result; assert.deepEqual(JSON.parse(r.content[0].text), { project: 'House' }); assert.equal(r.isError, false);
  /* a wrong answer is Claude's to read */
  const w2 = web(at, '/next', { page: 'P1' }), s2 = A.tool('set_storeys'); await web(at, '/done', { page: 'P1', id: (await w2).o.id, out: { error: 'No such mass' } }); r = (await s2).result; assert.equal(r.isError, true); assert.equal(r.content[0].text, 'No such mass');
  /* Claude takes it back: the page hears it, Claude hears nothing more */
  const w3 = web(at, '/next', { page: 'P1' }); let late = false; A.tool('place_mass', {}, 77).then(() => { late = true; }); const id = (await w3).o.id, w4 = web(at, '/next', { page: 'P1' }); A.note('notifications/cancelled', { requestId: 77 }); assert.deepEqual((await w4).o, { cancel: id }); await sleep(50); assert.equal(late, false);
  /* another page connects: the first is told, and the page that left cannot answer */
  const w5 = web(at, '/next', { page: 'P1' }); await sleep(50); await web(at, '/hello', { page: 'P2' }); assert.deepEqual((await w5).o, { moved: true }); assert.equal((await web(at, '/next', { page: 'P1' })).status, 409);
  const w6 = web(at, '/next', { page: 'P2' }), s6 = A.tool('read_project'); await w6; await web(at, '/bye', { page: 'P2' }); assert.match((await s6).result.content[0].text, /disconnected/);
  await A.stop();
});
test('two Claude windows share the page, and the second carries on when the first ends', async () => {
  const at = port(), h = home(), A = start(h, at); await up(at); const B = start(h, at); await B.ask('server/discover', META);
  const answer = async () => { const m = (await web(at, '/next', { page: 'P1' })).o; await web(at, '/done', { page: 'P1', id: m.id, out: { n: m.id } }); };
  let a = answer(), r = (await B.tool('read_project')).result; await a; assert.equal(r.isError, false);
  await A.stop(); await up(at); a = answer(); r = (await B.tool('read_project')).result; await a; assert.equal(r.isError, false); await B.stop();
});
test('setup pairs it and tells both Claudes, keeping what was there; remove undoes it', { skip: process.platform === 'win32' }, () => {
  const h = home(null), D = h + (process.platform === 'darwin' ? '/Library/Application Support/Claude' : '/.config/Claude'), cfg = D + '/claude_desktop_config.json', run = (...a) => spawnSync(process.execPath, [FILE, ...a], { env: env(h, 1, { SHOW: h + '/calls' }), encoding: 'utf8' });
  let r = run('setup', CODE, FROM); assert.equal(r.status, 1); assert.match(r.stdout, /Neither Claude Code nor/);
  fs.mkdirSync(h + '/bin'); fs.writeFileSync(h + '/bin/claude', '#!/bin/sh\necho "$@" >> "$SHOW"\n', { mode: 0o755 }); fs.mkdirSync(D, { recursive: true }); fs.writeFileSync(cfg, JSON.stringify({ theme: 'x', mcpServers: { other: { command: 'o' } } }));
  r = run('setup', CODE, 'https://b.example'); assert.equal(r.status, 0, r.stdout); assert.match(r.stdout, /Claude Code: ready[\s\S]*desktop app: ready/); let c = JSON.parse(fs.readFileSync(cfg)); assert.equal(c.theme, 'x'); assert.ok(c.mcpServers.other); const self = c.mcpServers['bim-personal'].args[0];
  assert.equal(fs.readFileSync(self, 'utf8'), fs.readFileSync(FILE, 'utf8')); assert.match(fs.readFileSync(h + '/calls', 'utf8'), /mcp add --scope user bim-personal -- /); const P = h + '/.bim-claude-link/pairs.json'; assert.equal(fs.statSync(P).mode & 0o777, 0o600); assert.deepEqual(JSON.parse(fs.readFileSync(P)).map((p) => p.origin), ['https://b.example', FROM]);
  assert.ok(!r.stdout.includes(CODE), 'the code is not printed'); assert.equal(run('setup', 'short', FROM).status, 1); assert.equal(run('setup', CODE, 'https://a.b/x"; rm').status, 1);
  r = run('remove'); assert.equal(r.status, 0); c = JSON.parse(fs.readFileSync(cfg)); assert.deepEqual(Object.keys(c.mcpServers), ['other']); assert.ok(!fs.existsSync(h + '/.bim-claude-link'));
  fs.writeFileSync(cfg, '{broken'); r = run('setup', CODE, FROM); assert.equal(fs.readFileSync(cfg, 'utf8'), '{broken'); assert.match(r.stdout, /left alone/);
});
