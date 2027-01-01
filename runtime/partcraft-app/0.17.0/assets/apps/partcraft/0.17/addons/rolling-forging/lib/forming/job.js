/* SPDX-License-Identifier: Apache-2.0 */
/* job.js - one rolling and forging study as an api.jobs.run job (module worker, off the page's thread): runJob({ job }, ctx) -> { result, missing }.
   ctx.progress(fraction, detail) reports progress; ctx.cancelled() is true after Stop. The result crosses to the page by structured clone. */
import { loadEngine, runStudy } from './study.js';
import { MODULES } from './engines.js';

export async function runJob(args, ctx) {
  const engine = await loadEngine(async (n) => { if (!MODULES[n]) throw new Error('missing ' + n); return MODULES[n]; });
  const result = await runStudy(args.job, { engine, onProgress: (p) => ctx.progress(typeof p.overall === 'number' ? p.overall : 0, p), isCancelled: () => ctx.cancelled() });
  return { result, missing: engine.missing };
}
