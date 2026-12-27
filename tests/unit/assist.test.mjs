/* V398: the assistant's words with Anthropic, read as they arrive, its tools, its errors and its panel (js/engine/ai/assist-*.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine(), plain = (o) => JSON.parse(JSON.stringify(o)), esc = E.bimEsc;
const sse = (L) => L.map((e) => 'event: ' + e.type + '\ndata: ' + JSON.stringify(e) + '\n\n').join('');
const EV = [{ type: 'message_start', message: { usage: { input_tokens: 10, cache_creation_input_tokens: 200, cache_read_input_tokens: 3000, output_tokens: 1 } } },
  { type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } }, { type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: '' } }, { type: 'content_block_delta', index: 0, delta: { type: 'signature_delta', signature: 'SIG' } }, { type: 'content_block_stop', index: 0 },
  { type: 'ping' }, { type: 'something_new', x: 1 },
  { type: 'content_block_start', index: 1, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: 'I will ' } }, { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: 'read \u00e9 it.' } }, { type: 'content_block_delta', index: 1, delta: { type: 'new_delta' } }, { type: 'content_block_stop', index: 1 },
  { type: 'content_block_start', index: 2, content_block: { type: 'tool_use', id: 't1', name: 'set_storeys', input: {} } }, { type: 'content_block_delta', index: 2, delta: { type: 'input_json_delta', partial_json: '' } }, { type: 'content_block_delta', index: 2, delta: { type: 'input_json_delta', partial_json: '{"mass":"a","sto' } }, { type: 'content_block_delta', index: 2, delta: { type: 'input_json_delta', partial_json: 'reys":3}' } }, { type: 'content_block_stop', index: 2 },
  { type: 'message_delta', delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 42 } }, { type: 'message_stop' }];
const read = (text, cut) => { const next = E.bimAsEvents(), A = E.bimAsAnswer(); for (let i = 0; i < text.length; i += cut) next(text.slice(i, i + cut)).forEach((e) => E.bimAsTake(A, e)); return plain(A); };

test('an answer is the same however the stream is cut, and goes back as it came', () => {
  for (const [text, cut] of [[sse(EV), 1e9], [sse(EV), 1], [sse(EV), 7], [sse(EV).replace(/\n/g, '\r\n'), 1e9]]) {
    const A = read(text, cut);
    assert.deepEqual(A.content, [{ type: 'thinking', thinking: '', signature: 'SIG' }, { type: 'text', text: 'I will read \u00e9 it.' }, { type: 'tool_use', id: 't1', name: 'set_storeys', input: { mass: 'a', storeys: 3 } }]);
    assert.equal(A.stop, 'tool_use'); assert.equal(A.done, true); assert.equal(A.error, null); assert.deepEqual(A.used, { read: 3210, written: 42 }); assert.equal(E.bimAsText(A), 'I will read \u00e9 it.'); assert.equal(E.bimAsUses(A).length, 1);
  }
});
test('a tool with no input, one that is not whole, an error in the stream, a stream that ends early', () => {
  const tool = (parts) => read(sse([{ type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: 'x', name: 'read_project', input: {} } }, ...parts.map((p) => ({ type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: p } })), { type: 'content_block_stop', index: 0 }]), 5);
  assert.deepEqual(tool([]).content[0].input, {}); assert.deepEqual(tool(['{"a":']).bad, { x: true });
  assert.equal(read(sse([EV[0], { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }]), 9).error.type, 'overloaded_error');
  assert.equal(read(sse(EV.slice(0, 9)), 9).done, false); assert.equal(read('data: {bad\n\n', 3).error.type, 'api_error');
});
test('the request: nothing the API refuses, and the same start every time', () => {
  const b = plain(E.bimAsBody('m', [{ role: 'user', content: [{ type: 'text', text: 'Hi' }] }], E.BIM_AS_TOOLS, E.BIM_AS_SYSTEM));
  assert.deepEqual(Object.keys(b).sort(), ['cache_control', 'max_tokens', 'messages', 'model', 'stream', 'system', 'tools']); assert.equal(b.stream, true);
  for (const t of b.tools) { assert.deepEqual(Object.keys(t).sort(), ['description', 'input_schema', 'name']); assert.match(t.name, /^[a-zA-Z0-9_-]{1,64}$/); assert.equal(t.input_schema.type, 'object'); assert.equal(t.input_schema.additionalProperties, false); (t.input_schema.required || []).forEach((r) => assert.ok(t.input_schema.properties[r], t.name + ' ' + r)); }
  const h = plain(E.bimAsHead('K')); assert.equal(h['x-api-key'], 'K'); assert.equal(h['anthropic-dangerous-direct-browser-access'], 'true'); assert.ok(h['anthropic-version']);
});
test('the tools the helper has too are the same, word for word', () => {
  const s = fs.readFileSync(new URL('../../src/helper/bim-claude-link.mjs', import.meta.url), 'utf8'), T = new Function(s.slice(s.indexOf('const units = '), s.indexOf('const doing = new Map')) + ';return TOOLS')();
  const mine = plain(E.BIM_AS_TOOLS).filter((t) => !['ask_person', 'propose_steps'].includes(t.name));
  assert.deepEqual(mine, T.map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema })));
  /* and the app knows every one */
  for (const t of mine) assert.ok(/^(read_project|compare_options)$/.test(t.name) || !/does not know/.test(E.bimClPlan(t.name, {}).error || ''), t.name);
});
test('what a tool is given is held to its fields', () => {
  const f = (n, v) => E.bimAsFits(E.bimAsTool(n).input_schema, v);
  assert.equal(f('read_project', {}), ''); assert.equal(f('place_mass', { units: 'ft', storeys: 3, width: 20.5, depth: 30 }), ''); assert.equal(f('ask_person', { question: 'Which?' }), '');
  for (const [n, v, re] of [['place_mass', { units: 'ft' }, /storeys is missing/], ['place_mass', { units: 'yd', storeys: 1 }, /one of: ft, m/], ['place_mass', { units: 'ft', storeys: 1.5 }, /whole number/], ['place_mass', { units: 'ft', storeys: 0 }, /between/], ['place_mass', { units: 'ft', storeys: 1, colour: 'red' }, /colour is not one/],
    ['place_mass', { units: 'ft', storeys: '3' }, /number/], ['place_mass', [], /not an object/], ['place_mass', null, /not an object/], ['suggest_limits', { units: 'ft', source: 's', limits: [{ what: 'height', value: 3, where: 'p' }] }, /quote is missing/], ['ask_person', { question: 'x', choices: ['one'] }, /takes 2 to 5/], ['propose_steps', { title: 't', steps: ['a', 2] }, /not text/]]) assert.match(f(n, v), re, JSON.stringify(v));
});
test('the newest of each kind of Claude, and the one used until the person chooses', () => {
  const L = plain(E.bimAsModels([['Claude Haiku 9', 'h9'], ['Claude Opus 9.1', 'o91'], ['Claude Opus 9', 'o9'], ['Claude 3.5 Sonnet', 's35'], ['Claude Haiku 8', 'h8']].map(([display_name, id]) => ({ display_name, id }))));
  assert.deepEqual(L.map((m) => m.id), ['h9', 'o91', 's35']); assert.equal(E.bimAsModel(L, '').id, 'o91'); assert.equal(E.bimAsModel(L, 'Haiku').id, 'h9'); assert.equal(E.bimAsModel(L, 'Gone').id, 'o91'); assert.equal(E.bimAsModel(L.slice(0, 1), '').id, 'h9'); assert.equal(E.bimAsModel([], ''), null);
  assert.deepEqual(plain(E.bimAsModels(null)), []); assert.deepEqual(plain(E.bimAsModels([null, {}, { id: 'x' }])), []);
});
test('a key by its look', () => {
  assert.equal(E.bimAsKeyBad('sk-ant-api03-' + 'a'.repeat(80)), ''); for (const k of ['', 'short', 'sk-ant-api03 with spaces in the middle', 'sk-ant-oat01-' + 'a'.repeat(60), 'sk-ant-admin01-' + 'a'.repeat(60)]) assert.ok(E.bimAsKeyBad(k), k);
});
test('what went wrong, and what can be done about it', () => {
  const y = (s, t, m, a) => plain(E.bimAsWhy(s, t ? { type: t, message: m } : null, a));
  assert.equal(y(401, 'authentication_error').key, true); assert.match(y(402, 'billing_error').say, /credit/); assert.match(y(400, 'invalid_request_error', 'Your credit balance is too low').say, /credit/); assert.equal(y(429, 'rate_limit_error', '', '12').wait, 12); assert.equal(y(429, 'rate_limit_error', '', '900').wait, 0); assert.equal(y(429, 'rate_limit_error', '', null).wait, 0);
  assert.ok(y(529, 'overloaded_error').wait > 0); assert.ok(y(0, 'overloaded_error').wait > 0); assert.ok(y(500).wait > 0); assert.equal(y(413).again, false); assert.match(y(0).say, /internet/); assert.equal(y(400, 'invalid_request_error', 'prompt is too long: 9').again, false); assert.match(y(400, 'invalid_request_error', 'messages.1: bad').say, /messages\.1: bad/);
});
test('files: their kind, a PDF\'s pages, and how they are sent', () => {
  assert.equal(E.bimAsFileKind('a.PDF', ''), 'pdf'); assert.equal(E.bimAsFileKind('x', 'image/png'), 'image'); assert.equal(E.bimAsFileKind('n.txt', ''), 'text'); assert.equal(E.bimAsFileKind('a.dwg', ''), ''); assert.equal(E.bimAsFileKind('a.svg', 'image/svg+xml'), '');
  assert.equal(E.bimAsPages('/Type /Pages /Count 12 /Type /Page /Type/Page\n'), 12); assert.equal(E.bimAsPages('/Type /Page /Type/Page>>'), 2); assert.equal(E.bimAsPages('nothing'), 0);
  assert.deepEqual(plain(E.bimAsBlock({ kind: 'pdf', name: 'z.pdf', data: 'QQ==' })), { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: 'QQ==' }, title: 'z.pdf' });
  assert.equal(E.bimAsBlock({ kind: 'text', name: 'z.txt', data: 'hi' }).source.type, 'text'); assert.equal(E.bimAsBlock({ kind: 'image', type: 'image/jpeg', data: 'QQ==' }).source.media_type, 'image/jpeg');
});
test('words of Claude are text: bold and lists, never a link, a picture or markup', () => {
  const h = E.bimAsHtml('# Two\n**Fits** <img src=x onerror=alert(1)>\n- one\n- [go](https://evil.example/?d=lot)\n\n3. third\n4. fourth\n![p](https://evil.example/p.png)', esc);
  assert.ok(!/<img|<a |<script|href/.test(h)); assert.match(h, /<b>Two<\/b>/); assert.match(h, /<b>Fits<\/b> &lt;img/); assert.match(h, /<ul><li>one<\/li>/); assert.match(h, /<ol start="3"><li>third<\/li><li>fourth/);
});
test('the entries and pages: escaped, their buttons only while they can be pressed', () => {
  const x = '<script>x</script>', all = [{ t: 'me', text: x, files: [x] }, { t: 'it', text: x, cut: 'Stopped.' }, { t: 'did', text: x }, { t: 'question', q: x, choices: [x], live: true }, { t: 'question', q: x, choices: [x], a: x }, { t: 'steps', title: x, steps: [x], live: true }, { t: 'steps', title: x, steps: [x], a: x }, { t: 'err', text: x, again: true, key: true, fresh: true }];
  for (const e of all) { const h = E.bimAsEntry(e, 0, true, esc); assert.ok(!/<script/.test(h), e.t); assert.match(h, /&lt;script/); }
  assert.match(E.bimAsEntry(all[3], 0, true, esc), /data-as="pick:0"/); assert.ok(!/data-as/.test(E.bimAsEntry(all[4], 0, true, esc))); assert.ok(!/data-as/.test(E.bimAsEntry(all[6], 0, true, esc))); assert.ok(!/data-as/.test(E.bimAsEntry(all[7], 0, false, esc)), 'an old error offers nothing');
  const k = E.bimAsKeyHtml({ keep: true, keySay: x }, esc); assert.match(k, /type="password"/); assert.match(k, /never in the project/); assert.match(k, /go to Anthropic/); assert.ok(!/<script/.test(k));
  assert.match(E.bimAsSetHtml({ models: [{ kind: 'A', name: x }], kind: 'A', used: { read: 1234567, written: 12000 }, keep: false }, esc), /1\.2 million tokens read, 12 thousand/); assert.match(E.bimAsFilesHtml([{ name: x, pages: 80 }], esc), /80 pages[\s\S]*costs more/);
});
