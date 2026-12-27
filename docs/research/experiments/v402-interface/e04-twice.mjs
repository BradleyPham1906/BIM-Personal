/* e04: e03's lists before and after, compared by the bare name: what stands after ":" or "(" is the tool's description, "Open" before a view is the same view.
   The five steps' toolbars are one place, and so are their cards. All tools holds everything by design, so it is counted apart.
   node e04-twice.mjs <e03 output before> <e03 output after> */
import fs from 'node:fs';
const read = (f) => { const at = {}; for (const l of fs.readFileSync(f, 'utf8').split('\n')) { const m = l.match(/^(bar|rail|nav|line|menu|browser|ribbon|card \w+|tools \w+) \(\d+\): (.*)$/); if (!m) continue; const place = m[1].split(' ')[0];
  for (const x of m[2].split(' | ')) { if (/^Other ways|^More for/.test(x)) continue; const n = x.replace(/\s*[:(].*$/, '').replace(/^Open (?=\w)/, '').replace(/\d+$/, '').trim(); if (n) (at[n] = at[n] || new Set()).add(place); } } return at; };
for (const [k, f] of [['before', process.argv[2]], ['after', process.argv[3]]]) { const at = read(f);
  const all = Object.entries(at).filter((x) => x[1].size > 1), own = all.filter((x) => [...x[1]].filter((p) => p !== 'ribbon').length > 1);
  console.log(k + ': ' + all.length + ' names in two places or more; ' + own.length + ' of them without All tools'); own.forEach((x) => console.log('   ' + x[0] + ': ' + [...x[1]].join(', '))); }
