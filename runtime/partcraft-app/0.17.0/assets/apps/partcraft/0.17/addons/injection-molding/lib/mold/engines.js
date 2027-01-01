/* SPDX-License-Identifier: Apache-2.0 */
/* engines.js - every engine module as a static import, for job.js. A job runs in a module worker, where only statically imported files are linked
   (a relative dynamic import cannot be resolved from a package's blob: URLs). The page itself loads modules one by one through api.url (host-partcraft.js). */
import * as schema from './schema.js';
import * as materials from './materials.js';
import * as geometry from './geometry.js';
import * as fill from './fill.js';
import * as runner from './runner.js';
import * as gating from './gating.js';
import * as cooling from './cooling.js';
import * as thermal from './thermal.js';
import * as warp from './warp.js';
import * as sink from './sink.js';
import * as cycle from './cycle.js';
import * as cost from './cost.js';
import * as crystal from './crystal.js';
import * as fiber from './fiber.js';
import * as birefringence from './birefringence.js';
import * as cure from './cure.js';
import * as processes from './processes.js';
import * as degrade from './degrade.js';
import * as doe from './doe.js';
export const MODULES = { schema, materials, geometry, fill, runner, gating, cooling, thermal, warp, sink, cycle, cost, crystal, fiber, birefringence, cure, processes, doe, degrade };
