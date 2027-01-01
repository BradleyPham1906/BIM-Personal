/* SPDX-License-Identifier: MIT */
/** worker.js — one picture, off the page's thread. Cancel is the page terminating this worker. */
import { renderPackage } from './guide.js';

self.onmessage = async ({ data }) => {
  try {
    const result = await renderPackage(data, { onProgress: (progress) => self.postMessage({ progress }) });
    self.postMessage({ result }, [result.rgba.buffer]);
  } catch (e) {
    self.postMessage({ error: String(e?.message || e), code: e?.code });
  }
};
