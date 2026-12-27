// A bench for the people: ?view=line (everyone standing), walk (one person through a stride), pose (every pose), many (a crowd)
import { M, mat } from '../core/kit.js';
import { Crowd, KEYS, KINDS, POSES, dress } from './people.js';
import { rng } from '../core/math.js';
export const inside = true, view = [0, 1.6, 4.2, 0, -.12, 45];
export async function build(k, Q, S) {
  const V = Q.get('view') || 'line', lod = Q.has('lod') ? +Q.get('lod') : null, only = Q.get('kind'); k.zone('hall', { y: 0, h: 3.4, warm: '#fffaf0', floor: '#8a857c' }); k.rect(-24, -8, 24, 8, 0, M.granite); k.rect(-24, -8, 24, 8, 3.4, M.ceiling, { down: true }); k.wall(-24, -8, 24, -8, 0, 3.4, mat(M.enamel, '#d8dfe0')); k.wall(24, 8, -24, 8, 0, 3.4, mat(M.enamel, '#cfd2cc')); k.wall(24, -8, 24, 8, 0, 3.4, M.tile); k.wall(-24, 8, -24, -8, 0, 3.4, M.tile); for (let x = -20; x <= 20; x += 5) for (const z of [-4, 0, 4]) k.light(x, 3.39, z, 4, .3);
  const C = new Crowd(300); C.sync = !Q.has('worker'); const R = rng(+Q.get('seed') || 5), people = [], LIT = { inside: true, warm: [1, .985, .94], level: 1, L: 1, floor: [.25, .23, .2], y: 0 }; S.world.add(C.root); const put = (key, x, z, yaw, o = {}) => { const p = C.add(key, dress(key, R, o.look)); Object.assign(p, { x, z, yaw, pose: 'stand' }, o); C.light(p, LIT); people.push(p); return p; };
  const F = Math.PI/2; if (V == 'line') KEYS.forEach((key, i) => { if (!only || only == key) put(key, only ? 0 : (i%6-2.5)*.95, i < 6 || only ? 0 : -1.6, F-(+Q.get('turn') || 0)); });
  if (V == 'walk') { const n = 8; for (let i = 0; i < n; i++) { const p = put(only || 'officeMan', (i-3.5)*1.0, 0, +(Q.get('yaw') ?? 0), { look: { tall: 1.72 } }); Object.assign(p, { hold: i/n, wa: 1, stride: 1.25, speed: 0 }); if (Q.get('stair')) { const c = +Q.get('stair'); Object.assign(p, { slope: 1, climb: c, riser: .155, along: 10+i/n*.6 }); } } }
  if (V == 'pose') Object.keys(POSES).forEach((q, i) => { const n = 7; put(only || KEYS[i%KEYS.length], (i%n-3)*1.05, -(i/n|0)*1.7, F-(+Q.get('turn') || 0), { pose: q }); });
  if (V == 'many') for (let i = 0; i < 250; i++) put(KEYS[R()*12|0], (R()-.5)*40, (R()-.5)*14, R()*6.28, { pose: 'phone' });
  let T = 0; k.tick((dt, t, ctx) => { const t0 = performance.now(); for (const p of people) { if (p.hold != null) { p.ph = p.hold; p.speed = .0; p.wa = 1; const s = p.stride; C.solve(p, 1e-5); p.stride = s; } else C.solve(p, dt); } const c = S.cam, d = c.getWorldDirection(c.position.clone()); C.draw(c.position, d, { lod, n0: 60, n1: 200, make: 99, tris: 9e6, all: true }); T = T*.95+(performance.now()-t0)*.05; window.stat = { ...C.stat, ms: T }; });
  window.crowd = C; return C; }
