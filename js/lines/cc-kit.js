// What several Circle Line stations share. The line was built in five stages, and the stations of a stage are one family:
// stage 2 (Mountbatten to Tai Seng), stage 3 (Bartley to Marymount), stages 4 and 5 (Caldecott to Telok Blangah).
import { tools, takeWall, frameOf } from './kit.js';
import { back } from '../station/geo.js';
const PI = Math.PI;
export const cc = o => ({ CC: o });
// openings round both flights with a bridge at the lift between them; back: the lift opens towards -s
export const slot = (top, w, back) => back ? [[-top, -w, -4.1, w], [3.4, -w, top, w]] : [[-top, -w, -3.4, w], [4.1, -w, top, w]];
export const bare = (p, id) => { p.columns = p.columns.filter(c => c.level != id); return p; };
export const rnd = n => () => (n = (n*16807)%2147483647)/2147483647;
export const lifts = (plan, id) => plan.moves.filter(m => m.kind == 'lift' && m.lvl0 == id);
export const seats = (p, id, style) => { for (const f of p.stuff) if (f.kind == 'seats' && f.level == id) f.style = style; return p; };
export const wall = (p, name, id, w, o) => { takeWall(p, name, id, w, o); return p; };

export function kit(k, plan, c) {
  const T = tools(k, plan, c), { M, mat, lv, Z } = T; T.P = c.P;
  // over the platform doors of one side only (side: +1, -1 or 0 for both). prof: [z, y] from the door head up; an array or (H, h) => array
  T.over = (id, side, prof, mt, { len = 0, x = 0 } = {}) => T.doors(id, (L, H, h, p, tr) => { if (side && tr.side != side) return; const Q = typeof prof == 'function' ? prof(H, h) : prof, l = len || L, n = Math.ceil(l/12); for (let i = 0; i+1 < Q.length; i++) for (let j = 0; j < n; j++) { const a = x-l/2+l*j/n, b = x-l/2+l*(j+1)/n, [z0, y0] = Q[i], [z1, y1] = Q[i+1]; k.quad([a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1], mt); } });
  // a long picture over the doors, in pieces of seg metres. draw(g, W, H, i, n)
  T.frieze = (id, side, y, h, draw, { len = 60, seg = 10, ppm = 70, z = .42, name = 'frieze', glow } = {}) => T.doors(id, (L, H, top, p, tr) => { if (side && tr.side != side) return; const n = Math.round(Math.min(len, L-2)/seg); for (let i = 0; i < n; i++) k.sign(k.text.cell(`${plan.slug}-${name}${tr.side}-${i}`, seg, h, (g, W, HH) => draw(g, W, HH, i, n), { ppm }), (i-(n-1)/2)*seg, y, z, seg, h, glow ? { glow } : {}); });
  // slabs of darker or lighter stone in the floor along the platform doors: from t0 to t1 metres from the edge
  T.slabs = (id, mt, { step = 3.2, w = 1.4, t0 = .35, t1 = 2, at0 = 0, side = 0 } = {}) => T.doors(id, (L, H, h, p, tr) => { if (side && tr.side != side) return; for (let x = -L/2+1+at0; x+w < L/2-1; x += step) k.rect(x, t0, x+w, t1, .0024, mt); });
  T.margin = (id, mt, t0, t1) => T.doors(id, L => k.rect(-L/2, t0, L/2, t1, .0022, mt));
  // cladding on the lift shaft, floor of the platform to above the hall. draw(g, W, H, face) or a material
  T.shaft = (id, what, { top = 2.7, y0 = .12, faces = ['+z', '-z'], ppm = 95, gap = .06, back = '#2b2c2e', to } = {}) => lifts(plan, id).forEach((m, n) => { const l = lv(id); Z(l); const h = (to ?? m.rise+top)-y0, w = 2.4, r = 1.18+gap, F = { '+z': [0, r, 0], '-z': [0, -r, PI], '-x': [-r, 0, -PI/2] };
    k.at(m.from[0], l.y+y0, m.from[2], m.yaw, () => faces.forEach((f, i) => { const [x, z, a] = F[f]; k.at(x, 0, z, a, () => { if (typeof what != 'function') { k.box(0, 0, .02, w, h, .05, what); return; } k.box(0, 0, .01, w+.08, h, .05, mat(M.gloss, back)); k.sign(k.text.cell(`${plan.slug}-shaft${n}-${i}`, w, h, (g, W, H) => what(g, W, H, i), { ppm: Math.min(ppm, 1900/h) }), 0, h/2, .04, w, h); }); })); });
  // daylight or a lit field in the ceiling, with bars across
  T.sky = (id, a, { glow = 1.5, bars = 1.6, mt = mat(M.gloss, '#4b4e50'), color = '#e4eef2', rim = .18 } = {}) => { T.lining(id, [[a[0], a[1]], [a[2], a[1]], [a[2], a[3]], [a[0], a[3]]], mat(M.lampSoft, color, { glow }), .03); if (bars) T.beams(id, a, { step: bars, w: .07, d: .12, mt }); for (const t of [a[1], a[3]]) T.beam(id, [a[0], t], [a[2], t], rim, .22, mt); };
  T.lines = (id, a, o = {}) => T.beams(id, a, { w: .1, d: .022, mt: mat(M.lamp, null, { glow: 2.2 }), ...o }); // thin light lines
  // plates hung under a dark ceiling, each a little tilted
  T.plates = (id, a, { step = [3.6, 2.6], size = [3, 1.7], drop = .45, tilt = .16, mt } = {}) => { const R = T.room(id), n = Math.floor((a[2]-a[0])/step[0]), m = Math.max(1, Math.floor((a[3]-a[1])/step[1])), f = R.f, C = Math.cos(f.yaw), S = Math.sin(f.yaw); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = (a[0]+a[2])/2+(i-(n-1)/2)*step[0], t = (a[1]+a[3])/2+(j-(m-1)/2)*step[1]; if (![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([u, v]) => T.roofed(id, s+u*size[0]/2, t+v*size[1]/2))) continue; const q = (i+j)%2 ? 1 : -1; k.instance(`${plan.slug}-plate${size}${drop}${q}${tilt}`, f.s+C*s-S*t, R.top, f.t+S*s+C*t, f.yaw, g => { const e = tilt*size[1]/2*q, w = size[0]/2, d = size[1]/2; g.quad([-w, -drop-e, -d], [w, -drop-e, -d], [w, -drop+e, d], [-w, -drop+e, d], mt); g.quad([-w, -drop+e+.04, d], [w, -drop+e+.04, d], [w, -drop-e+.04, -d], [-w, -drop-e+.04, -d], mt); for (const v of [-1, 1]) g.quad([-w, -drop+v*e, v*d], [w, -drop+v*e, v*d], [w, -drop+v*e+.04, v*d], [-w, -drop+v*e+.04, v*d], mt, { two: true }); for (const u of [-.8, .8]) g.cyl(u*w, 0, -drop, 0, .012, .012, M.steel, { n: 5 }); }); } };
  // the wall behind machines, screens or maps of one kind. fn(width, height, thing)
  T.behind = (kind, fn, id) => plan.stuff.filter(q => q.kind == kind && (!id || q.level == id)).forEach((q, i) => { const l = lv(q.level); Z(l); k.at(q.s, l.y, q.t, q.yaw, () => fn(q.w || 2, l.h, q, i)); });
  T.redwall = (id, mt, w = 6.5) => T.behind('tickets', (_, h) => k.box(0, .1, -.012, w, h-.12, .03, mt, { skip: '-z' }), id);
  T.top = (id, mt, h = .55, gap = .12, o) => T.walls(id, (L, H) => k.box(L/2, H-gap-h, .014, L, h, .024, mt, { skip: '-z' }), { min: 1, ...o }); // a coloured band along the top of the walls
  T.clad = (id, mt, o = {}) => T.walls(id, (L, H, w) => { if (!o.test || o.test(w)) k.box(L/2, o.y0 ?? .12, .009, L, (o.y1 ?? H)-(o.y0 ?? .12), .014, mt, { skip: '-z' }); }, { min: .4, ...o });
  // where the doors are, along the edge as in T.doors
  const at = (p, tr) => c.P.doorOffsets(tr.line).map(x => x+(tr.side > 0 ? -1 : 1)*tr.stop).filter(x => Math.abs(x) < p.length/2-1).sort((a, b) => a-b), mids = (p, tr) => { const D = at(p, tr); return D.slice(1).map((d, i) => (d+D[i])/2); };
  // square piers on the wall of the doors, halfway between two doors
  T.piers = (id, w, d, mt, { every = 1, first = 0, z = .32, y1, foot, side = 0 } = {}) => T.doors(id, (L, H, h, p, tr) => { if (side && tr.side != side) return; mids(p, tr).forEach((x, i) => { if (i%every != first) return; k.instance(`${plan.slug}-pier${id}${w}${d}`, x, 0, z, 0, g => { g.box(0, 0, d/2, w, y1 ?? h, d, mt, { bevel: .02 }); if (foot) g.box(0, 0, d/2, w+.03, .18, d+.03, foot); }); k.solid(x, z+d/2, w, d, 0, 3); }); });
  // coloured stone along the edge between the black slabs of the doors
  T.between = (id, mt, { t0 = .3, t1 = 1.95, half = .76 } = {}) => T.doors(id, (L, H, h, p, tr) => { const D = [-L/2-half, ...at(p, tr), L/2+half]; for (let i = 0; i+1 < D.length; i++) if (D[i+1]-D[i] > 2*half+.1) k.rect(D[i]+half, t0, D[i+1]-half, t1, .002, mt); });
  T.gatefloor = (id, mt, d = 2.6) => { for (const g of plan.gates.filter(q => q.level == id)) { const f = frameOf(plan, lv(id)), [s, t] = back(f, [g.s, g.t]), a = g.yaw-f.yaw, al = Math.abs(Math.cos(a)) > .7, x = al ? d : g.w/2+.6, y = al ? g.w/2+.6 : d; T.inlay(id, [[s-x, t-y], [s+x, t-y], [s+x, t+y], [s-x, t+y]], mt); } };
  // pictures along the edge of an opening, seen from inside it. rects as in options.voids
  T.balcony = (id, rects, draw, { y0 = .1, y1 = 1.05, seg = 6, ppm = 80, name = 'balcony', sides = [-1, 1] } = {}) => T.in(id, () => rects.forEach(([a, t0, b, t1], v) => { for (const s of sides) { const n = Math.max(1, Math.round((b-a)/seg)), w = (b-a)/n; for (let i = 0; i < n; i++) k.sign(k.text.cell(`${plan.slug}-${name}${(i+v*n)%4}`, w, y1-y0, (g, W, H) => draw(g, W, H, (i+v*n)%4), { ppm }), a+(i+.5)*w, (y0+y1)/2, (s > 0 ? t1 : t0)-s*.05, w, y1-y0, { yaw: s > 0 ? PI : 0, two: y0 >= 0 }); } }));
  T.pic = (name, w, h, draw, y0 = .2, ppm = 100, z = .04) => { k.box(0, y0-.04, z-.008, w+.08, h+.08, .012, mat(M.gloss, '#3a3b3d'), { skip: '-z' }); k.sign(k.text.cell(`art-${plan.slug}-${name}`, w, h, draw, { ppm }), 0, y0+h/2, z+.004, w, h); };
  T.out = (e, x, z, fn) => k.at(e.top.s, e.top.y, e.top.t, e.top.yaw, () => k.at(x, 0, z, PI/2, fn)); // outside an exit: x metres out from the top of the stairs, z to the side
  T.dir = w => { const f = frameOf(plan, lv(w.lv)), a = back(f, w.a), b = back(f, [w.a[0]+w.n[0], w.a[1]+w.n[1]]); return [b[0]-a[0], b[1]-a[1]]; }; // which way a wall lies from the hall
  T.fan = (id, area, step = 9) => { const R = T.room(id); for (let s = area[0]; s <= area[2]; s += step) for (const t of [area[1], area[3]]) if (T.roofed(id, s, t)) T.in(id, () => k.at(s, R.h, t, 0, () => k.instance('cc-fan', 0, 0, 0, 0, g => { g.cyl(0, 0, -.7, 0, .03, .03, M.steel, { n: 8 }); g.cyl(0, 0, -.86, -.68, .13, .13, M.steel, { n: 12, cap: true, cap0: true }); for (let i = 0; i < 5; i++) { const a = i*2*PI/5; g.box(Math.cos(a)*.62, -.78, -Math.sin(a)*.62, 1, .02, .17, M.alu, { yaw: a }); } }))); };
  // cladding on both cheeks of a flight. mts: one material, or several for a patchwork. up: how far it stands above the slope, dn: below it
  T.flank = (w, mts, { up = .2, dn = 1.6, seed = 7, cell = 1.1 } = {}) => { const R = rnd(seed), l = lv(w.low); Z(l); mts = [].concat(mts); const run = Math.max(...w.items.map(i => i.run)), foot = w.s-w.dir*run, rise = w.rise, n = Math.ceil((run+1.6)/cell), m = 3, yl = x => Math.max(0, Math.min(rise, (x-1.3)/(run-2.5)*rise));
    k.push(w.f.s, w.y0, w.f.t, w.f.yaw); for (const sd of [-1, 1]) { const z = w.t+sd*(w.w/2+.03), G = []; for (let i = 0; i <= n; i++) { const x = Math.min(run+.3, i*cell), a = Math.max(0, yl(x)-dn), b = Math.min(rise+up, yl(x)+up); G.push(Array.from({ length: m+1 }, (_, j) => [foot+w.dir*Math.max(0, x+(i && i < n && mts.length > 1 ? (R()-.5)*cell*.7 : 0)), a+(b-a)*(j+(j && j < m && mts.length > 1 ? (R()-.5)*.8 : 0))/m])); }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [G[i][j], G[i+1][j], G[i+1][j+1], G[i][j+1]].map(v => [v[0], v[1], z]), f = sd*w.dir > 0 ? q : [q[1], q[0], q[3], q[2]]; k.quad(...f, mts[Math.floor(R()*mts.length)], { two: true }); } } k.pop(); };
  // mirror-steel drops on wires: list of [s, t, y of the tip, size] in the frame of the hall, y from the floor of that hall
  T.drops = (id, list, mt) => T.in(id, R => { for (const [s, t, y, z] of list) { const q = Math.round(z*4)/4; k.at(s, y, t, 0, () => k.instance(`cc-drop${q}`, 0, 0, 0, 0, g => { const P = [[0, 0], [.07, .015], [.14, .055], [.19, .12], [.21, .2], [.2, .3], [.165, .43], [.11, .62], [.06, .85], [.025, 1.15], [.008, 1.5]]; for (let i = 0; i+1 < P.length; i++) g.cyl(0, 0, P[i][1]*q, P[i+1][1]*q, P[i][0]*q, P[i+1][0]*q, mt, { n: 16 }); })); k.cyl(s, t, y+1.45*q, R.h, .008, .008, M.steel, { n: 4 }); } });
  return T; }
