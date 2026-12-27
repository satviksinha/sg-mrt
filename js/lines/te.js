// The Thomson-East Coast Line, all 29 stations, in four parts from north to south-east.
import * as a from './te-a.js';
import * as b from './te-b.js';
import * as c from './te-c.js';
import * as d from './te-d.js';
const all = [a, b, c, d], join = k => Object.assign({}, ...all.map(q => q[k]));
export const options = join('options'), overrides = join('overrides'), extras = join('extras');
// walls with slats, ribs or folds: how deep, and on which side
import { proud } from './te-kit.js';
const DEEP = { 'upper-thomson': [1, .14], 'great-world': [1, .3], havelock: [-1, .12], 'shenton-way': [1, .2], 'gardens-by-the-bay': [1, .28], 'marine-parade': [-1, .1], 'marine-terrace': [1, .16], bayshore: [1, .14], 'bedok-south': [1, .1] };
for (const [s, [side, d]] of Object.entries(DEEP)) { const o = overrides[s]; overrides[s] = (p, ...a) => proud(o ? o(p, ...a) || p : p, side, d); }
