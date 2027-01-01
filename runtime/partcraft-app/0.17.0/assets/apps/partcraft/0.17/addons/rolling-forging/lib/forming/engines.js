/* SPDX-License-Identifier: Apache-2.0 */
/* engines.js - every engine module as a static import, for job.js. A job runs in a module worker, where only statically imported files are linked
   (a relative dynamic import cannot be resolved from a package's blob: URLs). The page itself loads modules one by one through api.url (host-partcraft.js). */
import * as schema from './schema.js';
import * as setup from './setup.js';
import * as materials from './materials.js';
import * as thermal from './thermal.js';
import * as geometry from './geometry.js';
import * as stock from './stock.js';
import * as rolling from './rolling.js';
import * as reducer from './reducer.js';
import * as forging from './forging.js';
import * as fem2d from './fem2d.js';
import * as plan from './plan.js';
import * as program from './program.js';
import * as post from './post.js';
import * as traveler from './traveler.js';
import * as animate from './animate.js';
import * as cost from './cost.js';
import * as exporter from './export.js';
export const MODULES = { schema, setup, materials, thermal, geometry, stock, rolling, reducer, forging, fem2d, plan, program, post, traveler, animate, cost, export: exporter };
