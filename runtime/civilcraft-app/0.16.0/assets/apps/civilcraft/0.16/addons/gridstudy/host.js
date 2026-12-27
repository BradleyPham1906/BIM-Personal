/* SPDX-License-Identifier: Apache-2.0 */
/**
 * host.js — the Grid study add-on's adapter for World BIM Platform (copied from tools/gridstudy/src/gridstudy/hosts/civilcraft.js by tools/gridstudy/sync.mjs). 0.12 EC.11.
 * Thin on purpose: the whole study runs in the panel and its files are saved from there. Nothing is drawn into the World BIM Platform project (a
 * single-line drawing is not a site object); World BIM Platform is the app that draws it. Read-only: it never writes into the project.
 */
export function makeHost(api) {
  return { id: 'civilcraft', notes: [api.t('gridstudy.civil.note')], actions: [] };
}
