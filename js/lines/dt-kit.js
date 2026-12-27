// What the stations of the Downtown Line share. Most of them from Bukit Panjang to Tan Kah Kee and from Rochor to Xilin are one scheme:
// an island under a low strip with a curved light cove over the doors, and in the middle a tall opening up to the hall. One bank of
// escalators climbs from the platform to the gates, a glass lift stands further along. One long wall of the hall is flush with the
// doors below, so the station's own wall runs from over the doors to the roof. Across from it a parapet hides a gallery.
import { tools, takeWall, frameOf } from './kit.js';
import { neTools, rng } from './ne-kit.js';
import { kit as ccTools } from './cc-kit.js';
import { runOf } from '../station/runs.js';
import { back, fwd, rect, xf, ccw, minusAll } from '../station/geo.js';
const PI = Math.PI, round = v => Math.round(v*100)/100;
export { rng };
export const dt = (look, hex) => ({ DT: { band: false, edge: '#4b4c4e', ...look }, ...(hex ? { void: hex } : null) });

// options for that scheme. rise from platform to hall, W width of the platform, dir which way the flight climbs (towards the gates),
// side on which side the tall wall stands, h height of the hall, plat height of the strip along the doors, foot and lift: distance from
// the middle of the platform, far how far the hall runs back behind the lift, plus: other keys of `hall`
export function canyon({ rise, W, dir = 1, side = -1, h = 5, plat = 3.6, foot, lift = 12, far = 31, sets = ['E', 'S', 'E'], body = 'DT', kind = 'one', plus = {}, near = 0, one = false, cap = 35.4 }) {
  const run = Math.max(...sets.map(q => runOf(q, rise))), f = foot ?? Math.max(1, Math.min(7, 30-run)), top = round(dir*(f+run)), w = Math.min(5.6, round(W/2-.03)), l = -dir*lift, half = sets.length > 2 ? 2.9 : 2.05, t = side < 0 ? [-w, w-near] : [near-w, w];
  const span = (a, b) => [Math.min(a, b), t[0], Math.max(a, b), t[1]], end = -dir*far;
  return { banks: { [body]: { sets: [sets], at: [[0, dir, dir*f]], lift: l } }, hall: { [body]: { kind, end: dir, h, plat, notch: [side], long: dir > 0 ? [end, end] : [end, end], ...plus } },
    voids: { [body]: one ? [span(dir*(f-one), dir*Math.min(cap, f+run))] : [span(l+dir*3.4, dir*Math.min(cap, f+run)), span(end+dir*.03, l-dir*1.36)] }, top, half }; }
export const with_ = (c, o) => ({ banks: c.banks, hall: c.hall, voids: c.voids, ...o });

export const clear = (p, ...ids) => { p.columns = p.columns.filter(c => !ids.includes(c.level)); return p; };
// the way to the lift is a slim deck: the low ceiling of the platform is taken away under it, so the opening runs on beneath
export const deck = (p, id = 'DT') => { const V = (p.voids || []).filter(v => v.levels?.[0] == id), b = p.bodies.find(q => q.id == id); if (V.length != 2) return p; const R = V.map(v => { const q = v.ring.map(c => back(b.f, c)); return [Math.min(...q.map(c => c[0])), Math.min(...q.map(c => c[1])), Math.max(...q.map(c => c[0])), Math.max(...q.map(c => c[1]))]; }).sort((a, c) => a[0]-c[0]), r = [R[0][2], R[0][1], R[1][0], R[0][3]], low = p.levels.find(l => l.id == V[0].levels[1]);
  low.ceilings = minusAll(low.ceilings, [ccw(xf(b.f, rect(...r)))]); for (const v of V) for (const e of v.edges) { const s = back(b.f, [(e.a[0]+e.b[0])/2, (e.a[1]+e.b[1])/2])[0]; if (Math.abs(s-r[0]) < .3 || Math.abs(s-r[2]) < .3) e.y0 = Math.max(e.y0, e.y1-.45); } p.deck = r; return p; };
export const noAds = (p, ...ids) => { p.stuff = p.stuff.filter(f => !(f.kind == 'ad' && ids.includes(f.level))); return p; };
export const art = (p, name, id, w, o) => { takeWall(p, name, id, w, o); return p; };
export const goesTo = (p, id, list) => { for (const e of p.exits) if (e.code == id) e.to = list; return p; };

export function kit(k, plan, c) {
  const T = Object.assign(ccTools(k, plan, c), neTools(k, plan, c)), { lv, Z, mat, M } = T; T.G = M.gloss; T.plain = (h, r = .4) => mat(M.gloss, h, { rough: r });
  const quad = T.quad = (x0, y0, x1, y1, z, mt) => k.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], mt);
  T.sheet = (P, z, mt) => { const [a, b, c, d] = P.map(p => [p[0], p[1], z]); k.quad(a, b, c, d ?? c, mt); }; // any four points on the plane z, anticlockwise
  // the tall wall from over the doors to the roof of the hall, over the length of the paid hall. fn(L, H, F): x from -L/2 to L/2, y from the
  // ceiling of the platform, F the height of the hall floor there, +z into the opening. X(s) turns a place along the station into x
  T.tall = (id, fn, o = {}) => { const l = lv(id), b = plan.bodies.find(q => q.id == l.body), v = plan.voids.find(q => q.levels?.[0] == id), low = lv(v.levels[1]), ring = v.ring.map(p => back(b.f, p)), t = ring.map(p => p[1]), side = o.side || (Math.abs(Math.min(...t)-b.paid[1]) < Math.abs(Math.max(...t)-b.paid[3]) ? -1 : 1), at = side < 0 ? Math.min(...t) : Math.max(...t), s0 = o.s0 ?? b.paid[0], s1 = o.s1 ?? b.paid[2], y0 = low.y+low.h, q = fwd(b.f, [(s0+s1)/2, at-side*.075]); Z(l);
    k.at(q[0], y0, q[1], b.f.yaw+(side > 0 ? PI : 0), () => fn(s1-s0, l.y+l.h-y0, l.y-y0, s => (side > 0 ? -1 : 1)*(s-(s0+s1)/2))); };
  // the other side: the edge of the gallery, up to a little over its floor
  T.edge = (id, fn) => { const l = lv(id), b = plan.bodies.find(q => q.id == l.body), side = Math.abs(b.paid[1]+5.6) < 1.1 ? 1 : -1, r = plan.deck; T.brinks(id, (L, H, e) => { if (e.side == 't' && e.sign == side) fn(L, H, e); }, { min: 3 });
    if (r) { const v = plan.voids.find(q => q.levels?.[0] == id), low = lv(v.levels[1]), y0 = low.y+low.h, H = l.y-y0, q = fwd(b.f, [(r[0]+r[2])/2, side > 0 ? r[3] : r[1]]); Z(l); k.at(q[0], y0, q[1], b.f.yaw+(side > 0 ? PI : 0), () => { quad(-(r[2]-r[0])/2, 0, (r[2]-r[0])/2, H-.4, 0, T.plain('#3a3b3d')); fn(r[2]-r[0], H-.52, { deck: true }); }); T.in(id, () => k.rect(r[0], r[1], r[2], r[3], -.45, mat(M.panel, '#c3c4c1'), { down: true })); } };
  T.ends2 = (id, fn) => T.brinks(id, (L, H, e) => { if (e.side == 's' && !(plan.deck && (Math.abs(e.s-plan.deck[0]) < .4 || Math.abs(e.s-plan.deck[2]) < .4))) fn(L, H, e); }, { min: 3 }); // the far ends only, not the deck
  T.gallery = (id, fn) => { const l = lv(id), b = T.hall(id), g = Math.abs(b.paid[1]+5.6) < 1.1 ? 1 : -1; T.walls(id, (L, h, w) => { const a = back(b.f, w.a), n = back(b.f, [w.a[0]+w.n[0], w.a[1]+w.n[1]]); if ((n[1]-a[1])*g > .9) k.at(L/2, 0, .012, 0, () => fn(L, h, w)); }, { min: 2 }); }; // the outer wall of the gallery
  // the wall at the far end of the opening, from the ceiling of the platform to the roof. fn(w, H, F)
  T.back = (id, fn) => { const l = lv(id), b = T.hall(id), v = plan.voids.filter(q => q.levels?.[0] == id).flatMap(q => q.ring.map(p => back(b.f, p))), low = lv(plan.voids.find(q => q.levels?.[0] == id).levels[1]), e = -b.end, s = e > 0 ? Math.max(...v.map(p => p[0])) : Math.min(...v.map(p => p[0])), t = v.map(p => p[1]), a = Math.min(...t), c = Math.max(...t), q = fwd(b.f, [s-e*.06, (a+c)/2]), y0 = low.y+low.h; Z(l); k.at(q[0], y0, q[1], b.f.yaw+e*PI/2, () => fn(c-a, l.y+l.h-y0, l.y-y0)); };
  // the far end of the hall, between the ceiling of the platform and the floor of the hall: the generator has no wall there, since the opening runs up to it
  const tall = T.tall; T.tall = (id, ...a) => { tall(id, ...a); if (plan.deck) { const mt = T.plain((plan.look?.DT || {}).wallHex || '#b0b0ac'); T.back(id, (w, H, F) => T.grid(w, 0, F+.12, 1.9, 2.4, () => mt, { z: .02 })); } };
  T.bounds = id => { const R = T.room(id), q = R.l.pieces.flatMap(p => p.ring.map(v => back(R.f, v))); return [Math.min(...q.map(v => v[0])), Math.min(...q.map(v => v[1])), Math.max(...q.map(v => v[0])), Math.max(...q.map(v => v[1]))]; };
  // the walls of a room or a passage in other panels. pick as in grid; y0 to y1
  T.paper = (id, cw, ch, pick, o = {}) => T.walls(id, (L, h, w) => { if (o.test && !o.test(w)) return; const y0 = o.y0 ?? .14, y1 = Math.min(o.y1 ?? h, h); k.at(L/2, 0, 0, 0, () => T.grid(L, y0, y1-y0, cw, ch, pick, { z: .024, ...o })); }, { min: .5, paid: o.paid });
  // a pillar of our own. what: a finish, or draw(g, W, H) wrapped round it
  T.pillar = (id, s, t, w, what, name = 'pillar') => T.in(id, R => k.at(s, 0, t, 0, () => { if (typeof what == 'function') { k.box(0, 0, 0, w, R.h, w, T.plain('#2a2b2c')); for (let i = 0; i < 4; i++) k.at(0, 0, 0, i*PI/2, () => k.sign(k.text.cell(`${plan.slug}-${name}`, w, R.h, what, { ppm: 110 }), 0, R.h/2, w/2+.006, w, R.h)); } else k.box(0, 0, 0, w, R.h, w, what, { bevel: .03 }); k.solid(0, 0, w, w, 0, 3); }));
  // faceted ceiling: shallow pyramids hung point down
  T.facets = (id, area, step, d, mts) => { const R = T.room(id), n = Math.floor((area[2]-area[0])/step), m = Math.floor((area[3]-area[1])/step); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = area[0]+(i+.5)*step, t = area[1]+(j+.5)*step; if (![[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]].every(([u, v]) => T.roofed(id, s+u*step, t+v*step))) continue; const p = fwd(R.f, [s, t]); k.instance(`${plan.slug}-facet${step}`, p[0], R.top-.01, p[1], R.f.yaw, g => { const h = step/2-.02, C = [[-h, 0, -h], [h, 0, -h], [h, 0, h], [-h, 0, h]]; C.forEach((a, q) => g.tri(a, C[(q+1)%4], [0, -d, 0], mts[q%mts.length], { two: true })); }); } };
  // panels in a grid. pick(i, j, n, m) gives the finish; gap is the joint, over a dark back
  T.grid = (L, y0, H, cw, ch, pick, { gap = .02, z = .03, back = '#2a2b2d', d = 0, shift = 0 } = {}) => { const n = Math.max(1, Math.round(L/cw)), m = Math.max(1, Math.round(H/ch)), w = L/n, h = H/m; if (back) quad(-L/2, y0, L/2, y0+H, .012, mat(M.gloss, back)); for (let j = 0; j < m; j++) for (let i = -1; i < n; i++) { const mt = pick(i, j, n, m); if (!mt) continue; const a = Math.max(-L/2, -L/2+(i+(j%2)*shift)*w), b = Math.min(L/2, -L/2+(i+1+(j%2)*shift)*w); if (b-a < .05) continue; if (d) k.box((a+b)/2, y0+j*h+gap/2, z+d/2, b-a-gap, h-gap, d, mt, { skip: '-z' }); else quad(a+gap/2, y0+j*h+gap/2, b-gap/2, y0+(j+1)*h-gap/2, z, mt); } };
  // the curved light over the doors, both sides
  T.cove = (id, color = '#d9d5c8', { glow = .5, lamp = true, out = 1.15 } = {}) => { const h = lv(id).h, mt = mat(M.lampSoft, color, { glow }); T.canopy(id, H => { const top = h-.03, y = Math.min(3.06, H); return [0, .2, .4, .6, .8, 1].map(f => [.1+(out-.1)*f, y+(top-y)*Math.sin(f*PI/2)]); }, mt); if (lamp) T.doors(id, L => { for (let x = -L/2+2; x < L/2-2; x += 2.6) k.box(x, h-.05, out+.28, 1.9, .035, .11, M.lamp, { skip: 'top' }); }); };
  // stone at the doors: a block before every door. t0, t1 from the edge
  const doorsAt = (p, tr) => c.P.doorOffsets(tr.line).map(x => x+(tr.side > 0 ? -1 : 1)*tr.stop).filter(x => Math.abs(x) < p.length/2-1).sort((a, b) => a-b);
  T.atDoors = (id, fn) => T.doors(id, (L, H, h, p, tr) => doorsAt(p, tr).forEach((x, i) => fn(x, i, h, tr)));
  T.stones = (id, mt, { w = 1.7, t0 = .3, t1 = 2, every = 1, dx = 0 } = {}) => T.atDoors(id, (x, i) => { if (i%every == 0) k.rect(x+dx-w/2, t0, x+dx+w/2, t1, .0024, mt); });
  T.strip = (id, mt, t0 = .3, t1 = 1.9) => T.doors(id, L => k.rect(-L/2, t0, L/2, t1, .0022, mt));
  // stone planks scattered over a floor
  T.planks = (id, area, n, sizes, mts, seed = 5, y) => { const R = rng(seed); for (let i = 0; i < n; i++) { const [w, d] = sizes[Math.floor(R()*sizes.length)], s = area[0]+R()*(area[2]-area[0]-w), t = area[1]+R()*(area[3]-area[1]-d); T.inlay(id, [[s, t], [s+w, t], [s+w, t+d], [s, t+d]], mts[Math.floor(R()*mts.length)], y ?? .0026+(i%5)*.0004); } };
  // a curved ribbon in the floor along points [s, t]
  T.ribbon = (id, pts, w, mt, y) => { for (let i = 0; i+1 < pts.length; i++) { const n = q => { const a = pts[Math.max(0, q-1)], b = pts[Math.min(pts.length-1, q+1)], l = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1; return [-(b[1]-a[1])/l*w/2, (b[0]-a[0])/l*w/2]; }, a = pts[i], b = pts[i+1], p = n(i), q = n(i+1); T.inlay(id, [[a[0]-p[0], a[1]-p[1]], [b[0]-q[0], b[1]-q[1]], [b[0]+q[0], b[1]+q[1]], [a[0]+p[0], a[1]+p[1]]], mt, y); } };
  // trays hung a little under the ceiling with dark gaps between them
  T.trays = (id, area, { w = 3, l = 8, gap = .35, drop = .22, mt, back } = {}) => { if (back) T.lining(id, [[area[0], area[1]], [area[2], area[1]], [area[2], area[3]], [area[0], area[3]]], back); const n = Math.max(1, Math.round((area[2]-area[0])/l)), m = Math.max(1, Math.round((area[3]-area[1])/w)), a = (area[2]-area[0])/n, b = (area[3]-area[1])/m; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) T.beam(id, [area[0]+a*i+gap/2, area[1]+b*(j+.5)], [area[0]+a*(i+1)-gap/2, area[1]+b*(j+.5)], b-gap, .07, mt, { gap: drop }); };
  // a picture round three sides of the lift shaft, from the platform to over the hall. draw(g, W, H, face)
  T.wrap = (id, draw, { top = 2.7, y0 = .12, ppm = 90, back = '#2b2c2e', sides = [0, 1, 2] } = {}) => plan.moves.filter(m => m.kind == 'lift' && m.lvl0 == id).forEach(m => { const h = m.rise+top-y0, r = 1.25, l = lv(id); Z(l); k.at(m.from[0], l.y+y0, m.from[2], m.yaw, () => sides.forEach(i => k.at(...[[0, 0, r, 0], [0, 0, -r, PI], [-r, 0, 0, PI/2]][i], () => { k.box(0, 0, 0, 2.5, h, .05, T.plain(back)); k.sign(k.text.cell(`${plan.slug}-wrap${i}`, 2.4, h, (g, W, H) => draw(g, W, H, i), { ppm: Math.min(ppm, 1900/h) }), 0, h/2, .032, 2.4, h); }))); });
  T.hall = id => plan.bodies.find(b => b.id == lv(id).body);
  // a wall painting of any size on the present frame, cut into pieces
  T.mural = (name, w, h, y, draw, { z = .05, x = 0, ppm = 60, glow } = {}) => T.frieze(name, x, y, z, w, h, draw, { ppm, sign: glow ? { glow } : undefined });
  return T; }
