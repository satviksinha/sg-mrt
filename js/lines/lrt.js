// The three LRT systems: Bukit Panjang (lrt-bp.js), Sengkang (lrt-sk.js) and Punggol (lrt-pg.js).
import * as bp from './lrt-bp.js';
import * as sk from './lrt-sk.js';
import * as pg from './lrt-pg.js';
export const options = { ...bp.options, ...sk.options, ...pg.options };
export const overrides = { ...bp.overrides, ...sk.overrides, ...pg.overrides };
export const extras = { ...bp.extras, ...sk.extras, ...pg.extras };
