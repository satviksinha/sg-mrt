// A way out that stays level (Kent Ridge A): the passage ends in an open, roofed forecourt a floor below the pavement. From there covered slopes,
// steps and an underpass lead on. Drawn by js/parts/court.js. From OpenStreetMap ways, the notes of someone who walks there, and the photos in ref/audit.
//   K.kind 'court', K.route: page metres, from inside the hall to the mouth of the passage (last point)
//   K.court: { at: [x, z], deg: the way its long side runs, floor: [[a0, c0, a1, c1]..] in metres along and across it (c to the right), ground: height of the pavement,
//     walls: [[a0, c0, a1, c1]..], roof: [a0, c0, a1, c1], posts: [[a, c]..], boards: [[a, c, degrees, rows]..], ways: [..] }
//   a way: { kind: 'slope' | 'tunnel' | 'steps', pts: [[x, z, height, height of the ground]..], w, sign } with heights above sea level; without one the floor of the hall
import { unplace } from '../core/math.js';
import { wrap } from './base.js';
import { strip, rect, xf, corridor } from './geo.js';
const SLAB = .5, D = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1]), rot = a => [Math.cos(a), Math.sin(a)], add = (a, h, k) => [a[0]+h[0]*k, a[1]+h[1]*k];

export const courtWays = {
  courtOut(b, e, K) {
    const C = K.court, P = K.route.map(([x, z]) => unplace(this.frame, x, z)), p = P.at(-1), q = P.at(-2), a = Math.atan2(p[1]-q[1], p[0]-q[0]), h = rot(a), w = K.width || 5.6, y = b.yc, g0 = this.st.ground, id = 'exit-'+e.id, room = 'room-'+e.id;
    const lv = this.addPass(b, id, P, w, y, false, 3); lv.joins = [K.join || b.id]; lv.into = true;
    const F = { s: 0, t: 0, yaw: wrap(C.deg*Math.PI/180-this.frame.yaw) }; [F.s, F.t] = unplace(this.frame, ...C.at); const deep = C.mouth || 3.4, rings = [strip(p, add(p, h, deep), w), ...C.floor.map(r => xf(F, rect(...r)))], H = 5;
    this.levels.push({ id: room, zone: 'out', kind: 'mall', court: true, y, h: H, body: b.id, pieces: rings.map(ring => ({ ring, paid: false, h: H })), holes: [], over: [], paid: [], joins: [id] });
    for (const ring of rings) { this.busy.push({ ring, y0: y-SLAB, y1: y+H, kind: 'room', id: room }); this.cuts.push({ ring, exit: e.id, y: e.y, court: true }); }
    const ways = C.ways.map(W => { const pts = W.pts.map(([x, z, v, g]) => { const [s, t] = unplace(this.frame, x, z); return [s, t, v == null ? y : v-g0, (g ?? C.ground)-g0]; }), V = { ...W, pts }; corridor(pts, W.w+.5).forEach((ring, i) => { const lo = Math.min(pts[i][2], pts[Math.min(i+1, pts.length-1)][2]), tun = W.kind == 'tunnel'; this.busy.push({ ring, y0: lo-SLAB, y1: tun ? y+3.2 : y+H, kind: 'pass', id: `${id}-way` }); }); if (W.kind != 'tunnel') for (let i = 0; i+1 < pts.length; i++) this.cuts.push({ ring: strip(pts[i], pts[i+1], W.w+.36), exit: e.id, y: e.y, court: true }); return V; });
    this.malls.push({ exit: e.id, code: e.code, level: room, s: p[0], t: p[1], y, yaw: a, w, d: deep, h: H, open: w, kind: 'court', name: K.name || '', court: { ...C, F, ways, g: C.ground-g0, mouth: { p, a, w, deep } } });
    this.exits.push({ id: e.id, code: e.code, level: b.id, zone: id, path: P, width: w, rise: 0, move: null, top: { s: p[0], t: p[1], y, yaw: a }, off: D(p, [e.s, e.t]), style: 'door', kind: 'court', shut: false, room, body: (b.body || b).id }); return true; },
  // a way out in two climbs: from the hall along pts to a first flight, whose head is at `top` on height y, and a floor there that other ways start from
  riseTo(b, e, R) {
    const id = 'up-'+e.id, top = id+'-hall', y1 = R.y-this.st.ground, P = R.pts.map(([x, z]) => unplace(this.frame, x, z)), T = unplace(this.frame, ...R.top), a = Math.atan2(T[1]-P.at(-1)[1], T[0]-P.at(-1)[0]), set = R.set || ['E', 'S', 'E'], w = R.w || 5.6, s = this.shafts(b, T, y1, b.yc, set, { yaw: a, turn: wrap(a-b.f.yaw), lat: [0], lon: [0] })[0]; if (!s) return null;
    const foot = Math.max(0, s.run-Math.min(...s.k.items.map(i => i.run))), lv = this.addPass(b, id, [...P, s.Lc], w, b.yc, false, 3, [strip(add(s.Lc, s.h, -(s.w/2)), add(s.B, s.h, foot+.4), s.w)]); lv.joins = [R.from || b.id]; lv.rise = top; const A = add(s.T, s.h, -.02), B = add(s.T, s.h, R.land || 5), ring = strip(A, B, w);
    this.levels.push({ id: top, zone: top, kind: 'passage', y: y1, h: 3, body: b.id, pieces: [{ ring, paid: false, h: 3 }], holes: [], over: [], paid: [], joins: [id], junction: true }); this.flight(s, id, top, false); this.busy.push({ ring, y0: y1-SLAB, y1: y1+3.7, kind: 'pass', id: top });
    const m = [(A[0]+B[0])/2, (A[1]+B[1])/2], u = { id: top, f: { s: m[0], t: m[1], yaw: wrap(s.a) }, yc: y1, hall: [-2, -2, 2, 2], un: [{ r: [-4, -4, 4, 4], free: ['+s', '+t', '-t'] }], pass: [], up: false, body: b, upp: null, ex: b.ex }; (this.rises ||= {})[e.id] = u; return u; } };
