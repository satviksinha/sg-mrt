// The Circle Line, all 33 stations.
import * as a from './cc-a.js';
import * as b from './cc-b.js';
import * as c from './cc-c.js';
import * as d from './cc-d.js';
const all = [a, b, c, d], join = k => Object.assign({}, ...all.map(q => q[k]));
export const options = join('options'), overrides = join('overrides'), extras = join('extras');
