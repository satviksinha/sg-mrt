// What a station is made of before any layout: its frame, its platforms with the real track beside them, and its facts.
import { unplace } from '../core/math.js';
import { Service } from '../app/sim.js';
import { fwd, back } from './geo.js';
export const FLOOR = 1.1, TAU = Math.PI*2, wrap = a => a-TAU*Math.round(a/TAU);
export const COLOR = { NS: '#D42E12', EW: '#009645', CG: '#009645', NE: '#9900AA', CC: '#FA9E0D', CE: '#FA9E0D', DT: '#005EC4', TE: '#9D5B25', BP: '#748477', SK: '#748477', PG: '#748477' };
export const LRT = new Set(['BP', 'SK', 'PG']);
// people enter one line or the other and have to tap out to change
export const SPLIT = new Set(['newton', 'tampines', 'bukit-panjang']); // no paid way between the lines: people tap out to change
export const STREET = new Set(['tampines', 'bukit-panjang']); // and of those, where the way from one hall to the other is the street or a mall
const svc = new WeakMap(); const service = (line, p) => { let s = svc.get(p); if (!s) svc.set(p, s = new Service(line, p)); return s; };

export function platforms(slug, net, guess) {
  const st = net.stations[slug], F = { x: st.x, z: st.z, yaw: st.yaw }, out = [];
  for (const p of st.platforms) {
    const [s, t] = unplace(F, p.x, p.z), f = { s, t, yaw: wrap(p.yaw-st.yaw) }, path = net.lines[p.line].paths.find(q => q.id == p.path), sv = service(p.line, path), n = path.stations.length, idx = path.stations.indexOf(slug), y = p.y-st.ground, tracks = [];
    for (const ti of p.tracks) { const T = path.tracks[ti], pts = [], R = p.length/2+60; let c = Math.cos(p.yaw), q = Math.sin(p.yaw); // the track beside the platform, in the platform's own frame
      const run = []; let cur = null; for (let i = 0; i < T.length; i++) { const a = T[i][0]-p.x, b = T[i][1]-p.z, x = c*a+q*b, w = -q*a+c*b; if (Math.abs(x) < R && Math.abs(w) < 45 && Math.abs(T[i][2]-p.y) < 4) { if (!cur) run.push(cur = []); cur.push([x, w, T[i][2]-st.ground]); } else cur = null; } run.sort((a, b) => b.length-a.length); let best = run.find(r => r.some(v => v[0] < 0) && r.some(v => v[0] > 0)) || run[0]; if (!best || best.length < 2) { guess.push(`track ${p.path}/${ti} not found beside the platform`); continue; }
      const up = best[best.length-1][0] > best[0][0]; if (!up) best = best.slice().reverse(); const at = x => { let i = 1; while (i < best.length-1 && best[i][0] < x) i++; const a = best[i-1], b = best[i], g = (x-a[0])/((b[0]-a[0]) || 1); return [a[1]+(b[1]-a[1])*g, a[2]+(b[2]-a[2])*g]; };
      // which way trains go here: +1 along the platform's +s. Trains keep left.
      const list = ti == sv.fwd ? 1 : -1, dir = list*(up ? 1 : -1), end = path.loop ? null : path.stations[list > 0 ? n-1 : 0], next = path.stations[path.loop ? (idx+list+n)%n : idx+list], sd = path.stops?.[ti]?.[idx]; let cx = 0; if (sd != null) { let L = 0; for (let i = 1; i < T.length; i++) { const d = Math.hypot(T[i][0]-T[i-1][0], T[i][1]-T[i-1][1], T[i][2]-T[i-1][2]); if (L+d >= sd) { const g = (sd-L)/(d || 1), X = T[i-1][0]+(T[i][0]-T[i-1][0])*g-p.x, Z = T[i-1][1]+(T[i][1]-T[i-1][1])*g-p.z; cx = c*X+q*Z; break; } L += d; } } if (Math.abs(cx) > (slug == 'sengkang' && p.line == 'SK' ? p.length/2-2 : 6)) cx = 0;
      tracks.push({ index: ti, line: p.line, path: p.path, at, side: Math.sign(at(0)[0]) || 1, t: at(0)[0], dir, end: end == slug ? path.stations[list > 0 ? 0 : n-1] : end, last: end == slug, next: next || null, stop: cx, idx, list }); }
    if (!tracks.length) { guess.push(`platform ${p.path} has no track`); continue; }
    const twin = out.find(q => p.slab ? q.slab == p.slab : Math.hypot(q.f.s-s, q.f.t-t) < 4 && Math.abs(q.y-FLOOR-y) < 1.5 && Math.abs(Math.sin(q.f.yaw-f.yaw)) < .1 && q.layout == p.layout && (p.layout == 'island' || q.tracks[0].side*Math.cos(q.f.yaw-f.yaw)*tracks[0].side > 0));
    if (twin) { // one slab listed more than once: two lines sharing an island, or two services on the same tracks
      const flip = Math.cos(twin.f.yaw-f.yaw) < 0 ? -1 : 1, at2 = tr => x => { const w = fwd(f, [flip*x, 0]), u = back(twin.f, w), v = tr.at(flip*x); return [u[1]+flip*v[0], v[1]]; }; for (const tr of tracks) { const n = { ...tr, at: at2(tr), dir: tr.dir*flip, stop: tr.stop*flip }; n.t = n.at(0)[0]; n.side = Math.sign(n.t) || 1; if (!twin.tracks.some(q => q.side == n.side)) twin.tracks.push(n); else (twin.also ||= []).push(n); } if (!twin.lines.includes(p.line)) twin.lines.push(p.line); continue; }
    out.push({ id: '', slab: p.slab, lines: [p.line], line: p.line, path: p.path, f, y: y+FLOOR, rail: y, L: p.length, W: p.width, layout: p.layout, edge: p.edge || 1.68, stacked: !!p.stacked, tracks, guess: !!p.guess }); }
  for (const p of out) for (const tr of [...p.tracks, ...(p.also || [])]) p.edge = Math.max(p.edge, room(tr, p.L, p.tracks.find(q => q.side == tr.side) || tr));
  const seen = {}; for (const p of out) { const K = q => q.path == 'CG' ? 'CG' : q.lines.join('_'), k = K(p), n = seen[k] = (seen[k] ?? -1)+1; p.id = `P:${k}`+(n || out.some(q => q != p && K(q) == k) ? `-${n}` : ""); p.group = k; }
  return out; }
// Beside a curved track the middle of a car swings in and its ends swing out: how far from the rails' middle the edge must stay so that no car
// touches it, neither the edge itself, which follows the track, nor the doors, which stand in one straight row. Car sizes: tools/clearance.js
function room(tr, L, ref) { const [hw, l, r] = tr.line == 'BP' ? [1.42, 6.3, 4.61] : tr.line == 'SK' || tr.line == 'PG' ? [1.35, 5.8, 4.26] : [1.64, 12.2, 8.21], at = x => tr.at(x)[0], h = L/2, on = x => ref.at(x)[0], a = on(-h), b = on(h); let e = 0; for (let c = -h-15; c <= h+15; c += 1.5) { const p = at(c-r), q = at(c+r); for (const u of [-l, -l/2, 0, l/2, l]) { const x = c+u; if (Math.abs(x) > h+6.5) continue; const y = (p+q)/2+(q-p)*u/(2*r); e = Math.max(e, tr.side*(on(x)-y), Math.abs(x) < h+.5 ? tr.side*(a+(b-a)*(x+h)/L-y) : 0); } } return hw+.05+Math.max(0, e); }
// how far the platform's edge is from its middle at x, on one side (-1 or +1). Follows the track.
export function edgeAt(p, side, x) { const tr = p.tracks.find(t => t.side == side); if (tr) return tr.at(x)[0]-side*p.edge; const o = p.tracks[0]; return p.layout == 'island' ? side*p.W/2 : o.at(x)[0]-o.side*(p.edge+p.W); }
export function widen(p, W) { // makes a side platform wider away from its track
  const tr = p.tracks[0], sh = tr.side*(W-p.W)/2, w = fwd(p.f, [0, -sh]); p.f = { ...p.f, s: w[0], t: w[1] }; p.W = W; for (const t of p.tracks) { const a = t.at; t.at = x => { const v = a(x); return [v[0]+sh, v[1]]; }; t.t += sh; } }
export function platformPieces(p) { // convex strips across the platform, following a curved track
  const h = p.L/2, n = Math.ceil(p.L/6), X = Array.from({ length: n+1 }, (_, i) => -h+p.L*i/n), A = X.map(x => edgeAt(p, -1, x)), B = X.map(x => edgeAt(p, 1, x)); let keep = [0], last = 0; for (let i = 2; i <= n; i++) { const ok = q => { for (let j = last+1; j < i; j++) { const f = (X[j]-X[last])/(X[i]-X[last]); if (Math.abs(q[last]+(q[i]-q[last])*f-q[j]) > .012) return false; } return true; }; if (!ok(A) || !ok(B)) keep.push(last = i-1); } keep.push(n); return keep.slice(1).map((j, k) => { const i = keep[k]; return [[X[i], A[i]], [X[j], A[j]], [X[j], B[j]], [X[i], B[i]]]; }); }

export function mergeFacts(slug, st, facts) { // facts: { NS: {slug: record}, ... }. One station out of several line files
  const by = {}; for (const [line, d] of Object.entries(facts || {})) if (d?.[slug]) by[line] = d[slug]; const recs = Object.values(by), first = st.lines.map(l => by[l] || (LRT.has(l) ? by.LRT : null)).find(Boolean) || recs[0] || null, ex = new Map(); for (const r of recs) for (const e of r.exits || []) { const c = String(e.code).toUpperCase(), o = ex.get(c); if (!o || (e.to || []).length > (o.to || []).length) ex.set(c, { ...o, ...e }); } return { by, first, exits: ex, of: l => by[l] || (l == 'CG' ? by.EW : LRT.has(l) ? by.LRT : null) || first }; }

// what the level list in the facts says about one line's part of the station
export function hints(rec, line) { const h = {}; if (!rec) return h; const L = rec.levels || [], n = id => { const m = String(id).match(/^([LB])(\d+)/); return m ? (m[1] == 'L' ? +m[2] : -m[2]+1) : null; }, names = { NS: /NSL/, EW: /EWL/, NE: /NEL/, CC: /CCL/, DT: /DTL/, TE: /TEL/, BP: /LRT/, SK: /LRT/, PG: /LRT/ }, other = w => Object.entries(names).some(([k, r]) => k != line && r.test(w)) && !(names[line]?.test(w)); // L1 -> 1, B1 -> 0, B2 -> -1
  for (const l of L) for (const part of String(l.what).split(';')) { if (/^\s*street level|bus interchange/i.test(part)) continue; const tk = /ticket (concourse|hall)|faregate/i.test(part); if (/concourse|ticket hall/i.test(part) && !/transfer concourse/i.test(part) && !other(part) && n(l.id) != null && (h.conc == null || tk && !h.tk)) { h.conc = n(l.id); h.tk = tk; h.two = /two (open-air )?ticket concourses/i.test(part); } if (/platform/i.test(part) && !other(part) && h.plat == null && n(l.id) != null) h.plat = n(l.id); if (/underpass|subway/i.test(part) && n(l.id) <= 0) h.under = true; if (/overhead bridge/i.test(part)) h.bridge = true; } return h; }
