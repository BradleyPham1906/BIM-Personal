// tools/hub_report.mjs -- V328: what the blocks duplicate, from the hub's manifests (src/js/engine/hub/manifests.js).
//   node tools/hub_report.mjs        the collisions (two blocks, one domain: each needs a winner) and the overlaps
// Step 4 of a new block's onboarding (docs/research/plan-block-architecture.md, phase E): add its manifest lines, run
// this, choose a winner in HUB_WINNERS for every collision; the unit test fails until each has one.
import { loadEngine } from '../tests/unit/helpers/engine.mjs';
const E = loadEngine(), M = E.HUB_MANIFESTS, W = E.HUB_WINNERS;
const blocks = [...new Set(M.map((m) => m.block))];
console.log('Blocks: ' + blocks.map((b) => b + ' (' + M.filter((m) => m.block === b).length + ')').join(', '));
console.log('\nCollisions (one domain, more than one block):');
for (const c of E.hubCollisions(M)) console.log('  ' + c.cap + ' @ ' + c.domain + ': ' + c.blocks.join(', ') + '  -> ' + (W[c.cap + '@' + c.domain] || W[c.cap] || 'NO WINNER: choose one'));
console.log('\nOverlaps (one capability, different domains; the router picks by where you work):');
for (const o of E.hubOverlaps(M)) console.log('  ' + o.cap + ': ' + Object.entries(o.blocks).map(([b, d]) => b + ' (' + d.join(', ') + ')').join('; '));
