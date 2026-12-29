// A closed foot bridge: white panels, a band of windows, slanted glass louvres above them, a handrail on each side, a flat roof.
// Photo ref/sam-kee/lrt-exit.jpg. exitCovers() in exits.js calls it for every bridge level with closed: true.
import { M, mat } from '../core/kit.js';
import { lit } from './street.js';
import { inside } from '../station/geo.js';
const same = (a, b) => a.length == b.length && a.every((p, i) => Math.hypot(p[0]-b[i][0], p[1]-b[i][1]) < .01);
const D = (a, b) => Math.hypot(b[0]-a[0], b[1]-a[1]);
export function tube(k, plan, l, far) {
  const w = l.width || 4.4, H = 2.85, P = l.path.map(p => p.slice()), up = plan.levels.find(q => q.id == l.joins?.[0]); // the part that lies on the floor it leaves is drawn by that floor
  if (up) { const d = D(P[0], P[1]), u = [(P[1][0]-P[0][0])/d, (P[1][1]-P[0][1])/d]; let x = 0; while (x < d-.3 && up.pieces.some(p => inside(p.ring, P[0][0]+u[0]*x, P[0][1]+u[1]*x))) x += .05; P[0] = [P[0][0]+u[0]*x, P[0][1]+u[1]*x]; }
  if (l.gates) { const n = P.length, d = D(P[n-2], P[n-1]); P[n-1] = [P[n-1][0]+(P[n-1][0]-P[n-2][0])/d*.5, P[n-1][1]+(P[n-1][1]-P[n-2][1])/d*.5]; } // its path ends half a metre before its edge
  const white = mat(M.panel, '#e4e6e4', { size: [2.4, 1], rough: .6 }), frame = mat(M.gloss, '#eceeec', { rough: .45 }), roof = mat(M.alu, '#b9bfc0'), under = mat(M.concretePlain, '#c9c8c2'), soffit = lit(mat(M.panel, '#e9eae7', { size: [.3, 4] }), .3), steel = mat(M.steel, '#a9aeb0');
  const wall = (x0, x1, z, s) => { const c = (x0+x1)/2, l0 = x1-x0; k.box(c, -.1, z, l0, 1.02, .12, white); k.box(c, 2.66, z, l0, .24, .12, frame); if (far) { k.box(c, .92, z, l0, 1.74, .05, mat(M.gloss, '#9fb4b8')); return; }
        const n = Math.max(1, Math.round(l0/1.3)); for (let j = 0; j <= n; j++) k.box(x0+l0*j/n, .92, z, .1, 1.76, .14, frame); k.box(c, 1.86, z, l0, .08, .14, frame); k.box(c, .9, z, l0, .06, .16, frame);
        k.glass([x0, .95, z], [x1, .95, z], [x1, 1.86, z], [x0, 1.86, z], { color: '#cfdedf', alpha: .25 });
        for (let j = 0; j < 3; j++) { const y = 1.98+j*.24, q = [[x0, y, z+s*.02], [x1, y, z+s*.02], [x1, y+.17, z+s*.16], [x0, y+.17, z+s*.16]]; k.glass(...q, { color: '#c3d2d3', alpha: .45 }); k.beam(q[0], q[1], .03, .03, frame); }
        for (const h of [.68, .92]) k.beam([x0+.3, h, (z-s*.14)], [x1-.3, h, (z-s*.14)], .045, .045, steel); };
  if (l.room) { // a hall: walls along its edge, open where the walk from the gates and the bridges to the exits come in
    const R = l.room, on = plan.levels.filter(q => q != l && Math.abs(q.y-l.y) < .3 && (q.joins?.includes(l.id) || l.joins?.includes(q.id)) || q == l), X = R.map(p => p[0]), Z = R.map(p => p[1]), C = [(Math.min(...X)+Math.max(...X))/2, (Math.min(...Z)+Math.max(...Z))/2];
    k.poly(R, null, l.y+H+.12, roof); k.poly(R, null, l.y-.55, under, { down: true });
    R.forEach((p, i) => { const q = R[(i+1)%4], L = D(p, q), u = [(q[0]-p[0])/L, (q[1]-p[1])/L], m = [(p[0]+q[0])/2, (p[1]+q[1])/2], out = (m[0]-C[0])*-u[1]+(m[1]-C[1])*u[0] > 0 ? 1 : -1, open = x => on.some(o => o.pieces.some(r => r.ring != R && !same(r.ring, R) && [-.12, .12].some(d => inside(r.ring, p[0]+u[0]*x-u[1]*d, p[1]+u[1]*x+u[0]*d)))), cut = []; let x0 = 0, was = open(.02); for (let x = .05; x <= L+.001; x += .05) { const now = open(Math.min(x, L-.02)); if (now != was) { if (!was) cut.push([x0, x-.05]); x0 = x-.05; was = now; } } if (!was) cut.push([x0, L]);
      k.at(p[0], l.y, p[1], Math.atan2(u[1], u[0]), () => { k.box(L/2, H-.04, out*.1, L+.4, .26, .3, frame); for (const [a, b] of cut) if (b-a > .15) wall(a, b, out*.06, out); }); });
    return; }
  for (let i = 0; i+1 < P.length; i++) { const a = P[i], b = P[i+1], L = D(a, b), hw = w/2+.08; if (L < .2) continue; const e0 = i ? hw : 0, e1 = i+2 < P.length ? hw : 0;
    k.at(a[0], l.y, a[1], Math.atan2(b[1]-a[1], b[0]-a[0]), () => { const x0 = -e0, x1 = L+e1, c = (x0+x1)/2, l0 = x1-x0;
      k.box(c, H+.02, 0, l0, .2, w+.7, roof); if (!far) k.box(c, H-.04, 0, l0, .05, hw*2, soffit); k.box(c, -.55, 0, l0, .5, w+.3, under);
      for (const s of [-1, 1]) wall(x0, x1, s*(hw+.06), s);
      if (!far) for (let x = 1.6; x < L; x += 3.2) for (const s of [-1, 1]) k.cyl(x, s*w*.27, H-.05, H-.01, .11, .11, lit(M.lampSoft, 1.6), { n: 14 }); }); }
}
