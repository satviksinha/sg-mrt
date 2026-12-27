// Where the viaduct stands. One pier every span. A stretch whose piers would stand in a station hall, a stair, an exit walk or a
// bridge is planned again as a whole: piers slide along the line, then spans widen (to 45 m), then a pier stands beside the track
// or on two legs with a beam across. Numbers only, no three.js, so halls.mjs can check it in node.
import { DECK, MODE, at } from './trackplan.js';
import { KEEP } from './halls.js';
export const CLEAR = .6, WIDEST = 45, LEG = { mrt: .92, twe: .92, cm: .72, apm: .72 }, BEAM = { mrt: 1.7, twe: 1.7, cm: 1.35, apm: 1.35 };
const C = 32, segD = (x, z, a, b, c, d) => { const l = (c-a)**2+(d-b)**2, t = l ? Math.max(0, Math.min(1, ((x-a)*(c-a)+(z-b)*(d-b))/l)) : 0; return Math.hypot(a+(c-a)*t-x, b+(d-b)*t-z); };
function away(r, x, z) { let d = 1e9, i = false; for (let k = 1, j = r.length-2; k < r.length; j = k-1, k += 2) { const a = r[k-1], b = r[k], c = r[j], e = r[j+1]; d = Math.min(d, segD(x, z, a, b, c, e)); if (b > z != e > z && x < (c-a)*(z-b)/(e-b)+a) i = !i; } return i ? -d : d; }
/** The outlines no pier may touch: { slug: [street level, [name, from, to, x, z, x, z, ...], ...] }, heights above that street level. */
export function keepOut(list = KEEP) {
  const G = new Map(), all = []; for (const [slug, [g, ...L]] of Object.entries(list)) for (const [name, lo, hi, ...r] of L) { const o = { slug, name, y0: g+lo, y1: g+hi, r }; all.push(o); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i+1]); d = Math.max(d, r[i+1]); } for (let i = Math.floor((a-3)/C); i <= Math.floor((c+3)/C); i++) for (let j = Math.floor((b-3)/C); j <= Math.floor((d+3)/C); j++) { const k = i*8192+j; let q = G.get(k); if (!q) G.set(k, q = []); q.push(o); } }
  return { all, hit(x, z, y0, y1, r) { const L = G.get(Math.floor(x/C)*8192+Math.floor(z/C)); if (L) for (const o of L) if (o.y1 > y0 && o.y0 < y1 && away(o.r, x, z) < r) return o; return null; }, near(x, z) { return G.has(Math.floor(x/C)*8192+Math.floor(z/C)); } }; }
const capH = (p, H) => p.st == 'mrt' || p.st == 'twe' ? p.hi-p.lo > 1 ? Math.min(1.5, H*.4)+.4 : 1 : Math.max(.7, Math.min(1.9, (p.hi-p.lo)*.32+.55))+.1;
/** From where to where the beam of a pier with legs reaches, across the track. On one leg it stops just past the rails' middle on the far side. */
export function beamOf(p) { const U = p.legs.map(l => l.u), L = LEG[p.st]+.1, one = U.length == 1 ? U[0] : 0; return [Math.min(p.lo-(one > 0 ? .35 : 1), U[0]-L), Math.max(p.hi+(one < 0 ? .35 : 1), U.at(-1)+L)]; }
/** What this pier stands in, or null. c is the space it must leave (the check asks for a little less than the plan does). */
export function inTheWay(p, K, c = CLEAR) {
  const top = p.y-DECK[p.st].depth, cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), X = w => p.x-sn*w, Z = w => p.z+cs*w, R = LEG[p.st], legs = p.legs || [{ u: 0, g: p.g }], h = p.legs ? BEAM[p.st] : capH(p, top-p.g);
  for (const l of legs) { const o = K.hit(X(l.u), Z(l.u), l.g-.5, top-h, R+c); if (o) return o; }
  const [a, b] = p.legs ? beamOf(p) : [p.lo-1.1, p.hi+1.1], n = Math.ceil((b-a)/.6); for (let i = 0; i <= n; i++) { const w = a+(b-a)*i/n, o = K.hit(X(w), Z(w), top-h, top-.1, .3); if (o) return o; } return null; }

export function planPiers(P, ground, road, K = keepOut()) {
  const out = [], beams = [], rails = railGrid(P);
  const spot = (T, d) => { const p = at(T, d), S = DECK[T.style], nb = [[p.i, T.nl[p.i], T.il[p.i], -1], [p.i, T.nr[p.i], T.ir[p.i], 1]].filter(e => e[1] < S.shared && e[2] >= 0); if (nb.some(e => e[2] < T.id && nearOn(P.tracks[e[2]], p))) return null; // the other track plans this one
    let lo = 0, hi = 0; for (const e of nb) e[3] < 0 ? lo = -e[1] : hi = e[1]; const c = (lo+hi)/2, x = p.x+p.rx*c, z = p.z+p.rz*c; return { T, d, x, z, y: p.y, yaw: Math.atan2(p.tz, p.tx), lo: lo-c, hi: hi-c, bad: road ? road(x, z) : 0, st: T.style, g: ground(x, z) }; };
  const high = p => p.y-DECK[p.st].depth-p.g > .4;
  for (const T of P.tracks) { const S = DECK[T.style]; if (!S) continue; let i = 0; while (i < T.n-1) { if (T.mode[i] != MODE.deck || T.skip[i]) { i++; continue; } let j = i; while (j < T.n-1 && T.mode[j] == MODE.deck && !T.skip[j]) j++; const d0 = T.d[i], d1 = T.d[j], n = Math.max(1, Math.round((d1-d0)/S.span)), run = [];
      for (let q = 0; q <= n; q++) { const base = d0+(d1-d0)*q/n+(q == 0 ? 1.2 : q == n ? -1.2 : 0); let best = null; const step = q == 0 || q == n ? [0, 1, 2, 3] : [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10];
        for (const s of step) { const d = base+(q == n ? -Math.abs(s) : s); if (d < d0 || d > d1) continue; const p = spot(T, d); if (!p) { best = null; break; } if (!best || p.bad < best.bad) best = p; if (!p.bad) break; }
        if (best && high(best)) run.push(best); }
      out.push(...(run.some(p => inTheWay(p, K) || onRails(p)) ? again(T, d0, d1) : run)); i = j+1; } }
  fill(); return out;

  // no deck may hang further than WIDEST between two piers: where one track hands over to its neighbour a pier can be missing
  function fill() { const G = new Map(), put = p => { const k = Math.floor(p.x/30)*32768+Math.floor(p.z/30); let g = G.get(k); if (!g) G.set(k, g = []); g.push(p); }; out.forEach(put);
    for (const T of P.tracks) { if (!DECK[T.style]) continue; let i = 0; while (i < T.n-1) { if (T.mode[i] != MODE.deck || T.skip[i]) { i++; continue; } let j = i; while (j < T.n-1 && T.mode[j] == MODE.deck && !T.skip[j]) j++;
      const under = [T.d[i], T.d[j]]; for (let q = i; q < j; q++) { const a = Math.floor(T.x[q]/30), b = Math.floor(T.z[q]/30), L = T.d[q+1]-T.d[q]; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const p of G.get((a+u)*32768+b+v) || []) { const dx = p.x-T.x[q], dz = p.z-T.z[q], s = dx*T.tx[q]+dz*T.tz[q]; if (s < -.6 || s > L+.6 || Math.abs(p.y-T.y[q]) > 2) continue; const w = -dx*T.tz[q]+dz*T.tx[q], [e, f] = p.legs ? beamOf(p) : [p.lo-1.2, p.hi+1.2]; if (-w > e-.3 && -w < f+.3 || w > e-.3 && w < f+.3) under.push(T.d[q]+s); } }
      under.sort((a, b) => a-b); for (let q = 1; q < under.length; q++) { const gap = under[q]-under[q-1], n = Math.ceil(gap/WIDEST)-1; for (let m = 1; m <= n; m++) { let best = null; for (let s = 0; s < 13 && !(best && best.cost < 1); s++) { const d = under[q-1]+gap*m/(n+1)+(s%2 ? -1 : 1)*Math.ceil(s/2)*1.5, p = lone(T, d), o = option(p); if (o.q && (!best || o.cost < best.cost)) best = o; } if (best && best.cost < 1e5) { out.push(best.q); put(best.q); } } } i = j+1; } } }
  function lone(T, d) { const p = at(T, d), S = DECK[T.style]; let lo = 0, hi = 0; if (T.nl[p.i] < S.join) lo = -T.nl[p.i]; if (T.nr[p.i] < S.join) hi = T.nr[p.i]; const c = (lo+hi)/2, x = p.x+p.rx*c, z = p.z+p.rz*c; return { T, d, x, z, y: p.y, yaw: Math.atan2(p.tz, p.tx), lo: lo-c, hi: hi-c, bad: road ? road(x, z) : 0, st: T.style, g: ground(x, z) }; }

  // does any part of this pier, its columns, its head or its beam, stand where another track runs? The head is flat and as wide as it is drawn
  function onRails(p) { if (!rails.busy(p.x, p.z)) return false; const top = p.y-DECK[p.st].depth, cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), h = p.legs ? BEAM[p.st] : capH(p, top-p.g); for (const l of p.legs || [{ u: 0, g: p.g }]) if (rails(p.x-sn*l.u, p.z+cs*l.u, l.g, top-h, LEG[p.st], p)) return true;
    const [a, b] = p.legs ? beamOf(p) : [p.lo-1.3, p.hi+1.3], n = Math.ceil((b-a)/.8); for (let i = 0; i <= n; i++) { const w = a+(b-a)*i/n; if (rails(p.x-sn*w, p.z+cs*w, top-h, top, .95, p)) return true; } return false; }

  // the whole stretch once more, as the cheapest chain of places one metre apart
  function again(T, d0, d1) { const S = DECK[T.style], N = Math.max(1, Math.round(d1-d0-2.4)), Q = [], got = []; for (let i = 0; i <= N; i++) { const d = d0+1.2+(d1-d0-2.4)*i/N, p = spot(T, d); Q.push(p ? { d, p, ...option(p) } : { d, own: true }); }
    // stretches this track plans itself. Beyond their ends stands the station, the abutment or the other track's pier
    let a = 0; while (a <= N) { if (Q[a].own) { a++; continue; } let b = a; while (b < N && !Q[b+1].own) b++; const L = Q.slice(a, b+1), m = L.length, D0 = L[0].d-(a ? S.span*.5 : 1.2), D1 = L[m-1].d+(b < N ? S.span*.5 : 1.2), cost = new Float64Array(m).fill(1e18), from = new Int32Array(m).fill(-1), gap = g => g > WIDEST ? 1e6+(g-WIDEST)*1e4 : (g-S.span)**2*(g > S.span ? 1 : .6), end = g => g > WIDEST-3 ? 1e6+g*1e4 : g < 4 ? g*g*2 : 32+(g-4)**2*.5;
      for (let i = 0; i < m; i++) { let c = end(L[i].d-D0), f = -1; for (let j = i-1; j >= 0 && L[i].d-L[j].d < 75; j--) { const v = cost[j]+gap(L[i].d-L[j].d); if (v < c) { c = v; f = j; } } cost[i] = c+L[i].cost; from[i] = f; }
      let e = -1, best = D1-D0 < 30 ? (D1-D0)**2*.8 : 1e17; for (let i = 0; i < m; i++) { const v = cost[i]+end(D1-L[i].d); if (v < best) { best = v; e = i; } } while (e >= 0) { if (L[e].q) { got.push(L[e].q); if (L[e].q.legs?.length > 1) beams.push(L[e].q); } e = from[e]; } a = b+1; }
    return got.reverse(); }
  // the best way to stand here: under the middle, else to one side, else on two legs
  function option(p) { if (!high(p)) return { cost: 0 }; const top = p.y-S0(p).depth, cs = Math.cos(p.yaw), sn = Math.sin(p.yaw);
    for (const b of beams) { const dx = p.x-b.x, dz = p.z-b.z; if (Math.abs(dx)+Math.abs(dz) > 40) continue; const u = Math.cos(b.yaw)*dx+Math.sin(b.yaw)*dz, w = -Math.sin(b.yaw)*dx+Math.cos(b.yaw)*dz, U = b.legs.map(l => l.u); if (Math.abs(u) < .8 && w > Math.min(...U)+1 && w < Math.max(...U)-1 && Math.abs(b.y-p.y) < .5) return { cost: 0 }; } // a beam already lies here
    if (!inTheWay(p, K) && !onRails(p)) return { cost: p.bad > 0 ? 150+p.bad*150 : 0, q: p };
    const leg = u => { const x = p.x-sn*u, z = p.z+cs*u, g = ground(x, z); return top-g > 1.5 && !(road && road(x, z) > 0) && !K.hit(x, z, g-.5, top-BEAM[p.st], LEG[p.st]+CLEAR) && !rails(x, z, g, top, LEG[p.st], p) ? { u, g } : null; }, ok = legs => { const q = { ...p, legs, bad: 0 }; return inTheWay(q, K) || onRails(q) ? null : q; };
    for (let u = .75; u <= 5; u += .25) for (const s of [-1, 1]) { const l = leg(s*u), q = l && ok([l]); if (q) return { cost: 220+u*60, q }; }
    const A = [], B = []; for (let u = 2.5; u <= 21; u += .5) { const l = leg(-u), r = leg(u); if (l && A.length < 3) A.push(l); if (r && B.length < 3) B.push(r); } let best = null; for (const l of A) for (const r of B) { const w = r.u-l.u; if (w > 27 || best && best.cost <= 480+w*22) continue; const q = ok([l, r]); if (q) best = { cost: 480+w*22, q }; } if (best) return best;
    return { cost: 4e5, q: p }; }
}
const S0 = p => DECK[p.st];
// is another track, or its viaduct, where this column would stand
function railGrid(P) { const G = new Map(), c = 12; for (const T of P.tracks) for (let i = 0; i < T.n-1; i++) { if (T.mode[i] != MODE.deck && T.mode[i] != MODE.bed) continue; const k = Math.floor(T.x[i]/c)*32768+Math.floor(T.z[i]/c); let L = G.get(k); if (!L) G.set(k, L = []); L.push(T, i); }
  // squares of 30 m where another line passes over or under
  const S = 30, F = new Map(), busy = new Set(), key = (i, j) => i*32768+j; for (const T of P.tracks) for (let i = 0; i < T.n; i++) { if (T.mode[i] != MODE.deck && T.mode[i] != MODE.bed) continue; const k = key(Math.floor(T.x[i]/S), Math.floor(T.z[i]/S)), e = F.get(k); if (!e) F.set(k, [T.y[i], T.y[i]]); else { e[0] = Math.min(e[0], T.y[i]); e[1] = Math.max(e[1], T.y[i]); } }
  for (const [k, e] of F) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const o = F.get(k+i*32768+j); if (o && Math.max(o[1]-e[0], e[1]-o[0]) > 3.4) { busy.add(k); } }
  const test = (x, z, y0, y1, r, p) => { const a = Math.floor(x/c), b = Math.floor(z/c); for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) { const L = G.get((a+i)*32768+b+j); if (L) for (let m = 0; m < L.length; m += 2) { const T = L[m], q = L[m+1], y = T.y[q], d = DECK[T.style]?.depth ?? 2; if (y+4.15 < y0 || y-(T.mode[q] == MODE.deck ? d : .6) > y1-.6 || T === p.T && T.skip[q]) continue; if (segD(x, z, T.x[q], T.z[q], T.x[q+1], T.z[q+1]) < r+1.9) return true; } } return false; }; test.busy = (x, z) => { const i = Math.floor(x/S), j = Math.floor(z/S); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (busy.has(key(i+a, j+b))) return true; return false; }; return test; }
function nearOn(O, p) { for (let i = 0; i < O.n; i++) if (Math.abs(O.x[i]-p.x)+Math.abs(O.z[i]-p.z) < 24 && O.mode[i] == MODE.deck && !O.skip[Math.min(i, O.n-2)]) return true; return false; }
