/* anthropic.mjs -- V398: a stand-in for Anthropic's Messages API on this computer. It speaks the stream as documented, refuses what the API refuses
   (a wrong key, a history that was edited, a tool call left without its result), and says what the check tells it to: say([block, ...], stop). */
import http from 'node:http';
export const KEY = 'sk-ant-api03-this-is-a-stand-in-and-opens-nothing-0000';
const text = (t) => ({ type: 'text', text: t }), use = (name, input) => ({ type: 'tool_use', name, input });
export { text, use };
export async function anthropic() {
  const plan = [], seen = [], heads = [], wrong = []; let n = 0, last = null;
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, x-api-key, content-type, anthropic-version, anthropic-dangerous-direct-browser-access', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
  const bad = (r, status, type, message, more = {}) => { r.writeHead(status, { ...cors, 'content-type': 'application/json', 'access-control-expose-headers': 'retry-after', ...more }); r.end(JSON.stringify({ type: 'error', error: { type, message } })); };
  /* what the API holds a conversation to */
  function fault(b) {
    for (const k of ['model', 'max_tokens', 'messages']) if (!b[k]) return k + ': Field required'; for (const k of ['temperature', 'top_p', 'top_k']) if (k in b) return k + ' is not supported';
    if (b.messages[0].role !== 'user') return 'the first message is not the user\'s'; let owed = [];
    for (const [i, m] of b.messages.entries()) {
      if (!m.content.length) return 'messages.' + i + ': empty'; if (m.content.some((c) => c.type === 'text' && !c.text)) return 'text content blocks must be non-empty';
      const got = m.content.filter((c) => c.type === 'tool_result').map((c) => c.tool_use_id); if (owed.length && (m.role !== 'user' || got.join() !== owed.join() || m.content.slice(0, got.length).some((c) => c.type !== 'tool_result'))) return 'messages.' + i + ': tool_use without its tool_result right after'; if (!owed.length && got.length) return 'messages.' + i + ': tool_result without a tool_use';
      owed = m.role === 'assistant' ? m.content.filter((c) => c.type === 'tool_use').map((c) => c.id) : [];
    }
    if (last) { const a = last.messages, k = Math.min(a.length, b.messages.length); if (JSON.stringify(a.slice(0, k)) !== JSON.stringify(b.messages.slice(0, k))) return 'the history was edited'; if (JSON.stringify([last.system, last.tools]) !== JSON.stringify([b.system, b.tools])) return 'the start was edited'; }
    return '';
  }
  const s = http.createServer((q, r) => {
    if (q.method === 'OPTIONS') { r.writeHead(204, cors); return r.end(); }
    let t = ''; q.on('data', (d) => { t += d; }); q.on('end', async () => {
      heads.push(q.headers); if (q.headers['x-api-key'] !== KEY) return bad(r, 401, 'authentication_error', 'invalid x-api-key'); if (!q.headers['anthropic-version'] || q.headers['anthropic-dangerous-direct-browser-access'] !== 'true') return bad(r, 400, 'invalid_request_error', 'a header is missing');
      if (q.url.startsWith('/v1/models')) { r.writeHead(200, { ...cors, 'content-type': 'application/json' }); return r.end(JSON.stringify({ data: [{ id: 'stand-in-small', display_name: 'Claude Haiku 0' }, { id: 'stand-in-big', display_name: 'Claude Opus 0' }], has_more: false })); }
      const b = JSON.parse(t), f = fault(b); seen.push(b); if (f) { wrong.push(f); return bad(r, 400, 'invalid_request_error', f); } last = b;
      const p = plan.shift() || { blocks: [text('Nothing is planned.')], stop: 'end_turn' }; if (p.status) return bad(r, p.status, p.type, p.message || p.type, p.more);
      r.writeHead(200, { ...cors, 'content-type': 'text/event-stream' }); const ev = (o) => r.write('event: ' + o.type + '\ndata: ' + JSON.stringify(o) + '\n\n'), pause = (ms) => new Promise((k) => setTimeout(k, ms)); let open = true; r.on('close', () => { open = false; });
      ev({ type: 'message_start', message: { id: 'msg_' + ++n, role: 'assistant', content: [], usage: { input_tokens: 1000, cache_read_input_tokens: 0, output_tokens: 1 } } }); ev({ type: 'ping' }); const L = [{ type: 'thinking', thinking: '', signature: 'S' + n }, ...p.blocks];
      for (const [i, c] of L.entries()) {
        if (c.type === 'thinking') { ev({ type: 'content_block_start', index: i, content_block: { type: 'thinking', thinking: '', signature: '' } }); ev({ type: 'content_block_delta', index: i, delta: { type: 'signature_delta', signature: c.signature } }); }
        else if (c.type === 'text') { ev({ type: 'content_block_start', index: i, content_block: { type: 'text', text: '' } }); for (const w of c.text.match(/\S+\s*|\s+/g)) { if (!open) return; ev({ type: 'content_block_delta', index: i, delta: { type: 'text_delta', text: w } }); await pause(p.slow || 4); } }
        else { const J = JSON.stringify(c.input); ev({ type: 'content_block_start', index: i, content_block: { type: 'tool_use', id: 'tool_' + n + '_' + i, name: c.name, input: {} } }); for (let k = 0; k < J.length; k += 40) ev({ type: 'content_block_delta', index: i, delta: { type: 'input_json_delta', partial_json: J.slice(k, k + 40) } }); }
        ev({ type: 'content_block_stop', index: i });
      }
      if (p.breaks) return r.destroy(); ev({ type: 'message_delta', delta: { stop_reason: p.stop }, usage: { output_tokens: 50 } }); ev({ type: 'message_stop' }); r.end();
    });
  });
  await new Promise((k) => s.listen(0, '127.0.0.1', k));
  return { url: 'http://127.0.0.1:' + s.address().port, seen, heads, wrong, say: (blocks, stop, more) => plan.push({ blocks, stop: stop || (blocks.some((c) => c.type === 'tool_use') ? 'tool_use' : 'end_turn'), ...more }), fail: (status, type, message, more) => plan.push({ status, type, message, more }), fresh: () => { last = null; }, left: () => plan.length, stop: () => new Promise((k) => { s.closeAllConnections(); s.close(k); }) };
}
