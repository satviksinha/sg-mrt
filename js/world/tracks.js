// The running line between stations: viaducts, beds on the ground, ramps, tunnels. Built in stretches of about 190 m as you come
// near and dropped behind you. Beyond that a plain strip with its piers, for all elevated line on the island at once.
import * as THREE from '../../lib/three.module.min.js';
import { planTracks, bedWidth, deckWidth, DECK, MODE, at, markOpen, OPEN } from './trackplan.js';
import { planPiers, beamOf, BEAM } from './piers.js';
import { Strip, rgb } from './strip.js';
import { gauges, trim } from './gauge.js';
import { trackMaterial, farMaterial, TU, TY } from './trackmat.js';
import { shared } from './shared.js';
import { hash } from '../core/math.js';
let room = () => []; // what must stay free for the trains of other tracks, see gauge.js
const Y = TY, CONC = '#a5a299', CONCD = '#8b8880', NEW = '#c2bfb6', BAL = '#69635d', COVER = '#d9d2bd', GALV = '#a9adae', clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const NEAR = 900, FINE = 230, TUN = 620;

export async function makeTracks(stage, network, { ground }) {
  const P = planTracks(network, ground), marked = markOpen(network, P), piers = planPiers(P, ground, shared.onRoad), mat = trackMaterial(), fmat = farMaterial(), group = new THREE.Group(); group.matrixAutoUpdate = false; stage.world.add(group); shared.trackHoles = P.holes; shared.plan = P; shared.piers = piers; shared.onTracks?.(P, piers);
  room = gauges(P); for (const c of P.chunks) c.piers = []; for (const p of piers) { let b = null; for (const c of P.chunks) if (c.T == p.T && c.m == MODE.deck && p.d >= c.T.d[c.a]-.01 && p.d <= c.T.d[c.b]+.01) { b = c; break; } if (b) b.piers.push(p); }
  // ---- the far version
  const flags = new Uint8Array(64*64), ft = new THREE.DataTexture(flags, 64, 64, THREE.RedFormat); ft.needsUpdate = true; TU.uFlagTex.value = ft; const far = new THREE.Group(); far.matrixAutoUpdate = false; group.add(far); buildFar(P, far, fmat, ground);
  const open = P.chunks.filter(c => !c.tun), tun = P.chunks.filter(c => c.tun); let queue = [], tick = 0;
  const drop = (c, k) => { const m = c[k]; if (m) { group.remove(m); m.geometry.dispose(); } c[k] = undefined; if (k == 'base' && !c.tun) { flags[c.id] = 0; ft.needsUpdate = true; } };
  const make = (c, k) => { const m = k == 'base' ? (c.tun ? tunnel(c, mat, ground) : openRun(c, mat, ground)) : (c.tun ? tunnelFine(c, mat) : openFine(c, mat, ground)); c[k] = m || null; if (m) { group.add(m); m.updateMatrixWorld(true); } if (k == 'base' && !c.tun) { flags[c.id] = 255; ft.needsUpdate = true; } };
  const api = { OPEN, marked, plan: P, piers, make, /* for tools/clearance.mjs */ stats: { built: 0, ms: 0, worst: 0 },
    update(eye, dt, deep) {
      group.visible = eye.alt < 9000 || eye.under; far.visible = !deep; TU.uHead.value = eye.under ? .55 : 0;
      const fast = tick++%6 == 0; if (fast) { queue.length = 0; const reach = eye.alt < 1500; const go = (c, R, F, show) => { const d = Math.max(0, Math.hypot(c.x-eye.x, c.z-eye.z, (c.y-eye.y)*(c.tun ? 3 : 1))-c.r); const w = show && d < R, f = show && d < F; if (!w && c.base !== undefined && (d > R*1.12 || !show && d > R*.6)) { drop(c, 'base'); } if (!f && c.fine !== undefined && d > F*1.2) drop(c, 'fine'); if (w && c.base === undefined) queue.push([d, c, 'base']); if (f && c.fine === undefined) queue.push([d+60, c, 'fine']); if (c.base) c.base.visible = c.tun ? show : !deep || d < 60; if (c.fine) c.fine.visible = c.tun ? show : !deep; };
        for (const c of open) go(c, reach && (!eye.under || !deep) ? NEAR : 0, reach && !deep ? FINE : 0, true); for (const c of tun) go(c, TUN, 150, eye.under || c.portal && eye.alt < 160); queue.sort((a, b) => b[0]-a[0]); }
      const t0 = performance.now(); let n = 0; while (queue.length && (n < 1 || performance.now()-t0 < 2.5)) { const [, c, k] = queue.pop(); if (c[k] === undefined) { const t = performance.now(); make(c, k); const e = performance.now()-t; api.stats.worst = Math.max(api.stats.worst, e); api.stats.ms += e; api.stats.built++; n++; } } api.stats.queue = queue.length; },
    all() { tick = 0; const f = performance.now; void f; let g = 0; while (g++ < 4000) { this.update(this.last || { x: 0, y: 0, z: 0, alt: 0 }, 0, false); if (!queue.length) break; } } };
  return api;
}

const done = (S, c, mat) => { trim(S, c.free ||= room(c)); return S.mesh(mat); };
const rings = (c, extra) => { const T = c.T, R = []; for (let i = c.a; i <= c.b; i++) R.push(ring(T, i, extra)); return R; };
function ring(T, i, extra) { const cl = T.day[i] > 0; const r = { T, i, x: T.x[i], y: T.y[i], z: T.z[i], rx: T.rx[i], rz: T.rz[i], s: T.d[i], lm: cl ? 255*(1-Math.exp(-T.day[i]/9)) : 0, sp: cl ? Math.exp(-T.near[i]/16) : 0 }; extra?.(r, i); return r; }
const strip = c => new Strip(c.x, c.y, c.z, Math.floor(c.T.d[c.a]/70)*70);
// a ring at any distance, for things placed at even spacing
function ringAt(T, d, o = {}) { at(T, d, o); const i = o.i, cl = T.day[i] > 0; o.s = d; o.lm = cl ? 255*(1-Math.exp(-T.day[i]/9)) : 0; o.sp = cl ? Math.exp(-T.near[i]/16) : 0; o.T = T; return o; }
const every = (c, s, fn) => { const T = c.T, d0 = T.d[c.a], d1 = T.d[c.b]; for (let d = Math.ceil(d0/s)*s; d < d1; d += s) fn(ringAt(T, d), Math.round(d/s)); };
const styleOf = T => T.style == 'mrt' && T.path == 'EW' ? (T.twe ??= -16200) : 0;
const isTwe = (T, i) => T.path == 'EW' && T.x[i] < -16700;

const RAIL = [[Y.rail, '#8a8a88'], [Y.rail, '#8a8a88'], [Y.rail, '#8a8a88']];
function rails(S, R, sd, o = {}) { for (const w of [-.7535, .7535]) S.sweep(R, () => [w+.036, -.17, w+.036, 0, w-.036, 0, w-.036, -.17], RAIL, sd); if (o.third !== false) { const w = sd*1.44; S.sweep(R, () => [w+.11, .02, w+.11, .20, w-.11, .20, w-.11, .02], [[Y.cover, COVER], [Y.cover, COVER], [Y.cover, COVER]], sd); } }

// ---- outdoors
// Where two tracks part, one deck narrows to nothing within a few metres. Its kerb and walkway would then lie across the rails like planks:
// they are cut out of the strip where the sleepers lie, on this track and on the others. Called before the rails are drawn.
function level(c, S, low, w) { const V = room(c); if (!V.length) return; const T = c.T, L = V.map(v => ({ ...v, low, w })); for (let i = c.a; i < c.b; i++) { const dx = T.x[i+1]-T.x[i], dz = T.z[i+1]-T.z[i], l = Math.hypot(dx, dz); if (l > .05) L.push({ x: T.x[i], y: T.y[i], z: T.z[i], c: dx/l, s: dz/l, g: (T.y[i+1]-T.y[i])/l, l, w, h: 3, low }); } trim(S, L); }
const cutAt = (V, x, z) => V.some(v => { const dx = x-v.x, dz = z-v.z, u = v.c*dx+v.s*dz; return u > -.3 && u < v.l+.3 && Math.abs(v.c*dz-v.s*dx) < v.w; });
function noisy(T, i) { if (T.style != 'mrt') return false; const b = Math.floor(T.d[i]/420), n = T.near[i]; return hash(T.path+b) % 100 < 40 || (n < 170 && hash(T.path+Math.round(T.d[i]/1500)) % 100 < 45); } // where the noise barriers stand is a guess
function openRun(c, mat, ground) {
  const S = strip(c), T = c.T, sd = T.side[(c.a+c.b)>>1], st = T.style;
  if (c.m == MODE.bed) { bed(c, S, ground, sd); return done(S, c, mat); }
  const D = DECK[st], R = rings(c, (r, i) => { [r.L, r.R] = deckWidth(T, i); r.jl = T.nl[i] < D.join; r.jr = T.nr[i] < D.join; r.tw = isTwe(T, i); });
  // over the last metres before a deck joins or leaves its neighbour the edge eases across, so it never jumps
  if (st == 'mrt') { const col = R[0].tw ? NEW : CONC, e = '#9d9a91'; S.sweep(R, r => { const a = r.R, b = r.L, kr = r.jr ? -.13 : .08, kl = r.jl ? -.13 : .08, tr = Math.min(.16, a), wr = Math.min(2.04, a), wl = Math.min(2.04, b), u = v => Math.min(v, a), g = v => Math.min(v, b); return [a,-.80, a,kr, a-tr,kr, a-tr,-.13, wr,-.13, wr,-.30, -wl,-.30, -wl,-.13, -b+Math.min(.16, b),-.13, -b+Math.min(.16, b),kl, -b,kl, -b,-.80, -g(1.55),-1.02, -g(1.16),-D.depth, u(1.16),-D.depth, u(1.55),-1.02, a,-.80]; },
      [[Y.concrete, col], [Y.concrete, e], [Y.concrete, e], [Y.concrete, CONCD], [Y.concrete, e], [Y.ballast, BAL, 0, 0], [Y.concrete, e], [Y.concrete, CONCD], [Y.concrete, e], [Y.concrete, e], [Y.concrete, col], [Y.concrete, CONCD], [Y.concrete, col], [Y.concrete, CONCD], [Y.concrete, col], [Y.concrete, CONCD]], sd); level(c, S, -.225, 1.32); rails(S, R, sd);
    // barriers, on the open sides only
    for (const q of [-1, 1]) { let run = []; const flush = () => { if (run.length > 1) S.sweep(run, r => { const w = q*((q < 0 ? r.L : r.R)+.07); return q > 0 ? [w,-.55, w,1.72, w-.07,1.72, w-.07,.0] : [w+.07,.0, w+.07,1.72, w,1.72, w,-.55]; }, [[Y.barrier, '#aeb4b6'], [Y.steel, '#9aa0a2'], [Y.barrier, '#a2a8aa']], sd); run = []; }; for (const r of R) { if (!(q < 0 ? r.jl : r.jr) && noisy(T, r.i)) run.push(r); else flush(); } flush(); } }
  else if (st == 'cm') { const col = '#a8a69e'; S.sweep(R, r => { const a = r.R, b = r.L, hr = r.jr ? -.27 : .80, hl = r.jl ? -.27 : .80, t = r.jr ? 0 : .20, v = r.jl ? 0 : .20, u = q => Math.min(q, a), g = q => Math.min(q, b); return [a,-.58, a,hr, a-t,hr, a-t,-.28, u(1.14),-.28, u(1.14),0, .56,0, .56,-.28, -.56,-.28, -.56,0, -g(1.14),0, -g(1.14),-.28, -b+v,-.28, -b+v,hl, -b,hl, -b,-.58, -g(1.05),-.86, -g(.92),-D.depth, u(.92),-D.depth, u(1.05),-.86, a,-.58]; },
      [[Y.groove, col], [Y.concrete, '#b0aea6'], [Y.concrete, col], [Y.concrete, CONCD], [Y.concrete, CONCD], [Y.run, '#b7b2a6'], [Y.concrete, CONCD], [Y.concrete, '#7f7c75'], [Y.concrete, CONCD], [Y.run, '#b7b2a6'], [Y.concrete, CONCD], [Y.concrete, CONCD], [Y.concrete, col], [Y.concrete, '#b0aea6'], [Y.groove, col], [Y.concrete, CONCD], [Y.concrete, col], [Y.concrete, CONCD], [Y.concrete, col], [Y.concrete, CONCD]], sd);
    level(c, S, .012, 1.3); for (const q of [-1, 1]) S.sweep(R, r => { const w = q*1.62; return [w+.04,.30, w+.04,.50, w-.04,.50, w-.04,.30]; }, [[Y.steel, GALV], [Y.steel, GALV], [Y.steel, GALV]], sd); S.sweep(R, () => [.28,-.27, .28,-.12, .10,-.12, .10,-.27], [[Y.cover, '#e4e2da'], [Y.cover, '#eceae2'], [Y.cover, '#e4e2da']], sd); }
  else { const col = '#a19d92'; S.sweep(R, r => { const a = r.R, b = r.L, u = q => Math.min(q, a), g = q => Math.min(q, b); return [a,-.46, a,-.04, a-.06,0, .44,0, .44,-.30, -.44,-.30, -.44,0, -b+.06,0, -b,-.04, -b,-.46, -g(1.2),-.58, -g(1.02),-D.depth, u(1.02),-D.depth, u(1.2),-.58, a,-.46]; },
      [[Y.concrete, '#b3afa4'], [Y.concrete, col], [Y.run, '#aaa598'], [Y.concrete, CONCD], [Y.concrete, '#6f6c66'], [Y.concrete, CONCD], [Y.run, '#aaa598'], [Y.concrete, col], [Y.concrete, '#b3afa4'], [Y.concrete, CONCD], [Y.concrete, col], [Y.concrete, CONCD], [Y.concrete, col], [Y.concrete, CONCD]], sd);
    S.sweep(R, () => [.13,-.30, .05,-.20, .05,.02, .14,.02, .14,.08, -.14,.08, -.14,.02, -.05,.02, -.05,-.20, -.13,-.30], [Y.black, Y.black, Y.black, Y.black, Y.steel, Y.black, Y.black, Y.black, Y.black].map(t => [t, t == Y.steel ? '#6e6e6c' : '#2f2d2c']), sd); for (const w of [-.30, .30]) S.sweep(R, () => [w+.035,-.22, w+.035,-.08, w-.035,-.08, w-.035,-.22], [[Y.cover, '#c9bfa0'], [Y.cover, '#c9bfa0'], [Y.cover, '#c9bfa0']], sd); }
  for (const p of c.piers) pier(S, p);
  for (const [i, o] of [[c.a, 0], [c.b, 1]]) if (T.over[o] !== null && i == (o ? T.n-1 : 0)) { const r = R[i-c.a], u = Math.min(1.2, r.L, r.R); S.face([[r, -r.L, -.85], [r, r.R, -.85], [r, r.R, -.05], [r, -r.L, -.05]], Y.concrete, CONC, sd, true); S.face([[r, -u, -D.depth], [r, u, -D.depth], [r, u+.3, -.8], [r, -u-.3, -.8]], Y.concrete, CONC, sd, true); buffer(S, T, o, sd); }
  return done(S, c, mat);
}
function buffer(S, T, o, sd) { const r = ringAt(T, o ? T.d[T.n-1]-4 : T.d[0]+4); for (const w of [-.75, .75]) { S.box(r, w, -.3, .16, .16, 1.35, Y.steel, '#5a5d5e', sd, 'tulrfb'); } S.box(r, 0, .72, .22, 2.3, .34, Y.steel, '#b3261e', sd, 'tulrfb'); S.box(r, 0, .78, .26, .7, .22, Y.steel, '#e8e6e0', sd, 'tulrfb'); }
const rr = (w, d, r, n = 5) => { const P = []; for (const [sx, sz, a0] of [[1,1,0],[-1,1,Math.PI/2],[-1,-1,Math.PI],[1,-1,Math.PI*1.5]]) for (let i = 0; i <= n; i++) { const a = a0+Math.PI/2*i/n; P.push([sx*(w/2-r)+Math.cos(a)*r, sz*(d/2-r)+Math.sin(a)*r]); } return P; };
const circle = (r, n = 18) => Array.from({ length: n }, (_, i) => [Math.cos(i/n*6.28319)*r, Math.sin(i/n*6.28319)*r]);
function pier(S, p) { // local x runs along the track, z across
  const D = DECK[p.st], top = p.y-D.depth, g = p.g-.5, H = top-p.g, sp = p.hi-p.lo, col = p.T.path == 'EW' && p.x < -16700 ? '#bdbab1' : '#aaa79d', add = (rows, o) => S.loft(p.x, p.z, p.yaw, rows, Y.concrete, col, o);
  if (p.legs) { // beside the track, or two legs and a beam, where a station hall or a walk is in the way
    const big = p.st == 'mrt', h = BEAM[p.st], [a, b] = beamOf(p), d = big ? 1.9 : 1.45, box = (e, f = 0) => [[d/2-e, a+e+f], [d/2-e, b-e-f], [-d/2+e, b-e-f], [-d/2+e, a+e+f]], t = top-(big ? .12 : 0);
    add([[top-h, box(d/2-.01)], [top-h+.001, box(.08)], [top-h+.08, box(0)], [t-.06, box(0)], [t, box(.06)], [t+.001, box(d/2-.01)]]); for (const l of p.legs) S.loft(p.x-Math.sin(p.yaw)*l.u, p.z+Math.cos(p.yaw)*l.u, p.yaw, [[l.g-.5, big ? circle(.86) : rr(1.25, 1.25, .2, 4)], [top-h+.02, big ? circle(.86) : rr(1.25, 1.25, .2, 4)]], Y.concrete, col, { smooth: big });
    for (const w of big ? [p.lo, p.hi] : []) for (const q of [-.6, .6]) add2(S, p, w+q, t, .5, .5, .13); return; }
  if (p.st == 'mrt') { const r = sp > 1 ? .92 : .82; if (sp > 1) { const cw = sp+2.5, d = 1.7, h = Math.min(1.5, H*.4); add([[g, circle(r)], [top-h-.35, circle(r)]], { smooth: true }); const cap = (w, dd) => [[dd/2,-w/2],[dd/2,w/2],[-dd/2,w/2],[-dd/2,-w/2]].map(q => q); add([[top-h-.4, cap(1.9, d*.98)], [top-.72, cap(cw, d)], [top-.12, cap(cw, d)]]); S.loft(p.x, p.z, p.yaw, [[top-.12, cap(cw, d)], [top-.119, cap(.01, .01)]], Y.concrete, '#8f8c84', { flat: true }); for (const w of [p.lo, p.hi]) for (const q of [-.7, .7]) add2(S, p, w+q, top-.12, .5, .5, .13); }
    else { add([[g, circle(r)], [top-1.0, circle(r)], [top-.12, circle(r+.32)]], { smooth: true }); S.loft(p.x, p.z, p.yaw, [[top-.12, circle(r+.32)], [top-.119, circle(.01)]], Y.concrete, '#8f8c84', { flat: true }); for (const q of [-.55, .55]) add2(S, p, q, top-.12, .5, .4, .13); } }
  else { const cm = p.st == 'cm', w0 = cm ? 1.25 : 1.05, d0 = cm ? 1.25 : 1.05, r = cm ? .18 : .5; const O = (w, d) => rr(d, w, Math.min(r, w/2-.01, d/2-.01), 4); const wide = sp+(cm ? 2.0 : 2.1), h = clamp(sp*.32+.55, .7, 1.9); add([[g, O(w0, d0)], [top-h-.1, O(w0, d0)], [top-Math.min(.5, h*.45), O(wide, d0+.1)], [top, O(wide, d0+.1)]], { smooth: r > .3 }); }
}
function add2(S, p, w, y, a, b, h) { S.loft(p.x-Math.sin(p.yaw)*w, p.z+Math.cos(p.yaw)*w, p.yaw, [[y, [[a/2,-b/2],[a/2,b/2],[-a/2,b/2],[-a/2,-b/2]]], [y+h, [[a/2,-b/2],[a/2,b/2],[-a/2,b/2],[-a/2,-b/2]]]], Y.black, '#33312f'); }

function bedRings(c, ground) { const T = c.T; return rings(c, (r, i) => { [r.L, r.R] = bedWidth(T, i); r.jl = T.nl[i] < 8.4; r.jr = T.nr[i] < 8.4; r.gl = ground(r.x-r.rx*(r.L+.35), r.z-r.rz*(r.L+.35))-r.y; r.gr = ground(r.x+r.rx*(r.R+.35), r.z+r.rz*(r.R+.35))-r.y; }); }
function bed(c, S, ground, sd) {
  const T = c.T, R = bedRings(c, ground), lrt = T.style == 'cm' || T.style == 'apm'; const tr = g => g > -.35; // cut into the ground, or standing on it
  S.sweep(R, r => { const e = -.52, a = r.R+(r.jr ? .08 : 0), b = r.L+(r.jl ? .08 : 0), /* neighbours overlap a little, or the sky shows through the joint in a curve */ A = r.jr ? -.30 : tr(r.gr) ? r.gr+.38 : -.12, B = r.jl ? -.30 : tr(r.gl) ? r.gl+.38 : -.12, t = r.jr ? 0 : .3, v = r.jl ? 0 : .3, er = r.jr ? -.30 : e, el = r.jl ? -.30 : e; return [a+t,r.jr ? -.3 : Math.min(r.gr, 0)-.6, a+t,A, a,A, a,er, Math.min(2.2, a),-.30, -Math.min(2.2, b),-.30, -b,el, -b,B, -b-v,B, -b-v,r.jl ? -.3 : Math.min(r.gl, 0)-.6]; },
    [[Y.wall, CONC], [Y.concrete, '#b2afa6'], [Y.wall, CONC], [Y.ballast, BAL, 0, 3], [Y.ballast, BAL, 0, 0], [Y.ballast, BAL, 0, 3], [Y.wall, CONC], [Y.concrete, '#b2afa6'], [Y.wall, CONC]], sd);
  if (lrt) { for (const w of [-.85, .85]) S.sweep(R, () => [w+.29,-.32, w+.29,0, w-.29,0, w-.29,-.32], [[Y.concrete, CONCD], [Y.run, '#b7b2a6'], [Y.concrete, CONCD]], sd); S.sweep(R, () => [.12,-.32, .12,.08, -.12,.08, -.12,-.32], [[Y.black, '#2f2d2c'], [Y.steel, '#6e6e6c'], [Y.black, '#2f2d2c']], sd); } else { level(c, S, -.225, 1.32); rails(S, R, sd); }
  for (const q of [-1, 1]) { let run = []; const flush = () => { if (run.length > 1) S.sweep(run, r => { const w = q*((q < 0 ? r.L : r.R)+.15), g = q < 0 ? r.gl : r.gr, h = tr(g) ? g+.36 : -.14; return [w,h, w,h+2.1]; }, [[Y.mesh, '#4f8f74']], sd, { two: true }); run = []; }; for (const r of R) { if (!(q < 0 ? r.jl : r.jr)) run.push(r); else flush(); } flush(); }
  // where the bed meets a tunnel floor or a station, a low edge closes the step between them
  for (const [e, n] of [[c.a, c.a-1], [c.b, c.b+1]]) if (n >= 0 && n < T.n && (T.mode[n] == MODE.box || T.mode[e] == MODE.box || T.skip[Math.min(n, e)])) { const r = R[e-c.a], h = T.skip[Math.min(n, e)] ? -.305 : -.355; for (const z of [0, 1]) { const q = [[r, -r.L-.1, -1.2], [r, r.R+.1, -1.2], [r, r.R+.1, h], [r, -r.L-.1, h]]; S.face(z ? q.reverse() : q, Y.concrete, CONC, sd, true); } }
  // the abutment, where the bed starts or stops against a viaduct
  for (const [e, n] of [[c.a, c.a-1], [c.b, c.b+1]]) if (n >= 0 && n < T.n && T.mode[n] == MODE.deck) { const r = R[e-c.a]; S.face([[r, -r.L-.3, Math.min(r.gl, 0)-2.6], [r, r.R+.3, Math.min(r.gr, 0)-2.6], [r, r.R+.3, -.36], [r, -r.L-.3, -.36]], Y.wall, CONC, sd, true); }
}

function openFine(c, mat, ground) {
  const S = strip(c), T = c.T, st = T.style, sd = T.side[(c.a+c.b)>>1];
  if (st == 'mrt') { every(c, .7, r => { if (!T.dup[r.i] && Math.min(T.nl[r.i], T.nr[r.i]) > .6) S.box(r, 0, -.30, .24, 2.5, .115, Y.plinth, '#a29c92', sd, 'tfblr'); }); const V = room(c); every(c, 2.8, r => { if (V.length && cutAt(V, r.x+r.rx*sd*1.44, r.z+r.rz*sd*1.44)) return; S.box(r, sd*1.44, -.24, .10, .10, .28, Y.cover, '#b5a98e', sd, 'lrfb'); }); every(c, 1.4, r => { for (const w of [-.72, .72]) S.box(r, w, -.20, .12, .34, .07, Y.black, '#3a3029', sd, 'tlrfb'); }); }
  if (c.m == MODE.deck) {
    const D = DECK[st];
    if (st == 'mrt') { const R = rings(c, (r, i) => { [r.L, r.R] = deckWidth(T, i); r.jl = T.nl[i] < D.join; r.jr = T.nr[i] < D.join; }); for (const q of [-1, 1]) { let run = []; const flush = () => { if (run.length > 1) for (const h of [.42, .74, 1.08]) S.sweep(run, r => { const w = q*((q < 0 ? r.L : r.R)-.08), t = .028; return [w+t,h-t, w+t,h+t, w-t,h+t, w-t,h-t, w+t,h-t]; }, [[Y.steel, GALV], [Y.steel, GALV], [Y.steel, GALV], [Y.steel, GALV]], sd); run = []; }; for (const r of R) { if (!(q < 0 ? r.jl : r.jr) && !noisy(T, r.i)) run.push(r); else flush(); } flush(); }
      const tw = isTwe(T, c.a); every(c, tw ? .5 : 2, r => { const [L, R2] = deckWidth(T, r.i); for (const q of [-1, 1]) if (!(q < 0 ? T.nl : T.nr)[r.i] || (q < 0 ? T.nl : T.nr)[r.i] >= D.join) if (!noisy(T, r.i)) S.box(r, q*((q < 0 ? L : R2)-.08), .08, tw ? .16 : .06, .05, 1.02, Y.steel, tw ? '#e3e4e2' : GALV, sd, 'lrfb'); });
      every(c, 60, r => { const [L, R2] = deckWidth(T, r.i), q = -sd, w = q < 0 ? L : R2, j = q < 0 ? T.nl[r.i] : T.nr[r.i]; if (j > D.join) { S.box(r, q*(w-.35), -.13, .5, .35, .95, Y.steel, '#c9cbc8', sd); /* the 5 m posts that stood here had no source, and from the cab they looked like pillars between the tracks */ } }); }
    if (st == 'cm') every(c, 1.5, r => { const [L, R2] = deckWidth(T, r.i); for (const q of [-1, 1]) { S.box(r, q*1.72, .28, .10, .16, .26, Y.steel, '#8d9192', sd, 'tulrfb'); const j = q < 0 ? T.nl[r.i] : T.nr[r.i]; if (j >= D.join) S.box(r, q*((q < 0 ? L : R2)-.10), .80, .16, .16, .12, Y.concrete, '#b0aea6', sd); } });
    if (st == 'apm') every(c, 1.2, r => S.box(r, 0, -.30, .12, .78, .06, Y.black, '#4a4641', sd, 'tfblr')); }
  else { const R = bedRings(c, ground); every(c, 2.5, (r, n) => { let m = c.a; while (m < c.b-1 && T.d[m+1] < n*2.5) m++; const f = clamp((n*2.5-T.d[m])/(T.d[m+1]-T.d[m] || 1), 0, 1), A = R[m-c.a], B = R[m+1-c.a], hh = g => g > -.35 ? g+.36 : -.14; /* the posts stand where the mesh between them hangs */  const [L, R2] = bedWidth(T, r.i); for (const q of [-1, 1]) { const j = q < 0 ? T.nl[r.i] : T.nr[r.i]; if (j < 8.4) continue; const w = q*((q < 0 ? L : R2)+.15), h = hh(q < 0 ? A.gl : A.gr)*(1-f)+hh(q < 0 ? B.gl : B.gr)*f; S.box(r, w, h, .06, .06, 2.15, Y.steel, '#3f7a62', sd, 'tlrfb'); } }); }
  return done(S, c, mat);
}

// ---- underground
const HC = 1.62, HF = -.36, SEG = 26;
function boxSides(T, i) { const f = n => n < 5.7 ? (n < 4.7 ? Math.max(1.95, n/2) : n/2-.066) : 2.78; const top = T.style == 'ne' ? 5.0 : 4.55; const s = n => n < 5.7 ? .065 : .45; /* thickness outside the inner face */ return { l: f(T.nl[i]), r: f(T.nr[i]), sl: s(T.nl[i]), sr: s(T.nr[i]), ol: T.nl[i] < 4.7, or: T.nr[i] < 4.7, top }; }
const hcOf = T => HC+(T.R-2.68)*.35;
function borePts(T) { const hc = hcOf(T), a0 = Math.asin((HF-hc)/T.R), out = []; for (let k = 0; k <= SEG; k++) { const a = Math.PI-a0-(Math.PI-2*a0)*k/SEG; out.push(Math.cos(a)*T.R, hc+Math.sin(a)*T.R); } return out; } // left foot, over the top, right foot
function tunnel(c, mat, ground) {
  const S = strip(c), T = c.T, sd = T.side[(c.a+c.b)>>1], ls = -sd, col = T.style == 'mrt' ? '#8f8c86' : '#a19f99', hc = hcOf(T); 
  const R = rings(c, (r, i) => { r.b = boxSides(T, i); r.gl = ground(r.x-r.rx*3, r.z-r.rz*3)-r.y; r.gr = ground(r.x+r.rx*3, r.z+r.rz*3)-r.y; }), bore = c.m == MODE.bore; let wl, wr;
  if (bore) { const p = borePts(T), per = SEG*T.R*(Math.PI-2*Math.asin((HF-hc)/T.R))/SEG, aux = Math.round(per*255/16/6*1.0*6/6*1); void aux; const A = Math.round(clamp(per/16, 0, 1)*255); S.sweep(R, () => p, Array.from({ length: SEG }, () => [Y.lining, col, A]), ls); wl = wr = () => Math.sqrt(T.R*T.R-(HF-hc)*(HF-hc)); }
  else { S.sweep(R, r => [-r.b.l,HF, -r.b.l,r.b.ol ? HF : r.b.top, -r.b.l,r.b.top, r.b.r,r.b.top, r.b.r,r.b.or ? HF : r.b.top, r.b.r,HF], [[Y.wall, col], null, [Y.wall, col], null, [Y.wall, col]], ls); wl = r => r.b.l; wr = r => r.b.r;
    // where a shallow box shows above the ground: its roof and outer sides
    if (R.some(r => Math.min(r.gl, r.gr) < 5.6)) S.sweep(R, r => { const h = r.b.top+.6, a = r.b.r+(r.b.or ? 0 : r.b.sr), b = r.b.l+(r.b.ol ? 0 : r.b.sl); return [a,r.b.or ? h : clamp(r.gr-1.2, -1.6, h), a,h, -b,h, -b,r.b.ol ? h : clamp(r.gl-1.2, -1.6, h)]; }, [[Y.concrete, CONC], [Y.concrete, CONCD], [Y.concrete, CONC]].map(q => q), ls); }
  const ext = R.map(r => r); S.sweep(ext, r => [wr(r),HF, -wl(r),HF], [[Y.slab, '#7c7a75', 0, 0]], ls); rails(S, R, sd);
  // a low walkway along the lamp side, cables on brackets, and for the North East Line the overhead conductor
  S.sweep(R, r => { const w = (ls > 0 ? wr(r) : wl(r)), a = Math.min(1.62, w-.05); return ls > 0 ? [w+.2,-.12, a,-.12, a,HF] : [-a,HF, -a,-.12, -w-.2,-.12]; }, ls > 0 ? [[Y.concrete, '#8d8b85'], [Y.concrete, '#77756f']] : [[Y.concrete, '#77756f'], [Y.concrete, '#8d8b85']], ls);
  const wallAt = (r, h, q) => bore ? Math.sqrt(Math.max(.1, T.R*T.R-(h-hc)*(h-hc)))-.09 : (q < 0 ? r.b.l : r.b.r)-.09, op = (r, q) => !bore && (q < 0 ? r.b.ol : r.b.or);
  for (const [q, hs] of [[ls, [.62, .78, .94, 1.10]], [-ls, [.70, .86, 1.75]]]) if (!R.some(r => op(r, q))) for (const h of hs) { const t = h > 1.5 ? .055 : .032, cc = h > 1.5 ? '#b9b2a2' : '#23211f'; S.sweep(R, r => { const w = q*wallAt(r, h, q); return q > 0 ? [w,h+t, w-.05,h+t, w-.05,h-t] : [w+.05,h-t, w+.05,h+t, w,h+t]; }, [[Y.cable, cc], [Y.cable, cc]], ls); }
  if (T.style == 'ne') S.sweep(R, () => [.045,4.22, .045,4.36, -.045,4.36, -.045,4.22, .045,4.22], [[Y.steel, '#b4b0a6'], [Y.steel, '#b4b0a6'], [Y.steel, '#b4b0a6'], [Y.steel, '#8d6a4a']], ls);
  every(c, 10, r => { r.b = boxSides(T, r.i); if (op(r, ls)) return; const w = wallAt(r, 2.75, ls), lw = ls*(w+.02); S.box(r, lw, 2.70, 1.3, .14, .10, Y.lamp, '#fff3d8', ls, 'ulrfbt'); S.box(r, lw, 2.80, 1.36, .20, .05, Y.steel, '#8d8f8e', ls, 'tulrfb'); });
  if (T.style == 'ne') every(c, 8, r => { S.box(r, 0, 4.36, .06, .06, .5, Y.steel, '#8a8c8b', ls, 'lrfb'); S.box(r, 0, 4.36, .16, .30, .08, Y.cover, '#6d3a2c', ls, 'tulrfb'); });
  // end faces: where the round tube meets a box, and the tunnel mouth
  // the far end of the line: a wall, with a buffer in front of it
  for (const [i, o] of [[c.a, 0], [c.b, 1]]) if (T.over[o] !== null && i == (o ? T.n-1 : 0)) { const r = R[i-c.a]; r.b = boxSides(T, i); S.face([[r, -r.b.l, HF], [r, r.b.r, HF], [r, r.b.r, r.b.top], [r, -r.b.l, r.b.top]], Y.wall, col, ls, true); buffer(S, T, o, ls); }
  // where the station takes over: a frame that hides the edge between its trackway and this box
  if (!bore) for (const [i, k] of [[c.a, c.a-1], [c.b, c.b]]) if (k >= 0 && k < T.n-1 && T.skip[k] && T.near[i] < .5) { const r = R[i-c.a], b = r.b = boxSides(T, i), F = (a0, h0, a1, h1) => S.face([[r, a0, h0], [r, a1, h0], [r, a1, h1], [r, a0, h1]], Y.wall, '#7c7a74', ls, true); F(-b.l-.4, HF-.6, b.r+.4, HF); F(-b.l-.4, b.top, b.r+.4, b.top+.8); if (!b.ol && b.l > 2.3) F(-b.l, HF, -2.27, b.top); if (!b.or && b.r > 2.3) F(2.27, HF, b.r, b.top); }
  const headFace = (r, back) => { const p = borePts(T), b = r.b, f = []; for (let k = 0; k <= SEG; k++) { const w = p[k*2], h = p[k*2+1], dx = w, dy = h-hc, tx = dx < 0 ? (-b.l-.0)/dx : dx > 0 ? b.r/dx : 1e9, ty = dy > 0 ? (b.top-hc)/dy : dy < 0 ? (HF-hc)/dy : 1e9, t = Math.max(1, Math.min(tx, ty)); f.push([w, h, dx*t, hc+dy*t]); } for (const w of [-b.l, b.r]) for (let k = 0; k < SEG; k++) { const a = f[k], q = f[k+1], on = v => Math.abs(v[3]-b.top) < .01; if ((on(a) != on(q)) && Math.sign((a[2]+q[2])/2) == Math.sign(w)) S.face([[r, a[2], a[3]], [r, w, b.top], [r, q[2], q[3]], [r, q[2], q[3]]], Y.wall, '#96938c', ls, true); } for (let k = 0; k < SEG; k++) { const a = f[k], q = f[k+1]; S.face([[r, a[0], a[1]], [r, q[0], q[1]], [r, q[2], q[3]], [r, a[2], a[3]]], Y.wall, '#96938c', ls, true); } void back; };
  if (!bore) { if (c.b < T.n-1 && T.mode[c.b] == MODE.bore) headFace(R[R.length-1]); if (c.a > 0 && T.mode[c.a-1] == MODE.bore) headFace(R[0]); for (const [i, n] of [[c.a, c.a-1], [c.b, c.b]]) if (n >= 0 && n < T.n-1 && T.mode[n] == MODE.bed) { const r = { ...R[i-c.a], lm: 0, sp: 0 }, b = r.b, L = b.l+(b.ol ? 0 : b.sl*2), Q = b.r+(b.or ? 0 : b.sr*2), h = b.top+.95; S.face([[r, -L, b.top], [r, Q, b.top], [r, Q, h], [r, -L, h]], Y.concrete, '#b2afa6', ls, true); if (!b.ol) S.face([[r, -L, HF], [r, -b.l, HF], [r, -b.l, b.top], [r, -L, b.top]], Y.concrete, '#b2afa6', ls, true); if (!b.or) S.face([[r, b.r, HF], [r, Q, HF], [r, Q, b.top], [r, b.r, b.top]], Y.concrete, '#b2afa6', ls, true); } }
  return done(S, c, mat);
}
function tunnelFine(c, mat) { const S = strip(c), T = c.T, sd = T.side[(c.a+c.b)>>1], ls = -sd, hc = hcOf(T); every(c, .7, r => { for (const w of [-.7175, .7175]) S.box(r, w, HF, .30, .48, .19, Y.plinth, '#6b6862', ls, 'tlrfb'); }); every(c, 2.8, r => { S.box(r, sd*1.44, HF, .10, .10, .40, Y.cover, '#a89c84', ls, 'lrfb'); });
  const bare = [false, false]; for (let i = c.a; i <= c.b; i++) if (T.mode[Math.min(i, c.b-1)] != MODE.bore) { const b = boxSides(T, i); bare[0] ||= b.ol; bare[1] ||= b.or; } // no brackets where there are no cables
  every(c, 1.4, r => { r.b = boxSides(T, r.i); const bore = T.mode[r.a] == MODE.bore; for (const q of [-1, 1]) { if (bare[q < 0 ? 0 : 1]) continue; const w = bore ? Math.sqrt(T.R*T.R-(.85-hc)*(.85-hc)) : q < 0 ? r.b.l : r.b.r; S.box(r, q*(w-.06), .54, .05, .12, .66, Y.steel, '#6f7170', ls, 'lrfb'); } });
  every(c, 100, (r, n) => { r.b = boxSides(T, r.i); const bore = T.mode[r.a] == MODE.bore, W = q => bore ? Math.sqrt(T.R*T.R-(1.7-hc)*(1.7-hc)) : q < 0 ? r.b.l : r.b.r, free = q => !bore && (q < 0 ? r.b.ol : r.b.or); if (!free(ls)) S.box(r, ls*(W(ls)-.10), 1.5, .5, .04, .32, Y.steel, '#dfe0dc', ls, 'tulrfb'); if (n%3 == 0 && !free(sd)) { S.box(r, sd*(W(sd)-.14), 2.0, .22, .20, .42, Y.black, '#1b1b1b', ls, 'tulrfb'); S.box(r, sd*(W(sd)-.26), 2.24, .10, .04, .10, Y.signal, n%2 ? '#3fae6a' : '#4f7fd8', ls, 'lrfb'); } }); return done(S, c, mat); }

// ---- the island-wide plain version: strips a few faces round, one mesh for every 3 km square
function buildFar(P, group, mat, ground) {
  const tiles = new Map(), tile = (x, z) => { const i = Math.round(x/3000), j = Math.round(z/3000), k = i+','+j; let t = tiles.get(k); if (!t) tiles.set(k, t = { ox: i*3000, oz: j*3000, p: [], n: [], c: [], id: [], ix: [] }); return t; };
  const quad = (t, a, b, c, d, n, col, id) => { const k = t.p.length/3; for (const q of [a, b, c, d]) { t.p.push(q[0]-t.ox, q[1], q[2]-t.oz); t.n.push(...n.map(v => v*127)); t.c.push(...col, 255); t.id.push(id); } t.ix.push(k, k+1, k+2, k, k+2, k+3); };
  const DK = { mrt: ['#8a6f58', '#a5a299'], cm: ['#a9a69c', '#a8a69e'], apm: ['#a19d92', '#a9a599'] };
  for (const c of P.chunks) { if (c.tun) continue; const T = c.T, t = tile(c.x, c.z), D = DECK[T.style] || DECK.mrt, bedM = c.m == MODE.bed, [tc, sc] = DK[T.style].map(rgb); let i = c.a; while (i < c.b) { let j = i+1; while (j < c.b && T.d[j+1]-T.d[i] < 34 && Math.abs(Math.atan2(T.tx[i]*T.tz[j+1]-T.tz[i]*T.tx[j+1], T.tx[i]*T.tx[j+1]+T.tz[i]*T.tz[j+1])) < .05) j++; const e = [i, j].map(q => { const [L, R] = bedM ? bedWidth(T, q) : deckWidth(T, q), g = ground(T.x[q], T.z[q]); return { x: T.x[q], y: T.y[q], z: T.z[q], rx: T.rx[q], rz: T.rz[q], L: L+.05, R: R+.05, b: bedM ? Math.min(g, T.y[q])-.6 : T.y[q]-D.depth*.8, kl: T.nl[q] < 8.4 ? -.2 : .5, kr: T.nr[q] < 8.4 ? -.2 : .5 }; }), pt = (r, w, y) => [r.x+r.rx*w, y, r.z+r.rz*w], [A, B] = e, n = [A.rx, 0, A.rz];
      quad(t, pt(A, A.R, A.y-.2), pt(B, B.R, B.y-.2), pt(B, -B.L, B.y-.2), pt(A, -A.L, A.y-.2), [0,1,0], tc, c.id); if (A.kr > 0) { quad(t, pt(A, A.R, A.b), pt(B, B.R, B.b), pt(B, B.R, B.y+B.kr), pt(A, A.R, A.y+A.kr), n, sc, c.id); } if (A.kl > 0) quad(t, pt(B, -B.L, B.b), pt(A, -A.L, A.b), pt(A, -A.L, A.y+A.kl), pt(B, -B.L, B.y+B.kl), n.map(v => -v), sc, c.id); if (!bedM) quad(t, pt(A, -A.L, A.b), pt(B, -B.L, B.b), pt(B, B.R, B.b), pt(A, A.R, A.b), [0,-1,0], sc, c.id); i = j; }
    for (const p of c.piers) { const w = (p.hi-p.lo > 1 && p.st == 'mrt' ? .9 : .75), y1 = p.y-D.depth*.8, cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), W = (a, b, y) => [p.x+cs*a-sn*b, y, p.z+sn*a+cs*b], block = (b0, b1, y0, y1, under) => { for (const [A, B, na, nb] of [[[w, b1], [w, b0], 1, 0], [[-w, b0], [-w, b1], -1, 0], [[-w, b1], [w, b1], 0, 1], [[w, b0], [-w, b0], 0, -1]]) quad(t, W(...A, y0), W(...B, y0), W(...B, y1), W(...A, y1), [cs*na-sn*nb, 0, sn*na+cs*nb], sc, c.id); if (under) quad(t, W(-w, b0, y0), W(w, b0, y0), W(w, b1, y0), W(-w, b1, y0), [0, -1, 0], sc, c.id); };
      if (p.legs) { for (const l of p.legs) block(l.u-w, l.u+w, l.g-.5, y1-BEAM[p.st]+.3); block(...beamOf(p), p.y-D.depth-BEAM[p.st], y1, true); } else block(-w, w, p.g-.5, y1); } }
  for (const t of tiles.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(t.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(t.n), 3, true)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(t.c), 4, true)); g.setAttribute('aId', new THREE.BufferAttribute(new Float32Array(t.id), 1)); g.setIndex(t.ix); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.position.set(t.ox, 0, t.oz); m.updateMatrix(); m.matrixAutoUpdate = false; group.add(m); }
}
