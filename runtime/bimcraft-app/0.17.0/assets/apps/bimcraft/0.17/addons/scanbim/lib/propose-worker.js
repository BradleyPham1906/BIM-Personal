/* SPDX-License-Identifier: Apache-2.0 */
/** propose-worker.js — proposeStorey off the page's thread (MW.1488): the page keeps turning and Stop ends it at once (the worker is terminated). */
import { proposeStorey } from './engine.js';

self.onmessage = (e) => {
  try { self.postMessage({ S: proposeStorey(e.data.P, e.data.level, e.data.opts) }); }
  catch (err) { self.postMessage({ error: String((err && err.message) || err), key: err && err.key }); }
};
