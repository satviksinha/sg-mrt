// The outside of a hall that stands on the street above an underground platform (Bishan, Stadium): walls with their doorways, and a roof.
import { M, mat } from '../core/kit.js';
import { shellOpenings } from './parts.js'; import { stoneHouse } from './stone-house.js';
const D = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1]), mix = (a, b, f) => [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f];
const LOOKS = {
  hip: { wall: mat(M.tile, '#cfc4ae', { size: [.6, .6] }), roof: mat(M.seam, '#a9b4bc'), edge: mat(M.panel, '#e9e9e6'), under: mat(M.slats, '#d6d4cb') },
  horn: { wall: mat(M.seam, '#5d6064', { size: [.3, 40] }), roof: mat(M.panel, '#74777a', { size: [2.4, 2.4] }), edge: mat(M.panel, '#c3c5c4'), under: mat(M.panel, '#54575a', { size: [1.2, 9] }) } };

export const streetHalls = plan => plan.levels.filter(l => l.kind == 'concourse' && !l.annex && l.ring && l.y > -.6 && !plan.bodies.find(b => b.id == l.body)?.up && !plan.bodies.some(b => b.up));

export function pavilion(k, plan) {
  for (const l of streetHalls(plan)) { if (l.look == 'stone') { stoneHouse(k, plan, l); continue; }
    const horn = plan.slug == 'stadium', C = LOOKS[horn ? 'horn' : 'hip'], X = l.ring.map(p => p[0]), Z = l.ring.map(p => p[1]), a0 = Math.min(...X), a1 = Math.max(...X), b0 = Math.min(...Z), b1 = Math.max(...Z), top = l.y+l.h+.35, h = Math.max(...X.map(Math.abs));
    const over = horn ? s => top+.4+5.2*Math.max(0, (Math.abs(s)-h*.35)/(h*.65))**1.5 : () => top; // the horn opens towards both ends
    const doors = shellOpenings(plan).filter(o => o.level == l.id);
    for (const g of plan.groups) for (const w of g.walls) { if (w.lv != l.id || w.to || w.len < .1) continue; const { a, b, n } = w, o = .3, A = [a[0]+n[0]*o, a[1]+n[1]*o], B = [b[0]+n[0]*o, b[1]+n[1]*o], L = D(a, b);
      if (!l.ring.some((p, i) => { const q = l.ring[(i+1)%l.ring.length], c = mix(a, b, .5), d = D(p, q) || 1; return Math.abs((c[0]-p[0])*(q[1]-p[1])-(c[1]-p[1])*(q[0]-p[0]))/d < .1; })) continue; // only the outline
      const cut = doors.filter(q => Math.abs((q.s-a[0])*n[0]+(q.t-a[1])*n[1]) < .4).map(q => { const u = ((q.s-a[0])*(b[0]-a[0])+(q.t-a[1])*(b[1]-a[1]))/L; return [Math.max(0, u-q.w/2), Math.min(L, u+q.w/2), l.y+q.h]; }).filter(q => q[1] > q[0]).sort((p, q) => p[0]-q[0]);
      const face = (u, v, y) => { const N = Math.max(1, Math.ceil((v-u)/6)); for (let i = 0; i < N; i++) { const p = mix(A, B, (u+(v-u)*i/N)/L), q = mix(A, B, (u+(v-u)*(i+1)/N)/L); k.quad([q[0], y, q[1]], [p[0], y, p[1]], [p[0], over(p[0]), p[1]], [q[0], over(q[0]), q[1]], C.wall); } };
      let x = 0; for (const [u, v, y] of cut) { if (u > x) face(x, u, -.1); face(u, v, y); for (const e of [u, v]) { const p = mix(a, b, e/L), q = mix(A, B, e/L); k.quad([p[0], l.y, p[1]], [q[0], l.y, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], C.edge, { two: true }); } x = v; } if (x < L) face(x, L, -.1); }
    if (horn) { const N = 16, z0 = b0-.5, z1 = b1+.5, at = i => a0-.5+(a1-a0+1)*i/N; // one long roof, higher at the mouths, its edge a pale line
      for (let i = 0; i < N; i++) { const p = at(i), q = at(i+1), y = over(p), v = over(q); k.quad([p, y+.35, z1], [q, v+.35, z1], [q, v+.35, z0], [p, y+.35, z0], C.roof); for (const [z, f] of [[z0, -1], [z1, 1]]) { const c = f > 0 ? [p, q, y, v] : [q, p, v, y]; k.quad([c[0], c[2], z], [c[1], c[3], z], [c[1], c[3]+.35, z], [c[0], c[2]+.35, z], C.edge); } }
      for (const [x, f] of [[at(0), -1], [at(N), 1]]) k.quad([x, over(x), f > 0 ? z1 : z0], [x, over(x), f > 0 ? z0 : z1], [x, over(x)+.35, f > 0 ? z0 : z1], [x, over(x)+.35, f > 0 ? z1 : z0], C.edge); }
    else { const e = 3.2, x0 = a0-e, x1 = a1+e, z0 = b0-e, z1 = b1+e, zc = (z0+z1)/2, half = (z1-z0)/2, rise = half*.24, y = top+.4, f = .72, rx0 = x0+half*f, rx1 = x1-half*f, rz = half*(1-f), Y = y+rise; // low hipped roof, a raised strip of louvres where the top is open
      const R = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], T = [[rx0, Y, zc-rz], [rx1, Y, zc-rz], [rx1, Y, zc+rz], [rx0, Y, zc+rz]];
      for (let i = 0; i < 4; i++) { const j = (i+1)%4; k.quad(R[j], R[i], T[i], T[j], C.roof); k.quad([R[j][0], y-.4, R[j][2]], [R[i][0], y-.4, R[i][2]], R[i], R[j], C.edge); k.beam(R[i], T[i], .22, .1, C.edge); }
      k.quad([rx0-.6, Y+1.1, zc+rz+.6], [rx1+.6, Y+1.1, zc+rz+.6], [rx1+.6, Y+1.1, zc-rz-.6], [rx0-.6, Y+1.1, zc-rz-.6], C.roof); k.box((rx0+rx1)/2, Y-.1, zc, rx1-rx0-.4, 1.2, rz*2-.4, mat(M.slats, '#7f888d'));
      const soff = (p, q) => k.quad([p[0], y-.4, p[1]], [q[0], y-.4, p[1]], [q[0], y-.4, q[1]], [p[0], y-.4, q[1]], C.under); soff([x0, z0], [x1, b0]); soff([x0, b1], [x1, z1]); soff([x0, b0], [a0, b1]); soff([a1, b0], [x1, b1]); }
  } }
