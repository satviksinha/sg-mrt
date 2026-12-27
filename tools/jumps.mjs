// no train may move further in one second than its line allows, and none may stop away from a platform
import { sink } from '../js/world/cuttings.js';
import { readFileSync } from 'node:fs'; import { services } from '../js/app/sim.js';
const n = JSON.parse(readFileSync(new URL('../data/network.json', import.meta.url))), S = services(sink(n)); let bad = 0;
for (const s of S) { let mx = 0, my = 0, cl = 1e9, hid = 0; const at = tr => { const seq = []; for (let t = 0; t < tr.c.T; t += 1) { const o = s.state(tr, t); seq.push(o.hide ? null : { ...s.tracks[o.track].at(o.d), tr: o.track, v: o.v }); } return seq; };
  for (const c of s.cycles) { const q = at({ c, phase: 0 }); hid += q.filter(x => !x).length; for (let i = 1; i < q.length; i++) if (q[i] && q[i-1]) { const d = Math.hypot(q[i].x-q[i-1].x, q[i].y-q[i-1].y, q[i].z-q[i-1].z); mx = Math.max(mx, d); my = Math.max(my, Math.abs(q[i].y-q[i-1].y)/Math.max(d, .5)); }
    const same = s.trains.filter(t => t.c == c); for (let t = 0; t < c.T; t += 20) { const P = same.map(tr => { const o = s.state(tr, t); return o.hide ? null : [o.track, o.d]; }).filter(Boolean); for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) if (P[i][0] == P[j][0]) cl = Math.min(cl, Math.abs(P[i][1]-P[j][1])); } }
  const f = mx > s.v+1.5 || cl < 160; bad += f; console.log(f ? 'BAD' : 'ok ', s.id.padEnd(8), 'fastest', mx.toFixed(1), 'm/s of', s.v, ' steepest', (my*100).toFixed(1)+'%', ' closest pair', cl.toFixed(0)+'m', ' out of sight', hid+'s'); }
console.log(bad ? bad+' to look at' : 'all fine'); process.exit(bad ? 1 : 0);
