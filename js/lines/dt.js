// The Downtown Line, all 37 stations.
import * as a from './dt-a.js';
import * as b from './dt-b.js';
import * as c from './dt-c.js';
import * as d from './dt-d.js';
const all = [a, b, c, d], join = k => Object.assign({}, ...all.map(q => q[k]));
export const options = join('options'), overrides = join('overrides'), extras = join('extras');
