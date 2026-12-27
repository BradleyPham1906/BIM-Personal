/* The link tried on 2026-12-27: Claude (its command line or desktop app) starts this helper and talks MCP to it; the open page of the app asks it for work.
   Only this computer can reach it (127.0.0.1), and only a page that has the pairing code. No library: MCP over standard input is one JSON message a line. An experiment, not the product. */
import http from 'node:http'; import readline from 'node:readline';
const CODE = process.env.PAIR_CODE, PORT = +process.env.PAIR_PORT, ORIGIN = process.env.PAIR_ORIGIN;
if (!CODE || !PORT || !ORIGIN) { process.stderr.write('PAIR_CODE, PAIR_PORT and PAIR_ORIGIN are needed\n'); process.exit(1); }
const queue = [], waiting = new Map(); let ask = null, n = 0;
const next = () => { if (ask && queue.length) { const r = ask; ask = null; r.end(JSON.stringify(queue.shift())); } };
const page = (name, args) => new Promise((res) => { const id = ++n, t = setTimeout(() => { waiting.delete(id); res({ error: 'The app did not answer. Is it open and paired?' }); }, 30000);
  waiting.set(id, (v) => { clearTimeout(t); res(v); }); queue.push({ id, name, args }); next(); });
http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', ORIGIN); r.setHeader('Access-Control-Allow-Headers', 'x-pair-code,content-type');
  if (q.method === 'OPTIONS') return r.end();
  if (q.headers.origin !== ORIGIN || q.headers['x-pair-code'] !== CODE) { r.statusCode = 403; return r.end('{}'); }
  if (q.url === '/next') { ask = r; q.on('close', () => { if (ask === r) ask = null; }); return next(); }
  let b = ''; q.on('data', (d) => { b += d; }); q.on('end', () => { try { const m = JSON.parse(b), f = waiting.get(m.id); waiting.delete(m.id); if (f) f(m.out); } catch { r.statusCode = 400; } r.end('{}'); });
}).listen(PORT, '127.0.0.1');
const num = (d) => ({ type: 'number', description: d });
const TOOLS = [
  { name: 'read_limits', description: 'The zoning limits now set in the open project, in feet.', inputSchema: { type: 'object', properties: {} } },
  { name: 'propose_limits', description: 'Propose zoning limits for the open project, with the source. The person sees them in the app and accepts or refuses; nothing changes before that.',
    inputSchema: { type: 'object', required: ['source'], properties: { height_ft: num('greatest height'), front_ft: num('front setback'), side_ft: num('side setback'), rear_ft: num('rear setback'), far: num('greatest floor area ratio'), coverage_pct: num('greatest coverage'), source: { type: 'string', description: 'document and page' } } } }];
const say = (id, result) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n');
readline.createInterface({ input: process.stdin }).on('line', async (l) => {
  let m; try { m = JSON.parse(l); } catch { return; } if (m.id === undefined) return;
  if (m.method === 'initialize') say(m.id, { protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'app-link', version: '0' } });
  else if (m.method === 'tools/list') say(m.id, { tools: TOOLS });
  else if (m.method === 'tools/call') { const o = await page(m.params.name, m.params.arguments || {}); say(m.id, { content: [{ type: 'text', text: JSON.stringify(o) }], isError: !!o.error }); }
  else if (m.method === 'ping') say(m.id, {});
  else process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'not known' } }) + '\n');
}).on('close', () => process.exit(0));
