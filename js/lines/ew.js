// East West Line and the Changi Airport branch. The work is in two files: stations above the ground and stations below it.
import * as up from './ew-up.js';
import * as down from './ew-down.js';
export const options = { ...up.options, ...down.options }, overrides = { ...up.overrides, ...down.overrides }, extras = { ...up.extras, ...down.extras };
