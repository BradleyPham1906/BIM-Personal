/* assist.mjs -- V399: the assistant's panel open with a key that works, against the stand-in for Anthropic (anthropic.mjs), and the presses its checks share. */
import { w, toasts } from '../../../docs/research/experiments/giraffe-snaptrude/common.mjs'; import { KEY, anthropic } from './anthropic.mjs';
export const until = async (f, n = 80) => { for (let i = 0; i < n; i++) { if (await f()) return true; await w(100); } return false; };
export async function assist(p) {
  const A = await anthropic(); await toasts(p); await p.evaluate((u) => window.__a3dAssist.url(u), A.url); await p.locator('#a3d-cbar [data-cs="assist"]').click(); await p.locator('#a3d-askey').fill(KEY);
  await p.locator('#a3d-assist form[data-asform="key"] button[type="submit"]').click(); await p.locator('#a3d-astext').waitFor(); await w(200);
  const st = () => p.evaluate(() => window.__a3dAssist.st()), me = { A, st, log: p.locator('#a3d-aslog'), card: p.locator('.a3d-asq').last(),
    press: async (sel) => { await p.locator('#a3d-assist ' + sel).last().click(); await w(250); }, yes: () => me.press('[data-cl="yes"]'), no: () => me.press('[data-cl="no"]'),
    say: async (t) => { await p.locator('#a3d-astext').fill(t); await p.locator('#a3d-assend').click(); }, idle: () => until(async () => !(await st()).busy), waits: (k = 'ask') => until(async () => (await st()).wait === k),
    told: () => A.seen.at(-1).messages.at(-1).content.filter((c) => c.type === 'tool_result').map((c) => { try { return JSON.parse(c.content); } catch { return { error: c.content }; } }),
    undo: () => p.evaluate(() => window.__a3dUndoDepth()), read: (n) => p.evaluate((n) => window.__a3dClaude.answer(n), n),
    end: async (ok) => { ok(!A.wrong.length && !A.left(), 'nothing the API would refuse', A.wrong); await A.stop(); } };
  return me;
}
