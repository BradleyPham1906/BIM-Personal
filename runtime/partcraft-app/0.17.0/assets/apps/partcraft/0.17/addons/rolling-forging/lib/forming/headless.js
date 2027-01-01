#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/* headless.js - run forming jobs without a page:  node headless.js job.json [--out dir]   (job.json: one job or a list; see script.js) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runHeadless } from './script.js';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), file = args.find((a) => !a.startsWith('--')), oi = args.indexOf('--out'), out = oi >= 0 ? args[oi + 1] : null;
if (!file) { console.error('usage: node headless.js job.json [--out dir]'); process.exit(2); }
const words = JSON.parse(fs.readFileSync(path.join(HERE, '../../lang/en.json'), 'utf8'));
const t = (k, v = {}) => (words[k] === undefined ? k : words[k].replace(/\{(\w+)\}/g, (_, n) => (v[n] === undefined ? '{' + n + '}' : v[n])));
const jobs = JSON.parse(fs.readFileSync(file, 'utf8'));
const r = await runHeadless(jobs, { t, importer: (n) => import(pathToFileURL(path.join(HERE, n + '.js')).href), write: async (n, d) => { if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, n), d); } } });
console.log(JSON.stringify({ answers: r.answers, files: Object.keys(r.files), missing: r.missing }, null, 1));
process.exit(r.answers.every((a) => a.ok) ? 0 : 1);
