/* e02: a month's cost of editing together, from each host's own prices (read 2026-12-27; the note names the pages) and assumptions that are ours.
   Changes nothing, asks nobody.   node docs/research/experiments/live-editing/e02_costs.mjs */
const base = { hours: 40, room: 3, pointer: 3, edits: 120, projects: 5, mb: 2 };   // hours a person is in a shared project a month; people in one at a time; pointer places a second, on average; edits an hour; projects each; MB kept for each, with its history
const up = Math.ceil, over = (x, free) => Math.max(0, x - free);
export function costs(n, a) {
  const h = n * a.hours, sent = h * (a.pointer * 3600 + a.edits), rooms = h / a.room, gb = n * a.projects * a.mb / 1000;
  return {
    // Cloudflare: $5 a month; 20 messages in are one request, 1M included then $0.15/M; 128 MB while the room is awake, 400,000 GB-s included then $12.50/M, whole millions; 50M rows written included then $1/M; 5 GB included then $0.20
    'Cloudflare Durable Objects': 5 + up(over(sent / 20, 1e6) / 1e6) * 0.15 + up(over(rooms * 3600 * 0.128, 4e5) / 1e6) * 12.5 + up(over(h * a.edits, 5e7) / 1e6) + over(gb, 5) * 0.2,
    // Supabase Pro: $25, its smallest computer covered by the credit; a message counts once sent and once for each who receives it: 5M included then $2.50/M; 500 connections at once included then $10 for 1,000; files 100 GB included
    'Supabase Pro, Realtime': 25 + up(over(sent * a.room, 5e6) / 1e6) * 2.5 + up(over(n * 0.3, 500) / 1000) * 10 + over(gb, 100) * 0.0213,
    // Liveblocks Pro: $25 a month billed by the year, with $30 of use in it; $0.002 for a minute of a person together; $1 for 1M storage updates
    'Liveblocks Pro': 25 + over(h * 60 * 0.002 + h * a.edits / 1e6 + gb * 0.15, 30),
    // Fly: one 1 GB machine always on, a volume of at least 10 GB, a fixed address not needed. One machine: when it stops, everyone stops
    'Fly, one machine we look after': 6.70 + Math.max(10, up(gb)) * 0.15 };
}
const line = (name, a) => { console.log('\n' + name); const r = [10, 100, 1000].map((n) => costs(n, a)); for (const k of Object.keys(r[0])) console.log('  ' + k.padEnd(34) + r.map((x) => ('$' + Math.round(x[k])).padStart(9)).join('')); };
console.log('people'.padEnd(36) + ['10', '100', '1000'].map((x) => x.padStart(9)).join(''));
line('as assumed', base); line('pointers 10 a second', { ...base, pointer: 10 }); line('pointers 1 a second', { ...base, pointer: 1 }); line('people alone in their projects', { ...base, room: 1 });
line('working in it all day, 160 hours', { ...base, hours: 160 });
